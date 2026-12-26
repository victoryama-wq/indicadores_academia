import assert from 'node:assert/strict';
import test from 'node:test';
import { rehearse } from './pilot-session.mjs';

const site = 'core_webservice_get_site_info';
const search = 'core_course_search_courses';
const active = 'core_enrol_get_enrolled_users';
const contents = 'core_course_get_contents';
const participants = 'mod_assign_list_participants';
const methods = [site, search, active, contents, participants];
const sentinel = 'EXTRA-FICTICIO';
const roster = (length) =>
  Array.from({ length }, (_, i) => ({
    id: i + 1,
    username: String(i + 1).padStart(5, '0'),
    roleid: 5,
  }));

function fixture(n = 2) {
  const plan = {
    identity: 9900,
    site: 'https://prueba.invalid',
    allowTransientFields: true,
    samples: ['101.', '0202.', '303'].map((numero, i) => ({
      row: i + 1,
      numero,
      materia: 'Taller ' + (i + 1),
      stableOrder: true,
      permissions: {
        search: true,
        reviewActive: true,
        visibleUsers: true,
        allGroups: true,
        contents: true,
        viewAssignment: true,
        viewGrades: true,
      },
      enrolled: roster(i === 2 ? n : 2),
      visible: roster(i === 2 ? n : 2).map(({ id }) => ({ id })),
    })),
  };
  function respond(fn, params) {
    if (fn === site)
      return {
        userid: 9900,
        siteurl: 'https://prueba.invalid',
        release: '4.5.1',
        functions: methods.map((name) => ({ name })),
      };
    if (fn === search) {
      const id = Number(params.criteriavalue.split(' ')[2]);
      return { total: 1, courses: [{ id, fullname: params.criteriavalue }] };
    }
    const row = fn === participants ? Number(params.assignid) - 300 : Number(params.courseid);
    const group = plan.samples[row - 1];
    if (fn === active) {
      const offset = Number(params['options[2][value]']);
      return group.enrolled
        .slice(offset, offset + 100)
        .map(({ id, username, roleid }) => ({ id, username, roles: [{ roleid }] }));
    }
    if (fn === contents)
      return [
        {
          name: 'Unidad 1',
          modules: [
            { modname: 'assign', instance: 300 + row, id: 400 + row, name: 'Actividad ficticia' },
          ],
        },
      ];
    if (fn === participants)
      return group.visible.slice(+params.skip, +params.skip + 100).map(({ id }) => ({
        id,
        fullname: sentinel,
        submitted: true,
        requiregrading: true,
        grantedextension: false,
        submissionstatus: sentinel,
        recordid: 97979,
        groups: [sentinel],
      }));
    throw Error();
  }
  const calls = [];
  async function run(fake = respond, current = () => true, now) {
    const outcome = await rehearse(
      plan,
      (fn, params) => {
        calls.push([fn, params]);
        return fake(fn, params);
      },
      current,
      now,
    );
    assert.deepEqual(
      outcome.trace,
      calls.map(([fn]) => fn),
    );
    assert.equal(outcome.calls, calls.length);
    assert.equal(outcome.remaining, 14 - calls.length);
    assert.doesNotMatch(
      JSON.stringify(outcome),
      /EXTRA-FICTICIO|97979|submitted|fullname|username|submissionstatus|recordid|groups/,
    );
    return outcome;
  }
  return { plan, calls, run, respond };
}

test('M10.4b · solo cinco métodos, 13 solicitudes y datos mínimos, sin snapshot', async () => {
  const { calls, run } = fixture();
  const result = await run();
  assert.equal(result.status, 'simulada');
  assert.equal(result.remaining, 1);
  assert.equal(result.extra, false);
  assert.deepEqual(result.trace, [site, ...methods.slice(1).flatMap((fn) => Array(3).fill(fn))]);
  for (let i = 0; i < 3; i++) {
    const numero = ['101.', '0202.', '303'][i];
    assert.deepEqual(calls[i + 1][1], {
      criterianame: 'search',
      criteriavalue: numero + ' Taller ' + (i + 1) + ' 27-2',
      page: '0',
      perpage: '100',
    });
    const { courseid, ...params } = calls[i + 4][1];
    assert.equal(courseid, String(i + 1));
    assert.deepEqual(Object.values(params), [
      'onlyactive',
      '1',
      'userfields',
      'id,username,roles',
      'limitfrom',
      '0',
      'limitnumber',
      '100',
      'sortby',
      'id',
      'sortdirection',
      'ASC',
    ]);
    assert.deepEqual(calls[i + 7][1], {
      courseid,
      'options[0][name]': 'excludecontents',
      'options[0][value]': '1',
    });
    assert.deepEqual(calls[i + 10][1], {
      assignid: String(301 + i),
      groupid: '0',
      filter: '',
      skip: '0',
      limit: '100',
      onlyids: '1',
      includeenrolments: '0',
      tablesort: '0',
    });
  }
});

