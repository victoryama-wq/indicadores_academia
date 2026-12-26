import { validDate } from '../../../src/app/core/reporting/input-validation';
import type { Coverage } from '../../../src/app/core/reporting/report-contract';
import type { Activity, Context, DirectEnrolment, Sample } from './contract';
import { registrationOf, roster } from './moodle.mjs';
import { duplicates } from './uniqueness';
import { school } from './school';

const sources = ['saeko', 'movements', 'spai', 'moodle', 'visibility'] as const;
const id = (n: number) => Number.isSafeInteger(n) && n > 0;
const ordered = (values: Iterable<number>) => [...new Set(values)].sort((a, b) => a - b);
const validIds = (values: number[]) => values.every(id) && new Set(values).size === values.length;
const effective = (at: string, from: string, until: string) =>
  validDate(at) &&
  validDate(from) &&
  validDate(until) &&
  Date.parse(from) <= Date.parse(at) &&
  Date.parse(at) < Date.parse(until);
const sameActivity = (a: Activity, b: Activity) =>
  a.courseId === b.courseId && a.kind === b.kind && a.instance === b.instance && a.cmid === b.cmid;

function deliveryPhase({ at, delivery }: Context) {
  if (!delivery) return null;
  const { from, until } = delivery;
  if (
    !validDate(at) ||
    !validDate(from) ||
    !validDate(until) ||
    Date.parse(from) >= Date.parse(until)
  )
    return null;
  if (Date.parse(at) < Date.parse(from)) return 'antes';
  return Date.parse(at) < Date.parse(until) ? 'abierta' : 'cerrada';
}

function sameContext(a: Context, b: Context) {
  return (
    a.at === b.at &&
    a.assignmentReference === b.assignmentReference &&
    a.delivery?.from === b.delivery?.from &&
    a.delivery?.until === b.delivery?.until &&
    a.cycle === b.cycle &&
    a.site === b.site &&
    a.serviceId === b.serviceId &&
    a.offering.sheet === b.offering.sheet &&
    a.offering.row === b.offering.row &&
    a.offering.program === b.offering.program &&
    a.offering.group === b.offering.group &&
    a.offering.mode === b.offering.mode &&
    sameActivity(a.activity, b.activity) &&
    sources.every((key) => {
      const x = a.sources[key],
        y = b.sources[key];
      return (
        x &&
        y &&
        x.cycle === y.cycle &&
        x.origin === y.origin &&
        x.version === y.version &&
        x.revision === y.revision &&
        x.from === y.from &&
        x.until === y.until
      );
    })
  );
}

function compare<T extends number | string>(left: T[], right: T[]) {
  const a = new Set(left),
    b = new Set(right);
  return {
    common: [...a].filter((k) => b.has(k)),
    onlyLeft: [...a].filter((k) => !b.has(k)),
    onlyRight: [...b].filter((k) => !a.has(k)),
  };
}

function accountsOf({ observation, context }: Sample, issues: Set<string>, byEnrollment: boolean) {
  const accounts = [...observation.accounts].sort((a, b) => a.id - b.id);
  const students = accounts.filter((a) => a.role === 'student' && a.state === 'active');
  const repeated = duplicates(accounts.map((a) => a.id));
  const identified = new Map<number, string>();
  const exceptions = [];
  const pending: number[] = [];
  for (const a of accounts) {
    if (!id(a.id) || repeated.has(a.id)) {
      issues.add('ID Moodle duplicado o inválido: ' + a.id);
      continue;
    }
    if ((a.id === context.serviceId) !== (a.role === 'service'))
      issues.add('Identidad del servicio contradictoria');
    if (a.role !== 'student' || a.state !== 'active') {
      exceptions.push({ id: a.id, reason: a.role === 'student' ? a.state : a.role });
      continue;
    }
    try {
      const key = registrationOf(a);
      if (!key && byEnrollment) pending.push(a.id);
      else if (!key) issues.add('Cuenta activa sin matrícula: ' + a.id);
      else identified.set(a.id, key);
    } catch {
      issues.add('Identidades contradictorias en la cuenta: ' + a.id);
    }
  }
  try {
    if (
      !byEnrollment &&
      students.length &&
      roster(students, context.serviceId, registrationOf).size !== students.length
    )
      issues.add('Matrícula activa incompleta');
  } catch {
    issues.add('Relación matrícula–cuenta ambigua');
  }
  const ambiguous = duplicates([...identified.values()]);
  for (const [id, key] of identified) {
    if (ambiguous.has(key)) {
      issues.add('Matrícula ambigua: ' + key + ' · ' + id);
      identified.delete(id);
    }
  }
  return {
    active: [...identified]
      .map(([id, registration]) => ({ id, registration }))
      .concat(pending.map((id) => ({ id, registration: '' }))),
    exceptions,
  };
}

