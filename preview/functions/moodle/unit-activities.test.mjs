import test from 'node:test';
import assert from 'node:assert/strict';
import { courseFixture } from '../../../scripts/fixtures/course-evidence.mjs';
import { readCourseEvidence } from './course-evidence.mjs';
import { moodleReader } from './reader.mjs';
import { pilotPage } from './piloto.mjs';

function fixture(overrides = {}) {
  const modules = [
    { id: 51942, instance: 41, modname: 'forum' },
    { id: 51943, instance: 52, modname: 'quiz' },
  ];
  const service = {
    core_webservice_get_site_info: { userid: 8 },
    core_course_get_contents: [{ modules }],
    core_enrol_get_enrolled_users: [
      { id: 8, username: 'tup008' },
      { id: 10, username: 'tup001' },
      { id: 11, username: 'tup002' },
    ],
    mod_forum_get_forums_by_courses: [
      { id: 41, course: 4377, cmid: 51942, numdiscussions: 1, assessed: 0, grade_forum: 100 },
    ],
    mod_quiz_get_quizzes_by_courses: {
      quizzes: [{ id: 52, course: 4377, coursemodule: 51943, grade: 10 }],
    },
    mod_forum_get_forum_discussions: { discussions: [{ id: 1, discussion: 7, numreplies: 3 }] },
    mod_forum_get_discussion_posts: {
      posts: [1, 2, 3, 4].map((n) => ({
        id: n,
        discussionid: 7,
        parentid: n === 1 ? null : 1,
        author: { id: n === 4 ? 8 : 10 },
      })),
    },
    mod_quiz_get_user_attempts: (p) => ({
      attempts:
        p.userid === '10'
          ? ['finished', 'inprogress'].map((state, i) => ({
              id: 20 + i,
              userid: 10,
              quiz: 52,
              state,
              preview: 0,
            }))
          : [],
    }),
    gradereport_user_get_grade_items: {
      usergrades: [10, 11].map((userid, i) => ({
        userid,
        courseid: 4377,
        gradeitems: modules.map((m) => ({
          cmid: m.id,
          itemmodule: m.modname,
          itemtype: 'mod',
          iteminstance: m.instance,
          itemnumber: m.modname === 'forum' ? 1 : 0,
          graderaw: i ? null : 0,
          grademax: 10,
          gradeishidden: false,
        })),
      })),
    },
    ...overrides,
  };
  return moodleReader('ficticio', async (_url, { body }) => {
    const params = Object.fromEntries(body);
    const handler = service[params.wsfunction];
    if (!handler) return Response.json({ errorcode: 'accessexception' });
    return Response.json(typeof handler === 'function' ? handler(params) : handler);
  });
}

