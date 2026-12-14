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
  const partial = await read();
  assert.equal(partial.issues.length, 1);
  assert.match(partial.issues[0].reference, /^[a-f0-9]{12}$/);
  assert.deepEqual(partial.users, offline.users);
  assert.deepEqual(partial.history, offline.history);
  assert.deepEqual((await damaged.get()).data(), {
    active: true,
    role: 'coordinacion',
    revision: 1,
  });
  await damaged.delete();
  assert.deepEqual(await read(), offline);
});

test('aislamiento de fichas incompletas al resolver, escribir, transferir e importar', async (t) => {
  assert.match(process.env.FIRESTORE_EMULATOR_HOST ?? '', /^127\.0\.0\.1:\d+$/);
  const app = initializeApp({ projectId: 'demo-fichas-' + randomUUID().slice(0, 8) });
  t.after(() => deleteApp(app));
  const db = getFirestore(app);
  const registry = accessDirectory(db, () => new Date('2027-01-04T12:00Z'));
  const change = (body) => registry.change(body, 'sistemas-demo');
  const ref = (email) =>
    db.doc('academiaUsuarios/' + createHash('sha256').update(email).digest('hex'));
  await db.doc('academiaCarreras/LAF').set({ code: 'LAF', name: 'Programa demo' });
  await change(create);
  const grant = { program: 'LAF', modality: 'Virtual', group: 'A', start: '2027-01-04', end: null };
  const person = {
    email: transfer.email,
    uid: 'anterior-demo',
    revision: 4,
    role: 'direccion',
    active: true,
    grants: [grant],
  };
  const source = ref(person.email);
  const valid = ref(create.email);
  const previous = (await valid.get()).data();
  const incomplete = (data, field) =>
    Object.fromEntries(Object.entries(data).filter(([key]) => key !== field));
  for (const broken of [
    ...Object.keys(person).map((field) => incomplete(person, field)),
    ...Object.keys(grant).map((field) => ({
      ...person,
      grants: [grant, incomplete(grant, field)],
    })),
    { ...person, grants: [{ ...grant, cycle: 'p02' }] },
    { ...person, grants: [null] },
    { ...person, role: 'sistemas' },
    { ...person, active: 'false' },
    { ...person, email: create.email },
    { ...person, revision: 0 },
    { ...person, grants: [{ ...grant, end: '2026-01-01' }] },
  ]) {
    await source.set(broken);
    const data = await registry.list('usuarios');
    assert.equal(data.issues.length, 1);
    assert.deepEqual(
      data.users.map((u) => u.email),
      [create.email],
    );
    assert.equal(await registry.resolve(person, true), null);
    assert.equal(await registry.resolve({ ...person, uid: 'otro' }, true), null);
    assert.deepEqual((await source.get()).data(), broken);
  }
  for (const body of [
    transfer,
    { ...transfer, email: create.email, target: person.email, revision: 1, targetRevision: 4 },
    { ...create, email: person.email, revision: 4 },
    { action: 'approveIdentity', email: person.email, revision: 4 },
    { action: 'previewCatalog', csv: '' },
    { action: 'importCatalog', csv: '' },
  ]) {
    await assert.rejects(change(body), { status: 409 });
  }
  assert.deepEqual((await valid.get()).data(), previous);
  assert.equal((await registry.list('historial')).history.length, 1);
  const damaged = (await source.get()).data();
  await change({ ...create, revision: 1, grants: [grant] });
  assert.equal((await registry.list('historial')).history.length, 2);
  assert.equal(
    (await registry.resolve({ uid: 'nueva-demo', email: create.email }, true)).role,
    'coordinacion',
  );
  assert.deepEqual((await source.get()).data(), damaged);
});

test('límites y desempate de cursores con 105 movimientos simultáneos y catálogo extenso', async (t) => {
  assert.match(process.env.FIRESTORE_EMULATOR_HOST ?? '', /^127\.0\.0\.1:\d+$/);
  const app = initializeApp({ projectId: 'demo-paginas-' + randomUUID().slice(0, 8) });
  t.after(() => deleteApp(app));
  const db = getFirestore(app);
  const registry = accessDirectory(db);
  const batch = db.batch();
  for (let n = 0; n < 105; n++) {
    const code = 'D' + String(n).padStart(3, '0');
    const email = code.toLowerCase() + '@tecplayacar.edu.mx';
    batch.set(db.doc('academiaUsuarios/' + createHash('sha256').update(email).digest('hex')), {
      email,
      uid: null,
      active: true,
      role: 'coordinacion',
      grants: [],
      revision: 1,
    });
    batch.set(db.doc('academiaCarreras/' + code), {
      code,
      name: 'Demo',
      saeko: { plan: 'Ficticio' },
    });
    batch.set(db.doc('academiaHistorial/' + code), {
      actor: 'demo',
      action: 'user',
      at: '2027-01-04T12:00:00.000Z',
      changes: [{ email }],
    });
  }
  await batch.commit();
  const users = await registry.list('usuarios');
  assert.equal(new Set(users.users.map((u) => u.email)).size, 105);
  assert.equal(users.careers.length, 105);
  assert.ok(users.careers.every((c) => !c.saeko));
  assert.deepEqual(users.history, []);
  assert.equal((await registry.list()).history.length, 100);
  for (const view of ['carreras', 'historial']) {
    let cursor;
    const keys = [];
    do {
      const page = await registry.list(view, cursor);
      assert.deepEqual(page.users, []);
      assert.ok(page.careers.length <= 40 && page.history.length <= 20);
      const values =
        view === 'carreras'
          ? page.careers.map((c) => c.code)
          : page.history.map((h) => h.changes[0].email);
      keys.push(...values);
      cursor = page.next;
      assert.ok(keys.length <= 105);
    } while (cursor);
    assert.equal(keys.length, 105);
    assert.equal(new Set(keys).size, 105);
    assert.deepEqual(keys, view === 'carreras' ? keys.toSorted() : keys.toSorted().reverse());
    await assert.rejects(registry.list(view, 'mal/formado'), { status: 400 });
  }
});
