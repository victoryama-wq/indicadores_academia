import { deadlines } from './configuration';
import { verifiedCalendar, gradingDeadline, type CutAuthority } from './calendar-integrity';
import { validDate } from '../../../src/app/core/reporting/input-validation';
import { REPORT_TYPES } from '../../../src/app/core/reporting/report-models';
import {
  measures,
  progress,
  available,
  type ReadScope,
  type Kind,
} from '../../../src/app/core/reporting/report-contract';
import { canonical, parts } from '../../../src/app/core/reporting/population';
import { enrolled, spaiLocator } from './enrollment';
import { progression, type Allocation } from './meturs';
import { trace, eligibility } from './eligibility';
import { locate, admit, type CourseInput, type Located } from './discovery';
import { certify, provider, type CommonRule, type Reading } from './provider';

// Una observación explícita por persona y módulo. La falta de una fila no acredita ausencia.
// Nota de actividad sobre la evidencia vigente. La del libro no la reemplaza.
export type Fact = {
  id: number;
  grade: number | null;
  gradedAt?: string | null;
  book?: number | null;
} & (
  | { kind: 'tarea'; state: 'sin-envío' | 'borrador' | 'definitiva'; at: string | null }
  | { kind: 'foro'; initial: number; replies: number; evaluable: boolean | null; at: string | null }
  | {
      kind: 'examen';
      state: 'sin-iniciar' | 'en-curso' | 'finalizado';
      // Presencia de reactivos manuales y trabajo docente aún abierto son hechos distintos.
      attempts?: number;
      manual: boolean | null;
      pendingManual: boolean | null;
      gradeState: 'sin-nota' | 'provisional' | 'definitiva' | 'desconocida';
      at: string | null;
    }
);
export interface RecordSet {
  reading: Reading;
  rule: CommonRule;
  facts: Fact[];
  // Solo con periodo docente acreditado. Los recordatorios internos no son plazos.
  teacherUntil: string | null;
  // Clasificación verificada de la instancia por el lector, independiente del título.
  discussion?: { reference: string; grading: boolean | null };
}
export interface CourseEvidence {
  input: CourseInput;
  records: RecordSet[];
}

type State =
  'no evaluable' | 'futura' | 'en-plazo' | 'ausente' | 'en-curso' | 'calificada' | 'pendiente';
// Concesiones ya vigentes y resueltas por la autoridad de servidor para el corte.
export interface LabScope extends ReadScope {
  grants?: readonly { career: string; mode?: string; cohort?: string; coordination?: string }[];
}
export function permitted(scope: LabScope, p: Allocation, cohort: string) {
  if (!scope.grants) return scope.profile === 'sistemas' || scope.profile === 'direccion';
  return scope.grants.some(
    (g) =>
      (!g.coordination || canonical(g.coordination) === canonical(p.coordination)) &&
      canonical(g.career) === canonical(p.career) &&
      (!g.mode || canonical(g.mode) === canonical(p.mode)) &&
      (!g.cohort || canonical(g.cohort) === canonical(cohort)),
  );
}

export function inScope(input: CourseInput, scope: LabScope) {
  if (!scope.courses.includes(String(input.courseId))) return false;
  if (!scope.grants) return scope.profile === 'sistemas' || scope.profile === 'direccion';
  if (input.population?.rule === 'matricula-di-v1' && input.population.complete)
    return !!enrollmentView(input, scope)?.selected.size;
  return input.qualification.allocations.some(
    (person) => !!person.cohort?.trim() && permitted(scope, person, person.cohort),
  );
}

