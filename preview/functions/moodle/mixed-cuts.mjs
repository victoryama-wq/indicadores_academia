import { linkRule } from './course-match.mjs';
// Formato experimental aislado. No se importa desde el gateway ni desde index.mjs.
import { createHash, randomUUID } from 'node:crypto';
import { gzipSync, gunzipSync } from 'node:zlib';
import { permitsCourse, scopeCycle, sessionScope } from '../access.mjs';
import { cancunDay, findManifest, loadPayload, savePayload } from './academic-cuts.mjs';
import { BatchError } from './cycle-batch.mjs';
import { fragment, limits } from './mixed-fragments.mjs';

const hash = (data) => createHash('sha256').update(JSON.stringify(data)).digest('hex');
const conflict = () => {
  throw new BatchError(409, 'Intento, versión o fragmento no vigente');
};
const denied = () => {
  throw new BatchError(403, 'Operación no autorizada');
};
const validId = (id) => typeof id === 'string' && /^[a-f0-9-]{36}$/.test(id);
const courseKey = (id) => {
  if (!Number.isSafeInteger(id) || id <= 0) conflict();
  return String(id);
};
function current(source, courseId) {
  try {
    return source.courseId === courseId && source.isCurrent() === true;
  } catch {
    return false;
  }
}
const count = (activities) => {
  const coverage = { tarea: 0, foro: 0, examen: 0 };
  for (const a of activities) {
    if (a.status !== 'disponible' || !Object.hasOwn(coverage, a.kind)) conflict();
    coverage[a.kind]++;
  }
  return coverage;
};

