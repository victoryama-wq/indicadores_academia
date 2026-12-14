import {
  indicators,
  selectTasks,
  type CycleCut,
  type Selection,
  type Task,
} from '../institutional/cycle-cut';
import type { Query } from './report-breakdown';
import {
  available,
  cancunDay,
  measures,
  pendingWithGrade,
  progress,
  unavailable,
  type Breakdown,
  type Coverage,
  type Projection,
  type ReadScope,
  type ReportContext,
} from './report-contract';
import { reportType } from './report-models';

function taskRow(task: Task, scope: ReadScope): Breakdown {
  const counts = indicators([task]);
  const deliveries = new Map(task.evidence?.rows.map((row) => [row.student, row]));
  const coverage: Coverage = counts.partial
    ? { state: 'parcial', reason: task.notice ?? 'Actividad o entregas por verificar' }
    : available;
  const measure = measures(scope, coverage, 'actividad');
  return {
    kind: 'tarea',
    unit: task.unit,
    activity:
      scope.detail && task.id !== null && task.evidence
        ? { course: String(task.course.id), kind: 'tarea', instance: String(task.id) }
        : undefined,
    measures: [
      measure('calificada', counts.graded, 'par', true),
      measure('pendiente', counts.pending, 'par', true),
      pendingWithGrade(scope, coverage, counts.pending, [...deliveries.values()]),
      measure('esperados', counts.expected, 'par'),
      measure(
        'sin-entrega',
        counts.missing,
        'par',
        false,
        counts.expected === null
          ? { state: 'desconocido', reason: 'Destinatarios sin acreditar' }
          : coverage,
      ),
      measure('sin-datos', null, 'persona', false, {
        state: 'fuera-de-cobertura',
        reason: 'Sin criterio aprobado de ausencia de evidencia',
      }),
    ],
  };
}

function teacherSummary(tasks: Task[], measure: ReturnType<typeof measures>) {
  // Misma selección de responsables con pendientes que CycleAcademics.metrics.
  const groups = new Map<string, Task[]>();
  for (const task of tasks) {
    const { teacherId, teacher } = task.course;
    if (!teacherId || !teacher) continue;
    const group = groups.get(teacherId) ?? [];
    group.push(task);
    groups.set(teacherId, group);
  }
  const included = [...groups.values()]
    .map((group) => ({ group, pending: indicators(group).pending }))
    .filter(({ pending }) => pending !== 0);
  const counts = indicators(included.flatMap((item) => item.group));
  const empty =
    !included.length && tasks.every((t) => t.course.teacherId && t.course.teacher && t.evidence);
  const teachers = counts.pending === null ? null : included.filter((item) => item.pending).length;
  return [
    measure('docentes', empty ? 0 : teachers, 'docente'),
    measure('personas', empty ? 0 : counts.students, 'persona'),
    measure('calificada', empty ? 0 : counts.graded, 'par'),
    measure('pendiente', empty ? 0 : counts.pending, 'par', true),
  ];
}

export function operationalReport(
  cut: CycleCut,
  filters: Selection,
  query: Query,
  scope: ReadScope,
): Projection {
  const version = cut.sourceVersion ?? cut.serial;
  const context: ReportContext = {
    source: 'operativa',
    cycle: 'p02',
    filters: { ...filters },
    scope,
    query,
    readAt: cut.readAt,
    cutId: cut.id,
    savedAt: cut.savedAt,
    versions: version === undefined ? {} : { spai: version },
  };
  if (
    cut.status === 'unavailable' ||
    (filters['corteId'] && filters['corteId'] !== cut.id) ||
    (filters['lectura'] && filters['lectura'] !== cut.readAt) ||
    (filters['fechaReal'] &&
      filters['fechaReal'] !== (cut.day ?? (cut.readAt && cancunDay.format(new Date(cut.readAt)))))
  )
    return unavailable(context, 'desconocido', 'Corte solicitado no disponible');
  if (cut.status !== 'complete')
    return unavailable(context, 'insumo-pendiente', 'Cruce SPAI pendiente de confirmar');
  const kind = reportType(filters['tipoReal'] ?? filters['tipo']);
  if (
    (filters['periodo'] && filters['periodo'] !== context.cycle) ||
    (kind && !['todos', 'tarea'].includes(kind))
  )
    return unavailable(
      context,
      'fuera-de-cobertura',
      'El lector operativo solo acredita tareas de este ciclo',
    );
  if (filters['grupo'] && filters['grupo'] !== 'todos')
    return unavailable(context, 'desconocido', 'Destinatarios por grupo sin acreditar');

  const tasks = selectTasks(cut, filters);
  if (tasks.some((task) => !scope.courses.includes(String(task.course.id))))
    return unavailable(context, 'fuera-de-cobertura', 'Selección fuera del ámbito');
  if (!tasks.length) return unavailable(context, 'desconocido', 'Sin actividades comprobadas');
  const counts = indicators(tasks);
  const program = filters['carrera'];
  const unresolved =
    program && program !== 'todas'
      ? cut.unresolved?.[program]
      : Object.values(cut.unresolved ?? {}).some((n) => n > 0);
  const coverage: Coverage =
    counts.partial ||
    unresolved ||
    (query === 'docentes' && tasks.some((t) => !t.course.teacherId || !t.course.teacher))
      ? { state: 'parcial', reason: 'Imparticiones, responsables o entregas por verificar' }
      : available;
  const measure = measures(scope, coverage, 'actividad');
  if (query === 'docentes')
    return { ...context, coverage, summary: teacherSummary(tasks, measure), rows: [] };
  const summary = [
    measure(
      'personas',
      query === 'estudiantes' ? counts.gradedStudents : counts.students,
      'persona',
    ),
    measure('calificada', counts.graded, 'par'),
  ];
  if (query === 'estudiantes') return { ...context, coverage, summary, rows: [] };
  summary.push(
    measure('pendiente', counts.pending, 'par', true),
    progress(measure, counts.graded, counts.received, false),
  );
  return { ...context, coverage, summary, rows: tasks.map((task) => taskRow(task, scope)) };
}
