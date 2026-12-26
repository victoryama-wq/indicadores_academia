import './audience/pilot-session.test.mjs';
import { courseReference } from '../../preview/functions/moodle/course-match.mjs';
import { reconcileOwnership } from './audience/coordination.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { courseService } from '../../preview/functions/moodle/course-service.mjs';
import { classify, moodleReader } from './reader.mjs';
import { cotejarCurso } from './cotejar-curso.mjs';
import { courseLinkRoutes, matchCourses } from './course-links.mjs';
import { pilotServer } from './pilot.mjs';

const users = Array.from({ length: 24 }, (_, i) => ({
  id: i + 1,
  email: 'tup' + String(i + 1).padStart(4, '0') + '@tecplayacar.edu.mx',
  fullname: 'Demo ' + (i + 1),
}));
const submissions = users
  .slice(0, 20)
  .map((u) => ({ userid: u.id, status: 'submitted', attemptnumber: 0 }));
const grades = users
  .slice(0, 18)
  .map((u) => ({ userid: u.id, grade: u.id === 1 ? '0.00000' : '8', attemptnumber: 0 }));
const id = 22041;
const selected = { courseId: 4455, fullname: '603. Fundamentos De Contabilidad 27-1' };
const activity = {
  id,
  cmid: 53765,
  name: 'Actividad Integradora | Unidad 1',
  teamsubmission: 0,
  nosubmissions: 0,
  blindmarking: 0,
  grade: 10,
};
const catalog = {
  courses: [
    { id: 4455, fullname: '603. Fundamentos De Contabilidad 27-1', assignments: [activity] },
  ],
  warnings: [],
};
const wrap = (field, rows) => ({
  assignments: [{ assignmentid: id, [field]: rows }],
  warnings: [],
});
const site = { userid: 900, version: '2025010100', release: 'Demo' };
const visible = (id, status = '') => ({
  id,
  submissionstatus: status,
  submitted: status === 'submitted',
});
const rows = users.map((u) => visible(u.id, u.id <= 20 ? 'submitted' : ''));
function evidence(userIds = users.map((u) => u.id)) {
  return {
    courseId: 4455,
    assignmentId: id,
    cmid: activity.cmid,
    serviceUserId: site.userid,
    version: site.version,
    userIds,
    verifiedAt: new Date(Date.now() - 60000).toISOString(),
    validUntil: new Date(Date.now() + 60000).toISOString(),
  };
}
function api(overrides = {}, readAudience) {
  const responses = {
    core_webservice_get_site_info: site,
    mod_assign_list_participants: rows,
    mod_assign_get_participant: { exception: 'denied' },
    mod_assign_get_assignments: catalog,
    core_enrol_get_enrolled_users: users,
    mod_assign_get_submissions: wrap('submissions', submissions),
    mod_assign_get_grades: wrap('grades', grades),
    ...overrides,
  };
  const calls = [];
  const request = async (url, options) => {
    assert.equal(new URL(url).pathname, '/webservice/rest/server.php');
    assert.equal(new URL(url).search, '');
    assert.equal(options.method, 'POST');
    const fn = options.body.get('wsfunction');
    assert.ok(Object.hasOwn(responses, fn));
    calls.push([fn, Object.fromEntries(options.body)]);
    const response = responses[fn];
    return Response.json(typeof response === 'function' ? response(options.body) : response);
  };
  const reader = moodleReader('ficticio', request, readAudience ? () => readAudience() : undefined);
  return { reader, calls, request };
}

test('Las fechas solo enriquecen sin entrega: normal, prórroga vigente, ajuste de grupo y sin fecha', async (t) => {
  const cut = new Date('2026-11-17T16:45:00Z');
  t.mock.timers.enable({ apis: ['Date'], now: cut });
  const due = cut.getTime() / 1000 - 3600;
  const groupDue = due + 86400;
  const extension = due + 7200;
  const fixture = api(
    {
      mod_assign_list_participants: rows.map((r) => ({ ...r, grantedextension: r.id === 22 })),
      mod_assign_get_participant: (params) => {
        assert.equal(params.get('assignid'), String(id));
        const user = Number(params.get('userid'));
        // Moodle ya resolvió el override del grupo del estudiante 23.
        return {
          ...visible(user),
          duedate: { 21: due, 23: groupDue, 24: 0 }[user],
          grantedextension: false,
          cutoffdate: due + 100000,
        };
      },
      mod_assign_get_user_flags: wrap('userflags', [{ userid: 22, extensionduedate: extension }]),
    },
    evidence,
  );
  const snap = await fixture.reader.snapshot(id, selected);
  assert.equal(snap.readAt, cut.toISOString());
  assert.deepEqual(
    snap.students.filter((r) => r.state === 'sin-entrega').map((r) => r.dueDate),
    [due, extension, groupDue, 0],
  );
  assert.deepEqual(
    fixture.calls.filter(([fn]) => fn === 'mod_assign_get_participant').map(([, p]) => +p.userid),
    [21, 23, 24],
  );
  assert.equal(fixture.calls.filter(([fn]) => fn === 'mod_assign_get_user_flags').length, 1);
  assert.equal(snap.students.filter((r) => r.state === 'calificadas').length, 18);
  assert.equal(snap.students.filter((r) => r.state === 'pendientes').length, 2);
});