interface Pair extends Pick<Allocation, 'career' | 'coordination' | 'program' | 'mode'> {
  cycle: string;
  originPlan: 'anterior' | 'meturs' | 'pendiente';
  equivalenceTrace: ReturnType<typeof trace>;
  equivalence: string | null;
  teacher: string | null;
  group: string | null;
  grade: number | null;
  receivedAt: string | null;
  gradedAt: string | null;
  initial: number;
  replies: number;
  attempts: number | null;
  manualException: boolean;
  teacherUntil: string | null;
  teacherConflict: boolean;
  duringExtension: boolean;
  gradedLate: boolean | null;
  reference: string | null;
  courseId: number;
  cmid: number;
  kind: Kind;
  unit: string;
  id: number;
  cohort: string | null;
  state: State;
  late: boolean | null;
  overdue: boolean | null;
  draft: boolean;
  bookOnly: boolean | null;
}
function status(
  f: Fact,
  slot: Located,
  cut: number,
  close: string,
  manualApproved: boolean,
): State | null {
  const { apertura } = slot.schedule;
  if (
    f.grade === undefined ||
    f.kind !== slot.kind ||
    [f.grade, f.book].some((n) => n != null && (!Number.isFinite(n) || n < 0))
  )
    return null;
  if (f.at !== null && (!validDate(f.at) || Date.parse(f.at) > cut)) return null;
  if (
    f.gradedAt != null &&
    (f.grade === null ||
      !f.at ||
      !validDate(f.gradedAt) ||
      Date.parse(f.gradedAt) > cut ||
      Date.parse(f.gradedAt) < Date.parse(f.at))
  )
    return null;
  let received = false;
  switch (f.kind) {
    case 'tarea':
      if (!['sin-envío', 'borrador', 'definitiva'].includes(f.state)) return null;
      received = f.state === 'definitiva';
      if ((f.state === 'sin-envío') !== (f.at === null)) return null;
      break;
    case 'foro': {
      if (![f.initial, f.replies].every((n) => Number.isSafeInteger(n) && n >= 0)) return null;
      received = f.initial + f.replies > 0;
      if (received !== (f.at !== null) || (!received && f.evaluable)) return null;
      if (received && f.evaluable === false && f.grade === null) return 'no evaluable';
      if (received && f.evaluable !== true) return null;
      break;
    }
    case 'examen':
      if (!['sin-iniciar', 'en-curso', 'finalizado'].includes(f.state)) return null;
      if ((f.state === 'sin-iniciar') !== (f.at === null)) return null;
      if (
        f.attempts !== undefined &&
        (!Number.isSafeInteger(f.attempts) ||
          f.attempts < 0 ||
          (f.attempts === 0) !== (f.state === 'sin-iniciar'))
      )
        return null;
      if (f.state !== 'finalizado') {
        if (f.grade !== null || f.gradeState !== 'sin-nota' || f.pendingManual === true)
          return null;
        if (f.state === 'en-curso') return 'en-curso';
      } else {
        if (f.gradeState === 'definitiva')
          return f.grade !== null && f.pendingManual === false ? 'calificada' : null;
        if (!manualApproved || f.manual !== true || f.pendingManual !== true) return null;
        return (f.gradeState === 'sin-nota' && f.grade === null) ||
          (f.gradeState === 'provisional' && f.grade !== null)
          ? 'pendiente'
          : null;
      }
  }
  if (received) return f.grade === null ? 'pendiente' : 'calificada';
  if (f.grade !== null) return null;
  if (cut < Date.parse(apertura)) return 'futura';
  return cut < Date.parse(close) ? 'en-plazo' : 'ausente';
}

