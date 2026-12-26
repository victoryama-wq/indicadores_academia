import type { Equivalence } from './eligibility';
import {
  type IdentityDecision,
  type Evidence,
  scopedFamily,
  curricularKey,
  training,
} from './curricular-rules';
import type { CurriculumRow } from '../../../src/app/core/reporting/curriculum';
import { canonical, fold } from '../../../src/app/core/reporting/population';

type Plan = 'anterior' | 'meturs';
export interface Policy {
  version: string;
  cycle: string;
  start: string;
  periods: number;
  durations: Record<string, number>;
}
export interface Placement {
  term: number;
  regular: boolean;
  admission?: string;
  plan?: Plan;
  assignment?: Plan;
  reference?: string;
}
function period(code: string, periods: number) {
  const m = /^(\d{2})-([1-9]\d*)$/.exec(code);
  return m && Number(m[2]) <= periods ? Number(m[1]) * periods + Number(m[2]) : NaN;
}

// La inferencia orienta el muestreo. Una excepción individual necesita evidencia propia.
export function progression(policy: Policy, program: string, x: Placement) {
  const duration = policy.durations[canonical(program)];
  const now = period(policy.cycle, policy.periods);
  const start = period(policy.start, policy.periods);
  const unknown = { plan: 'insuficiente', confirmed: false } as const;
  if (
    !policy.version.trim() ||
    !Number.isSafeInteger(policy.periods) ||
    !Number.isSafeInteger(now) ||
    !Number.isSafeInteger(start) ||
    !Number.isSafeInteger(duration) ||
    duration < 1
  )
    return unknown;
  const limit = Math.min(duration, Math.max(0, now - start + 1));
  const declared = new Set<Plan>();
  if (x.admission !== undefined) {
    const entry = period(x.admission, policy.periods);
    if (!Number.isSafeInteger(entry) || entry > now) return unknown;
    declared.add(entry >= start ? 'meturs' : 'anterior');
  }
  if (x.plan) declared.add(x.plan);
  if (x.assignment) declared.add(x.assignment);
  if (declared.size) {
    if (!x.reference?.trim()) return unknown;
    if (declared.size !== 1) return { plan: 'ambigua', confirmed: false } as const;
    return { plan: [...declared][0], confirmed: true, limit } as const;
  }
  if (!x.regular || !Number.isSafeInteger(x.term) || x.term < 1 || x.term > duration)
    return unknown;
  return { plan: x.term <= limit ? 'meturs' : 'anterior', confirmed: false, limit } as const;
}

export type Coverage =
  | 'acreditada'
  | 'implementación incompleta'
  | 'desarrollo pendiente'
  | 'sin vínculo Moodle'
  | 'plan anterior'
  | 'ambigua'
  | 'insuficiente'
  | 'excepción'
  | 'fuera';
export interface Allocation {
  cohort: string;
  id: number;
  career: string;
  program: string;
  coordination: string;
  mode: string;
  placement: Placement;
}

export interface Qualification {
  policy: Policy;
  placement: Placement;
  allocations: Allocation[];
  // Programas resueltos desde los grupos de la oferta SPAI, no desde la matrícula individual.
  groups: { group: string; program: string; participationOnly?: boolean; origin?: Plan }[];
  equivalences?: readonly Equivalence[];
  inventory: 'completo' | 'parcial' | 'sin vínculo';
  exception?: string;
  exemptions?: { unit: string; type: string; reference: string }[];
}
export interface Binding {
  evidence?: Evidence;
  decision?: IdentityDecision;
  key: string;
  title: string;
  // Solo procedencias vinculadas al catálogo del corte por el servidor.
  programSheet?: { sheet: string; program: string; reference: string };
  variantReference?: string;
  // Conservado para poder leer expedientes históricos.
  axiomaticReference?: string;
  allowedPrograms?: string[];
}

