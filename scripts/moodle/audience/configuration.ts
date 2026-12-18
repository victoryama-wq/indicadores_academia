// Laboratorio. Todas las reglas y constancias se resuelven en el servidor para un corte.
import { validDate } from '../../../src/app/core/reporting/input-validation';
import { cancunDay } from '../../../src/app/core/reporting/report-contract';
import type { Activity } from './contract';
import type { Located } from './discovery';

export interface Extension {
  studentId: number | null; // null = general, nunca completar un dato omitido como general
  field: 'entrega' | 'corte';
  previous: string;
  until: string;
  reference: string;
  changedAt: string | null;
  firstSeenAt: string;
  teacherUntil?: string; // Plazo explícito de esa ampliación, p. ej. con calendario de festivos.
}

export interface ExtensionPolicy extends Activity {
  version: string;
  sourceVersion: string;
  cutId: string;
  grading?: 'duracion-original';
  changes: readonly Extension[];
}

const time = Date.parse;
const same = (a: string, b: string) => time(a) === time(b);
const text = (s: unknown) => typeof s === 'string' && !!s.trim();

function sameActivity(slot: Located, policy: ExtensionPolicy) {
  return (
    slot.courseId === policy.courseId &&
    slot.instance === policy.instance &&
    slot.kind === policy.kind &&
    slot.cmid === policy.cmid &&
    [policy.version, policy.sourceVersion, policy.cutId].every(text)
  );
}

/** Una cronología por alcance. Retener los cambios para auditoría, nunca por defecto en la vista. */
export function amendments(slot: Located, at: string, policy?: ExtensionPolicy, id?: number) {
  const effective = { entrega: slot.schedule.entrega, corte: slot.schedule.corte };
  const general = { ...effective };
  const history: (Extension & { original: string; addedMs: number })[] = [];
  let review = !validDate(at) || (!!policy && !sameActivity(slot, policy));
  const changes = (policy?.changes ?? []).filter(
    (c) =>
      c.studentId === null ||
      c.studentId === id ||
      !Number.isSafeInteger(c.studentId) ||
      c.studentId <= 0,
  );
  changes.sort(
    (a, b) => time(a.firstSeenAt) - time(b.firstSeenAt) || time(a.until) - time(b.until),
  );
  for (const change of changes) {
    const { field, previous, until, changedAt, firstSeenAt, studentId } = change;
    if (validDate(firstSeenAt) && time(firstSeenAt) > time(at)) continue;
    const individual = studentId !== null;
    const target = individual ? effective : general;
    const original = slot.schedule[field];
    const prior = target[field];
    if (
      review ||
      (individual && (!Number.isSafeInteger(studentId) || studentId <= 0)) ||
      !['entrega', 'corte'].includes(field) ||
      !original ||
      !prior ||
      !text(change.reference) ||
      ![previous, until, firstSeenAt].every(validDate) ||
      (changedAt !== null && (!validDate(changedAt) || time(changedAt) > time(firstSeenAt))) ||
      !same(previous, prior) ||
      time(until) <= time(previous) ||
      (change.teacherUntil !== undefined &&
        (!validDate(change.teacherUntil) || time(change.teacherUntil) < time(until)))
    ) {
      review = true;
      break;
    }
    target[field] = until;
    // Una ampliación general nunca acorta una prórroga personal ya acreditada.
    if (time(until) > time(effective[field]!)) effective[field] = until;
    history.push({ ...change, original, addedMs: time(until) - time(previous) });
  }
  // Una fecha de entrega nunca reabre por sí sola un cierre definitivo.
  const incompatible =
    effective.entrega !== null && time(effective.entrega) > time(effective.corte);
  return { effective, history, review: review || incompatible, incompatible };
}

