// Casos incluidos en el trabajo de Firestore de CI junto al control M7.
import assert from 'node:assert/strict';
import test from 'node:test';
import { laboratory } from '../../../scripts/m7/mixed-lab.mjs';
import { academicCuts } from './academic-cuts.mjs';
import { runBatch } from './cycle-batch.mjs';
import { limits } from './mixed-fragments.mjs';

const root = 'academiaCortes/p02/laboratorio/v2';
const quiz = 'mod_quiz_get_user_attempts';
const status = (code) => (error) => error.status === code;
const scenario = (title, fn) =>
  test('M10.3c · ' + title, { skip: !process.env.FIRESTORE_EMULATOR_HOST }, async (t) => {
    const setup = async (options) => {
      const lab = await laboratory(options);
      t.after(lab.close);
      return lab;
    };
    await fn(setup);
  });
async function complete(lab, id, courseId = 1, cursor = 0) {
  for (let i = 0; i < 100; i++) {
    const result = await lab.open().step('sis', { id, courseId, cursor });
    assert.equal(result.cursor, ++cursor);
    if (result.done) return result;
  }
  assert.fail('Sin progreso');
}

scenario(
  'lotes, recibos idempotentes y consolidación única conservan el corte anterior de tareas',
  async (setup) => {
    const lab = await setup({ policy: { students: 5 } });
    const { cuts, reader, batches, cycles, db, calls } = lab;
    const legacy = academicCuts(db, batches, 'p02', cycles.ensure);
    const old = await legacy.begin();
    await legacy.collect(old.id, 1, reader, (_, r) => 'demo-' + r.slice(3));
    await legacy.finish(old.id);
    const admin = { role: 'sistemas' };
    const previous = structuredClone(lab.legacyCalls);
    const firstManifest = await legacy.find(admin, { id: old.id });
    const original = await legacy.find(admin, { courseId: 1 });
    const { id } = await cuts.begin('sis');
    const request = { id, courseId: 1, cursor: 0 };
    const result = await cuts.step('sis', request);
    assert.equal(result.reason, 'lote');
    assert.deepEqual(result.next, ['quiz', 1, 12]);
    const first = structuredClone(calls);
    assert.deepEqual(await lab.open().step('sis', request), result);
    assert.deepEqual(calls, first);
    await assert.rejects(cuts.finish('sis', id), status(409));
    await complete(lab, id, 1, result.cursor);
    assert.equal(calls.methods[quiz], 18);
    const finished = await cuts.finish('sis', id);
    assert.deepEqual(finished.coverage, { courses: 1, tarea: 1, foro: 1, examen: 1 });
    assert.deepEqual(await cuts.finish('sis', id), finished);
    const frozen = structuredClone(calls);
    const saved = await cuts.find('sis', { id });
    assert.equal(saved.format, 2);
    for (const filter of [{}, { day: saved.day }, { id }])
      assert.deepEqual(await cuts.find('sis', filter), saved);
    const rows = await cuts.find('coord', { id, courseId: 1 });
    assert.equal(rows[0].pairs[0].bookGrade, 0);
    assert.equal(rows[1].pending, null);
    assert.equal(rows[2].pending, null);
    assert.equal(rows[2].counts.finished, 36);
    assert.ok(!JSON.stringify(rows).includes('username'));
    assert.deepEqual(calls, frozen);
    assert.deepEqual(await legacy.find(admin, { courseId: 1 }), original);
    for (const filter of [{}, { id: old.id }, { day: firstManifest.day }])
      assert.deepEqual(await legacy.find(admin, filter), firstManifest);
    assert.deepEqual(lab.legacyCalls, previous);
  },
);

scenario(
  'páginas de discusiones y mensajes sin repetir ni contar dos veces al reanudar',
  async (setup) => {
    const lab = await setup({
      threads: 51,
      students: () => 3,
      policy: { pages: 10, postsPerPage: 1 },
    });
    const { id } = await lab.cuts.begin('sis');
    await complete(lab, id);
    await lab.cuts.finish('sis', id);
    const forum = (await lab.cuts.find('sis', { id, courseId: 1 }))[1];
    assert.deepEqual(forum.counts, {
      participants: 1,
      interventions: 102,
      discussions: 51,
      replies: 51,
    });
    assert.equal(lab.calls.methods.mod_forum_get_forum_discussions, 2);
    assert.equal(lab.calls.methods.mod_forum_get_discussion_posts, 153);
  },
);

