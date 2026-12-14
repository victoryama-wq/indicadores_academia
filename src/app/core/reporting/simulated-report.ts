import type { QueryContext } from '../models';
import { columns, indicatorCount, resultRows, type Query } from './report-breakdown';
import { reportType, REPORT_TYPES, type InputVersion } from './report-models';
import { reportCut, selectReport } from './report-selectors';
import {
  available,
  measures,
  progress,
  unavailable,
  type Coverage,
  type Projection,
  type ReadScope,
  type ReportContext,
} from './report-contract';

export function simulatedReport(
  inputs: readonly Pick<InputVersion, 'batch' | 'version'>[],
  filters: QueryContext,
  query: Query,
  scope: ReadScope,
  late = 'todas',
  selection?: { report: ReturnType<typeof selectReport>; rows: ReturnType<typeof resultRows> },
): Projection {
  const sources = inputs.filter((input) => input.batch.ciclo === filters.periodo);
  const context: ReportContext = {
    source: 'simulada',
    query,
    cycle: filters.periodo,
    filters: { ...filters, extemporaneas: late },
    scope,
    readAt: filters.corte === 'c01' ? reportCut(filters.periodo) : null,
    versions: Object.fromEntries(sources.map(({ batch, version }) => [batch.tipo, version])),
  };
  if (!context.readAt)
    return unavailable(context, 'desconocido', 'Corte de demostración sin datos');
  // En la simulación el libro solo aporta curso e ID. Una colisión entre tipos es ambigua.
  const calendar = sources.map((input) => input.batch).find((batch) => batch.tipo === 'calendario');
  const kinds = new Map<string, string>();
  for (const row of calendar?.filas ?? []) {
    const key = JSON.stringify([row.cursoId, row.actividadId]);
    const kind = reportType(row.tipo);
    if (kinds.has(key) && kinds.get(key) !== kind)
      return unavailable(context, 'desconocido', 'Actividad sin tipo inequívoco en el libro');
    kinds.set(key, kind);
  }
  const report =
    selection?.report ??
    selectReport(
      sources.map((input) => input.batch),
      filters,
      late,
    );
  if (report.missingSources.length || report.needsLinking)
    return unavailable(context, 'insumo-pendiente', 'Faltan insumos o vínculos del calendario');
  if (report.calendar.some((row) => !scope.courses.includes(row.cursoId)))
    return unavailable(context, 'fuera-de-cobertura', 'Selección fuera del ámbito');
  if (!report.calendar.length)
    return unavailable(context, 'desconocido', 'Sin actividades para esta selección');
  const coverage: Coverage =
    report.complete && report.activities.every((a) => a.confirmed)
      ? available
      : { state: 'parcial', reason: 'Población o registros de actividad sin confirmar' };
  const measure = measures(scope, coverage, 'simulación');
  const rows = selection?.rows ?? resultRows(report, query);
  const records = query === 'entregas' ? report.records : rows.flatMap((row) => row.records);
  const graded = indicatorCount(records, 'calificada');
  const pending = indicatorCount(records, 'pendiente');
  const summary = [];
  if (query === 'docentes') summary.push(measure('docentes', rows.length, 'docente', true));
  else summary.push(measure('personas', indicatorCount(records, 'personas'), 'persona', true));
  summary.push(measure('calificada', graded, 'par', true));
  if (query !== 'estudiantes') summary.push(measure('pendiente', pending, 'par', true));
  if (query === 'entregas') summary.push(progress(measure, graded, graded + pending, true));

  return {
    ...context,
    coverage,
    summary,
    rows:
      query !== 'entregas'
        ? []
        : REPORT_TYPES.map((kind) => {
            const records = rows.find((row) => row.id === 'tipo-' + kind)!.records;
            const uncertain = report.activities.some(
              (a) => reportType(a.tipo) === kind && a.rows.length && !a.confirmed,
            );
            return {
              kind,
              unit: filters.unidad === 'todas' ? null : filters.unidad,
              measures: columns.entregas.map((key) =>
                key === 'sin-entrega' && uncertain
                  ? measure(key, null, 'par', false, {
                      state: 'desconocido',
                      reason: 'Población de la actividad por confirmar',
                    })
                  : measure(key, indicatorCount(records, key), 'par', true),
              ),
            };
          }),
  };
}
