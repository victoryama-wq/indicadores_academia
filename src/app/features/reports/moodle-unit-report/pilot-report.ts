import { convertToParamMap } from '@angular/router';
import type { Selection } from '../../../core/institutional/cycle-cut';
import type { Query } from '../../../core/reporting/report-breakdown';
import {
  available,
  cancunDay,
  measures,
  pendingWithGrade,
  progress,
  unavailable,
  type Breakdown,
  type Coverage,
  type Kind,
  type Projection,
  type ReadScope,
  type ReportContext,
} from '../../../core/reporting/report-contract';
import type { Reading } from './moodle-unit-report';
import { unitScope } from './unit-scope';

function activityMeasures(
  summary: Reading['summary'],
  kind: Kind | undefined,
  coverage: Coverage,
  scope: ReadScope,
  hasDeliveries: boolean,
) {
  const unit =
    kind === 'foro'
      ? 'nota-global'
      : kind === 'examen'
        ? 'nota-final'
        : kind === 'tarea'
          ? 'par'
          : 'resultado-piloto';
  const measure = measures(
    scope,
    coverage,
    kind === 'tarea' ? 'actividad' : (kind ?? 'resumen-piloto'),
  );
  return [
    measure('personas', summary.students, 'persona'),
    measure('calificada', summary.graded, unit, hasDeliveries),
    measure(
      'pendiente',
      summary.pending,
      'par',
      hasDeliveries,
      kind && kind !== 'tarea'
        ? { state: 'fuera-de-cobertura', reason: 'Solo la tarea acredita pendientes' }
        : coverage,
    ),
    progress(measure, summary.graded, summary.determined, hasDeliveries),
  ];
}

export function pilotReport(
  reading: Reading,
  filters: Selection,
  query: Query,
  scope: ReadScope,
): Projection {
  const context: ReportContext = {
    source: 'piloto',
    cycle: 'p01',
    readAt: reading.readAt,
    query,
    scope,
    filters: { ...filters },
    versions: reading.offering ? { spai: reading.offering.version } : {},
  };
  const course = String(reading.courseId);
  const selection = unitScope(
    convertToParamMap(filters),
    reading.courseId,
    reading.activities.map((activity) => activity.kind),
    reading.readAt,
    reading.offering,
  );
  if (query !== 'entregas' || !scope.courses.includes(course) || !selection.covered)
    return unavailable(context, 'fuera-de-cobertura', 'Consulta o selección fuera del piloto');
  const date = filters['fechaReal'] ?? filters['corte'];
  if (
    filters['corteId'] ||
    (filters['lectura'] && filters['lectura'] !== reading.readAt) ||
    (date && date !== cancunDay.format(new Date(reading.readAt)))
  )
    return unavailable(context, 'desconocido', 'Lectura solicitada no disponible');

  const activities = reading.activities.filter(
    (a) => selection.type === 'todos' || selection.type === a.kind,
  );
  if (!activities.length)
    return unavailable(context, 'desconocido', 'Sin lectura para esta selección');
  const rows = activities.map((a): Breakdown => {
    const status: Coverage =
      a.issues.length || !a.readAt || a.summary.students === null
        ? { state: 'parcial', reason: a.issues.join(' · ') || 'Lectura incompleta' }
        : available;
    const values = activityMeasures(a.summary, a.kind, status, scope, !!a.deliveries?.length);
    if (a.kind === 'tarea')
      values.push(pendingWithGrade(scope, status, a.summary.pending, a.deliveries ?? []));
    return {
      kind: a.kind,
      unit: 'u01',
      activity:
        scope.detail && a.instance !== null && a.readAt
          ? { course, kind: a.kind, instance: String(a.instance) }
          : undefined,
      measures: values,
    };
  });
  // Preservar el agregado original sin sumar notas de módulos distintos ni reconstruir personas.
  const single = selection.type !== 'todos' ? activities[0] : undefined;
  const summary = single?.summary ?? reading.summary;
  const coverage: Coverage = rows.some((row) =>
    row.measures.some((m) => m.coverage.state === 'parcial'),
  )
    ? { state: 'parcial', reason: 'Actividad con evidencia incompleta' }
    : available;
  return {
    ...context,
    coverage,
    rows,
    summary: activityMeasures(summary, single?.kind, coverage, scope, !!single?.deliveries?.length),
  };
}