/** Para el envío vigente. Las reentregas previas conservan sus propios cortes. */
export function deadlines(
  slot: Located,
  fact: { id: number; at: string | null },
  teacherUntil: string | null,
  at: string,
  policy?: ExtensionPolicy,
) {
  const { history, effective, review: invalid } = amendments(slot, at, policy, fact.id);
  const sent = fact.at === null ? null : time(fact.at);
  const original = slot.schedule;
  const review =
    invalid ||
    (fact.at !== null && (!validDate(fact.at) || sent! > time(at))) ||
    (teacherUntil !== null && !validDate(teacherUntil));
  const initialDue = original.entrega ?? original.corte;
  const close = effective.corte;
  // Una apertura ordinaria para envíos tardíos no equivale a una prórroga.
  const due = history.reduce(
    (result, c) => (time(c.until) > time(result) ? c.until : result),
    initialDue,
  );

  // Primera ampliación que cubre la evidencia. Una siguiente no borra la obligación anterior.
  const applies =
    sent === null || review
      ? undefined
      : history.find(
          (c) => sent > time(initialDue) && sent > time(c.original) && sent <= time(c.until),
        );
  const late = sent === null || review ? null : !applies && sent > time(initialDue);
  let limit = teacherUntil;
  let teacherConflict = false;
  if (applies) {
    // Respetar el plazo original y las ampliaciones previas del mismo destinatario.
    // Detenerse en la primera que cubrió esta entrega, incluso al revisar otro corte.
    for (const change of history) {
      let candidate = change.teacherUntil;
      if (
        !candidate &&
        teacherUntil &&
        policy?.grading === 'duracion-original' &&
        time(teacherUntil) >= time(original.corte)
      ) {
        const derived = time(change.until) + time(teacherUntil) - time(original.corte);
        candidate = new Date(Math.max(time(teacherUntil), derived))
          .toISOString()
          .replace('.000Z', 'Z');
      }
      if (candidate && limit && time(candidate) < time(limit)) teacherConflict = true;
      else if (candidate) limit = candidate;
      if (change === applies) {
        if (!candidate) limit = null;
        break;
      }
    }
  }
  if (review || (history.length && late)) limit = null;
  return {
    due,
    close,
    teacherUntil: limit,
    teacherConflict,
    extended: !review && history.length > 0,
    duringExtension: !!applies,
    late,
    review,
    originalDue: initialDue,
    originalClose: original.corte,
    originalTeacherUntil: teacherUntil,
    history: review ? [] : history,
    policy: policy
      ? {
          version: policy.version,
          sourceVersion: policy.sourceVersion,
          cutId: policy.cutId,
          courseId: slot.courseId,
          kind: slot.kind,
          unit: slot.schedule.unidad,
          instance: slot.instance,
          cmid: slot.cmid,
        }
      : null,
  };
}

type DateField = 'apertura' | 'entrega' | 'corte';
export interface WeekPolicy {
  cycle: string;
  block: Located['schedule']['bloque'];
  version: string;
  zone: 'America/Cancun';
  startsAt: string;
  deadline: string; // Primer instante fuera de plazo, provisto por ciclo y bloque.
  checkGrading: boolean;
}
export interface Observation {
  cutId: string;
  sourceVersion: string;
  observedAt: string;
  validUntil: string;
  // Solo si existe prueba de la primera configuración completa, nunca timemodified genérico.
  completedAt?: string;
  // Campo ausente = servicio sin evidencia. null explícito = valor sin configurar.
  dates: Partial<Record<DateField, string | null>>;
  grading?: boolean;
  visible?: boolean;
  restricted?: boolean;
}
export interface ConfigurationEntry {
  slot: Located;
  policy: WeekPolicy;
  observations: readonly Observation[];
  extensions?: ExtensionPolicy;
}

