import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { initializeApp, deleteApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { moodleReader } from './reader.mjs';
import { validateRows, resolveBatch, runBatch } from './cycle-batch.mjs';
import { firestoreBatchStore } from './batch-store.mjs';

const row = (fila, numero, grupo = '27-1 DEMO A') => ({
  fila,
  numero,
  grupo,
  materia: 'Materia demo',
  carrera: 'Demo',
  comparte: '',
  cicloOrigen: '27-1',
});
const course = (id, number) => ({ id, fullname: number + '. Materia demo 27-1' });
const rows = [
  { ...row(4, '005'), comparte: '27-1 DEMO B' },
  row(5, '5'),
  row(6, '6'),
  row(7, '7'),
  row(8, '7', '27-1 DEMO B'),
  row(9, '8', '27-1 ING-FCS A'),
];
const sourceHash = 'a'.repeat(64);
const courses = [course(50, '005'), course(61, '6'), course(62, '6'), course(70, '7')];

test('clasifica una vez cada fila, incluidos grupos compartidos, y conserva los ceros', () => {
  const result = resolveBatch('p01', validateRows('p01', rows), courses);
  assert.deepEqual(result.counts, {
    received: 6,
    excluded: 1,
    eligible: 5,
    linked: 1,
    missing: 1,
    review: 3,
  });
  assert.deepEqual(result.links, [{ fila: 4, courseId: 50 }]);
  assert.deepEqual(
    result.exceptions.map((r) => r.fila),
    [5, 6, 7, 8],
  );
  assert.match(result.exceptions[1].reason, /Más de un curso/);
  assert.match(result.exceptions[2].reason, /Varias imparticiones/);
  assert.throws(() => validateRows('p02', rows));
  assert.throws(() => validateRows('p01', [{ ...rows[0], docente: 'Demo' }]));
});

test('una búsqueda parcial falla incluso cuando devuelve candidatos', async () => {
  const reader = moodleReader('ficticio', async () =>
    Response.json({ courses, total: courses.length + 1 }),
  );
  let completed;
  const store = {
    begin: async () => ({ rows, revision: 1 }),
    finish: async (_c, _v, _r, result) => {
      completed = result;
    },
  };
  await assert.rejects(runBatch(store, reader, 'p01', { revision: 0, rows, sourceHash }), {
    status: 503,
  });
  assert.equal(completed, null);
});

test(
  'Firestore conserva versiones, resultados y el orden de las ejecuciones',
  {
    skip: !process.env.FIRESTORE_EMULATOR_HOST && 'Requiere el emulador de Firestore',
  },
  async (t) => {
    assert.match(process.env.FIRESTORE_EMULATOR_HOST, /^(?:127\.0\.0\.1|localhost):\d+$/);
    const name = 'demo-cruce-' + randomUUID().slice(0, 8);
    const app = initializeApp({ projectId: name }, name);
    t.after(() => deleteApp(app));
    const db = getFirestore(app);
    const store = firestoreBatchStore(db);
    const reader = { searchCourses: async () => courses };
    const run = (body, source = reader) => runBatch(store, source, 'p01', body);
    await run({ revision: 0, rows, sourceHash });
    const first = await store.state('p01');
    assert.equal(first.result.serial, 1);
    assert.equal(first.result.exceptions.length, 4);
    assert.deepEqual(await store.offering('p01',50),{program:'Demo', groups:['27-1 DEMO A','27-1 DEMO B'], version:1});
    assert.equal(await store.offering('p02',50),null);
    assert.equal(await store.offering('p01',61),null);
    const version = first.version;
    await run({ revision: 1, rows, sourceHash });
    const again = await firestoreBatchStore(db).state('p01');
    assert.equal(again.versions.length, 1);
    assert.deepEqual(again.result.counts, first.result.counts);
    assert.equal((await store.state('p02')).result, null);
    const stale = await store.begin('p01', version, null, 2);
    const newer = rows.slice(0, 1);
    await assert.rejects(
      run(
        { revision: 3, rows: newer, sourceHash },
        {
          searchCourses: async () => {
            throw Error();
          },
        },
      ),
      { status: 503 },
    );
    const failed = await store.state('p01');
    assert.equal((await store.offering('p01',50)).version,1);
    assert.equal(failed.status, 'incomplete');
    assert.deepEqual(failed.result, again.result);
    assert.equal(failed.versions.length, 2);
    await run({ revision: 4, version: failed.version });
    await assert.rejects(
      store.finish('p01', version, stale.revision, resolveBatch('p01', rows, courses)),
      { status: 409 },
    );
    await assert.rejects(run({ revision: 4, version }), { status: 409 });
    const final = await store.state('p01');
    assert.equal((await store.offering('p01',50)).version,2);
    assert.equal(final.version, failed.version);
    assert.equal(final.result.serial, 2);
    assert.equal(final.result.counts.linked, 1);
    // Exercise multiple Firestore documents with the operating batch size.
    const large = Array.from({ length: 730 }, (_, i) => ({
      ...row(i + 2, String(i + 1), '27-2 DEMO A'),
      cicloOrigen: '27-2',
    }));
    const batchReader = {
      searchCourses: async () =>
        large.map((r) => ({ id: r.fila, fullname: r.numero + '. Materia demo 27-2' })),
    };
    await runBatch(store, batchReader, 'p02', { revision: 0, sourceHash, rows: large });
    const largeState = await store.state('p02');
    await runBatch(store, batchReader, 'p02', { revision: 1, version: largeState.version });
    assert.equal((await store.state('p02')).result.counts.linked, 730);
    assert.deepEqual((await store.state('p01')).result, final.result);
    const page = await db
      .doc('academiaCrucesSpai/p01/versiones/' + final.version + '/resultado/0')
      .get();
    assert.deepEqual(JSON.parse(page.get('payload').toString()), [{ fila: 4, courseId: 50 }]);
  },
);
