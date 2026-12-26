import { linkRule } from './course-match.mjs';
import { canonical } from './offering-rules.mjs';
import { createHash } from 'node:crypto';
import { BatchError } from './cycle-batch.mjs';

const stale = () =>
  new BatchError(
    409,
    'Otra ejecución cambió la versión vigente. Revisa el ciclo y vuelve a ejecutar.',
  );
const size = 20;

// Each payload is bounded and stored as bytes instead of an indexed map per offering.
function writePages(tx, ref, name, rows) {
  for (let start = 0; start < rows.length; start += size) {
    tx.set(ref.collection(name).doc(String(start / size)), {
      payload: Buffer.from(JSON.stringify(rows.slice(start, start + size))),
    });
  }
  return Math.ceil(rows.length / size);
}
async function readPages(tx, ref, name, count) {
  if (!count) return [];
  const refs = Array.from({ length: count }, (_, i) => ref.collection(name).doc(String(i)));
  return (await tx.getAll(...refs)).flatMap((doc) =>
    JSON.parse(doc.get('payload').toString('utf8')),
  );
}

function programCodes(rows) {
  return [...new Set(rows.map((row) => canonical(row.carrera)))];
}

// Only immutable input contributes to the summary. Confirmation and revision are read live.
function programSummary(rows) {
  const payload = Buffer.from(JSON.stringify(programCodes(rows)));
  return payload.length <= 32768 ? { programCodesV1: payload } : {};
}