// Una referencia solo puede acreditar un intervalo por cuenta y curso en el mismo corte.
function directRecords(records: DirectEnrolment[], issues: Set<string>) {
  const unique = new Map<string, DirectEnrolment | null>();
  for (const { id, courseId, reference, from, until } of records) {
    const ref = reference.trim();
    const key = JSON.stringify([courseId, id, ref]);
    const prior = unique.get(key);
    if (prior === undefined) unique.set(key, { id, courseId, reference: ref, from, until });
    else if (prior && (prior.from !== from || prior.until !== until)) {
      issues.add('Constancia directa contradictoria: ' + id);
      unique.set(key, null);
    }
  }
  return [...unique.values()]
    .filter((record) => record !== null)
    .sort((a, b) => a.id - b.id || a.reference.localeCompare(b.reference));
}

// Se conserva la comparación original con SPAI incluso si la vía directa explica la diferencia.
function assignmentsOf(
  { context, observation, saekoComplete }: Sample,
  population: NonNullable<ReturnType<typeof school>>,
  active: ReturnType<typeof accountsOf>['active'],
  issues: Set<string>,
) {
  const enrolled = new Map(active.map((a) => [a.id, a.registration]));
  const schoolRows = new Map(population.saeko.map((row) => [row.registration, row]));
  const links = new Map(population.spai.map((row) => [row.registration, [...row.via]]));
  const references = new Map<string, Set<string>>();
  const discrepancies = active.filter(({ registration }) => {
    const row = schoolRows.get(registration);
    return !row || row.excluded;
  });
  if (!saekoComplete) issues.add('Integridad del padrón Saeko sin acreditar');
  for (const { registration } of discrepancies) {
    if (schoolRows.has(registration)) issues.add('Estudiante excluido del ámbito: ' + registration);
    else if (saekoComplete) issues.add('Cuenta ausente del padrón activo: ' + registration);
  }
  const proofs: DirectEnrolment[] = [];
  for (const record of directRecords(observation.direct, issues)) {
    const key = enrolled.get(record.id);
    const row = key && schoolRows.get(key);
    if (
      !key ||
      !row ||
      row.excluded ||
      !saekoComplete ||
      !population.course ||
      population.course.excluded ||
      record.courseId !== context.activity.courseId ||
      !record.reference ||
      !effective(context.at, record.from, record.until)
    ) {
      issues.add('Matrícula directa sin acreditar: ' + record.id);
      continue;
    }
    proofs.push(record);
    const refs = references.get(key) ?? new Set<string>();
    refs.add(record.reference);
    references.set(key, refs);
    if (!links.has(key)) links.set(key, []);
  }
  const assignments = [...links]
    .map(([registration, via]) => {
      const direct = [...(references.get(registration) ?? [])].sort();
      if (direct.length) via.push('Matrícula directa Moodle');
      return { registration, via, direct };
    })
    .sort((a, b) => a.registration.localeCompare(b.registration));
  const unresolved = compare(
    assignments.map((a) => a.registration),
    [...enrolled.values()].sort(),
  );
  if (unresolved.onlyLeft.length || unresolved.onlyRight.length)
    issues.add('Diferencia entre impartición y matrícula Moodle');
  return { links: assignments, proofs, discrepancies, unresolved };
}

// Se contrastan restricciones observadas y certificado independiente. Nunca se
// fabrica el certificado con la tabla de participantes o a partir de los envíos.
function restrictionsOf({ observation }: Sample, active: number[], issues: Set<string>) {
  const { allowedGroups, restrictions } = observation;
  const ids = restrictions.map((r) => r.id);
  const repeated = duplicates(ids);
  const students = new Set(active);
  if (!validIds(ids) || ids.length !== active.length || ids.some((n) => !students.has(n)))
    issues.add('Falta una decisión académica única por cuenta');
  if (allowedGroups !== 'all' && !validIds(allowedGroups)) issues.add('Agrupamiento inválido');
  const decisions = restrictions
    .filter((r) => !repeated.has(r.id))
    .map((r) => {
      const groups = r.groups === null ? null : ordered(r.groups);
      const group =
        allowedGroups === 'all' ? true : (groups?.some((g) => allowedGroups.includes(g)) ?? null);
      const checks = [group, r.individual, r.section, r.obligation];
      if (checks.some((v) => typeof v !== 'boolean') || groups?.some((g) => !id(g)))
        issues.add('Restricción sin verificar: ' + r.id);
      return { ...r, groups, group };
    })
    .sort((a, b) => a.id - b.id);
  return {
    decisions,
    eligible: ordered(
      decisions
        .filter((r) => r.group && r.individual && r.section && r.obligation)
        .map((r) => r.id),
    ),
  };
}

function coverageOf(sample: Sample, missing: boolean, issues: string[]): Coverage {
  const observed = sample.observation.coverage;
  if (observed.state === 'fuera-de-cobertura' || observed.state === 'parcial') return observed;
  if (missing)
    return { state: 'insumo-pendiente', reason: 'Falta padrón, oferta o versión de fuente' };
  if (observed.state !== 'disponible') return observed;
  if (issues.length) return { state: 'desconocido', reason: issues.join(' · ') };
  return { state: 'disponible' };
}