// Misma proyección de servidor para configuración y resultados. Una adscripción
// pendiente permanece en el total institucional sin habilitar ámbitos por defecto.
export function enrollmentView(input: CourseInput, scope: LabScope) {
  const snapshot = input.population;
  if (snapshot?.rule !== 'matricula-di-v1') return null;
  const byId = new Map(input.qualification.allocations.map((p) => [p.id, p]));
  const selected = new Map<number, Allocation | null>();
  let observed = 0,
    reconciled = 0,
    withdrawn = 0,
    pendingGroup = 0;
  for (const m of snapshot.members) {
    if (!m.observed) continue;
    const p = byId.get(m.id);
    const matched =
      p && m.cohort && canonical(p.cohort) !== canonical(m.cohort) ? null : (p ?? null);
    if (scope.grants && (!matched || !m.reconciled || !permitted(scope, matched, m.cohort ?? '')))
      continue;
    observed++;
    if (m.reconciled) reconciled++;
    if (m.withdrawn) {
      withdrawn++;
      continue;
    }
    if (!m.cohort) pendingGroup++;
    if (enrolled(m)) selected.set(m.id, matched);
  }
  return {
    selected,
    counts: {
      courseId: input.courseId,
      observed,
      reconciled,
      withdrawn,
      pendingGroup,
      expectedWithoutEnrollment: scope.grants ? null : snapshot.expectedWithoutEnrollment,
      discrepancies: observed - reconciled,
      links: selected.size,
    },
  };
}
type View = ReturnType<typeof enrollmentView>;
function pairsFor(
  record: RecordSet,
  slot: Located,
  input: CourseInput,
  generation: string,
  scope: LabScope,
  view: View,
): Pair[] | null {
  const { reading, rule, facts, teacherUntil } = record;
  const { context: c } = reading;
  const at = Date.parse(input.at);
  const offer = input.offering;
  if (
    c.cycle !== input.cycle ||
    c.at !== input.at ||
    c.activity.courseId !== input.courseId ||
    c.activity.cmid !== slot.cmid ||
    c.activity.instance !== slot.instance ||
    c.activity.kind !== slot.kind ||
    c.offering.sheet !== offer.sheet ||
    c.offering.row !== offer.row ||
    c.offering.group !== offer.group ||
    c.offering.mode !== offer.mode ||
    c.offering.program !== offer.program ||
    c.delivery?.from !== slot.schedule.apertura ||
    c.delivery.until !== slot.schedule.corte ||
    rule.generation !== generation ||
    teacherUntil !== gradingDeadline(input, slot) ||
    (teacherUntil !== null && !validDate(teacherUntil))
  )
    return null;
  const result = certify(
    reading,
    rule,
    input.population?.rule === 'matricula-di-v1' ? input.population : undefined,
  );
  const users = new Set(result.certified);
  if (!result.certified || facts.length !== users.size) return null;
  const pairs: Pair[] = [];
  const source = reading.spai?.imparticiones?.find(
    (r) => r.hoja === offer.sheet && r.fila === offer.row,
  );
  if (!source || (offer.materia !== undefined && source.materia !== offer.materia)) return null;
  const offered = new Set([source.grupo, ...parts(source.comparte)].map(canonical));
  if (
    offered.size !== input.qualification.groups.length ||
    input.qualification.groups.some((g) => !offered.has(canonical(g.group)))
  )
    return null;
  const members = new Map(result.membership.map((m) => [m.id, m]));
  const q = input.qualification;
  const attribution = new Map(q.allocations.map((a) => [a.id, a]));
  if (attribution.size !== q.allocations.length) return null;
  const sent = new Set(result.submitted);
  for (const f of facts) {
    const member = members.get(f.id);
    if (!users.delete(f.id) || !member) return null;
    const submitted = sent.delete(f.id);
    const cohort = member.cohort ?? null;
    if (view && !view.selected.has(f.id)) continue;
    const person = view ? view.selected.get(f.id) : attribution.get(f.id);
    const proof = view && person ? trace(input, person) : null;
    let equivalence = proof?.state === 'vigente' ? proof.reference : null;
    let originPlan: Pair['originPlan'] = 'pendiente';
    if (view) {
      if (person) {
        const plan = progression(q.policy, person.program, person.placement);
        if (plan.confirmed) originPlan = plan.plan;
      }
    } else {
      if (!person || !cohort || canonical(person.cohort) !== canonical(cohort)) return null;
      if (![person.career, person.coordination, person.program, person.mode].every((x) => x.trim()))
        return null;
      const plan = eligibility(input, person);
      if (!plan) return null;
      if (!plan.included || !permitted(scope, person, cohort)) continue;
      if (member.direct || member.ca) {
        if (!plan.reference && person.placement.assignment !== 'meturs') return null;
      } else if (
        !q.groups.some(
          (g) =>
            canonical(g.group) === canonical(cohort) &&
            canonical(g.program) === canonical(person.program),
        )
      )
        return null;
      originPlan = plan.origin;
      equivalence = plan.reference;
    }
    const timing = deadlines(slot, f, teacherUntil, input.at, input.extensions?.[slot.cmid]);
    if (timing.review) return null;
    const state = status(f, slot, at, timing.close, !!rule.manualException?.trim());
    if (!state) return null;
    const received = state === 'calificada' || state === 'pendiente';
    const performed = received || state === 'no evaluable';
    if (performed !== submitted) return null;
    const limit = received ? timing.teacherUntil : null;
    pairs.push({
      originPlan,
      equivalenceTrace: proof,
      equivalence,
      teacher: input.teacher?.trim() || null,
      cycle: q.policy.cycle,
      group: member.direct || member.ca ? null : cohort,
      grade: f.grade,
      receivedAt: performed ? f.at : null,
      gradedAt: f.gradedAt ?? null,
      initial: f.kind === 'foro' ? f.initial : 0,
      replies: f.kind === 'foro' ? f.replies : 0,
      attempts: f.kind === 'examen' ? (f.attempts ?? (f.state === 'sin-iniciar' ? 0 : null)) : 0,
      manualException: f.kind === 'examen' && f.manual === true,
      teacherUntil: limit,
      teacherConflict: timing.teacherConflict,
      duringExtension: performed && timing.duringExtension,
      gradedLate: f.gradedAt && limit ? Date.parse(f.gradedAt) > Date.parse(limit) : null,
      career: person?.career || 'Pendiente',
      coordination: person?.coordination || 'Pendiente',
      program: person?.program || 'Pendiente',
      mode: person?.mode || 'Pendiente',
      reference: person?.placement.reference ?? null,
      courseId: slot.courseId,
      cmid: slot.cmid,
      kind: slot.kind,
      unit: slot.schedule.unidad,
      id: f.id,
      state,
      cohort,
      draft: f.kind === 'tarea' && f.state === 'borrador',
      bookOnly:
        f.book === undefined && f.grade === null ? null : f.book != null && f.grade === null,
      late: performed ? timing.late : null,
      overdue: state === 'pendiente' && limit ? at >= Date.parse(limit) : null,
    });
  }
  return sent.size ? null : pairs;
}

