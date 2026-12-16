import { populationSample } from './population-fixtures';
import { crossPopulation } from './population';
import { reconcile } from '../../../../scripts/moodle/audience/reconcile';
import type { Context, Movement, Sample } from '../../../../scripts/moodle/audience/contract';

const before = '2026-12-15T11:59:59-05:00';
const at = '2026-12-15T12:00:00-05:00';
const after = '2026-12-15T12:00:01-05:00';
const cycle = 'p02';
const activity = { courseId: 701, kind: 'tarea', instance: 11, cmid: 201 } as const;
const source = (origin: string) => ({
  origin,
  cycle,
  version: 'v1',
  revision: 1,
  from: '2026-12-01T00:00:00-05:00',
  until: '2027-01-01T00:00:00-05:00',
});

function sample(time = at) {
  const saeko = populationSample('saeko', cycle);
  const spai = populationSample('spai', cycle);
  if (saeko.tipo !== 'saeko' || spai.tipo !== 'spai' || !spai.imparticiones)
    throw Error('Muestra incorrecta');
  spai.imparticiones[0].matriculas = '0001, 0003, tup0005';
  const context: Context = {
    cycle,
    at: time,
    assignmentReference: 'acta-ficticia-de-asignación',
    delivery: { from: before, until: after },
    site: 'demo.invalid',
    serviceId: 99,
    activity: { ...activity },
    offering: {
      sheet: 'Asignaciones ficticias',
      row: 7,
      program: 'CONPUB',
      group: '27-2 CONPUB 11 04A',
      mode: 'Escolarizada',
    },
    sources: {
      saeko: source('padrón'),
      spai: source('oferta'),
      movements: source('acta'),
      moodle: source('sitio'),
      visibility: source('restricciones'),
    },
  };
  const ids = [1, 2, 3, 5];
  return {
    context,
    saeko,
    saekoComplete: true,
    spai: { ...spai, imparticiones: spai.imparticiones },
    movements: [] as Movement[],
    courses: [{ id: 701, fullname: '101. Seminario ficticio 27-2' }],
    modules: [{ ...activity }, { ...activity, kind: 'foro', cmid: 202 }] as Sample['modules'],
    observation: {
      context: structuredClone(context),
      direct: [],
      participantScope: 'assignment',
      accounts: ids.map((n) => ({
        id: n,
        username: 'tup000' + n,
        state: 'active',
        role: 'student',
      })),
      participants: [...ids],
      submissions: [1, 3],
      allowedGroups: 'all',
      restrictions: ids.map((id) => ({
        id,
        groups: [id],
        section: true,
        individual: true,
        obligation: true,
        availableNow: true,
      })),
      coverage: { state: 'disponible' },
    } as Sample['observation'],
    certificate: {
      context: structuredClone(context),
      issuer: 'demo',
      reference: 'prueba-1',
      verifiedAt: before,
      validUntil: context.sources.saeko.until,
      revoked: false,
      scope: 'course',
      userIds: ids,
    } as NonNullable<Sample['certificate']>,
  } satisfies Sample;
}
describe('M10.4a · Conciliación ficticia por identidad', () => {
  it('reutiliza padrón y cruce sin duplicar matrícula explícita, grupo base ni compartido', () => {
    const x = sample();
    const result = reconcile(x);
    const original = crossPopulation(cycle, [x.saeko, x.spai])!;
    expect(result.population?.spai).toEqual(
      original.links
        .filter((l) => l.course.numero === '101.')
        .map((l) => ({ registration: l.person.id, via: [...l.evidence].sort() })),
    );
    expect(result.population?.spai).toEqual([
      { registration: 'TUP0001', via: ['Grupo base', 'Matrícula explícita'] },
      { registration: 'TUP0002', via: ['Comparte con'] },
      { registration: 'TUP0003', via: ['Matrícula explícita'] },
      { registration: 'TUP0005', via: ['Matrícula explícita'] },
    ]);
    expect(result).toMatchObject({
      certified: [1, 2, 3, 5],
      expected: 4,
      coverage: { state: 'disponible' },
      findings: [],
      utc: '2026-12-15T17:00:00.000Z',
    });
  });
});

