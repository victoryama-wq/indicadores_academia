# Repetición de la medición de volumen

Este cuaderno contiene el generador de datos y el contador lógico del SDK que produjeron la comparación de directorio. La variante de reproducción abre la sesión de prueba mediante el cliente de Edge y evita el selector de identidades del laboratorio. El GET autenticado, los repositorios, las semillas y las operaciones medidas son los mismos. Los tiempos varían entre ejecuciones.

1. En un checkout aislado de la aplicación auditada, instalar con los dos lockfiles y compilar la vista privada como indica la [guía Linux](../VALIDACION-LINUX.md). Copiar los dos bloques JavaScript de abajo a un directorio temporal, con los nombres indicados. Ejecutar Node desde la **raíz del checkout**.
2. Iniciar un emulador Firestore vacío y exclusivo. Usar Java 21 y el JAR 1.22.0 verificado por la [CI](../../scripts/firestore-ci.sh). Usar un HOME temporal vacío y un entorno sin credenciales. Ejemplo de arranque con la ruta local del JAR en la variable JAR:

```bash
java -jar "$JAR" --host 127.0.0.1 --port 18449 --project_id demo-auditoria41 --single_project_mode true
```

3. En dos terminales limpias usar Node 22.23.5, una carpeta temporal con los bloques en LAB y el ejecutable real de Edge en EDGE. Iniciar la semilla en la primera y esperar el anuncio de la URL local. En la segunda ejecutar la medición. El resultado se escribe junto al cuaderno extraído. Los puertos 18449 y 4349 deben estar libres antes del arranque. Terminar los dos procesos del laboratorio al finalizar. Para repetir, iniciar con otro emulador vacío.

```bash
export FIRESTORE_EMULATOR_HOST=127.0.0.1:18449 GCE_METADATA_HOST=127.0.0.1:9
node "$LAB/fixture.mjs"
# En la segunda terminal, con las mismas variables y EDGE exportado
node "$LAB/medicion.cjs"
```

<details><summary>fixture.mjs · Gateway real, dos ciclos y usuarios ficticios</summary>