test('Una consulta de prórrogas denegada mantiene al estudiante sin entrega y su atraso por confirmar', async () => {
  const due = 1794931200;
  const fixture = api(
    {
      mod_assign_get_participant: (params) => {
        const user = Number(params.get('userid'));
        return { ...visible(user), grantedextension: user === 22, duedate: due };
      },
      mod_assign_get_user_flags: {
        exception: 'webservice_access_exception',
        errorcode: 'nopermissions',
      },
    },
    evidence,
  );
  const snap = await fixture.reader.snapshot(id, selected);
  assert.deepEqual(
    snap.students
      .filter((row) => row.state === 'sin-entrega')
      .map((row) => [row.registration, row.dueDate]),
    [
      ['TUP0021', due],
      ['TUP0022', null],
      ['TUP0023', due],
      ['TUP0024', due],
    ],
  );
  assert.equal(fixture.calls.filter(([fn]) => fn === 'mod_assign_get_user_flags').length, 1);
});

test('Permiso denegado, ID ajeno, prórroga sin fecha y campos ausentes conservan las filas', async () => {
  const snap = await api(
    {
      mod_assign_get_participant: (params) => {
        const user = +params.get('userid');
        if (user === 21) return { exception: 'denied' };
        if (user === 22) return { ...visible(5), grantedextension: false, duedate: 12 };
        if (user === 23) return { ...visible(user), grantedextension: true, duedate: 12 };
        return { ...visible(user), grantedextension: false, gradingduedate: 100, cutoffdate: 300 };
      },
      mod_assign_get_user_flags: wrap('userflags', [{ userid: 21, extensionduedate: 90 }]),
    },
    evidence,
  ).reader.snapshot(id, selected);
  assert.deepEqual(
    snap.students.filter((r) => r.state === 'sin-entrega').map((r) => r.dueDate),
    [null, null, null, null],
  );
});

test('El diagnóstico separa la muestra visible del cotejo y respeta funciones ausentes', async () => {
  const fixture = api({ core_webservice_get_site_info: { ...site, functions: [] } });
  const result = await fixture.reader.probeDueDates(id, undefined, selected);
  assert.match(result.mode, /sin cotejo vigente/);
  assert.equal(result.assessed, 1);
  assert.equal(result.confirmed, 0);
  assert.deepEqual(
    result.functions.map(([, status]) => status),
    ['no', 'no'],
  );
  assert.ok(
    !fixture.calls.some(([fn]) =>
      ['mod_assign_get_participant', 'mod_assign_get_user_flags'].includes(fn),
    ),
  );
  assert.equal(JSON.stringify(result).includes('TUP'), false);
});

test('Un cotejo de curso completo usa el padrón activo y verifica cada identidad y estado de la tarea', async () => {
  const until = new Date(Date.now() + 60000).toISOString();
  const fixture = api({
    core_enrol_get_enrolled_users: [...users, { id: site.userid, username: 'TUP0900' }],
    mod_assign_list_participants: [...rows, visible(site.userid)],
  });
  const result = await cotejarCurso('ficticio', id, 24, until, selected.courseId, fixture.request);
  assert.deepEqual(
    result.evidence.userIds,
    users.map((u) => u.id),
  );
  assert.deepEqual(
    result.snapshot.students
      .filter((r) => r.state === 'sin-entrega')
      .map((r) => r.registration)
      .sort(),
    ['TUP0021', 'TUP0022', 'TUP0023', 'TUP0024'],
  );
  for (const response of [
    rows.slice(1),
    [...rows.slice(1), visible(47)],
    [...rows.slice(0, 23), visible(24, 'draft')],
  ]) {
    await assert.rejects(
      cotejarCurso(
        'ficticio',
        id,
        24,
        until,
        selected.courseId,
        api({ mod_assign_list_participants: response }).request,
      ),
      /Cotejo incompleto/,
    );
  }
  await assert.rejects(
    cotejarCurso('ficticio', id, 23, until, selected.courseId, fixture.request),
    /Cotejo incompleto/,
  );
});

test('Un alta en el curso invalida el cotejo completo aunque la tabla de la tarea no la muestre', async () => {
  const until = new Date(Date.now() + 60000).toISOString();
  const { evidence: saved } = await cotejarCurso(
    'ficticio',
    id,
    users.length,
    until,
    selected.courseId,
    api().request,
  );
  const { reader } = api(
    {
      core_enrol_get_enrolled_users: [...users, { id: 47, username: 'TUP0047' }],
    },
    () => saved,
  );
  const snapshot = await reader.snapshot(id, selected);
  assert.equal(snapshot.expectedCount, null);
  assert.equal(snapshot.students.filter((row) => row.state === 'sin-entrega').length, 0);
  assert.equal(snapshot.students.filter((row) => row.state === 'calificadas').length, 18);
});

