// M10.4b. Ensayo sin transporte predeterminado, credenciales, archivos ni ruta HTTP.
import { courseReference } from '../../../preview/functions/moodle/course-match.mjs';
import { discover, matchCourses, readerFromService } from './moodle.mjs';

const search = 'core_course_search_courses';
const active = 'core_enrol_get_enrolled_users';
const contents = 'core_course_get_contents';
const participants = 'mod_assign_list_participants';
const allowed = ['core_webservice_get_site_info', search, active, contents, participants];
const validId = (id) => Number.isSafeInteger(id) && id > 0;
const limit = 100;
const cycle = 'p02';

function requireEvidence(condition) {
  if (!condition) throw Error('Cobertura sin acreditar');
}

function enrollmentOptions(courseid, offset) {
  const params = { courseid: String(courseid) };
  const options = {
    onlyactive: '1',
    userfields: 'id,username,roles',
    limitfrom: String(offset),
    limitnumber: String(limit),
    sortby: 'id',
    sortdirection: 'ASC',
  };
  Object.entries(options).forEach(([key, value], i) => {
    params['options[' + i + '][name]'] = key;
    params['options[' + i + '][value]'] = value;
  });
  return params;
}

// Ambos métodos devuelven listas sin total. Ni una lista corta ni una coincidencia
// de cantidades demuestra visibilidad. Exigimos otra referencia ficticia por identidad.
async function contrast(reference, load, ordered) {
  const expected = new Map(reference.map((r) => [r.id, r]));
  requireEvidence(expected.size === reference.length && expected.size > 0);
  const seen = new Set();
  const accounts = new Set();
  let prior = 0;
  for (const offset of [0, limit]) {
    const rows = await load(offset);
    requireEvidence(Array.isArray(rows) && rows.length <= limit && rows.length > 0);
    for (const row of rows) {
      const other = expected.get(row.id);
      requireEvidence(validId(row.id) && other && !seen.has(row.id));
      if (ordered) {
        requireEvidence(
          row.id > prior &&
            typeof row.username === 'string' &&
            row.username.trim() &&
            row.username === other.username &&
            !accounts.has(row.username) &&
            validId(other.roleid) &&
            row.roles?.length === 1 &&
            row.roles[0].roleid === other.roleid,
        );
        accounts.add(row.username);
        prior = row.id;
      }
      seen.add(row.id);
    }
    if (rows.length < limit) {
      requireEvidence(seen.size === expected.size);
      return seen;
    }
  }
  // La reserva también se llenó. Falta demostrar el final.
  requireEvidence(false);
}

export async function rehearse(plan, simulate, current, now = Date.now) {
  const trace = [];
  let extra = false;
  let reason = 'alcance';
  const result = () => ({ trace, calls: trace.length, remaining: 14 - trace.length, extra });
  try {
    const { samples, identity, reserve, allowTransientFields, site } = structuredClone(plan);
    const start = now();
    const check = () => {
      const elapsed = now() - start;
      requireEvidence(elapsed >= 0 && elapsed < 7200000 && current() === true);
    };
    requireEvidence(/^https:\/\/[\w.-]+\.invalid$/.test(site) && validId(identity));
    requireEvidence(samples.length === 3 && new Set(samples.map((s) => s.row)).size === 3);
    const queries = samples.map((s) => {
      requireEvidence(validId(s.row) && typeof s.numero === 'string' && /^\d+\.?$/.test(s.numero));
      return courseReference(cycle, s);
    });
    requireEvidence(new Set(queries).size === 3);
    let sample;
    const requested = new Set();
    const read = async (method, params) => {
      reason = 'vigencia';
      check();
      reason = 'cuota';
      requireEvidence(allowed.includes(method) && trace.length < 14);
      const key = method + '/' + sample?.row;
      if (requested.has(key)) {
        requireEvidence(
          [active, search, participants].includes(method) &&
            !extra &&
            reserve?.method === method &&
            reserve.row === sample.row &&
            sample.stableOrder === true,
        );
        extra = true;
      }
      // Contabilizar incluso una denegación. No retener parámetros ni errores del transporte.
      requested.add(key);
      trace.push(method);
      reason = 'servicio';
      const response = await simulate(method, params);
      requireEvidence(
        response &&
          !response.errorcode &&
          !response.exception &&
          (response.warnings === undefined ||
            (Array.isArray(response.warnings) && !response.warnings.length)),
      );
      reason = 'vigencia';
      check();
      reason = 'cobertura';
      if (method === participants) return response.map(({ id }) => ({ id }));
      return response;
    };
    const reader = readerFromService(read);
    const info = await reader.siteInfo();
    reason = 'permisos';
    requireEvidence(
      info.userid === identity &&
        info.siteurl === site &&
        /^4\.5\b/.test(info.release) &&
        allowed.every((method) => info.functions.some((f) => f.name === method)),
    );
    const catalog = new Map();
    const selected = [];
    for (const [i, query] of queries.entries()) {
      sample = samples[i];
      reason = 'permisos';
      requireEvidence(sample.permissions.search === true);
      const page = await reader.searchCourses(query, { secondPage: true });
      const [link] = matchCourses(cycle, [sample], page);
      requireEvidence(link.status === 'linked');
      selected.push(link.courseId);
      for (const course of page) {
        const known = catalog.get(course.id);
        requireEvidence(!known || known.fullname === course.fullname);
        catalog.set(course.id, course);
      }
    }
    const links = matchCourses(cycle, samples, [...catalog.values()]);
    requireEvidence(links.every((l, i) => l.status === 'linked' && l.courseId === selected[i]));
    const rosters = [];
    for (const [i, id] of selected.entries()) {
      sample = samples[i];
      reason = 'permisos';
      const p = sample.permissions;
      requireEvidence(p.reviewActive === true && p.allGroups === true && p.visibleUsers === true);
      rosters.push(
        await contrast(
          sample.enrolled,
          (offset) => read(active, enrollmentOptions(id, offset)),
          true,
        ),
      );
    }
    const tasks = [];
    for (const [i, id] of selected.entries()) {
      sample = samples[i];
      reason = 'permisos';
      requireEvidence(sample.permissions.contents === true);
      const sections = await read(contents, {
        courseid: String(id),
        'options[0][name]': 'excludecontents',
        'options[0][value]': '1',
      });
      const assignments = discover(sections).filter((m) => m.kind === 'tarea');
      requireEvidence(assignments.every((m) => m.unit));
      const matches = assignments.filter((m) => m.unit === '1');
      const task = matches[0];
      requireEvidence(
        matches.length === 1 &&
          !task.hidden &&
          !task.restricted &&
          !tasks.some((t) => t.instance === task.instance || t.cmid === task.cmid),
      );
      tasks.push(task);
    }
    reason = 'privacidad';
    requireEvidence(allowTransientFields === true);
    for (const [i, task] of tasks.entries()) {
      sample = samples[i];
      reason = 'permisos';
      requireEvidence(
        sample.permissions.viewAssignment === true && sample.permissions.viewGrades === true,
      );
      const visible = await contrast(
        sample.visible,
        (offset) => reader.participants(task.instance, offset, limit),
        false,
      );
      requireEvidence([...visible].every((id) => rosters[i].has(id)));
    }
    return { ...result(), status: 'simulada' };
  } catch {
    return { ...result(), status: 'detenida', reason };
  }
}
