// Ninguna solicitud sale del proceso. MoodleReader recibe exclusivamente este transporte.
import assert from 'node:assert/strict';
import { courseService } from '../../preview/functions/moodle/course-service.mjs';
import {
  moodleReader,
  moodleService,
  readerFromService,
} from '../../preview/functions/moodle/reader.mjs';

const programs = ['DEM1', 'DEM2', 'DEM3', 'DEM4', 'DEM5'];
export const size = (id) =>
  id % 150 === 0 ? 510 : id % 25 === 0 ? 180 : [18, 35, 60][(id - 1) % 3];
export const modality = (id) => (id % 2 ? 'Virtual' : 'Presencial');
export const program = (id) => programs[(id - 1) % programs.length];
export const group = (id) => '27-2 ' + program(id) + ' G' + id;
const name = (id) => 'Asignatura ficticia ' + id;
const title = (id) => id + '. ' + name(id) + ' 27-2';

export function sample(count, units, extended) {
  const rows = Array.from({ length: count }, (_, i) => {
    const id = i + 1;
    return {
      fila: id + 1,
      numero: String(id) + '.',
      materia: name(id),
      grupo: group(id),
      carrera: program(id),
      modalidad: modality(id),
      comparte: id % 9 === 0 ? group(id) + ' B' : '',
      cicloOrigen: '27-2',
      docente: 'Docente ficticio ' + (i % 17),
    };
  });
  const courses = rows.map((_, i) => ({ id: i + 1, fullname: title(i + 1) }));
  const calls = { catalog: 0, snapshot: 0, synthetic: 0, services: {}, responseBytes: 0 };
  const control = { fail: false, partial: false, hold: null };
  const assignments = (id) =>
    Array.from({ length: units }, (_, i) => ({
      id: id * 100 + i + 1,
      cmid: id * 100 + i + 1 + 100000,
      name: 'Actividad integradora Unidad ' + (i + 1),
      teamsubmission: 0,
      nosubmissions: 0,
      blindmarking: 0,
      grade: 10,
    }));
  const people = (id, fn) => Array.from({ length: size(id) }, (_, i) => fn(i + 1));
  const transport = async (_url, { body }) => {
    const service = body.get('wsfunction');
    calls.services[service] = (calls.services[service] ?? 0) + 1;
    const activity = Number(body.get('assignmentids[0]') ?? body.get('assignid'));
    const id = Number(
      body.get('courseids[0]') ?? body.get('courseid') ?? Math.floor(activity / 100),
    );
    const respond = (value) => {
      const json = JSON.stringify(value);
      calls.responseBytes += Buffer.byteLength(json);
      return new Response(json);
    };
    switch (service) {
      case 'core_course_search_courses':
        return respond({ courses, total: courses.length });
      case 'core_webservice_get_site_info':
        return respond({ userid: 900, version: 'demo', functions: [] });
      case 'mod_assign_get_assignments':
        return respond({
          courses: [{ id, fullname: title(id), assignments: assignments(id) }],
          warnings:
            control.partial && id === 1
              ? [{ warningcode: '1', item: 'module', itemid: 999999 }]
              : [],
        });
      case 'core_enrol_get_enrolled_users':
        return respond(people(id, (user) => ({ id: user, username: 'tup' + (id * 1000 + user) })));
      case 'mod_assign_get_submissions':
        return respond({
          assignments: [
            {
              assignmentid: activity,
              submissions: people(id, (userid) => ({
                userid,
                status: 'submitted',
                attemptnumber: 0,
              })),
            },
          ],
        });
      case 'mod_assign_get_grades':
        return respond({
          assignments: [
            {
              assignmentid: activity,
              grades: people(id, (userid) => ({ userid, grade: 8, attemptnumber: 0 })).filter(
                (row) => row.userid % 2 === 0,
              ),
            },
          ],
        });
      case 'mod_assign_list_participants':
        return respond(
          people(id, (user) => ({
            id: user,
            submitted: true,
            submissionstatus: 'submitted',
            requiregrading: user % 2 === 1,
          })),
        );
      case 'gradereport_user_get_grade_items':
        return respond({
          usergrades: people(id, (userid) => ({
            userid,
            courseid: id,
            gradeitems: assignments(id).map((a) => ({
              itemtype: 'mod',
              itemmodule: 'assign',
              iteminstance: a.id,
              cmid: a.cmid,
              itemnumber: 0,
              gradeishidden: false,
              gradehiddenbydate: false,
              gradeneedsupdate: false,
              graderaw: userid === 1 ? 0 : 8,
            })),
          })),
        });
      default:
        throw Error('Servicio no simulado: ' + service);
    }
  };
  function requestReader(coherent = false) {
    let base = moodleReader('demo', transport);
    let session;
    return {
      searchCourses: base.searchCourses,
      async catalog(link) {
        calls.catalog++;
        if (coherent && !session) {
          // Los datos del transporte ficticio son fijos durante esta petición del gateway.
          const partial = control.partial;
          session = courseService(
            moodleService('demo', transport),
            link.courseId,
            () => control.partial === partial,
          );
          base = readerFromService(session.call);
        }
        const catalog = await base.catalog(link);
        const id = link.courseId;
        // Estos adaptadores adicionales miden espacio y transporte de filas, no criterios académicos.
        if (extended)
          for (let unit = 1; unit <= units; unit++) {
            for (const [offset, label] of [
              [20, 'Foro'],
              [40, 'Examen'],
            ]) {
              catalog.activities.push({
                id: id * 100 + offset + unit,
                name: label + ' ficticio Unidad ' + unit,
                supported: true,
              });
            }
          }
        return catalog;
      },
      async snapshot(activity, link, ...params) {
        calls.snapshot++;
        if (control.fail) throw Error('Lectura ficticia interrumpida');
        if (control.hold) await control.hold();
        if (activity % 100 <= units) {
          const result = await base.snapshot(activity, link, ...params);
          session?.check();
          return result;
        }
        assert.ok(extended);
        calls.synthetic++;
        return {
          courseId: link.courseId,
          activity: { id: activity },
          readAt: new Date().toISOString(),
          students: people(link.courseId, (user) => ({
            registration: 'TUP' + (link.courseId * 1000 + user),
            state: 'revisar',
          })),
        };
      },
    };
  }
  return { rows, reader: requestReader(), requestReader, control, calls };
}