export function reconcile(sample: Sample, byEnrollment = false) {
  const { context, observation, certificate, modules } = sample;
  const { activity, at, serviceId } = context;
  const sameObservation = sameContext(context, observation.context);
  const issues = new Set<string>();
  let missing = !sample.saeko || !sample.spai?.imparticiones;
  for (const key of sources) {
    const s = context.sources[key];
    if (
      !s?.version?.trim() ||
      !s.origin?.trim() ||
      !Number.isSafeInteger(s.revision) ||
      s.revision < 0
    ) {
      missing = true;
      issues.add('Referencia incompleta: ' + key);
    } else if (s.cycle !== context.cycle || !effective(at, s.from, s.until))
      issues.add('Fuente ajena al ciclo o sin vigencia: ' + key);
  }
  const candidates = modules.filter(
    (m) =>
      m.cmid === activity.cmid ||
      (m.courseId === activity.courseId &&
        m.kind === activity.kind &&
        m.instance === activity.instance),
  );
  if (
    ![serviceId, activity.courseId, activity.instance, activity.cmid].every(id) ||
    !context.site.trim() ||
    candidates.length !== 1 ||
    !sameActivity(activity, candidates[0]) ||
    !sameObservation
  )
    issues.add('Actividad o lectura incompatible');

  const validContext = !missing && issues.size === 0;
  const population = missing ? null : school(sample, issues, byEnrollment);
  if (!missing && !population) issues.add('No se pudo validar el padrón o la oferta');
  const { active, exceptions } = accountsOf(sample, issues, byEnrollment);
  const activeIds = active.map((a) => a.id);
  const membership =
    population &&
    compare(
      population.spai.map((p) => p.registration),
      active.map((a) => a.registration).sort(),
    );
  const differences = new Set<string>();
  if (byEnrollment && !sample.saekoComplete) issues.add('Padrón incompleto');
  const assignment =
    population && validContext
      ? assignmentsOf(sample, population, active, byEnrollment ? differences : issues)
      : null;
  const delivery = deliveryPhase(context);
  if (!delivery || !context.assignmentReference.trim())
    issues.add('Falta evidencia temporal o de asignación académica');
  const { decisions, eligible } = restrictionsOf(sample, activeIds, issues);
  if (!validIds(observation.participants) || observation.submissions.some((n) => !id(n)))
    issues.add('Participantes o envíos inválidos');
  const visible = ordered(observation.participants);
  const submitted = ordered(observation.submissions);
  const proposed = certificate ? ordered(certificate.userIds) : null;
  const available = decisions.filter((r) => r.availableNow === true).map((r) => r.id);
  const accessOnly = observation.participantScope === 'access';
  if (accessOnly && decisions.some((r) => typeof r.availableNow !== 'boolean'))
    issues.add('Acceso actual sin verificar para la tabla de acceso');
  if (!accessOnly && observation.participantScope !== 'assignment')
    issues.add('Alcance de participantes desconocido');
  const participants = proposed && compare(accessOnly ? available : proposed, visible);
  const restrictions = proposed && compare(proposed, eligible);
  const outside = proposed && compare(submitted, proposed).onlyLeft;
  if (
    !certificate ||
    !certificate.reference.trim() ||
    !certificate.issuer.trim() ||
    certificate.revoked !== false ||
    !effective(at, certificate.verifiedAt, certificate.validUntil) ||
    !sameContext(context, certificate.context) ||
    !validIds(certificate.userIds) ||
    !['course', 'restricted'].includes(certificate.scope)
  )
    issues.add('Certificado ausente, inválido o sin vigencia');
  if (participants && (participants.onlyLeft.length || participants.onlyRight.length))
    issues.add(
      accessOnly
        ? 'Tabla visible distinta del acceso observado'
        : 'Participantes visibles distintos del certificado',
    );
  if (restrictions && (restrictions.onlyLeft.length || restrictions.onlyRight.length))
    issues.add('Certificado incompatible con restricciones');
  if (certificate?.scope === 'course' && eligible.length !== activeIds.length)
    issues.add('No se acredita el curso completo');
  if (outside?.length) issues.add('Envío fuera del alcance certificado');
  const findings = [...issues].sort();
  const coverage = structuredClone(coverageOf(sample, missing, findings));
  const certified = coverage.state === 'disponible' ? proposed : null;
  return {
    context: structuredClone(context),
    observed: structuredClone(observation.context),
    observedCoverage: structuredClone(observation.coverage),
    allowedGroups: observation.allowedGroups === 'all' ? 'all' : ordered(observation.allowedGroups),
    utc: validDate(at) ? new Date(at).toISOString() : null,
    population,
    assignment,
    saekoComplete: sample.saekoComplete,
    participantScope: observation.participantScope,
    delivery,
    active,
    exceptions,
    visible,
    submitted,
    decisions,
    evidence: certificate && { ...structuredClone(certificate), userIds: proposed },
    differences: { membership, participants, restrictions, outside },
    coverage,
    certified,
    expected: certified?.length ?? null,
    reconciliationIssues: [...differences],
    findings,
  };
}
