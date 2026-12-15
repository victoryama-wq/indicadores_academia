import { validDate } from '../../../src/app/core/reporting/input-validation';
import type { Coverage } from '../../../src/app/core/reporting/report-contract';
import type { Activity, Context, Sample } from './contract';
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

function sameContext(a: Context, b: Context) {
  return (
    a.at === b.at &&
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

function accountsOf({ observation, context }: Sample, issues: Set<string>) {
  const accounts = [...observation.accounts].sort((a, b) => a.id - b.id);
  const students = accounts.filter((a) => a.role === 'student' && a.state === 'active');
  const repeated = duplicates(accounts.map((a) => a.id));
  const identified = new Map<number, string>();
  const exceptions = [];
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
      if (!key) issues.add('Cuenta activa sin matrícula: ' + a.id);
      else identified.set(a.id, key);
    } catch {
      issues.add('Identidades contradictorias en la cuenta: ' + a.id);
    }
  }
  try {
    if (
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
    active: [...identified].map(([id, registration]) => ({ id, registration })),
    exceptions,
  };
}

// Se contrastan restricciones observadas y certificado independiente. Nunca se
// fabrica el certificado con la tabla de participantes o a partir de los envíos.
function restrictionsOf({ observation }: Sample, active: number[], issues: Set<string>) {
  const { allowedGroups, restrictions } = observation;
  const ids = restrictions.map((r) => r.id);
  const repeated = duplicates(ids);
  const students = new Set(active);
  if (!validIds(ids) || ids.length !== active.length || ids.some((n) => !students.has(n)))
    issues.add('Falta una decisión única de disponibilidad por cuenta');
  if (allowedGroups !== 'all' && !validIds(allowedGroups)) issues.add('Agrupamiento inválido');
  const decisions = restrictions
    .filter((r) => !repeated.has(r.id))
    .map((r) => {
      const groups = r.groups === null ? null : ordered(r.groups);
      const group =
        allowedGroups === 'all' ? true : (groups?.some((g) => allowedGroups.includes(g)) ?? null);
      const checks = [group, r.individual, r.section, r.window];
      if (checks.some((v) => typeof v !== 'boolean') || groups?.some((g) => !id(g)))
        issues.add('Restricción sin verificar: ' + r.id);
      return { ...r, groups, group };
    })
    .sort((a, b) => a.id - b.id);
  return {
    decisions,
    eligible: ordered(
      decisions.filter((r) => r.group && r.individual && r.section && r.window).map((r) => r.id),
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

export function reconcile(sample: Sample) {
  const { context, observation, certificate, modules } = sample;
  const { activity, at, serviceId } = context;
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
    !sameContext(context, observation.context)
  )
    issues.add('Actividad o lectura incompatible');

  const population = missing ? null : school(sample, issues);
  if (!missing && !population) issues.add('No se pudo validar el padrón o la oferta');
  const { active, exceptions } = accountsOf(sample, issues);
  const activeIds = active.map((a) => a.id);
  const membership =
    population &&
    compare(
      population.spai.map((p) => p.registration),
      active.map((a) => a.registration).sort(),
    );
  if (membership && (membership.onlyLeft.length || membership.onlyRight.length))
    issues.add('Diferencia entre impartición y matrícula Moodle');
  const { decisions, eligible } = restrictionsOf(sample, activeIds, issues);
  if (!validIds(observation.participants) || observation.submissions.some((n) => !id(n)))
    issues.add('Participantes o envíos inválidos');
  const visible = ordered(observation.participants);
  const submitted = ordered(observation.submissions);
  const proposed = certificate ? ordered(certificate.userIds) : null;
  const participants = proposed && compare(proposed, visible);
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
    issues.add('Participantes visibles distintos del certificado');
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
    findings,
  };
}
