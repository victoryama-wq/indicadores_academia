import assert from 'node:assert/strict';
import test from 'node:test';
import { randomUUID } from 'node:crypto';
import { initializeApp, deleteApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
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
    await getFirestore(app).collection('academiaCarreras').doc(code).set({ code, name: 'Carrera ' + code });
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
