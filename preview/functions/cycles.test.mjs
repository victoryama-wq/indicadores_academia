import { demoEdition } from '../../scripts/fixtures/di.mjs';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { initializeApp, deleteApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { cycleCatalog } from './cycles.mjs';
import { previewGateway } from './gateway.mjs';
import { firestoreBatchStore } from './moodle/batch-store.mjs';
import { runBatch } from './moodle/cycle-batch.mjs';
import { academicCuts } from './moodle/academic-cuts.mjs';
import { accessDirectory } from './directory.mjs';

test('27-3 usa sus permisos, cruce y corte; cierre, reapertura y depuración reanudable con reloj de Cancún', async (t) => {
  assert.match(process.env.FIRESTORE_EMULATOR_HOST ?? '', /^127\.0\.0\.1:\d+$/);
  const projectId = 'demo-ciclos-' + randomUUID().slice(0, 8);
  const app = initializeApp({ projectId }, projectId);
  t.after(() => deleteApp(app));
  const db = getFirestore(app);
  let now = Date.parse('2027-01-04T17:00:00Z');
  const cycles = cycleCatalog(db, () => now),
    id = '27-3';
  const batches = firestoreBatchStore(db, cycles.ensure, demoEdition);
  const cutsFor = (cycle) => academicCuts(db, batches, cycle, cycles.ensure);
  const registry = accessDirectory(db, () => new Date(now));
  const person = { uid: 'coordinacion', email: 'coordinacion-ficticia@tecplayacar.edu.mx' };
  await db.doc('academiaCarreras/DEMO').set({ code: 'DEMO', name: 'Programa ficticio' });
  await registry.change(
    {
      action: 'user',
      revision: 0,
      email: person.email,
      role: 'coordinacion',
      active: true,
      grants: [{ program: 'DEMO', modality: '*', group: '*', start: '2026-12-01' }],
    },
    'sis',
  );
  await registry.resolve(person, true);
  await cycles.change({ id, action: 'create', revision: 0 });
  await assert.rejects(cycles.ensure(id), { status: 410 });
  await cycles.change({ id, action: 'enable', revision: 1 });
  assert.equal((await cycles.enabled()).length, 3);
  const row = {
    fila: 1,
    numero: '1',
    materia: 'Asignatura ficticia',
    grupo: '27-3 DEMO A',
    carrera: 'DEMO',
    comparte: '',
    cicloOrigen: id,
  };
  let calls = 0;
  const reader = {
    searchCourses: async (name) => {
      assert.equal(name, '1 Asignatura ficticia ' + id);
      calls++;
      return [{ id: 701, fullname: '1 Asignatura ficticia 27-3' }];
    },
    catalog: async () => {
      calls++;
      return { courseId: 701, course: '1 Asignatura ficticia 27-3', activities: [] };
    },
  };
  await runBatch(batches, reader, id, { revision: 0, sourceHash: '1'.repeat(64), rows: [row] });
  const cuts = cutsFor(id);
  const attempt = await cuts.begin();
  await cuts.collect(attempt.id, 701, reader, () => 'ficticio');
  await cuts.finish(attempt.id);
  const cutId = attempt.id;
  const gateway = previewGateway({
    cycles,
    cutsFor,
    registry,
    batchStore: batches,
    origin: () => origin,
    systemsUid: () => 'sis',
    directory: process.cwd(),
    auth: {
      verifySessionCookie: async (uid) => ({
        ...person,
        uid,
        firebase: { sign_in_provider: 'google.com' },
        email_verified: true,
      }),
    },
    catalogReader: () => reader,
  });
  const server = gateway.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((done) => server.close(done)));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const ask = (path, method = 'GET', uid = person.uid) =>
    fetch(origin + path, {
      method,
      headers: { Accept: 'application/json', Origin: origin, Cookie: '__session=' + uid },
    });
  const cut = '/api/cortes/' + id + '?id=' + cutId;
  assert.deepEqual(
    (await (await ask(cut)).json()).courses.map((c) => c.id),
    [701],
  );
  const keep = db.doc('academiaCortes/p02/guardados/anterior');
  const orphan = db.doc(
    'academiaCortes/27-3/lecturas/incompleta/respuestas/sin-cabecera/paginas/0',
  );
  await keep.set({ control: true });
  await orphan.set({ demo: true });
  const preview = await cycles.preview(id);
  assert.ok(preview.counts['academiaCortes/lecturas/respuestas/paginas']);
  async function close() {
    const p = await cycles.preview(id);
    await cycles.change({ id, action: 'close', revision: p.revision, closedAt: p.closedAt });
    now = Date.parse(p.closedAt);
    return cycles.get(id);
  }
  const first = await close();
  const startCalls = calls;
  for (const path of ['/inicio', '/grupos', '/docentes', '/reportes']) {
    const response = await ask(path + '?fuente=moodle&periodo=27-3');
    assert.equal(response.status, 410);
    assert.match(await response.text(), /Ir al ciclo vigente/);
  }
  assert.equal((await ask(cut)).status, 410);
  assert.equal((await ask(cut + '&course=701')).status, 410);
  assert.equal((await ask('/api/sistemas/reportes/27-3?curso=701')).status, 410);
  assert.equal((await ask('/api/cortes/27-3?action=begin', 'POST', 'sis')).status, 410);
  assert.equal((await ask('/api/sistemas/cruces/27-3', 'POST', 'sis')).status, 410);
  assert.equal(
    (await cycles.enabled()).some((c) => c.id === id),
    false,
  );
  assert.equal(calls, startCalls);
  const remaining = async () => (await cycles.list()).find((c) => c.id === id).reopenForMs;
  now = Date.parse(first.due) - 1;
  assert.equal(await remaining(), 1);
  await cycles.change({ id, action: 'reopen', revision: first.revision });
  assert.equal((await ask(cut)).status, 200);
  now += 3600000;
  const last = await close();
  now = Date.parse(last.due) - 1;
  assert.equal(await cycles.purge(id, last.generation), false);
  assert.equal((await orphan.get()).exists, true);
  for (const offset of [0, 60000]) {
    now = Date.parse(last.due) + offset;
    assert.equal(await remaining(), 0);
    await assert.rejects(cycles.change({ id, action: 'reopen', revision: last.revision }), {
      status: 409,
    });
    assert.deepEqual(await cycles.get(id), last);
    assert.equal((await orphan.get()).exists, true);
  }
  assert.equal(await cycles.purge(id, first.generation), false);
  assert.equal((await orphan.get()).exists, true);
  assert.equal(await cycles.purge(id, last.generation, 1), false);
  assert.equal((await cycles.get(id)).state, 'purging');
  await assert.rejects(
    cycles.change({ id, action: 'reopen', revision: (await cycles.get(id)).revision }),
    { status: 409 },
  );
  const restarted = cycleCatalog(db, () => now);
  for (let n = 0; n < 30 && (await restarted.get(id)).state !== 'purged'; n++)
    await restarted.purge(id, last.generation, 3);
  const done = await restarted.get(id);
  assert.equal(done.state, 'purged');
  assert.deepEqual(done.counts, preview.counts);
  assert.deepEqual((await cycles.preview(id)).counts, {});
  assert.equal(await cycles.purge(id, last.generation), false);
  assert.equal((await orphan.get()).exists, false);
  assert.equal((await keep.get()).exists, true);
  assert.equal((await registry.list()).users.length, 1);
  assert.equal((await registry.resolve(person, false)).role, 'coordinacion');
});
