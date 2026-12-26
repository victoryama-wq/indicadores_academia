// Ejecutar como proceso independiente desde la raíz. Instrumentación del SDK solo en este proceso.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

assert.match(process.env.FIRESTORE_EMULATOR_HOST ?? '', /^127\.0\.0\.1:\d+$/);
const root = resolve('preview/functions');
const require = createRequire(resolve(root, 'package.json'));
const { initializeApp, deleteApp } = require('firebase-admin/app');
const { getFirestore, Query, Transaction } = require('firebase-admin/firestore');
const { previewGateway } = await import(resolve(root, 'gateway.mjs'));
const { accessDirectory } = await import(resolve(root, 'directory.mjs'));
const { firestoreBatchStore } = await import(resolve(root, 'moodle/batch-store.mjs'));
const { runBatch } = await import(resolve(root, 'moodle/cycle-batch.mjs'));
const app = initializeApp({ projectId: 'demo-m4-' + randomUUID().slice(0, 8) });
const db = getFirestore(app);
const systems = 'sistemas-demo';
const registry = accessDirectory(db, () => new Date('2027-01-05T04:59:59Z'));
const {demoEdition}=await import('./fixtures/di.mjs');
const batchStore = firestoreBatchStore(db, undefined, demoEdition);
const server = previewGateway({
  registry,
  batchStore,
  directory: resolve(root, 'app/browser'),
  cycles: { enabled: async () => [{ id: 'p02', name: '27-2' }] },
  systemsUid: () => systems,
  auth: {
    verifySessionCookie: async () => ({
      uid: systems,
      email: systems + '@tecplayacar.edu.mx',
      email_verified: true,
      firebase: { sign_in_provider: 'google.com' },
    }),
  },
}).listen(0, '127.0.0.1');
await once(server, 'listening');

// Contar operaciones lógicas de lectura (una llamada getAll puede devolver muchas páginas).
let counts;
for (const [Class, method] of [
  [Query, 'get'],
  [Transaction, 'get'],
  [Transaction, 'getAll'],
]) {
  const original = Class.prototype[method];
  Class.prototype[method] = async function (...args) {
    const result = await original.apply(this, args);
    if (counts) {
      const ref = method === 'getAll' ? args[0] : method === 'get' && args.length ? args[0] : this;
      const name = ref.path?.split('/')[0] ?? ref._queryOptions.collectionId;
      const entry = (counts[name] ??= { calls: 0, docs: 0 });
      entry.calls++;
      entry.docs += result.size ?? result.length ?? 1;
    }
    return result;
  };
}
const url = 'http://127.0.0.1:' + server.address().port + '/api/sistemas/directorio?periodo=p02';
async function get(suffix) {
  const response = await fetch(url + suffix, {
    headers: { Cookie: '__session=' + systems, Accept: 'application/json' },
  });
  const body = await response.text();
  return {
    status: response.status,
    bytes: Buffer.byteLength(body),
    data: response.ok ? JSON.parse(body) : null,
  };
}
async function measure(view) {
  const ms = [];
  let bytes, reads;
  for (let i = 0; i < 14; i++) {
    counts = {};
    const t = performance.now();
    const result = await get(view ? '&vista=' + view : '');
    const elapsed = performance.now() - t;
    assert.equal(result.status, 200);
    if (i >= 2) ms.push(+elapsed.toFixed(2));
    bytes = result.bytes;
    reads = counts;
    counts = null;
  }
  const sorted = ms.toSorted((a, b) => a - b);
  return { reads, bytes, median: +((sorted[5] + sorted[6]) / 2).toFixed(2), p95: sorted[11], ms };
}
const output = {};
const change = (body) => registry.change(body, systems);
const add = (name) =>
  change({
    action: 'user',
    email: name + '@tecplayacar.edu.mx',
    role: 'coordinacion',
    active: true,
    revision: 0,
    grants: [],
  });
try {
  const csv = await readFile('scripts/fixtures/catalogo-saeko-ficticio.csv', 'utf8');
  const preview = await change({ action: 'previewCatalog', csv });
  const proposal = 'Coordinadora A';
  const codes = preview.rows.filter((r) => r.proposed === proposal).map((r) => r.code);
  assert.equal(codes.length, 8);
  await change({
    action: 'importCatalog',
    version: preview.version,
    csv,
    links: [
      {
        proposal,
        codes,
        email: 'coord-demo-a@tecplayacar.edu.mx',
        scope: { start: '2027-01-04', end: '2027-01-04', group: '*', modality: 'Virtual' },
      },
    ],
  });
  await add('relevo-demo');
  for (const n of [6, 450]) {
    const rows = Array.from({ length: n }, (_, i) => {
      const carrera = n === 6 ? ['LAF', 'ARQ', 'LARQ', 'CONPUB', 'EXTERNA', 'CONPUB'][i] : 'LAF';
      return {
        fila: i + 2,
        numero: String(i + 1),
        materia: 'Materia ficticia ' + (i + 1),
        grupo: '27-2 ' + carrera + ' A',
        carrera,
        comparte: '',
        cicloOrigen: '27-2',
        ...(n === 6 ? { modalidad: i === 5 ? 'Presencial' : 'Virtual' } : {}),
      };
    });
    await runBatch(
      batchStore,
      {
        searchCourses: async () =>
          rows.map((r, i) => ({ id: i + 1337, fullname: r.numero + ' ' + r.materia + ' 27-2' })),
      },
      'p02',
      { revision: n === 6 ? 0 : 1, rows, sourceHash: (n === 6 ? 'c' : '5').repeat(64) },
    );
    if (n === 450) for (let i = 1; i <= 48; i++) await add('ficha-ficticia-' + i);
    output[n] = {};
    for (const view of process.argv.includes('--base')
      ? ['']
      : ['usuarios', 'carreras', 'historial'])
      output[n][view || 'conjunto'] = await measure(view);
  }
  const damaged = db.doc('academiaUsuarios/incompleta-demo');
  await damaged.set({ active: true, role: 'coordinacion', revision: 1 });
  const result = await get('&vista=usuarios');
  output.incomplete = {
    status: result.status,
    valid: result.data?.users.length,
    issues: result.data?.issues?.length,
  };
  console.log(JSON.stringify(output, null, 2));
} finally {
  server.close();
  await deleteApp(app);
}