type Fixture = ReturnType<typeof sample>;
function unknown(x: Sample) {
  const r = reconcile(x);
  expect(r).toMatchObject({ expected: null, certified: null, coverage: { state: 'desconocido' } });
  expect(r.findings.length).toBeGreaterThan(0);
  return r;
}
function restrict(x: Fixture, ids: number[]) {
  x.certificate.scope = 'restricted';
  x.certificate.userIds = ids;
  x.observation.participants = [...ids];
  x.observation.submissions = [];
}

function direct(id: number) {
  return {
    id,
    courseId: activity.courseId,
    reference: 'directa-' + id,
    from: before,
    until: after,
  };
}

function directSample() {
  const x = sample();
  // 3 es regular (MBA), 5 es C.A. (PED). Ninguno pertenece a los grupos de la oferta.
  x.spai.imparticiones[0].matriculas = '0001';
  x.observation.direct = [direct(3), direct(5)];
  return x;
}

describe('M10.4a · Matrículas efectivas fuera del grupo base', () => {
  it('concilia regular y C.A. sin matrícula explícita SPAI y preserva la diferencia original', () => {
    const x = directSample();
    const r = reconcile(x);
    expect(r.differences.membership?.onlyRight).toEqual(['TUP0003', 'TUP0005']);
    expect(r.assignment?.unresolved.onlyRight).toEqual([]);
    expect(r.assignment?.links.slice(2)).toEqual(
      [3, 5].map((n) => ({
        registration: 'TUP000' + n,
        via: ['Matrícula directa Moodle'],
        direct: ['directa-' + n],
      })),
    );
    expect(r.certified).toEqual([1, 2, 3, 5]);
    expect(r.population?.history).toEqual([]);
    expect(r.population?.saeko[2].group).toContain('MBA 24');
    expect(r.population?.saeko[4].group).toContain('C.A');
  });
  it('acumula procedencias sin duplicar una persona o alterar la entrada', () => {
    const x = sample();
    x.observation.direct = [direct(1), direct(1), direct(5)];
    const r = reconcile(x);
    expect(r.assignment?.proofs).toEqual([direct(1), direct(5)]);
    expect(r.assignment?.links[0]).toEqual({
      registration: 'TUP0001',
      via: ['Grupo base', 'Matrícula explícita', 'Matrícula directa Moodle'],
      direct: ['directa-1'],
    });
    expect(r.assignment?.links[3].via).toEqual(['Matrícula explícita', 'Matrícula directa Moodle']);
    expect(r.expected).toBe(4);
    x.observation.direct.reverse();
    expect(reconcile(x)).toEqual(r);
  });
  it('descarta la constancia con intervalos contradictorios sin elegir por orden', () => {
    const x = directSample();
    x.observation.direct.push({ ...direct(3), from: at });
    const r = unknown(x);
    expect(r.findings.join()).toContain('Constancia directa contradictoria');
    expect(r.assignment?.proofs).toEqual([direct(5)]);
    expect(r.assignment?.unresolved.onlyRight).toEqual(['TUP0003']);
    x.observation.direct.reverse();
    expect(unknown(x)).toEqual(r);
  });
  it('al vencer la fuente conserva el contraste con SPAI sin acreditar vínculos', () => {
    const x = directSample();
    for (const c of [x.context, x.observation.context, x.certificate.context])
      c.sources.moodle.until = at;
    const r = unknown(x);
    expect(r.differences.membership?.onlyRight).toEqual(['TUP0003', 'TUP0005']);
    expect(r.assignment).toBeNull();
  });
  it('no acredita la procedencia directa con una lectura de otro ciclo', () => {
    const x = directSample();
    x.observation.context.cycle = 'p01';
    expect(unknown(x).assignment).toBeNull();
  });
  it('preserva la matrícula directa vigente tras el cierre y separa una baja posterior', () => {
    const x = timedSample(after, false);
    x.spai.imparticiones[0].matriculas = '0001';
    x.observation.direct = [3, 5].map((id) => ({
      ...direct(id),
      until: x.context.sources.moodle.until,
    }));
    x.movements = [
      {
        kind: 'baja',
        cycle,
        id: 'posterior',
        registration: 'TUP0005',
        at: '2026-12-16T00:00:00-05:00',
      },
    ];
    expect(reconcile(x)).toMatchObject({
      expected: 4,
      delivery: 'cerrada',
      population: { history: [{ applied: false }] },
    });
    x.movements[0].at = after;
    expect(unknown(x).assignment?.unresolved.onlyRight).toEqual(['TUP0005']);
  });
  it('una cuenta activa sin constancia no prueba matrícula directa', () => {
    const x = directSample();
    x.observation.direct.pop();
    expect(unknown(x).assignment?.unresolved.onlyRight).toEqual(['TUP0005']);
  });
  it.each([{ courseId: 702 }, { from: after }, { until: at }, { reference: ' ' }, { id: 99 }])(
    'rechaza una vía directa incompatible %o',
    (override) => {
      const x = directSample();
      Object.assign(x.observation.direct[0], override);
      expect(unknown(x).findings.join()).toContain('directa sin acreditar');
    },
  );
  it('no incorpora un ausente de Saeko ni infiere movimientos al corte', () => {
    const x = directSample();
    x.saeko.filas.splice(4, 1);
    const r = unknown(x);
    expect(r.assignment?.discrepancies).toEqual([{ id: 5, registration: 'TUP0005' }]);
    expect(r.assignment?.links.map((a) => a.registration)).not.toContain('TUP0005');
    expect(r.findings.join()).toContain('ausente del padrón activo');
    expect(r.population?.history).toEqual([]);
    expect(unknown({ ...x, saekoComplete: false }).findings.join()).not.toContain(
      'ausente del padrón activo',
    );
  });
  it('una directa no anula exclusiones, suspensiones ni falta de integridad del padrón', () => {
    const x = directSample();
    unknown({ ...x, saekoComplete: false });
    x.observation.accounts[2].state = 'suspended';
    unknown(x);
    x.observation.accounts[2].state = 'active';
    x.saeko.filas[2].plan = 'ING';
    expect(unknown(x).assignment?.links.map((a) => a.registration)).not.toContain('TUP0003');
  });
});

