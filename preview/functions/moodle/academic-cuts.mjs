import { linkRule } from './course-match.mjs';
import { randomUUID } from 'node:crypto';
import { BatchError } from './cycle-batch.mjs';
import { operatingReport } from './operating-report.mjs';
import { readCourseTasks } from './read-course.mjs';
import { permitsCourse, scopeCycle } from '../access.mjs';

const conflict = () => new BatchError(409, 'Cambió el cruce o hay una actualización posterior.');
const unknown = () => new BatchError(404, 'Corte no disponible.');
const zone = 'America/Cancun';
export const cancunDay = new Intl.DateTimeFormat('en-CA', {
  timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit',
});
const chunkBytes = 384 * 1024;
export async function savePayload(ref, value, guard) {
  const bytes = Buffer.from(JSON.stringify(value));
  const pages = Math.ceil(bytes.length / chunkBytes);
  for (let i = 0; i < pages; i++) {
    await ref.firestore.runTransaction(async tx => {
      await guard(tx);
      tx.create(ref.collection('paginas').doc(String(i)),{bytes:bytes.subarray(i*chunkBytes,(i+1)*chunkBytes)});
    });
  }
  return pages;
}
export async function loadPayload(ref, pages) {
  const chunks = await ref.firestore.getAll(...Array.from({ length: pages }, (_, i) =>
    ref.collection('paginas').doc(String(i))));
  return JSON.parse(Buffer.concat(chunks.map(doc => doc.get('bytes'))).toString('utf8'));
}

export async function findManifest(root, {id, day}) {
  const published = root.collection('guardados');
  let manifest;
  if (id) manifest = await published.doc(id).get();
  else if (day) {
    // Calendar day is a half-open UTC interval in Cancún (UTC−05).
    const start = Date.parse(day + 'T00:00:00-05:00');
    if (!Number.isFinite(start)) throw unknown();
    const result = await published.where('savedAt', '>=', new Date(start).toISOString())
      .where('savedAt', '<', new Date(start + 86400000).toISOString())
      .orderBy('savedAt', 'desc').limit(1).get();
    manifest = result.docs[0];
  } else {
    const latest = (await root.get()).get('latest');
    if (latest) {
      manifest = await published.doc(latest).get();
      if (!manifest.exists) throw Error('No se pudo recuperar el último corte guardado');
    }
  }
  return manifest;
}

export function academicCuts(db, batches, cycle = 'p02', ensureEnabled = async () => {}) {
  const guard = tx => ensureEnabled(cycle,tx);
  const root = db.collection('academiaCortes').doc(cycle);
  const source = db.collection('academiaCrucesSpai').doc(cycle);
  const attempts = root.collection('lecturas');
  const published = root.collection('guardados');
  async function check(tx, id) {
    await guard(tx);
    const [head, batch, attempt] = await tx.getAll(root, source, attempts.doc(id));
    if (!attempt.exists || head.get('attempt') !== id ||
        batch.get('linkRule') !== linkRule || batch.get('status') !== 'complete' || batch.get('revision') !== attempt.get('revision') ||
        batch.get('version') !== attempt.get('sourceVersion'))
      throw conflict();
    if(!await batches.verifySelection(cycle, batch.get('version'),attempt.get('diStamp'),tx)) throw conflict();
    return attempt.data();
  }

  async function begin() {
    const state = await batches.reportCycle(cycle);
    if (state.status !== 'complete' || !state.courses.length) throw conflict();
    const id = randomUUID();
    const ref = attempts.doc(id);
    await db.runTransaction(async tx => {
      await guard(tx);
      const batch = await tx.get(source);
      if (batch.get('revision') !== state.revision || batch.get('linkRule') !== linkRule || batch.get('status') !== 'complete') throw conflict();
      tx.create(ref, { diStamp:state.diStamp, revision: state.revision, sourceVersion: batch.get('version') });
      tx.set(root, { attempt: id }, { merge: true });
    });
    // Revalidate the attempt inside each write, including pages written after a slow reader.
    const pages = await savePayload(ref, state, tx => check(tx, id));
    await db.runTransaction(async tx => { await check(tx, id); tx.update(ref,{pages}); });
    return { id, courses: state.courses.map(c => c.id) };
  }

  async function collect(id, courseId, reader, identify) {
    const ref = attempts.doc(id);
    const attempt = await db.runTransaction(tx => check(tx, id), { readOnly: true });
    const state = await batches.reportCycle(cycle);
    if (state.revision !== attempt.revision) throw conflict();
    const course = state.courses.find(c => c.id === courseId);
    if (!course) throw unknown();
    const marker = ref.collection('imparticiones').doc(String(courseId));
    if ((await marker.get()).exists) return;
    const query = (cid, task) => operatingReport({ reportCycle: () => state }, reader, cycle,
      String(cid), task && String(task), registration => identify(id, registration));
    const { tasks, failed } = await readCourseTasks(course, query, r => r.revision === state.revision);
    if (failed) throw new BatchError(503, 'Lectura incompleta. Se conserva el último corte guardado.');
    // Retried concurrent requests write separate immutable pages; the first marker wins.
    const payload = marker.collection('respuestas').doc();
    const pages = await savePayload(payload, tasks.map(({ course: ignored, ...task }) => task), tx => check(tx, id));
    await db.runTransaction(async tx => {
      await check(tx, id);
      if (!(await tx.get(marker)).exists) tx.create(marker, { course, payload: payload.id, pages, tasks: tasks.length, verified: tasks.filter(t => t.evidence).length });
    });
  }

  async function finish(id) {
    const ref = attempts.doc(id);
    const attempt = await ref.get();
    if (!attempt.exists) throw unknown();
    const state = await loadPayload(ref, attempt.get('pages'));
    const markers = await ref.collection('imparticiones').select('tasks', 'verified').get();
    // Only validated course IDs can create markers, each once.
    if (markers.size !== state.courses.length) throw conflict();
    const coverage = { courses: markers.size, tasks: 0, verified: 0 };
    for (const marker of markers.docs) {
      coverage.tasks += marker.get('tasks');
      coverage.verified += marker.get('verified');
    }
    await db.runTransaction(async tx => {
      await check(tx, id);
      const manifest = published.doc(id);
      if ((await tx.get(manifest)).exists) return;
      const savedAt = new Date().toISOString();
      tx.create(manifest, { coverage, savedAt, day: cancunDay.format(new Date(savedAt)),
        revision: state.revision, pages: attempt.get('pages'), sourceVersion: attempt.get('sourceVersion') });
      tx.update(root, { latest: id });
    });
    return { id };
  }

  async function find(access, { id, day, courseId }) {
    const manifest = await findManifest(root, { id, day });
    if (!manifest?.exists) return null;
    const ref = attempts.doc(manifest.id);
    if (courseId !== undefined) {
      const marker = await ref.collection('imparticiones').doc(String(courseId)).get();
      if (!marker.exists || !permitsCourse(access, cycle, marker.get('course')))
        throw new BatchError(403, 'Fuera del ámbito asignado.');
      const payload = marker.ref.collection('respuestas').doc(marker.get('payload'));
      return loadPayload(payload, marker.get('pages'));
    }
    const state = scopeCycle(access, await loadPayload(ref, manifest.get('pages')));
    return { ...state, id: manifest.id, savedAt: manifest.get('savedAt'), day: manifest.get('day'),
      zone, sourceVersion: manifest.get('sourceVersion'), tasks: [], readAt: null };
  }
  return { begin, collect, finish, find };
}