export function areaOf(row: CurriculumRow, link: Binding) {
  const specific = scopedFamily(row, link.evidence);
  if (specific !== undefined) {
    if (!specific) return 'contradictoria';
    const family = specific.shared ? 'GENERICA' : 'PROFESIONALIZANTE';
    return row.AREA === 'OTRA' || row.AREA === family ? family : 'contradictoria';
  }
  const code = row.CLAVE_VIGENTE.toUpperCase();
  const coded = /^GEN[0-9]+$/.test(code)
    ? 'GENERICA'
    : /^AX[0-9]+$/.test(code)
      ? 'AXIOMATICA'
      : null;
  const declared = row.AREA === 'TRANSVERSAL' ? 'AXIOMATICA' : row.AREA;
  if (coded) return declared === 'OTRA' || coded === declared ? coded : 'contradictoria';
  if (row.AREA === 'TRANSVERSAL') return 'AXIOMATICA';
  if (declared === 'GENERICA' || declared === 'AXIOMATICA')
    return link.variantReference?.trim() ? declared : 'pendiente';
  const sheet = link.programSheet;
  if (
    sheet &&
    (!sheet.reference.trim() ||
      sheet.sheet !== row.HOJA_ORIGEN ||
      canonical(sheet.program) !== canonical(row.PROGRAMA))
  )
    return 'contradictoria';
  return declared === 'PROFESIONALIZANTE' || sheet ? 'PROFESIONALIZANTE' : 'pendiente';
}

export function reach(rows: CurriculumRow[], link: Binding) {
  const [first] = rows;
  if (!first || rows.some((r) => training(r, link.evidence))) return null;
  const specific = scopedFamily(first, link.evidence);
  const compatible = (r: CurriculumRow) => {
    const family = scopedFamily(r, link.evidence);
    const keys = [r.CLAVE_VIGENTE, ...(r.CLAVES_ANTERIORES?.split(';') ?? [])];
    if (family === null || Boolean(family) !== Boolean(specific)) return false;
    // Los antecedentes no resuelven un conflicto entre dos materias transversales.
    if (
      /^GEN0[45]$/.test(r.CLAVE_VIGENTE) &&
      /^GEN0[45]$/.test(link.key) &&
      r.CLAVE_VIGENTE !== link.key
    )
      return false;
    if (/^(MAEIT|MEIT)0[456]$/.test(link.key) && !family) return false;
    return family
      ? curricularKey(link.key, family.m) === curricularKey(r.CLAVE_VIGENTE, family.m)
      : keys.includes(link.key);
  };
  const signature = (r: CurriculumRow) =>
    JSON.stringify([
      r.CLAVE_VIGENTE,
      r.CLAVES_ANTERIORES,
      fold(r.ASIGNATURA),
      r.AREA,
      r.ESTADO,
      r.MEDIDA,
      r.TOTAL,
      r.DESARROLLADAS,
    ]);
  if (
    rows.some((r) => signature(r) !== signature(first)) ||
    fold(first.ASIGNATURA) !== fold(link.title) ||
    !rows.every(compatible)
  )
    return null;
  const area = areaOf(first, link);
  if (area === 'contradictoria' || rows.some((r) => areaOf(r, link) !== area)) return null;
  const universal = !specific && (area === 'GENERICA' || area === 'AXIOMATICA');
  const programs = new Set(rows.map((r) => canonical(r.PROGRAMA)));
  if (area === 'PROFESIONALIZANTE' && programs.size !== 1) return null;
  const scope = universal
    ? link.allowedPrograms?.length
      ? 'compartida'
      : 'transversal METURS'
    : area === 'pendiente'
      ? 'pendiente'
      : programs.size > 1
        ? 'compartida'
        : 'específica';
  const permits = (program: string) =>
    scope !== 'pendiente' &&
    (universal || programs.has(canonical(program))) &&
    (!link.allowedPrograms ||
      link.allowedPrograms.some((p) => canonical(p) === canonical(program)));
  return { scope, permits, area };
}