const timeCases = [
  ['2026-12-15T11:59:58-05:00', 'antes', false],
  [before, 'abierta', true],
  [at, 'abierta', true],
  [after, 'cerrada', false],
  ['2026-12-16T12:00:00-05:00', 'cerrada', false],
] as const;

function timedSample(time: string, open: boolean) {
  const x = sample(time);
  x.certificate.verifiedAt = x.context.sources.visibility.from;
  x.observation.participantScope = 'access';
  for (const r of x.observation.restrictions) r.availableNow = open;
  if (!open) x.observation.participants = [];
  if (Date.parse(time) < Date.parse(before)) x.observation.submissions = [];
  return x;
}

function timedDirectSample(time: string, open: boolean) {
  const x = timedSample(time, open);
  x.spai.imparticiones[0].matriculas = '0001';
  const { from, until } = x.context.sources.moodle;
  x.observation.direct = [3, 5].map((id) => ({ ...direct(id), from, until }));
  return x;
}

describe('M10.4a · Obligación acreditada y acceso temporal', () => {
  it.each(timeCases)('conserva las dos vías directas al corte %s (%s)', (time, phase, open) => {
    const x = timedDirectSample(time, open);
    expect(reconcile(x)).toMatchObject({
      assignment: { proofs: x.observation.direct },
      delivery: phase,
      expected: 4,
      certified: [1, 2, 3, 5],
      visible: open ? [1, 2, 3, 5] : [],
      differences: { membership: { onlyRight: ['TUP0003', 'TUP0005'] } },
    });
  });
  it('al cierre distingue un vacío acreditado de una obligación desconocida', () => {
    const x = timedDirectSample(after, false);
    restrict(x, []);
    unknown(x);
    for (const r of x.observation.restrictions) r.obligation = false;
    expect(reconcile(x)).toMatchObject({ expected: 0, certified: [], delivery: 'cerrada' });
    x.observation.restrictions[2].obligation = null;
    unknown(x);
  });
  it.each(timeCases)('mantiene la asignación al corte %s (%s)', (time, phase, open) => {
    const x = timedSample(time, open);
    const r = reconcile(x);
    expect(r).toMatchObject({
      delivery: phase,
      certified: [1, 2, 3, 5],
      expected: 4,
      visible: open ? [1, 2, 3, 5] : [],
      submitted: x.observation.submissions,
    });
    expect(r.decisions.every((d) => d.availableNow === open)).toBe(true);
    restrict(x, []);
    unknown(x);
  });
  it('conserva restricciones por grupo y acceso excepcional después del cierre', () => {
    const x = timedSample(after, false);
    x.observation.allowedGroups = [1, 3];
    restrict(x, [1, 3]);
    x.observation.participants = [1];
    x.observation.restrictions[0].availableNow = true;
    expect(reconcile(x)).toMatchObject({ delivery: 'cerrada', certified: [1, 3] });
    x.observation.restrictions[2].obligation = null;
    unknown(x);
  });
  it('un corte histórico no se sustituye por una observación o aval de otro momento', () => {
    const x = timedSample(after, false);
    const past = timedSample(at, true);
    unknown({ ...x, observation: past.observation });
    unknown({ ...x, certificate: past.certificate });
    x.certificate.context.assignmentReference = 'otra';
    unknown(x);
    x.certificate.context = structuredClone(x.context);
    x.certificate.context.delivery = { from: before, until: at };
    unknown(x);
    expect(reconcile(past).certified).toEqual([1, 2, 3, 5]);
  });
  it('no admite una ventana contradictoria aunque coincidan todas las fuentes', () => {
    const x = sample();
    for (const c of [x.context, x.observation.context, x.certificate.context])
      c.delivery = { from: before, until: before };
    expect(unknown(x).delivery).toBeNull();
    for (const c of [x.context, x.observation.context, x.certificate.context]) c.delivery = null;
    expect(unknown(x).delivery).toBeNull();
  });
  it('exige evidencia de asignación y de la tabla que se contrasta', () => {
    const x = timedSample(after, false);
    x.observation.restrictions[0].availableNow = null;
    unknown(x);
    x.observation.participantScope = 'assignment';
    unknown(x);
    x.observation.participants = [1, 2, 3, 5];
    expect(reconcile(x).expected).toBe(4);
    for (const c of [x.context, x.observation.context, x.certificate.context])
      c.assignmentReference = '';
    unknown(x);
  });
});

