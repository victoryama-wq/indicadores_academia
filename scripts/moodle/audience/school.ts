import { validateInput, validDate } from '../../../src/app/core/reporting/input-validation';
import {
  canonical,
  crossPopulation,
  excludedCourse,
  excludedStudent,
  registration,
} from '../../../src/app/core/reporting/population';
import type { RosterRow } from '../../../src/app/core/reporting/population';
import { duplicates } from './uniqueness';
import type { Sample } from './contract';
import { matchCourses } from './moodle.mjs';

const byRow = (a: RosterRow, b: RosterRow) =>
  a.fila - b.fila || a.hoja.localeCompare(b.hoja) || a.matricula.localeCompare(b.matricula);

// Padrón inicial más movimientos efectivos. No se intenta reconstruir una baja
// a partir de la ausencia de una cuenta ni se decide entre cambios simultáneos.
function applyMovements(
  sample: Pick<Sample, 'context' | 'movements'>,
  rows: RosterRow[],
  issues: Set<string>,
) {
  const { cycle, at, sources } = sample.context;
  const active = new Map(rows.map((row) => [registration(row.matricula), row]));
  const ordered = sample.movements
    .map((event) => {
      const key = registration(
        event.kind === 'alta' ? event.student.matricula : event.registration,
      );
      const time = Date.parse(event.at);
      return { event, key, time, slot: JSON.stringify([key, time]) };
    })
    .sort(
      (a, b) =>
        (a.time || 0) - (b.time || 0) ||
        a.event.id.localeCompare(b.event.id) ||
        a.key.localeCompare(b.key) ||
        a.event.kind.localeCompare(b.event.kind) ||
        a.event.at.localeCompare(b.event.at),
    );
  const repeatedIds = duplicates(ordered.map((m) => m.event.id));
  const simultaneous = duplicates(ordered.map((m) => m.slot));
  const history = ordered.map(({ event, key, time, slot }) => {
    const trace = {
      id: event.id,
      at: event.at,
      kind: event.kind,
      registration: key,
      applied: false,
    };
    if (
      !validDate(event.at) ||
      event.cycle !== cycle ||
      !event.id.trim() ||
      repeatedIds.has(event.id) ||
      time < Date.parse(sources.saeko.from) ||
      time < Date.parse(sources.movements.from)
    ) {
      issues.add('Movimiento sin referencia, ciclo o instante inequívoco: ' + event.id);
      return trace;
    }
    if (time > Date.parse(at)) return trace;
    const student = active.get(key);
    if (simultaneous.has(slot) || (event.kind === 'alta' ? !!student : !student)) {
      issues.add('Movimiento contradictorio: ' + event.id);
      return trace;
    }
    if (event.kind === 'alta') active.set(key, event.student);
    else if (event.kind === 'grupo' && student) active.set(key, { ...student, grupo: event.group });
    else active.delete(key);
    return { ...trace, applied: true };
  });
  return { rows: [...active.values()].sort(byRow), history };
}

export function school(
  sample: Pick<Sample, 'context' | 'movements' | 'spai' | 'saeko' | 'courses'>,
  issues: Set<string>,
  byEnrollment = false,
) {
  const {
    context: { cycle, activity },
    saeko,
    spai,
  } = sample;
  if (!saeko || !spai?.imparticiones) return null;
  const validate = (data: typeof saeko | typeof spai, type: 'saeko' | 'spai') => {
    const result = validateInput(JSON.stringify(data), type, cycle);
    for (const e of result.errors) issues.add([type, e.hoja, e.fila, e.motivo].join(' · '));
    return result.batch;
  };
  const initial = validate({ ...saeko, filas: [...saeko.filas].sort(byRow) }, 'saeko');
  const catalog = validate(
    {
      ...spai,
      imparticiones: [...spai.imparticiones].sort(
        (a, b) => a.fila - b.fila || a.hoja.localeCompare(b.hoja),
      ),
    },
    'spai',
  );
  if (initial?.tipo !== 'saeko' || catalog?.tipo !== 'spai' || !catalog.imparticiones) return null;
  const start = sample.context.sources.saeko.from;
  if (Date.parse(sample.context.sources.movements.from) > Date.parse(start))
    issues.add('Intervalo sin acreditar entre padrón y movimientos');
  if (
    initial.fechaCorte &&
    validDate(start) &&
    new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Cancun' }).format(Date.parse(start)) !==
      initial.fechaCorte
  )
    issues.add('Fecha del padrón incompatible con su referencia');
  const { rows, history } = applyMovements(sample, initial.filas, issues);
  const updated = { ...initial, filas: rows };
  // El importador no admite un archivo vacío. Aquí puede quedar vacío tras bajas explícitas.
  if (rows.length && !validate(updated, 'saeko')) return null;
  const population = crossPopulation(cycle, [updated, catalog])!;
  const offerings = catalog.imparticiones;
  if (duplicates(offerings.map((row) => row.fila)).size) issues.add('Fila de impartición ambigua');
  const matches = matchCourses(
    cycle,
    offerings.map((row, index) => ({ ...row, row: index })),
    sample.courses,
  ).filter((m) => m.status === 'linked' && m.courseId === activity.courseId);
  const course = matches.length === 1 ? offerings[matches[0].row] : undefined;
  if (!course || sample.courses.filter((c) => c.id === activity.courseId).length !== 1)
    issues.add('Vínculo SPAI–Moodle ausente o ambiguo');
  const scope = sample.context.offering;
  if (
    course &&
    (scope.sheet !== course.hoja ||
      scope.row !== course.fila ||
      canonical(scope.program) !== canonical(course.carrera) ||
      canonical(scope.group) !== canonical(course.grupo) ||
      !scope.mode.trim() ||
      canonical(scope.mode) !== canonical(course.modalidad ?? ''))
  )
    issues.add('Ámbito de impartición incompatible');
  if (course && excludedCourse(course)) issues.add('Impartición excluida');
  const warnings = population.issues.map((e) => [e.hoja, e.fila, e.motivo].join(' · ')).sort();
  for (const e of population.issues) {
    if (!byEnrollment && course && e.hoja === course.hoja && e.fila === course.fila)
      issues.add(e.motivo);
  }
  return {
    course: course && {
      sheet: course.hoja,
      row: course.fila,
      number: course.numero,
      program: course.carrera,
      subject: course.materia,
      group: course.grupo,
      shared: course.comparte,
      mode: course.modalidad,
      excluded: excludedCourse(course),
    },
    saeko: population.people
      .map((p) => ({
        registration: p.id,
        group: p.group,
        plan: p.plan,
        excluded: excludedStudent(p),
        sheet: p.source.hoja,
        row: p.source.fila,
      }))
      .sort((a, b) => a.registration.localeCompare(b.registration)),
    spai: population.links
      .filter((link) => link.course === course)
      .map((link) => ({ registration: link.person.id, via: [...link.evidence].sort() }))
      .sort((a, b) => a.registration.localeCompare(b.registration)),
    history,
    warnings,
  };
}