scenario(
  'error parcial y cancelación en curso preservan las respuestas válidas del lote',
  async (setup) => {
    const lab = await setup({ students: () => 12 });
    const { cuts, control, calls } = lab;
    const { id } = await cuts.begin('sis');
    const users = [];
    const cancel = new AbortController();
    control.before = ({ method, params }) => {
      if (method !== quiz) return;
      users.push(params.userid);
      if (params.userid === 6) throw Error('Servicio interrumpido');
    };
    const a = await cuts.step('sis', { id, courseId: 1, cursor: 0 });
    assert.equal(a.reason, 'servicio');
    assert.equal(await cuts.find('sis', { id }), null);
    await assert.rejects(cuts.finish('sis', id), status(409));
    control.before = ({ method, params }) => {
      if (method !== quiz) return;
      users.push(params.userid);
      if (params.userid === 9) cancel.abort();
    };
    const b = await lab
      .open()
      .step('sis', { id, courseId: 1, cursor: a.cursor, signal: cancel.signal });
    assert.equal(b.reason, 'cancelada');
    control.before = ({ method, params }) => {
      if (method === quiz) users.push(params.userid);
    };
    await complete(lab, id, 1, b.cursor);
    await cuts.finish('sis', id);
    assert.equal(users.filter((n) => n === 1).length, 1);
    assert.equal(users.filter((n) => n === 6).length, 2);
    assert.equal(new Set(users).size, 12);
    assert.equal(calls.methods.mod_assign_get_submissions, 1);
    assert.equal(calls.methods.mod_forum_get_discussion_posts, 1);
  },
);

scenario('tiempo restante, cancelación del transporte y reloj controlado', async (setup) => {
  assert.throws(() => limits({ budgetMs: 60000 }));
  assert.throws(() => limits({ students: 0 }));
  let now = Date.now();
  const lab = await setup({
    now: () => now,
    policy: { budgetMs: 1000, reserveMs: 200, timeoutMs: 60 },
  });
  const { id } = await lab.cuts.begin('sis');
  let aborted = false;
  lab.control.before = ({ signal }) =>
    new Promise((_, reject) =>
      signal.addEventListener('abort', () => {
        aborted = true;
        reject(signal.reason);
      }),
    );
  const first = await lab.cuts.step('sis', { id, courseId: 1, cursor: 0 });
  assert.equal(first.reason, 'tiempo');
  assert.ok(aborted);
  const costs = [];
  lab.control.before = () => {
    costs.push(now);
    now += 45;
  };
  const next = await lab.cuts.step('sis', { id, courseId: 1, cursor: 1 });
  assert.ok(['presupuesto', 'tiempo'].includes(next.reason));
  assert.ok(costs.every((t) => t - costs[0] <= 740));
  lab.control.before = null;
  await complete(lab, id, 1, 2);
  await lab.cuts.finish('sis', id);
});

scenario('reserva simultánea y sustitución mientras una consulta sigue en vuelo', async (setup) => {
  const lab = await setup();
  const { cuts, control, db } = lab;
  const { id } = await cuts.begin('sis');
  const hold = Promise.withResolvers(),
    started = Promise.withResolvers();
  control.before = async () => {
    started.resolve();
    await hold.promise;
  };
  const req = { id, courseId: 1, cursor: 0 };
  const running = cuts.step('sis', req);
  await started.promise;
  await assert.rejects(cuts.step('sis', req), status(409));
  await cuts.begin('sis');
  hold.resolve();
  await assert.rejects(running, status(409));
  const pages = await db.collectionGroup('paginas').get();
  assert.ok(!pages.docs.some((d) => d.ref.path.includes('/' + id + '/imparticiones/')));
});

