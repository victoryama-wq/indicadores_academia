import { columns, indicators, type Query } from '../../../core/reporting/report-breakdown';
import type { Breakdown, Measure, Projection } from '../../../core/reporting/report-contract';
import { deliveryLabels, type ReportMetric } from './report-results';

export const deliveryColumns = [
  'Tipo de actividad',
  ...columns.entregas.map((key) => indicators[key]),
];

export function deliveryCells(row: Breakdown) {
  const unsupported = row.measures.every((item) => item.coverage.state === 'fuera-de-cobertura');
  return columns.entregas.map((key) => {
    const metric = row.measures.find((item) => item.key === key);
    const status = metric?.coverage;
    const unavailable = unsupported ? 'Sin cobertura' : 'Por confirmar';
    return {
      key,
      label: indicators[key],
      value: metric?.value ?? unavailable,
      detail: metric?.detail === true,
      reason: status && status.state !== 'disponible' ? status.reason : null,
    };
  });
}

type Card = keyof typeof deliveryLabels | 'docentes';
const labels = { ...deliveryLabels, docentes: 'Docentes con pendientes' };

function cardKeys(query: Query, demo: boolean): Card[] {
  if (query === 'estudiantes') return ['personas', 'calificada'];
  if (query === 'docentes')
    return demo
      ? ['docentes', 'calificada', 'pendiente']
      : ['docentes', 'personas', 'calificada', 'pendiente'];
  return ['personas', 'calificada', 'pendiente', 'recibida'];
}

function progressLabel(metric: Measure | undefined, demo: boolean, emptyTask: boolean) {
  if (metric && metric.value !== null) return metric.value + (demo ? '%' : ' %');
  if (metric?.coverage.state !== 'no-aplica') return 'Por confirmar';
  if (demo) return 'No aplica';
  return emptyTask ? 'Sin entregas' : 'Por confirmar';
}

// "recibida" es la clave de navegación de la tarjeta de avance en los enlaces de la demo.
export function reportCards(
  report: Projection,
  options: { bookHint?: string; emptyTask?: boolean } = {},
): ReportMetric[] {
  const { source, summary, query } = report;
  const demo = source === 'simulada';
  const operational = source === 'operativa';
  // El resumen mixto del piloto permite navegar al desglose, sin abrir personas inferidas.
  const overview =
    source === 'piloto' && report.rows.length > 1 && report.rows.some((row) => row.canOpen);
  const attributed = operational && query === 'docentes';
  return cardKeys(query, demo).map((key) => {
    const item = summary.find((m) => m.key === (key === 'recibida' ? 'avance' : key));
    const ratio = item?.ratio;
    const hint = {
      docentes: demo ? 'Docentes distintos en la selección' : 'Responsable confirmado en SPAI',
      personas: attributed ? 'En imparticiones con responsable' : 'Personas distintas',
      calificada: source === 'piloto' ? 'Según el tipo de actividad' : 'Pares estudiante–actividad',
      pendiente: attributed ? 'En imparticiones con responsable' : '',
      recibida: operational
        ? 'Sobre las entregas con estado determinado'
        : ratio
          ? ratio.numerator +
            ' de ' +
            ratio.denominator +
            (demo ? ' recibidas' : ' pares acreditados')
          : 'Estado de calificación por confirmar',
    }[key];
    return {
      key,
      label:
        operational && key === 'personas' && query === 'estudiantes'
          ? 'Estudiantes con tarea calificada'
          : labels[key],
      value:
        key === 'recibida'
          ? progressLabel(item, demo, operational || !!options.emptyTask)
          : (item?.value ?? 'Por confirmar'),
      hint,
      enabled:
        item?.detail === true ||
        (overview && (key === 'recibida' ? !!ratio?.denominator : !!item?.value)),
      bookHint: key === 'pendiente' ? options.bookHint : undefined,
    };
  });
}