test('el tema y dos respuestas cuentan tres intervenciones del mismo estudiante; la cuenta técnica queda fuera', async () => {
  const data = await fixture().unitActivity('foro');
  assert.equal(data.instance, 41);
  assert.deepEqual(data.counts, { participants: 1, interventions: 3 });
  assert.deepEqual(data.grading, { whole: true, ratings: false });
  assert.equal(data.grades[0].count, 1);
  assert.equal(data.grades[0].mean, 0);
  assert.deepEqual(data.issues, []);
  assert.doesNotMatch(JSON.stringify(data), /tup001|username|author/i);
});
test('dos intentos en estados diferentes cuentan una persona', async () => {
  const data = await fixture().unitActivity('examen');
  assert.deepEqual(data.issues, []);
  assert.deepEqual(data.counts, {
    started: 1,
    attempts: 2,
    inprogress: 1,
    finished: 1,
    overdue: 0,
    abandoned: 0,
  });
  assert.equal(data.grades[0].mean, 0);
});
test('página parcial y publicación sin autor conservan las notas y no producen un cero', async () => {
  for (const posts of [
    [],
    [{ id: 1, discussionid: 7 }],
    [
      { id: 1, discussionid: 7, author: { id: 10 } },
      { id: 2, discussionid: 7 },
      { id: 3, discussionid: 7 },
      { id: 4, discussionid: 7 },
    ],
  ]) {
    const data = await fixture({ mod_forum_get_discussion_posts: { posts } }).unitActivity('foro');
    assert.equal(data.counts, null);
    assert.equal(data.grades[0].count, 1);
    assert.match(pilotPage(data, 'foro'), /Por confirmar/);
  }
});
test('acceso denegado a los intentos de un alumno impide presentar totales parciales', async () => {
  const data = await fixture({
    mod_quiz_get_user_attempts: (p) =>
      p.userid === '11' ? { errorcode: 'accessexception' } : { attempts: [] },
  }).unitActivity('examen');
  assert.equal(data.counts, null);
  assert.ok(data.issues.some((x) => x.includes('mod_quiz_get_user_attempts')));
  assert.equal(data.grades.length, 1);
});
test('solo la lectura completa respalda cero intentos y un ID contradictorio impide mezclarlos', async () => {
  const data = await fixture({ mod_quiz_get_user_attempts: { attempts: [] } }).unitActivity(
    'examen',
  );
  assert.equal(data.counts.started, 0);
  const conflict = await fixture({
    core_course_get_contents: [{ modules: [{ id: 51943, modname: 'quiz', instance: 999 }] }],
  }).unitActivity('examen');
  assert.equal(conflict.instance, null);
  assert.equal(conflict.counts, null);
  assert.deepEqual(conflict.grades, []);
});
test('si el libro omite el examen, compara la calificación final que el examen permite ver', async () => {
  const data = await fixture({
    gradereport_user_get_grade_items: { usergrades: [] },
    mod_quiz_get_user_best_grade: (p) =>
      p.userid === '10' ? { hasgrade: true, grade: 0 } : { hasgrade: false },
  }).unitActivity('examen');
  assert.deepEqual(data.grades, [
    { source: 'quiz', itemnumber: 0, count: 1, mean: 0, maximum: 10 },
  ]);
  assert.equal(data.counts.finished, 1);
});

test('las identidades de participación y notas se reúnen solo dentro del servidor', async () => {
  const people = new Set();
  const unit = await fixture().unitActivity('foro', (ids) => {
    for (const id of ids) people.add(id);
  });
  assert.ok(people.has(10));
  assert.ok(!people.has(8));
  assert.equal(unit.counts.interventions, 3);
  assert.equal(Object.hasOwn(unit, 'people'), false);
});

test('M10.3 · siete unidades, tres módulos homónimos por unidad y pares individuales solo en tareas', async () => {
  const { options, calls } = courseFixture({ units: 7 });
  const data = await readCourseEvidence(options);
  assert.equal(data.status, 'disponible');
  assert.equal(data.activities.length, 21);
  for (const [i, a] of data.activities.entries()) {
    assert.equal(a.courseId, 17);
    assert.equal(a.kind, ['tarea', 'foro', 'examen'][i % 3]);
    assert.equal(a.unit, String(1 + Math.floor(i / 3)));
    assert.equal(a.instance, Number(a.unit));
    if (a.kind !== 'tarea') {
      assert.equal(a.pending, null);
      assert.ok(!Object.hasOwn(a, 'pairs'));
      assert.equal(a.grade.count, 2);
      assert.equal(a.grade.mean, 4);
    }
  }
  assert.doesNotMatch(JSON.stringify(data), /tup\d|username|userid|author/i);
  assert.equal(calls.methods.gradereport_user_get_grade_items, 1);
  assert.equal(calls.methods.mod_assign_list_participants, 7);
  assert.equal(calls.methods.mod_quiz_get_user_attempts, 21);
  const other = await readCourseEvidence(courseFixture({ courseId: 18 }).options);
  assert.equal(other.activities[0].courseId, 18);
});