describe('M10.4a · Padrón, vigencias e impartición', () => {
  it('distingue Saeko, SPAI, cuentas y exclusiones con claves equivalentes y C.A.', () => {
    const x = sample();
    x.spai.imparticiones[0].comparte += ', 27-2 PED 11 04C.A';
    x.saeko.filas.push({
      ...x.saeko.filas[6],
      matricula: 'TUP0008',
      fila: 10,
      plan: 'ING-FCS',
      grupo: '27-2 CONPUB 11 04A',
    });
    const p = reconcile(x).population!;
    expect(p.saeko).toHaveLength(8);
    expect(p.saeko[0]).toMatchObject({
      registration: 'TUP0001',
      group: '27-2 CONPUB 11 04A',
      row: 2,
    });
    expect(x.saeko.filas[0].grupo).toContain('COMPUB');
    expect(p.saeko.filter((s) => s.excluded).map((s) => s.registration)).toEqual([
      'TUP0007',
      'TUP0008',
    ]);
    expect(p.spai.map((s) => s.registration)).toEqual(['TUP0001', 'TUP0002', 'TUP0003', 'TUP0005']);
    expect(p.warnings.join()).toContain('TUP0006');
    x.spai.imparticiones[0].carrera = 'ING-FCS';
    expect(unknown(x).population?.course?.excluded).toBe(true);
  });
  it.each([before, at, after])('aplica alta, baja, suspensión y cambio de grupo a %s', (time) => {
    const x = sample(time);
    x.movements = [
      {
        kind: 'alta',
        at,
        cycle,
        id: 'alta',
        student: { ...x.saeko.filas[0], fila: 20, matricula: 'TUP0099' },
      },
      { kind: 'baja', at, cycle, id: 'baja', registration: 'TUP0001' },
      { kind: 'suspension', at, cycle, id: 'susp', registration: 'TUP0003' },
      { kind: 'grupo', at, cycle, id: 'grupo', registration: 'TUP0002', group: '27-2 MBA 24 04A' },
    ];
    const r = reconcile(x);
    const p = r.population!;
    const effective = time !== before;
    expect(p.history.every((m) => m.applied === effective)).toBe(true);
    expect(p.spai.map((a) => a.registration)).toEqual(
      effective ? ['TUP0005', 'TUP0099'] : ['TUP0001', 'TUP0002', 'TUP0003', 'TUP0005'],
    );
    expect(p.saeko.find((a) => a.registration === 'TUP0002')?.group).toContain(
      effective ? 'MBA' : 'PED',
    );
    expect(r.expected).toBe(effective ? null : 4);
    if (effective) {
      expect(r.differences.membership).toEqual({
        common: ['TUP0005'],
        onlyLeft: ['TUP0099'],
        onlyRight: ['TUP0001', 'TUP0002', 'TUP0003'],
      });
      expect(p.warnings.join()).toContain('Sin coincidencia exacta');
    }
  });
  it('acepta una nueva alta solo con las tres fuentes alineadas y un aval coincidente', () => {
    const x = sample();
    x.movements = [
      {
        kind: 'alta',
        at,
        cycle,
        id: 'a',
        student: { ...x.saeko.filas[0], fila: 23, matricula: 'TUP0023' },
      },
    ];
    unknown(x);
    x.observation.accounts.push({ id: 23, role: 'student', state: 'active', username: 'tup0023' });
    x.observation.restrictions.push({
      id: 23,
      groups: [1],
      section: true,
      obligation: true,
      availableNow: true,
      individual: true,
    });
    x.observation.participants.push(23);
    unknown(x);
    x.certificate.userIds.push(23);
    expect(reconcile(x).certified).toEqual([1, 2, 3, 5, 23]);
  });
  it('conserva la cuenta suspendida y la retirada como incidencias diferenciadas', () => {
    const x = sample();
    x.observation.accounts[0].state = 'suspended';
    x.observation.accounts[1].state = 'withdrawn';
    const r = unknown(x);
    expect(r.exceptions).toEqual([
      { id: 1, reason: 'suspended' },
      { id: 2, reason: 'withdrawn' },
    ]);
    expect(r.differences.membership?.onlyLeft).toEqual(['TUP0001', 'TUP0002']);
    expect(r.population?.history).toEqual([]);
  });
  it('conserva diferencias de identidad con totales iguales y ceros iniciales', () => {
    const x = sample();
    x.observation.accounts[0].username = 'TUP1';
    const r = unknown(x);
    expect(r.population?.spai.length).toBe(r.active.length);
    expect(r.differences.membership).toMatchObject({ onlyLeft: ['TUP0001'], onlyRight: ['TUP1'] });
  });
  it('registra cuentas ajenas al alumnado sin incluirlas en la población', () => {
    const x = sample();
    x.observation.accounts.push(
      { id: 99, role: 'service', state: 'active' },
      { id: 88, role: 'staff', state: 'active' },
    );
    expect(reconcile(x)).toMatchObject({
      expected: 4,
      exceptions: [
        { id: 88, reason: 'staff' },
        { id: 99, reason: 'service' },
      ],
    });
  });
  it('rechaza la ambigüedad de cambios simultáneos sin elegir según el orden', () => {
    const x = sample();
    x.movements = ['MBA', 'PED'].map((group) => ({
      kind: 'grupo',
      at,
      cycle,
      id: group,
      registration: 'TUP0001',
      group: '27-2 ' + group + ' 11 04A',
    }));
    const a = unknown(x);
    expect(a.population?.history.every((event) => !event.applied)).toBe(true);
    x.movements.reverse();
    expect(unknown(x)).toEqual(a);
  });
});