function inspect(entry: ConfigurationEntry, o: Observation, canViewIndividual: ViewExtension) {
  const { policy, slot, extensions } = entry;
  const { effective, review, history } = amendments(slot, o.observedAt, extensions);
  const unset: DateField[] = [];
  const changes: DateField[] = [];
  const missing: string[] = [];
  const { entrega, corte } = o.dates;
  const inconsistent =
    slot.schedule.entrega !== null &&
    validDate(entrega) &&
    validDate(corte) &&
    time(entrega) > time(corte);
  const personalConflict = extensions?.changes.some(
    ({ studentId }) =>
      studentId !== null &&
      Number.isSafeInteger(studentId) &&
      studentId > 0 &&
      canViewIndividual(slot, studentId) &&
      amendments(slot, o.observedAt, extensions, studentId).incompatible,
  );
  if (inconsistent || personalConflict) missing.push('entrega posterior al cierre');
  if (review) missing.push('prórroga');
  for (const field of ['apertura', 'entrega', 'corte'] as const) {
    const expected = field === 'apertura' ? slot.schedule.apertura : effective[field];
    if (expected === null) continue;
    const observed = o.dates[field];
    if (observed === null) unset.push(field);
    else if (!validDate(observed)) missing.push(field);
    else if (!same(observed, expected)) changes.push(field);
  }
  const gradeRequired = slot.kind === 'foro' || policy.checkGrading;
  if (gradeRequired && typeof o.grading !== 'boolean') missing.push('calificación');
  const noGrade = gradeRequired && o.grading === false;
  // Adelantos y diferencias no acreditadas se revisan sin atribuir responsabilidad.
  const correct = missing.length || changes.length ? null : !unset.length && !noGrade;
  const within =
    time(o.observedAt) >= time(slot.schedule.apertura) &&
    time(o.observedAt) < time(effective.corte);
  const availability =
    o.visible === false && within
      ? 'oculta durante realización'
      : o.restricted
        ? 'restricción por verificar'
        : o.visible === undefined || o.restricted === undefined
          ? 'desconocida'
          : o.visible
            ? 'visible'
            : 'oculta';
  return {
    ...structuredClone(o),
    correct,
    unset,
    changes,
    missing,
    noGrade,
    availability,
    extended: !review && history.length > 0,
  };
}

// Se conserva la marca de observación de cada estado, nunca una hora de edición inferida.
function different(a: Observation, b: Observation) {
  const fields: string[] = [];
  for (const key of ['apertura', 'entrega', 'corte'] as const) {
    const prior = a.dates[key],
      next = b.dates[key];
    if (prior !== next && !(prior && next && same(prior, next))) fields.push(key);
  }
  for (const key of ['visible', 'restricted', 'grading'] as const)
    if (a[key] !== b[key]) fields.push(key);
  return fields;
}

type ViewExtension = (slot: Located, studentId: number) => boolean;
function assess(entry: ConfigurationEntry, at: string, canViewIndividual: ViewExtension) {
  const { policy, slot, extensions } = entry;
  const { cycle, block, version, zone, deadline, startsAt } = policy;
  if (
    !text(cycle) ||
    !text(version) ||
    zone !== 'America/Cancun' ||
    block !== slot.schedule.bloque ||
    !validDate(startsAt) ||
    !validDate(deadline) ||
    time(deadline) <= time(startsAt) ||
    (extensions && extensions.version !== version)
  )
    throw Error('Regla de primera semana no acreditada');
  const ordered = [...entry.observations].sort((a, b) => time(a.observedAt) - time(b.observedAt));
  const history = ordered
    .filter((o) => !validDate(o.observedAt) || time(o.observedAt) <= time(at))
    .map((o, i) => {
      if (
        !validDate(o.observedAt) ||
        !validDate(o.validUntil) ||
        time(o.validUntil) <= time(o.observedAt) ||
        !text(o.sourceVersion) ||
        !text(o.cutId) ||
        (i > 0 && same(o.observedAt, ordered[i - 1].observedAt)) ||
        (o.completedAt !== undefined &&
          (!validDate(o.completedAt) || time(o.completedAt) > time(o.observedAt)))
      )
        throw Error('Observación de configuración incompatible');
      return {
        ...inspect(entry, o, canViewIndividual),
        changedFields: i ? different(ordered[i - 1], o) : [],
      };
    });
  const current = history.at(-1);
  const fresh = current && time(at) < time(current.validUntil);
  const correct = fresh ? current.correct : null;
  const before = time(at) < time(startsAt);
  const expired = time(at) >= time(deadline);
  const prior = history.some((o) => o.correct === false && time(o.observedAt) >= time(deadline));
  // Las excepciones personales nunca cambian las fechas exigibles para las demás personas.
  const hasIndividual = extensions?.changes.some((c) => {
    if (
      c.studentId === null ||
      !Number.isSafeInteger(c.studentId) ||
      c.studentId <= 0 ||
      !canViewIndividual(slot, c.studentId)
    )
      return false;
    const proof = amendments(slot, at, extensions, c.studentId);
    return !proof.review && proof.history.some((h) => h.studentId === c.studentId);
  });
  const timely = history.some((o) => o.correct === true && time(o.observedAt) < time(deadline));
  const completion = current?.completedAt;
  const contradictory = completion && time(completion) >= time(deadline) && timely;
  const onTime =
    !correct || contradictory
      ? null
      : timely || (completion && time(completion) < time(deadline))
        ? true
        : prior || completion
          ? false
          : null;
  const incomplete =
    current && current.unset.length === (slot.schedule.entrega === null ? 2 : 3)
      ? 'ausente'
      : 'parcial';
  const state =
    correct === null
      ? 'insuficiente'
      : correct
        ? before
          ? 'anticipada'
          : onTime === null
            ? 'oportunidad desconocida'
            : onTime
              ? 'oportuna'
              : 'extemporánea'
        : before
          ? 'no exigible'
          : expired
            ? incomplete + ' vencida'
            : incomplete + ' en plazo';
  return {
    courseId: slot.courseId,
    kind: slot.kind,
    instance: slot.instance,
    cmid: slot.cmid,
    unit: slot.schedule.unidad,
    policy: structuredClone(policy),
    expected: structuredClone(slot.schedule),
    firstSeenAt: history[0]?.observedAt ?? null,
    lastSeenAt: current?.observedAt ?? null,
    history,
    correct,
    state,
    onTime,
    extended: !!fresh && (current.extended || !!hasIndividual),
    incident:
      !!fresh &&
      (current.correct === false ||
        current.changes.length > 0 ||
        current.missing.includes('entrega posterior al cierre') ||
        current.missing.includes('prórroga')),
    overdue: expired && correct === false,
    historicalGap: prior,
    pending: correct === false && !expired && !before,
    availabilityIssue: history.some((o) => o.availability === 'oculta durante realización'),
    implementationIssue: !!fresh && !!current.noGrade,
  };
}

