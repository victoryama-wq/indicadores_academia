import test from 'node:test';
import assert from 'node:assert/strict';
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
  const unit = await fixture().unitActivity('foro', ids => {
    for (const id of ids) people.add(id);
  });
  assert.ok(people.has(10));
  assert.ok(!people.has(8));
  assert.equal(unit.counts.interventions, 3);
  assert.equal(Object.hasOwn(unit,'people'), false);
});