export function mixedCuts({
  db,
  batches,
  cycles,
  cycle,
  authorize,
  versions,
  sourceFor,
  policy,
  now = Date.now,
}) {
  if (
    !/^127\.0\.0\.1:\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST ?? '') ||
    !db.projectId.startsWith('demo-') ||
    !/^p02$/.test(cycle)
  )
    throw Error('Solo laboratorio local con datos ficticios');
  const config = limits(policy);
  const root = db.doc('academiaCortes/' + cycle + '/laboratorio/v2');
  const spai = db.doc('academiaCrucesSpai/' + cycle);
  const attempts = root.collection('lecturas');
  const manifest = root.collection('guardados');
  function assertTime(expiry) {
    if (!Number.isSafeInteger(expiry) || now() >= expiry) conflict();
  }
  async function operator(tx, session, write = true) {
    const actor = await authorize(tx, session);
    if (!actor?.uid || !actor.access || !Number.isSafeInteger(actor.revision)) denied();
    if (
      actor.access.role !== 'sistemas' &&
      (write ||
        !['coordinacion', 'direccion'].includes(actor.access.role) ||
        !Array.isArray(actor.access.grants) ||
        !actor.access.grants.length)
    )
      denied();
    await cycles.ensure(cycle, tx);
    return actor;
  }
  async function context(tx, session) {
    const actor = await operator(tx, session);
    const record = await cycles.get(cycle, tx);
    const proof = await versions(tx);
    const inputs = {
      moodle: proof?.moodle,
      roster: proof?.roster,
      visibility: proof?.visibility,
      expires: proof?.expires,
    };
    assertTime(inputs?.expires);
    const batch = await tx.get(spai);
    if (
      !await batches.verifySelection(cycle,batch.get('version'),batch.get('diStamp'),tx) ||
      batch.get('linkRule') !== linkRule || batch.get('status') !== 'complete' ||
      batch.get('lastValid') !== batch.get('version') ||
      !batch.get('version') ||
      !Number.isSafeInteger(batch.get('revision')) ||
      ![inputs.moodle, inputs.roster, inputs.visibility, proof?.generation].every(
        (v) => typeof v === 'string' && v.trim(),
      )
    )
      conflict();
    return {
      format: 2,
      cycle,
      cycleRevision: record.revision,
      revision: batch.get('revision'),
      sourceVersion: batch.get('version'),
      // La generación cambia al perderse la garantía, incluso si los datos no cambian.
      generation: proof.generation,
      inputs,
      operator: sessionScope(actor.uid, actor.access, [cycle, actor.revision]),
    };
  }
  async function guard(tx, session, id) {
    const ctx = await context(tx, session);
    const [head, attempt] = await tx.getAll(root, attempts.doc(id));
    if (head.get('attempt') !== id || attempt.get('stamp') !== hash(ctx)) conflict();
    return attempt.data();
  }
  async function begin(session) {
    const ctx = await db.runTransaction((tx) => context(tx, session), { readOnly: true });
    const state = await batches.reportCycle(cycle);
    const courses = state.courses.map((c) => c.id);
    if (
      !courses.length ||
      new Set(courses).size !== courses.length ||
      state.status !== 'complete' ||
      state.revision !== ctx.revision
    )
      conflict();
    const id = randomUUID(),
      ref = attempts.doc(id),
      stamp = hash(ctx);
    // El puntero publicado es independiente del intento de lectura.
    await db.runTransaction(async (tx) => {
      if (hash(await context(tx, session)) !== stamp) conflict();
      tx.create(ref, { ctx, stamp, catalog: hash(state), courseIds: courses });
      tx.set(root, { attempt: id }, { merge: true });
    });
    const pages = await savePayload(ref, state, (tx) => guard(tx, session, id));
    await db.runTransaction(async (tx) => {
      await guard(tx, session, id);
      tx.update(ref, { pages });
    });
    return { id, courses };
  }

  async function step(session, { id, courseId, cursor, signal }) {
    const start = now();
    if (!validId(id) || !Number.isSafeInteger(cursor) || cursor < 0) conflict();
    const ref = attempts.doc(id),
      marker = ref.collection('imparticiones').doc(courseKey(courseId));
    const receipt = marker.collection('pasos').doc(String(cursor));
    const owner = randomUUID();
    let invalidated = false;
    const claim = await db.runTransaction(async (tx) => {
      const attempt = await guard(tx, session, id);
      if (!attempt.courseIds.includes(courseId)) conflict();
      const prev = (await tx.get(marker)).data() ?? { cursor: 0 };
      if (cursor < prev.cursor) return { repeat: (await tx.get(receipt)).data() };
      if (!attempt.pages || cursor !== prev.cursor || prev.done || prev.until > now()) conflict();
      // Un proceso interrumpido pierde la reserva. El escritor anterior no puede retomarla.
      tx.set(marker, { owner, until: start + config.budgetMs, cursor }, { merge: true });
      return { attempt, prev };
    });
    if ('repeat' in claim) return claim.repeat ?? conflict();
    const { attempt, prev } = claim;
    async function valid(tx) {
      await guard(tx, session, id);
      const current = await tx.get(marker);
      if (current.get('owner') !== owner || current.get('cursor') !== cursor) conflict();
      assertTime(current.get('until'));
    }
    try {
      const state = await batches.reportCycle(cycle);
      const course = state.courses.find((c) => c.id === courseId);
      if (!course || state.revision !== attempt.ctx.revision || hash(state) !== attempt.catalog)
        conflict();
      const binding = hash([id, attempt.stamp, courseId]);
      const data =
        cursor === 0
          ? { binding, courseId, shared: {}, active: {}, activities: [] }
          : JSON.parse(
              gunzipSync(
                Buffer.from(
                  await loadPayload(marker.collection('respuestas').doc(prev.payload), prev.pages),
                  'base64',
                ),
              ),
            );
      if (
        data.binding !== binding ||
        data.courseId !== courseId ||
        (cursor && prev.digest !== hash(data))
      )
        conflict();
      const source = sourceFor(courseId, attempt.ctx.inputs, attempt.ctx.generation);
      function check() {
        assertTime(attempt.ctx.inputs.expires);
        if (!current(source, courseId)) {
          invalidated = true;
          conflict();
        }
      }
      check();
      const result = await fragment({
        state: data,
        source,
        policy: config,
        start,
        now,
        signal,
        check,
      });
      const { activities, modules } = data;
      if (
        activities.some(
          (a, i) =>
            a.courseId !== courseId ||
            a.instance !== modules[i].instance ||
            a.kind !== modules[i].kind ||
            a.cmid !== modules[i].cmid,
        )
      )
        conflict();
      const next = modules?.[activities.length];
      const response = {
        ...result,
        id,
        courseId,
        cursor: cursor + 1,
        next: next ? [next.mod, next.instance, next.cmid] : null,
      };
      // Solo el diario privado del emulador contiene respuestas sintéticas.
      const value = result.done ? { format: 2, binding, courseId, activities } : data;
      const payload = marker.collection('respuestas').doc();
      const pages = await savePayload(
        payload,
        result.done ? value : gzipSync(JSON.stringify(value), { level: 1 }).toString('base64'),
        async (tx) => {
          await valid(tx);
          check();
        },
      );
      await db.runTransaction(async (tx) => {
        await valid(tx);
        check();
        tx.create(receipt, response);
        tx.set(marker, {
          courseId,
          cursor: cursor + 1,
          done: result.done,
          binding,
          digest: hash(value),
          payload: payload.id,
          pages,
          coverage: count(activities),
        });
      });
      return response;
    } catch (error) {
      // Libera solo la reserva propia. Una revocación o sustitución prohíbe incluso esta escritura.
      await db
        .runTransaction(async (tx) => {
          if (invalidated) {
            // La pérdida de coherencia afecta al intento, no al plazo de una reserva.
            // guard impide tocar un sucesor. Si la generación cambió, ya no es reanudable.
            await guard(tx, session, id);
            if (!(await tx.get(manifest.doc(id))).exists) tx.update(root, { attempt: null });
            return;
          }
          await valid(tx);
          if (cursor === 0) tx.delete(marker);
          else tx.update(marker, { until: 0, owner: null });
        })
        .catch(() => {
          /* reserva con vencimiento */
        });
      if (invalidated) conflict();
      throw error;
    }
  }

  async function finish(session, id) {
    if (!validId(id)) conflict();
    const ref = attempts.doc(id);
    const attempt = await db.runTransaction((tx) => guard(tx, session, id), { readOnly: true });
    if (!attempt.pages) conflict();
    const state = await loadPayload(ref, attempt.pages);
    if (hash(state) !== attempt.catalog) conflict();
    const result = await db.runTransaction(async (tx) => {
      await guard(tx, session, id);
      const saved = await tx.get(manifest.doc(id));
      if (saved.exists) return { id, coverage: saved.get('coverage') };
      const markers = await tx.getAll(
        ...state.courses.map((c) => ref.collection('imparticiones').doc(courseKey(c.id))),
      );
      const coverage = { courses: markers.length, tarea: 0, foro: 0, examen: 0 };
      for (const marker of markers) {
        const m = marker.data();
        if (
          !m?.done ||
          marker.id !== String(m.courseId) ||
          m.binding !== hash([id, attempt.stamp, m.courseId]) ||
          !m.pages ||
          !m.digest
        )
          conflict();
        for (const type of ['tarea', 'foro', 'examen']) coverage[type] += m.coverage[type];
      }
      // Tras la última lectura asíncrona, comprobar también la garantía local
      // de cada curso. Confirmar la invalidación antes de devolver el conflicto.
      const { inputs, generation } = attempt.ctx;
      for (const { id: courseId } of state.courses) {
        if (!current(sourceFor(courseId, inputs, generation), courseId)) {
          tx.update(root, { attempt: null });
          return null;
        }
      }
      assertTime(inputs.expires);
      const at = new Date(now());
      tx.create(manifest.doc(id), {
        ...attempt,
        savedAt: at.toISOString(),
        day: cancunDay.format(at),
        coverage,
      });
      tx.update(root, { latest: id });
      return { id, coverage };
    });
    return result ?? conflict();
  }

  async function find(session, { id, day, courseId } = {}) {
    if (id !== undefined && !validId(id)) conflict();
    const access = async () =>
      (await db.runTransaction((tx) => operator(tx, session, false), { readOnly: true })).access;
    await access();
    const saved = await findManifest(root, { id, day });
    if (!saved?.exists) return null;
    const ref = attempts.doc(saved.id);
    const state = await loadPayload(ref, saved.get('pages'));
    if (saved.get('ctx.format') !== 2 || hash(state) !== saved.get('catalog')) conflict();
    const actor = await access();
    if (courseId === undefined)
      return {
        ...scopeCycle(actor, state),
        format: 2,
        id: saved.id,
        day: saved.get('day'),
        savedAt: saved.get('savedAt'),
        sourceVersion: saved.get('ctx.sourceVersion'),
        inputs: saved.get('ctx.inputs'),
      };
    const course = state.courses.find((c) => c.id === courseId);
    if (!course || !permitsCourse(actor, cycle, course)) denied();
    const marker = ref.collection('imparticiones').doc(courseKey(courseId));
    const m = (await marker.get()).data();
    if (!m?.done) conflict();
    const data = await loadPayload(marker.collection('respuestas').doc(m.payload), m.pages);
    if (
      data.format !== 2 ||
      data.courseId !== courseId ||
      data.binding !== hash([saved.id, saved.get('stamp'), courseId]) ||
      hash(data) !== m.digest
    )
      conflict();
    if (!permitsCourse(await access(), cycle, course)) denied();
    return data.activities;
  }
  return { begin, step, finish, find };
}
