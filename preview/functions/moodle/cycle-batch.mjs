import {selectInventory} from './di-selection.mjs';
import { excludedCourse, declaredCycles, canonical } from './offering-rules.mjs';
import { createHash } from 'node:crypto';
import { cycleName, courseReference, matchCourses } from './course-match.mjs';

export class BatchError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function validateRows(cycle, input) {
  const invalid = () => {
    throw new BatchError(400, 'El insumo SPAI contiene filas inválidas para este ciclo.');
  };
  if (!Array.isArray(input) || !input.length || input.length > 5000) invalid();
  const seen = new Set();
  return input.map((value) => {
    if (!value || typeof value !== 'object') invalid();
    const { fila, numero, materia, grupo, carrera, comparte, cicloOrigen } = value;
    if (
      Object.keys(value).some(k => !['fila', 'numero', 'materia', 'grupo', 'carrera', 'comparte', 'cicloOrigen', 'docente', 'modalidad'].includes(k)) ||
      !Number.isSafeInteger(fila) ||
      fila < 1 ||
      seen.has(fila)
    )
      invalid();
    seen.add(fila);
    if (
      ![numero, materia, grupo, carrera].every(
        (s) => typeof s === 'string' && s.trim() && s.length <= 512,
      ) ||
      typeof comparte !== 'string' ||
      comparte.length > 4000
    )
      invalid();
    if (
      typeof cicloOrigen !== 'string' ||
      cicloOrigen.length > 128 ||
      !declaredCycles(cicloOrigen).length
    )
      invalid();
    if (
      [cicloOrigen, grupo, ...comparte.split(/[,;\n]/)].some((label) =>
        declaredCycles(label).some((declared) => declared !== cycle),
      )
    )
      invalid();
    const metadata = {};
    for (const key of ['docente', 'modalidad']) {
      if (value[key] === undefined) continue;
      if (typeof value[key] !== 'string' || value[key].length > 512) invalid();
      metadata[key] = value[key].trim();
    }
    return { fila, numero, materia, grupo, carrera, comparte, cicloOrigen, ...metadata };
  });
}

function versionId(rows, sourceHash) {
  if (typeof sourceHash !== 'string' || !/^[a-f0-9]{64}$/.test(sourceHash))
    throw new BatchError(400, 'Falta la huella del insumo SPAI.');
  return createHash('sha256').update(sourceHash).update(JSON.stringify(rows)).digest('hex');
}

export function resolveBatch(cycle, rows, catalog) {
  const eligible = rows.filter((row) => !excludedCourse(row));
  const matches = matchCourses(
    cycle,
    eligible.map((r) => ({ row: r.fila, numero: r.numero, materia: r.materia })),
    catalog,
  );
  const counts = {
    received: rows.length,
    excluded: rows.length - eligible.length,
    eligible: eligible.length,
    linked: 0,
    missing: 0,
    review: 0,
  };
  const links = [],
    exceptions = [];
  let controlLinked = false;
  for (const [i, match] of matches.entries()) {
    counts[match.status]++;
    if (match.status === 'linked') {
      links.push({ fila: match.row, courseId: match.courseId });
      if (
        cycle === 'p01' &&
        match.courseId === 4377 &&
        canonical(eligible[i].grupo) === '27-1 LAF 11 01A'
      )
        controlLinked = true;
    } else {
      exceptions.push({
        fila: match.row,
        materia: eligible[i].materia,
        grupo: eligible[i].grupo,
        reason: match.reason,
      });
    }
  }
  return { counts, links, exceptions, controlLinked };
}

export async function saveBatchInput(store, cycle, body) {
  if (!Number.isSafeInteger(body.revision) || body.revision < 0)
    throw new BatchError(400, 'Revisa la versión vigente.');
  const rows = validateRows(cycle, body.rows);
  return store.begin(cycle, versionId(rows, body.sourceHash), rows, body.revision, 'prepared');
}

export async function runBatch(store, reader, cycle, body) {
  if (
    !body ||
    !Number.isSafeInteger(body.revision) ||
    body.revision < 0 ||
    Object.hasOwn(body, 'rows') === Object.hasOwn(body, 'version')
  ) {
    throw new BatchError(400, 'Selecciona una versión o carga un insumo.');
  }
  const rows = Object.hasOwn(body, 'rows') ? validateRows(cycle, body.rows) : null;
  const version = rows ? versionId(rows, body.sourceHash) : body.version;
  if (typeof version !== 'string' || !/^[a-f0-9]{64}$/.test(version))
    throw new BatchError(400, 'Versión inválida.');
  const attempt = await store.begin(cycle, version, rows, body.revision);
  let result;
  try {
    if (cycle === 'p01') {
      result = resolveBatch(cycle, attempt.rows, await reader.searchCourses(cycleName(cycle)));
    } else {
      const { selected, discarded } = selectInventory(
        attempt.rows,
        cycle,
        version,
        attempt.di?.edition,
      );
      const courses = new Map();
      for (const reference of new Set(selected.map((row) => courseReference(cycle, row)))) {
        for (const course of await reader.searchCourses(reference)) {
          if (courses.has(course.id) && courses.get(course.id).fullname !== course.fullname)
            throw Error('Curso inestable');
          courses.set(course.id, course);
        }
      }
      result = resolveBatch(cycle, selected, [...courses.values()]);
      result.counts.received += discarded.length;
      result.counts.excluded += discarded.length;
      result.exceptions.push(...discarded);
      const decisions = new Map(attempt.di.edition.proofs.map((p) => [p.row, p]));
      for (const link of result.links) {
        const coordination = decisions.get(link.fila)?.coordination;
        if (typeof coordination === 'string' && coordination.trim())
          link.coordination = coordination;
      }
      result.diStamp = attempt.di.stamp;
    }
  } catch {
    await store.finish(cycle, version, attempt.revision, null);
    throw new BatchError(
      503,
      'Ejecución incompleta. Revisa el acceso al catálogo de Moodle y reintenta.',
    );
  }
  await store.finish(cycle, version, attempt.revision, result);
}
