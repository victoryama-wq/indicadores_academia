// Composición explícita, sin ruta HTTP ni lector institucional por defecto.
import { courseService } from './course-service.mjs';
import { readerFromService, registrationOf } from './reader.mjs';
import { forumCounts, gradeSummary, quizCounts, roster } from './unit-activities.mjs';

const kinds = new Map([
  ['assign', 'tarea'],
  ['forum', 'foro'],
  ['quiz', 'examen'],
]);
const quizMethods = [null, 'máxima', 'promedio', 'primero', 'último'];
const id = (value) => Number.isSafeInteger(value) && value > 0;
const hidden = (item) => [item.visible, item.uservisible].some((v) => v === false || v === 0);
const restricted = (item) =>
  !!(item.availability || item.availabilityinfo || item.groupmode || item.groupingid);
const unavailable = (status, reason) => ({ status, issues: [reason] });

export function discover(sections) {
  const modules = [];
  const seen = new Set(),
    instances = new Set();
  for (const section of sections) {
    for (const m of section.modules) {
      if (!kinds.has(m.modname)) continue;
      const key = m.modname + ':' + m.instance;
      if (!id(m.instance) || !id(m.id) || seen.has(m.id) || instances.has(key))
        throw Error('Módulo ambiguo');
      seen.add(m.id);
      instances.add(key);
      const units = new Set(
        [section.name, m.name].flatMap((name) =>
          [...String(name ?? '').matchAll(/\bunidad\s+([1-9]\d*)\b/gi)].map((match) => match[1]),
        ),
      );
      modules.push({
        mod: m.modname,
        cmid: m.id,
        instance: m.instance,
        kind: kinds.get(m.modname),
        unit: units.size === 1 ? [...units][0] : null,
        hidden: hidden(m) || hidden(section),
        restricted: restricted(m) || restricted(section),
      });
    }
  }
  return modules;
}

async function taskEvidence(reader, courseId, spec, identify, issues) {
  const context = await reader.catalog({ courseId });
  if (context.hasRestrictedActivities) issues.add('Catálogo parcial');
  const matches = context.activities.filter((a) => a.id === spec.instance || a.cmid === spec.cmid);
  const [task] = matches;
  if (
    matches.length !== 1 ||
    task.id !== spec.instance ||
    task.cmid !== spec.cmid ||
    !task.supported
  )
    return unavailable('fuera-de-cobertura', 'Tarea no verificable en el catálogo individual');
  const snapshot = await reader.snapshot(
    task.id,
    { courseId, fullname: context.course },
    undefined,
    { reportGrades: true },
  );
  if (snapshot.activity.cmid !== spec.cmid) throw Error('Cambio de módulo');
  const pairs = snapshot.students.map(({ registration, state, received, bookGrade }) => ({
    student: identify(registration),
    state,
    received: received === true,
    bookGrade,
  }));
  if (
    pairs.some((p) => typeof p.student !== 'string' || !p.student) ||
    new Set(pairs.map((p) => p.student)).size !== pairs.length
  )
    throw Error('Seudónimo inválido');
  if (snapshot.unidentified) issues.add('Matrículas por revisar');
  if (pairs.some((p) => p.state === 'revisar')) issues.add('Estado de entrega por confirmar');
  if (
    pairs.some((p) => ['calificadas', 'pendientes'].includes(p.state) && p.bookGrade === undefined)
  )
    issues.add('Nota de libro por verificar');
  return {
    readAt: snapshot.readAt,
    pairs,
    expected: snapshot.expectedCount,
    audienceNotice: snapshot.scopeReason,
  };
}

// Una nota final o sumgrades vacío no prueban qué preguntas requieren evaluación manual.
// El proveedor opcional solo aporta evidencia explícita por intento finalizado.
async function manualEvidence(finished, review, quizid, issues) {
  if (!finished.length) return 0;
  if (!review) {
    issues.add('Revisión manual sin acreditar');
    return null;
  }
  let pending = 0;
  for (const { userid, attempt } of finished) {
    const result = await review({ quizid, userid, attempt });
    if (
      result?.attempt !== attempt ||
      result.userid !== userid ||
      result.quizid !== quizid ||
      typeof result.needsGrading !== 'boolean'
    ) {
      issues.add('Revisión manual incompleta');
      return null;
    }
    if (result.needsGrading) pending++;
  }
  return pending;
}