export function firestoreBatchStore(db, ensureEnabled = async () => {}, readEdition) {
  const root = (cycle) => db.collection('academiaCrucesSpai').doc(cycle);
  let cachedOffering;
  const courseCatalogs = new Map();
  // La edición de origen y el estatus se comprueban incluso con catálogo en caché.
  async function selection(cycle, spaiVersion, rows, tx) {
    if (cycle === 'p01') return { stamp: null };
    const edition = await readEdition?.({ cycle, spaiVersion, rows, tx });
    if (!edition) throw new BatchError(409, 'Falta acreditar la edición DI de la oferta.');
    return { edition, stamp: createHash('sha256').update(JSON.stringify(edition)).digest('hex') };
  }
  const immutableRows = new Map();
  async function verifySelection(cycle, version, expected, tx) {
    if (cycle === 'p01') return true;
    if (!expected || !readEdition) return false;
    const ref = root(cycle).collection('versiones').doc(version);
    const cached = immutableRows.get(cycle);
    const rows =
      cached?.version === version
        ? cached.rows
        : await readPages(tx, ref, 'insumo', (await tx.get(ref)).get('pages'));
    immutableRows.set(cycle, { version, rows });
    return (await selection(cycle, version, rows, tx)).stamp === expected;
  }
  return {
    verifySelection,
    async programs(cycle) {
      return db.runTransaction(async tx => {
        const head = root(cycle);
        const status = await tx.get(head);
        const version = status.get('version');
        if (!version) return {programs:[],revision:0,complete:false,version:null};
        const ref = head.collection('versiones').doc(version);
        const input = await tx.get(ref);
        const saved = input.get('programCodesV1');
        const programs = saved === undefined
          ? programCodes(await readPages(tx, ref, 'insumo', input.get('pages')))
          : JSON.parse(saved.toString('utf8'));
        if (!Array.isArray(programs) || !programs.length || programs.some(code => typeof code !== 'string' || !code))
          throw new BatchError(503, 'No se pudo verificar la cobertura de la oferta.');
        return { programs, revision: status.get('revision'), version, complete: input.get('fullOffer') === true };
      },{readOnly:true});
    },
    confirmOffer(cycle,version,revision,actor) {
      return db.runTransaction(async tx => {
        await ensureEnabled(cycle,tx);
        const head = root(cycle);
        const state = await tx.get(head);
        if (!version || state.get('revision') !== revision || state.get('version') !== version) throw stale();
        tx.update(head.collection('versiones').doc(version),{fullOffer:true,confirmedBy:actor,confirmedAt:new Date().toISOString()});
      });
    },
    async offering(cycle, courseId) {
      return db.runTransaction(
        async (tx) => {
          const head = root(cycle);
          const version = (await tx.get(head)).get('lastValid');
          if (!version) return null;
          const ref = head.collection('versiones').doc(version);
          const input = await tx.get(ref);
          const result = input.get('result');
          if (result?.linkRule !== linkRule) return null;
          if (!await verifySelection(cycle,version,result.diStamp,tx)) return null;
          // Una reejecución puede cambiar el vínculo incluso para el mismo XLSX.
          const key = [ref.path, result.linkRule, result.revision, result.at, courseId].join('|');
          if (cachedOffering?.key === key) return cachedOffering.value;
          const links = (await readPages(tx, ref, 'resultado', result.pages)).filter(
            (row) => row.courseId === courseId,
          );
          let value = null;
          if (links.length === 1) {
            const rows = (await readPages(tx, ref, 'insumo', input.get('pages'))).filter(
              (row) => row.fila === links[0].fila,
            );
            if (rows.length === 1) {
              const { carrera, grupo, comparte } = rows[0];
              const groups = [grupo, ...comparte.split(/[,;\n]/)]
                .map((s) => s.trim())
                .filter(Boolean);
              value = {
                program: carrera,
                groups: [...new Set(groups)],
                version: input.get('serial'),
              };
            }
          }
          cachedOffering = { key, value };
          return value;
        },
        { readOnly: true },
      );
    },
    reportCycle(cycle) {
      return db.runTransaction(async tx => {
        const head = root(cycle);
        const state = (await tx.get(head)).data();
        if (!state?.version) return { cycle, status: 'empty', courses: [] };
        if (state.status === 'complete' && state.linkRule !== linkRule)
          return {cycle, revision:state.revision, status:'prepared', courses:[]};
        if(state.status==='complete' && !await verifySelection(cycle,state.version,state.diStamp,tx))
          return {cycle,revision:state.revision,status:'prepared',courses:[]};
        const cacheKey = [linkRule, state.version, state.revision, state.status,state.diStamp].join('/');
        const cached = courseCatalogs.get(cycle);
        if (cached?.key === cacheKey) return cached.value;
        const ref = head.collection('versiones').doc(state.version);
        const input = await tx.get(ref);
        const summary = { cycle, diStamp:state.diStamp??null, revision: state.revision, status: state.status, serial: input.get('serial'), at: state.at, courses: [] };
        if (state.status !== 'complete' || state.version !== state.lastValid) return summary;
        const result = input.get('result');
        if (result?.linkRule !== linkRule || result.revision !== state.revision)
          return { ...summary, status: 'prepared' };
        const rows = await readPages(tx, ref, 'insumo', input.get('pages'));
        const byRow = new Map(rows.map(row => [row.fila, row]));
        const classified = await readPages(tx, ref, 'resultado', result.pages);
        const unresolved = new Map();
        for (const link of classified) {
          if (!link.courseId && !link.discarded) {
            const program = canonical(byRow.get(link.fila).carrera);
            unresolved.set(program,(unresolved.get(program) ?? 0)+1);
          }
        }
        const courses = classified
          .filter(link => link.courseId)
          .map(link => {
            const {numero, materia, grupo, carrera, comparte, docente, modalidad} = byRow.get(link.fila);
            return {id: link.courseId, numero, materia, ...(link.coordination ? {coordination:link.coordination}:{}), program: canonical(carrera), teacher: docente || null,
              teacherId: docente ? createHash('sha256').update(docente).digest('hex') : null, modality: modalidad || null,
              groups: [...new Set([grupo, ...comparte.split(/[,;\n]/)].map(g => g.trim()).filter(Boolean))]};
          });
        const value = {...summary, courses, unresolved: Object.fromEntries(unresolved)};
        courseCatalogs.set(cycle, {key:cacheKey, value});
        return value;
      }, {readOnly:true});
    },
    begin(cycle, version, uploaded, expected, status = 'running') {
      return db.runTransaction(async (tx) => {
        await ensureEnabled(cycle,tx);
        const head = root(cycle),
          ref = head.collection('versiones').doc(version);
        const [state, input] = await tx.getAll(head, ref);
        const current = state.data() ?? {};
        if ((current.revision ?? 0) !== expected) throw stale();
        if (current.linkRule === linkRule && status === 'prepared' && current.version === version && current.status === 'complete') return;
        if (!input.exists && !uploaded)
          throw new BatchError(404, 'La versión no existe en este ciclo.');
        const rows = uploaded ?? (await readPages(tx, ref, 'insumo', input.get('pages')));
        const di=status==='running' ? await selection(cycle,version,rows,tx) : null;
        let serial = current.serial ?? 0;
        if (!input.exists) {
          serial++;
          tx.set(ref, { serial, pages: writePages(tx, ref, 'insumo', rows), ...programSummary(rows) });
        }
        const revision = expected + 1;
        tx.set(
          head,
          { serial, revision, version, status, at: new Date().toISOString() },
          { merge: true },
        );
        return { revision, rows, di };
      });
    },
    finish(cycle, version, revision, result) {
      return db.runTransaction(async (tx) => {
        await ensureEnabled(cycle,tx);
        const head = root(cycle);
        const state = await tx.get(head);
        if (state.get('revision') !== revision || state.get('version') !== version) throw stale();
        const at = new Date().toISOString();
        if (!result) {
          tx.update(head, { status: 'incomplete', at });
          return;
        }
        const ref = head.collection('versiones').doc(version);
        const { counts, controlLinked, links, exceptions, diStamp=null } = result;
        if(!await verifySelection(cycle,version,diStamp,tx)) throw stale();
        // Immutable input fixes the number of rows; store one classification per eligible row.
        const rows = [...links, ...exceptions];
        tx.update(ref, {
          result: { linkRule, revision, diStamp, counts, controlLinked, at, pages: writePages(tx, ref, 'resultado', rows) },
        });
        tx.update(head, { status: 'complete', linkRule, diStamp, at, lastValid: version });
      });
    },
    state(cycle) {
      return db.runTransaction(
        async (tx) => {
          const head = root(cycle);
          const state = (await tx.get(head)).data() ?? {};
          const inputs = await tx.get(head.collection('versiones').orderBy('serial', 'desc'));
          const versions = inputs.docs.map((doc) => ({ id: doc.id, serial: doc.get('serial') }));
          const valid = inputs.docs.find((doc) => doc.id === state.lastValid);
          let result = null;
          if (valid?.get('result')?.linkRule === linkRule) {
            const { pages, counts, controlLinked, at } = valid.get('result');
            const rows = await readPages(tx, valid.ref, 'resultado', pages);
            result = {
              counts, controlLinked, at,
              serial: valid.get('serial'),
              exceptions: rows.filter((r) => r.reason),
            };
          }
          return {
            cycle,
            revision: state.revision ?? 0,
            status: state.status === 'complete' && state.linkRule !== linkRule ? 'prepared' : state.status ?? 'empty',
            at: state.at ?? null,
            version: state.version ?? null,
            versions,
            result,
          };
        },
        { readOnly: true },
      );
    },
  };
}