describe('M10.4a · Integridad y alcance', () => {
  const conflicts: [string, (x: Fixture) => void][] = [
    [
      'dos cuentas para la misma matrícula',
      (x) => (x.observation.accounts[1].username = 'tup0001'),
    ],
    ['dos matrículas para la misma cuenta', (x) => (x.observation.accounts[1].id = 1)],
    [
      'usuario y correo contradictorios',
      (x) => (x.observation.accounts[0].email = 'tup0099@tecplayacar.edu.mx'),
    ],
    [
      'cuenta sin matrícula reconocible',
      (x) => (x.observation.accounts[0].username = 'Estudiante ficticio 1'),
    ],
    ['fila duplicada del padrón', (x) => x.saeko.filas.push({ ...x.saeko.filas[0], fila: 17 })],
    ['dos cursos para una impartición', (x) => x.courses.push({ ...x.courses[0], id: 702 })],
    [
      'dos imparticiones para el mismo curso',
      (x) => x.spai.imparticiones.push({ ...x.spai.imparticiones[0], fila: 30, docente: 'Otro' }),
    ],
    ['grupo de otro ciclo', (x) => (x.saeko.filas[0].grupo = '27-1 PED 11 04A')],
    [
      'movimiento sin hora',
      (x) =>
        x.movements.push({
          kind: 'baja',
          registration: 'TUP0001',
          at: '2026-12-15',
          cycle,
          id: 'b',
        }),
    ],
    [
      'movimiento de otro ciclo',
      (x) => x.movements.push({ kind: 'baja', registration: 'TUP0001', at, cycle: 'p01', id: 'b' }),
    ],
    ['curso del aval distinto', (x) => x.certificate.context.activity.courseId++],
    ['instancia distinta', (x) => x.certificate.context.activity.instance++],
    ['CMID distinto', (x) => x.certificate.context.activity.cmid++],
    ['tipo distinto con la misma instancia', (x) => (x.certificate.context.activity.kind = 'foro')],
    ['módulo de otro curso', (x) => x.modules[0].courseId++],
    ['instancia duplicada', (x) => x.modules.push({ ...activity, cmid: 203 })],
    ['CMID reasignado', (x) => (x.modules[1].cmid = 201)],
    ['otras observaciones', (x) => x.observation.context.activity.cmid++],
    ['revisión SPAI sustituida', (x) => x.context.sources.spai.revision++],
    ['versión anterior de Saeko', (x) => (x.certificate.context.sources.saeko.version = 'v0')],
    ['fecha del padrón ajena al inicio', (x) => (x.saeko.fechaCorte = '2026-11-30')],
    [
      'grupo distinto con las mismas matrículas',
      (x) => (x.certificate.context.offering.group = '27-2 PED 11 04A'),
    ],
    ['modalidad ajena a la oferta', (x) => (x.spai.imparticiones[0].modalidad = 'Virtual')],
    [
      'ventana de movimientos incompleta',
      (x) => {
        for (const c of [x.context, x.observation.context, x.certificate.context])
          c.sources.movements.from = before;
      },
    ],
    ['otra cuenta técnica', (x) => x.certificate.context.serviceId++],
    ['otro sitio', (x) => (x.certificate.context.site = 'otro.invalid')],
    ['ciclo ajeno', (x) => (x.context.sources.moodle.cycle = 'p01')],
    ['fuente que vence al corte', (x) => (x.context.sources.movements.until = at)],
    ['certificado futuro', (x) => (x.certificate.verifiedAt = after)],
    ['certificado vencido al corte', (x) => (x.certificate.validUntil = at)],
    ['revocación', (x) => (x.certificate.revoked = true)],
    ['certificado con duplicados', (x) => x.certificate.userIds.push(1)],
    ['participantes duplicados', (x) => x.observation.participants.push(2)],
    ['destinatario sin restricciones comprobadas', (x) => x.observation.restrictions.pop()],
    [
      'restricción dinámica indeterminada',
      (x) => (x.observation.restrictions[0].obligation = null),
    ],
    [
      'grupo indeterminado',
      (x) => {
        x.observation.allowedGroups = [1];
        x.observation.restrictions[0].groups = null;
      },
    ],
    ['entrega ajena al certificado', (x) => x.observation.submissions.push(8)],
  ];
  it.each(conflicts)('mantiene el resultado por confirmar ante %s', (_title, change) => {
    const x = sample();
    change(x);
    unknown(x);
  });
  it('diferencia faltantes y adicionales de la tabla visible aunque el total coincida', () => {
    const x = sample();
    x.observation.participants = [1, 3, 5, 20];
    expect(unknown(x).differences.participants).toEqual({
      common: [1, 3, 5],
      onlyLeft: [2],
      onlyRight: [20],
    });
  });
  it('aplica sección, excepciones individuales y agrupamientos solapados una vez', () => {
    const x = sample();
    x.observation.allowedGroups = [1, 2, 3];
    x.observation.restrictions[0].groups = [1, 2];
    x.observation.restrictions[1].individual = false;
    x.observation.restrictions[2].section = false;
    restrict(x, [1]);
    expect(reconcile(x)).toMatchObject({ expected: 1, certified: [1], submitted: [] });
    x.observation.submissions = [2];
    expect(unknown(x).differences.outside).toEqual([2]);
  });
  it('distingue conjunto vacío certificado, certificado ausente y cobertura limitada', () => {
    const x = sample();
    restrict(x, []);
    unknown(x);
    for (const r of x.observation.restrictions) r.availableNow = false;
    unknown(x);
    for (const r of x.observation.restrictions) r.obligation = false;
    expect(reconcile(x)).toMatchObject({
      expected: 0,
      certified: [],
      coverage: { state: 'disponible' },
    });
    unknown({ ...x, certificate: null });
    expect(reconcile({ ...x, saeko: null })).toMatchObject({
      expected: null,
      coverage: { state: 'insumo-pendiente' },
    });
    x.context.sources.saeko.version = '';
    expect(reconcile(x).coverage.state).toBe('insumo-pendiente');
  });
  it.each(['parcial', 'desconocido', 'fuera-de-cobertura'] as const)(
    'conserva entregas observadas en estado %s',
    (state) => {
      const x = sample();
      x.observation.coverage = { state, reason: 'Muestra limitada' };
      expect(reconcile(x)).toMatchObject({
        coverage: x.observation.coverage,
        expected: null,
        certified: null,
        submitted: [1, 3],
      });
    },
  );
  it('no elige por orden entre cuentas o decisiones duplicadas', () => {
    const x = sample();
    x.observation.accounts[0].id = 2;
    x.observation.restrictions[0].id = 2;
    const a = unknown(x);
    x.observation.accounts.reverse();
    x.observation.restrictions.reverse();
    expect(unknown(x)).toEqual(a);
    expect(a.active.map((user) => user.id)).not.toContain(2);
  });
  it('mantiene la muestra parcial aunque se conserve un certificado completo previo', () => {
    const x = sample();
    x.observation.participants.pop();
    x.observation.coverage = { state: 'parcial', reason: 'Falta una página' };
    const r = reconcile(x);
    expect(r).toMatchObject({
      expected: null,
      certified: null,
      coverage: x.observation.coverage,
      submitted: [1, 3],
    });
    expect(r.differences.participants?.onlyLeft).toEqual([5]);
  });
  it('coteja solo la actividad del certificado, sin compartir una instancia entre tipos', () => {
    const x = sample();
    const original = reconcile(x);
    for (const c of [x.context, x.observation.context]) c.activity = { ...x.modules[1] };
    unknown(x);
    x.certificate.context = structuredClone(x.context);
    x.certificate.reference = 'foro-ensayo';
    expect(reconcile(x).evidence?.context.activity).toEqual(x.modules[1]);
    expect(original.context.activity).toEqual(activity);
    expect(original.evidence?.reference).toBe('prueba-1');
  });
  it('no muta insumos, no duplica envíos y mantiene evidencia al permutar las entradas', () => {
    const x = sample();
    x.observation.submissions.push(1);
    const original = structuredClone(x);
    const a = reconcile(x);
    expect(x).toEqual(original);
    expect(a.submitted).toEqual([1, 3]);
    for (const rows of [
      x.modules,
      x.saeko.filas,
      x.spai.imparticiones,
      x.observation.accounts,
      x.observation.restrictions,
      x.observation.participants,
      x.observation.submissions,
      x.certificate.userIds,
    ])
      rows.reverse();
    expect(reconcile(x)).toEqual(a);
  });
});

