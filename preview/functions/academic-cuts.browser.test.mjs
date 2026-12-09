import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { initializeApp, deleteApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { chromium, expect } from '@playwright/test';
import { previewGateway } from './gateway.mjs';
import { academicCuts } from './moodle/academic-cuts.mjs';
import { firestoreBatchStore } from './moodle/batch-store.mjs';
import { runBatch } from './moodle/cycle-batch.mjs';

test('Edge recupera el corte en cuatro vistas con Firestore emulado', async t => {
  assert.match(process.env.FIRESTORE_EMULATOR_HOST ?? '', /^127\.0\.0\.1:\d+$/);
  const projectId = 'demo-cortes-' + randomUUID().slice(0, 8);
  const app = initializeApp({ projectId }, projectId);
  t.after(() => deleteApp(app));
  const db = getFirestore(app);
  const batchStore = firestoreBatchStore(db);
  const cutStore = academicCuts(db, batchStore);
  let fail = false, pending = 2, calls = 0;
  const reader = {
    searchCourses: async () => {
      calls++;
      return [{ id: 701, fullname: '1. Materia ficticia 27-2' }];
    },
    catalog: async () => {
      calls++;
      return { courseId: 701, course: '1. Materia ficticia 27-2', activities: [
        { id: 70, name: 'Actividad integradora Unidad 1', supported: true },
        { id: 71, name: 'Tarea de equipo', supported: false },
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
  const row = { fila: 2, numero: '1', grupo: '27-2 DEMO A', materia: 'Materia ficticia',
    carrera: 'Demo', modalidad: 'Virtual', comparte: '', docente: 'Docente Demo', cicloOrigen: '27-2' };
  await runBatch(batchStore, reader, 'p02', { revision: 0, rows: [row], sourceHash: '1'.repeat(64) });
  const grant = program => ({ cycle: 'p02', program, modality: '*', group: '*' });
  let coordinationProgram = 'DEMO';
  const directory = fileURLToPath(new URL('./app/browser/', import.meta.url));
  const gateway = previewGateway({ batchStore, cutStore, directory, origin: () => origin,
    systemsUid: () => 'sis', assignments: () => ({
      dir: { role: 'direccion', active: true, grants: [grant('OTRA')] },
      coord: { role: 'coordinacion', active: true, grants: [grant(coordinationProgram)] },
      'dir-control': { role: 'direccion', active: true, grants: [grant('DEMO')] },
    }),
    auth: { verifySessionCookie: async uid => ({ uid, email: uid + '@tecplayacar.edu.mx',
      email_verified: true, firebase: { sign_in_provider: 'google.com' } }) },
    catalogReader: () => reader, identifyStudent: (_batch, value) => 'alias-' + value.slice(-1),
  });
  const server = gateway.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(ok => server.close(ok)));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ channel: 'msedge' });
  t.after(() => browser.close());
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 } });
  await ctx.addCookies([{ name: '__session', value: 'sis', url: origin }]);
  const page = await ctx.newPage();
  await page.goto(origin + '/reportes');
  const panel = page.getByRole('region', { name: 'Reporte de Moodle' });
  const cards = panel.getByRole('group', { name: 'Indicadores del corte' }).locator('strong');
  await expect(cards).toHaveText(['3', '1', '2', '33 %']);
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
  assert.equal(calls, after);

  await edit.click();
  await panel.getByRole('button', { name: 'Ver la lectura actual' }).click();
  await expect(cards).toHaveText(['4', '1', '3', '25 %']);
  await expect(page).toHaveURL(new RegExp(newer));
  assert.equal(calls, after);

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
      coordinationProgram = 'OTRA';
      await verify(coordination, false);
      await verify(direction, true);
    } finally {
      await coordination.context().close();
      await direction.context().close();
    }
  });

  // Changing the SPAI revision during collection invalidates only the candidate.
  const changing = await begin();
  assert.equal((await collect(changing)).status, 204);
  await runBatch(batchStore, reader, 'p02', { revision: 1, rows: [row], sourceHash: '2'.repeat(64) });
  assert.equal((await finish(changing)).status, 409);
  assert.equal((await (await api('sis')).json()).id, newer);
});
