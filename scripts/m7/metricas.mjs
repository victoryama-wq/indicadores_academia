// Instrumentación por fase en un proceso exclusivo. Los contadores describen el SDK, no la factura.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { Firestore, Transaction, Query } = createRequire(
  new URL('../../preview/functions/package.json', import.meta.url),
)('firebase-admin/firestore');

export function distribution(values) {
  const sorted = values.toSorted((a, b) => a - b);
  const q = (p) => sorted[Math.ceil(p * sorted.length) - 1];
  return { n: values.length, p50: q(0.5), p95: q(0.95), max: q(1) };
}
const now = () => performance.now();
const ms = (n) => Math.round(n * 100) / 100;
let current;
export function instrument() {
  for (const [type, method] of [
    [Firestore, 'getAll'],
    [Transaction, 'get'],
    [Transaction, 'getAll'],
    [Query, 'get'],
  ]) {
    const get = type.prototype[method];
    type.prototype[method] = async function (...args) {
      const result = await get.apply(this, args);
      if (current) {
        const fs = current.fs;
        const docs = result.docs ?? (Array.isArray(result) ? result : [result]);
        fs.calls++;
        if (result.docs) fs.queries++;
        fs.returned += docs.filter((doc) => doc.exists).length;
        fs.absent += docs.filter((doc) => !doc.exists).length;
      }
      return result;
    };
  }
  for (const op of ['set', 'create', 'update', 'delete']) {
    const write = Transaction.prototype[op];
    Transaction.prototype[op] = function (...args) {
      const result = write.apply(this, args);
      if (current) current.fs.writes++;
      return result;
    };
  }
}

export async function measure(operation) {
  assert.ok(!current);
  const requests = [];
  const fs = { calls: 0, queries: 0, returned: 0, absent: 0, writes: 0 };
  let active = 0,
    peak = 0;
  current = { fs };
  const initial = process.memoryUsage();
  const memory = { initialRSS: initial.rss, peakRSS: initial.rss, peakHeap: initial.heapUsed };
  const sample = () => {
    const { rss, heapUsed } = process.memoryUsage();
    memory.peakRSS = Math.max(memory.peakRSS, rss);
    memory.peakHeap = Math.max(memory.peakHeap, heapUsed);
  };
  const interval = setInterval(sample, 50);
  const start = now();
  try {
    await operation(async (request, stage) => {
      active++;
      peak = Math.max(peak, active);
      const begin = now();
      try {
        const response = await request();
        requests.push({ stage, ms: ms(now() - begin), bytes: response.bytes });
        return response.data;
      } finally {
        active--;
      }
    });
    sample();
    const metrics = { elapsedMs: ms(now() - start), memory, fs };
    if (requests.length)
      metrics.http = {
        latencyMs: distribution(requests.map((r) => r.ms)),
        peak,
        totalBytes: requests.reduce((sum, r) => sum + r.bytes, 0),
        maxBytes: Math.max(...requests.map((r) => r.bytes)),
      };
    if (requests[0]?.stage)
      metrics.http.stages = Object.fromEntries(
        Object.entries(Object.groupBy(requests, (row) => row.stage)).map(([name, rows]) => [
          name,
          distribution(rows.map((row) => row.ms)),
        ]),
      );
    return metrics;
  } finally {
    clearInterval(interval);
    current = undefined;
  }
}

// Tamaño lógico de documentos del esquema de cortes (sin índices).
const text = (value) => Buffer.byteLength(value) + 1;
function size(value) {
  if (typeof value === 'string') return text(value);
  if (typeof value === 'number') return 8;
  if (value === null || typeof value === 'boolean') return 1;
  if (Buffer.isBuffer(value)) return value.length;
  if (Array.isArray(value)) return value.reduce((n, v) => n + size(v), 0);
  return 32 + Object.entries(value).reduce((n, [k, v]) => n + text(k) + size(v), 0);
}
export async function storage(db, id) {
  const root = db.doc('academiaCortes/p02');
  const manifest = await root.collection('guardados').doc(id).get();
  const attempt = root.collection('lecturas').doc(id);
  let total = 0,
    max = 0,
    documents = 0,
    pageMax = 0;
  function count(doc) {
    assert.ok(doc.exists);
    const bytes = 16 + doc.ref.path.split('/').reduce((n, s) => n + text(s), 0) + size(doc.data());
    total += bytes;
    documents++;
    max = Math.max(max, bytes);
    assert.ok(bytes < 1048576);
  }
  async function pages(ref, n) {
    const list = await db.getAll(
      ...Array.from({ length: n }, (_, i) => ref.collection('paginas').doc(String(i))),
    );
    for (const doc of list) {
      count(doc);
      const length = doc.get('bytes').length;
      assert.ok(length > 0 && length <= 384 * 1024);
      pageMax = Math.max(pageMax, length);
    }
  }
  count(manifest);
  count(await attempt.get());
  await pages(attempt, manifest.get('pages'));
  const markers = await attempt.collection('imparticiones').get();
  const sizes = [];
  for (const marker of markers.docs) {
    count(marker);
    sizes.push(marker.get('pages'));
    await pages(
      marker.ref.collection('respuestas').doc(marker.get('payload')),
      marker.get('pages'),
    );
  }
  return {
    documents,
    total,
    max,
    pageMax,
    catalogPages: manifest.get('pages'),
    responsePages: sizes.reduce((a, b) => a + b, 0),
    splitCourses: sizes.filter((n) => n > 1).length,
    coverage: manifest.get('coverage'),
  };
}