test('M10.3 · la misma evidencia se conserva con y sin reutilización, incluidas restricciones y reentrega', async () => {
  const run = async (coherent) => {
    const { options, service } = courseFixture({ units: 2 });
    if (!coherent) delete options.isCurrent;
    service.mod_assign_get_assignments.warnings = [
      { warningcode: '1', item: 'module', itemid: 55 },
    ];
    const data = await readCourseEvidence(options);
    return data.activities.map(({ readAt, ...rest }) => rest);
  };
  const before = await run(false);
  assert.deepEqual(await run(true), before);
  assert.equal(before[0].status, 'parcial');
  assert.deepEqual(before[0].issues, ['Catálogo parcial']);
  assert.equal(before[0].expected, null);
  assert.deepEqual(before[0].pairs, [
    { student: 'alias-1', state: 'pendientes', received: true, bookGrade: 0 },
    { student: 'alias-2', state: 'calificadas', received: true, bookGrade: 8 },
    { student: 'alias-3', state: 'borradores', received: false, bookGrade: undefined },
  ]);
});

test('M10.3 · sin ciclo vinculado, sin unidad inequívoca, sección oculta y fallo del catálogo', async () => {
  assert.equal((await readCourseEvidence({})).status, 'insumo-pendiente');
  const { options, service, calls } = courseFixture();
  const section = service.core_course_get_contents[0];
  section.name = 'Semana 7';
  section.modules[1].name = 'Unidad 1 y Unidad 2';
  section.modules[2].uservisible = false;
  const result = await readCourseEvidence(options);
  assert.ok(result.activities.every((a) => a.unit === null));
  assert.equal(result.activities[2].status, 'fuera-de-cobertura');
  assert.equal(calls.methods.mod_quiz_get_user_attempts, undefined);
  section.modules.push(section.modules[0]);
  assert.equal((await readCourseEvidence(options)).status, 'error-servicio');
  service.core_course_get_contents = { errorcode: 'accessexception' };
  assert.deepEqual((await readCourseEvidence(options)).activities, []);
});

test('M10.3 · foro con dos páginas, grupos, réplicas y una sola persona visible', async () => {
  const { options, calls, service } = courseFixture({ threads: 51 });
  service.mod_forum_get_forums_by_courses[0].groupmode = 1;
  const forum = (await readCourseEvidence(options)).activities[1];
  assert.equal(calls.methods.mod_forum_get_forum_discussions, 2);
  assert.equal(forum.status, 'parcial');
  assert.deepEqual(forum.counts, {
    discussions: 51,
    interventions: 102,
    participants: 1,
    replies: 51,
  });
  assert.deepEqual(forum.method, { whole: true, ratings: false });
  assert.equal(forum.due, 0);
  assert.equal(forum.pending, null);
  assert.equal(forum.grade.itemnumber, 1);
});

test('M10.3 · página repetida, incompleta o mensaje restringido conservan la nota global por separado', async () => {
  for (const mode of ['duplicada', 'truncada', 'restringida']) {
    const { options, service } = courseFixture({ threads: 51 });
    const page = service.mod_forum_get_forum_discussions;
    if (mode === 'restringida')
      service.mod_forum_get_discussion_posts = { errorcode: 'nopermissions' };
    else
      service.mod_forum_get_forum_discussions = (p) =>
        p.page === '0'
          ? page(p)
          : mode === 'duplicada'
            ? page({ ...p, page: 0 })
            : { discussions: [] };
    const forum = (await readCourseEvidence(options)).activities[1];
    assert.equal(forum.counts, null);
    assert.equal(forum.status, 'parcial');
    assert.equal(forum.grade.count, 2);
    assert.equal(forum.pending, null);
  }
});

test('M10.3 · solo valoraciones, ninguna discusión visible y funciones restringidas no acreditan ausencias', async () => {
  const { options, service } = courseFixture({ threads: 0 });
  Object.assign(service.mod_forum_get_forums_by_courses[0], { grade_forum: 0, assessed: 1 });
  const forum = (await readCourseEvidence(options)).activities[1];
  assert.equal(forum.counts.interventions, 0);
  assert.equal(forum.grade, null);
  assert.equal(forum.pending, null);
  assert.equal(forum.method.ratings, true);
  assert.equal(forum.status, 'parcial');
});

