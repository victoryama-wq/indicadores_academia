import type { Profile } from '../models';
import type { DeliveryGrade } from '../institutional/assignment-book';
import type { Selection } from '../institutional/cycle-cut';
import type { Indicator, Query } from './report-breakdown';
import type { InputType, REPORT_TYPES } from './report-models';

export type Kind = (typeof REPORT_TYPES)[number];
export type Source = 'simulada' | 'piloto' | 'operativa';

// Metadatos de una lectura ya autorizada. Nunca se obtienen de los filtros ni conceden acceso.
export interface ReadScope {
  readonly profile: Profile;
  readonly courses: readonly string[];
  readonly detail: boolean;
}

export interface ReportContext {
  readonly source: Source;
  readonly query: Query;
  readonly cycle: string;
  readonly scope: ReadScope;
  readonly filters: Selection;
  readonly readAt: string | null;
  readonly cutId?: string;
  readonly savedAt?: string;
  readonly versions: Readonly<Partial<Record<InputType, number | string>>>;
}

export type Coverage =
  | { state: 'disponible' }
  | {
      state: 'parcial' | 'desconocido' | 'insumo-pendiente' | 'fuera-de-cobertura' | 'no-aplica';
      reason: string;
    };

type Evidence = 'simulación' | 'actividad' | 'libro' | 'foro' | 'examen' | 'resumen-piloto';
type Unit =
  'persona' | 'docente' | 'par' | 'nota-global' | 'nota-final' | 'resultado-piloto' | 'porcentaje';
type Key = Indicator | 'docentes' | 'avance' | 'esperados' | 'pendiente-con-nota';

export interface Measure {
  readonly key: Key;
  readonly value: number | null;
  readonly meaning: 'cero-acreditado' | 'ausencia-acreditada' | 'observado' | 'desconocido';
  readonly unit: Unit;
  readonly evidence: Evidence;
  readonly coverage: Coverage;
  readonly detail: boolean;
  readonly ratio?: { numerator: number; denominator: number };
}

export interface Breakdown {
  readonly kind: Kind;
  readonly unit: string | null;
  // La instancia por sí sola no identifica una actividad entre módulos Moodle.
  readonly canOpen?: boolean;
  readonly activity?: { course: string; kind: Kind; instance: string };
  readonly measures: readonly Measure[];
}

export interface Projection extends ReportContext {
  readonly coverage: Coverage;
  readonly summary: readonly Measure[];
  readonly rows: readonly Breakdown[];
  readonly categories?: readonly Breakdown[];
}

export const available: Coverage = { state: 'disponible' };

export function unavailable(
  context: ReportContext,
  state: 'insumo-pendiente' | 'fuera-de-cobertura' | 'desconocido',
  reason: string,
): Projection {
  return { ...context, coverage: { state, reason }, summary: [], rows: [] };
}

function meaning(key: Key, value: number | null, status: Coverage): Measure['meaning'] {
  if (value === null) return 'desconocido';
  if (status.state !== 'disponible') return 'observado';
  if (value === 0) return 'cero-acreditado';
  return key === 'sin-entrega' ? 'ausencia-acreditada' : 'observado';
}

export const cancunDay = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Cancun',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

// No se incluyen identificadores de personas, registros de detalle ni URLs de autorización.
export function measures(scope: ReadScope, coverage: Coverage, evidence: Evidence) {
  return (
    key: Key,
    value: number | null,
    unit: Unit,
    detail = false,
    status = coverage,
  ): Measure => ({
    key,
    value,
    meaning: meaning(key, value, status),
    unit,
    evidence,
    coverage:
      value === null && status.state === 'disponible'
        ? { state: 'desconocido', reason: 'Sin evidencia suficiente para esta cifra' }
        : status,
    detail: scope.detail && detail && value !== null && (key === 'avance' || value > 0),
  });
}

export function progress(
  measure: ReturnType<typeof measures>,
  numerator: number | null,
  denominator: number | null,
  detail: boolean,
): Measure {
  if (numerator === null || denominator === null) return measure('avance', null, 'porcentaje');
  const metric =
    denominator === 0
      ? measure('avance', null, 'porcentaje', false, {
          state: 'no-aplica',
          reason: 'Denominador cero',
        })
      : measure('avance', Math.round((100 * numerator) / denominator), 'porcentaje', detail);
  return { ...metric, ratio: { numerator, denominator } };
}

// Subconjunto de pendientes, nunca otra entrega. null = sin nota, undefined = no verificada.
export function pendingWithGrade(
  scope: ReadScope,
  coverage: Coverage,
  count: number | null,
  rows: readonly DeliveryGrade[],
): Measure {
  const pending = rows.filter((row) => row.state === 'pendientes');
  const known = pending.filter((row) => row.bookGrade !== undefined);
  const verified = count !== null && known.length === count;
  const value =
    count === null || (!verified && !known.length)
      ? null
      : known.filter((row) => typeof row.bookGrade === 'number').length;
  return measures(scope, coverage, 'libro')(
    'pendiente-con-nota',
    value,
    'par',
    false,
    verified
      ? coverage
      : {
          state: value === null ? 'desconocido' : 'parcial',
          reason: 'Falta comprobar la nota del libro para una o más entregas',
        },
  );
}