function totals(pairs: Pair[], scope: ReadScope) {
  const count = (state: State) => pairs.filter((p) => p.state === state).length;
  const graded = count('calificada'),
    pending = count('pendiente');
  const measure = measures(scope, available, 'simulación');
  return {
    gradingPercent:
      graded + pending ? Math.round((10000 * graded) / (graded + pending)) / 100 : null,
    gradedOnTime: pairs.filter((p) => p.gradedLate === false).length,
    gradedAfterDeadline: pairs.filter((p) => p.gradedLate === true).length,
    gradedWithoutDeadline: pairs.filter((p) => p.state === 'calificada' && !p.teacherUntil).length,
    gradedWithoutTimestamp: pairs.filter(
      (p) => p.state === 'calificada' && p.teacherUntil && !p.gradedAt,
    ).length,
    duringExtension: pairs.filter((p) => p.duringExtension).length,
    pendingExtended: pairs.filter((p) => p.duringExtension && p.state === 'pendiente').length,
    submissions: pairs.filter((p) => p.kind === 'tarea' && p.receivedAt).length,
    forumParticipations: pairs.filter((p) => p.kind === 'foro' && p.receivedAt).length,
    initialPosts: pairs.reduce((a, p) => a + p.initial, 0),
    replies: pairs.reduce((a, p) => a + p.replies, 0),
    notEvaluable: count('no evaluable'),
    examsCompleted: pairs.filter((p) => p.kind === 'examen' && p.receivedAt).length,
    notStarted: pairs.filter((p) => p.kind === 'examen' && !p.receivedAt && p.state !== 'en-curso')
      .length,
    examAttempts: pairs.some((p) => p.attempts === null)
      ? null
      : pairs.reduce((a, p) => a + (p.attempts ?? 0), 0),
    manualExceptions: new Set(
      pairs.filter((p) => p.manualException).map((p) => p.courseId + '/' + p.cmid),
    ).size,
    participants: new Set(pairs.map((p) => p.id)).size,
    expected: pairs.length,
    graded,
    pending,
    absent: count('ausente'),
    future: count('futura'),
    inWindow: count('en-plazo'),
    inProgress: count('en-curso'),
    overdue: pairs.filter((p) => p.overdue === true).length,
    onTime: pairs.filter((p) => p.overdue === false).length,
    withoutTeacherDeadline: pairs.filter((p) => p.state === 'pendiente' && p.overdue === null)
      .length,
    late: pairs.filter((p) => p.late === true).length,
    drafts: pairs.filter((p) => p.draft).length,
    bookOnly: pairs.some((p) => p.bookOnly === null)
      ? null
      : pairs.filter((p) => p.bookOnly).length,
    progress: progress(measure, graded, graded + pending, false),
  };
}

