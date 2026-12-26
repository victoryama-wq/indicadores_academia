// Corte de laboratorio. Las vías son observaciones del curso, independientes de que
// la cuenta esté habilitada o aparezca en la lista visible de una actividad.
import { canonical, parts } from '../../../src/app/core/reporting/population';
import { validDate } from '../../../src/app/core/reporting/input-validation';
import type { Account, Context } from './contract';
import type { CourseInput } from './discovery';
import { registrationOf } from './moodle.mjs';
import type { Reading } from './provider';
import { school } from './school';

export interface EnrolmentPath {
  id: number;
  via: 'cohorte' | 'directa';
  status: 'active' | 'suspended' | 'revoked' | 'none';
}
interface Member {
  id: number;
  role: Account['role'];
  state: Account['state'];
  registration: string | null;
  cohort: string | null;
  observed: boolean;
  withdrawn: boolean;
  reconciled: boolean;
  paths: EnrolmentPath[];
}

export interface Enrollment {
  rule: 'matricula-di-v1';
  courseId: number;
  cycle: string;
  at: string;
  reference: string;
  complete: boolean;
  sources: string;
  locator: string;
  expectedWithoutEnrollment: number;
  members: Member[];
}
type Evidence = Pick<
  Reading,
  'context' | 'saeko' | 'saekoComplete' | 'spai' | 'courses' | 'movements'
>;
// Tomar el literal de la fila de la edición de referencia, nunca del dictamen ni de la matrícula.
export function spaiLocator(offering: Context['offering'], spai: Evidence['spai']) {
  const rows = spai?.imparticiones?.filter(
    (r) => r.hoja === offering.sheet && r.fila === offering.row,
  );
  return rows?.length === 1 ? rows[0].numero : undefined;
}

export function matchesOffer(snapshot: Enrollment, input: Omit<CourseInput, 'population'>) {
  return (
    snapshot.complete === true &&
    snapshot.courseId === input.courseId &&
    snapshot.cycle === input.cycle &&
    snapshot.at === input.at &&
    !!snapshot.reference?.trim() &&
    !!snapshot.sources?.trim() &&
    !!input.offering.numero &&
    snapshot.locator === input.offering.numero
  );
}

function sourceKey(c: Context) {
  return JSON.stringify([
    c.site,
    c.serviceId,
    c.cycle,
    c.at,
    c.activity.courseId,
    ...[c.sources.moodle, c.sources.spai, c.sources.saeko, c.sources.movements].map((s) => [
      s.origin,
      s.version,
      s.revision,
      s.from,
      s.until,
      s.cycle,
    ]),
  ]);
}

