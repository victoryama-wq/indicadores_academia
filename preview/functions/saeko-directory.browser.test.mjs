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
  test('Directorio Saeko en Edge · ' + width, async (t) => {
    assert.match(process.env.FIRESTORE_EMULATOR_HOST ?? '', /^127\.0\.0\.1:\d+$/);
    const projectId = 'demo-directorio-' + randomUUID().slice(0, 8);
    const app = initializeApp({ projectId }, projectId);
    t.after(() => deleteApp(app));
    const registry = accessDirectory(getFirestore(app));
    const courses = ['LAF', 'ARQ', 'LARQ', 'FIC04', 'EXTERNA'].map((program, i) => ({
      program,
      id: 701 + i,
      modality: 'Virtual',
    }));
    const batchStore = {
      programs: async () => ({ programs: [], complete: false, version: null, revision: 0 }),
      reportCycle: async () => ({ status: 'complete', courses }),
    };
    const options = [
      { id: 'p02', name: '27-2' },
      { id: '27-3', name: '27-3' },
    ];
    const gateway = previewGateway({
      registry,
      batchStore,
      cycles: { enabled: async () => options, ensure: async () => {} },
      directory: fileURLToPath(new URL('./app/browser/', import.meta.url)),
      catalogReader: () => ({}),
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
    await page.getByLabel('Correo institucional', { exact: true }).fill(b);
    await button('Guardar usuario').click();
    await expect(button('Nuevo usuario')).toBeFocused();
    await search.fill('inexistente');
    await expect(page.getByText('Sin coincidencias para esta búsqueda.')).toBeVisible();
    await search.fill('relevo');
    await edit(b).press('Enter');
    await page.getByLabel('Perfil', { exact: true }).selectOption('direccion');
    await button('Cancelar').press('Enter');
    await expect(edit(b)).toBeFocused();
    await expect(search).toHaveValue('relevo');
    await expect(section.getByText('Coordinación', { exact: true })).toBeVisible();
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
    await button('Confirmar importación').click();
    await expect(page.getByText('Importación confirmada.')).toBeVisible();
    await changeTab('Usuarios');
    await search.fill('Arquitectura');
    await expect(edit(a)).toBeVisible();
    await expect(edit(b)).toHaveCount(0);
    await search.fill('');
    await accessible();
    await capture('listado', section);
    await edit(a).press('Enter');
    const first = page.getByRole('group', { name: 'Asignación 1', exact: true });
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
    // Another Sistemas tab reviews the original file before the transfer.
    const stale = await ctx.newPage();
    await stale.goto(origin + '/sistemas/usuarios');
    await stale.getByRole('button', { name: 'Carreras', exact: true }).click();
    await stale.getByLabel('Seleccionar archivo CSV').setInputFiles(fixture);
    await stale.getByRole('button', { name: 'Revisar cambios' }).click();
    await expect(stale.getByRole('button', { name: 'Confirmar importación' })).toBeEnabled();
    await page.reload(); // New Google binding advanced the user's revision.
    await search.fill('coord-demo-a');
    await edit(a).click();
    await button('Transferir carreras').press('Enter');
    await page.getByLabel('Persona receptora').selectOption(b);
    await page.getByRole('checkbox', { name: 'LAF', exact: true }).check();
    await expect(page.getByText(b + ' tendrá LAF.')).toBeVisible();
    await button('Confirmar transferencia').press('Enter');
    await expect(edit(a)).toBeFocused();
    await expect(search).toHaveValue('coord-demo-a');
    await search.fill('');
    await expect(page.getByRole('row').filter({ has: edit(b) })).toContainText('LAF');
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
  });