async function aggregate(call, courseid, spec, catalog, review, issues) {
  const forum = spec.mod === 'forum';
  const matches = catalog.filter(
    (item) =>
      item.course === courseid &&
      (item.id === spec.instance || (forum ? item.cmid : item.coursemodule) === spec.cmid),
  );
  const [meta] = matches;
  if (
    matches.length !== 1 ||
    meta.id !== spec.instance ||
    (forum ? meta.cmid : meta.coursemodule) !== spec.cmid ||
    hidden(meta)
  )
    return unavailable('fuera-de-cobertura', 'El catálogo no acredita la instancia y su módulo');
  if (restricted(meta)) issues.add('Visibilidad condicionada');
  const method = forum
    ? Number.isFinite(meta.grade_forum) && Number.isFinite(meta.assessed)
      ? { whole: meta.grade_forum !== 0, ratings: meta.assessed !== 0 }
      : null
    : id(meta.grademethod)
      ? (quizMethods[meta.grademethod] ?? null)
      : null;
  if (method === null) issues.add('Método de calificación desconocido');
  const site = await call('core_webservice_get_site_info', {});
  const enrolled = await call('core_enrol_get_enrolled_users', {
    courseid: String(courseid),
    'options[0][name]': 'onlyactive',
    'options[0][value]': '1',
  });
  const users = roster(enrolled, site.userid, registrationOf);
  if (enrolled.some((user) => user.id !== site.userid && !registrationOf(user)))
    issues.add('Matrículas por revisar');
  const finished = [];
  let counts = null,
    grade = null,
    manual = null;
  try {
    if (forum && !Number.isSafeInteger(meta.numdiscussions))
      issues.add('Total de discusiones por verificar');
    counts = forum
      ? await forumCounts(call, spec.instance, meta, users, undefined, 50)
      : await quizCounts(call, spec.instance, users, undefined, finished);
  } catch {
    issues.add(forum ? 'Discusiones o mensajes incompletos' : 'Intentos incompletos');
  }
  if (!forum && counts) {
    try {
      manual = await manualEvidence(finished, review, spec.instance, issues);
    } catch {
      issues.add('Revisión manual no disponible');
    }
  }
  try {
    const book = await call('gradereport_user_get_grade_items', { courseid, userid: 0 });
    if (book.usergrades.some((b) => b.courseid !== courseid)) throw Error();
    if (forum && !method?.whole) throw Error();
    const number = forum ? 1 : 0;
    for (const block of book.usergrades) {
      if (!users.has(block.userid)) continue;
      for (const item of block.gradeitems) {
        if (item.itemnumber !== number || item.outcomeid || item.itemtype !== 'mod') continue;
        if (
          item.cmid !== spec.cmid &&
          !(item.itemmodule === spec.mod && item.iteminstance === spec.instance)
        )
          continue;
        if (
          item.cmid !== spec.cmid ||
          item.itemmodule !== spec.mod ||
          item.iteminstance !== spec.instance
        )
          throw Error();
        if (
          [item.gradeishidden, item.gradehiddenbydate, item.gradeneedsupdate].some(
            (flag) => flag !== false && flag !== 0,
          )
        )
          throw Error();
      }
    }
    grade = gradeSummary(book.usergrades, users, spec, spec.instance, number);
  } catch {
    issues.add('Nota del libro sin verificar');
  }
  return {
    readAt: new Date().toISOString(),
    counts,
    method,
    grade,
    pending: null,
    ...(forum
      ? { due: meta.duedate ?? null }
      : { open: meta.timeopen ?? null, close: meta.timeclose ?? null, manual }),
  };
}

export async function readCourseEvidence({ courseId, read, identify, isCurrent, review }) {
  if (!id(courseId))
    return { ...unavailable('insumo-pendiente', 'Se requiere un curso vinculado'), activities: [] };
  const session = courseService(read, courseId, isCurrent);
  const { call, check } = session;
  let modules;
  try {
    modules = discover(await call('core_course_get_contents', { courseid: courseId }));
  } catch {
    check();
    return {
      courseId,
      ...unavailable('error-servicio', 'Contenido del curso incompleto o ambiguo'),
      activities: [],
    };
  }
  return readDiscovered({ courseId, modules, session, identify, review });
}

export async function readDiscovered({ courseId, modules, session, identify, review }) {
  const { call, check } = session;
  const reader = readerFromService(call);
  const guardedReview =
    review &&
    (async (key) => {
      check();
      const result = await review(key);
      check();
      return result;
    });
  const activities = [];
  for (const spec of modules) {
    const key = {
      courseId,
      kind: spec.kind,
      instance: spec.instance,
      cmid: spec.cmid,
      unit: spec.unit,
    };
    if (spec.hidden) {
      activities.push({ ...key, ...unavailable('fuera-de-cobertura', 'Actividad no visible') });
      continue;
    }
    const issues = new Set();
    if (spec.restricted) issues.add('Visibilidad condicionada');
    let result;
    try {
      if (spec.kind === 'tarea')
        result = await taskEvidence(reader, courseId, spec, identify, issues);
      else {
        const forum = spec.kind === 'foro';
        const response = await call(
          forum ? 'mod_forum_get_forums_by_courses' : 'mod_quiz_get_quizzes_by_courses',
          { 'courseids[0]': courseId },
        );
        result = await aggregate(
          call,
          courseId,
          spec,
          forum ? response : response.quizzes,
          guardedReview,
          issues,
        );
      }
    } catch {
      result = unavailable('error-servicio', 'Lectura de la actividad no verificable');
    }
    check();
    activities.push({
      ...key,
      status: issues.size ? 'parcial' : 'disponible',
      issues: [...issues],
      ...result,
    });
  }
  check();
  return {
    courseId,
    status: !activities.length
      ? 'fuera-de-cobertura'
      : activities.some((a) => a.status !== 'disponible')
        ? 'parcial'
        : 'disponible',
    activities,
  };
}