test('El curso y la tarea usan sus propios identificadores y los totales salen de las filas individuales', async () => {
  const { reader, calls } = api({}, evidence);

  const result = await reader.snapshot(id, selected);
  assert.equal(result.activity.cmid, 53765);
  assert.equal(result.students.length, 24);
  assert.equal(result.identifiedCount, 24);
  assert.equal(result.expectedCount, 24);
  assert.deepEqual(
    ['calificadas', 'pendientes', 'sin-entrega'].map(
      (s) => result.students.filter((r) => r.state === s).length,
    ),
    [18, 2, 4],
  );
  assert.equal(result.students.find((r) => r.registration === 'TUP0001').state, 'calificadas');
  assert.equal(calls[0][1]['courseids[0]'], '4455');
  assert.equal(
    calls.find(([fn]) => fn === 'core_enrol_get_enrolled_users')[1]['options[0][name]'],
    'onlyactive',
  );
  assert.equal(
    calls.find(([fn]) => fn === 'mod_assign_get_submissions')[1]['assignmentids[0]'],
    String(id),
  );
  assert.equal(JSON.stringify(result).includes('tecplayacar.edu.mx'), false);
});
test('La matrícula de curso y la visibilidad técnica no prueban el alcance de la tarea', async () => {
  const result = await api().reader.snapshot(id, selected);
  assert.equal(result.identifiedCount, 24);
  assert.equal(result.expectedCount, null);
  assert.ok(result.scopeReason);
  assert.equal(result.students.length, 20);
  assert.equal(result.students.filter((row) => row.state === 'sin-entrega').length, 0);
  assert.equal(result.students.filter((row) => row.state === 'calificadas').length, 18);
});

test('Una población verificada de grupo excluye a los demás, incluso después de actualizar', async () => {
  let audience = evidence([1, 2]);
  const { reader } = api(
    {
      core_enrol_get_enrolled_users: users.slice(0, 3),
      mod_assign_list_participants: [visible(1, 'submitted'), visible(2)],
      mod_assign_get_submissions: wrap('submissions', submissions.slice(0, 1)),
      mod_assign_get_grades: wrap('grades', grades.slice(0, 1)),
    },
    () => audience,
  );
  const group = await reader.snapshot(id, selected);
  assert.equal(group.identifiedCount, 3);
  assert.equal(group.expectedCount, 2);
  assert.deepEqual(
    group.students.map((r) => [r.registration, r.state]),
    [
      ['TUP0001', 'calificadas'],
      ['TUP0002', 'sin-entrega'],
    ],
  );
  audience = evidence([3]);
  const conflicting = await reader.snapshot(id, selected);
  assert.equal(conflicting.expectedCount, null);
  assert.match(conflicting.scopeReason, /difieren/);
  assert.deepEqual(
    conflicting.students.map((r) => r.state),
    ['calificadas'],
  );
});

