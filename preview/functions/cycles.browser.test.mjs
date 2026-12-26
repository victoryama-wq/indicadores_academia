import { demoEdition } from '../../scripts/fixtures/di.mjs';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import express from 'express';
import { chromium, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { initializeApp, deleteApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { cycleCatalog } from './cycles.mjs';
import { accessDirectory } from './directory.mjs';
import { previewGateway } from './gateway.mjs';
import { firestoreBatchStore } from './moodle/batch-store.mjs';
import { runBatch } from './moodle/cycle-batch.mjs';
import { academicCuts } from './moodle/academic-cuts.mjs';

test('Sistemas abre 27-3, el lector conserva su carrera y recupera el enlace después del resguardo', async (t) => {
  assert.match(process.env.FIRESTORE_EMULATOR_HOST ?? '', /^127\.0\.0\.1:\d+$/);
  const projectId = 'demo-ciclos-ui-' + randomUUID().slice(0, 8);
  const app = initializeApp({ projectId }, projectId);
  t.after(() => deleteApp(app));
  const db = getFirestore(app);
  let clock = Date.parse('2027-01-04T16:00:00Z');
  const cycles = cycleCatalog(db, () => clock),
    registry = accessDirectory(db, () => new Date(clock));
  const batchStore = firestoreBatchStore(db, cycles.ensure, demoEdition);
  const reader = {
    searchCourses: async () => [{ id: 801, fullname: '1 Materia demo 27-3' }],
    catalog: async () => ({ courseId: 801, course: '1 Materia demo 27-3', activities: [] }),
  };
  const claims = (uid) => ({
    uid,
    email: uid + '@tecplayacar.edu.mx',
    email_verified: true,
    firebase: { sign_in_provider: 'google.com' },
    auth_time: Math.floor(Date.now() / 1000),
  });
  await db.doc('academiaCarreras/DEMO').set({ code: 'DEMO', name: 'Carrera demo' });
  await registry.change(
    {
      action: 'user',
      email: claims('lectora').email,
      role: 'coordinacion',
      active: true,
      revision: 0,
      grants: [{ program: 'DEMO', modality: '*', group: '*', start: '2026-12-01' }],
    },
    'sis',
  );
  const web = express();
  web.use(express.static(fileURLToPath(new URL('../public', import.meta.url))));
  web.use(
    previewGateway({
      cycles,
      registry,
      batchStore,
      cutsFor: (id) => academicCuts(db, batchStore, id, cycles.ensure),
      catalogReader: () => reader,
      origin: () => origin,
      systemsUid: () => 'sis',
      directory: fileURLToPath(new URL('./app/browser', import.meta.url)),
      auth: {
        verifyIdToken: async (token) => claims(token),
        createSessionCookie: async (token) => token,
        verifySessionCookie: async (token) => claims(token),
      },
    }),
  );
  const server = web.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((r) => server.close(r)));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ channel: 'msedge' });
  t.after(() => browser.close());
  const signIn = async (uid) => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 960 } });
    const response = await context.request.post(origin + '/sesion', {
      headers: { Origin: origin },
      data: { idToken: uid },
    });
    assert.equal(response.status(), 204);
    return context.newPage();
  };
  const admin = await signIn('sis'),
    person = await signIn('lectora');
  await admin.goto(origin + '/sistemas/ciclos');
  const period = admin.getByRole('textbox', { name: 'Periodo institucional' });
  await period.fill('fecha');
  await period.press('Tab');
  await expect(admin.getByRole('button', { name: 'Crear ciclo' })).toBeFocused();
  await admin.keyboard.press('Enter');
  await expect(period).toHaveValue('fecha');
  await expect(period).toBeFocused();
  await expect(period).toHaveAttribute('aria-invalid', 'true');
  await expect(period).toHaveAccessibleDescription('Indica el periodo institucional AA-N.');
  await expect(admin.getByRole('status')).not.toContainText('Indica el periodo');
  assert.deepEqual((await new AxeBuilder({ page: admin }).analyze()).violations, []);
  await period.fill('27-3');
  await expect(period).not.toHaveAttribute('aria-invalid', 'true');
  await expect(period).toHaveAccessibleDescription('');
  await admin.getByRole('button', { name: 'Crear ciclo' }).click();
  let section = admin
    .locator('section')
    .filter({ has: admin.getByRole('heading', { name: /27-3 ·/ }) });
  await section.getByRole('button', { name: 'Habilitar ciclo' }).click();
  await expect(section.getByRole('heading', { level: 2 })).toHaveText('27-3 · Habilitado');
  await runBatch(batchStore, reader, '27-3', {
    revision: 0,
    sourceHash: '1'.repeat(64),
    rows: [
      {
        fila: 1,
        numero: '1',
        materia: 'Materia demo',
        carrera: 'DEMO',
        grupo: '27-3 DEMO A',
        comparte: '',
        cicloOrigen: '27-3',
      },
    ],
  });
  await person.goto(origin + '/reportes?fuente=moodle&periodo=p02');
  await person.getByRole('combobox', { name: 'Ciclo', exact: true }).click();
  await person.getByRole('option', { name: '27-3 · Operativo' }).click();
  await expect(person).toHaveURL(/periodo=27-3/);
  const direct = person.url();
  for (const path of ['/inicio', '/grupos', '/docentes', '/reportes']) {
    await person.goto(origin + path + '?fuente=moodle&periodo=27-3');
    await expect(person.getByRole('region', { name: 'Reporte de Moodle' })).toContainText(
      '1 imparticiones vinculadas',
    );
    await expect(
      person.getByRole('combobox', {
        name: path === '/reportes' ? 'Ciclo' : 'Periodo',
        exact: true,
      }),
    ).toContainText('27-3');
  }
  assert.equal((await person.request.get(origin + '/api/sistemas/ciclos')).status(), 403);
  await section.getByRole('button', { name: 'Cerrar ciclo' }).click();
  await expect(section).toContainText('Eliminación prevista');
  await mkdir('test-results/ciclos', { recursive: true });
  await admin.screenshot({ path: 'test-results/ciclos/vista-previa.png', fullPage: true });
  await section.getByRole('button', { name: 'Confirmar cierre de 27-3' }).click();
  await expect(section.getByRole('heading', { level: 2 })).toHaveText('27-3 · Cierre programado');
  clock = Date.parse((await cycles.get('27-3')).closedAt);
  await person.getByRole('navigation',{name:'Navegación principal'}).getByRole('link',{name:'Inicio',exact:true}).click();
  await expect(person.getByRole('heading',{name:'Ciclo cerrado'})).toBeVisible();
  await person.setViewportSize({ width: 320, height: 720 });
  assert.equal((await person.goto(direct)).status(), 410);
  await expect(person.getByRole('heading', { name: 'Ciclo cerrado' })).toBeVisible();
  await expect(person.getByRole('link', { name: 'Ir al ciclo vigente' })).toHaveAttribute(
    'href',
    /periodo=p02/,
  );
  assert.deepEqual(
    (await new AxeBuilder({ page: person }).analyze()).violations.map((v) => v.id),
    [],
  );
  await person.screenshot({ path: 'test-results/ciclos/ciclo-cerrado-320.png' });
  await admin.getByRole('button', { name: 'Actualizar estados' }).click();
  await expect(section.getByRole('heading', { level: 2 })).toHaveText(
    '27-3 · Cerrado · en resguardo',
  );
  await section.getByRole('button', { name: 'Reabrir ciclo' }).click();
  await expect(section.getByRole('heading', { level: 2 })).toHaveText('27-3 · Habilitado');
  await person.goto(direct);
  await expect(person.getByRole('region', { name: 'Reporte de Moodle' })).toContainText(
    '1 imparticiones vinculadas',
  );
  await section.getByRole('button', { name: 'Cerrar ciclo' }).click();
  await section.getByRole('button', { name: 'Confirmar cierre de 27-3' }).click();
  await expect(section.getByRole('heading', { level: 2 })).toHaveText('27-3 · Cierre programado');
  const reopen = section.getByRole('button', { name: 'Reabrir ciclo' });
  await expect(reopen).toBeEnabled();
  const due = Date.parse((await cycles.get('27-3')).due);
  clock = due - 5000;
  // Deliberately unrelated browser wall time; only elapsed time should advance the server deadline.
  // Keep real paints so the DOM can reflect each instant while the deadline clock is paused.
  const paint = await admin.evaluateHandle(() => ({
    requestAnimationFrame: window.requestAnimationFrame,
    cancelAnimationFrame: window.cancelAnimationFrame,
  }));
  await admin.clock.install({ time: new Date('2033-03-01T00:00:00Z') });
  await admin.clock.pauseAt(new Date('2033-03-01T00:00:05Z'));
  await admin.evaluate(frames => { Object.assign(window, frames); }, paint);
  const refreshed = admin.waitForResponse(r => r.url().endsWith('/api/perfil'));
  await admin.getByRole('button', { name: 'Actualizar estados' }).dispatchEvent('click');
  await refreshed;
  clock = due - 1;
  await admin.clock.runFor(4999);
  await expect(section.getByRole('heading', { level: 2 })).toHaveText('27-3 · Cerrado · en resguardo');
  await expect(reopen).toBeEnabled();
  clock = due;
  await admin.clock.runFor(1);
  await expect(reopen).toBeDisabled();
  await expect(section).toContainText('El plazo de reapertura ha vencido.');
  clock += 60000;
  await admin.clock.fastForward(60000);
  await expect(reopen).toBeDisabled();
  assert.equal((await cycles.get('27-3')).state, 'closed');
  await admin.clock.resume();
  await admin.reload();
  await expect(reopen).toBeDisabled();
  await admin.screenshot({ path: 'test-results/ciclos/plazo-vencido.png', fullPage: true });
});