scenario('cambio de cruce, insumos, ciclo y permiso durante una lectura', async (setup) => {
  const lab = await setup();
  const { cuts, db, inputs, actors, control, ids } = lab;
  await assert.rejects(cuts.begin('coord'), status(403));
  await assert.rejects(cuts.begin({ role: 'sistemas' }), status(403));
  const first = await cuts.begin('sis');
  await assert.rejects(cuts.step('other', { id: first.id, courseId: 1, cursor: 0 }), status(409));
  await assert.rejects(cuts.step('sis', { id: first.id, courseId: 100, cursor: 0 }), status(409));
  let changed = false;
  control.before = async () => {
    if (!changed) {
      changed = true;
      await lab.upload((await lab.batches.reportCycle('p02')).revision);
    }
  };
  await assert.rejects(cuts.step('sis', { id: first.id, courseId: 1, cursor: 0 }), status(409));
  control.before = null;
  for (const change of [{ roster: 'r2' }, { moodle: 'm2' }, { visibility: 'v2' }]) {
    const { id } = await cuts.begin('sis');
    await complete(lab, id);
    await inputs.update(change);
    await assert.rejects(cuts.finish('sis', id), status(409));
  }
  const { id } = await cuts.begin('sis');
  control.before = () => actors.set({ sis: null });
  await assert.rejects(cuts.step('sis', { id, courseId: 1, cursor: 0 }), status(403));
  await actors.set({ ...ids, sis: { ...ids.sis, revision: 2 } });
  await assert.rejects(cuts.finish('sis', id), status(409));
  await db.doc('academiaCiclos/p02').set({ state: 'closed', revision: 1 });
  await assert.rejects(cuts.begin('sis'), status(410));
  await assert.rejects(cuts.find('coord', {}), status(410));
});

scenario(
  'fragmento vencido, ámbito actual y fallo al consolidar no sustituyen el último válido',
  async (setup) => {
    let now = Date.now();
    const lab = await setup({ now: () => now, courses: 2, policy: { students: 10 } });
    const { cuts, actors, ids, inputs, db, control } = lab;
    const old = await cuts.begin('sis');
    for (const course of old.courses) await complete(lab, old.id, course);
    await cuts.finish('sis', old.id);
    await assert.rejects(
      cuts.find('coord', { id: old.id, courseId: 2, role: 'sistemas' }),
      status(403),
    );
    assert.equal((await cuts.find('coord')).courses.length, 1);
    await actors.update({
      'coord.access.grants': [{ ...ids.coord.access.grants[0], program: 'DEM2' }],
    });
    await assert.rejects(cuts.find('coord', { id: old.id, courseId: 1 }), status(403));
    assert.equal((await cuts.find('coord', { id: old.id, courseId: 2 })).length, 3);
    await actors.update({ coord: null });
    await assert.rejects(cuts.find('coord'), status(403));
    const { id } = await cuts.begin('sis');
    await complete(lab, id);
    await assert.rejects(cuts.finish('sis', id), status(409));
    await complete(lab, id, 2);
    const original = db.runTransaction.bind(db);
    db.runTransaction = (fn, options) =>
      original(async (tx) => {
        const result = await fn(tx);
        if (result?.coverage && result.id === id) throw Error('Fallo antes del commit');
        return result;
      }, options);
    await assert.rejects(cuts.finish('sis', id), /antes del commit/);
    db.runTransaction = original;
    assert.equal((await cuts.find('sis')).id, old.id);
    assert.equal((await db.doc(root + '/guardados/' + id).get()).exists, false);
    const other = await cuts.begin('sis');
    await cuts.step('sis', { id: other.id, courseId: 1, cursor: 0 });
    control.current = false;
    await assert.rejects(cuts.step('sis', { id: other.id, courseId: 1, cursor: 1 }), status(409));
    control.current = true;
    await assert.rejects(cuts.step('sis', { id: other.id, courseId: 1, cursor: 1 }), status(409));
    const expires = await cuts.begin('sis');
    await cuts.step('sis', { id: expires.id, courseId: 1, cursor: 0 });
    now = (await inputs.get()).get('expires');
    await assert.rejects(cuts.step('sis', { id: expires.id, courseId: 1, cursor: 1 }), status(409));
    assert.equal((await cuts.find('sis')).id, old.id);
  },
);