for (const [label, method, alter, count] of [
  ['sitio ajeno', site, (r) => ({ ...r, siteurl: 'https://otro.invalid' }), 1],
  ['falta una función', site, (r) => ({ ...r, functions: r.functions.slice(1) }), 1],
  ['versión distinta', site, (r) => ({ ...r, release: '4.4' }), 1],
  ['sin total', search, (r) => ({ courses: r.courses }), 2],
  ['total mayor que la página corta', search, (r) => ({ ...r, total: 2 }), 2],
  ['cero resultados', search, () => ({ total: 0, courses: [] }), 2],
  [
    'literal distinto',
    search,
    (r) => {
      r.courses[0].fullname = '101 Taller 1 27-2';
      return r;
    },
    2,
  ],
  [
    'ciclo distinto',
    search,
    (r) => {
      r.courses[0].fullname = '101. Taller 1 27-3';
      return r;
    },
    2,
  ],
  [
    'dos IDs compatibles',
    search,
    (r) => ({ total: 2, courses: [...r.courses, { ...r.courses[0], id: 8 }] }),
    2,
  ],
  ['advertencia', search, (r) => ({ ...r, warnings: [{ message: sentinel }] }), 2],
  ['permiso denegado', active, () => ({ exception: sentinel, errorcode: 'nopermissions' }), 5],
  ['matrículas ocultas', active, () => [], 5],
  ['matrícula parcial', active, (r) => r.slice(1), 5],
  ['usuario distinto con igual total', active, (r) => [r[0], { ...r[1], id: 4 }], 5],
  ['sin rol', active, (r) => [r[0], { ...r[1], roles: [] }], 5],
  ['matrículas sin orden', active, (r) => r.reverse(), 5],
  ['matrículas repetidas', active, (r) => [r[0], r[0]], 5],
  [
    'tarea restringida',
    contents,
    (r) => {
      r[0].modules[0].groupmode = 1;
      return r;
    },
    8,
  ],
  [
    'dos tareas U1',
    contents,
    (r) => {
      r[0].modules.push({ modname: 'assign', instance: 9, id: 99 });
      return r;
    },
    8,
  ],
  ['tabla vacía', participants, () => [], 11],
  ['tabla corta', participants, (r) => r.slice(1), 11],
  ['participantes repetidos', participants, (r) => [r[1], r[1]], 11],
  [
    'excepción con campos extra',
    participants,
    (r) => {
      throw Error(JSON.stringify(r));
    },
    11,
  ],
]) {
  test('M10.4b · detiene sin reintento ante ' + label, async () => {
    const { run, respond } = fixture();
    const result = await run((fn, p) => (fn === method ? alter(respond(fn, p)) : respond(fn, p)));
    assert.equal(result.status, 'detenida');
    assert.equal(result.calls, count);
  });
}

test('M10.4b · recepción prohibida y permisos parciales bloquean antes del envío', async () => {
  for (const [field, count] of [
    ['allowTransientFields', 10],
    ['allGroups', 4],
    ['reviewActive', 4],
    ['viewGrades', 10],
    ['visibleUsers', 4],
  ]) {
    const { plan, run } = fixture();
    if (field === 'allowTransientFields') delete plan.allowTransientFields;
    else plan.samples[0].permissions[field] = false;
    const result = await run();
    assert.equal(result.status, 'detenida');
    assert.equal(result.calls, count);
  }
});

test('M10.4b · vence la ventana o se retira la vigencia entre envío y recepción', async () => {
  const a = fixture();
  assert.equal((await a.run(undefined, () => a.calls.length === 0)).calls, 1);
  const b = fixture();
  const result = await b.run(
    undefined,
    () => true,
    () => b.calls.length * 7200000,
  );
  assert.equal(result.reason, 'vigencia');
  assert.equal(result.calls, 1);
});