// Proyección sin correos, nombres ni calificaciones. Las dos vías se unen por ID del curso.
export function enrollmentAtCut(
  input: Omit<CourseInput, 'population'>,
  source: Evidence,
  accounts: Account[],
  paths: EnrolmentPath[],
  reference: string,
  complete: boolean,
): Enrollment {
  const { context: c } = source;
  const result: Enrollment = {
    rule: 'matricula-di-v1',
    courseId: c.activity.courseId,
    cycle: c.cycle,
    at: c.at,
    reference,
    complete: false,
    locator: '',
    expectedWithoutEnrollment: 0,
    sources: sourceKey(c),
    members: [],
  };
  const issues = new Set<string>();
  const population = school(source, issues, true);
  const course = population?.course;
  if (
    !complete ||
    !validDate(c.at) ||
    c.at !== input.at ||
    c.cycle !== input.cycle ||
    c.activity.courseId !== input.courseId ||
    !source.saekoComplete ||
    !reference.trim() ||
    !population ||
    !course ||
    issues.size ||
    course.sheet !== input.offering.sheet ||
    course.row !== input.offering.row ||
    canonical(course.program) !== canonical(input.offering.program) ||
    canonical(course.group) !== canonical(input.offering.group) ||
    canonical(course.mode ?? '') !== canonical(input.offering.mode) ||
    course.subject !== input.offering.materia ||
    course.number !== input.offering.numero ||
    course.number !== input.di?.locator ||
    !c.site.endsWith('.invalid') ||
    !Number.isSafeInteger(c.serviceId) ||
    c.serviceId <= 0 ||
    [c.sources.moodle, c.sources.saeko, c.sources.spai, c.sources.movements].some(
      (s) =>
        !s.version.trim() ||
        !s.origin.trim() ||
        !Number.isSafeInteger(s.revision) ||
        s.revision < 0 ||
        s.cycle !== c.cycle ||
        !validDate(s.from) ||
        !validDate(s.until) ||
        Date.parse(s.from) > Date.parse(c.at) ||
        Date.parse(s.until) <= Date.parse(c.at),
    )
  )
    return result;
  const offered = new Set([course.group, ...parts(course.shared)].map(canonical));
  if (
    offered.size !== input.qualification.groups.length ||
    input.qualification.groups.some((g) => !offered.has(canonical(g.group)))
  )
    return result;
  const ids = new Set(accounts.map((a) => a.id));
  if (ids.size !== accounts.length) return result;
  const byId = new Map<number, Map<EnrolmentPath['via'], EnrolmentPath>>();
  for (const path of paths) {
    if (
      !ids.has(path.id) ||
      !['cohorte', 'directa'].includes(path.via) ||
      !['active', 'suspended', 'revoked', 'none'].includes(path.status)
    )
      return result;
    const known = byId.get(path.id) ?? new Map<EnrolmentPath['via'], EnrolmentPath>();
    if (known.has(path.via) && known.get(path.via)?.status !== path.status) return result;
    known.set(path.via, { ...path });
    byId.set(path.id, known);
  }
  const roster = new Map(population.saeko.map((p) => [p.registration, p]));
  const movements = new Map(
    population.history.filter((m) => m.applied).map((m) => [m.registration, m.kind]),
  );
  const seen = new Set<string>();
  for (const a of accounts) {
    if (
      !Number.isSafeInteger(a.id) ||
      a.id <= 0 ||
      (a.id === c.serviceId) !== (a.role === 'service') ||
      !['staff', 'service', 'student'].includes(a.role) ||
      !['active', 'suspended', 'withdrawn'].includes(a.state)
    )
      return result;
    const routes = Array.from(byId.get(a.id)?.values() ?? []).sort((a, b) =>
      a.via.localeCompare(b.via),
    );
    if (a.role === 'student' && !routes.length) return result;
    const observed =
      a.role === 'student' && a.state === 'active' && routes.some((p) => p.status === 'active');
    let registration: string | null = null;
    if (observed) {
      try {
        registration = registrationOf(a) ?? null;
      } catch {
        return result;
      }
      if (registration && seen.has(registration)) return result;
      if (registration) seen.add(registration);
    }
    const person = registration ? roster.get(registration) : undefined;
    const movement = registration ? movements.get(registration) : undefined;
    const withdrawn = movement === 'baja' || movement === 'suspension';
    result.members.push({
      id: a.id,
      state: a.state,
      role: a.role,
      registration,
      observed,
      withdrawn,
      reconciled: !!person && !person.excluded,
      cohort: person?.group || null,
      paths: routes,
    });
  }
  result.locator = course.number;
  result.expectedWithoutEnrollment = population.spai.filter(
    (p) => !seen.has(p.registration),
  ).length;
  result.members.sort((a, b) => a.id - b.id);
  result.complete = true;
  return result;
}

export function matchesReading(snapshot: Enrollment, reading: Reading) {
  const accounts = new Map(reading.observation.accounts.map((a) => [a.id, a]));
  const offer = reading.context.offering;

  if (
    !snapshot.complete ||
    spaiLocator(offer, reading.spai) !== snapshot.locator ||
    snapshot.sources !== sourceKey(reading.context) ||
    accounts.size !== reading.observation.accounts.length ||
    accounts.size !== snapshot.members.length
  )
    return false;
  return snapshot.members.every((m) => {
    const a = accounts.get(m.id);
    if (!a || a.state !== m.state || a.role !== m.role) return false;
    try {
      return !m.observed || (registrationOf(a) ?? null) === m.registration;
    } catch {
      return false;
    }
  });
}

export function enrolled(m: Member) {
  return m.observed && !m.withdrawn;
}