describe('M10.4a · Evidencia reproducible del corte ficticio', () => {
  it('muestra cinco conjuntos, las vías de pertenencia y los límites de una restricción', () => {
    const x = sample();
    x.observation.allowedGroups = [1, 5];
    restrict(x, [1, 5]);
    x.observation.submissions = [1];
    const result = reconcile(x);
    expect({
      saeko: result.population?.saeko.map((a) => a.registration),
      excluded: result.population?.saeko.filter((a) => a.excluded).map((a) => a.registration),
      spai: result.population?.spai.map((a) => a.registration),
      active: result.active.map((a) => a.id),
      visible: result.visible,
      certified: result.certified,
      submitted: result.submitted,
      coverage: result.coverage.state,
      expected: result.expected,
    }).toEqual({
      saeko: ['TUP0001', 'TUP0002', 'TUP0003', 'TUP0004', 'TUP0005', 'TUP0006', 'TUP0007'],
      excluded: ['TUP0007'],
      spai: ['TUP0001', 'TUP0002', 'TUP0003', 'TUP0005'],
      active: [1, 2, 3, 5],
      visible: [1, 5],
      certified: [1, 5],
      submitted: [1],
      coverage: 'disponible',
      expected: 2,
    });
    expect(result.context).toEqual(x.context);
    expect(result.evidence).toEqual(x.certificate);
    expect(result.population?.course?.row).toBe(7);
    expect(result.population?.warnings.join()).toContain('TUP0006');
  });

  it('al cambiar un grupo mantiene la vía explícita si sigue acreditada por SPAI', () => {
    const x = sample();
    x.movements = [
      {
        id: 'traslado',
        at,
        cycle,
        kind: 'grupo',
        registration: 'TUP0001',
        group: '27-2 MBA 24 04A',
      },
    ];
    const r = reconcile(x);
    expect(r.population?.spai[0]).toEqual({
      registration: 'TUP0001',
      via: ['Matrícula explícita'],
    });
    expect(r.population?.history[0]).toMatchObject({ id: 'traslado', applied: true });
    // Sigue el vínculo individual, pero ya no hay nadie en el grupo base.
    expect(r.findings.join()).toContain('Grupo base');
    expect(r.expected).toBeNull();
  });

  it('admite el traslado con matrícula explícita cuando también se acredita el grupo base', () => {
    const x = sample();
    x.saeko.filas[2].grupo = x.saeko.filas[0].grupo;
    x.movements = [
      {
        id: 'traslado',
        at,
        cycle,
        kind: 'grupo',
        registration: 'TUP0001',
        group: '27-2 MBA 24 04A',
      },
    ];
    const r = reconcile(x);
    expect(r.population?.spai[0].via).toEqual(['Matrícula explícita']);
    expect(r.expected).toBe(4);
  });

  it('ordena los movimientos por instante y no duplica estudiantes tras reingreso', () => {
    const x = sample(after);
    x.movements = [
      { id: 'reingreso', kind: 'alta', cycle, at: after, student: x.saeko.filas[1] },
      { id: 'salida', kind: 'baja', cycle, at, registration: 'TUP0002' },
    ];
    const r = reconcile(x);
    expect(r.expected).toBe(4);
    expect(r.population?.history.map((h) => h.id)).toEqual(['salida', 'reingreso']);
    x.movements.reverse();
    expect(reconcile(x)).toEqual(r);
  });
});
