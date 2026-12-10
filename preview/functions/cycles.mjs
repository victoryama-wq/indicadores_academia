import { randomUUID } from 'node:crypto';
import { BatchError } from './moodle/cycle-batch.mjs';

const retention = 30 * 86400000;
export const initialCycles = [
  { id: 'p02', name: '27-2', state: 'enabled', revision: 0 },
  { id: 'p01', name: '27-1', state: 'enabled', revision: 0 },
];
export const cycleId = /^(?:p0[12]|\d{2}-[1-3])$/;
const roots = ['academiaCrucesSpai', 'academiaCortes'];
const conflict = (msg) => {
  throw new BatchError(409, msg);
};
function effective(record, time) {
  return record?.state === 'closing' && Date.parse(record.closedAt) <= time
    ? { ...record, state: 'closed' }
    : record;
}
function reopenForMs(record, time) {
  if (!['closed', 'closing'].includes(record?.state)) return 0;
  return Math.max(0, Date.parse(record.due) - time);
}
const active = (record) => ['enabled', 'closing'].includes(record?.state);
export function cycleCatalog(db, clock = () => Date.now()) {
  const records = db.collection('academiaCiclos');
  async function get(id, tx) {
    if (!cycleId.test(id)) return undefined;
    const ref = records.doc(id);
    const snap = tx ? await tx.get(ref) : await ref.get();
    return effective(snap.data() ?? initialCycles.find((c) => c.id === id), clock());
  }
  async function ensure(id, tx) {
    const c = await get(id, tx);
    if (!active(c))
      throw new BatchError(c ? 410 : 404, c ? 'Ciclo cerrado' : 'Ciclo no disponible');
  }
  async function list() {
    const all = new Map(initialCycles.map((c) => [c.id, c]));
    for (const doc of (await records.get()).docs) all.set(doc.id, doc.data());
    const time = clock();
    return [...all.values()]
      .map((record) => ({ ...effective(record, time), reopenForMs: reopenForMs(record, time) }))
      .sort((a, b) => b.name.localeCompare(a.name));
  }
  async function enabled() {
    return (await list()).filter(active);
  }
  async function change({ action, id, revision, closedAt }) {
    if (!cycleId.test(id)) throw new BatchError(400, 'Indica el periodo institucional AA-N.');
    const ref = records.doc(id);
    return db.runTransaction(async (tx) => {
      const old = await get(id, tx);
      if ((old?.revision ?? 0) !== revision) conflict('El ciclo cambió. Actualiza la ficha.');
      let record;
      if (action === 'create' && !old && !['27-1', '27-2'].includes(id))
        record = { id, name: id, state: 'prepared' };
      else if (
        (action === 'enable' && old?.state === 'prepared') ||
        (action === 'reopen' && reopenForMs(old, clock()) > 0)
      )
        record = { id, name: old.name, state: 'enabled' };
      else if (action === 'close' && old?.state === 'enabled') {
        // The preview fixes the exact effective instant; expired previews require confirmation again.
        const instant = Date.parse(closedAt);
        if (!Number.isFinite(instant) || instant < clock() || instant > clock() + 120000)
          conflict('La vista previa venció. Vuelve a preparar el cierre.');
        record = {
          id,
          name: old.name,
          state: 'closing',
          closedAt: new Date(instant).toISOString(),
          due: new Date(instant + retention).toISOString(),
          generation: randomUUID(),
        };
      } else conflict('La operación no corresponde al estado actual.');
      tx.set(ref, { ...record, revision: revision + 1 });
    });
  }
  // listDocuments includes missing ancestors with subcollections (e.g. respuestas/{id}/paginas).
  async function* tree(ref) {
    for (const collection of await ref.listCollections()) {
      for (const child of await collection.listDocuments()) yield* tree(child);
    }
    if ((await ref.get()).exists) yield ref;
  }
  function category(ref) {
    const segments = ref.path.split('/');
    return segments.length === 2
      ? segments[0]
      : segments[0] + '/' + segments.filter((_, i) => i > 1 && i % 2 === 0).join('/');
  }
  async function preview(id) {
    const record = await get(id);
    if (!record) throw new BatchError(404, 'Ciclo no disponible.');
    const counts = {};
    for (const name of roots)
      for await (const ref of tree(db.collection(name).doc(id))) {
        const kind = category(ref);
        counts[kind] = (counts[kind] ?? 0) + 1;
      }
    const closedAt = new Date(Math.floor(clock() / 60000) * 60000 + 120000).toISOString();
    return {
      counts,
      closedAt,
      due: new Date(Date.parse(closedAt) + retention).toISOString(),
      revision: record.revision,
    };
  }
  async function purge(id, generation, limit = 100) {
    if (!generation) return false;
    const ref = records.doc(id);
    const claimed = await db.runTransaction(async (tx) => {
      const c = await get(id, tx);
      if (
        c?.generation !== generation ||
        !['closed', 'purging'].includes(c.state) ||
        clock() < Date.parse(c.due)
      )
        return false;
      if (c.state === 'closed')
        tx.update(ref, { state: 'purging', counts: {}, revision: c.revision + 1 });
      return true;
    });
    if (!claimed) return false;
    const batch = [];
    for (const name of roots) {
      for await (const child of tree(db.collection(name).doc(id))) {
        batch.push(child);
        if (batch.length === limit) break;
      }
      if (batch.length === limit) break;
    }
    return db.runTransaction(async (tx) => {
      const c = await get(id, tx);
      if (c.state !== 'purging' || c.generation !== generation) return false;
      if (!batch.length) {
        tx.set(ref, {
          id,
          name: c.name,
          state: 'purged',
          closedAt: c.closedAt,
          due: c.due,
          purgedAt: new Date(clock()).toISOString(),
          counts: c.counts,
          revision: c.revision + 1,
        });
        return true;
      }
      const counts = { ...c.counts };
      for (const snap of await tx.getAll(...batch)) {
        if (!snap.exists) continue;
        const kind = category(snap.ref);
        counts[kind] = (counts[kind] ?? 0) + 1;
        tx.delete(snap.ref);
      }
      tx.update(ref, { counts });
      return false;
    });
  }
  return { get, ensure, list, enabled, change, preview, purge };
}