// Alcance ya resuelto por el servidor. Si falta evidencia en el ámbito seleccionado
// no se publican sumas parciales como si representasen el conjunto.
export function laboratoryReport(
  courses: CourseEvidence[],
  scope: LabScope,
  generation: CutAuthority,
) {
  const current = () => {
    try {
      return generation();
    } catch {
      return null;
    }
  };
  const revision = current();
  const pairs: Pair[] = [];
  const slots: Located[] = [];
  const seen = new Set<number>();
  const issues: string[] = [];
  let excluded = 0;
  const cuts = new Set<string>();
  const enrollment: NonNullable<View>['counts'][] = [];

  for (const { input, records } of courses) {
    if (!inScope(input, scope)) continue;
    const result = locate(input);
    if (seen.has(input.courseId)) issues.push('Curso duplicado');
    seen.add(input.courseId);
    if (result.state === 'excluida' || result.coverage === 'desarrollo pendiente') {
      excluded++;
      continue;
    }
    if (result.state !== 'identificada' || result.coverage !== 'acreditada') {
      if (!result.issues.length) issues.push(result.coverage);
      issues.push(...result.issues);
      continue;
    }
    const digest = revision && verifiedCalendar(input, generation, revision);
    if (!digest) {
      issues.push('Integridad de calendario no acreditada');
      continue;
    }
    cuts.add(JSON.stringify([input.cycle, input.at, input.qualification.policy.version, digest]));
    const view = enrollmentView(input, scope);
    if (view) enrollment.push(view.counts);
    if (records.length !== result.activities.length)
      issues.push('Cobertura de actividades incompleta');
    for (const slot of result.activities) {
      const matched = records.filter((r) => r.reading.context.activity.cmid === slot.cmid);
      if (slot.kind === 'foro' && matched.length === 1) {
        const evidence = matched[0].discussion;
        if (!evidence?.reference?.trim() || evidence.grading !== true) {
          issues.push(
            slot.schedule.unidad +
              ' · foro · ' +
              (evidence?.grading === false
                ? 'incidencia de implementación sin calificación'
                : 'discusión o evaluación sin acreditar'),
          );
          continue;
        }
      }
      const group =
        matched.length === 1 && revision
          ? pairsFor(matched[0], slot, input, revision, scope, view)
          : null;
      if (!group)
        issues.push(slot.schedule.unidad + ' · ' + slot.kind + ' · evidencia no acreditada');
      else {
        if (
          view?.selected.size ||
          group.length ||
          (!scope.grants && scope.profile !== 'coordinacion')
        )
          slots.push(slot);
        pairs.push(...group);
      }
    }
  }
  if (cuts.size > 1 || !revision || current() !== revision)
    issues.push('Generación incompatible o revocada');
  if (!slots.length || issues.length)
    return {
      summary: null,
      enrollment: null,
      issues,
      excluded,
      detail: null,
      byKind: [],
      byUnit: [],
      byActivity: [],
      byCourse: [],
      byCohort: [],
      byCareer: [],
      byProgram: [],
      byCoordination: [],
      byMode: [],
      byOriginPlan: [],
      byGroup: [],
      byTeacher: [],
      byCycle: [],
      byStudent: [],
    };
  const group = <T>(keys: T[], select: (p: Pair) => T) => {
    const buckets = new Map<T, Pair[]>();
    for (const key of keys) if (!buckets.has(key)) buckets.set(key, []);
    for (const p of pairs) buckets.get(select(p))!.push(p);
    return [...buckets].map(([key, values]) => ({ key, ...totals(values, scope) }));
  };
  const activityKey = (x: Pick<Pair, 'courseId' | 'cmid'>) => x.courseId + '/' + x.cmid;
  return {
    enrollment,
    summary: {
      ...totals(pairs, scope),
      studentCourses:
        enrollment.length === new Set(slots.map((s) => s.courseId)).size
          ? enrollment.reduce((sum, row) => sum + row.links, 0)
          : null,
    },
    issues,
    excluded,
    detail: scope.detail ? pairs : null,
    byOriginPlan: group(
      pairs.map((p) => p.originPlan),
      (p) => p.originPlan,
    ),
    byGroup: group(
      pairs.map((p) => p.group),
      (p) => p.group,
    ),
    byTeacher: group(
      pairs.map((p) => p.teacher),
      (p) => p.teacher,
    ),
    byCycle: group(
      pairs.map((p) => p.cycle),
      (p) => p.cycle,
    ),
    byStudent: scope.detail
      ? group(
          pairs.map((p) => p.id),
          (p) => p.id,
        )
      : [],
    byCareer: group(
      pairs.map((p) => p.career),
      (p) => p.career,
    ),
    byProgram: group(
      pairs.map((p) => p.program),
      (p) => p.program,
    ),
    byCoordination: group(
      pairs.map((p) => p.coordination),
      (p) => p.coordination,
    ),
    byMode: group(
      pairs.map((p) => p.mode),
      (p) => p.mode,
    ),
    byCohort: group(
      pairs.map((p) => p.cohort),
      (p) => p.cohort,
    ),
    byKind: group([...REPORT_TYPES], (p) => p.kind),
    byUnit: group(
      slots.map((s) => s.schedule.unidad),
      (p) => p.unit,
    ),
    byActivity: group(slots.map(activityKey), activityKey),
    byCourse: group(
      slots.map((s) => s.courseId),
      (p) => p.courseId,
    ),
  };
}