scenario(
  'un sucesor recupera la reserva vencida sin admitir la respuesta anterior',
  async (setup) => {
    let now = Date.now();
    const lab = await setup({ now: () => now });
    const { id } = await lab.cuts.begin('sis');
    const hold = Promise.withResolvers(),
      started = Promise.withResolvers();
    lab.control.before = async () => {
      started.resolve();
      await hold.promise;
    };
    const req = { id, courseId: 1, cursor: 0 };
    const running = lab.cuts.step('sis', req);
    await started.promise;
    now += 30001;
    lab.control.before = null;
    const current = await lab.open().step('sis', req);
    hold.resolve();
    await assert.rejects(running, status(409));
    assert.equal(current.done, true);
    await lab.cuts.finish('sis', id);
    assert.deepEqual(await lab.cuts.step('sis', req), current);
  },
);

scenario('cobertura parcial y módulo ambiguo no alcanzan la publicación', async (setup) => {
  const lab = await setup();
  const { id } = await lab.cuts.begin('sis');
  lab.control.configure = (f) => {
    f.service.mod_forum_get_forums_by_courses[0].groupmode = 1;
  };
  await assert.rejects(lab.cuts.step('sis', { id, courseId: 1, cursor: 0 }), status(503));
  lab.control.configure = (f) => {
    const modules = f.service.core_course_get_contents[0].modules;
    modules.push(modules[0]);
  };
  await assert.rejects(lab.cuts.step('sis', { id, courseId: 1, cursor: 0 }), status(503));
  await assert.rejects(lab.cuts.finish('sis', id), status(409));
  assert.equal(await lab.cuts.find('sis'), null);
});

scenario(
  'vigencia final · la pérdida tras el último paso conserva el histórico sin releer',
  async (setup) => {
    const lab = await setup({ courses: 2 });
    const { cuts, db, control, calls } = lab;
    const old = await cuts.begin('sis');
    for (const courseId of old.courses) await complete(lab, old.id, courseId);
    await cuts.finish('sis', old.id);
    const before = await cuts.find('sis');
    const detail = await cuts.find('coord', { id: old.id, courseId: 1 });
    const { id, courses } = await cuts.begin('sis');
    for (const courseId of courses) await complete(lab, id, courseId);
    const frozen = structuredClone(calls);
    control.current = false;
    await assert.rejects(lab.open().finish('sis', id), status(409));
    assert.equal((await db.doc(root + '/guardados/' + id).get()).exists, false);
    for (const query of [{}, { id: old.id }, { day: before.day }])
      assert.deepEqual(await cuts.find('sis', query), before);
    assert.deepEqual(await cuts.find('coord', { id: old.id, courseId: 1 }), detail);
    await assert.rejects(cuts.find('coord', { id: old.id, courseId: 2 }), status(403));
    control.current = true;
    await assert.rejects(cuts.finish('sis', id), status(409));
    assert.deepEqual(calls, frozen);
  },
);

scenario(
  'vigencia final · una interrupción entre solicitudes exige otro intento',
  async (setup) => {
    const lab = await setup();
    const { cuts, control } = lab;
    const { id } = await cuts.begin('sis');
    await complete(lab, id);
    control.current = false;
    control.current = true;
    await assert.rejects(lab.open().finish('sis', id), status(409));
    assert.equal(await cuts.find('sis'), null);
    const fresh = await cuts.begin('sis');
    await complete(lab, fresh.id);
    await cuts.finish('sis', fresh.id);
    assert.equal((await cuts.find('sis')).id, fresh.id);
  },
);

scenario('vigencia final · reserva vencida exactamente al perderse la garantía', async (setup) => {
  let now = Date.now();
  const lab = await setup({ now: () => now, policy: { students: 5 } });
  const { cuts, control, calls } = lab;
  const { id } = await cuts.begin('sis');
  const first = await cuts.step('sis', { id, courseId: 1, cursor: 0 });
  const req = { id, courseId: 1, cursor: first.cursor };
  control.before = () => {
    control.before = null;
    now += 30000;
    control.current = false;
  };
  await assert.rejects(cuts.step('sis', req), status(409));
  const frozen = structuredClone(calls);
  control.current = true;
  await assert.rejects(lab.open().step('sis', req), status(409));
  await assert.rejects(cuts.finish('sis', id), status(409));
  assert.equal(await cuts.find('sis'), null);
  assert.deepEqual(calls, frozen);
});

