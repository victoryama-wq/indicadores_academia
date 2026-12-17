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
  groups: { group: string; program: string }[];
  inventory: 'completo' | 'parcial' | 'sin vínculo';
  exception?: string;
  exemptions?: { unit: string; type: string; reference: string }[];
}
export interface Binding {
  key: string;
  title: string;
  // Acta versionada junto con el vínculo DI. TRANSVERSAL por sí sola no acredita Axiomática.
  axiomaticReference?: string;
  allowedPrograms?: string[];
}

export function reach(rows: CurriculumRow[], link: Binding) {
  const [first] = rows;
  if (!first) return null;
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
    ![first.CLAVE_VIGENTE, ...(first.CLAVES_ANTERIORES?.split(';') ?? [])].includes(link.key)
  )
    return null;
  const universal =
    first.AREA === 'GENERICA' ||
    first.AREA === 'AXIOMATICA' ||
    (first.AREA === 'TRANSVERSAL' && !!link.axiomaticReference?.trim());
  const programs = new Set(rows.map((r) => canonical(r.PROGRAMA)));
  if (first.AREA === 'PROFESIONALIZANTE' && programs.size !== 1) return null;
  const scope = universal
    ? link.allowedPrograms?.length
      ? 'compartida'
      : 'transversal METURS'
    : first.AREA === 'OTRA' || first.AREA === 'TRANSVERSAL'
      ? 'pendiente'
      : programs.size > 1
        ? 'compartida'
        : 'específica';
  const permits = (program: string) =>
    scope !== 'pendiente' &&
    (universal || programs.has(canonical(program))) &&
    (!link.allowedPrograms ||
      link.allowedPrograms.some((p) => canonical(p) === canonical(program)));
  return { scope, permits };
}