test('M10.3 · intentos repetidos y manuales sin inferir el intento elegido a partir de la nota final', async () => {
  const { options, service, calls } = courseFixture();
  service.mod_quiz_get_quizzes_by_courses.quizzes[0].grademethod = 2;
  const quiz = (await readCourseEvidence(options)).activities[2];
  assert.deepEqual(quiz.counts, {
    started: 3,
    attempts: 9,
    inprogress: 3,
    finished: 6,
    overdue: 0,
    abandoned: 0,
  });
  assert.equal(calls.review, 6);
  assert.equal(quiz.manual, 1);
  assert.equal(quiz.method, 'promedio');
  assert.equal(quiz.pending, null);
  assert.equal(quiz.grade.itemnumber, 0);
  assert.equal(quiz.grade.mean, 4);
  assert.ok(!Object.hasOwn(quiz, 'selectedAttempt'));
  delete options.review;
  const incomplete = (await readCourseEvidence(options)).activities[2];
  assert.equal(incomplete.status, 'parcial');
  assert.equal(incomplete.manual, null);
  assert.deepEqual(incomplete.grade, quiz.grade);
});

test('M10.3 · intento duplicado, ajeno o sin acreditar la previsualización no produce un total falso', async () => {
  for (const change of [{ attempt: 1 }, { id: 11 }, { quiz: 8 }, { preview: undefined }]) {
    const { options, service } = courseFixture();
    const original = service.mod_quiz_get_user_attempts;
    service.mod_quiz_get_user_attempts = (p) => {
      const result = original(p);
      Object.assign(result.attempts[1], change);
      return result;
    };
    const quiz = (await readCourseEvidence(options)).activities[2];
    assert.equal(quiz.counts, null);
    assert.equal(quiz.grade.count, 2);
    assert.equal(quiz.manual, null);
    assert.equal(quiz.status, 'parcial');
  }
});

test('M10.3 · nota oculta, fallo de una actividad y pérdida de vigencia', async () => {
  const { options, service } = courseFixture();
  service.gradereport_user_get_grade_items.usergrades[0].gradeitems[2].gradeishidden = true;
  service.mod_assign_get_submissions = { errorcode: 'accessexception' };
  const data = await readCourseEvidence(options);
  assert.equal(data.activities[0].status, 'error-servicio');
  assert.equal(data.activities[1].grade.mean, 4);
  assert.equal(data.activities[2].grade, null);
  assert.equal(data.activities[2].counts.finished, 6);
  let current = true;
  options.isCurrent = () => current;
  options.review = async (key) => {
    current = false;
    return { ...key, needsGrading: true };
  };
  await assert.rejects(readCourseEvidence(options), /vigente/);
});

test('M10.3 · entrega visible sin estado, libro ausente y actividad sin fecha', async () => {
  const { options, service } = courseFixture();
  delete service.mod_assign_get_assignments.courses[0].assignments[0].duedate;
  service.mod_assign_list_participants = { errorcode: 'nopermissions' };
  service.gradereport_user_get_grade_items = { errorcode: 'nopermissions' };
  const task = (await readCourseEvidence(options)).activities[0];
  assert.equal(task.status, 'parcial');
  assert.equal(task.pairs.filter((row) => row.received).length, 2);
  assert.equal(task.pairs[0].state, 'revisar');
  assert.equal(task.pairs[0].bookGrade, undefined);
  assert.equal(task.expected, null);
});

test('M10.3 · un ítem de libro contradictorio no se mezcla con otra instancia', async () => {
  const { options, service } = courseFixture();
  const items = service.gradereport_user_get_grade_items.usergrades[0].gradeitems;
  items.push({ ...items[2], cmid: 1000 });
  const quiz = (await readCourseEvidence(options)).activities[2];
  assert.equal(quiz.grade, null);
  assert.equal(quiz.status, 'parcial');
  assert.equal(quiz.counts.finished, 6);
});