for (const present of [true, false]) {
  test(
    'Cuatro identidades sin entrega con la cuenta técnica ' + (present ? 'presente' : 'ausente'),
    async () => {
      const technical = { id: site.userid, username: 'tup00001', fullname: users[0].fullname };
      const { reader, calls } = api(
        {
          core_enrol_get_enrolled_users: [...users, technical],
          mod_assign_list_participants: present ? [...rows, visible(technical.id)] : rows,
        },
        evidence,
      );
      const snap = await reader.snapshot(id, selected);
      assert.equal(snap.identifiedCount, 24);
      assert.equal(snap.expectedCount, 24);
      assert.equal(snap.unidentified, 0);
      assert.deepEqual(
        snap.students
          .filter((s) => s.state === 'sin-entrega')
          .map((s) => s.registration)
          .sort(),
        ['TUP0021', 'TUP0022', 'TUP0023', 'TUP0024'],
      );
      assert.equal(snap.students.find((s) => s.registration === 'TUP0001').state, 'calificadas');
      assert.equal(
        snap.students.some((s) => s.registration === 'TUP00001'),
        false,
      );
      const params = calls.find(([fn]) => fn === 'mod_assign_list_participants')[1];
      assert.deepEqual(
        [params.assignid, params.groupid, params.filter, params.skip, params.limit],
        [String(id), '0', '', '0', '0'],
      );
    },
  );
}
test('Una lectura parcial o no autorizada conserva la evidencia directa y oculta faltantes', async () => {
  for (const partial of [
    rows.slice(1),
    [...rows.slice(1), visible(99)],
    [...rows, rows[0]],
    rows.map((r) => (r.id === 24 ? { id: 24, submitted: false } : r)),
    rows.map((r) => (r.id === 24 ? visible(24, 'draft') : r)),
    { exception: 'denied' },
  ]) {
    const snap = await api({ mod_assign_list_participants: partial }, evidence).reader.snapshot(
      id,
      selected,
    );
    assert.equal(snap.expectedCount, null);
    assert.ok(snap.scopeReason);
    assert.equal(snap.students.filter((s) => s.state === 'sin-entrega').length, 0);
    assert.equal(snap.students.filter((s) => s.state === 'calificadas').length, 18);
    assert.equal(snap.students.filter((s) => s.state === 'pendientes').length, 2);
  }
});
test('El cotejo está ligado a versión, cuenta, curso, módulo, tarea y vigencia', async () => {
  for (const change of [
    { version: 'otra' },
    { serviceUserId: 2 },
    { courseId: 2 },
    { cmid: 2 },
    { assignmentId: 2 },
    { validUntil: '2020-01-01T00:00:00Z' },
  ]) {
    const snap = await api({}, () => ({ ...evidence(), ...change })).reader.snapshot(id, selected);
    assert.equal(snap.expectedCount, null);
  }
});
test('Cada corte relee entregas, borradores y casos por revisar de los destinatarios', async () => {
  const liveRows = rows.map((row) => ({ ...row }));
  const liveSubmissions = [...submissions];
  const { reader } = api(
    {
      mod_assign_list_participants: liveRows,
      mod_assign_get_submissions: wrap('submissions', liveSubmissions),
    },
    evidence,
  );
  const initial = await reader.snapshot(id, selected);
  for (const [userId, status] of [
    [21, 'submitted'],
    [22, 'draft'],
    [23, 'reopened'],
  ]) {
    liveRows[userId - 1] = visible(userId, status);
    liveSubmissions.push({ userid: userId, status, attemptnumber: 1 });
  }
  const updated = await reader.snapshot(id, selected);
  assert.deepEqual(
    updated.students.filter((s) => s.state === 'sin-entrega').map((s) => s.registration),
    ['TUP0024'],
  );
  assert.equal(updated.students.filter((s) => s.state === 'pendientes').length, 3);
  assert.equal(updated.students.find((s) => s.registration === 'TUP0022').state, 'borradores');
  assert.equal(updated.students.find((s) => s.registration === 'TUP0023').state, 'revisar');
  assert.equal(initial.students.filter((s) => s.state === 'sin-entrega').length, 4);
});
test('Una identidad de servicio no verificable impide atribuir resultados académicos', async () => {
  await assert.rejects(
    api({ core_webservice_get_site_info: { version: site.version } }).reader.snapshot(id, selected),
    /incompletos/,
  );
});
test('Una nota de un intento previo no califica la nueva entrega y el borrador sigue separado', () => {
  const newer = [
    { userid: 1, attemptnumber: 1, status: 'submitted' },
    { userid: 2, attemptnumber: 1, status: 'draft' },
  ];
  const { students } = classify(
    users.slice(0, 2),
    [...submissions.slice(0, 2), ...newer],
    grades.slice(0, 1),
  );
  assert.deepEqual(
    students.map((r) => r.state),
    ['pendientes', 'borradores'],
  );
});
test('Una nota vacía o -1 no califica, una nota sin envío requiere revisión', () => {
  const marked = [' ', '-1', '8'].map((grade, i) => ({ userid: i + 1, attemptnumber: 0, grade }));
  assert.deepEqual(
    classify(users.slice(0, 3), submissions.slice(0, 2), marked).students.map((r) => r.state),
    ['pendientes', 'pendientes', 'revisar'],
  );
});
test('Cuenta las identidades fuera del patrón y rechaza matrículas duplicadas', () => {
  const teacher = { id: 998, email: 'docente@example.test' };
  assert.equal(classify([...users, teacher], [], []).unidentified, 1);
  assert.throws(() => classify([users[0], { ...users[0], id: 998 }], [], []));
});
test('Moodle puede devolver un aviso específico por falta de registros', async () => {
  const warning = (item) => [{ item, itemid: id, warningcode: '3' }];
  const { reader } = api(
    {
      mod_assign_list_participants: users.map((u) => visible(u.id)),
      mod_assign_get_grades: { assignments: [], warnings: warning('assignment') },
      mod_assign_get_submissions: { ...wrap('submissions', []), warnings: warning('module') },
    },
    evidence,
  );
  assert.equal(
    (await reader.snapshot(id, selected)).students.filter((r) => r.state === 'sin-entrega').length,
    24,
  );
});
test('Permisos insuficientes, excepciones y ausencia inexplicada del bloque interrumpen el indicador', async () => {
  for (const override of [
    {
      mod_assign_get_submissions: {
        assignments: [],
        warnings: [{ item: 'assignment', itemid: id, warningcode: '1' }],
      },
    },
    { mod_assign_get_grades: { assignments: [], warnings: [] } },
    { mod_assign_get_grades: wrap('grades', [{ userid: 1, attemptnumber: 0 }]) },
    { core_enrol_get_enrolled_users: { exception: 'accessexception', errorcode: 'denied' } },
  ])
    await assert.rejects(api(override).reader.snapshot(id, selected));
});
test('Únicamente permite tareas del curso confirmado y aptas para seguimiento individual', async () => {
  const bad = api();
  await assert.rejects(bad.reader.snapshot(53765, selected));
  assert.equal(bad.calls.length, 1);
  for (const variant of [{ teamsubmission: 1 }, { blindmarking: 1 }, { nosubmissions: 1 }]) {
    const restricted = api({
      mod_assign_get_assignments: {
        courses: [{ ...catalog.courses[0], assignments: [{ ...activity, ...variant }] }],
      },
    });
    await assert.rejects(restricted.reader.snapshot(id, selected));
    assert.equal(restricted.calls.length, 1);
  }
});
test('La API local protege los datos antes de contactar a Moodle', async (t) => {
  const { reader, calls } = api({
    core_course_search_courses: { total: 1, courses: catalog.courses },
  });
  const server = pilotServer(reader, 'clave-ficticia');
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const url =
    'http://127.0.0.1:' +
    server.address().port +
    '/api/moodle/vinculos/12345678-1111-4444-8888-123456789abc/p01/1';
  const options = { headers: { authorization: 'Bearer clave-ficticia' } };
  assert.equal((await fetch(url)).status, 401);
  assert.equal(
    (await fetch(url, { headers: { ...options.headers, origin: 'https://ejemplo.test' } })).status,
    403,
  );
  assert.equal((await fetch(url, { ...options, method: 'DELETE' })).status, 405);
  assert.equal(calls.length, 0);
  assert.equal((await fetch(url, options)).status, 409);
  const post = await fetch(url, {
    ...options,
    method: 'POST',
    body: JSON.stringify([{ row: 0, numero: '603.', materia: 'Fundamentos de Contabilidad' }]),
  });
  assert.equal(post.status, 200);
  assert.equal((await post.json())[0].courseId, 4455);
  assert.deepEqual(
    calls.map(([fn]) => fn),
    ['core_course_search_courses'],
  );
  assert.equal((await fetch(url + '/1/actividades', options)).status, 404);
  assert.equal(
    (await fetch(url.replace('/p01/', '/p02/') + '/4455/actividades', options)).status,
    409,
  );
  const ok = await fetch(url + '/4455/actividades', options);
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get('cache-control'), 'no-store');
  assert.equal((await ok.json()).courseId, 4455);
});