for (const method of [active, participants]) {
  test(
    'M10.4b · página llena sin total exige reserva expresa y orden acreditado · ' + method,
    async () => {
      for (const mode of [
        'sin reserva',
        'otro curso',
        'orden desconocido',
        'permitida',
        'sigue llena',
        'duplicada',
        'denegada',
      ]) {
        const { plan, run, respond, calls } = fixture(mode === 'sigue llena' ? 200 : 101);
        const sample = plan.samples[2];
        if (method === participants) sample.enrolled = roster(2);
        else sample.visible = [{ id: 1 }, { id: 2 }];
        if (mode !== 'sin reserva') plan.reserve = { row: mode === 'otro curso' ? 1 : 3, method };
        if (mode === 'orden desconocido') sample.stableOrder = false;
        const result = await run((fn, p) => {
          const rows = respond(fn, p);
          if (fn === method && (p.skip === '100' || p['options[2][value]'] === '100')) {
            if (mode === 'duplicada') rows[0].id = 1;
            if (mode === 'denegada') throw Error(sentinel);
          }
          return rows;
        });
        // Para hacer paginar solo la tabla, la prueba presenta más participantes
        // que matrículas acreditadas. Aun con página completa debe detenerse.
        const valid = mode === 'permitida' && method === active;
        assert.equal(result.status, valid ? 'simulada' : 'detenida');
        if (mode === 'permitida' && method === participants)
          assert.equal(result.reason, 'cobertura');
        const paged = ['permitida', 'sigue llena', 'duplicada', 'denegada'].includes(mode);
        assert.equal(result.extra, paged);
        const index = method === active ? 7 : 13;
        assert.equal(result.calls, mode === 'permitida' ? 14 : index + Number(paged));
        if (paged)
          assert.equal(calls[index][1][method === active ? 'options[2][value]' : 'skip'], '100');
      }
    },
  );
}
test('M10.4b · una reserva compartida no puede financiar la solicitud 15', async () => {
  const { plan, run } = fixture(101);
  plan.reserve = { row: 3, method: active };
  const result = await run();
  assert.equal(result.calls, 14);
  assert.equal(result.remaining, 0);
  assert.equal(result.reason, 'cuota');
});
test('M10.4b · búsqueda de dos páginas comprueba total estable y duplicados entre páginas', async () => {
  for (const mode of ['válida', 'cambio', 'duplicado', 'sin permiso']) {
    const { plan, run, respond, calls } = fixture();
    if (mode !== 'sin permiso') plan.reserve = { row: 1, method: search };
    const result = await run((fn, p) => {
      const data = respond(fn, p);
      if (fn !== search || data.courses[0].id !== 1) return data;
      return p.page === '0'
        ? {
            total: 101,
            courses: Array.from({ length: 100 }, (_, i) => ({
              id: 100 + i,
              fullname: 'Otro curso',
            })),
          }
        : {
            total: mode === 'cambio' ? 102 : 101,
            courses: [{ id: mode === 'duplicado' ? 100 : 1, fullname: p.criteriavalue }],
          };
    });
    assert.equal(result.status, mode === 'válida' ? 'simulada' : 'detenida');
    assert.equal(calls.length, mode === 'válida' ? 14 : mode === 'sin permiso' ? 2 : 3);
    if (mode !== 'sin permiso') assert.equal(calls[2][1].page, '1');
  }
});

test('M10.4b · solo tres referencias sintéticas distintas, sin ampliar el conjunto', async () => {
  for (const change of [
    (plan) => plan.samples.pop(),
    (plan) => plan.samples.push({ ...plan.samples[0], row: 4 }),
    (plan) => (plan.site = 'https://prueba.example'),
    (plan) => (plan.samples[0].numero = ''),
    (plan) => (plan.samples[1] = { ...plan.samples[0], row: 2 }),
  ]) {
    const { plan, run } = fixture();
    change(plan);
    const result = await run();
    assert.equal(result.status, 'detenida');
    assert.equal(result.calls, 0);
  }
});
test('M10.4b · una reserva vacía no acredita por sí sola la matrícula', async () => {
  const { plan, run } = fixture(100);
  plan.reserve = { row: 3, method: active };
  const result = await run();
  assert.equal(result.reason, 'cobertura');
  assert.equal(result.calls, 8);
});
