import { demoEdition } from '../fixtures/di.mjs';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';
import { cycleCatalog } from '../../preview/functions/cycles.mjs';
import { runBatch } from '../../preview/functions/moodle/cycle-batch.mjs';
import { firestoreBatchStore } from '../../preview/functions/moodle/batch-store.mjs';
import { mixedCuts } from '../../preview/functions/moodle/mixed-cuts.mjs';
import { courseFixture } from '../fixtures/course-evidence.mjs';
import { sample, size } from './lector.mjs';

const require = createRequire(new URL('../../preview/functions/package.json', import.meta.url));
const { initializeApp, deleteApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');

export async function laboratory({
  courses = 1,
  units = 1,
  students = size,
  threads = 1,
  policy,
  now = Date.now,
  quizOnly = false,
} = {}) {
  assert.match(process.env.FIRESTORE_EMULATOR_HOST ?? '', /^127\.0\.0\.1:\d+$/);
  const projectId = 'demo-mix-' + randomUUID().slice(0, 8);
  const app = initializeApp({ projectId }, projectId);
  const db = getFirestore(app);
  const cycles = cycleCatalog(db, now);
  const batches = firestoreBatchStore(db, cycles.ensure, demoEdition);
  const { rows, reader, calls: legacyCalls } = sample(courses, units, false);
  const upload = (revision = 0) =>
    runBatch(batches, reader, 'p02', {
      revision,
      rows,
      sourceHash: String(revision).padStart(64, '0'),
    });
  const inputs = db.doc('lab/inputs');
  const actors = db.doc('lab/actors');
  const person = (uid, role, program) => ({
    uid,
    revision: 1,
    access: {
      role,
      ...(program
        ? {
            grants: [{ cycle: 'p02', program, group: '*', modality: '*' }],
          }
        : {}),
    },
  });
  const ids = {
    sis: person('s1', 'sistemas'),
    other: person('s2', 'sistemas'),
    coord: person('c1', 'coordinacion', 'DEM1'),
    dir: person('d1', 'direccion', '*'),
  };
  const calls = { methods: {}, bytes: 0, reviews: 0 };
  // Cada intervalo continuo usa una identidad irrepetible. Reabrir el almacén
  // conserva el proveedor; reemplazarlo no permite continuar una lectura anterior.
  let generation = randomUUID();
  const control = {
    get current() {
      return generation !== null;
    },
    set current(value) {
      generation = value === true ? (generation ?? randomUUID()) : null;
    },
  };
  const fixture = (courseId) => {
    const f = courseFixture({ courseId, units, students: students(courseId), threads });
    if (quizOnly)
      for (const section of f.service.core_course_get_contents)
        section.modules = section.modules.filter((m) => m.modname === 'quiz');
    f.options.identify = (r) => 'alias-' + courseId + '-' + r.slice(3);
    return f;
  };
  function sourceFor(courseId, inputs, expectedGeneration) {
    // Verificar vigencia al consolidar no materializa alumnos ni llama al lector.
    let data;
    function transport() {
      if (!data) {
        data = fixture(courseId);
        control.configure?.(data);
      }
      return data;
    }
    async function invoke(method, params, signal, request) {
      signal.throwIfAborted();
      calls.methods[method] = (calls.methods[method] ?? 0) + 1;
      await control.before?.({ courseId, method, params, signal });
      signal.throwIfAborted();
      const result = await request();
      calls.bytes += Buffer.byteLength(JSON.stringify(result));
      return result;
    }
    return {
      courseId,
      identify: (registration) => transport().options.identify(registration),
      read: (method, params, warning, signal) =>
        invoke(method, params, signal, () => transport().options.read(method, params, warning)),
      postPage: (range, signal) =>
        invoke('mod_forum_get_discussion_posts', range, signal, async () => {
          const { discussionid, page, limit } = range;
          // Paginación ofrecida por el proveedor ficticio, no por un servicio Moodle certificado.
          const { posts } = transport().service.mod_forum_get_discussion_posts({ discussionid });
          return { posts: posts.slice(page * limit, (page + 1) * limit) };
        }),
      review: (key, signal) => {
        signal.throwIfAborted();
        calls.reviews++;
        return transport().options.review(key);
      },
      isCurrent: () =>
        generation !== null &&
        generation === expectedGeneration &&
        (!control.verify || control.verify(courseId, inputs) === true),
    };
  }
  const open = () =>
    mixedCuts({
      db,
      batches,
      cycles,
      cycle: 'p02',
      sourceFor,
      now,
      policy,
      authorize: async (tx, key) => {
        const roles = (await tx.get(actors)).data();
        return typeof key === 'string' && Object.hasOwn(roles, key) ? roles[key] : null;
      },
      versions: async (tx) => ({ ...(await tx.get(inputs)).data(), generation }),
    });
  const close = () => deleteApp(app);
  try {
    await actors.set(ids);
    await inputs.set({ moodle: 'm1', roster: 'r1', visibility: 'v1', expires: now() + 86400000 });
    await upload();
    return {
      db,
      actors,
      ids,
      inputs,
      fixture,
      upload,
      control,
      calls,
      open,
      cuts: open(),
      close,
      batches,
      reader,
      legacyCalls,
      cycles,
    };
  } catch (e) {
    await close();
    throw e;
  }
}
