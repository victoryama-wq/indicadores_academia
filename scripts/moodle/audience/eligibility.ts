import { validDate } from '../../../src/app/core/reporting/input-validation';
import { canonical } from '../../../src/app/core/reporting/population';
import type { CourseInput } from './discovery';
import { progression, type Allocation } from './meturs';

// Constancia de servidor por oferta y cohorte. Una intención de equivalencia no es una constancia.
export interface Equivalence {
  reference: string;
  cycle: string;
  courseId: number;
  sheet: string;
  row: number;
  origin: 'anterior';
  // Una constancia individual no habilita a sus compañeros ni amplía los grupos SPAI.
  studentId?: number;
  cohort: string;
  program: string;
  targetProgram: string;
  targetPlan: string;
  subjectId: string;
  catalogVersion: string;
  policyVersion: string;
  from: string;
  until: string;
  revoked: boolean;
}

function belongs(p: Allocation, group: string, program: string) {
  return canonical(p.cohort) === canonical(group) && canonical(p.program) === canonical(program);
}

// Solo plan-v1. No se extiende el alcance de DI a la carrera de procedencia.
export function equivalentGroups(input: Omit<CourseInput, 'population'>, developed: boolean) {
  const { qualification: q, link, offering, at } = input;
  const groups = new Map<string, Equivalence>();
  if (link.state !== 'confirmada') return null;
  const individual = new Set<number>();
  for (const e of q.equivalences ?? []) {
    const key = canonical(e.cohort);
    if (
      !developed ||
      !e.reference?.trim() ||
      e.revoked !== false ||
      e.origin !== 'anterior' ||
      e.cycle !== q.policy.cycle ||
      e.courseId !== input.courseId ||
      e.sheet !== offering.sheet ||
      e.row !== offering.row ||
      e.targetProgram !== offering.program ||
      e.targetPlan !== link.plan ||
      e.subjectId !== link.subjectId ||
      e.catalogVersion !== link.version ||
      e.policyVersion !== q.policy.version ||
      !validDate(e.from) ||
      !validDate(e.until) ||
      Date.parse(e.from) > Date.parse(at) ||
      Date.parse(at) >= Date.parse(e.until) ||
      !key ||
      !e.program.trim() ||
      (e.studentId === undefined &&
        (groups.has(key) ||
          !q.groups.some(
            (g) =>
              g.origin === 'anterior' &&
              canonical(g.group) === key &&
              canonical(g.program) === canonical(e.program),
          )))
    )
      return null;
    if (e.studentId !== undefined) {
      if (!Number.isSafeInteger(e.studentId) || e.studentId <= 0 || individual.has(e.studentId))
        return null;
      individual.add(e.studentId);
    }
    const people = q.allocations.filter((p) =>
      e.studentId !== undefined ? p.id === e.studentId : canonical(p.cohort) === key,
    );
    if (
      !people.length ||
      !people.every((p) => {
        const plan = progression(q.policy, p.program, p.placement);
        return belongs(p, e.cohort, e.program) && plan.confirmed && plan.plan === e.origin;
      })
    )
      return null;
    if (e.studentId === undefined) groups.set(key, e);
  }
  if (
    q.groups.some((g) => g.origin === 'anterior' && !groups.has(canonical(g.group))) ||
    (offering.mixed && !groups.size && !individual.size) ||
    q.allocations.some((p) => individual.has(p.id) && groups.has(canonical(p.cohort)))
  )
    return null;
  return groups;
}

// Usar tras locate. El permiso del operador se aplica por separado.
export function eligibility(input: CourseInput, p: Allocation) {
  if (input.population?.rule === 'matricula-di-v1') return null;
  const q = input.qualification;
  const plan = progression(q.policy, p.program, p.placement);
  if (!plan.confirmed || !p.cohort?.trim()) return null;
  const proof = q.equivalences?.find(
    (e) => (e.studentId === undefined || e.studentId === p.id) && belongs(p, e.cohort, e.program),
  );
  if (plan.plan === 'anterior' && !proof && (input.offering.mixed || q.equivalences?.length))
    return null;
  return {
    origin: plan.plan,
    included: plan.plan === 'meturs' || !!proof,
    reference: proof?.reference ?? null,
  };
}

// La constancia de un corte nuevo describe una trayectoria. Nunca abre acceso ni
// decide el denominador. Una constancia ajena no se atribuye a la persona.
export function trace(input: CourseInput, p: Allocation) {
  const q = input.qualification,
    link = input.link;
  if (link.state !== 'confirmada') return null;
  const matches = q.equivalences?.filter(
    (e) =>
      e.origin === 'anterior' &&
      e.cycle === q.policy.cycle &&
      e.courseId === input.courseId &&
      e.sheet === input.offering.sheet &&
      e.row === input.offering.row &&
      e.targetProgram === input.offering.program &&
      e.targetPlan === link.plan &&
      e.subjectId === link.subjectId &&
      (e.studentId === undefined || e.studentId === p.id) &&
      belongs(p, e.cohort, e.program),
  );
  if (!matches?.length) return null;
  if (matches.length !== 1) return { state: 'ambigua', reference: null };
  const [e] = matches;
  const origin = progression(q.policy, p.program, p.placement);
  const state = e.revoked
    ? 'revocada'
    : e.revoked !== false ||
        !origin.confirmed ||
        origin.plan !== e.origin ||
        !e.reference?.trim() ||
        e.catalogVersion !== link.version ||
        e.policyVersion !== q.policy.version ||
        !validDate(e.from) ||
        !validDate(e.until) ||
        Date.parse(e.until) <= Date.parse(e.from)
      ? 'sin acreditar'
      : Date.parse(input.at) < Date.parse(e.from)
        ? 'futura'
        : Date.parse(input.at) >= Date.parse(e.until)
          ? 'vencida'
          : 'vigente';
  return { state, reference: e.reference, from: e.from, until: e.until };
}
