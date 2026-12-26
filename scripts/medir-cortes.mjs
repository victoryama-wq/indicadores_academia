import { demoEdition } from './fixtures/di.mjs';
// Node 22, Firestore en loopback. Solo datos generados. Ejecutar en proceso independiente.
import assert from 'node:assert/strict';
import { createHash, createHmac, randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { academicCuts } from '../preview/functions/moodle/academic-cuts.mjs';
import { firestoreBatchStore } from '../preview/functions/moodle/batch-store.mjs';
import { runBatch } from '../preview/functions/moodle/cycle-batch.mjs';
import { cycleCatalog } from '../preview/functions/cycles.mjs';
import { accessDirectory } from '../preview/functions/directory.mjs';
import { previewGateway } from '../preview/functions/gateway.mjs';
import { measure, storage, instrument } from './m7/metricas.mjs';
import { sample, program, modality, size } from './m7/lector.mjs';

assert.match(process.env.FIRESTORE_EMULATOR_HOST ?? '', /^127\.0\.0\.1:\d+$/);
const require = createRequire(new URL('../preview/functions/package.json', import.meta.url));
const { initializeApp, deleteApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const scenarios = {
  control: [6, 1, false],
  media: [150, 3, false],
  operativa: [450, 7, false],
  ampliada: [450, 7, true],
};
const coherent = process.argv.includes('--coherente');
const selected = process.argv.slice(2).filter((arg) => arg !== '--coherente');
instrument();

async function run([count, units, extended]) {
  const key = 'demo-m7-' + randomUUID().slice(0, 8);
  const app = initializeApp({ projectId: key }, key);
  const db = getFirestore(app);
  const cycles = cycleCatalog(db);
  const batches = firestoreBatchStore(db, cycles.ensure, demoEdition);
  const cuts = academicCuts(db, batches, 'p02', cycles.ensure);
  const registry = accessDirectory(db, () => new Date('2027-01-04T12:00Z'));
  const { rows, reader, requestReader, control, calls } = sample(count, units, extended);
  const claims = (uid) => ({
    uid,
    email: uid + '@tecplayacar.edu.mx',
    email_verified: true,
    firebase: { sign_in_provider: 'google.com' },
  });
  const gateway = previewGateway({
    directory: fileURLToPath(new URL('../preview/functions/app/browser', import.meta.url)),
    auth: { verifySessionCookie: async (uid) => claims(uid) },
    systemsUid: () => 'sis',
    origin: () => origin,
    registry,
    cycles,
    batchStore: batches,
    cutStore: cuts,
    catalogReader: () => requestReader(coherent),
    identifyStudent: (id, value) =>
      createHmac('sha256', key)
        .update(id + ':' + value)
        .digest('hex'),
  });
  const server = gateway.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  const stats = {
    coherent,
    courses: count,
    units,
    syntheticPerCourse: extended ? units * 2 : 0,
    groups: Object.fromEntries(
      Object.entries(Object.groupBy(rows, (_, i) => size(i + 1))).map(([size, rows]) => [
        size,
        rows.length,
      ]),
    ),
  };
  const send = async (params, uid = 'sis', status = params.action === 'collect' ? 204 : 200) => {
    const response = await fetch(origin + '/api/cortes/p02?' + new URLSearchParams(params), {
      method: params.action ? 'POST' : 'GET',
      redirect: 'error',
      headers: { Cookie: '__session=' + uid, Origin: origin, Accept: 'application/json' },
    });
    const body = await response.text();
    assert.equal(response.status, status, JSON.stringify(params) + ' ' + body.slice(0, 110));
    return { bytes: Buffer.byteLength(body), data: body && response.ok ? JSON.parse(body) : null };
  };
  const grant = (code) => ({
    program: code,
    group: '*',
    modality: '*',
    start: '2027-01-01',
    end: null,
  });
  const user = (uid, revision, grants, active = true) =>
    registry.change(
      {
        action: 'user',
        role: uid === 'coord' ? 'coordinacion' : 'direccion',
        email: claims(uid).email,
        active,
        revision,
        grants,
      },
      'sis',
    );
  const programs = [...new Set(rows.map((r) => r.carrera))];
  const all = programs.map(grant);
  const first = { ...all[0], modality: 'Virtual' };
  const setup = async () => {
    for (const code of programs) await db.doc('academiaCarreras/' + code).set({ code, name: code });
    for (const [uid, grants] of [
      ['coord', [first]],
      ['dir', all],
    ]) {
      await user(uid, 0, grants);
      assert.ok(await registry.resolve(claims(uid), true));
    }
  };
  const batch = (revision) =>
    runBatch(batches, reader, 'p02', {
      revision,
      rows,
      sourceHash: String(revision + 1).repeat(64),
    });
  const post = (action, id, course) => ({
    action,
    ...(id ? { id } : {}),
    ...(course ? { course } : {}),
  });
  const begin = async () => (await send(post('begin'))).data;
  const save = (action, id, course, status) => send(post(action, id, course), 'sis', status);
  const verifyRows = (list, course) => {
    assert.equal(list.length, units * (extended ? 3 : 1));
    for (const task of list) {
      assert.equal(task.evidence.rows.length, size(course));
      assert.equal(task.evidence.expected, null);
      if (task.id % 100 <= units) {
        assert.equal(task.evidence.rows[0].bookGrade, 0);
        assert.equal(task.evidence.rows[0].state, 'pendientes');
        assert.equal(task.evidence.rows[1].state, 'calificadas');
      } else assert.equal(task.evidence.rows[0].state, 'revisar');
    }
  };
  try {
    await setup();
    stats.batch = await measure(async () => {
      await batch(0);
    });
    assert.equal(calls.services.core_course_search_courses, count);
    let id;
    stats.generate = await measure(async (request) => {
      const created = await request(() => send(post('begin')), 'begin');
      id = created.id;
      assert.equal(created.courses.length, count);
      for (const course of created.courses)
        await request(() => save('collect', id, course), 'collect');
      assert.equal((await request(() => save('finish', id), 'finish')).id, id);
    });
    const tasks = count * units * (extended ? 3 : 1);
    assert.equal(calls.snapshot, tasks);
    assert.equal(calls.synthetic, extended ? count * units * 2 : 0);
    assert.equal(calls.catalog, count + tasks);
    const services = () => Object.values(calls.services).reduce((sum, n) => sum + n, 0);
    const initialCalls = services();
    if (coherent) {
      assert.equal(initialCalls, count + count * (4 + 3 * units));
      for (const name of [
        'mod_assign_get_submissions',
        'mod_assign_get_grades',
        'mod_assign_list_participants',
      ])
        assert.equal(calls.services[name], count * units);
    } else assert.equal(initialCalls, count + count + 8 * count * units + calls.synthetic);
    stats.reader = structuredClone(calls);
    stats.stored = await storage(db, id);
    assert.deepEqual(stats.stored.coverage, { courses: count, tasks, verified: tasks });
    if (count === 450) assert.ok(stats.stored.splitCourses > 0);
    const hashes = new Map();
    const evidence = { pairs: 0, graded: 0, pending: 0, bookZero: 0 };
    function fingerprint(list, course) {
      const hash = createHash('sha256');
      for (const task of list) {
        const { readAt, rows, ...population } = task.evidence;
        const { evidence: ignored, ...info } = task;
        hash.update(JSON.stringify([info, population]));
        for (const [index, pair] of rows.entries()) {
          const uid = course * 1000 + index + 1;
          const expected = createHmac('sha256', key)
            .update(id + ':TUP' + uid)
            .digest('hex');
          assert.equal(pair.student, expected);
          hash.update(JSON.stringify({ ...pair, student: uid }));
          evidence.pairs++;
          if (pair.state === 'calificadas') evidence.graded++;
          if (pair.state === 'pendientes') evidence.pending++;
          if (pair.bookGrade === 0) evidence.bookZero++;
        }
      }
      hashes.set(course, hash.digest('hex'));
    }
    async function open(uid, params, request) {
      const saved = await request(() => send(params, uid));
      assert.equal(saved.id, id);
      const allowed = rows
        .map((_, i) => i + 1)
        .filter(
          (n) =>
            uid !== 'coord' || (program(n) === first.program && modality(n) === first.modality),
        );
      assert.deepEqual(
        saved.courses.map((c) => c.id).toSorted((a, b) => a - b),
        allowed,
      );
      let next = 0;
      const results = [];
      async function worker() {
        while (next < saved.courses.length) {
          const course = saved.courses[next++].id;
          const list = await request(() => send({ id, course }, uid));
          verifyRows(list, course);
          if (uid === 'sis') fingerprint(list, course);
          results.push(list);
        }
      }
      await Promise.all(Array.from({ length: Math.min(3, allowed.length) }, worker));
      assert.equal(results.length, allowed.length);
      return saved.day;
    }
    let day;
    stats.byId = await measure(async (request) => {
      day = await open('sis', { id }, request);
    });
    assert.equal(hashes.size, count);
    stats.evidence = {
      ...evidence,
      sha256: createHash('sha256')
        .update(JSON.stringify([...hashes].sort(([a], [b]) => a - b)))
        .digest('hex'),
    };
    assert.match(day, /^\d{4}-\d{2}-\d{2}$/);
    stats.concurrent = await measure(async (request) => {
      await Promise.all([open('dir', { day }, request), open('coord', {}, request)]);
    });
    assert.equal(stats.byId.fs.writes + stats.concurrent.fs.writes, 0);
    assert.deepEqual(calls, stats.reader);
    stats.extraReaderCalls = services() - initialCalls;
    if (count === 6) {
      const latest = async (expected) => assert.equal((await send({})).data.id, expected);
      const retained = async () => {
        await latest(id);
        assert.equal((await send({ day })).data.id, id);
        verifyRows((await send({ id, course: 1 })).data, 1);
      };
      const before = (await send({ id, course: 1 }, 'dir')).data;
      await send(post('begin'), 'coord', 403);
      await send({ id, course: 2 }, 'coord', 403);
      await user('coord', 2, [all[1]]);
      await send({ id, course: 1 }, 'coord', 403);
      verifyRows((await send({ id, course: 2 }, 'coord')).data, 2);
      await user('coord', 3, [all[1]], false);
      await send({ id, course: 2 }, 'coord', 403);
      await send({ id }, 'coord', 403);
      assert.deepEqual((await send({ id, course: 1 }, 'dir')).data, before);
      assert.deepEqual(calls, stats.reader);
      const failed = await begin();
      await save('collect', failed.id, 1);
      control.fail = true;
      await save('collect', failed.id, 2, 503);
      control.fail = false;
      await save('finish', failed.id, undefined, 409);
      await retained();
      const stale = await begin();
      // Barrera explícita dentro de la lectura, sin esperas temporizadas.
      const entered = Promise.withResolvers(),
        resume = Promise.withResolvers();
      control.hold = () => {
        entered.resolve();
        return resume.promise;
      };
      const inFlight = save('collect', stale.id, 1, 409);
      try {
        await Promise.race([
          entered.promise,
          inFlight.then(() => {
            throw Error('La lectura terminó antes de la barrera');
          }),
        ]);
        await batch(1);
      } finally {
        resume.resolve();
        control.hold = null;
      }
      await inFlight;
      const marker = db.doc('academiaCortes/p02/lecturas/' + stale.id + '/imparticiones/1');
      assert.equal((await marker.get()).exists, false);
      const orphanPages = await db.collectionGroup('paginas').get();
      stats.latePages = orphanPages.docs.filter((doc) =>
        doc.ref.path.startsWith(marker.path + '/'),
      ).length;
      assert.equal(stats.latePages, 0, 'Se escribió una página tras cambiar la versión de SPAI');
      await retained();
      const old = await begin();
      for (const course of old.courses) await save('collect', old.id, course);
      const newer = await begin();
      await save('finish', old.id, undefined, 409);
      await retained();
      control.partial = true;
      for (const course of newer.courses) await save('collect', newer.id, course);
      await save('finish', newer.id);
      await save('finish', old.id, undefined, 409);
      const snapshot = structuredClone(calls);
      await latest(newer.id);
      const partial = (await send({ id: newer.id, course: 1 })).data;
      assert.equal(partial[0].notice, 'Catálogo parcial');
      assert.equal(partial[0].evidence, null);
      verifyRows(partial.slice(1), 1);
      assert.deepEqual((await send({ id, course: 1 })).data, before);
      const saved = await db.doc('academiaCortes/p02/guardados/' + newer.id).get();
      assert.deepEqual(saved.get('coverage'), { courses: 6, tasks: 7, verified: 6 });
      assert.deepEqual(calls, snapshot);
      stats.integrity = {
        failed: 503,
        incomplete: 409,
        revisionChanged: 409,
        superseded: 409,
        modifiedScope: 403,
        revoked: 403,
        partial: saved.get('coverage'),
      };
    }
    return stats;
  } finally {
    await new Promise((done) => server.close(done));
    await deleteApp(app);
  }
}

for (const name of selected.length ? selected : Object.keys(scenarios)) {
  assert.ok(Object.hasOwn(scenarios, name), 'Escenario desconocido');
  console.log(JSON.stringify({ name, ...(await run(scenarios[name])) }));
}
