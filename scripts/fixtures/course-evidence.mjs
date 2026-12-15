// Transporte sintético. Los tres módulos comparten la instancia en cada unidad.
import { moodleService } from '../../preview/functions/moodle/reader.mjs';

export function courseFixture({ courseId = 17, units = 1, students = 3, threads = 1 } = {}) {
  const list = (n, make) => Array.from({ length: n }, (_, i) => make(i + 1));
  const sections = list(units, (unit) => ({
    name: 'Unidad ' + unit,
    modules: ['assign', 'forum', 'quiz'].map((modname, i) => ({
      id: unit * 10 + i,
      modname,
      instance: unit,
      name: 'Actividad ' + modname,
      uservisible: true,
    })),
  }));
  const service = {
    core_course_get_contents: sections,
    core_webservice_get_site_info: { userid: 9000, version: 'demo' },
    core_enrol_get_enrolled_users: list(students, (id) => ({ id, username: 'tup' + id })),
    mod_assign_get_assignments: {
      courses: [
        {
          id: courseId,
          fullname: 'Curso ' + courseId,
          assignments: list(units, (id) => ({
            id,
            cmid: id * 10,
            name: 'Tarea ' + id,
            teamsubmission: 0,
            nosubmissions: 0,
            blindmarking: 0,
            grade: 10,
            duedate: 0,
          })),
        },
      ],
    },
    mod_assign_get_submissions: (p) => ({
      assignments: [
        {
          assignmentid: +p['assignmentids[0]'],
          submissions: [
            { userid: 1, status: 'submitted', attemptnumber: 0 },
            ...list(students, (userid) => ({
              userid,
              status: userid === 3 ? 'draft' : 'submitted',
              attemptnumber: userid === 1 ? 1 : 0,
            })),
          ],
        },
      ],
    }),
    mod_assign_get_grades: (p) => ({
      assignments: [
        {
          assignmentid: +p['assignmentids[0]'],
          grades: [
            { userid: 1, grade: 8, attemptnumber: 0 },
            { userid: 2, grade: 0, attemptnumber: 0 },
          ],
        },
      ],
    }),
    mod_assign_list_participants: list(students, (id) => ({
      id,
      submitted: id !== 3,
      submissionstatus: id === 3 ? 'draft' : 'submitted',
      requiregrading: id !== 2,
    })),
    mod_forum_get_forums_by_courses: list(units, (id) => ({
      course: courseId,
      id,
      cmid: 10 * id + 1,
      grade_forum: 10,
      assessed: 0,
      numdiscussions: threads,
      duedate: 0,
    })),
    mod_forum_get_forum_discussions: (p) => ({
      discussions: list(threads, (n) => ({ discussion: n, id: n * 10, numreplies: 1 })).slice(
        p.page * p.perpage,
        (Number(p.page) + 1) * p.perpage,
      ),
    }),
    mod_forum_get_discussion_posts: (p) => ({
      posts: [0, 1].map((i) => ({
        discussionid: +p.discussionid,
        id: p.discussionid * 10 + i,
        parentid: i ? p.discussionid * 10 : 0,
        author: { id: 1 },
      })),
    }),
    mod_quiz_get_quizzes_by_courses: {
      quizzes: list(units, (id) => ({
        course: courseId,
        id,
        coursemodule: id * 10 + 2,
        grademethod: 1,
        timeopen: 0,
        timeclose: 0,
      })),
    },
    mod_quiz_get_user_attempts: (p) => ({
      attempts: ['finished', 'finished', 'inprogress', 'finished'].map((state, i) => ({
        quiz: +p.quizid,
        userid: +p.userid,
        id: p.userid * 10 + i,
        attempt: i + 1,
        state,
        preview: i === 3 ? 1 : 0,
      })),
    }),
    gradereport_user_get_grade_items: {
      usergrades: list(students, (userid) => ({
        courseid: courseId,
        userid,
        gradeitems: sections.flatMap((s) =>
          s.modules.map((m) => ({
            cmid: m.id,
            itemtype: 'mod',
            itemmodule: m.modname,
            iteminstance: m.instance,
            itemnumber: m.modname === 'forum' ? 1 : 0,
            graderaw: userid === 1 ? 0 : userid === 2 ? 8 : null,
            grademax: 10,
            gradeishidden: false,
            gradehiddenbydate: false,
            gradeneedsupdate: false,
          })),
        ),
      })),
    },
  };
  const calls = { methods: {}, bytes: 0, review: 0 };
  const read = moodleService('demo', async (_url, { body }) => {
    const p = Object.fromEntries(body);
    const fn = p.wsfunction;
    calls.methods[fn] = (calls.methods[fn] ?? 0) + 1;
    const handler = service[fn];
    if (!handler) throw Error('Servicio no simulado');
    const result = JSON.stringify(typeof handler === 'function' ? await handler(p) : handler);
    calls.bytes += Buffer.byteLength(result);
    return new Response(result);
  });
  const review = async (key) => {
    calls.review++;
    return { ...key, needsGrading: key.userid === 1 && key.attempt === 11 };
  };
  return {
    calls,
    service,
    options: {
      courseId,
      read,
      review,
      identify: (r) => 'alias-' + r.slice(3),
      isCurrent: () => true,
    },
  };
}
