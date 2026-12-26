import { demoEdition } from '../../../scripts/fixtures/di.mjs';
import './mixed-cuts.cases.mjs';
import test from 'node:test';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { initializeApp, deleteApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { moodleReader } from './reader.mjs';
import { validateRows, resolveBatch, runBatch, saveBatchInput } from './cycle-batch.mjs';
import { operatingReport } from './operating-report.mjs';
import { firestoreBatchStore } from './batch-store.mjs';

const row = (fila, numero, grupo = '27-1 DEMO A') => ({
  fila,
  numero,
  grupo,
  materia: 'Materia demo',
  carrera: 'Demo',
  comparte: '',
  cicloOrigen: '27-1',
});
const course = (id, number) => ({ id, fullname: number + ' Materia demo 27-1' });
const rows = [
  { ...row(4, '005'), comparte: '27-1 DEMO B' },
  row(5, '5'),
  row(6, '6'),
  row(7, '7'),
  row(8, '7', '27-1 DEMO B'),
  row(9, '8', '27-1 ING-FCS A'),
];
const sourceHash = 'a'.repeat(64);
const courses = [course(50, '005'), course(61, '6'), course(62, '6'), course(70, '7')];

test('clasifica una vez cada fila, incluidos grupos compartidos, y conserva los ceros', () => {
  const result = resolveBatch('p01', validateRows('p01', rows), courses);
  assert.deepEqual(result.counts, {
    received: 6,
    excluded: 1,
    eligible: 5,
    linked: 1,
    missing: 1,
    review: 3,
  });
  assert.deepEqual(result.links, [{ fila: 4, courseId: 50 }]);
  assert.deepEqual(
    result.exceptions.map((r) => r.fila),
    [5, 6, 7, 8],
  );
  assert.match(result.exceptions[1].reason, /Más de un curso/);
  assert.match(result.exceptions[2].reason, /Varias imparticiones/);
  assert.throws(() => validateRows('p02', rows));
  assert.throws(() => validateRows('p01', [{ ...rows[0], email: 'demo@example.invalid' }]));
  assert.equal(validateRows('p01',[{...rows[0],docente:'Docente Demo',modalidad:'Virtual'}])[0].docente,'Docente Demo');
});

test('una búsqueda parcial falla incluso cuando devuelve candidatos', async () => {
  const reader = moodleReader('ficticio', async () =>
    Response.json({ courses, total: courses.length + 1 }),
  );
  let completed;
  const store = {
    begin: async () => ({ rows, revision: 1 }),
    finish: async (_c, _v, _r, result) => {
      completed = result;
    },
  };
  await assert.rejects(runBatch(store, reader, 'p01', { revision: 0, rows, sourceHash }), {
    status: 503,
  });
  assert.equal(completed, null);
});

test(
  'Firestore conserva versiones, resultados y el orden de las ejecuciones',
  {
    skip: !process.env.FIRESTORE_EMULATOR_HOST && 'Requiere el emulador de Firestore',
  },
  async (t) => {
    assert.match(process.env.FIRESTORE_EMULATOR_HOST, /^(?:127\.0\.0\.1|localhost):\d+$/);
    const name = 'demo-cruce-' + randomUUID().slice(0, 8);
    const app = initializeApp({ projectId: name }, name);
    t.after(() => deleteApp(app));
    const db = getFirestore(app);
    const store = firestoreBatchStore(db, undefined, demoEdition);
    const reader = { searchCourses: async () => courses };
    const run = (body, source = reader) => runBatch(store, source, 'p01', body);
    await run({ revision: 0, rows, sourceHash });
    const first = await store.state('p01');
    assert.equal(first.result.serial, 1);
    assert.equal(first.result.exceptions.length, 4);
    assert.deepEqual(await store.offering('p01',50),{program:'Demo', groups:['27-1 DEMO A','27-1 DEMO B'], version:1});
    assert.equal(await store.offering('p02',50),null);
    assert.equal(await store.offering('p01',61),null);
    const version = first.version;
    await run({ revision: 1, rows, sourceHash });
    const again = await firestoreBatchStore(db, undefined, demoEdition).state('p01');
    assert.equal(again.versions.length, 1);
    assert.deepEqual(again.result.counts, first.result.counts);
    assert.equal((await store.state('p02')).result, null);
    const stale = await store.begin('p01', version, null, 2);
    const newer = rows.slice(0, 1);
    await assert.rejects(
      run(
        { revision: 3, rows: newer, sourceHash },
        {
          searchCourses: async () => {
            throw Error();
          },
        },
      ),
      { status: 503 },
    );
    const failed = await store.state('p01');
    assert.equal((await store.offering('p01',50)).version,1);
    assert.equal(failed.status, 'incomplete');
    assert.deepEqual(failed.result, again.result);
    assert.equal(failed.versions.length, 2);
    await run({ revision: 4, version: failed.version });
    await assert.rejects(
      store.finish('p01', version, stale.revision, resolveBatch('p01', rows, courses)),
      { status: 409 },
    );
    await assert.rejects(run({ revision: 4, version }), { status: 409 });
    const final = await store.state('p01');
    assert.equal((await store.offering('p01',50)).version,2);
    assert.equal(final.version, failed.version);
    assert.equal(final.result.serial, 2);
    assert.equal(final.result.counts.linked, 1);
    // Exercise multiple Firestore documents with the operating batch size.
    const large = Array.from({ length: 730 }, (_, i) => ({
      ...row(i + 2, String(i + 1), '27-2 DEMO A'),
      cicloOrigen: '27-2',
    }));
    const batchReader = {
      searchCourses: async () =>
        large.map((r) => ({ id: r.fila, fullname: r.numero + ' Materia demo 27-2' })),
    };
    assert.equal((await store.reportCycle('p02')).status,'empty');
    await saveBatchInput(store, 'p02', {revision:0, sourceHash, rows:large});
    const prepared = await store.reportCycle('p02');
    assert.equal(prepared.status,'prepared');
    assert.deepEqual(prepared.courses,[]);
    const savedVersion = (await store.state('p02')).version;
    await runBatch(store, batchReader, 'p02', { revision: 1, version:savedVersion });
    const operating = await store.reportCycle('p02');
    assert.equal(operating.status, 'complete');
    assert.equal(operating.serial, 1);
    assert.equal(operating.courses.length,large.length);
    const largeState = await store.state('p02');
    await runBatch(store, batchReader, 'p02', { revision: 2, version: largeState.version });
    assert.equal((await store.state('p02')).result.counts.linked, 730);
    assert.deepEqual((await store.state('p01')).result, final.result);
    const page = await db
      .doc('academiaCrucesSpai/p01/versiones/' + final.version + '/resultado/0')
      .get();
    assert.deepEqual(JSON.parse(page.get('payload').toString()), [{ fila: 4, courseId: 50 }]);
  },
);

test('el informe operativo valida ciclo, vínculo, tarea y diferencia cero de lectura pendiente', async () => {
  const linked = {id:781,numero:'005.',materia:'Materia demo',program:'Demo',groups:['27-2 DEMO A']};
  let status = 'empty', title = '005. Materia demo 27-2', calls = 0, fail = false;
  const store = {reportCycle:async cycle=>({cycle,status,courses:status==='complete'?[linked]:[],serial:1})};
  const reader = {
    catalog:async () => { calls++; return {courseId:781, course:title, activities:[
      {id:101, name:'Actividad ficticia', supported:true}, {id:102, name:'Restringida',supported:false}]}; },
    snapshot:async () => {
      if(fail) throw Error('ficticio');
      return {courseId:781,activity:{id:101},readAt:'2027-01-04T15:15:00Z',students:[]};
    }
  };
  const read = (course='781', task='101')=>operatingReport(store, reader, 'p02', course, task);
  for(status of ['empty','prepared','running','incomplete']) assert.equal((await read()).reading,null);
  status='complete';
  assert.equal((await read('4377')).reading,null);
  assert.equal(calls,0);
  title='005. Materia demo 27-1';
  assert.equal((await read()).reading,null);
  title='005. Materia demo 27-2';
  assert.equal((await read('781','102')).notice,'Sin cobertura para esta selección');
  const result=await read();
  assert.deepEqual(result.reading.summary,{students:0,graded:0,pending:0,determined:0});
  assert.equal(result.reading.activities[0].instance,101);
  fail=true;
  const pending=await read();
  assert.equal(pending.reading,null);
  assert.match(pending.notice,/Lectura pendiente/);
});

test('el corte comparte identidades seudónimas y solo proyecta una lectura validada', async () => {
  const store={reportCycle:async()=>({status:'complete',courses:[{id:81,numero:'018.',materia:'Materia Demo',groups:[]}]})};
  const activity={id:99,name:'Tarea demo sin fecha',supported:true};
  let state='calificadas';
  const reader={
    catalog:async()=>({courseId:81,course:'018. Materia Demo 27-2',activities:[activity]}),
    snapshot:async()=>({courseId:81,activity,readAt:'2027-01-04T15:30:00Z',expectedCount:null,
      students:[{state,bookGrade:0,registration:'TUP00027',name:'Identidad ficticia'}]})
  };
  const read=()=>operatingReport(store,reader,'p02','81','99',registration=>registration==='TUP00027'?'alias-1':null);
  const complete=await read();
  assert.equal(complete.reading.summary.graded,1);
  assert.deepEqual(complete.evidence.rows,[{student:'alias-1',state:'calificadas',bookGrade:0}]);
  assert.doesNotMatch(JSON.stringify(complete),/TUP00027|Identidad ficticia/);
  state='desconocido';
  const invalid=await read();
  assert.equal(invalid.reading,null);
  assert.equal(invalid.evidence,undefined);
});

test('tres perfiles ven solo sus imparticiones y sus entregas en el cruce emulado', {
  skip: !process.env.FIRESTORE_EMULATOR_HOST,
}, async t => {
  assert.match(process.env.FIRESTORE_EMULATOR_HOST, /^127\.0\.0\.1:\d+$/);
  const projectId = 'demo-perfiles-' + randomUUID().slice(0, 8);
  const app = initializeApp({ projectId }, projectId);
  t.after(() => deleteApp(app));
  const batchStore = firestoreBatchStore(getFirestore(app), undefined, demoEdition);
  const offers = ['A', 'B', 'C'].map((group, i) => ({
    ...row(i + 2, String(i + 1), '27-2 DEMO ' + group),
    cicloOrigen: '27-2', modalidad: i === 2 ? 'Presencial' : 'Virtual',
    comparte: i === 1 ? '27-2 DEMO A' : '',
  }));
  const reader = {
    searchCourses: async () => offers.map(r => ({ id: r.fila, fullname: r.numero + ' Materia demo 27-2' })),
    catalog: async ({ courseId }) => ({
      courseId, course: (courseId - 1) + ' Materia demo 27-2',
      activities: [{ id: courseId * 10, name: 'Unidad 1', supported: true }],
    }),
    snapshot: async (id, { courseId }) => ({
      courseId, activity: { id }, readAt: '2027-01-04T15:00:00Z',
      students: [{ registration: 'demo', state: 'pendientes' }],
    }),
  };
  await runBatch(batchStore, reader, 'p02', { revision: 0, rows: offers, sourceHash });
  const grant = (modality, group) => ({ cycle: 'p02', program: 'DEMO', modality, group });
  const assignments = {
    coord: { role: 'coordinacion', active: true, grants: [grant('Virtual', '27-2 DEMO A')] },
    dir: { role: 'direccion', active: true, grants: [grant('Presencial', '*')] },
  };
  const { previewGateway } = await import('../gateway.mjs');
  const origin = 'https://demo.invalid';
  const gateway = previewGateway({ batchStore, catalogReader: () => reader,
    systemsUid: () => 'sis', origin: () => origin, assignments: () => assignments,
    directory: process.cwd(), identifyStudent: () => 'alias',
    auth: { verifySessionCookie: async uid => ({ uid, email: uid + '@tecplayacar.edu.mx',
      email_verified: true, firebase: { sign_in_provider: 'google.com' } }) },
  });
  const server = gateway.listen(0, '127.0.0.1');
  await new Promise(ok => server.once('listening', ok));
  t.after(() => new Promise(ok => server.close(ok)));
  const call = (uid, path) => fetch('http://127.0.0.1:' + server.address().port + path,
    { headers: { Cookie: '__session=' + uid, Accept: 'application/json' } });
  const api = '/api/sistemas/reportes/p02?lote=' + randomUUID();
  for (const [uid, ids] of [['sis', [2, 3, 4]], ['coord', [2]], ['dir', [4]]]) {
    const result = await (await call(uid, api + '&carrera=todas')).json();
    assert.deepEqual(result.courses.map(c => c.id), ids);
    let pending = 0;
    for (const id of [2, 3, 4]) {
      const detail = await call(uid, api + '&curso=' + id + '&actividad=' + id * 10);
      if (ids.includes(id)) pending += (await detail.json()).reading.summary.pending;
      else assert.equal(detail.status, 403);
    }
    assert.equal(pending, ids.length);
    if (uid !== 'sis') {
      for (const path of ['/api/sistemas/cruces/p02', '/sistemas/cruce', '/piloto-moodle',
        '/api/sistemas/reporte-unidad-1']) assert.equal((await call(uid, path)).status, 403);
    }
  }
  assignments.coord.active = false;
  assert.equal((await call('coord', api)).status, 403);
});


test('cobertura por versión, confirmación vigente y lectura histórica sin resumen', async (t) => {
  assert.match(process.env.FIRESTORE_EMULATOR_HOST ?? '', /^127\.0\.0\.1:\d+$/);
  const app = initializeApp({ projectId: 'demo-oferta-' + randomUUID().slice(0, 8) });
  t.after(() => deleteApp(app));
  const db = getFirestore(app);
  const store = firestoreBatchStore(db, undefined, demoEdition);
  const input = ['COMPUB','CONPUB','LAF'].map(carrera => ({carrera}));
  await store.begin('p02','v1',input,0);
  const original = {programs:['CONPUB','LAF'],version:'v1',revision:1,complete:false};
  assert.deepEqual(await store.programs('p02'), original);
  await store.confirmOffer('p02','v1',1,'sistemas-demo');
  assert.deepEqual(await store.programs('p02'), {...original,complete:true});
  await store.begin('p02','v2',[{carrera:'ARQ'}],1);
  assert.deepEqual(await store.programs('p02'), {programs:['ARQ'],version:'v2',revision:2,complete:false});
  await assert.rejects(store.confirmOffer('p02','v1',1,'sistemas-demo'),{status:409});
  // Reproduce the schema of an old upload, without modifying an existing input.
  const legacy = db.doc('academiaCrucesSpai/p01/versiones/v1');
  await db.doc('academiaCrucesSpai/p01').set({version:'v1',revision:1});
  await legacy.set({serial:1,pages:1});
  await legacy.collection('insumo').doc('0').set({payload:Buffer.from(JSON.stringify(input))});
  assert.deepEqual(await store.programs('p01'), original);
  assert.deepEqual((await legacy.get()).data(),{serial:1,pages:1});
  const large = Array.from({length:100},(_,i)=>({carrera:'A'.repeat(400)+i}));
  await store.begin('p02','v3',large,2);
  assert.equal((await db.doc('academiaCrucesSpai/p02/versiones/v3').get()).get('programCodesV1'),undefined);
  assert.deepEqual((await store.programs('p02')).programs,large.map(r=>r.carrera));
});

// Ejecutar en otro proceso para aislar la instrumentación del SDK de las demás pruebas.
test('M7 · recuperar el corte por ámbito sin releer Moodle ni escribir páginas obsoletas', {
  skip: !process.env.FIRESTORE_EMULATOR_HOST,
}, async () => {
  const script = fileURLToPath(new URL('../../../scripts/medir-cortes.mjs', import.meta.url));
  const { stdout } = await promisify(execFile)(process.execPath, [script, 'control'], { timeout: 60000 });
  const result = JSON.parse(stdout);
  assert.equal(result.latePages, 0);
  assert.equal(result.extraReaderCalls, 0);
  assert.deepEqual(result.integrity.partial, { courses: 6, tasks: 7, verified: 6 });
});

test(
  'DI versionada antes de buscar y antes de publicar, sin contaminar el histórico',
  {
    skip: !process.env.FIRESTORE_EMULATOR_HOST,
  },
  async (t) => {
    assert.match(process.env.FIRESTORE_EMULATOR_HOST, /^127\.0\.0\.1:\d+$/);
    const projectId = 'demo-di-' + randomUUID().slice(0, 8);
    const app = initializeApp({ projectId }, projectId);
    t.after(() => deleteApp(app));
    const db = getFirestore(app);
    const offers = ['001.', '001', '002', '003', '004', '005', '006', '007', '008'].map(
      (numero, i) => ({
        ...row(i + 2, numero, '27-2 DEMO A'),
        docente: 'Demo',
        modalidad: 'Virtual',
        cicloOrigen: '27-2',
      }),
    );
    let status = 'Finalizado';
    const edition = (ctx) => {
      const data = demoEdition(ctx);
      const [first, old, pending, partial, blank, unknown, other, shared] = data.proofs;
      first.source.status = status;
      old.regime = 'anterior';
      pending.source.status = 'Pendiente';
      partial.source.status = 'En proceso';
      blank.source.status = '';
      unknown.source.status = null;
      other.source.program = 'Otra';
      other.source.key = first.source.key;
      shared.source.program = 'Otra';
      shared.source.level = 'especialidad';
      shared.reuse = 'Uso por dictamen de esta fila';
      data.proofs.pop();
      return data;
    };
    const store = firestoreBatchStore(db, undefined, edition);
    const calls = [];
    const reader = {
      async searchCourses(name) {
        calls.push(name);
        const i = offers.findIndex((r) => r.numero + ' ' + r.materia + ' 27-2' === name);
        assert.ok(i === 0 || i === 7);
        return [{ id: 900 + i, fullname: name }];
      },
      async catalog({ courseId }) {
        calls.push(courseId);
        return { courseId, course: calls[courseId - 900 === 0 ? 0 : 1], activities: [] };
      },
    };
    const body = { revision: 0, rows: offers, sourceHash };
    await assert.rejects(runBatch(firestoreBatchStore(db), reader, 'p02', body), { status: 409 });
    await runBatch(store, reader, 'p02', body);
    assert.deepEqual(calls, ['001. Materia demo 27-2', '007 Materia demo 27-2']);
    const state = await store.state('p02');
    assert.equal(state.result.counts.received, 9);
    assert.equal(state.result.exceptions.length, 7);
    assert.deepEqual(
      (await store.reportCycle('p02')).courses.map((c) => c.id),
      [900, 907],
    );
    await operatingReport(store, reader, 'p02', '901');
    assert.equal(calls.length, 2);
    const { academicCuts } = await import('./academic-cuts.mjs');
    const cuts = academicCuts(db, store);
    const initial = await cuts.begin();
    for (const id of initial.courses) await cuts.collect(initial.id, id, reader);
    await cuts.finish(initial.id);
    const next = await cuts.begin();
    for (const id of next.courses) await cuts.collect(next.id, id, reader);
    const used = calls.length;
    status = 'Pendiente';
    assert.deepEqual((await store.reportCycle('p02')).courses, []);
    await assert.rejects(cuts.finish(next.id), { status: 409 });
    assert.equal((await cuts.find({ role: 'sistemas' }, {})).id, initial.id);
    assert.equal((await cuts.find({ role: 'sistemas' }, { id: initial.id })).courses.length, 2);
    await assert.rejects(
      cuts.find({ role: 'coordinacion', grants: [] }, { id: initial.id, courseId: 900 }),
      { status: 403 },
    );
    assert.equal(calls.length, used);
    await runBatch(store, reader, 'p02', { version: state.version, revision: state.revision });
    assert.deepEqual(
      (await store.reportCycle('p02')).courses.map((c) => c.id),
      [907],
    );
    assert.deepEqual(calls.slice(used), ['007 Materia demo 27-2']);
  },
);

test('el inventario valida el literal antes de buscar y conserva la otra oferta', async () => {
  const offers = ['202.', '0202.'].map((n, i) => ({
    ...row(i + 1, n, '27-2 DEMO A'),
    cicloOrigen: '27-2',
  }));
  for (const locator of ['202.', '202', '0202.', '', undefined]) {
    const queries = [];
    let saved;
    const store = {
      begin: async (cycle, spaiVersion, rows) => {
        const edition = demoEdition({ cycle, spaiVersion, rows });
        if (locator === undefined) delete edition.proofs[0].locator;
        else edition.proofs[0].locator = locator;
        return { revision: 1, rows, di: { edition, stamp: 'demo' } };
      },
      finish: async (_cycle, _version, _revision, result) => {
        saved = result;
      },
    };
    const reader = {
      async searchCourses(fullname) {
        queries.push(fullname);
        return [{ id: fullname.startsWith('0') ? 802 : 801, fullname }];
      },
    };
    await runBatch(store, reader, 'p02', { revision: 0, rows: offers, sourceHash });
    const valid = locator === '202.';
    assert.deepEqual(
      queries,
      offers.slice(valid ? 0 : 1).map((o) => o.numero + ' Materia demo 27-2'),
    );
    assert.deepEqual(
      saved.links.map((l) => l.courseId),
      valid ? [801, 802] : [802],
    );
    if (!valid) assert.equal(saved.exceptions[0].reason, 'Localizador SPAI sin acreditar');
  }
});