/**
 * Recibe el inventario esperado de actividades exigibles tras dispensas del calendario.
 * Una sola entrada por módulo, incluso cuando varias cohortes lo comparten.
 * canView debe resolver permisos vigentes en servidor. La traza no contiene destinatarios.
 */
export function configuration(
  entries: readonly ConfigurationEntry[],
  at: string,
  canView: (slot: Located) => boolean,
  canViewIndividual: ViewExtension = () => false,
) {
  if (!validDate(at)) throw Error('Corte inválido');
  const selected = new Map<string, ConfigurationEntry>();
  for (const entry of entries) {
    const { slot } = entry;
    if (!canView(slot)) continue;
    const key = JSON.stringify([slot.courseId, slot.cmid]);
    const previous = selected.get(key);
    if (previous && JSON.stringify(previous) !== JSON.stringify(entry))
      throw Error('Dos observaciones incompatibles para un módulo');
    selected.set(key, entry);
  }
  const rows = [...selected.values()].map((entry) => assess(entry, at, canViewIndividual));
  if (new Set(rows.map((r) => r.policy.cycle)).size > 1) throw Error('Ciclos incompatibles');
  const rules = new Map<string, string>();
  for (const { policy } of rows) {
    const binding = JSON.stringify([policy.version, time(policy.startsAt), time(policy.deadline)]);
    if (rules.has(policy.block) && rules.get(policy.block) !== binding)
      throw Error('Reglas incompatibles para el mismo bloque');
    rules.set(policy.block, binding);
  }
  const count = (test: (r: (typeof rows)[number]) => boolean) => rows.filter(test).length;
  const expected = rows.length;
  const configured = count((r) => r.correct === true);
  const onTime = count((r) => r.onTime === true);
  const unknown = count((r) => r.correct === null);
  const timingUnknown = count((r) => r.correct === true && r.onTime === null);
  const percent = (n: number) => (expected ? Math.round((n * 10000) / expected) / 100 : null);
  return {
    day: cancunDay.format(new Date(at)),
    expected,
    configured,
    onTime,
    unknown,
    timingUnknown,
    late: count((r) => r.onTime === false),
    pending: count((r) => r.pending),
    overdue: count((r) => r.overdue),
    extended: count((r) => r.extended),
    incidents: count((r) => r.incident),
    implementationIssues: count((r) => r.implementationIssue),
    availabilityIssues: count((r) => r.availabilityIssue),
    configurationPercent: unknown ? null : percent(configured),
    timelyPercent: unknown || timingUnknown ? null : percent(onTime),
    rows,
  };
}
