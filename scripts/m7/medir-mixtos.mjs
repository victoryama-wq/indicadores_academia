// Instrumento en proceso, con el mismo contador del SDK de M7. No usa HTTP externo.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readCourseEvidence } from '../../preview/functions/moodle/course-evidence.mjs';
import { distribution, instrument, measure } from './metricas.mjs';
import { laboratory } from './mixed-lab.mjs';

const bytes = (data) => Buffer.byteLength(JSON.stringify(data));
const normalize = (activities) =>
  JSON.parse(JSON.stringify(activities.map(({ readAt, ...rest }) => rest)));
const ms = (n) => Math.round(n * 100) / 100;
instrument();

async function run(quizOnly, delay) {
  const courses = quizOnly ? 1 : 450;
  const policy = { activities: 3, students: 64 };
  let offset = 0;
  // Las solicitudes simultáneas de una tanda de cuatro comparten la demora virtual.
  let wave;
  const now = () => Date.now() + offset;
  const lab = await laboratory({
    courses,
    units: 7,
    quizOnly,
    now,
    policy,
    ...(quizOnly ? { students: () => 510 } : {}),
  });
  const { db, cuts, control, calls } = lab;
  try {
    if (delay)
      control.before = () => {
        if (!wave)
          wave = new Promise((resolve) =>
            setImmediate(() => {
              offset += delay;
              wave = null;
              resolve();
            }),
          );
        return wave;
      };
    let id, coverage;
    const batches = [],
      requests = [],
      reasons = {},
      reference = createHash('sha256'),
      recovered = createHash('sha256');
    const measured = async (request, stage, op) => {
      const start = performance.now(),
        prior = offset;
      const data = await request(async () => {
        const data = await op();
        return { data, bytes: bytes(data) };
      }, stage);
      const elapsed = ms(performance.now() - start + offset - prior);
      requests.push(elapsed);
      if (stage === 'step') batches.push(elapsed);
      assert.ok(elapsed < 30000);
      return data;
    };
    const generation = await measure(async (request) => {
      const begin = await measured(request, 'begin', () => cuts.begin('sis'));
      id = begin.id;
      assert.equal(begin.courses.length, courses);
      for (const courseId of begin.courses) {
        if (courseId % 75 === 0) console.error('Curso', courseId, 'lotes', batches.length);
        let cursor = 0;
        for (;;) {
          const result = await measured(request, 'step', () =>
            cuts.step('sis', { id, courseId, cursor }),
          );
          reasons[result.reason] = (reasons[result.reason] ?? 0) + 1;
          assert.ok(!['servicio', 'cancelada', 'tiempo'].includes(result.reason));
          assert.ok(
            result.students <= policy.students && result.cursor === cursor + 1 && cursor < 500,
          );
          if (result.done) break;
          cursor = result.cursor;
        }
      }
      coverage = (await measured(request, 'finish', () => cuts.finish('sis', id))).coverage;
    });
    const count = courses * 7;
    assert.deepEqual(coverage, {
      courses,
      tarea: quizOnly ? 0 : count,
      foro: quizOnly ? 0 : count,
      examen: count,
    });
    const original = structuredClone(calls);
    const referenceCalls = {};
    const recoveredByCourse = new Map();
    const fingerprint = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
    let pairs = 0;
    const recovery = await measure(async (request) => {
      const read = (opts) =>
        request(
          async () => {
            const data = await cuts.find('sis', opts);
            return { data, bytes: bytes(data) };
          },
          opts.courseId ? 'detail' : 'manifest',
        );
      const saved = await read({ id });
      assert.equal((await read({ day: saved.day })).id, id);
      assert.equal((await read({})).id, id);
      for (const { id: courseId } of saved.courses) {
        const value = await read({ id, courseId });
        const normalized = normalize(value);
        for (const item of normalized) pairs += item.pairs?.length ?? 0;
        recoveredByCourse.set(courseId, fingerprint(normalized));
        recovered.update(JSON.stringify(normalized));
      }
    });
    assert.deepEqual(original, calls);
    // La referencia tiene su propio transporte y no interviene en la medición de recuperación.
    assert.equal(recoveredByCourse.size, courses);
    let reviews = 0;
    for (const [courseId, digest] of recoveredByCourse) {
      const f = lab.fixture(courseId);
      const base = normalize((await readCourseEvidence(f.options)).activities);
      for (const [k, n] of Object.entries(f.calls.methods))
        referenceCalls[k] = (referenceCalls[k] ?? 0) + n;
      reviews += f.calls.review;
      assert.equal(digest, fingerprint(base));
      reference.update(JSON.stringify(base));
    }
    assert.equal(calls.reviews, reviews);
    assert.deepEqual(referenceCalls, calls.methods);
    const sha256 = reference.digest('hex');
    assert.equal(recovered.digest('hex'), sha256);
    // Proyecto exclusivo. Incluye los pasos intermedios y páginas que no son el resultado final.
    const pages = await db.collectionGroup('paginas').select('bytes').get();
    let max = 0,
      total = 0;
    for (const page of pages.docs) {
      const n = page.get('bytes').length;
      assert.ok(n > 0 && n <= 384 * 1024);
      max = Math.max(max, n);
      total += n;
    }
    const steps = (await db.collectionGroup('pasos').select().get()).size;
    assert.equal(steps, batches.length);
    const markers = (await db.collectionGroup('imparticiones').select().get()).size;
    assert.equal(markers, courses);
    const local = ({ http, ...other }) => ({ ...other, inProcess: http });
    return {
      delayMs: delay,
      coverage,
      policy,
      reasons,
      requestsMs: distribution(requests),
      batchesMs: distribution(batches),
      virtualMs: offset,
      generation: local(generation),
      recovery: local(recovery),
      calls,
      serviceCalls: Object.values(calls.methods).reduce((a, b) => a + b, 0),
      pairs,
      sha256,
      identical: true,
      extraCalls: 0,
      storage: {
        documents: 3 + markers + steps + pages.size,
        markers,
        steps,
        pages: pages.size,
        payloadBytes: total,
        maxPageBytes: max,
      },
    };
  } finally {
    await lab.close();
  }
}

for (const mode of process.argv.slice(2)) {
  if (!['mixed', '100', '500', '1800'].includes(mode)) throw Error('Escenario no válido');
  console.log(JSON.stringify(await run(mode !== 'mixed', Number(mode) || 0)));
}
