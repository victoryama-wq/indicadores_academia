import { demoEdition } from '../../scripts/fixtures/di.mjs';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { chromium, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { initializeApp, deleteApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { accessDirectory } from './directory.mjs';
import { firestoreBatchStore } from './moodle/batch-store.mjs';
import { runBatch } from './moodle/cycle-batch.mjs';
import { previewGateway } from './gateway.mjs';

const fixture = fileURLToPath(
  new URL('../../scripts/fixtures/catalogo-saeko-ficticio.csv', import.meta.url),
);
const email = (name) => name + '@tecplayacar.edu.mx';
const claims = (uid) => ({
  uid,
  email: email(uid),
  email_verified: true,
  firebase: { sign_in_provider: 'google.com' },
  auth_time: Math.floor(Date.now() / 1000),
});
for (const width of [1440, 375, 320])
  test('Directorio Saeko: curso COMPUB/CONPUB, vigencias y relevo LAF en Edge · ' + width, async (t) => {
    assert.match(process.env.FIRESTORE_EMULATOR_HOST ?? '', /^127\.0\.0\.1:\d+$/);
    const projectId = 'demo-directorio-' + randomUUID().slice(0, 8);
    const app = initializeApp({ projectId }, projectId);
    t.after(() => deleteApp(app));
    const db = getFirestore(app);
    // UTC is already January 5; the inclusive grant day in Cancún is still January 4.
    const registry = accessDirectory(db, () => new Date('2027-01-05T04:59:59Z'));
    const batchStore = firestoreBatchStore(db,undefined,demoEdition);
    const options = [
      { id: 'p02', name: '27-2' },
      { id: '27-3', name: '27-3' },
    ];
    const fakeCourses = [];
    for (const [index, cycle] of options.entries()) {
      const rows = ['LAF', 'ARQ', 'LARQ', 'CONPUB', 'EXTERNA', 'CONPUB'].map((carrera, i) => ({
        fila: i + 2,
        numero: String(i + 1),
        materia: 'Materia ficticia ' + (i + 1),
        grupo: cycle.name + ' ' + carrera + ' A',
        carrera,
        modalidad: i === 5 ? 'Presencial' : 'Virtual',
        comparte: '',
        cicloOrigen: cycle.name,
      }));
      const catalog = rows.map((row, i) => ({
        id: 701 + 100 * index + i,
        fullname: row.numero + ' ' + row.materia + ' ' + cycle.name,
      }));
      fakeCourses.push(...catalog);
      await runBatch(batchStore, { searchCourses: async () => catalog }, cycle.id, {
        revision: 0,
        rows,
        sourceHash: 'c'.repeat(64),
      });
    }
    const gateway = previewGateway({
      registry,
      batchStore,
      cycles: { enabled: async () => options, ensure: async () => {} },
      directory: fileURLToPath(new URL('./app/browser/', import.meta.url)),
      catalogReader: () => ({
        catalog: async ({ courseId }) => ({
          courseId,
          course: fakeCourses.find((c) => c.id === courseId).fullname,
          activities: [{ id: 91, name: 'Actividad ficticia de contabilidad', supported: true }],
        }),
      }),
      systemsUid: () => 'sistemas-demo',
      origin: () => origin,
      auth: {
        verifySessionCookie: async (uid) => claims(uid),
        verifyIdToken: async (uid) => claims(uid),
        createSessionCookie: async (uid) => uid,
      },
    });
    const server = gateway.listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(() => new Promise((done) => server.close(done)));
    const origin = 'http://127.0.0.1:' + server.address().port;
    const browser = await chromium.launch({ channel: 'msedge' });
    t.after(() => browser.close());
    const ctx = await browser.newContext({ viewport: { width, height: 900 } });
    await ctx.addCookies([{ name: '__session', value: 'sistemas-demo', url: origin }]);
    const page = await ctx.newPage(),
      button = (name) => page.getByRole('button', { name, exact: true });
    const search = page.getByLabel('Buscar por correo o carrera'),
      a = email('coord-demo-a'),
      b = email('relevo-demo');
    const edit = (email) => button('Editar ' + email);
    const section = page.getByRole('region', { name: 'Usuarios registrados' });
    const capture = async (label, locator) => {
      const path = 'test-results/directorio-saeko';
      await mkdir(path, { recursive: true });
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        'La página desborda el viewport',
      );
      await locator.screenshot({ path: path + '/' + label + '-' + width + '.png' });
    };
    const accessible = async () => {
      const { violations } = await new AxeBuilder({ page }).include('app-directory').analyze();
      assert.deepEqual(
        violations.map((v) => ({ id: v.id, target: v.nodes.map((n) => n.target) })),
        [],
      );
    };
    const changeTab = async (name) => button(name).click();
    const pending = Promise.withResolvers();
    await page.route('**/api/sistemas/directorio?*', (route) => pending.resolve(route), {
      times: 1,
    });
    await page.goto(origin + '/sistemas/usuarios');
    await expect(page.getByText('Cargando el directorio…')).toBeVisible();
    await expect(page.getByText('Aún no hay usuarios registrados')).toHaveCount(0);
    await (await pending.promise).fulfill({ status: 503 });
    await expect(page.getByText('No se pudo recuperar el directorio.')).toBeVisible();
    await button('Volver a intentar').click();
    await expect(page.getByText('Aún no hay usuarios registrados')).toBeVisible();
    await button('Nuevo usuario').focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { name: 'Nuevo usuario' })).toBeFocused();
    const address = page.getByRole('textbox', { name: 'Correo institucional', exact: true });
    const save = button('Guardar usuario');
    const announcement = page.locator('.cdk-live-announcer-element');
    // Observe the single live channel separately from the persistent visible result.
    const notices = [];
    await page.exposeFunction('recordDirectoryNotice', text => notices.push(text));
    const observeNotices = () => announcement.evaluate(live => {
      new MutationObserver(() => {
        if (live.textContent) window.recordDirectoryNotice(live.textContent);
      }).observe(live, { childList: true, subtree: true, characterData: true });
    });
    await observeNotices();
    const writes = [];
    const observeWrite = (request) => {
      if (
        request.method() === 'POST' &&
        new URL(request.url()).pathname === '/api/sistemas/directorio'
      )
        writes.push(request.postDataJSON());
    };
    page.on('request', observeWrite);
    await save.press('Enter');
    await expect(address).toBeFocused();
    await expect(address).toHaveAttribute('aria-invalid', 'true');
    await expect(address).toHaveAccessibleDescription('Indica un correo institucional.');
    await address.fill('prueba@example.org');
    await save.press('Enter');
    await expect(address).toHaveAccessibleDescription(
      'Usa un correo institucional de tecplayacar.edu.mx.',
    );
    await accessible();
    assert.equal(writes.length, 0);
    await address.fill(b);
    await expect(address).not.toHaveAttribute('aria-invalid', 'true');
    await page.route('**/api/sistemas/directorio', (route) => route.fulfill({ status: 503 }), {
      times: 1,
    });
    await save.press('Enter');
    await expect(announcement).toContainText('No se pudo confirmar la operación');
    await expect(save).toBeFocused();
    await expect(address).toHaveValue(b);

    const held = Promise.withResolvers();
    await page.route('**/api/sistemas/directorio', (route) => held.resolve(route), { times: 1 });
    await save.press('Enter');
    const firstWrite = await held.promise;
    await expect(save).toBeDisabled();
    await page.keyboard.press('Enter');
    await firstWrite.continue();
    await expect(button('Nuevo usuario')).toBeFocused();
    await expect(announcement).toHaveText('Usuario guardado correctamente. ' + b + '.');
    assert.equal(notices.filter(text => text.startsWith('Usuario guardado correctamente.')).length, 1);
    assert.equal(writes.length, 2); // One rejected write and one successful retry.
    page.off('request', observeWrite);
    await search.fill('inexistente');
    await expect(page.getByText('Sin coincidencias para esta búsqueda.')).toBeVisible();
    await search.fill('relevo');
    await edit(b).press('Enter');
    await page.getByLabel('Perfil', { exact: true }).selectOption('direccion');
    await button('Cancelar').press('Enter');
    await expect(edit(b)).toBeFocused();
    await expect(search).toHaveValue('relevo');
    await expect(section.getByText('Coordinación', { exact: true })).toBeVisible();
    await edit(b).press('Enter');
    const current = (await registry.list()).users.find((user) => user.email === b);
    await registry.change(
      { ...current, action: 'user', role: 'direccion' },
      'otro-sistemas-demo',
    );
    await page.getByLabel('Ficha activa').uncheck();
    const conflict = page.waitForResponse(
      (r) => r.request().method() === 'POST' && r.status() === 409,
    );
    await save.press('Enter');
    await conflict;
    await expect(announcement).toHaveText(
      'Otra operación modificó el registro. Recarga antes de confirmar.',
    );
    await expect(page.getByLabel('Ficha activa')).not.toBeChecked();
    await expect(save).toBeDisabled();
    await expect(button('Recargar ficha')).toBeFocused();
    const reload = button('Recargar ficha');
    const reloadFailure = 'No se pudo recargar la ficha. Tu edición se conserva. Puedes intentar recargar nuevamente o cancelar';
    async function failReload(confirmButton) {
      const editor = page.locator('app-directory section.panel');
      const values = () => editor.locator('input, select').evaluateAll(fields =>
        fields.map(field => [field.id, field.value, field.checked ?? null]));
      const draft = await values();
      const noticeCount = notices.filter(text => text === reloadFailure).length;
      const requests = [];
      const recordMethod = req => {
        if (new URL(req.url()).pathname === '/api/sistemas/directorio') requests.push(req.method());
      };
      page.on('request', recordMethod);
      const heldRead = Promise.withResolvers();
      await page.route('**/api/sistemas/directorio?*', route => heldRead.resolve(route), { times: 1 });
      await reload.press('Enter');
      const read = await heldRead.promise;
      await expect(reload).toBeDisabled();
      await expect(confirmButton).toBeDisabled();
      await read.fulfill({ status: 503 });
      await expect(reload).toBeFocused();
      await expect(confirmButton).toBeDisabled();
      await expect(button('Cancelar')).toBeEnabled();
      await expect(page.locator('app-directory').getByText(reloadFailure, { exact: true })).toBeVisible();
      await expect(page.locator('app-directory [role=status]')).toBeEmpty();
      await expect(announcement).toHaveText(reloadFailure);
      assert.deepEqual(await values(), draft);
      await accessible();
      assert.equal(notices.filter(text => text === reloadFailure).length, noticeCount + 1);
      page.off('request', recordMethod);
      assert.deepEqual(requests, ['GET']);
    }
    await failReload(save);
    await button('Recargar ficha').press('Enter');
    await expect(page.getByLabel('Perfil', { exact: true })).toHaveValue('direccion');
    await expect(page.getByLabel('Ficha activa')).toBeChecked();
    await page.getByLabel('Perfil', { exact: true }).selectOption('coordinacion');
    await save.press('Enter');
    await expect(edit(b)).toBeFocused();
    await expect(search).toHaveValue('relevo');
    await search.fill('');
    async function preview() {
      await changeTab('Carreras');
      await page.getByLabel('Seleccionar archivo CSV').setInputFiles(fixture);
      await button('Revisar cambios').click();
      await expect(page.getByRole('heading', { name: 'Revisar cambios' })).toBeVisible();
    }
    await preview();
    await button('Cancelar importación').press('Enter');
    assert.equal((await registry.list()).careers.length, 0);
    await preview();
    await expect(page.getByText(/36 nuevas/)).toBeVisible();
    const group = page
      .locator('details')
      .filter({ has: page.locator('summary').filter({ hasText: 'Coordinadora A' }) });
    await group.locator('summary').press('Enter');
    await group.getByLabel('Vincular carreras de Coordinadora A').check();
    await group.getByLabel('Correo institucional existente o nuevo').fill(a);
    await group.getByLabel('Vigente desde').fill('2027-01-04');
    await group.getByLabel('Fin opcional').fill('2027-01-04');
    await group.getByLabel('Modalidad', { exact: true }).fill('Virtual');
    await button('Confirmar importación').click();
    await expect(page.getByText('Importación confirmada.')).toBeVisible();
    const alias = page.getByText('COMPUB · Programa ficticio COMPUB', { exact: true });
    await expect(alias.locator('..')).toContainText('Vinculada con SPAI');
    for (const [uid, start, end] of [
      ['futura-demo', '2027-01-05', null],
      ['vencida-demo', '2026-12-01', '2027-01-03'],
    ]) {
      await registry.change(
        {
          action: 'user',
          email: email(uid),
          revision: 0,
          active: true,
          role: 'coordinacion',
          grants: [{ program: 'FIC09', modality: '*', group: '*', start, end }],
        },
        'sistemas-demo',
      );
    }
    await page.reload();
    await changeTab('Usuarios');
    const stateOf = (address) =>
      page
        .getByRole('row')
        .filter({ has: edit(address) })
        .locator('td[data-label="Estado"]');
    await expect(stateOf(a)).toHaveText('Activa · Asignación vigente');
    await expect(stateOf(email('futura-demo'))).toHaveText('Sin acceso · Asignación futura');
    await expect(stateOf(email('vencida-demo'))).toHaveText('Sin acceso · Asignación vencida');
    await expect(stateOf(b)).toHaveText('Preparada sin carreras');
    await search.fill('Arquitectura');
    await expect(edit(a)).toBeVisible();
    await expect(edit(b)).toHaveCount(0);
    await search.fill('');
    await accessible();
    await capture('listado', section);
    await edit(a).press('Enter');
    const first = page.getByRole('group', { name: 'Asignación 1', exact: true });
    const start = first.getByLabel('Inicio', { exact: true });
    const end = first.getByLabel('Fin opcional', { exact: true });
    await start.fill('');
    await save.press('Enter');
    await expect(start).toBeFocused();
    await expect(start).toHaveAccessibleDescription('Indica el inicio de la vigencia.');
    await start.fill('2027-01-04');
    await end.fill('2027-01-03');
    await save.press('Enter');
    await expect(end).toBeFocused();
    await expect(end).toHaveAccessibleDescription('El fin es anterior al inicio.');
    await end.fill('2027-01-04');
    await first.getByLabel('Modalidad', { exact: true }).fill('Virtual');
    await button('Guardar usuario').press('Enter');
    await expect(edit(a)).toBeFocused();
    const login = (uid) =>
      fetch(origin + '/sesion', {
        method: 'POST',
        headers: { Origin: origin, 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: uid }),
      });
    const aLogin = await login('coord-demo-a');
    assert.equal(aLogin.status, 204);
    assert.equal((await login('relevo-demo')).status, 403);
    const reports = async (response, cycle = 'p02') => {
      const cookie = response.headers.get('set-cookie').split(';')[0];
      const result = await fetch(origin + '/api/sistemas/reportes/' + cycle, {
        headers: { Cookie: cookie, Accept: 'application/json' },
      });
      assert.equal(result.status, 200);
      return (await result.json()).courses.map((c) => c.program);
    };
    assert.ok((await reports(aLogin)).includes('LAF'));
    assert.equal((await login('futura-demo')).status, 403);
    assert.equal((await login('vencida-demo')).status, 403);
    const readerHeaders = {
      Cookie: aLogin.headers.get('set-cookie').split(';')[0],
      Accept: 'application/json',
    };
    const reportUrl = origin + '/api/sistemas/reportes/p02';
    const listing = await (await fetch(reportUrl, { headers: readerHeaders })).json();
    assert.deepEqual(
      listing.courses.filter((c) => c.program === 'CONPUB').map((c) => c.id),
      [704],
    );
    const detail = await fetch(reportUrl + '?curso=704', { headers: readerHeaders });
    assert.equal(detail.status, 200);
    assert.equal((await detail.json()).activities[0].name, 'Actividad ficticia de contabilidad');
    for (const outside of [705, 706])
      assert.equal(
        (await fetch(reportUrl + '?curso=' + outside, { headers: readerHeaders })).status,
        403,
      );
    // Keep the receiver, grants and transfer preview when the stale editor cannot reload.
    await page.reload();
    await observeNotices();
    await search.fill('coord-demo-a');
    await edit(a).press('Enter');
    await button('Transferir carreras').press('Enter');
    await page.getByLabel('Persona receptora').selectOption(b);
    await page.getByRole('checkbox', { name: 'LAF', exact: true }).check();
    const grants = page.getByRole('list', { name: 'Asignaciones que se trasladarán' });
    const previewGrant = 'LAF · Virtual · Todos los grupos · 2027-01-04 – 2027-01-04';
    await expect(grants).toHaveText(previewGrant);
    const latestReceiver = (await registry.list()).users.find(user => user.email === b);
    await registry.change({ ...latestReceiver, action: 'user' }, 'otro-sistemas-demo');
    const confirmTransfer = button('Confirmar transferencia');
    await confirmTransfer.press('Enter');
    await expect(announcement).toContainText('Otra operación modificó');
    await failReload(confirmTransfer);
    await expect(grants).toHaveText(previewGrant);
    await expect(page.getByText(b + ' tendrá LAF.')).toBeVisible();
    await button('Cancelar').press('Enter');
    await expect(edit(a)).toBeFocused();
    await expect(search).toHaveValue('coord-demo-a');
    // Another Sistemas tab reviews the original file before the transfer.
    const stale = await ctx.newPage();
    await stale.goto(origin + '/sistemas/usuarios');
    await stale.getByRole('button', { name: 'Carreras', exact: true }).click();
    await stale.getByLabel('Seleccionar archivo CSV').setInputFiles(fixture);
    await stale.getByRole('button', { name: 'Revisar cambios' }).click();
    await expect(stale.getByRole('button', { name: 'Confirmar importación' })).toBeEnabled();
    await page.reload(); // New Google binding advanced the user's revision.
    await observeNotices();
    await search.fill('coord-demo-a');
    await edit(a).click();
    await button('Transferir carreras').press('Enter');
    await page.getByLabel('Persona receptora').selectOption(b);
    await page.getByRole('checkbox', { name: 'LAF', exact: true }).check();
    await expect(page.getByText(b + ' tendrá LAF.')).toBeVisible();
    await button('Confirmar transferencia').press('Enter');
    await expect(announcement).toHaveText('Transferencia confirmada. ' + b + ' recibió LAF.');
    assert.equal(notices.filter(text => text.startsWith('Transferencia confirmada.')).length, 1);
    assert.equal(notices.filter(text => text.startsWith('Otra operación modificó')).length, 2);
    assert.equal(notices.filter(text => text.startsWith('No se pudo confirmar')).length, 1);
    await expect(edit(a)).toBeFocused();
    await expect(search).toHaveValue('coord-demo-a');
    await search.fill('');
    await expect(page.getByRole('row').filter({ has: edit(b) })).toContainText('LAF');
    await search.fill('LAF');
    await expect(edit(a)).toHaveCount(0);
    await capture('transferencia', section);
    await stale.getByRole('button', { name: 'Confirmar importación' }).click();
    await expect(stale.getByText(/Cambió el catálogo o el directorio/)).toBeVisible();
    await stale.close();
    const bLogin = await login('relevo-demo');
    assert.equal(bLogin.status, 204);
    await preview();
    await group.locator('summary').press('Enter');
    const row = group.locator('article').filter({ hasText: 'LAF · Programa ficticio LAF' });
    await expect(row).toContainText('Responsable en Saeko: Coordinadora A');
    await expect(row).toContainText('Responsable vigente en el directorio: ' + b);
    await expect(row).toContainText('La propuesta difiere');
    await accessible();
    await capture('discrepancia', row);
    await button('Confirmar importación').press('Enter');
    await expect(page.getByText('Importación confirmada.')).toBeVisible();
    for (const cycle of ['p02', '27-3']) {
      assert.ok(!(await reports(aLogin, cycle)).includes('LAF'));
      assert.deepEqual(await reports(bLogin, cycle), ['LAF']);
    }
    await changeTab('Usuarios');
    await search.fill('LAF');
    await expect(edit(b)).toBeVisible();
    await expect(edit(a)).toHaveCount(0);
    await changeTab('Historial');
    const movement = page.locator('details').filter({ hasText: 'Transferencia de carreras' });
    await expect(movement).toHaveCount(1);
    await movement.locator('summary').press('Enter');
    await expect(movement).toContainText('Responsable sistemas-demo');
    await expect(movement).toContainText(b);

    // Same timestamp for every movement. Load a second page, including a search outside the first.
    for (let i=0;i<21;i++) {
      await registry.change({
        action:'user',email:email('zzz-'+i),active:true,revision:0,role:'coordinacion',
        grants:i===9?[{program:'FIC20',group:'*',modality:'*',start:'2027-01-01',end:null}]:[]
      },'sistemas-demo');
    }
    await db.doc('academiaUsuarios/incompleta-demo').set({active:true});
    await changeTab('Usuarios');
    await expect(page.getByRole('alert')).toContainText('Listado parcial');
    await search.fill('');
    await expect(section.locator('tbody tr')).toHaveCount(20);
    await expect(edit(email('zzz-9'))).toHaveCount(0);
    await button('Página siguiente').press('Enter');
    await expect(page.getByText('Usuarios · Página 2')).toBeFocused();
    await edit(email('zzz-9')).press('Enter');
    await button('Cancelar').press('Enter');
    await expect(edit(email('zzz-9'))).toBeFocused();
    await search.fill('zzz-1');
    await expect(edit(email('zzz-1'))).toBeVisible();
    await search.fill('');
    await expect(edit(email('zzz-9'))).toHaveCount(0);
    await search.fill('Programa ficticio FIC20');
    await expect(edit(email('zzz-9'))).toBeVisible();
    await accessible();
    await capture('parcial',section);
    await changeTab('Historial');
    await expect(page.locator('details')).toHaveCount(20);
    await button('Página siguiente').press('Enter');
    await expect(page.getByText('Historial · Página 2')).toBeFocused();
    await button('Página anterior').press('Enter');
    await expect(page.getByText('Historial · Página 1')).toBeFocused();
    await accessible();
  });