```js
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";

const root = process.cwd();
const functions = join(root, "preview/functions");
const require = createRequire(join(functions, "package.json"));
const express = require("express");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const { previewGateway } = await import(join(functions, "gateway.mjs"));
const { accessDirectory } = await import(join(functions, "directory.mjs"));
const { academicCuts } = await import(
  join(functions, "moodle/academic-cuts.mjs")
);
const { firestoreBatchStore } = await import(
  join(functions, "moodle/batch-store.mjs")
);
const { runBatch, BatchError } = await import(
  join(functions, "moodle/cycle-batch.mjs")
);

assert.equal(process.env.FIRESTORE_EMULATOR_HOST, "127.0.0.1:18449");
const projectId = "demo-auditoria41";
const app = initializeApp({ projectId });
const db = getFirestore(app);
const cycles = [
  { id: "p02", name: "27-2" },
  { id: "27-3", name: "27-3" },
];
const ensure = async (id) => {
  if (!cycles.some((c) => c.id === id))
    throw new BatchError(404, "Ciclo fuera de la muestra.");
};
const batches = firestoreBatchStore(db, ensure);
const date = "2027-01-05T04:59:59Z";
const registry = accessDirectory(db, () => new Date(date));
const fixture = join(root, "scripts/fixtures/catalogo-saeko-ficticio.csv");
const systems = "sistemas-demo",
  a = "coord-demo-a",
  b = "relevo-demo";
const email = (uid) => uid + "@tecplayacar.edu.mx";
const catalog = new Map();
const reader = {
  searchCourses: async (cycle) =>
    [...catalog.values()].filter((c) => c.fullname.endsWith(" " + cycle)),
  catalog: async ({ courseId }) => ({
    courseId,
    course: catalog.get(courseId).fullname,
    activities: [
      { id: 91, name: "Actividad ficticia de contabilidad", supported: true },
    ],
  }),
  snapshot: async (id, { courseId }) => ({
    courseId,
    activity: { id },
    readAt: date,
    students: Array.from({ length: 3 }, (_, i) => ({
      registration: "FICT-" + i,
      state: i ? "pendientes" : "calificadas",
      bookGrade: 0,
    })),
  }),
};
for (const [index, cycle] of cycles.entries()) {
  const rows = ["LAF", "ARQ", "LARQ", "CONPUB", "EXTERNA", "CONPUB"].map(
    (carrera, i) => ({
      fila: i + 2,
      numero: String(i + 1),
      materia: "Materia ficticia " + (i + 1),
      grupo: cycle.name + " " + carrera + " A",
      carrera,
      modalidad: i === 5 ? "Presencial" : "Virtual",
      comparte: "",
      cicloOrigen: cycle.name,
    }),
  );
  for (const [i, row] of rows.entries()) {
    const id = 701 + 100 * index + i;
    catalog.set(id, {
      id,
      fullname: row.numero + ". " + row.materia + " " + cycle.name,
    });
  }
  await runBatch(batches, reader, cycle.id, {
    revision: 0,
    rows,
    sourceHash: "c".repeat(64),
  });
}
const csv = await readFile(fixture, "utf8");
const preview = await registry.change(
  { action: "previewCatalog", csv },
  systems,
);
assert.equal(preview.counts.new, 36);
const codes = preview.rows
  .filter((row) => row.proposed === "Coordinadora A")
  .map((row) => row.code);
assert.equal(codes.length, 8);
await registry.change(
  {
    action: "importCatalog",
    csv,
    version: preview.version,
    links: [
      {
        proposal: "Coordinadora A",
        email: email(a),
        codes,
        scope: {
          start: "2027-01-04",
          end: "2027-01-04",
          group: "*",
          modality: "Virtual",
        },
      },
    ],
  },
  systems,
);
await registry.change(
  {
    action: "user",
    email: email(b),
    role: "coordinacion",
    grants: [],
    active: true,
    revision: 0,
  },
  systems,
);

const identities = new Set([systems, a, b]);
const sessionPrefix = randomUUID() + ".";
function claims(uid) {
  if (!identities.has(uid)) throw Error("Identidad fuera de la muestra.");
  return {
    uid,
    email: email(uid),
    email_verified: true,
    firebase: { sign_in_provider: "google.com" },
    auth_time: Math.floor(Date.now() / 1000),
  };
}
const url = "http://127.0.0.1:4349";
const gateway = previewGateway({
  auth: {
    verifyIdToken: async (uid) => claims(uid),
    createSessionCookie: async (uid) => sessionPrefix + claims(uid).uid,
    verifySessionCookie: async (cookie) => {
      if (!cookie.startsWith(sessionPrefix))
        throw Error("Sesión de otra revisión.");
      return claims(cookie.slice(sessionPrefix.length));
    },
  },
  origin: () => url,
  systemsUid: () => systems,
  registry,
  batchStore: batches,
  directory: join(functions, "app/browser"),
  cycles: { enabled: async () => cycles, ensure },
  cutsFor: (cycle) => academicCuts(db, batches, cycle, ensure),
  catalogReader: () => reader,
  identifyStudent: (_id, registration) => registration,
});
const server = express();
server.disable("x-powered-by");
server.use((req, res, next) => {
  if (req.get("Host") !== new URL(url).host) return res.sendStatus(403);
  res.set("Cache-Control", "no-store");
  res.set(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self'; script-src-attr 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'; form-action 'self'; frame-ancestors 'none'",
  );
  next();
});
server.use(gateway);
server.listen(4349, "127.0.0.1", () => console.log(url));
```

</details>

<details><summary>medicion.cjs · Escenarios, contadores y series</summary>