// Composición de laboratorio. Solo el proveedor del servidor decide ámbito y versión.
// No hay rutas de red ni identificadores de actividad suministrados por el cliente.
export async function collectReport(
  inputs: CourseInput[],
  authorize: () => LabScope,
  generation: CutAuthority,
  observe: (slot: Located) => Promise<RecordSet>,
  now = Date.now,
  // La autorización institucional de curso es independiente.
  mayReadWholeCourse: (courseId: number) => boolean = () => false,
) {
  const revision = generation();
  const authorized = structuredClone(authorize());
  const originals = inputs.filter((input) => inScope(input, authorized));
  const targets = structuredClone(originals);
  const records: CourseEvidence[] = [];
  const required = new Set<number>();
  const check = () => {
    const current = authorize();
    if (
      !revision ||
      generation() !== revision ||
      current.profile !== authorized.profile ||
      JSON.stringify(current.grants) !== JSON.stringify(authorized.grants) ||
      targets.some(
        (input, i) =>
          !inScope(input, current) ||
          (required.has(input.courseId) &&
            (!mayReadWholeCourse(input.courseId) ||
              originals[i].offering.numero !== input.offering.numero ||
              !verifiedCalendar(originals[i], generation, revision))),
      )
    )
      throw Error('Lectura sin vigencia o fuera del ámbito');
    return current;
  };
  const guards: (() => boolean)[] = [];
  const ids = new Set<number>();
  const calendars = new Set<string>();
  check();
  const batch = targets.map((input) => {
    if (ids.has(input.courseId)) throw Error('Curso duplicado');
    ids.add(input.courseId);
    const course: CourseEvidence = { input, records: [] };
    records.push(course);
    const selected = admit(input);
    if (selected.state === 'excluida') return { course, activities: [] };
    required.add(input.courseId);
    const digest = revision && verifiedCalendar(input, generation, revision);
    if (
      !digest ||
      calendars.add(
        JSON.stringify([
          input.at,
          input.cycle,
          selected.link.version,
          input.qualification.policy.version,
          digest,
        ]),
      ).size > 1
    )
      throw Error('Calendario incompatible o sin acreditar');
    const plan = locate(input);
    if (plan.state !== 'identificada' || plan.coverage !== 'acreditada')
      throw Error('Cobertura del curso sin acreditar');
    return { course, activities: plan.activities };
  });
  for (const { course, activities } of batch) {
    const { input } = course;
    for (const slot of activities) {
      check();
      const record = structuredClone(await observe(structuredClone(slot)));
      check();
      if (spaiLocator(input.offering, record.reading.spai) !== input.offering.numero)
        throw Error('La lectura no corresponde al localizador de la oferta');
      const observed = record.reading.context.activity;
      if (
        observed.courseId !== slot.courseId ||
        observed.cmid !== slot.cmid ||
        observed.instance !== slot.instance ||
        observed.kind !== slot.kind
      )
        throw Error('La respuesta no corresponde al módulo solicitado');
      const guard = provider(
        record.reading,
        record.rule,
        generation,
        now,
        input.population?.rule === 'matricula-di-v1' ? input.population : undefined,
      );
      if (!guard.isCurrent()) throw Error('Certificado no vigente');
      guards.push(guard.isCurrent);
      course.records.push(record);
    }
  }
  const current = check();
  const report = laboratoryReport(
    records,
    { ...current, detail: authorized.detail && current.detail },
    generation,
  );
  if (!guards.every((valid) => valid()))
    throw Error('Pérdida de vigencia durante la consolidación');
  if (!check().detail) {
    report.detail = null;
    report.byStudent = [];
  }
  return report;
}