test('La vinculación exige el número, la materia y el ciclo final; una colisión nunca asigna el ID', () => {
  const offerings = [
    { row: 0, numero: '01.', materia: 'Historia' },
    { row: 1, numero: '1', materia: 'Historia' },
    { row: 2, numero: '2', materia: 'Geografía' },
    { row: 3, numero: '2.', materia: 'Geografía' },
    { row: 4, numero: '3', materia: 'Biología' },
    { row: 5, numero: '4', materia: 'Lógica' },
  ];
  const courses = [
    [51, '01. HISTORIA 27-1'],
    [52, '1 Historia 27-2'],
    [53, '2. Geografia 27-1'],
    [54, '3 Biología 27-1'],
    [55, '3. Biología 27-1'],
    [56, '4. Lógica formal 27-1'],
    [57, '4. Lógica 27-1 Grupo A'],
  ].map(([id, fullname]) => ({ id, fullname }));
  const links = matchCourses('p01', offerings, courses);
  assert.deepEqual(
    links.map((l) => l.status),
    ['linked', 'missing', 'missing', 'linked', 'linked', 'missing'],
  );
  assert.deepEqual(
    links.flatMap((l) => l.courseId ?? []),
    [51, 53, 54],
  );
  assert.equal(matchCourses('p02', offerings, courses)[1].courseId, 52);
});

test('Una clave académica de SPAI admite el título completo de Moodle sin ocultar colisiones', () => {
  const row = { row: 0, numero: '77.', materia: 'MAT01 - Álgebra lineal' };
  const course = { id: 13, fullname: '77. Algebra lineal 27-1' };
  const exact = { id: 14, fullname: '77. MAT01 - Álgebra lineal 27-1' };
  const match = (rows, courses) => matchCourses('p01', rows, courses);
  assert.equal(match([row], [course])[0].courseId, 13);
  assert.equal(match([row], [exact])[0].courseId, 14);
  assert.equal(match([row], [course, exact])[0].status, 'review');
  assert.deepEqual(
    match([row, { ...row, row: 1, materia: 'Álgebra lineal' }], [course]).map((r) => r.status),
    ['review', 'review'],
  );
  assert.equal(
    match([row], [{ ...course, fullname: '77. MAT02 - Álgebra lineal 27-1' }])[0].status,
    'missing',
  );
});

test('M10.4b · corregir el localizador exige comprobar de nuevo materia, ciclo y unicidad', () => {
  const original = Object.freeze({ row: 8, numero: '408.', materia: 'Seminario ficticio' });
  const corrected = Object.freeze({ ...original, numero: '408' });
  const current = Object.freeze({ id: 901, fullname: '408 Seminario ficticio 27-2' });
  const duplicate = { id: 902, fullname: '408 Seminario ficticio 27-2' };
  const other = { id: 903, fullname: '408 Otro seminario 27-2' };
  const match = (rows, courses) => matchCourses('p02', rows, courses);

  assert.equal(match([original], [current])[0].status, 'missing');
  const claims = match([corrected, { ...corrected, row: 9 }], [current]);
  assert.deepEqual(
    claims.map((r) => r.status),
    ['review', 'review'],
  );
  assert.ok(claims.every((r) => !Object.hasOwn(r, 'courseId')));
  for (const courses of [
    [current, duplicate],
    [duplicate, current],
  ]) {
    const [conflict] = match([corrected], courses);
    assert.equal(conflict.status, 'review');
    assert.ok(!Object.hasOwn(conflict, 'courseId'));
  }
  for (const candidate of [other, { ...current, fullname: '408 Seminario ficticio 27-1' }]) {
    const [mismatch] = match([corrected], [candidate]);
    assert.equal(mismatch.status, 'missing');
    assert.ok(!Object.hasOwn(mismatch, 'courseId'));
  }
  assert.equal(match([corrected], [other, current])[0].courseId, current.id);
  assert.equal(original.numero, '408.');
});