```js
const fs = require("node:fs"),
  path = require("node:path"),
  { createRequire } = require("node:module"),
  r = createRequire(path.resolve("preview/functions/package.json")),
  client = createRequire(path.resolve("package.json"));
const { initializeApp, deleteApp } = r("firebase-admin/app"),
  { getFirestore, Transaction, Query } = r("firebase-admin/firestore");
const assert = require("node:assert/strict");
assert.equal(process.env.FIRESTORE_EMULATOR_HOST, "127.0.0.1:18449");
(async () => {
  const dbApp = initializeApp({ projectId: "demo-auditoria41" }),
    db = getFirestore(dbApp);
  const { runBatch } = await import(
      path.resolve("preview/functions/moodle/cycle-batch.mjs")
    ),
    { firestoreBatchStore } = await import(
      path.resolve("preview/functions/moodle/batch-store.mjs")
    ),
    { accessDirectory } = await import(
      path.resolve("preview/functions/directory.mjs")
    );
  let counts;
  const blank = () => ({
    queryDocs: 0,
    txDocs: 0,
    set: 0,
    update: 0,
    create: 0,
    delete: 0,
  });
  for (const [type, key, cb] of [
    [Query, "get", (x) => (counts.queryDocs += x.size)],
    [
      Transaction,
      "get",
      (x) => (counts.txDocs += typeof x.size === "number" ? x.size : 1),
    ],
    [Transaction, "getAll", (x) => (counts.txDocs += x.length)],
  ]) {
    const old = type.prototype[key];
    type.prototype[key] = async function (...args) {
      const result = await old.apply(this, args);
      cb(result);
      return result;
    };
  }
  for (const key of ["set", "update", "create", "delete"]) {
    const old = Transaction.prototype[key];
    Transaction.prototype[key] = function (...args) {
      counts[key]++;
      return old.apply(this, args);
    };
  }
  counts = blank();
  const store = firestoreBatchStore(db),
    registry = accessDirectory(db, () => new Date("2027-01-04T12:00Z")),
    browser = await client("@playwright/test").chromium.launch({
      executablePath: process.env.EDGE,
    }),
    ctx = await browser.newContext({ viewport: { width: 1440, height: 960 } });
  await ctx.route("**/*", (r) =>
    new URL(r.request().url()).origin === "http://127.0.0.1:4349"
      ? r.continue()
      : r.abort(),
  );
  const pg = await ctx.newPage();
  const session = await pg.request.post("http://127.0.0.1:4349/sesion", {
    headers: { Origin: "http://127.0.0.1:4349" },
    data: { idToken: "sistemas-demo" },
  });
  assert.equal(session.status(), 204);
  await pg.goto("http://127.0.0.1:4349/sistemas/usuarios");
  await pg.locator("#directory-search").waitFor();
  const stats = {};
  async function measure(id) {
    counts = blank();
    const list = await registry.list();
    await store.programs("p02");
    const read = { ...counts };
    const times = [];
    let bytes;
    for (let i = 0; i < 14; i++) {
      let t = performance.now();
      const res = await pg.request.get(
        "http://127.0.0.1:4349/api/sistemas/directorio?periodo=p02",
      );
      assert.equal(res.status(), 200);
      bytes = (await res.body()).length;
      if (i >= 2) times.push(+(performance.now() - t).toFixed(2));
    }
    const render = [],
      load = [],
      heap = [];
    const cdp = await ctx.newCDPSession(pg);
    for (let i = 0; i < 5; i++) {
      const start = performance.now();
      await pg.reload();
      await pg.waitForFunction(
        (n) => document.querySelectorAll("app-directory tbody tr").length === n,
        list.users.length,
      );
      load.push(+(performance.now() - start).toFixed(2));
      render.push(
        await pg.locator("#directory-search").evaluate(async (el) => {
          const start = performance.now();
          el.value = "coord-demo-a";
          el.dispatchEvent(new Event("input", { bubbles: true }));
          await new Promise((r) =>
            requestAnimationFrame(() => requestAnimationFrame(r)),
          );
          return +(performance.now() - start).toFixed(2);
        }),
      );
      assert.equal(await pg.locator("app-directory tbody tr").count(), 1);
      heap.push((await cdp.send("Runtime.getHeapUsage")).usedSize);
    }
    stats[id] = {
      users: list.users.length,
      careers: list.careers.length,
      history: list.history.length,
      repositoryOps: read,
      bytes,
      httpMs: times,
      reloadWithRowsMs: load,
      filterTwoFramesMs: render,
      rendererHeapBytes: heap,
    };
  }
  await measure("base");
  const n = 450,
    rows = Array.from({ length: n }, (_, i) => ({
      fila: i + 2,
      numero: String(i + 1),
      materia: "Materia ficticia " + (i + 1),
      grupo: "27-2 LAF A",
      carrera: "LAF",
      comparte: "",
      cicloOrigen: "27-2",
    }));
  const rev = (await db.doc("academiaCrucesSpai/p02").get()).get("revision");
  counts = blank();
  let calls = 0;
  const start = performance.now();
  await runBatch(
    store,
    {
      searchCourses: async () => {
        calls++;
        return rows.map((row, i) => ({
          id: i + 1337,
          fullname: row.numero + ". " + row.materia + " 27-2",
        }));
      },
    },
    "p02",
    { revision: rev, rows, sourceHash: "5".repeat(64) },
  );
  stats.batch = {
    ms: +(performance.now() - start).toFixed(2),
    rows: n,
    fakeCatalogCalls: calls,
    ops: { ...counts },
    linked: (await store.reportCycle("p02")).courses.length,
  };
  for (let i = 1; i <= 48; i++)
    await registry.change(
      {
        action: "user",
        email: "ficha-ficticia-" + i + "@tecplayacar.edu.mx",
        role: "coordinacion",
        active: true,
        revision: 0,
        grants: [],
      },
      "sistemas-demo",
    );
  await measure("volumen");
  fs.writeFileSync(
    path.join(__dirname, "volumen-repetido.json"),
    JSON.stringify(stats, null, 2) + "\n",
  );
  await browser.close();
  await deleteApp(dbApp);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
```

</details>
