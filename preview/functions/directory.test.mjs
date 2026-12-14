import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { initializeApp, deleteApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { after, before, create, transfer } from '../../scripts/fixtures/directory-contract.mts';
import { previewGateway } from './gateway.mjs';
import { firestoreBatchStore } from './moodle/batch-store.mjs';
import { accessDirectory } from './directory.mjs';
import { permitsCourse, scopeCycle } from './access.mjs';

test('cinco altas previas, vinculación, transferencia concurrente y sustitución en la sesión abierta', async (t) => {
  assert.match(process.env.FIRESTORE_EMULATOR_HOST ?? '', /^127\.0\.0\.1:\d+$/);
  const projectId = 'demo-accesos-' + randomUUID().slice(0, 8);
  const app = initializeApp({ projectId }, projectId);
  t.after(() => deleteApp(app));
  const directory = accessDirectory(getFirestore(app), () => new Date('2026-12-10T12:00:00Z'));
  const change = (body) => directory.change(body, 'sistemas-ficticio');
  const people = Array.from({ length: 5 }, (_, i) => ({
    email: 'fixture' + i + '@tecplayacar.edu.mx',
    uid: 'uid-' + i,
  }));
  const grant = (program) => ({
    program,
    modality: 'Virtual',
    group: '*',
    start: '2026-12-01',
    end: null,
  });
  const read = (person, bind = false) => directory.resolve(person, bind);
  for (const code of ['A', 'B', 'C', 'D', 'E', 'F'])
    await getFirestore(app)
      .collection('academiaCarreras')
      .doc(code)
      .set({ code, name: 'Carrera ' + code });
  for (const [i, person] of people.entries()) {
    const program = 'ABCDE'[i];
    await change({
      action: 'user',
      email: person.email,
      role: 'coordinacion',
      active: true,
      revision: 0,
      grants: (i ? [program] : ['A', 'F']).map(grant),
    });
    assert.equal(await read(person), null);
    const access = await read(person, true);
    for (const cycle of ['p01', 'p02', '27-3']) {
      const courses = Array.from('ABCDEF', (program) => ({ program, modality: 'Virtual' }));
      assert.deepEqual(
        scopeCycle(access, { cycle, courses }).courses.map((c) => c.program),
        i ? [program] : ['A', 'F'],
      );
      assert.equal(permitsCourse(access, cycle, { program, modality: 'Presencial' }), false);
    }
  }
  assert.equal(await read({ ...people[4], uid: 'otra' }, true), null);
  await change({
    action: 'approveIdentity',
    email: people[4].email,
    revision: 3,
    pendingUid: 'otra',
  });
  assert.equal(await read(people[4]), null);
  assert.equal((await read({ ...people[4], uid: 'otra' })).role, 'coordinacion');
  const transfer = {
    action: 'transfer',
    email: people[0].email,
    target: people[1].email,
    revision: 2,
    targetRevision: 2,
    programs: ['F'],
    deactivate: false,
  };
  const attempts = await Promise.allSettled([change(transfer), change(transfer)]);
  assert.deepEqual(attempts.map((r) => r.status).sort(), ['fulfilled', 'rejected']);
  assert.deepEqual(
    (await read(people[0])).grants.map((g) => g.program),
    ['A'],
  );
  assert.deepEqual(
    (await read(people[1])).grants.map((g) => g.program),
    ['B', 'F'],
  );
  await change({ ...transfer, revision: 3, targetRevision: 3, programs: ['A'], deactivate: true });
  assert.equal(await read(people[0]), null);
  assert.equal(await read(people[0], true), null);
  assert.deepEqual(
    (await read(people[1])).grants.map((g) => g.program),
    ['B', 'F', 'A'],
  );
  assert.equal((await directory.list()).history.filter((h) => h.action === 'transfer').length, 2);
});

test('contrato HTTP del directorio anterior, alta sin carreras, rechazo y relevo', async (t) => {
  assert.match(process.env.FIRESTORE_EMULATOR_HOST ?? '', /^127\.0\.0\.1:\d+$/);
  const projectId = 'demo-contrato-' + randomUUID().slice(0, 8);
  const app = initializeApp({ projectId }, projectId);
  t.after(() => deleteApp(app));
  const db = getFirestore(app);
  let now = '2027-01-05T04:59:59.000Z';
  const registry = accessDirectory(db, () => new Date(now));
  // Datos anteriores al catálogo Saeko, sin metadatos de importación ni solicitud pendiente.
  const key = createHash('sha256').update(transfer.email).digest('hex');
  await db.doc('academiaCarreras/LAF').set({ code: 'LAF', name: 'Programa ficticio' });
  await db.doc('academiaUsuarios/' + key).set({
    uid: 'anterior-demo',
    email: transfer.email,
    revision: 4,
    active: true,
    role: 'direccion',
    grants: [
      { program: 'LAF', modality: 'Virtual', group: 'A', start: '2027-01-04', end: '2027-01-04' },
    ],
  });
  const claims = (uid) => ({
    uid,
    email: uid + '@tecplayacar.edu.mx',
    email_verified: true,
    firebase: { sign_in_provider: 'google.com' },
  });
  let enabled = [{ id: 'p02', name: '27-2' }];
  const gateway = previewGateway({
    directory: fileURLToPath(new URL('./app/browser/', import.meta.url)),
    cycles: { enabled: async () => enabled },
    registry,
    batchStore: firestoreBatchStore(db),
    auth: { verifySessionCookie: async (uid) => claims(uid) },
    systemsUid: () => 'sistemas-demo',
    origin: () => origin,
  });
  const server = gateway.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((done) => server.close(done)));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const request = (uid, body) =>
    fetch(origin + '/api/sistemas/directorio' + (enabled.length ? '?periodo=p02' : ''), {
      method: body ? 'POST' : 'GET',
      headers: {
        Origin: origin,
        Cookie: '__session=' + uid,
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
  const send = (body) => request('sistemas-demo', body);
  const read = async () => {
    const response = await send();
    assert.equal(response.status, 200);
    const data = await response.json();
    data.users.sort((a, b) => a.email.localeCompare(b.email));
    return data;
  };

  assert.equal((await request('anterior-demo')).status, 403);
  assert.equal((await send(create)).status, 204);
  assert.deepEqual(await read(), before);
  const recipient = claims('nueva-demo');
  const source = claims('anterior-demo');
  assert.equal(await registry.resolve(recipient, true), null);
  const grant = await registry.resolve(source);
  const course = { program: 'LAF', modality: 'Virtual', groups: ['A'] };
  assert.equal(grant.role, 'direccion');
  assert.equal(permitsCourse(grant, 'p02', course), true);

  for (const field of ['role', 'active', 'grants']) {
    const incomplete = { ...create, revision: 1 };
    delete incomplete[field];
    assert.equal((await send(incomplete)).status, 400, field);
  }
  assert.equal((await send({ ...create, revision: 1, grants: [{ program: 'LAF' }] })).status, 400);
  assert.equal((await send({ ...transfer, targetRevision: undefined })).status, 409);
  assert.deepEqual(await read(), before);

  now = '2027-01-05T04:59:59.500Z';
  assert.equal((await send(transfer)).status, 204);
  assert.equal((await send(transfer)).status, 409);
  assert.deepEqual(await read(), after);
  assert.equal(await registry.resolve(source), null);
  const access = await registry.resolve(recipient, true);
  assert.equal(access.role, 'coordinacion');
  assert.equal(permitsCourse(access, 'p02', course), true);
  assert.equal(permitsCourse(access, '27-3', { ...course, groups: ['A', 'B'] }), false);
  assert.equal(permitsCourse(access, 'p02', { ...course, modality: 'Presencial' }), false);
  assert.equal((await request('nueva-demo', create)).status, 403);
  now = '2027-01-05T05:00:00.000Z';
  assert.equal(await registry.resolve(recipient), null);

  enabled = [];
  const offline = await read();
  assert.equal(Object.hasOwn(offline, 'coverage'), false);
  assert.equal(offline.careers[0].state, 'Sin ciclo habilitado');
  assert.equal(offline.users[1].accessStatus, 'Sin acceso · Asignación vencida');
  assert.equal(offline.users[1].linked, true);
  assert.equal(offline.users[1].revision, 3);
  assert.equal(offline.history.filter((event) => event.action === 'transfer').length, 1);

  // Una ficha dañada no equivale a un directorio vacío ni a una ficha preparada.
  const damaged = db.doc('academiaUsuarios/incompleta-demo');
  await damaged.set({ active: true, role: 'coordinacion', revision: 1 });
  assert.equal((await send()).status, 503);
  await damaged.delete();
  assert.deepEqual(await read(), offline);
});