test('M10.4b · una nueva lectura sin el curso descarta el vínculo anterior y bloquea el detalle', async () => {
  const row = { row: 4, numero: '408', materia: 'Taller ficticio' };
  const course = { id: 901, fullname: '408 Taller ficticio 27-2' };
  let courses = [course];
  const fixture = api({
    core_course_search_courses: () => ({ total: courses.length, courses }),
  });
  const route = courseLinkRoutes(fixture.reader);
  const base = '/api/moodle/vinculos/12345678-1111-4444-8888-123456789abc/p02/';
  const json = (status, data) => ({ status, data });
  const load = (version) => {
    const req = Object.assign([Buffer.from(JSON.stringify([row]))], { method: 'POST' });
    return route(req, base + version, json);
  };
  const detail = (version) => route({ method: 'GET' }, base + version + '/901/actividades', json);
  const first = await load(1);
  assert.equal(first.data[0].courseId, 901);
  courses = [];
  const next = await load(2);
  assert.equal(next.data[0].status, 'missing');
  assert.ok(!Object.hasOwn(next.data[0], 'courseId'));
  assert.equal((await detail(1)).status, 409);
  assert.equal((await detail(2)).status, 404);
  assert.equal((await load(1)).status, 409);
  assert.deepEqual(
    fixture.calls.map(([fn]) => fn),
    ['core_course_search_courses', 'core_course_search_courses'],
  );
});

test('Una búsqueda incompleta o denegada no se presenta como catálogo vacío', async () => {
  const search = (response) =>
    api({ core_course_search_courses: response }).reader.searchCourses('27-1');
  assert.deepEqual(await search({ total: 0, courses: [] }), []);
  await assert.rejects(search({ total: 1, courses: [] }));
  await assert.rejects(search({ exception: 'webservice_access_exception' }));
});

test('Un reemplazo invalida la lectura anterior aunque falle la conexión; cada ciclo mantiene sus propios cursos', async (t) => {
  let offline = false;
  const fixture = api({
    core_course_search_courses: (params) => {
      if (offline) throw Error('Sin conexión');
      const cycle = params.get('criteriavalue');
      return {
        total: 1,
        courses: [{ id: cycle === '27-1' ? 91 : 92, fullname: '11. Curso ficticio ' + cycle }],
      };
    },
  });
  const server = pilotServer(fixture.reader, 'ficticia');
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const base =
    'http://127.0.0.1:' +
    server.address().port +
    '/api/moodle/vinculos/12345678-1111-4444-8888-123456789abc/';
  const headers = { authorization: 'Bearer ficticia' };
  const post = (path) =>
    fetch(base + path, {
      method: 'POST',
      headers,
      body: JSON.stringify([{ row: 0, numero: '11.', materia: 'Curso ficticio' }]),
    });
  assert.equal((await (await post('p01/1')).json())[0].courseId, 91);
  assert.equal((await (await post('p02/1')).json())[0].courseId, 92);
  offline = true;
  assert.equal((await post('p01/2')).status, 502);
  for (const path of ['p01/1/4455/actividades', 'p01/2/4455/actividades'])
    assert.equal((await fetch(base + path, { headers })).status, 409);
  assert.equal((await post('p01/1')).status, 409);
  assert.equal((await (await fetch(base + 'p02/1', { headers })).json())[0].courseId, 92);
});

test('El servidor verifica el nombre vigente, la pertenencia de la tarea y el permiso de entregas por curso', async () => {
  const second = { courseId: 7001, fullname: '710. Materia ficticia 27-2' };
  const fixture = api({
    mod_assign_get_assignments: {
      courses: [{ id: 7001, fullname: second.fullname, assignments: [{ ...activity, id: 7002 }] }],
    },
    mod_assign_get_submissions: {
      exception: 'required_capability_exception',
      errorcode: 'nopermissions',
    },
  });
  await assert.rejects(fixture.reader.snapshot(id, second), /Esta actividad/);
  assert.deepEqual(
    fixture.calls.map(([fn]) => fn),
    ['mod_assign_get_assignments'],
  );
  await assert.rejects(
    fixture.reader.catalog({ ...second, fullname: '710. Materia ficticia 27-1' }),
    /curso cambió/,
  );
  await assert.rejects(
    fixture.reader.snapshot(7002, second),
    /Curso localizado · acceso a entregas pendiente/,
  );
});

test('El catálogo distingue un módulo restringido de la denegación del curso', async () => {
  const denied = { item: 'module', itemid: 7212, warningcode: '1' };
  const readerFor = (assignments, warnings) =>
    api({
      mod_assign_get_assignments: { courses: [{ ...catalog.courses[0], assignments }], warnings },
    }).reader;
  const visible = await readerFor([activity], [denied]).catalog(selected);
  assert.equal(visible.hasRestrictedActivities, true);
  assert.deepEqual(
    visible.activities.map((a) => a.id),
    [id],
  );
  await assert.rejects(readerFor([], [denied]).catalog(selected), /mod\/assign:view/);
  await assert.rejects(
    readerFor([activity], [{ ...denied, itemid: activity.cmid }]).catalog(selected),
    /datos incompletos/,
  );
  await assert.rejects(
    readerFor([activity], [denied, { ...denied, item: 'course' }]).catalog(selected),
    /acceso a entregas pendiente$/,
  );
  assert.equal((await readerFor([], []).catalog(selected)).hasRestrictedActivities, false);
});