scenario('vigencia final · una garantía ausente impide consolidar', async (setup) => {
  const lab = await setup();
  const { id } = await lab.cuts.begin('sis');
  await complete(lab, id);
  lab.control.current = undefined;
  await assert.rejects(lab.cuts.finish('sis', id), status(409));
  assert.equal(await lab.cuts.find('sis'), null);
});

scenario('vigencia final · un solo curso sin aval impide publicar el conjunto', async (setup) => {
  const lab = await setup({ courses: 2 });
  const { cuts, control, calls, db } = lab;
  const { id, courses } = await cuts.begin('sis');
  for (const courseId of courses) await complete(lab, id, courseId);
  const frozen = structuredClone(calls);
  const checked = new Set();
  control.verify = (courseId) => {
    checked.add(courseId);
    if (courseId === courses.at(-1)) throw Error('Certificado de curso no disponible');
    return true;
  };
  await assert.rejects(cuts.finish('sis', id), status(409));
  assert.deepEqual([...checked], courses);
  assert.equal((await db.doc(root + '/guardados/' + id).get()).exists, false);
  delete control.verify;
  await assert.rejects(cuts.finish('sis', id), status(409));
  assert.deepEqual(frozen, calls);
});

scenario(
  'vigencia final · invalidar un curso no depende de que su reserva siga activa',
  async (setup) => {
    let now = Date.now();
    const lab = await setup({ now: () => now });
    const { cuts, control } = lab;
    const { id } = await cuts.begin('sis');
    const request = { id, courseId: 1, cursor: 0 };
    control.before = () => {
      control.before = null;
      now += 30000;
      control.verify = () => false;
    };
    await assert.rejects(cuts.step('sis', request), status(409));
    delete control.verify;
    await assert.rejects(lab.open().step('sis', request), status(409));
    assert.equal(await cuts.find('sis'), null);
  },
);

scenario(
  'un cruce sin regla literal no alimenta cortes nuevos ni invalida los ya publicados',
  async (setup) => {
    const lab = await setup({});
    const { batches, cycles, db, reader } = lab;
    const cuts = academicCuts(db, batches, 'p02', cycles.ensure);
    const old = await cuts.begin();
    await cuts.collect(old.id, 1, reader, (_, r) => 'demo-' + r.slice(3));
    await cuts.finish(old.id);
    const read = () => cuts.find({ role: 'sistemas' }, { id: old.id });
    const original = await read();
    const before = structuredClone(lab.legacyCalls);
    const pending = await cuts.begin();
    await cycles.change({ id: '27-3', action: 'create', revision: 0 });
    await cycles.change({ id: '27-3', action: 'enable', revision: 1 });
    const head = db.doc('academiaCrucesSpai/p02');
    const state = await batches.state('p02');
    assert.ok(await batches.offering('p02', 1));
    const rows = [
      {
        fila: 2,
        numero: '1',
        materia: 'Taller',
        carrera: 'Demo',
        grupo: '27-3 Demo',
        comparte: '',
        cicloOrigen: '27-3',
      },
    ];
    await runBatch(
      batches,
      { searchCourses: async () => [{ id: 202, fullname: '1 Taller 27-3' }] },
      '27-3',
      { rows, revision: 0, sourceHash: 'a'.repeat(64) },
    );
    assert.equal((await batches.reportCycle('27-3')).courses[0].id, 202);
    assert.deepEqual(await read(), original);
    await head.update({ linkRule: null });
    await head.collection('versiones').doc(state.version).update({ 'result.linkRule': null });
    assert.equal(await batches.offering('p02', 1), null);
    assert.equal((await batches.state('p02')).result, null);
    assert.equal((await batches.reportCycle('p02')).status, 'prepared');
    await assert.rejects(cuts.begin(), status(409));
    await assert.rejects(cuts.finish(pending.id), status(409));
    await assert.rejects(lab.cuts.begin('sis'), status(409));
    assert.deepEqual(await read(), original);
    assert.deepEqual(lab.legacyCalls, before);
    await lab.upload(state.revision);
    assert.equal((await batches.reportCycle('p02')).status, 'complete');
    assert.deepEqual(await read(), original);
  },
);
