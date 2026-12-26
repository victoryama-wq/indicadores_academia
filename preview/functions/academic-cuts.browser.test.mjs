import { demoEdition } from '../../scripts/fixtures/di.mjs';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { initializeApp, deleteApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { chromium, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { previewGateway } from './gateway.mjs';
import { accessDirectory } from './directory.mjs';
import { academicCuts } from './moodle/academic-cuts.mjs';
import { firestoreBatchStore } from './moodle/batch-store.mjs';
import { runBatch } from './moodle/cycle-batch.mjs';

test('Edge recupera el corte en cuatro vistas con Firestore emulado', async t => {
  assert.match(process.env.FIRESTORE_EMULATOR_HOST ?? '', /^127\.0\.0\.1:\d+$/);
  const projectId = 'demo-cortes-' + randomUUID().slice(0, 8);
  const app = initializeApp({ projectId }, projectId);
  t.after(() => deleteApp(app));
  const db = getFirestore(app);
  let activeDI=true;
  const batchStore = firestoreBatchStore(db, undefined, ctx=>{
    const edition=demoEdition(ctx);
    if(!activeDI) edition.proofs[0].source.status='En proceso';
    edition.proofs[1].source.status='Pendiente';
    return edition;
  });
  const cutStore = academicCuts(db, batchStore);
  let fail = false, pending = 2, calls = 0;
  const longTask = 'Actividad integradora de planeación y seguimiento de proyectos interdisciplinarios con revisión por pares · Entrega final';
  const reader = {
    searchCourses: async name => {
      assert.equal(name,'1. Materia ficticia 27-2');
      calls++;
      return [{ id: 701, fullname: '1. Materia ficticia 27-2' }];
    },
    catalog: async () => {
      calls++;
      return { courseId: 701, course: '1. Materia ficticia 27-2', activities: [
        { id: 70, name: 'Actividad integradora Unidad 1', supported: true },
        { id: 71, name: longTask, supported: false },
      ] };
    },
    snapshot: async () => {
      calls++;
      if (fail) throw Error('Fallo de lectura ficticio');
      return { courseId: 701, activity: { id: 70 }, readAt: '2027-01-04T12:34:00Z',
        students: Array.from({ length: pending + 1 }, (_, i) => ({
          registration: 'FICT-' + i, state: i ? 'pendientes' : 'calificadas', bookGrade: 0,
        })) };
    },
  };
  const row = { fila: 2, numero: '1.', grupo: '27-2 DEMO A', materia: 'Materia ficticia',
    carrera: 'Demo', modalidad: 'Virtual', comparte: '', docente: 'Docente Demo', cicloOrigen: '27-2' };
  await runBatch(batchStore, reader, 'p02', { revision: 0, rows: [row,{...row,fila:3,numero:'2.',materia:'Solo auditoría'}], sourceHash: '1'.repeat(64) });
  const registry = accessDirectory(db);
  const email = uid => uid + '@tecplayacar.edu.mx';
  const grant = program => ({program, modality:'*',group:'*',start:'2020-01-01'});
  const programs = ['DEMO','OTRA','AUX','C3','C4','C5'];
  for (const code of programs) await db.collection('academiaCarreras').doc(code).set({code,name:'Carrera '+code});
  const people = [
    ['coord','coordinacion',['DEMO','AUX']], ['coord2','coordinacion',['OTRA']],
    ['coord3','coordinacion',['C3']], ['coord4','coordinacion',['C4']], ['coord5','coordinacion',['C5']],
    ['dir','direccion',['OTRA']], ['dir-control','direccion',['DEMO']],
  ];
  const claims = uid => ({uid,email:email(uid),email_verified:true,
    firebase:{sign_in_provider:'google.com'},auth_time:Math.floor(Date.now()/1000)});
  for (const [uid,role,scope] of people)
    await registry.change({action:'user',email:email(uid),role,active:true,revision:0,grants:scope.map(grant)},'sis');
  const directory = fileURLToPath(new URL('./app/browser/', import.meta.url));
  const gateway = previewGateway({ batchStore, cutStore, directory, registry, origin: () => origin,
    systemsUid: () => 'sis',
    auth: {verifySessionCookie:async uid=>claims(uid),verifyIdToken:async uid=>claims(uid),createSessionCookie:async uid=>uid},
    catalogReader: () => reader, identifyStudent: (_batch, value) => 'alias-' + value.slice(-1),
  });
  const server = gateway.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(ok => server.close(ok)));
  const origin = 'http://127.0.0.1:' + server.address().port;
  for (const [uid,,scope] of people) {
    const login = await fetch(origin+'/sesion',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({idToken:uid})});
    assert.equal(login.status,204);
    const response = await fetch(origin+'/api/sistemas/reportes/p02',{headers:{Cookie:login.headers.get('set-cookie').split(';')[0],Accept:'application/json'}});
    assert.deepEqual((await response.json()).courses.map(c=>c.id),scope.includes('DEMO') ? [701] : []);
  }
  const browser = await chromium.launch({ channel: 'msedge' });
  t.after(() => browser.close());
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 } });
  await ctx.addCookies([{ name: '__session', value: 'sis', url: origin }]);
  const page = await ctx.newPage();
  await page.goto(origin + '/reportes');
  const panel = page.getByRole('region', { name: 'Reporte de Moodle' });
  const cards = panel.getByRole('group', { name: 'Indicadores del corte' }).locator('strong');
  await expect(cards).toHaveText(['3', '1', '2', '33 %']);
  await t.test('Actividad Moodle permite elegir un título largo con teclado en cinco anchos', async t => {
    const tab = await ctx.newPage();
    t.after(() => tab.close());
    const activity = tab.getByRole('combobox', { name: 'Actividad Moodle', exact: true });
    const label = longTask + ' · ' + row.materia;
    const captured = 'test-results/m1-reportes';
    await mkdir(captured, { recursive: true });
    const fits = () => activity.evaluate(el => {
      const box = el.getBoundingClientRect();
      const field = el.labels[0].getBoundingClientRect();
      return document.documentElement.scrollWidth <= innerWidth &&
        box.left >= Math.max(0, field.left) - 1 && box.right <= Math.min(innerWidth, field.right) + 1;
    });
    for (const width of [320, 375, 768, 1024, 1440]) {
      await tab.setViewportSize({ width, height: 850 });
      await tab.goto(origin + '/reportes?fuente=moodle&periodo=p02');
      await expect(activity.locator('option').last()).toHaveText(label);
      await tab.evaluate(() => document.fonts.ready);
      assert.ok(await fits(), 'Selector en reposo a ' + width);
      const shortHeight = (await activity.boundingBox()).height;
      await activity.press('Enter');
      const option = tab.getByRole('option', { name: label, exact: true });
      await expect(option).toBeVisible();
      const readable = await option.evaluate(el => {
        const text = document.createRange();
        text.selectNodeContents(el);
        const box = el.getBoundingClientRect();
        const lines = [...text.getClientRects()].filter(line => line.width > 0);
        return lines.length > 0 && lines.every(line =>
          line.left >= Math.max(0, box.left) - 1 && line.right <= Math.min(innerWidth, box.right) + 1 &&
          line.top >= box.top - 1 && line.bottom <= box.bottom + 1);
      });
      assert.ok(readable, 'Texto completo en el desplegable a ' + width);
      if (width === 320) await tab.screenshot({ path: captured + '/opciones-320.png' });
      await tab.keyboard.press('End');
      await tab.keyboard.press('Enter');
      await expect(activity).toHaveValue('71');
      await expect(tab).toHaveURL(/tareaReal=71/);
      await expect(activity.locator('option:checked')).toHaveText(label);
      assert.ok(await fits(), 'Selector con actividad elegida a ' + width);
      if (width <= 375) {
        assert.ok((await activity.boundingBox()).height > shortHeight, 'El título seleccionado ocupa varias líneas');
        if (width === 320) await activity.screenshot({ path: captured + '/seleccion-320.png' });
      }
    }
  });

  await t.test('el botón de categoría anuncia los pendientes del corte y devuelve el foco', async t => {
    const tab = await ctx.newPage();
    t.after(() => { pending = 2; return tab.close(); });
    const category = tab.getByRole('row').filter({
      has: tab.getByRole('rowheader', { name: 'Actividad integradora (Tarea)', exact: true }),
    });
    const cell = category.locator('td[data-label="Pendientes"]');
    for (const [count, text] of [[2, '2 entregas pendientes'], [1, '1 entrega pendiente'], [0, '0']]) {
      pending = count;
      await tab.goto(origin + '/reportes?fuente=moodle&periodo=p02');
      await expect(cell).toHaveText(String(count));
      const button = cell.getByRole('button');
      if (!count) {
        await expect(button).toHaveCount(0);
        continue;
      }
      await expect(button).toHaveAccessibleName(text + ' de Actividad integradora (Tarea)');
      const audit = await new AxeBuilder({ page: tab }).include('#pendientes-tipo-tarea')
        .withRules(['label-content-name-mismatch']).analyze();
      assert.deepEqual(audit.violations.map(rule => rule.id), []);
      await button.press('Enter');
      const detail = tab.getByRole('region', { name: 'Entregas pendientes por actividad' });
      await expect(detail).toBeFocused();
      await expect(detail.getByRole('listitem')).toHaveCount(count);
      await detail.getByRole('button', { name: 'Volver al resumen' }).press('Enter');
      await expect(button).toBeFocused();
    }
  });

  await t.test('DI · URL ajena, detalle y navegación atrás no agregan opciones', async (t) => {
    const tab = await ctx.newPage();
    t.after(() => tab.close());
    const base = origin + '/reportes?fuente=moodle&periodo=p02';
    await tab.goto(base);
    const region = tab.getByRole('region', { name: 'Reporte de Moodle' });
    await expect(region.getByText(/1 imparticiones vinculadas/)).toBeVisible();
    await tab.goto(base + '&asignatura=999&detalleId=70');
    await expect(region.getByText(/Sin coincidencias en el ámbito/)).toBeVisible();
    await expect(region).not.toContainText(/999|Solo auditoría/);
    await tab.goto(origin + '/asignaturas/todas?fuente=moodle&periodo=p02');
    await expect(region.getByText(/Sin coincidencias en el ámbito/)).toBeVisible();
    await tab.goBack();
    await expect(region.getByText(/Sin coincidencias en el ámbito/)).toBeVisible();
    await tab.goBack();
    await expect(region.getByText(/1 imparticiones vinculadas/)).toBeVisible();
  });

  await t.test('una edición DI retirada no vuelve desde la caché de una pestaña', async (t) => {
    const tab = await ctx.newPage();
    t.after(() => tab.close());
    await tab.goto(origin + '/reportes?fuente=moodle&periodo=p02');
    const region = tab.getByRole('region', { name: 'Reporte de Moodle' });
    const pendingButton = region.getByRole('button', {
      name: /2 entregas pendientes de Actividad/,
    });
    await expect(pendingButton).toBeVisible();
    const previous = calls;
    activeDI = false;
    try {
      await pendingButton.press('Enter');
      await expect(region).toContainText('cruce pendiente');
      await expect(region).not.toContainText('Materia ficticia');
      assert.equal(calls, previous);
    } finally {
      activeDI = true;
    }
  });

  const edit = panel.getByRole('button', { name: 'Cambiar corte', exact: true });
  if (!(await edit.isVisible())) await panel.getByRole('button', { name: 'Más filtros' }).click();
  await edit.click();
  await panel.getByRole('button', { name: 'Guardar nuevo corte' }).click();
  await expect(page).toHaveURL(/corteId=[a-f0-9-]{36}/);
  const id = new URL(page.url()).searchParams.get('corteId');
  const saved = await cutStore.find({ role: 'sistemas' }, { id });
  assert.equal(saved.serial, 1);
  assert.match(saved.sourceVersion, /^[a-f0-9]{64}$/);
  assert.equal(saved.zone, 'America/Cancun');
  assert.deepEqual((await db.doc('academiaCortes/p02/guardados/' + id).get()).get('coverage'),
    { courses: 1, tasks: 2, verified: 1 });
  const before = calls;
  fail = true;
  const check = async (page, path) => {
    const region = page.getByRole('region', { name: 'Reporte de Moodle' });
    await expect(region).toContainText('1 actividades con evidencia de 2');
    await expect(region.getByRole('link', { name: 'Enlace a este corte' })).toHaveAttribute('href', new RegExp(id));
    if (path === '/inicio') await expect(region.locator('.metric').filter({ has: page.getByText('Entregas recibidas', { exact: true }) }).locator('strong')).toHaveText('3');
    if (path === '/grupos') await expect(region.getByRole('link', { name: row.grupo })).toBeVisible();
    if (path === '/docentes') await expect(region.getByRole('row').filter({ hasText: row.docente }).locator('td').first()).toHaveText('1');
    if (path === '/reportes') await expect(region.getByRole('group', { name: 'Indicadores del corte' }).locator('strong')).toHaveText(['3', '1', '2', '33 %']);
  };
  for (const path of ['/inicio', '/grupos', '/docentes', '/reportes']) {
    const url = origin + path + '?fuente=moodle&periodo=p02&corteId=' + id;
    await page.goto(url);
    await check(page, path);
    await page.reload();
    await check(page, path);
    const tab = await ctx.newPage();
    await tab.goto(url);
    await check(tab, path);
    await mkdir('test-results/corte-guardado', { recursive: true });
    await tab.screenshot({ path: 'test-results/corte-guardado' + path + '.png', fullPage: true });
    await tab.close();
  }
  await page.goto(origin + '/reportes?fuente=moodle&periodo=p02&fechaReal=' + saved.day);
  await check(page, '/reportes');
  assert.equal(calls, before, 'Recarga, fecha y segunda pestaña deben hacer cero lecturas Moodle');

  await t.test('la selección actual contrasta DI también al reutilizar el último guardado', async t => {
    const tab = await ctx.newPage();
    t.after(() => tab.close());
    const url = origin + '/reportes?fuente=moodle&periodo=p02';
    await tab.goto(url);
    await check(tab, '/reportes');
    activeDI = false;
    try {
      // El enlace se ancla automáticamente al ID recuperado. Recargarlo es histórico.
      await expect(tab).toHaveURL(new RegExp('corteId=' + id));
      await tab.reload();
      await check(tab, '/reportes');
      await tab.goto(url);
      await expect(tab.getByRole('region', { name: 'Reporte de Moodle' })).toContainText('cruce pendiente');
      await tab.goto(url + '&corteId=' + id);
      await check(tab, '/reportes');
      assert.equal(calls, before);
    } finally {
      activeDI = true;
    }
  });

  async function api(uid, params = {}, write = false) {
    return fetch(origin + '/api/cortes/p02?' + new URLSearchParams(params), {
      method: write ? 'POST' : 'GET',
      headers: { Cookie: '__session=' + uid, Origin: origin, Accept: 'application/json' },
    });
  }
  for (const uid of ['coord', 'dir']) {
    const manifest = await (await api(uid, { id })).json();
    assert.equal(manifest.courses.length, uid === 'dir' ? 0 : 1);
    assert.equal((await api(uid, { id, course: '701' })).status, uid === 'dir' ? 403 : 200);
    assert.equal((await api(uid, { action: 'begin' }, true)).status, 403);
  }
  assert.equal(calls, before);
  const post = params => api('sis', params, true);
  const begin = async () => (await (await post({ action: 'begin' })).json()).id;
  const collect = id => post({ action: 'collect', course: '701', id });
  const finish = id => post({ action: 'finish', id });
  const failed = await begin();
  assert.equal((await collect(failed)).status, 503);
  assert.equal((await finish(failed)).status, 409);
  assert.equal((await (await api('sis')).json()).id, id);
  fail = false;
  const older = await begin();
  assert.equal((await collect(older)).status, 204);
  const newer = await begin();
  pending = 3;
  assert.equal((await collect(newer)).status, 204);
  assert.equal((await finish(newer)).status, 200);
  assert.equal((await finish(older)).status, 409);
  assert.equal((await (await api('sis')).json()).id, newer);
  const after = calls;
  await page.goto(origin + '/reportes');
  await expect(cards).toHaveText(['4', '1', '3', '25 %']);
  await expect(page).toHaveURL(new RegExp(newer));
  await page.goto(origin + '/reportes?fuente=moodle&periodo=p02&corteId=' + id);
  await check(page, '/reportes');
  await t.test('M10.2 · el enlace al desglose conserva el corte anterior y descarta ámbitos sin acreditar', async t => {
    const tab = await ctx.newPage();
    t.after(() => tab.close());
    const link = origin + '/reportes?fuente=moodle&periodo=p02&reporte=entregas&corteId=' + id;
    const target = '&detalleId=tipo-tarea&estadoDetalle=pendientes';
    await tab.goto(link + '&estado=pendiente' + target);
    const detail = tab.getByRole('region', { name: 'Entregas pendientes por actividad' });
    await expect(detail).toBeFocused();
    await expect(detail.getByRole('listitem')).toHaveCount(2);
    await detail.getByRole('button', { name: 'Volver al resumen' }).press('Enter');
    await expect(tab.locator('#pendientes-tipo-tarea')).toBeFocused();
    const params = new URL(tab.url()).searchParams;
    assert.equal(params.get('estado'), 'pendiente');
    assert.equal(params.get('corteId'), id);
    await check(tab, '/reportes');
    await tab.goto(link + '&grupo=' + encodeURIComponent(row.grupo) + target);
    await expect(tab.locator('.metrics strong')).toHaveText(Array(4).fill('Por confirmar'));
    await expect(detail).toHaveCount(0);
    await tab.goto(link.replace(id, randomUUID()) + target);
    await expect(tab.getByText('Sin datos para este corte', { exact: true })).toBeVisible();
    await expect(detail).toHaveCount(0);
  });
  assert.equal(calls, after);

  await edit.click();
  await panel.getByRole('button', { name: 'Ver la lectura actual' }).click();
  await expect(cards).toHaveText(['4', '1', '3', '25 %']);
  await expect(page).toHaveURL(new RegExp(newer));
  assert.equal(calls, after);

  for (const lateStatus of [200, 503]) {
    await t.test('el directorio conserva 27-2 tras la respuesta tardía de 27-1 · HTTP ' + lateStatus, { timeout: 30000 }, async (t) => {
      const admin = await ctx.newPage();
      t.after(() => admin.close());
      const directoryUrl = origin + '/api/sistemas/directorio?vista=carreras&periodo=';
      const registryFor = (version, revision) => ({
        careers: [{ code: 'DEMO', name: 'Carrera demo', state: version }],
        users: [], history: [], coverage: { version, revision, complete: false },
      });
      const initial = registryFor('SPAI inicial', 1);
      const previous = registryFor('SPAI 27-1', 12);
      const current = registryFor('SPAI 27-2', 23);
      await admin.route(directoryUrl + 'p02', route => route.fulfill({ json: initial }));
      await admin.goto(origin + '/sistemas/usuarios');
      await admin.getByRole('button', { name: 'Carreras', exact: true }).click();
      const cycle = admin.getByLabel('Ciclo de la oferta');
      const confirm = admin.getByRole('button', { name: 'Confirmar que la oferta está completa' });
      await expect(confirm).toBeEnabled();

      const pendingPrevious = Promise.withResolvers();
      const pendingCurrent = Promise.withResolvers();
      await admin.route(directoryUrl + 'p01', route => pendingPrevious.resolve(route), { times: 1 });
      await admin.route(directoryUrl + 'p02', route => pendingCurrent.resolve(route), { times: 1 });
      await cycle.selectOption('p01');
      const first = await pendingPrevious.promise;
      await expect(confirm).toBeDisabled();
      await expect(admin.getByText('SPAI inicial', { exact: false })).toHaveCount(0);
      await cycle.selectOption('p02');
      const second = await pendingCurrent.promise;
      await expect(confirm).toBeDisabled();
      await second.fulfill({ json: current });
      const career = admin.getByText('DEMO · Carrera demo').locator('..');
      await expect(career).toContainText('SPAI 27-2');
      await expect(confirm).toBeEnabled();

      const late = admin.waitForResponse(directoryUrl + 'p01');
      await first.fulfill({ status: lateStatus, json: previous });
      await (await late).finished();
      // Let the completed fetch and Angular render before inspecting the surviving selection.
      await admin.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
      await expect(cycle).toHaveValue('p02');
      await expect(career).toContainText('SPAI 27-2');
      await expect(admin.getByRole('status')).not.toContainText('No se pudo recuperar el directorio.');
      await expect(confirm).toBeEnabled();

      await admin.route('**/api/sistemas/cruces/*', route => route.fulfill({ status: 204 }));
      const posted = admin.waitForRequest(req => req.method() === 'POST');
      await confirm.click();
      const request = await posted;
      assert.equal(request.url(), origin + '/api/sistemas/cruces/p02');
      assert.deepEqual(request.postDataJSON(), { action: 'confirmOffer', version: 'SPAI 27-2', revision: 23 });
    });
  }

  await t.test('el mismo enlace histórico reevalúa el permiso y conserva el ámbito de otra sesión', async () => {
    const link = origin + '/reportes?fuente=moodle&periodo=p02&corteId=' + id + '&detalleId=70';
    const initialCalls = calls;
    const session = async uid => {
      const context = await browser.newContext();
      await context.addCookies([{ name: '__session', value: uid, url: origin }]);
      return context.newPage();
    };
    const coordination = await session('coord');
    const direction = await session('dir-control');
    const verify = async (tab, allowed) => {
      await tab.goto(link);
      await expect(tab).toHaveURL(link);
      const region = tab.getByRole('region', { name: 'Reporte de Moodle' });
      const metrics = region.getByRole('group', { name: 'Indicadores del corte' }).locator('strong');
      await expect(metrics).toHaveText(allowed ? ['3', '1', '2', '33 %'] : Array(4).fill('Por confirmar'));
      const manifest = await tab.request.get(origin + '/api/cortes/p02?id=' + id);
      assert.equal(manifest.status(), 200);
      assert.deepEqual((await manifest.json()).courses.map(course => course.id), allowed ? [701] : []);
      const detail = region.getByRole('region', { name: 'Detalle de la actividad · Actividad integradora Unidad 1' });
      const response = await tab.request.get(origin + '/api/cortes/p02?id=' + id + '&course=701');
      assert.equal(response.status(), allowed ? 200 : 403);
      if (allowed) {
        await expect(detail).toContainText('Estudiantes y entregas · 3');
        await expect(detail.getByText(/Estado en la actividad:/)).toHaveCount(3);
      } else {
        await expect(detail).toHaveCount(0);
        await expect(region).not.toContainText('Actividad integradora Unidad 1');
      }
      assert.equal(calls - initialCalls, 0);
    };
    try {
      await verify(coordination, true);
      await verify(direction, true);
      const admin = await ctx.newPage();
      await admin.goto(origin+'/sistemas/usuarios');
      await admin.getByRole('button',{name:'Carreras',exact:true}).click();
      await expect(admin.getByText('OTRA · Carrera OTRA').locator('..')).toContainText('Pendiente de vincular con SPAI');
      await expect(admin.getByText('DEMO · Carrera DEMO').locator('..')).toContainText('Vinculada con SPAI');
      await admin.getByRole('button',{name:'Confirmar que la oferta está completa'}).click();
      await expect(admin.getByText('OTRA · Carrera OTRA').locator('..')).toContainText('Sin oferta en este ciclo');
      await admin.getByRole('button',{name:'Usuarios',exact:true}).click();
      const receiver = await session('dir');
      async function transfer(program, deactivate) {
        await admin.getByRole('button',{name:'Editar '+email('coord'),exact:true}).click();
        await admin.getByRole('button',{name:'Transferir carreras',exact:true}).click();
        await admin.getByLabel('Persona receptora').selectOption(email('dir'));
        await admin.getByRole('checkbox',{name:program,exact:true}).check();
        if (deactivate) await admin.getByLabel('Dar de baja al completar la transferencia').check();
        await expect(admin.getByText(email('coord')+' conservará '+(deactivate ? 'ninguna carrera.' : 'AUX.'))).toBeVisible();
        await mkdir('test-results/directorio',{recursive:true});
        await admin.screenshot({path:'test-results/directorio/'+(deactivate?'sustitucion':'transferencia')+'.png',fullPage:true});
        await admin.getByRole('button',{name:'Confirmar transferencia'}).click();
        await expect(admin.getByRole('heading',{name:'Usuarios registrados'})).toBeVisible();
      }
      await verify(receiver,false);
      await transfer('DEMO',false);
      // Keep both tabs open and follow an Angular link. Neither session reloads by hand.
      for (const [tab,expected] of [[coordination,0],[receiver,1]]) {
        await tab.getByRole('navigation',{name:'Navegación principal'}).getByRole('link',{name:'Inicio',exact:true}).click();
        await expect(tab.getByRole('region',{name:'Reporte de Moodle'})).toContainText(expected+' imparticiones vinculadas');
      }
      await verify(receiver,true);
      for (const path of ['/inicio','/grupos','/docentes','/reportes']) {
        const url=origin+path+'?fuente=moodle&periodo=p02&corteId='+id;
        await receiver.goto(url);
        await check(receiver,path);
        await coordination.goto(url);
        await expect(coordination.getByRole('region',{name:'Reporte de Moodle'})).toContainText('0 imparticiones vinculadas');
      }
      await verify(coordination, false);
      await verify(direction, true);
      await transfer('AUX',true);
      assert.equal((await coordination.request.get(link)).status(),403);
      await verify(receiver,true);
      await admin.getByRole('button', { name: 'Nuevo usuario' }).click();
      await admin.getByLabel('Correo institucional').fill(email('relevo'));
      await admin.getByRole('button', { name: 'Añadir carrera' }).click();
      const assignment = admin.getByRole('group', { name: 'Asignación 1', exact: true });
      await expect(assignment).toBeVisible();
      await assignment.getByLabel('Carrera').selectOption('AUX');
      const group = assignment.getByLabel('Grupo',{exact:true});
      await group.fill('');
      await group.pressSequentially('Grupo ficticio');
      await expect(group).toBeFocused();
      await expect(group).toHaveValue('Grupo ficticio');
      await assignment.getByRole('button', { name: 'Quitar asignación' }).click();
      await expect(assignment).toHaveCount(0);
      await admin.getByRole('button', { name: 'Guardar usuario' }).click();
      const prepared = admin.getByRole('button', { name: 'Editar '+email('relevo'), exact: true });
      await expect(prepared.locator('xpath=ancestor::tr')).toContainText('Preparada sin carreras');

      const incoming = await browser.newContext();
      const login = () => incoming.request.post(origin + '/sesion', {
        headers: { Origin: origin }, data: { idToken: 'relevo' },
      });
      assert.equal((await login()).status(), 403);
      assert.equal((await incoming.cookies()).some(c => c.name === '__session'), false);

      await admin.getByRole('button', { name: 'Editar '+email('dir-control'), exact: true }).click();
      await admin.getByRole('button',{name:'Transferir carreras',exact:true}).click();
      await admin.getByLabel('Persona receptora').selectOption(email('relevo'));
      await admin.getByRole('checkbox', { name: 'DEMO', exact: true }).check();
      await admin.getByLabel('Dar de baja al completar la transferencia').check();
      await expect(admin.getByText(email('dir-control') + ' conservará ninguna carrera.')).toBeVisible();
      await expect(admin.getByText(email('relevo') + ' tendrá DEMO.')).toBeVisible();
      await expect(admin.getByText('La ficha de origen quedará de baja al confirmar.')).toBeVisible();
      await expect(admin.getByText('La ficha receptora conservará su perfil de Coordinación.')).toBeVisible();
      await admin.screenshot({ path: 'test-results/directorio/relevo-sin-carreras.png', fullPage: true });
      await admin.getByRole('button', { name: 'Confirmar transferencia' }).click();
      await expect(prepared.locator('xpath=ancestor::tr')).toContainText('Activa');
      assert.equal((await direction.request.get(link)).status(), 403);
      assert.equal((await login()).status(), 204);
      await verify(await incoming.newPage(), true);

      const { history } = await registry.list();
      const movements = history.filter(h => h.action === 'transfer' && h.changes.some(c => c.email === email('relevo')));
      assert.equal(movements.length, 1);
      const [movement] = movements;
      assert.equal(movement.actor, 'sis');
      const [outgoing, replacement] = movement.changes;
      assert.equal(outgoing.email, email('dir-control'));
      assert.equal(outgoing.before.active, true);
      assert.equal(outgoing.after.active, false);
      assert.deepEqual(outgoing.after.grants, []);
      assert.equal(replacement.email, email('relevo'));
      assert.deepEqual(replacement.before.grants, []);
      assert.deepEqual(replacement.after.grants, outgoing.before.grants);
      assert.deepEqual(replacement.after.grants.map(g => g.program), ['DEMO']);
      await incoming.close();
      await receiver.context().close();
      await admin.close();
    } finally {
      await coordination.context().close();
      await direction.context().close();
    }
  });

  // Changing the SPAI revision during collection invalidates only the candidate.
  const changing = await begin();
  assert.equal((await collect(changing)).status, 204);
  await runBatch(batchStore, reader, 'p02', { revision: 1, rows: [row,{...row,fila:3,numero:'2.',materia:'Solo auditoría'}], sourceHash: '2'.repeat(64) });
  assert.equal((await finish(changing)).status, 409);
  assert.equal((await (await api('sis')).json()).id, newer);
});