test('selecciona el cotejo por curso y tarea al alternar actividades y admite el formato anterior', async (t) => {
  const { mkdtemp, rm, writeFile } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { readEvidence, saveEvidence } = await import('./cotejos.mjs');
  const dir = await mkdtemp(join(tmpdir(), 'academia-cotejos-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const base = join(dir, 'cotejo.json');
  const read = (courseId, id) => readEvidence({ courseId, activity: { id } }, base);
  const a = { courseId: 101, assignmentId: 11, userIds: [1, 2] };
  const b = { courseId: 102, assignmentId: 12, userIds: [3] };
  const otraTarea = { courseId: 101, assignmentId: 13, userIds: [2] };
  await writeFile(base, JSON.stringify(a));
  assert.deepEqual(await read(101, 11), a);
  assert.equal(await read(102, 12), undefined);
  await Promise.all([saveEvidence(a, base), saveEvidence(b, base), saveEvidence(otraTarea, base)]);
  for (const expected of [a, otraTarea, a, b, a]) {
    assert.deepEqual(await read(expected.courseId, expected.assignmentId), expected);
  }
  assert.equal(await read(101, 12), undefined);
  const updated = { ...a, userIds: [1] };
  await saveEvidence(updated, base);
  assert.deepEqual(await read(101, 11), updated);
  assert.deepEqual(await read(102, 12), b);
  assert.deepEqual(await read(101, 13), otraTarea);
});

test('Reportes cruza por estudiante, curso e ítem y usa el estado de la actividad en el intento vigente', async () => {
  const item = { itemtype: 'mod', itemmodule: 'assign', iteminstance: id, cmid: activity.cmid,
    itemnumber: 0, outcomeid: null, gradeishidden: false, gradehiddenbydate: false, gradeneedsupdate: false };
  const block = (userid, ...items) => ({userid, courseid: selected.courseId, gradeitems: items});
  const participantRows = rows.map(r => ({...r, requiregrading: r.id !== 1}));
  const actual = api({
    mod_assign_list_participants: participantRows,
    mod_assign_get_submissions: wrap('submissions', [...submissions, {...submissions[1], attemptnumber: 1}]),
    gradereport_user_get_grade_items: {usergrades: [
      block(2, {...item, graderaw: 0}, {...item, iteminstance: id + 1, graderaw: 10}),
      block(1, {...item, graderaw: 9}), block(3, {...item, graderaw: null}),
      block(4, {...item, gradeishidden: true, graderaw: null}), block(5, {...item, cmid: 1, graderaw: 10}),
      block(6, {...item, graderaw: 9}, {...item, graderaw: 8}), block(7, {...item, itemnumber: 1, graderaw: 7}),
      {...block(8, {...item, graderaw: 9}), courseid: 42},
      block(9, {...item, graderaw: 9}), block(9, {...item, graderaw: 9}),
    ]},
  });
  const result = await actual.reader.snapshot(id, selected, undefined, {reportGrades:true});
  const byName = new Map(result.students.map(row => [row.name,row]));
  assert.equal(result.students.filter(r => r.received).length,20);
  assert.equal(result.students.filter(r => r.state === 'pendientes').length,19);
  assert.equal(byName.get('Demo 1').state,'calificadas');
  assert.equal(byName.get('Demo 2').state,'pendientes');
  assert.equal(byName.get('Demo 2').bookGrade,0);
  assert.equal(byName.get('Demo 3').bookGrade,null);
  for (const i of [4,5,6,7,8,9,10]) assert.equal(byName.get('Demo '+i).bookGrade,undefined);
});

test('un libro restringido conserva entregas y el estado ausente de la actividad queda por confirmar', async () => {
  const {reader} = api({
    mod_assign_list_participants: rows.filter(r=>r.id!==2).map(r=>({...r,requiregrading:true})),
    gradereport_user_get_grade_items: {warnings:[{warningcode:'restricted'}]},
  });
  const {students} = await reader.snapshot(id,selected,undefined,{reportGrades:true});
  assert.equal(students.filter(r=>r.received).length,20);
  assert.equal(students.filter(r=>r.state==='pendientes').length,19);
  assert.equal(students.find(r=>r.name==='Demo 2').state,'revisar');
  assert.ok(students.every(r=>r.bookGrade===undefined));
});

test('M10.3 · solo se comparte el mismo alcance durante una lectura vigente', async () => {
  let n = 0, version = 1;
  const service = async () => ++n;
  const method = 'core_enrol_get_enrolled_users';
  const params = { courseid: 7, 'options[0][name]': 'onlyactive', 'options[0][value]': '1' };
  const plain = courseService(service, 7);
  assert.notEqual(await plain.call(method, params), await plain.call(method, params));
  const session = courseService(service, 7, () => version === 1);
  const first = await session.call(method, params);
  assert.equal(await session.call(method, params), first);
  const group = () => session.call(method, { ...params, groupid: 5 });
  assert.notEqual(await group(), await group());
  await assert.rejects(session.call(method, { courseid: 8 }), /distinto/);
  const individual = () => session.call('mod_assign_list_participants', { assignid: 1 });
  assert.notEqual(await individual(), await individual());
  version++;
  await assert.rejects(session.call(method, params), /vigente/);
  version--;
  await assert.rejects(session.call(method, params), /vigente/);
  const next = courseService(service, 7, () => true);
  assert.notEqual(await next.call(method, params), first);
});

test('M10.3 · descarta una respuesta tardía y nunca memoriza un fallo de servicio', async () => {
  let valid = true, fail = true;
  const session = courseService(async () => {
    if (fail) throw Error('Temporal');
    valid = false;
    return {};
  }, 7, () => valid);
  const read = () => session.call('core_webservice_get_site_info', {});
  await assert.rejects(read(), /Temporal/);
  fail = false;
  await assert.rejects(read(), /vigente/);
});

test('SPAI · atribución por fila y vigencia independiente de docente y permisos', () => {
  const offer = {
    cycle: 'p02',
    edition: 'v1',
    row: 8,
    owner: 'clave-A',
    teacher: 'otro',
    modality: 'Demo',
    groups: [
      { program: 'A', group: 'a' },
      { program: 'B', group: 'b' },
    ],
  };
  const interval = { start: '2027-01-01', end: '2027-01-31' };
  const link = {
    ...interval,
    cycle: 'p02',
    row: 8,
    edition: 'v1',
    owner: 'clave-A',
    identity: 'id-A',
    reference: 'acta',
  };
  const other = { ...link, identity: 'id-B' };
  const person = {
    identity: 'id-A',
    role: 'coordinacion',
    active: true,
    linked: true,
    grants: offer.groups.map((g) => ({ ...g, ...interval, modality: 'Demo' })),
  };
  const directory = [person];
  const check = (links = [link], day = interval.end) =>
    reconcileOwnership(offer, day, links, directory);
  assert.equal(check(), 'conciliada');
  assert.equal(check([]), 'vínculo pendiente');
  for (const patch of [{ row: 7 }, { cycle: 'p03' }, { edition: 'v2' }, { reference: '' }])
    assert.equal(check([{ ...link, ...patch }]), 'vínculo pendiente');
  assert.equal(check([link, other]), 'identidad ambigua');
  assert.equal(check([other]), 'sin ficha vigente');
  assert.equal(
    check([link, { ...other, start: '2027-02-01', end: null }], '2027-02-01'),
    'sin ficha vigente',
  );
  for (const patch of [
    { modality: 'Otra' },
    { group: 'a' },
    { program: 'A' },
    { end: '2027-01-30' },
  ]) {
    const original = person.grants[1];
    person.grants[1] = { ...original, ...patch };
    assert.equal(check(), 'ámbito diferente');
    person.grants[1] = original;
  }
  person.active = false;
  assert.equal(check(), 'sin ficha vigente');
  offer.owner = '';
  assert.equal(check(), 'responsable ausente');
});

test('El localizador literal separa puntos, ceros, ciclos y reclamaciones duplicadas', () => {
  const dotted = { id: 101, fullname: '59. Taller artístico 27-2' };
  const plain = { id: 102, fullname: '59 Taller artístico 27-2' };
  const match = (numbers, courses, cycle = '27-2') =>
    matchCourses(
      cycle,
      numbers.map((numero, row) => ({ row, numero, materia: 'TALLER  ARTISTICO' })),
      courses,
    );
  for (const [number, candidate] of [
    ['59.', plain],
    ['59', dotted],
    ['059.', dotted],
    ['59.', { ...dotted, fullname: '59. Taller artístico 27-1' }],
    ['59.', { ...dotted, fullname: '59. Taller artístico II 27-2' }],
  ]) {
    const [link] = match([number], [candidate]);
    assert.equal(link.status, 'missing');
    assert.ok(!Object.hasOwn(link, 'courseId'));
  }
  for (const courses of [
    [dotted, plain],
    [plain, dotted],
  ]) {
    assert.equal(match(['59.'], courses)[0].courseId, 101);
    assert.deepEqual(
      match(['59', '59.'], courses).map((x) => x.courseId),
      [102, 101],
    );
  }
  for (const links of [
    match(['59.'], [dotted, { ...dotted, id: 103 }]),
    match(['59.', '59.'], [dotted]),
    match(['59.', '59'], [dotted, { ...plain, id: 101 }]),
  ])
    assert.ok(links.every((x) => x.status === 'review' && !Object.hasOwn(x, 'courseId')));
  assert.equal(
    match(['59.'], [{ ...dotted, fullname: '59. Taller artístico 27-3' }], '27-3')[0].status,
    'review',
  );
});

test('La búsqueda literal envía la materia original, filtra vecinos y exige la página completa', async () => {
  const offer = { row: 2, numero: '007.', materia: 'ABC01 - Árboles' };
  const query = courseReference('p02', offer);
  assert.equal(query, '007. ABC01 - Árboles 27-2');
  const courses = [
    { id: 101, fullname: query },
    { id: 102, fullname: '007 ABC01 - Árboles 27-2' },
  ];
  let total = 2;
  const search = api({
    core_course_search_courses: (params) => {
      assert.equal(params.get('criteriavalue'), query);
      assert.equal(params.get('page'), '0');
      assert.equal(params.get('perpage'), '100');
      return { total, courses };
    },
  }).reader;
  assert.equal(matchCourses('p02', [offer], await search.searchCourses(query))[0].courseId, 101);
  total++;
  await assert.rejects(search.searchCourses(query));
});
