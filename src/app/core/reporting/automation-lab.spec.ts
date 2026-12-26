import {
  enrollmentAtCut,
  spaiLocator,
  type EnrolmentPath,
} from '../../../../scripts/moodle/audience/enrollment';
import {
  confirmedIdentity,
  curricularKey,
  socialResponsibility,
  masterMemberships,
  type Membership,
} from '../../../../scripts/moodle/audience/curricular-rules';
import { reviewCut } from '../../../../scripts/moodle/audience/review-cut';
import {
  configurationReport,
  storedConfiguration,
  configurationObservation,
} from '../../../../scripts/moodle/audience/configuration-report';
import { calendarIdentity } from '../../../../scripts/moodle/audience/calendar-integrity';
import { progression, type Placement } from '../../../../scripts/moodle/audience/meturs';
import { sample } from './audience-fixture';
import { calendarTestSheets } from './calendar-test-fixture';
import { parseCalendarSheets } from './calendar-xlsx';
import type { CalendarBlock } from './calendar-schedule';
import { locate, preselect, type CourseInput } from '../../../../scripts/moodle/audience/discovery';
import {
  certify,
  provider,
  type CommonRule,
  type Reading,
} from '../../../../scripts/moodle/audience/provider';
import {
  laboratoryReport,
  collectReport,
  type CourseEvidence,
  type Fact,
  type RecordSet,
} from '../../../../scripts/moodle/audience/indicators';
import { readerFromService } from '../../../../scripts/moodle/audience/moodle.mjs';
import type { Activity } from '../../../../scripts/moodle/audience/contract';

const at = '2027-02-25T12:00:00-05:00';
const submitted = '2027-02-09T12:00:00-05:00';
const expires = '2027-06-01T00:00:00-05:00';
const scope = { profile: 'sistemas', courses: ['701'], detail: true } as const;
function authority(...approved: CourseInput[]) {
  const references = new Map(
    approved.map((input) => [
      input.courseId,
      calendarIdentity(input, 'archivo aprobado de prueba', 'demo-1'),
    ]),
  );
  return Object.assign(() => 'demo-1', { calendar: (id: number) => references.get(id) });
}
const generation = authority(course());

function course(block: CalendarBlock = 'escolarizada', mode = 'Escolarizada'): CourseInput {
  const calendar = parseCalendarSheets(calendarTestSheets(), 'p02').batch;
  if (calendar?.tipo !== 'calendario') throw Error('Calendario ficticio inválido');
  // La plantilla general ejercita el formato. En esta muestra los bloques también cuadran.
  const rows = calendar.programacion!;
  for (const row of rows) {
    const group = rows.filter((r) => r.bloque === row.bloque && r.parcial === row.parcial);
    const weight = Math.floor(100 / group.length);
    row.ponderacion = weight + (group.indexOf(row) < 100 % group.length ? 1 : 0);
  }
  return {
    at,
    population: { rule: 'plan-v1' },
    cycle: 'p02',
    courseId: 701,
    offering: { ...sample().context.offering, program: 'DEMO-A', mode },
    qualification: {
      policy: {
        version: 'demo-27-2',
        cycle: '27-2',
        start: '27-1',
        periods: 3,
        durations: { 'DEMO-A': 9 },
      },
      inventory: 'completo',
      groups: [
        { group: sample().context.offering.group, program: 'DEMO-A' },
        { group: '27-2 PED 11 04A', program: 'DEMO-A' },
      ],
      placement: { term: 4, regular: true, plan: 'meturs', reference: 'asignación ficticia' },
      allocations: [1, 2, 3, 5].map((id) => ({
        id,
        cohort: sample().saeko.filas[id - 1].grupo,
        career: 'DEMO-A',
        program: 'DEMO-A',
        coordination: 'Norte',
        mode,
        placement: {
          term: 4,
          regular: id < 3,
          assignment: 'meturs',
          reference: 'constancia ' + id,
        },
      })),
    },
    link: {
      key: 'XYZ01',
      axiomaticReference: 'acta ficticia',
      title: 'Seminario ficticio',
      state: 'confirmada',
      cycle: 'p02',
      courseId: 701,
      plan: 'A',
      subjectId: 'CI',
      version: 'DEMO-1',
      sheet: 'Asignaciones ficticias',
      row: 7,
      block,
    },
    calendar,
    catalog: {
      tipo: 'catalogo',
      ciclo: 'p02',
      schemaVersion: 1,
      filas: [
        {
          VERSION: 'DEMO-1',
          VIGENTE_DESDE: '2026-12-01T00:00:00-05:00',
          VIGENTE_HASTA: null,
          PROGRAMA: 'DEMO-A',
          PLAN: 'A',
          ID_MATERIA: 'CI',
          CLAVE_VIGENTE: 'XYZ01',
          CLAVES_ANTERIORES: null,
          ASIGNATURA: 'Seminario ficticio',
          AREA: block === 'profesionalizante' ? 'PROFESIONALIZANTE' : 'TRANSVERSAL',
          ESTADO: 'DESARROLLADA',
          COMPARTIDA: 'NO',
          MEDIDA: 'UNIDAD',
          TOTAL: 7,
          DESARROLLADAS: 7,
          HOJA_ORIGEN: 'Origen',
          FILA_ORIGEN: 2,
        },
      ],
    },
    sections: [
      'UNIDAD 01',
      'u. 2',
      'Unid. III',
      'uNIDAD temática 4',
      'U05',
      'Semana',
      'Parcial 3',
    ].map((name, i) => ({
      name,
      modules: ['assign', 'forum', 'quiz'].map((modname, j) => ({
        id: 100 + i * 3 + j,
        instance: i + 1,
        modname,
        name:
          (i === 6 ? 'U-07 · ' : '') +
          ['Actividad de aprendizaje', 'FÓRO de participación', 'Cuestionario'][j],
        description: i === 5 ? '<p>Unidad&nbsp;VI</p>' : '',
      })),
    })),
  };
}

function certifyDi(
  input: CourseInput,
  level: 'especialidad' | 'licenciatura' | 'maestría',
  spai: Reading['spai'],
) {
  if (input.link.state !== 'confirmada') throw Error();
  const { link, offering } = input;
  const row = input.catalog.filas[0];
  offering.materia = 'Seminario ficticio';
  const literal = spaiLocator(offering, spai);
  if (!literal) throw Error('Falta fila SPAI ficticia');
  offering.numero = literal;
  link.evidence = {
    reference: 'dictamen demo',
    purpose: 'académica',
    memberships: [{ program: offering.program, plan: link.plan, level, track: 'otra' }],
  };
  input.di = {
    academic: true,
    specialtyApproved: level === 'especialidad',
    cycle: input.cycle,
    version: link.version,
    reference: 'edición ficticia',
    locator: literal,
    row: offering.row,
    materia: offering.materia,
    program: offering.program,
    plan: link.plan,
    regime: 'meturs',
    level,
    source: {
      level,
      program: row.PROGRAMA,
      plan: row.PLAN,
      key: row.CLAVE_VIGENTE,
      title: row.ASIGNATURA,
      sheet: row.HOJA_ORIGEN,
      row: row.FILA_ORIGEN,
      subjectId: row.ID_MATERIA,
      status: 'Finalizado',
    },
  };
  return input;
}
function specialty() {
  return certifyDi(course(), 'especialidad', sample(at).spai);
}

function courseWithDeadline(cmid: number, deadline: string) {
  const reference = course();
  reference.gradingDeadlines = { [cmid]: deadline };
  return reference;
}

function facts(kind: Activity['kind']): Fact[] {
  return [1, 2, 3, 5].map((id) => {
    const present = id < 3;
    const common = { id, book: null, grade: id === 1 ? 0 : null, at: present ? submitted : null };
    if (kind === 'foro')
      return {
        ...common,
        kind,
        initial: present ? 1 : 0,
        replies: present ? 2 : 0,
        evaluable: present,
      };
    if (kind === 'examen')
      return {
        ...common,
        kind,
        state: present ? 'finalizado' : 'sin-iniciar',
        manual: id === 2,
        pendingManual: id === 2,
        gradeState: id === 1 ? 'definitiva' : 'sin-nota',
      };
    return {
      ...common,
      kind,
      state: present ? 'definitiva' : 'sin-envío',
      book: id === 2 ? 0 : null,
    };
  });
}
function evidence(input = course()): CourseEvidence {
  const slots = locate(input).activities;
  const modules = slots.map(({ courseId, cmid, kind, instance }) => ({
    courseId,
    cmid,
    kind,
    instance,
  }));
  const records = slots.map((slot, i): RecordSet => {
    const x = sample(at);
    const ctx = x.context;
    ctx.offering = { ...input.offering };
    ctx.activity = modules[i];
    ctx.delivery = { from: slot.schedule.apertura, until: slot.schedule.corte };
    for (const ref of Object.values(ctx.sources)) ref.until = expires;
    const offering = x.spai.imparticiones[0];
    offering.modalidad = input.offering.mode;
    offering.carrera = input.offering.program;
    offering.matriculas = '';
    const reading: Reading = {
      context: ctx,
      saeko: x.saeko,
      saekoComplete: true,
      spai: x.spai,
      movements: [],
      courses: x.courses,
      modules,
      observation: {
        context: structuredClone(ctx),
        accounts: x.observation.accounts,
        participantScope: 'assignment',
        participants: [1, 2, 3, 5],
        submissions: [1, 2],
        coverage: { state: 'disponible' },
        direct: [3, 5].map((id) => ({
          id,
          courseId: input.courseId,
          reference: 'demo-' + id,
          from: ctx.sources.saeko.from,
          until: expires,
        })),
      },
    };
    const rule: CommonRule = {
      context: structuredClone(ctx),
      reference: 'modelo general',
      issuer: 'ficticio',
      verifiedAt: at,
      validUntil: expires,
      revoked: false,
      exceptions: [],
      restrictionsChecked: true,
      generation: generation(),
      moodleVersion: '405',
      manualException: slot.kind === 'examen' ? 'prueba histórica de excepción manual' : undefined,
    };
    return {
      reading,
      rule,
      facts: facts(slot.kind),
      teacherUntil: null,
      discussion:
        slot.kind === 'foro' ? { reference: 'discusión de laboratorio', grading: true } : undefined,
    };
  });
  return { input, records };
}

describe('M10.4c · Identificación sin captura manual', () => {
  it.each([
    ['escolarizada', 'Escolarizada'],
    ['escolarizada', 'Salud'],
    ['transversal1', 'Ejecutiva'],
    ['transversal2', 'Virtual'],
    ['profesionalizante', 'Posgrados'],
  ] as const)('reconoce las 21 actividades de %s para %s', (block, mode) => {
    const input = course(block, mode);
    const r = locate(input);
    expect(r.issues).toEqual([]);
    expect(r.activities).toHaveLength(21);
    for (const kind of ['tarea', 'foro', 'examen'])
      expect(r.activities.filter((a) => a.kind === kind).map((a) => a.schedule.unidad)).toEqual([
        'u01',
        'u02',
        'u03',
        'u04',
        'u05',
        'u06',
        'u07',
      ]);
    expect(r.activities.every((a) => a.schedule.bloque === block)).toBe(true);
    expect(r.activities[0].schedule.parcial !== null).toBe(block === 'escolarizada');
    input.sections.reverse().forEach((s) => s.modules.reverse());
    expect(locate(input)).toEqual(r);
  });
  it('contrasta fechas únicas del bloque y no desambigua con una apertura común', () => {
    const input = course();
    const activity = input.sections[5].modules[0];
    activity.description = 'Entrega del proyecto';
    const row = input.calendar.programacion!.find(
      (x) => x.bloque === 'escolarizada' && x.tipo === 'integradora' && x.unidad === 'u06',
    )!;
    activity.dates = [{ timestamp: Date.parse(row.apertura) / 1000 }];
    expect(locate(input).state).toBe('revisar');
    // El corte de la sexta coincide con la entrega de la séptima.
    activity.dates.push({ timestamp: Date.parse(row.corte) / 1000 });
    expect(locate(input).state).toBe('revisar');
    activity.dates[1].field = 'corte';
    expect(locate(input).state).toBe('identificada');
    activity.name = 'Unidad IV';
    expect(locate(input).state).toBe('revisar');
  });
  it('no promueve un foro de avisos a foro evaluable ni combina área y módulo distintos', () => {
    const input = course('transversal1', 'Ejecutiva');
    input.sections[0].modules[1].name = 'Foro de avisos';
    expect(locate(input).state).toBe('revisar');
    input.catalog.filas[0].AREA = 'PROFESIONALIZANTE';
    expect(locate(input).activities).toHaveLength(0);
  });
  it('no convierte orden, sección contradictoria o módulo oculto en una asignación', () => {
    const x = course();
    x.sections[0].modules[0].description = 'Unidad 3';
    x.sections[1].modules[2].visible = 0;
    x.sections[5].modules[1].description = 'Foro 6';
    expect(locate(x).activities).toHaveLength(18);
    expect(locate(x).state).toBe('revisar');
  });
  it('conserva incidencias de dos candidatos, CMID repetido e instancia repetida por tipo', () => {
    const x = course(),
      m = x.sections[0].modules[0];
    x.sections[0].modules.push({ ...m, id: 888, instance: 88 });
    expect(locate(x).activities).toHaveLength(20);
    expect(locate(x).issues.join()).toContain('varias instancias');
    x.sections[0].modules[3].id = m.id;
    expect(locate(x).activities).toEqual([]);
    x.sections[0].modules[3] = { ...m, id: 889 };
    expect(locate(x).activities).toEqual([]);
  });
  it('la actividad visible no acredita currículo ni desarrollo ni calendario propedéutico', () => {
    const x = course();
    x.catalog.filas[0].ESTADO = 'PENDIENTE';
    x.catalog.filas[0].DESARROLLADAS = 0;
    expect(locate(x)).toMatchObject({ development: 'PENDIENTE', state: 'identificada' });
    if (x.link.state !== 'confirmada') throw Error();
    x.link.block = null;
    expect(locate(x).state).toBe('revisar');
    x.link.block = 'escolarizada';
    x.link.plan = 'otro';
    expect(locate(x).state).toBe('revisar');
    x.link = { state: 'fuera' };
    expect(locate(x).state).toBe('excluida');
    x.link = { state: 'desconocida' };
    expect(locate(x).state).toBe('revisar');
  });
});

describe('M10.4c · Política común sin grupos internos', () => {
  it('concilia base, compartida, directas de regular y C.A. y separa personal y servicio', () => {
    const { reading, rule } = evidence().records[0];
    reading.observation.accounts.push(
      { id: 99, role: 'service', state: 'active' },
      { id: 98, role: 'staff', staffType: 'docente', state: 'active' },
      { id: 97, role: 'staff', staffType: 'administrativo', state: 'active' },
    );
    const r = certify(reading, rule);
    expect(r.findings).toEqual([]);
    expect(r.certified).toEqual([1, 2, 3, 5]);
    expect(r.decisions.every((d) => d.groups === null && d.group)).toBe(true);
    expect(r.membership).toMatchObject([
      { via: ['Grupo base'] },
      { via: ['Comparte con'] },
      { direct: true, ca: false },
      { direct: true, ca: true },
    ]);
    expect(r.nonStudents).toEqual(['técnica', 'docente', 'administrativo']);
    expect(r.synchronization).toBe('sincronización de cohorte');
  });
  it('Salud requiere cotejo después de un cambio, sin retirar automáticamente la cuenta', () => {
    const { reading, rule } = evidence(course('escolarizada', 'Salud')).records[0];
    expect(certify(reading, rule).expected).toBe(4);
    reading.movements.push({
      id: 'm',
      cycle: 'p02',
      at,
      kind: 'grupo',
      registration: 'TUP0002',
      group: '27-2 MBA 24 04A',
    });
    const r = certify(reading, rule);
    expect(r).toMatchObject({
      expected: null,
      synchronization: 'sin sincronización',
      compareAgain: true,
    });
    expect(r.assignment?.unresolved.onlyRight).toContain('TUP0002');
    expect(r.active).toHaveLength(4);
  });
  it('no interpreta discrepancias como bajas ni como directas', () => {
    const { reading, rule } = evidence().records[0];
    reading.observation.accounts[0].username = 'TUP0999';
    const r = certify(reading, rule);
    expect(r.expected).toBeNull();
    expect(r.assignment?.unresolved).toMatchObject({
      onlyLeft: ['TUP0001'],
      onlyRight: ['TUP0999'],
    });
    expect(r.population?.history).toEqual([]);
  });
  it('exige constancia para cada excepción y cotejo de participantes', () => {
    const { reading, rule } = evidence().records[0];
    rule.exceptions = [{ id: 5, reference: '' }];
    reading.observation.participants = [1, 2, 3];
    expect(certify(reading, rule).expected).toBeNull();
    rule.exceptions[0].reference = 'excepción A';
    expect(certify(reading, rule).certified).toEqual([1, 2, 3]);
    reading.observation.participants.push(5);
    expect(certify(reading, rule).expected).toBeNull();
  });
  it('rechaza sustituciones con el mismo total, alcance obsoleto y vencimiento exacto', () => {
    const { reading, rule } = evidence().records[0];
    let revision: string | null = generation(),
      time = Date.parse(at);
    const make = () =>
      provider(
        reading,
        rule,
        () => revision,
        () => time,
      );
    const p = make();
    const req = {
      courseId: 701,
      activity: { id: 1, cmid: 100 },
      site: { userid: 99, version: '405' },
      activeUserIds: [5, 3, 2, 1],
    };
    expect(p.readAudience(req)?.userIds).toEqual([1, 2, 3, 5]);
    expect(p.readAudience({ ...req, activeUserIds: [1, 2, 3, 4] })).toBeUndefined();
    expect(p.readAudience({ ...req, activity: { id: 1, cmid: 101 } })).toBeUndefined();
    expect(p.readAudience({ ...req, site: { userid: 98, version: '405' } })).toBeUndefined();
    revision = null;
    expect(p.isCurrent()).toBe(false);
    revision = generation();
    expect(p.readAudience(req)).toBeUndefined();
    time = Date.parse(expires) - 1;
    const p2 = make();
    expect(p2.isCurrent()).toBe(true);
    time++;
    expect(p2.isCurrent()).toBe(false);
  });
  it('ejercita el contrato readAudience con el lector real y transporte exclusivamente ficticio', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(at));
    try {
      const { reading, rule } = evidence().records[0];
      const ids = reading.observation.participants;
      const answers: Record<string, unknown> = {
        mod_assign_get_assignments: {
          courses: [
            {
              id: 701,
              fullname: 'Ficticio',
              assignments: [
                {
                  id: 1,
                  cmid: 100,
                  name: 'Tarea',
                  teamsubmission: 0,
                  nosubmissions: 0,
                  blindmarking: 0,
                  grade: 10,
                },
              ],
            },
          ],
        },
        core_webservice_get_site_info: { userid: 99, version: '405', functions: [] },
        core_enrol_get_enrolled_users: reading.observation.accounts,
        mod_assign_get_submissions: {
          assignments: [
            {
              assignmentid: 1,
              submissions: ids
                .slice(0, 2)
                .map((userid) => ({ userid, attemptnumber: 0, status: 'submitted' })),
            },
          ],
        },
        mod_assign_get_grades: { assignments: [{ assignmentid: 1, grades: [] }] },
        mod_assign_list_participants: ids.map((id) => ({
          id,
          submissionstatus: id <= 2 ? 'submitted' : 'new',
          submitted: id <= 2,
        })),
      };
      let current = true;
      const p = provider(reading, rule, () => (current ? generation() : null));
      const reader = readerFromService(async (method) => {
        if (!Object.hasOwn(answers, method)) throw Error(method);
        return answers[method];
      }, p.readAudience);
      const saved = await reader.snapshot(1, { courseId: 701 });
      expect(saved.expectedCount).toBe(4);
      current = false;
      expect((await reader.snapshot(1, { courseId: 701 })).expectedCount).toBeNull();
      expect(saved.expectedCount).toBe(4);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('M10.5 · Indicadores y desgloses ficticios', () => {
  it('concilia pares y avance ponderado por unidad, tipo, curso, actividad y detalle', () => {
    const x = evidence();
    const r = laboratoryReport([x], scope, generation);
    expect(r.issues).toEqual([]);
    expect(r.summary).toMatchObject({
      expected: 84,
      graded: 21,
      pending: 21,
      absent: 42,
      bookOnly: 7,
      withoutTeacherDeadline: 21,
      progress: { value: 50 },
    });
    expect(r.byKind).toHaveLength(3);
    expect(r.byUnit).toHaveLength(7);
    expect(r.byActivity).toHaveLength(21);
    expect(r.detail).toHaveLength(84);
    for (const rows of [r.byKind, r.byUnit, r.byActivity, r.byCourse, r.byCohort]) {
      for (const k of [
        'expected',
        'graded',
        'pending',
        'absent',
        'late',
        'bookOnly',
        'withoutTeacherDeadline',
      ] as const)
        expect(rows.reduce((n, row) => n + (row[k] ?? Number.NaN), 0)).toBe(r.summary?.[k]);
    }
    expect(r.detail?.filter((p) => p.state === 'pendiente')).toHaveLength(21);
    expect(laboratoryReport([x, x], scope, generation).summary).toBeNull();
  });
  it('separa borrador, reentrega pendiente, foro no acreditado, examen en curso y plazo docente', () => {
    const x = evidence();
    const [task, forum, quiz] = x.records;
    task.teacherUntil = at;
    x.input.gradingDeadlines = { [task.reading.context.activity.cmid]: at };
    const generation = authority(courseWithDeadline(task.reading.context.activity.cmid, at));
    task.facts[3] = { id: 5, kind: 'tarea', state: 'borrador', grade: null, at: submitted };
    quiz.facts[2] = {
      id: 3,
      kind: 'examen',
      state: 'en-curso',
      grade: null,
      at: submitted,
      manual: null,
      pendingManual: null,
      gradeState: 'sin-nota',
    };
    task.facts[1].at = at;
    const r = laboratoryReport([x], scope, generation);
    expect(r.summary).toMatchObject({ absent: 41, drafts: 1, inProgress: 1, overdue: 1, late: 1 });
    forum.facts[1] = {
      id: 2,
      kind: 'foro',
      grade: null,
      initial: 1,
      replies: 0,
      evaluable: null,
      at: submitted,
    };
    expect(laboratoryReport([x], scope, generation).summary).toBeNull();
  });
  it('concilia modalidades con denominadores distintos, evita una media de porcentajes y separa lo excluido', () => {
    const first = evidence(),
      input = course('escolarizada', 'Salud');
    input.courseId = 702;
    if (input.link.state !== 'confirmada') throw Error();
    input.link.courseId = 702;
    const second = evidence(input);
    for (const record of second.records) {
      record.reading.courses[0].id = 702;
      record.reading.observation.submissions = [1];
      record.facts[1] = { ...record.facts[2], id: 2 };
    }
    const both = { ...scope, courses: ['701', '702'] };
    let generation = authority(course(), structuredClone(input));
    const r = laboratoryReport([first, second], both, generation);
    expect(r.issues).toEqual([]);
    expect(r.byCourse.map((c) => c.progress.value)).toEqual([50, 100]);
    expect(r.summary?.progress).toMatchObject({
      value: 67,
      ratio: { numerator: 42, denominator: 63 },
    });
    expect(
      laboratoryReport([first, second], scope, generation).detail?.every((p) => p.courseId === 701),
    ).toBe(true);
    // Dos calendarios válidos por separado no necesariamente pertenecen al mismo corte.
    const edition = {
      cycle: '27-2',
      version: 'v1',
      from: '2027-01-01T00:00:00-05:00',
      until: '2027-05-01T00:00:00-05:00',
    };
    const combined = () => laboratoryReport([first, second], both, generation).summary?.expected;
    first.input.calendarEdition = first.input.calendar.edicion = edition;
    expect(combined()).toBeUndefined();
    second.input.calendarEdition = second.input.calendar.edicion = { ...edition, version: 'v2' };
    expect(combined()).toBeUndefined();
    second.input.calendarEdition = second.input.calendar.edicion = {
      ...edition,
      until: '2027-05-02T00:00:00-05:00',
    };
    expect(combined()).toBeUndefined();
    second.input.calendarEdition = second.input.calendar.edicion = { ...edition };
    generation = authority(structuredClone(first.input), structuredClone(second.input));
    expect(combined()).toBe(168);
    const original = structuredClone(second);
    const changed = second.input.calendar.programacion![0];
    changed.entrega = '2027-02-08T23:59:00-05:00';
    expect(laboratoryReport([first, second], both, generation).summary).toBeNull();
    expect(laboratoryReport([first, original], both, generation).summary?.late).toBe(0);
    // Incluso dos referencias válidas por separado no deben producir una suma incoherente.
    const conflicting = authority(first.input, second.input);
    expect(laboratoryReport([first, second], both, conflicting).summary).toBeNull();
    second.input.link = { state: 'fuera' };
    expect(laboratoryReport([first, second], both, generation)).toMatchObject({
      excluded: 1,
      summary: { expected: 84 },
    });
    second.input.link = { state: 'desconocida' };
    expect(laboratoryReport([first, second], both, generation).summary).toBeNull();
  });
  it('rechaza un cambio entre la lectura de envíos y el desglose de la evidencia', () => {
    const x = evidence();
    x.records[1].reading.observation.submissions = [1, 3];
    expect(laboratoryReport([x], scope, generation).summary).toBeNull();
  });
  it('respeta ámbito, detalle y revocación sin divulgar cifras no acreditadas', () => {
    const x = evidence();
    expect(laboratoryReport([x], { ...scope, courses: [] }, generation).summary).toBeNull();
    expect(laboratoryReport([x], { ...scope, detail: false }, generation).detail).toBeNull();
    let calls = 0;
    expect(
      laboratoryReport([x], scope, () => (++calls === 1 ? generation() : null)).summary,
    ).toBeNull();
    x.records[2].rule.revoked = true;
    expect(laboratoryReport([x], scope, generation).summary).toBeNull();
  });
  it('conserva un vacío certificado y rechaza ausencias de evidencia o sustitución de persona', () => {
    const x = evidence(),
      rec = x.records[0];
    rec.facts = [];
    expect(laboratoryReport([x], scope, generation).summary).toBeNull();
    rec.rule.exceptions = rec.reading.observation.participants.map((id) => ({
      id,
      reference: 'dispensa',
    }));
    rec.reading.observation.participants = [];
    rec.reading.observation.submissions = [];
    expect(laboratoryReport([x], scope, generation).byActivity[0]).toMatchObject({
      expected: 0,
      progress: { value: null },
    });
    x.records[1].facts[3].id = 1;
    expect(laboratoryReport([x], scope, generation).summary).toBeNull();
  });
});

describe('M10.4c → M10.5 · recorrido sintético', () => {
  it('encuentra las instancias sin pasar IDs al lanzador y omite cursos ajenos o excluidos', async () => {
    const x = evidence(specialty()),
      excluded = course(),
      other = course();
    excluded.courseId = 702;
    excluded.link = { state: 'fuera' };
    other.courseId = 703;
    const calls = new Set<number>();
    const report = await collectReport(
      [excluded, other, x.input],
      () => ({ ...scope, courses: ['701', '702'] }),
      authority(specialty()),
      async (slot) => {
        expect(slot.courseId).toBe(701);
        calls.add(slot.cmid);
        return x.records.find((r) => r.reading.context.activity.cmid === slot.cmid)!;
      },
      () => Date.parse(at),
      (id) => id === 701,
    );
    expect(calls.size).toBe(21);
    expect(report.summary?.expected).toBe(84);
    expect(report.excluded).toBe(1);
  });
  it('rechaza la revocación durante la lectura y la caducidad al consolidar', async () => {
    const x = evidence(specialty());
    let access = true;
    await expect(
      collectReport(
        [x.input],
        () => (access ? scope : { ...scope, courses: [] }),
        authority(specialty()),
        async () => {
          access = false;
          return x.records[0];
        },
        () => Date.parse(at),
        () => true,
      ),
    ).rejects.toThrow('ámbito');
    let time = Date.parse(at);
    x.records[0].rule.validUntil = '2027-02-25T12:01:00-05:00';
    await expect(
      collectReport(
        [x.input],
        () => scope,
        authority(specialty()),
        async (slot) => {
          const record = x.records.find((r) => r.reading.context.activity.cmid === slot.cmid)!;
          if (record === x.records.at(-1)) time += 60000;
          return record;
        },
        () => time,
        () => true,
      ),
    ).rejects.toThrow('consolidación');
  });
  it('no confirma una población con una tabla de acceso temporal en lugar de obligación', () => {
    const { reading, rule } = evidence().records[0];
    reading.observation.participantScope = 'access';
    expect(certify(reading, rule).certified).toBeNull();
  });
});

it('el libro sin observar no equivale a cero ni cambia el avance de evaluación', () => {
  const x = evidence();
  delete x.records[0].facts[1].book;
  expect(laboratoryReport([x], scope, generation).summary).toMatchObject({
    bookOnly: null,
    pending: 21,
    progress: { value: 50 },
  });
});
it('no confunde una fecha futura o en plazo con incumplimiento', () => {
  for (const [cut, field] of [
    ['2027-01-01T12:00:00-05:00', 'future'],
    ['2027-01-21T12:00:00-05:00', 'inWindow'],
  ] as const) {
    const x = evidence();
    x.input.at = cut;
    for (const r of x.records) {
      r.rule.verifiedAt = cut;
      for (const c of [r.rule.context, r.reading.context, r.reading.observation.context])
        c.at = cut;
      r.reading.observation.submissions = [];
      r.facts = r.facts.map((f) => ({ ...r.facts[3], id: f.id }));
    }
    expect(laboratoryReport([x], scope, generation).summary).toMatchObject({
      [field]: 84,
      absent: 0,
      pending: 0,
      progress: { value: null },
    });
  }
});

describe('METURS · generación, alcance y cobertura de laboratorio', () => {
  it.each([
    ['27-1', 1],
    ['27-2', 2],
    ['27-3', 3],
    ['28-1', 4],
    ['30-1', 9],
  ] as const)('limita %s por duración y conserva la referencia histórica', (cycle, limit) => {
    const policy = { ...course().qualification.policy, cycle, durations: { CORTO: 3, LARGO: 9 } };
    for (const [program, duration] of Object.entries(policy.durations)) {
      for (let term = 1; term <= duration; term++) {
        expect(progression(policy, program, { term, regular: true })).toEqual({
          plan: term <= limit ? 'meturs' : 'anterior',
          limit: Math.min(limit, duration),
          confirmed: false,
        });
      }
      expect(progression(policy, program, { term: duration + 1, regular: true }).plan).toBe(
        'insuficiente',
      );
    }
  });
  it('respeta generación acreditada, cambios de modalidad, recursamiento y declaraciones contradictorias', () => {
    const policy = course().qualification.policy;
    const place = { term: 1, regular: false, reference: 'acta de cambio' };
    const classify = (values: Partial<Placement>) =>
      progression(policy, 'DEMO-A', { ...place, ...values }).plan;
    expect(classify({})).toBe('insuficiente');
    expect(classify({ admission: '26-3' })).toBe('anterior');
    expect(classify({ term: 5, admission: '27-1' })).toBe('meturs');
    expect(classify({ admission: '27-3' })).toBe('insuficiente');
    expect(classify({ assignment: 'anterior', plan: 'meturs' })).toBe('ambigua');
    expect(classify({ assignment: 'meturs', reference: '' })).toBe('insuficiente');
  });
  it('una misma materia con actividades no habilita el plan anterior ni convierte inferencias en indicadores', () => {
    const x = evidence();
    const q = x.input.qualification;
    q.placement = { term: 1, regular: true };
    expect(laboratoryReport([x], scope, generation).summary).toBeNull();
    q.placement.plan = 'anterior';
    q.placement.reference = 'resolución';
    expect(locate(x.input).coverage).toBe('plan anterior');
    expect(laboratoryReport([x], scope, generation)).toMatchObject({ summary: null, excluded: 1 });
    q.placement.plan = 'meturs';
    expect(locate(x.input).coverage).toBe('acreditada');
    q.allocations[0].placement.assignment = 'anterior';
    expect(laboratoryReport([x], scope, generation).summary?.expected).toBe(63);
    q.exception = 'dispensa de curso';
    expect(locate(x.input).coverage).toBe('excepción');
  });
  it('separa falta acreditada de visibilidad parcial, vínculo desconocido, excepción y desarrollo pendiente', () => {
    const x = evidence(),
      input = x.input,
      q = input.qualification;
    input.sections[0].modules.pop();
    expect(locate(input).coverage).toBe('implementación incompleta');
    expect(laboratoryReport([x], scope, generation).summary).toBeNull();
    q.inventory = 'parcial';
    expect(locate(input).coverage).toBe('insuficiente');
    q.inventory = 'sin vínculo';
    expect(locate(input).coverage).toBe('sin vínculo Moodle');
    q.inventory = 'completo';
    input.sections[1].modules[1].visible = 0;
    expect(locate(input).coverage).toBe('insuficiente');
    input.sections[1].modules[1].visible = 1;
    q.exemptions = [{ unit: 'u01', type: 'examen', reference: 'dictamen' }];
    expect(locate(input).coverage).toBe('acreditada');
    expect(locate(input).activities).toHaveLength(20);
    input.catalog.filas[0].ESTADO = 'PENDIENTE';
    input.catalog.filas[0].DESARROLLADAS = 0;
    expect(locate(input).coverage).toBe('desarrollo pendiente');
    expect(laboratoryReport([x], scope, generation).summary).toBeNull();
  });
  it('exige vigencia, clasificación y equivalencia acreditada aunque la clave y el título coincidan', () => {
    const x = course(),
      row = x.catalog.filas[0];
    if (x.link.state !== 'confirmada') throw Error();
    delete x.link.axiomaticReference;
    // La equivalencia histórica ya fue ratificada por Sistemas.
    expect(locate(x).coverage).toBe('acreditada');
    row.AREA = 'OTRA';
    expect(locate(x).coverage).toBe('insuficiente');
    row.AREA = 'GENERICA';
    x.link.variantReference = 'dictamen de variante';
    x.link.key = 'ANT';
    expect(locate(x).coverage).toBe('ambigua');
    row.CLAVES_ANTERIORES = 'ANT';
    expect(locate(x).coverage).toBe('acreditada');
    row.VIGENTE_HASTA = at;
    expect(locate(x).coverage).toBe('insuficiente');
  });
  it('la profesionalizante permite varios grupos de la misma carrera y directas individuales sin universalizarse', () => {
    const x = course('profesionalizante', 'Ejecutiva');
    const generation = authority(course('profesionalizante', 'Ejecutiva'));
    const q = x.qualification;
    q.policy.durations['DEMO-B'] = 6;
    for (const a of q.allocations.slice(2)) a.program = a.career = 'DEMO-B';
    expect(locate(x)).toMatchObject({ scope: 'específica', coverage: 'acreditada' });
    const r = laboratoryReport([evidence(x)], scope, generation);
    expect(r.summary?.expected).toBe(84);
    expect(r.byCareer.map((a) => a.expected)).toEqual([42, 42]);
    q.groups[1].program = 'DEMO-B';
    expect(locate(x).issues.join()).toContain('Profesionalizante compartida');
    expect(laboratoryReport([evidence(x)], scope, generation).summary).toBeNull();
    q.groups[1].program = 'DEMO-A';
    const row = x.catalog.filas[0];
    row.PROGRAMA = 'DEMO-B';
    expect(locate(x).coverage).toBe('ambigua');
    x.catalog.filas.push({ ...row, PROGRAMA: 'DEMO-A', ID_MATERIA: 'OTRA' });
    expect(locate(x).coverage).toBe('ambigua');
    if (x.link.state !== 'confirmada') throw Error();
    x.link.subjectId = 'OTRA';
    expect(locate(x).coverage).toBe('acreditada');
  });
  it.each(['GENERICA', 'AXIOMATICA'] as const)(
    '%s en Salud y carrera nueva conserva los pares únicos en ambos ámbitos',
    (area) => {
      const x = course('escolarizada', 'Salud'),
        q = x.qualification;
      const row = x.catalog.filas[0];
      row.AREA = area;
      if (x.link.state !== 'confirmada') throw Error();
      x.link.key = row.CLAVE_VIGENTE = area === 'GENERICA' ? 'GEN003' : 'AX003';
      row.PROGRAMA = 'DEMO-ORIGEN';
      q.policy.durations['DEMO-NUEVA'] = 5;
      q.groups[1].program = 'DEMO-NUEVA';
      for (const a of q.allocations.filter((a) => a.id === 2 || a.id === 5)) {
        a.program = a.career = 'DEMO-NUEVA';
        a.coordination = 'Sur';
      }
      const generation = authority(course('escolarizada', 'Salud'));
      const courseData = evidence(x);
      const all = laboratoryReport([courseData], scope, generation);
      expect(all.summary).toMatchObject({ participants: 4, expected: 84, graded: 21, pending: 21 });
      expect(new Set(all.detail?.map((p) => [p.courseId, p.cmid, p.id].join('/'))).size).toBe(84);
      for (const rows of [
        all.byProgram,
        all.byCareer,
        all.byMode,
        all.byCoordination,
        all.byCohort,
      ]) {
        for (const key of ['expected', 'graded', 'pending', 'absent', 'late', 'bookOnly'] as const)
          expect(rows.reduce((n, r) => n + r[key]!, 0)).toBe(all.summary?.[key]);
      }
      const restricted = { ...scope, profile: 'coordinacion' as const };
      expect(laboratoryReport([courseData], restricted, generation).summary).toBeNull();
      const grants = [{ career: 'DEMO-NUEVA', mode: 'Salud' }];
      const south = laboratoryReport(
        [courseData],
        { ...restricted, grants: [...grants, ...grants] },
        generation,
      );
      expect(south.summary).toMatchObject({ expected: 42, graded: 0, pending: 21 });
      expect(south.byCoordination.map((a) => a.key)).toEqual(['Sur']);
      expect(south.detail?.every((p) => [2, 5].includes(p.id))).toBe(true);
      if (x.link.state !== 'confirmada') throw Error();
      x.link.allowedPrograms = ['DEMO-A'];
      expect(locate(x).coverage).toBe('ambigua');
    },
  );
  it('un corte histórico conserva su política, sin reutilizar ámbitos revocados o atribuciones ambiguas', () => {
    const x = evidence(),
      saved = structuredClone(x);
    x.input.qualification.policy.version = 'otra';
    x.input.qualification.allocations.push(x.input.qualification.allocations[0]);
    expect(laboratoryReport([x], scope, generation).summary).toBeNull();
    expect(laboratoryReport([saved], scope, generation).summary?.expected).toBe(84);
    expect(laboratoryReport([saved], { ...scope, grants: [] }, generation).detail).toBeNull();
  });
});

it('no pide evidencias de otra carrera y descarta una revocación durante la consulta', async () => {
  const x = evidence(specialty());
  const restricted = { ...scope, profile: 'coordinacion' as const };
  let grants = [{ career: 'DEMO-B' }];
  const authorize = () => ({ ...restricted, grants });
  let calls = 0;
  const read = async () => {
    calls++;
    grants = [];
    return x.records[0];
  };
  expect(
    (await collectReport([x.input], authorize, authority(specialty()), read, Date.now, () => true))
      .summary,
  ).toBeNull();
  expect(calls).toBe(0);
  grants = [{ career: 'DEMO-A' }];
  await expect(
    collectReport([x.input], authorize, authority(specialty()), read, Date.now, () => true),
  ).rejects.toThrow(/ámbito/);
  expect(calls).toBe(1);
});
it('contrasta fechas tipadas con el calendario y rechaza un programa SPAI omitido', () => {
  const x = evidence();
  x.input.sections[0].modules[0].dates = [{ field: 'corte', timestamp: 1 }];
  expect(locate(x.input).coverage).toBe('insuficiente');
  delete x.input.sections[0].modules[0].dates;
  x.input.qualification.groups.pop();
  expect(laboratoryReport([x], scope, generation).summary).toBeNull();
});

it.each([
  ['escolarizada', 'Escolarizada'],
  ['transversal2', 'Virtual'],
] as const)(
  'retiene un bloque %s con ponderaciones individuales válidas que no suman cien',
  (block, mode) => {
    const x = evidence(course(block, mode));
    const first = x.input.calendar.programacion!.find((r) => r.bloque === block)!;
    first.ponderacion += 1;
    expect(locate(x.input).coverage).toBe('insuficiente');
    expect(laboratoryReport([x], scope, generation).summary).toBeNull();
  },
);
it('rechaza parciales incompatibles incluso si sus actividades suman cien', () => {
  const x = course();
  for (const row of x.calendar.programacion!)
    if (row.parcial) row.parcial = row.parcial.replace('40%', '30%');
  expect(locate(x).coverage).toBe('insuficiente');
});

describe('Revisión de Sistemas · contrato de laboratorio', () => {
  it('conserva el curso al añadir Avisos acreditado y no descarta un foro académico por el título', () => {
    const x = course();
    const forum = x.sections[0].modules[1];
    const extra = {
      ...forum,
      name: 'Avisos',
      id: 999,
      instance: 99,
      purpose: {
        type: 'informativo' as const,
        reference: 'dictamen',
        courseId: 701,
        cmid: 999,
        instance: 99,
        modname: 'forum',
      },
    };
    x.sections[0].modules.push(extra);
    expect(locate(x).coverage).toBe('acreditada');
    expect(locate(x).activities).toHaveLength(21);
  });
  it('clasifica plan anterior sin vínculo DI', () => {
    const x = course();
    x.link = { state: 'desconocida' };
    x.qualification.placement.plan = 'anterior';
    expect(locate(x).coverage).toBe('plan anterior');
  });
  it('no adquiere un curso si la cohorte de la concesión es otra', async () => {
    const x = evidence();
    let calls = 0;
    const report = await collectReport(
      [x.input],
      () => ({
        ...scope,
        profile: 'coordinacion',
        grants: [{ career: 'DEMO-A', mode: 'Escolarizada', cohort: 'otra' }],
      }),
      generation,
      async (s) => {
        calls++;
        return x.records.find((r) => r.reading.context.activity.cmid === s.cmid)!;
      },
      () => Date.parse(at),
      () => true,
    );
    expect(calls).toBe(0);
    expect(report.summary).toBeNull();
  });
  it('la calificación manual definitiva en cero no queda pendiente', () => {
    const x = evidence();
    const fact = x.records[2].facts[1];
    Object.assign(fact, { grade: 0, manual: true, pendingManual: false, gradeState: 'definitiva' });
    expect(laboratoryReport([x], scope, generation).summary).toMatchObject({
      graded: 22,
      pending: 20,
    });
  });
});

it('distingue bienvenida, complementos y finalidad desconocida sin resolver por título', () => {
  const x = course();
  const forum = x.sections[0].modules[1];
  forum.name = 'Foro de bienvenida y avisos de la unidad';
  forum.purpose = {
    type: 'evaluable',
    reference: 'programa',
    courseId: 701,
    cmid: forum.id,
    instance: forum.instance,
    modname: 'forum',
  };
  const add = (
    modname: string,
    name: string,
    id: number,
    type: 'informativo' | 'complementario',
  ) => {
    const extra = {
      ...forum,
      id,
      instance: id,
      name,
      modname,
      purpose: { type, reference: 'metadato', courseId: 701, cmid: id, instance: id, modname },
    };
    x.sections[0].modules.push(extra);
    return extra;
  };
  const extra = add('forum', 'Bienvenida', 401, 'informativo');
  add('page', 'Guía complementaria', 402, 'complementario');
  add('forum', 'Avisos', 403, 'informativo');
  expect(locate(x).coverage).toBe('acreditada');
  expect(laboratoryReport([evidence(x)], scope, generation).summary?.expected).toBe(84);
  extra.purpose.courseId = 702;
  expect(locate(x).coverage).toBe('insuficiente');
  extra.purpose.courseId = 701;
  const unknown = {
    ...extra,
    id: 404,
    instance: 404,
    purpose: undefined,
    name: 'Actividad adicional',
  };
  x.sections[0].modules.push(unknown);
  expect(locate(x).issues.join()).toContain('varias instancias');
  unknown.modname = 'plugin-no-clasificado';
  expect(locate(x).coverage).toBe('insuficiente');
});

it.each([
  [false, false, 'definitiva', 0, 0],
  [true, false, 'definitiva', 9, 0],
  [true, true, 'provisional', 0, 1],
  [true, true, 'sin-nota', null, 1],
  [true, null, 'desconocida', null, null],
  [true, false, 'provisional', 4, null],
  [false, true, 'provisional', 4, null],
  [true, true, 'definitiva', 4, null],
  [false, false, 'sin-nota', null, null],
] as const)(
  'examen manual %s, pendiente %s, estado %s, nota %s',
  (manual, pendingManual, gradeState, grade, pending) => {
    const x = evidence();
    const fact = x.records[2].facts[1];
    if (fact.kind !== 'examen') throw Error();
    x.records[2].facts[1] = { ...fact, manual, pendingManual, gradeState, grade };
    const result = laboratoryReport([x], scope, generation);
    if (pending === null) expect(result.summary).toBeNull();
    else expect(result.summary).toMatchObject({ graded: 22 - pending, pending: 20 + pending });
  },
);

it('separa servicio de curso de proyección, adquisición y recuperación por cohorte', async () => {
  const x = evidence(specialty());
  let calls = 0;
  const read = async (s: Activity) => {
    calls++;
    return x.records.find((r) => r.reading.context.activity.cmid === s.cmid)!;
  };
  const grant = { career: 'DEMO-A', mode: 'Escolarizada', cohort: '27-2 PED 11 04A' };
  const authorize = () => ({ ...scope, profile: 'coordinacion' as const, grants: [grant] });
  const clock = () => Date.parse(at);
  await expect(
    collectReport([x.input], authorize, authority(specialty()), read, clock),
  ).rejects.toThrow('ámbito');
  expect(calls).toBe(0);
  const report = await collectReport(
    [x.input],
    authorize,
    authority(specialty()),
    read,
    clock,
    (id) => id === 701,
  );
  expect(calls).toBe(21);
  expect(report.summary).toMatchObject({ expected: 21, participants: 1, pending: 21 });
  expect(report.detail?.every((p) => p.id === 2)).toBe(true);
  grant.cohort = '27-2 MBA 24 04A';
  expect(
    laboratoryReport([x], authorize(), authority(specialty())).detail?.every((p) => p.id === 3),
  ).toBe(true);
  grant.cohort = 'otra';
  expect(laboratoryReport([x], authorize(), authority(specialty())).summary).toBeNull();
  expect(calls).toBe(21);
  grant.cohort = '27-2 PED 11 04A';
  await expect(
    collectReport([x.input], authorize, authority(specialty()), read, clock, () => calls < 22),
  ).rejects.toThrow('ámbito');
  expect(calls).toBe(22);
});

it.each([
  ['27-3', 4, '2027-05-01', '2027-09-01'],
  ['28-1', 8, '2027-09-01', '2028-01-01'],
] as const)(
  'exige la edición correcta antes de descubrir actividades de %s',
  (cycle, offset, start, end) => {
    const input = course();
    const shift = (date: string) =>
      date.replace(
        /2027-0([1-4])-/g,
        (_, m) => '2027-' + String(Number(m) + offset).padStart(2, '0') + '-',
      );
    input.cycle =
      input.catalog.ciclo =
      input.calendar.ciclo =
      input.qualification.policy.cycle =
        cycle;
    if (input.link.state !== 'confirmada') throw Error('Falta el vínculo ficticio');
    input.link.cycle = cycle;
    input.at = shift(input.at);
    const edition = {
      cycle,
      version: 'demo',
      from: start + 'T00:00:00-05:00',
      until: end + 'T00:00:00-05:00',
    };
    input.calendarEdition = edition;
    input.calendar.edicion = { ...edition };
    for (const row of input.calendar.programacion!) {
      row.apertura = shift(row.apertura);
      row.corte = shift(row.corte);
      if (row.entrega) row.entrega = shift(row.entrega);
    }
    expect(locate(input).issues).toEqual([]);
    expect(locate(input).activities).toHaveLength(21);
    input.calendar.edicion.version = 'anterior';
    expect(locate(input).activities).toEqual([]);
  },
);

describe('Contenido del calendario y autoridad independiente del corte', () => {
  it('rechaza una modificación aun cuando solo se lea un curso, sin adquirir evidencias', async () => {
    const original = evidence(specialty());
    const edited = structuredClone(original);
    edited.input.calendar.programacion![0].entrega = '2027-02-08T23:59:00-05:00';
    let calls = 0;
    await expect(
      collectReport(
        [edited.input],
        () => scope,
        authority(specialty()),
        async () => {
          calls++;
          return original.records[0];
        },
        Date.now,
        () => true,
      ),
    ).rejects.toThrow('Calendario');
    expect(calls).toBe(0);
    expect(laboratoryReport([edited], scope, authority(specialty())).summary).toBeNull();
    expect(laboratoryReport([original], scope, () => generation()).summary).toBeNull();
    original.input.calendar.programacion!.reverse();
    expect(laboratoryReport([original], scope, authority(specialty())).summary?.expected).toBe(84);
    expect(calls).toBe(0);
  });
  it('vincula origen, generación, bloque, hora, unidad, distribución, plazo y dispensas', () => {
    const ref = course();
    const fingerprint = (x: CourseInput, source = 'a', revision = '1') =>
      calendarIdentity(x, source, revision).digest;
    const id = fingerprint(ref);
    expect(id).toMatch(/^[a-f0-9]{64}$/);
    expect(fingerprint(ref, 'b')).not.toBe(id);
    expect(fingerprint(ref, 'a', '2')).not.toBe(id);
    const mutations: ((x: CourseInput) => void)[] = [
      (x) => (x.calendar.programacion![0].corte = '2027-02-12T23:58:00-05:00'),
      (x) => (x.calendar.programacion![0].unidad = 'u02'),
      (x) => (x.calendar.programacion![0].bloque = 'transversal1'),
      (x) => {
        x.calendar.programacion![0].ponderacion--;
        x.calendar.programacion![1].ponderacion++;
      },
      (x) => (x.offering.mode = 'Salud'),
      (x) => (x.gradingDeadlines = { 100: at }),
      (x) => (x.qualification.exemptions = [{ unit: 'u01', type: 'foro', reference: 'excepción' }]),
    ];
    for (const change of mutations) {
      const x = structuredClone(ref);
      change(x);
      expect(fingerprint(x)).not.toBe(id);
    }
    const saved = structuredClone(ref);
    saved.calendar.programacion!.reverse();
    expect(fingerprint(saved)).toBe(id);
  });
});

describe('Decisiones de Sistemas · METURS', () => {
  it('identifica por clave íntegra, antecedente y origen sin fusionar programas', () => {
    const x = course(),
      row = x.catalog.filas[0];
    if (x.link.state !== 'confirmada') throw Error();
    delete x.link.axiomaticReference;
    row.AREA = 'OTRA';
    for (const key of ['GEN001', 'AX004']) {
      x.link.key = row.CLAVE_VIGENTE = key;
      expect(locate(x)).toMatchObject({ scope: 'transversal METURS' });
      x.link.key = key.replace('00', '');
      expect(locate(x).coverage).toBe('ambigua');
    }
    x.link.key = row.CLAVE_VIGENTE = 'GEN004';
    row.AREA = 'PROFESIONALIZANTE';
    expect(locate(x).coverage).toBe('ambigua');
    row.AREA = 'OTRA';
    x.link.key = row.CLAVE_VIGENTE = 'OTR001';
    expect(locate(x).coverage).toBe('insuficiente');
    x.link.programSheet = {
      program: 'DEMO-A',
      sheet: row.HOJA_ORIGEN,
      reference: 'acta de origen',
    };
    expect(locate(x)).toMatchObject({ scope: 'específica' });
    row.PROGRAMA = 'DEMO-B';
    expect(locate(x).coverage).toBe('ambigua');
  });
  it('concilia 28 calificadas, 14 pendientes y 42 ausentes con exámenes automáticos', () => {
    const x = evidence();
    x.input.teacher = 'Docencia de prueba';
    for (const record of x.records) {
      delete record.rule.manualException;
      for (const f of record.facts)
        if (f.kind === 'examen' && f.state === 'finalizado') {
          f.manual = false;
          f.pendingManual = false;
          f.gradeState = 'definitiva';
          f.grade = 0;
          f.attempts = f.id === 2 ? 2 : 1;
        }
    }
    const r = laboratoryReport([x], scope, generation);
    expect(r.summary).toMatchObject({
      expected: 84,
      graded: 28,
      pending: 14,
      absent: 42,
      gradingPercent: 66.67,
      progress: { value: 67, ratio: { numerator: 28, denominator: 42 } },
      submissions: 14,
      forumParticipations: 14,
      initialPosts: 14,
      replies: 28,
      notStarted: 14,
      examsCompleted: 14,
      examAttempts: 21,
      manualExceptions: 0,
    });
    expect(r.byKind.map((k) => [k.key, k.graded, k.pending, k.gradingPercent])).toEqual([
      ['tarea', 7, 7, 50],
      ['foro', 7, 7, 50],
      ['examen', 14, 0, 100],
    ]);
    for (const rows of [
      r.byCycle,
      r.byProgram,
      r.byCareer,
      r.byCoordination,
      r.byMode,
      r.byTeacher,
      r.byCourse,
      r.byGroup,
      r.byCohort,
      r.byUnit,
      r.byKind,
      r.byActivity,
      r.byStudent,
    ]) {
      for (const field of ['graded', 'pending', 'absent', 'expected'] as const)
        expect(rows.reduce((n, row) => n + row[field], 0)).toBe(r.summary?.[field]);
    }
    expect(laboratoryReport([x], { ...scope, detail: false }, generation).byStudent).toEqual([]);
    expect(
      laboratoryReport(
        [x],
        { ...scope, grants: [{ career: 'DEMO-A', coordination: 'otra' }] },
        generation,
      ).summary,
    ).toBeNull();
    const quiz = x.records[2].facts[0];
    if (quiz.kind !== 'examen') throw Error();
    quiz.grade = null;
    quiz.gradeState = 'sin-nota';
    const insufficient = laboratoryReport([x], scope, generation);
    expect(insufficient.summary).toBeNull();
    expect(insufficient.issues.join()).toContain('examen');
    quiz.manual = true;
    quiz.pendingManual = true;
    expect(laboratoryReport([x], scope, generation).summary).toBeNull();
  });
  it('distingue participación no evaluable sin inflar la deuda', () => {
    const x = evidence();
    const forum = x.records[1].facts[1];
    if (forum.kind !== 'foro') throw Error();
    forum.evaluable = false;
    expect(laboratoryReport([x], scope, generation).summary).toMatchObject({
      notEvaluable: 1,
      pending: 20,
      forumParticipations: 14,
    });
  });
  it('aplica el plazo individual al envío vigente y conserva el original del compañero y del corte histórico', () => {
    const x = course(),
      slot = locate(x).activities[0];
    const start = slot.schedule.corte;
    const original = '2027-02-15T23:59:00-05:00';
    x.gradingDeadlines = { [slot.cmid]: original };
    x.extensions = {
      [slot.cmid]: {
        courseId: x.courseId,
        cmid: slot.cmid,
        instance: slot.instance,
        kind: 'tarea',
        version: 'v1',
        sourceVersion: 'v1',
        cutId: 'c1',
        grading: 'duracion-original',
        changes: [
          {
            studentId: 2,
            field: 'corte',
            previous: start,
            until: '2027-02-14T23:59:00-05:00',
            changedAt: null,
            firstSeenAt: submitted,
            reference: 'constancia',
          },
          {
            studentId: 3,
            field: 'corte',
            previous: start,
            until: '2027-02-27T23:59:00-05:00',
            changedAt: null,
            firstSeenAt: submitted,
            reference: 'otra',
          },
        ],
      },
    };
    const stamp = authority(structuredClone(x));
    const data = evidence(x),
      task = data.records[0];
    task.teacherUntil = original;
    task.facts[1].at = '2027-02-14T10:00:00-05:00';
    task.facts[0].gradedAt = original;
    const saved = structuredClone(data);
    const report = laboratoryReport([data], scope, stamp);
    expect(report.summary).toMatchObject({
      gradedOnTime: 1,
      duringExtension: 1,
      pendingExtended: 1,
      inWindow: 1,
      absent: 41,
      overdue: 1,
    });
    const entries = report.detail!.filter((p) => p.cmid === slot.cmid);
    expect(entries[0].teacherUntil).toBe(original);
    expect(Date.parse(entries[1].teacherUntil!)).toBe(Date.parse('2027-02-17T23:59:00-05:00'));
    task.facts[0].gradedAt = at;
    expect(laboratoryReport([data], scope, stamp).summary?.gradedAfterDeadline).toBe(1);
    x.extensions = {};
    expect(laboratoryReport([data], scope, stamp).summary).toBeNull();
    expect(laboratoryReport([saved], scope, stamp)).toEqual(report);
  });
  it('examina la configuración de 21 instancias aunque estén ocultas o no abran todavía', () => {
    const input = specialty();
    input.week = {
      version: 'v1',
      cycle: '27-2',
      zone: 'America/Cancun',
      block: 'escolarizada',
      startsAt: '2027-01-04T00:00:00-05:00',
      deadline: '2027-01-11T00:00:00-05:00',
      checkGrading: true,
    };
    const stamp = authority(structuredClone(input));
    input.sections[0].modules[1].visible = 0;
    const history = new Map(
      locate(input, 'configuracion').activities.map((slot) => [
        slot.cmid,
        [
          {
            cutId: 'c1',
            sourceVersion: 'v1',
            observedAt: '2027-02-09T10:00:00-05:00',
            validUntil: expires,
            dates: { apertura: null, entrega: null, corte: null },
            visible: slot.cmid !== 101,
            restricted: false,
            grading: slot.cmid !== 101,
          },
        ],
      ]),
    );
    const data = [{ input, history }];
    expect(configurationReport(data, () => scope, stamp, at)).toMatchObject({
      expected: 21,
      overdue: 21,
      implementationIssues: 1,
      availabilityIssues: 1,
    });
    expect(configurationReport(data, () => ({ ...scope, grants: [] }), stamp, at).expected).toBe(0);
    input.week.version = '2';
    expect(() => configurationReport(data, () => scope, stamp, at)).toThrow();
  });
});

it('retiene un foro sin nota configurada sin atribuirle pendientes al docente', () => {
  const x = evidence(),
    record = x.records[1];
  record.discussion!.grading = false;
  expect(locate(x.input).activities).toHaveLength(21);
  const r = laboratoryReport([x], scope, generation);
  expect(r.summary).toBeNull();
  expect(r.issues.join()).toContain('incidencia de implementación');
  record.discussion = undefined;
  expect(laboratoryReport([x], scope, generation).issues.join()).toContain('sin acreditar');
});

it('una prórroga general puede coincidir con el cierre de otra unidad', () => {
  const x = course();
  const slot = locate(x).activities[0],
    next = locate(x).activities[3];
  x.extensions = {
    [slot.cmid]: {
      courseId: slot.courseId,
      kind: slot.kind,
      cmid: slot.cmid,
      instance: slot.instance,
      version: 'v1',
      sourceVersion: 'v1',
      cutId: 'c1',
      changes: [
        {
          studentId: null,
          field: 'corte',
          previous: slot.schedule.corte,
          until: next.schedule.corte,
          changedAt: null,
          firstSeenAt: submitted,
          reference: 'prórroga',
        },
      ],
    },
  };
  x.sections[0].modules[0].dates = [
    { field: 'corte', timestamp: Date.parse(next.schedule.corte) / 1000 },
  ];
  expect(locate(x).activities).toHaveLength(21);
  expect(locate(x).activities[0].schedule.unidad).toBe('u01');
});

it('reabre el resultado original sin releer fuentes ni ejecutar reglas nuevas y deniega un ámbito revocado', () => {
  const x = evidence();
  let granted = true,
    active = true,
    reads = 0;
  const check = Object.assign(
    () => {
      reads++;
      return active ? generation() : null;
    },
    { calendar: generation.calendar },
  );
  const access = () => (granted ? scope : null);
  const open = reviewCut('corte de prueba', at, [x], [], check, access);
  const saved = open();
  x.input.calendar.programacion![0].entrega = at;
  x.input.qualification.policy.version = 'otra';
  expect(() => reviewCut('otro', at, [x], [], check, access)).toThrow('incompleto');
  active = false;
  const count = reads;
  saved.report.detail!.pop();
  expect(open().report.detail).toHaveLength(84);
  expect(open().report.summary?.late).toBe(0);
  expect(reads).toBe(count);
  granted = false;
  expect(open).toThrow('ámbito');
});

it('diferencia fecha explícitamente vacía, fecha publicada y dato que el servicio no expone', () => {
  const x = course(),
    s = locate(x).activities[0],
    section = x.sections[0],
    module = section.modules[0];
  const stamp = { observedAt: at, validUntil: expires, cutId: 'prueba', sourceVersion: '1' };
  section.visible = 1;
  module.visible = 1;
  module.dates = [
    { field: 'apertura', timestamp: 0 },
    { field: 'corte', timestamp: Date.parse(s.schedule.corte) / 1000 },
  ];
  const result = configurationObservation(x, s, stamp);
  expect(result.visible).toBe(true);
  expect(result.dates.apertura).toBeNull();
  expect(result.dates.entrega).toBeUndefined();
  expect(Date.parse(result.dates.corte!)).toBe(Date.parse(s.schedule.corte));
  expect(result.restricted).toBeUndefined();
  module.dates.push({ field: 'corte', timestamp: 1 });
  expect(() => configurationObservation(x, s, stamp)).toThrow();
});

describe('Alcance acreditado por pertenencia', () => {
  it('separa dictamen de oferta, extracto y título original sin propagar códigos entre programas', () => {
    const { x, row, link, membership } = fixture('PSIC103', 'Origen');
    row.AREA = 'PROFESIONALIZANTE';
    const materia = 'Taller ficticio';
    x.offering.materia = materia;
    row.ASIGNATURA = link.title = materia;
    const scope = {
      program: x.offering.program,
      group: x.offering.group,
      level: membership.level,
      plan: link.plan,
      cycle: '27-2',
      materia,
    };
    const nursing = {
      ...scope,
      target: 'PSIC103',
      reference: 'demo',
      title: materia,
      status: 'confirmada' as const,
    };
    const psych = { ...nursing, program: 'DEMO-B', target: 'PSIC0103' };
    for (const decision of [nursing, psych]) {
      expect(confirmedIdentity(decision, decision)).toBe(decision.target);
      expect(confirmedIdentity({ ...scope, program: 'DEMO-C' }, decision)).toBeNull();
    }
    link.decision = nursing;
    link.key = '';
    expect(locate(x).coverage).toBe('acreditada');
    row.CLAVE_VIGENTE = psych.target;
    expect(locate(x).state).toBe('revisar');
    link.decision = psych;
    expect(locate(x).state).toBe('revisar');
  });
  it('corrige un prefijo solo por dictamen y mantiene el literal numérico en origen', () => {
    const { x, row, link, membership } = fixture('1024.0', 'Esp. Enfermería');
    membership.level = 'especialidad';
    membership.track = 'especialidad-enfermería';
    x.offering.materia = 'ABC01 - Seminario ficticio';
    link.key = '1024';
    link.decision = {
      program: x.offering.program,
      group: x.offering.group,
      level: membership.level,
      plan: link.plan,
      cycle: '27-2',
      materia: x.offering.materia,
      target: link.key,
      reference: 'demo',
      title: link.title,
      status: 'confirmada',
    };
    row.COMPARTIDA = 'SI';
    x.catalog.filas.push({ ...row, PROGRAMA: 'DEMO-B', PLAN: 'B' });
    link.evidence!.memberships = [membership, { ...membership, program: 'DEMO-B', plan: 'B' }];
    x.qualification.groups[1].program = 'DEMO-B';
    expect(locate(x)).toMatchObject({ coverage: 'acreditada', scope: 'compartida' });
    expect(row.CLAVE_VIGENTE).toBe('1024.0');
    expect(x.offering.materia).toBe('ABC01 - Seminario ficticio');
    const decision = link.decision;
    delete link.decision;
    expect(locate(x).state).toBe('revisar');
    link.decision = decision;
    x.offering.materia += ' II';
    expect(locate(x).state).toBe('revisar');
    expect(curricularKey('1024.0', { ...membership, track: 'otra' })).toBe('1024.0');
  });
  function fixture(code: string, sheet: string) {
    const x = course(),
      row = x.catalog.filas[0];
    if (x.link.state !== 'confirmada') throw Error();
    const link = x.link;
    row.HOJA_ORIGEN = sheet;
    row.AREA = 'OTRA';
    row.CLAVE_VIGENTE = link.key = code;
    const membership: Membership = {
      program: row.PROGRAMA,
      plan: row.PLAN,
      level: 'licenciatura',
      track: 'enfermería',
    };
    link.evidence = { reference: 'prueba', purpose: 'académica', memberships: [membership] };
    return { x, row, link, membership };
  }
  for (const [materia, key] of [
    [undefined, ''],
    ['RESPONSABILIDAD SOCIAL II', 'GEN05'],
    ['GEN04-INTERCULTURALIDAD', 'GEN05'],
    ['OTRA ASIGNATURA', 'GEN05'],
    ['', ''],
    ['   ', ''],
  ] as const) {
    for (const purpose of ['evidencia', 'configuracion'] as const) {
      it('revisa SPAI con GEN05 · ' + purpose + ' · ' + (materia ?? 'sin materia'), () => {
        const { x, row, link } = fixture('GEN05', 'Origen');
        row.AREA = 'GENERICA';
        row.ASIGNATURA = link.title = 'Responsabilidad Social';
        link.key = key;
        x.offering.mixed = false;
        if (materia === undefined) delete x.offering.materia;
        else x.offering.materia = materia;
        x.qualification.placement = { ...x.qualification.placement, admission: '27-1', term: 2 };
        const result = locate(x, purpose);
        expect.soft(result.state).toBe('revisar');
        expect.soft(result.activities).toHaveLength(0);
        expect.soft(result.coverage).not.toBe('acreditada');
      });
    }
  }
  for (const [code, title] of [
    ['GEN04', 'Interculturalidad'],
    ['GEN05', 'Responsabilidad Social'],
  ]) {
    it('contrasta prefijo y título sin reescribir la oferta ' + code, () => {
      const { x, row, link } = fixture(code, 'Origen');
      row.AREA = 'GENERICA';
      row.ASIGNATURA = link.title = title;
      for (const separator of ['-', '  - ', ' ', '  ']) {
        const original = code + separator + title;
        x.offering.materia = original;
        for (const purpose of ['evidencia', 'configuracion'] as const)
          expect(locate(x, purpose).activities).toHaveLength(21);
        expect(x.offering.materia).toBe(original);
      }
      row.CLAVE_VIGENTE = code === 'GEN04' ? 'GEN05' : 'GEN04';
      expect(locate(x).state).toBe('revisar');
    });
  }
  it('separa clave curricular, título SPAI, alcance de generación y vigencia DI', () => {
    const input = {
      materia: 'Responsabilidad social',
      cycle: '27-2',
      term: 2,
      generation: '27-1',
      plan: 'meturs',
      mixed: false,
    };
    expect(socialResponsibility(input)).toBe('GEN05');
    for (const other of [
      { generation: '26-3' },
      { plan: 'anterior' },
      { cycle: '27-3' },
      { term: 1 },
    ])
      expect(socialResponsibility({ ...input, ...other })).toBe('insuficiente');
    for (const other of [
      { materia: 'Responsabilidad social II' },
      { materia: 'Interculturalidad' },
    ])
      expect(socialResponsibility({ ...input, ...other })).toBeNull();
    expect(socialResponsibility({ ...input, mixed: true })).toBe('separar');
    for (const materia of ['GEN04 Responsabilidad social', 'GEN05 - Interculturalidad'])
      expect(socialResponsibility({ ...input, materia })).toBe('conflicto');
    const { x, row, link } = fixture('GEN05', 'Origen');
    row.AREA = 'GENERICA';
    row.ASIGNATURA = link.title = x.offering.materia = input.materia;
    link.key = '';
    x.qualification.placement = {
      ...x.qualification.placement,
      admission: input.generation,
      term: 2,
    };
    expect(x.qualification.groups).toHaveLength(2);
    expect(locate(x).state).toBe('revisar');
    x.offering.mixed = false;
    expect(locate(x).activities).toHaveLength(21);
    expect(link.key).toBe('');
    expect(x.offering.materia).toBe(input.materia);
    x.offering.mixed = true;
    expect(locate(x).activities).toHaveLength(0);
    x.offering.mixed = false;
    link.key = 'GEN04';
    expect(locate(x).coverage).toBe('ambigua');
    link.key = '';
    row.VIGENTE_HASTA = '2027-01-15T00:00:00-05:00';
    expect(locate(x).activities).toHaveLength(0);
  });
  it('aplica Licenciatura solo a los planes de Salud respaldados por E', () => {
    const { x, row, link, membership } = fixture('DEMO01', 'Nutrición y enfermería');
    const origin = { sheet: row.HOJA_ORIGEN, row: row.FILA_ORIGEN, licenciatura: 'Enfermería' };
    expect(locate(x).coverage).toBe('ambigua');
    link.evidence!.health = [origin];
    expect(locate(x)).toMatchObject({ scope: 'específica', coverage: 'acreditada' });
    origin.licenciatura = 'Nutrición';
    expect(locate(x).coverage).toBe('ambigua');
    membership.track = 'nutrición';
    expect(locate(x).coverage).toBe('acreditada');
    origin.licenciatura = 'Asignatura Genérica en Licenciaturas en Salud';
    row.COMPARTIDA = 'SI';
    x.catalog.filas.push({ ...row, PROGRAMA: 'DEMO-B', PLAN: 'B' });
    x.qualification.groups[1].program = 'DEMO-B';
    link.evidence!.memberships = [
      membership,
      { ...membership, program: 'DEMO-B', plan: 'B', track: 'enfermería' },
    ];
    expect(locate(x)).toMatchObject({ scope: 'compartida', coverage: 'acreditada' });
    for (const level of ['especialidad', 'maestría'] as const) {
      membership.level = level;
      expect(locate(x).coverage).toBe('ambigua');
    }
    membership.level = 'licenciatura';
    membership.track = 'otra';
    expect(locate(x).coverage).toBe('ambigua');
  });
  it('conserva las referencias de maestría y comprueba títulos, planes y vigencia', () => {
    const { x, row, link, membership } = fixture('MAE01', 'Genéricas de maestría');
    row.AREA = 'GENERICA';
    membership.level = 'maestría';
    membership.track = 'otra';
    const control = { ...row, HOJA_ORIGEN: 'Control Demo' };
    x.catalog.filas.push(control);
    expect(locate(x).activities).toHaveLength(21);
    expect(x.catalog.filas).toHaveLength(2);
    control.ASIGNATURA = 'Otra materia';
    expect(locate(x).activities).toHaveLength(0);
    control.ASIGNATURA = row.ASIGNATURA;
    x.catalog.filas.pop();
    expect(masterMemberships([row, control])[0]).toMatchObject({
      canonical: row,
      sources: [row, control],
    });
    for (const patch of [
      { ASIGNATURA: 'Distinta' },
      { PLAN: 'B' },
      { VIGENTE_HASTA: at },
      { CLAVE_VIGENTE: 'MAE02' },
    ])
      expect(
        masterMemberships([row, { ...control, ...patch }]).every((g) => g.canonical === null),
      ).toBe(true);
    row.COMPARTIDA = 'SI';
    x.catalog.filas.push({ ...row, PROGRAMA: 'DEMO-B', PLAN: 'B' });
    x.qualification.groups[1].program = 'DEMO-B';
    expect(locate(x).coverage).toBe('ambigua');
    link.evidence!.memberships = [membership, { ...membership, program: 'DEMO-B', plan: 'B' }];
    expect(locate(x).activities).toHaveLength(21);
    x.catalog.filas[1].VIGENTE_HASTA = at;
    expect(locate(x).coverage).toBe('ambigua');
    membership.level = 'licenciatura';
    expect(locate(x).coverage).toBe('ambigua');
  });
  it('normaliza exclusivamente enteros de especialidad ratificados', () => {
    const { x, row, link, membership } = fixture('913.0', 'Esp. Enfermería');
    membership.level = 'especialidad';
    membership.track = 'especialidad-enfermería';
    link.key = '913';
    expect(locate(x).coverage).toBe('acreditada');
    expect(row.CLAVE_VIGENTE).toBe('913.0');
    for (const key of ['913', '916', '917', '1006', '1014', '1019', '1020'])
      expect(curricularKey(key + '.0', membership)).toBe(key);
    for (const key of ['0913.0', '912.0', '916.00', '637.', 'ABC.0'])
      expect(curricularKey(key, membership)).toBe(key);
    membership.track = 'otra';
    expect(locate(x).coverage).toBe('ambigua');
  });
  it('limita las claves históricas a innovación y conserva el desarrollo DI', () => {
    const { x, row, link, membership } = fixture('MAED04', 'M. Innovación tecnológica');
    membership.level = 'maestría';
    membership.track = 'innovación-educativa';
    row.AREA = 'PROFESIONALIZANTE';
    for (const n of ['04', '05', '06']) {
      row.CLAVE_VIGENTE = 'MAED' + n;
      for (const prefix of ['MAEIT', 'MEIT']) {
        link.key = prefix + n;
        expect(locate(x).coverage).toBe('acreditada');
      }
    }
    row.ESTADO = 'PENDIENTE';
    row.DESARROLLADAS = 0;
    expect(locate(x).coverage).toBe('desarrollo pendiente');
    membership.plan = 'otra';
    expect(locate(x).coverage).not.toBe('acreditada');
    membership.plan = 'A';
    row.HOJA_ORIGEN = 'Otra';
    row.CLAVES_ANTERIORES = link.key;
    expect(locate(x).coverage).toBe('ambigua');
  });
  it('excluye formación y aísla claves GEN contradictorias aunque se declaren antecedentes', () => {
    const { x, row, link } = fixture('GEN05', 'Origen');
    row.AREA = 'GENERICA';
    row.ASIGNATURA = link.title = 'Responsabilidad Social';
    x.offering.materia = 'GEN05 Responsabilidad Social';
    row.CLAVES_ANTERIORES = 'GEN04';
    link.key = 'GEN04';
    expect(locate(x).coverage).toBe('ambigua');
    link.key = 'GEN05';
    expect(locate(x).coverage).toBe('acreditada');
    for (const purpose of ['formación docente', 'capacitación', 'formación interna'] as const) {
      link.evidence!.purpose = purpose;
      expect(locate(x)).toMatchObject({ state: 'excluida', activities: [], coverage: 'fuera' });
    }
    delete link.evidence;
    row.HOJA_ORIGEN = 'Capacitación docente';
    expect(locate(x).coverage).toBe('fuera');
  });
});

describe('Participación por equivalencia de oferta', () => {
  const both = { ...scope, courses: ['701', '702'] };
  function view(data: CourseEvidence[], grant: Parameters<typeof laboratoryReport>[1] = both) {
    const stamp = authority(...data.map((d) => structuredClone(d.input)));
    const report = laboratoryReport(data, grant, stamp);
    const setup = () =>
      configurationReport(
        data.map(({ input }) => ({ input, history: new Map() })),
        () => grant,
        stamp,
        at,
      );
    return { report, setup, stamp };
  }
  function snapshot(data: CourseEvidence) {
    const snapshot = data.input.population;
    if (snapshot.rule !== 'matricula-di-v1') throw Error();
    return snapshot;
  }
  function refresh(data: CourseEvidence, paths = snapshot(data).members.flatMap((m) => m.paths)) {
    const reading = data.records[0].reading;
    data.input.population = enrollmentAtCut(
      data.input,
      reading,
      reading.observation.accounts,
      paths,
      'prueba',
      true,
    );
  }
  function except(data: CourseEvidence, id: number, onlyFirst = false) {
    for (const record of onlyFirst ? data.records.slice(0, 1) : data.records) {
      const o = record.reading.observation;
      o.participants = o.participants.filter((i) => i !== id);
      record.facts = record.facts.filter((f) => f.id !== id);
    }
  }
  describe('Matrícula DI al corte', () => {
    it('cuenta seis estudiantes, dos de plan anterior, sin duplicar vías ni configuración', () => {
      const data = twoCourses(true)[0];
      const { report, setup, stamp } = view([data]);
      expect(report.summary).toMatchObject({ studentCourses: 6, participants: 6, expected: 126 });
      expect(report.byOriginPlan.find((r) => r.key === 'anterior')?.expected).toBe(42);
      expect(report.byActivity).toHaveLength(21);
      expect(report.byActivity.every((r) => r.expected === 6)).toBe(true);
      expect(setup().expected).toBe(21);
      expect(snapshot(data).members.find((m) => m.id === 4)?.paths).toHaveLength(2);
      data.input.qualification.equivalences = [];
      expect(laboratoryReport([data], scope, stamp).summary).toBeNull();
      const refreshed = view([data]);
      expect(refreshed.report.summary).toEqual(report.summary);
      expect(refreshed.report.detail?.every((p) => p.equivalenceTrace === null)).toBe(true);
    });
    it('separa la cuenta estudiantil sin cruce de identidad de la ausencia de permiso', () => {
      const data = twoCourses(true)[0];
      for (const r of data.records)
        delete r.reading.observation.accounts.find((a) => a.id === 6)!.username;
      refresh(data);
      const { report } = view([data]);
      expect(report.summary?.expected).toBe(126);
      expect(report.enrollment).toMatchObject([
        { observed: 6, links: 6, pendingGroup: 1, expectedWithoutEnrollment: 1 },
      ]);
      const partial = view([data], {
        ...scope,
        profile: 'coordinacion',
        grants: [{ career: 'LEG' }],
      }).report;
      expect(partial.byStudent.map((p) => p.key)).toEqual([4]);
      expect(partial.enrollment).toMatchObject([
        { observed: 1, links: 1, expectedWithoutEnrollment: null },
      ]);
    });
    it('no traslada una lectura a otra oferta ni acredita un grupo por título', () => {
      const data = twoCourses(false)[0];
      const r = data.records[1].reading;
      r.spai!.imparticiones![0].numero = '101';
      r.courses[0].fullname = '101 Seminario ficticio 27-2';
      expect(view([data]).report.summary).toBeNull();
      const x = data.input;
      if (x.link.state !== 'confirmada') throw Error();
      x.link.key = '';
      expect(preselect(x).state).toBe('revisar');
      x.link.evidence!.purpose = 'capacitación';
      expect(preselect(x).state).toBe('excluida');
    });
    it('protege la adquisición y la lectura histórica por coordinación', async () => {
      const data = twoCourses(true);
      const { stamp } = view(data);
      const grant = {
        ...both,
        profile: 'coordinacion' as const,
        grants: [{ career: 'OTRA', mode: 'Virtual', coordination: 'Sur' }],
      };
      const history = data.map(({ input }) => ({ input, history: new Map() }));
      let current = grant;
      const open = reviewCut('limitado', at, data, history, stamp, () => current);
      expect(open().report.summary?.expected).toBe(21);
      expect(open().setup?.expected).toBe(21);
      let calls = 0;
      await expect(
        collectReport(
          data.map((c) => c.input),
          () => current,
          stamp,
          async (slot) => {
            calls++;
            return data[1].records.find((r) => r.reading.context.activity.cmid === slot.cmid)!;
          },
          () => Date.parse(at),
          () => false,
        ),
      ).rejects.toThrow('ámbito');
      expect(calls).toBe(0);
      current = { ...grant, grants: [] };
      expect(open).toThrow();
    });
    it('distingue cero acreditado de un listado parcial de matrículas', () => {
      const data = twoCourses(false)[0];
      const paths = snapshot(data).members.flatMap((m) =>
        m.paths.map((p) => ({ ...p, status: 'revoked' as const })),
      );
      for (const r of data.records) {
        r.facts = [];
        r.reading.observation.participants = [];
        r.reading.observation.submissions = [];
      }
      refresh(data, paths);
      expect(view([data]).report.summary).toMatchObject({ studentCourses: 0, expected: 0 });
      snapshot(data).complete = false;
      expect(view([data]).report.summary).toBeNull();
      expect(view([data]).setup).toThrow();
    });
    for (const previous of [true, false])
      for (const mixed of [true, false, undefined]) {
        it(
          'incluye sin depender de constancia · base ' +
            (previous ? 'anterior' : 'METURS') +
            ' · mezcla ' +
            String(mixed),
          () => {
            const data = twoCourses(previous);
            const q = data[0].input.qualification;
            const proof = q.equivalences![0];
            for (const c of data) c.input.offering.mixed = mixed;
            for (const [expected, proofs] of [
              [undefined, undefined],
              [undefined, []],
              ['vencida', [{ ...proof, until: at }]],
              ['revocada', [{ ...proof, revoked: true }]],
              ['vigente', [proof]],
            ] as const) {
              q.equivalences = proofs;
              const { report, setup } = view(data);
              expect(report.summary).toMatchObject({
                studentCourses: 10,
                expected: 210,
                participants: 10,
              });
              expect(report.byCourse.map((c) => c.expected)).toEqual([126, 84]);
              expect(
                report.detail?.filter((p) => p.courseId === 701 && p.originPlan === 'anterior'),
              ).toHaveLength(42);
              const old = report.detail!.find((p) => p.id === 4)!;
              expect(old.equivalenceTrace?.state).toBe(expected);
              expect(old.equivalence).toBe(expected === 'vigente' ? proof.reference : null);
              expect(report.byOriginPlan.reduce((a, b) => a + b.expected, 0)).toBe(210);
              expect(setup().expected).toBe(42);
            }
          },
        );
      }
    it('varía solo la constancia individual del segundo curso en ambos órdenes y marcas', () => {
      for (const previous of [true, false])
        for (const mixed of [true, false, undefined]) {
          const data = twoCourses(previous);
          for (const d of data) d.input.offering.mixed = mixed;
          const q = data[1].input.qualification;
          const p = q.allocations.find((a) => a.id === 12)!;
          const proof = {
            ...data[0].input.qualification.equivalences![0],
            studentId: p.id,
            courseId: 702,
            row: 17,
            program: p.program,
            cohort: p.cohort,
          };
          for (const [state, proofs] of [
            [undefined, undefined],
            [undefined, []],
            ['vencida', [{ ...proof, until: at }]],
            ['revocada', [{ ...proof, revoked: true }]],
            ['vigente', [proof]],
          ] as const) {
            q.equivalences = proofs;
            const { report, setup } = view(data);
            expect(report.issues).toEqual([]);
            expect(report.excluded).toBe(0);
            expect(report.summary).toMatchObject({ expected: 210, studentCourses: 10 });
            expect(setup().expected).toBe(42);
            expect(report.detail?.find((row) => row.id === p.id)?.equivalenceTrace?.state).toBe(
              state,
            );
          }
        }
    });
    it('adquiere las dos ofertas una vez y rechaza reutilizar el criterio histórico', async () => {
      for (const previous of [true, false]) {
        const data = twoCourses(previous);
        const inputs = data.map((d) => d.input);
        const visited = new Set<string>();
        const acquire = () =>
          collectReport(
            inputs,
            () => both,
            authority(...inputs),
            async (slot) => {
              const key = slot.courseId + '/' + slot.cmid;
              expect(visited.has(key)).toBe(false);
              visited.add(key);
              return data
                .find((d) => d.input.courseId === slot.courseId)!
                .records.find((r) => r.reading.context.activity.cmid === slot.cmid)!;
            },
            () => Date.parse(at),
            () => true,
          );
        expect((await acquire()).summary).toMatchObject({ studentCourses: 10, expected: 210 });
        expect(visited.size).toBe(42);
        inputs[0].population = { rule: 'plan-v1' };
        visited.clear();
        await expect(acquire()).rejects.toThrow('Falta matrícula');
        expect(visited.size).toBe(0);
      }
    });
    it('selecciona DI avanzada aun con toda la matrícula del plan anterior', async () => {
      const data = twoCourses(true)[0],
        x = data.input;
      x.qualification.placement = {
        term: 6,
        regular: true,
        plan: 'anterior',
        reference: 'base demo',
      };
      delete x.qualification.equivalences;
      for (const p of x.qualification.allocations) p.placement = { ...x.qualification.placement };
      expect(preselect(x)).toMatchObject({ state: 'candidata', rule: 'matricula-di-v1' });
      const { report, setup, stamp } = view([data]);
      expect(report.byOriginPlan).toMatchObject([{ key: 'anterior', expected: 126 }]);
      expect(setup().expected).toBe(21);
      let calls = 0;
      const acquired = await collectReport(
        [x],
        () => scope,
        stamp,
        async (slot) => {
          calls++;
          return data.records.find((r) => r.reading.context.activity.cmid === slot.cmid)!;
        },
        () => Date.parse(at),
        () => true,
      );
      expect(calls).toBe(21);
      expect(acquired.summary?.studentCourses).toBe(6);
    });
    it('separa discrepancias Saeko, grupo pendiente y asignación ausente sin perder el vínculo', () => {
      const data = twoCourses(false)[0];
      for (const { reading } of data.records)
        reading.saeko!.filas = reading.saeko!.filas.filter((r) => r.matricula !== 'TUP0004');
      data.input.qualification.allocations = data.input.qualification.allocations.filter(
        (p) => p.id !== 4,
      );
      refresh(data);
      const { report, setup } = view([data]);
      expect(report.enrollment).toMatchObject([
        { observed: 6, reconciled: 5, discrepancies: 1, pendingGroup: 1, links: 6 },
      ]);
      expect(report.summary?.expected).toBe(126);
      expect(report.byCohort.find((c) => c.key === null)?.expected).toBe(21);
      expect(report.detail?.find((p) => p.id === 4)).toMatchObject({
        originPlan: 'pendiente',
        cohort: null,
      });
      expect(setup().expected).toBe(21);
      expect(view([data], { ...scope, grants: [{ career: 'LEG' }] }).report.summary?.expected).toBe(
        21,
      );
    });
    it('la cuenta habilitada sin matrícula, revocada o suspendida queda fuera', () => {
      for (const status of ['none', 'revoked', 'suspended'] as const) {
        const data = twoCourses(false)[0];
        except(data, 6);
        const paths = snapshot(data).members.flatMap((m) => m.paths);
        paths.find((p) => p.id === 6)!.status = status;
        refresh(data, paths);
        const { report } = view([data]);
        expect(report.summary).toMatchObject({ expected: 105, studentCourses: 5 });
        expect(report.detail?.some((p) => p.id === 6)).toBe(false);
      }
    });
    it('respeta la baja y suspensión escolar efectivas al corte', () => {
      for (const kind of ['baja', 'suspension'] as const) {
        const data = twoCourses(true)[0];
        for (const { reading } of data.records)
          reading.movements = [{ kind, at, id: 'acto', cycle: 'p02', registration: 'TUP0006' }];
        except(data, 6);
        refresh(data);
        expect(view([data]).report.enrollment).toMatchObject([
          { observed: 6, reconciled: 5, withdrawn: 1, links: 5 },
        ]);
        expect(view([data]).report.summary?.expected).toBe(105);
      }
    });
    it('aplica la dispensa de un módulo sin cambiar matrícula ni duplicar configuraciones', () => {
      const data = twoCourses(false)[0];
      except(data, 6, true);
      data.records[0].rule.exceptions = [{ id: 6, reference: 'dispensa individual' }];
      const { report, setup } = view([data]);
      expect(report.summary).toMatchObject({ expected: 125, studentCourses: 6 });
      expect(setup().expected).toBe(21);
      data.records[0].rule.exceptions[0].reference = '';
      expect(view([data]).report.summary).toBeNull();
    });
    it('rechaza rol incierto, matrícula incompleta, duplicados contradictorios y sustituciones', () => {
      const data = twoCourses(true)[0];
      const paths = snapshot(data).members.flatMap((m) => m.paths);
      refresh(data, [...paths, paths[0]]);
      expect(view([data]).report.summary?.expected).toBe(126);
      for (const variant of [
        paths.slice(1),
        [...paths, { ...paths[0], status: 'revoked' as const }],
      ]) {
        refresh(data, variant);
        const { report, setup } = view([data]);
        expect(report.summary).toBeNull();
        expect(setup).toThrow();
      }
      refresh(data, paths);
      const observation = data.records[1].reading.observation;
      observation.accounts[0].username = 'TUP0077';
      expect(view([data]).report.summary).toBeNull();
      observation.accounts[0].username = 'tup0001';
      observation.coverage = { state: 'parcial', reason: 'página faltante' };
      expect(view([data]).report.summary).toBeNull();
      Object.assign(data.records[0].reading.observation.accounts[0], { role: 'pendiente' });
      refresh(data, paths);
      expect(locate(data.input).state).toBe('revisar');
    });
    it('concilia las coordinaciones sin mostrar otras carreras, personas ni detalles', () => {
      const data = twoCourses(false);
      let sum = 0;
      for (const [career, expected] of [
        ['DEMO-A', 147],
        ['LEG', 42],
        ['OTRA', 21],
      ] as const) {
        const access = { ...both, profile: 'coordinacion' as const, grants: [{ career }] };
        const { report, setup } = view(data, access);
        expect(report.summary?.expected).toBe(expected);
        expect(report.detail?.every((p) => p.career === career)).toBe(true);
        expect(report.byCareer.map((g) => g.key)).toEqual([career]);
        expect(report.enrollment?.reduce((a, b) => a + b.observed, 0)).toBe(expected / 21);
        expect(setup().expected).toBe(career === 'DEMO-A' ? 42 : 21);
        sum += expected;
      }
      expect(sum).toBe(view(data).report.summary?.expected);
      const denied = view(data, { ...both, grants: [] });
      expect(denied.report.summary).toBeNull();
      expect(denied.report.enrollment).toBeNull();
      expect(denied.setup).toThrow('fuera del ámbito');
      const masked = view(data, { ...both, detail: false }).report;
      expect(masked.detail).toBeNull();
      expect(masked.byStudent).toEqual([]);
    });
    it('no confunde pertenencia del estudiante con titularidad DI ni rescata cursos ajenos', () => {
      const [a, b] = twoCourses(false);
      const x = a.input;
      x.qualification.groups[2].participationOnly = false;
      expect(preselect(x).state).toBe('revisar');
      x.link = { state: 'fuera' };
      expect(locate(x).state).toBe('excluida');
      const report = laboratoryReport([a, b], both, authority(b.input));
      expect(report.excluded).toBe(1);
      expect(report.summary?.expected).toBe(84);
      b.input.catalog.filas[0].VIGENTE_HASTA = at;
      expect(locate(b.input).state).toBe('revisar');
    });
    it('conserva históricos y especialidades con su regla, revalida edición y acceso', () => {
      const data = shared().data;
      const x = data.input;
      const q = x.qualification;
      delete q.equivalences;
      q.placement.plan = 'anterior';
      expect(locate(x).coverage).toBe('plan anterior');
      const prior = evidence();
      prior.input.qualification.allocations[0].placement.assignment = 'anterior';
      const old = reviewCut('histórico', at, [prior], [], authority(prior.input), () => scope);
      const fresh = activeCourse(data);
      const { stamp } = view([fresh]);
      let read = true;
      const saved = reviewCut('actual', at, [fresh], [], stamp, () => (read ? scope : null));
      expect(saved().rules).toEqual(['matricula-di-v1']);
      expect(saved().report.summary?.expected).toBe(126);
      expect(old().rules).toEqual(['plan-v1']);
      expect(old().report.summary?.expected).toBe(63);
      snapshot(fresh).reference = 'otra versión';
      expect(laboratoryReport([fresh], scope, stamp).summary).toBeNull();
      read = false;
      expect(saved).toThrow();
      if (x.link.state !== 'confirmada') throw Error();
      x.link.evidence!.memberships[0].level = 'especialidad';
      expect(preselect(x).state).toBe('revisar');
      x.di!.level = x.di!.source.level = 'especialidad';
      x.di!.specialtyApproved = true;
      expect(preselect(x)).toMatchObject({ coverage: 'plan anterior' });
      expect(locate(x).state).toBe('revisar');
    });
  });
  function activeCourse(data: CourseEvidence, level: 'licenciatura' | 'maestría' = 'licenciatura') {
    const { input, records } = data;
    if (input.link.state !== 'confirmada') throw Error();
    certifyDi(input, level, records[0].reading.spai);
    for (const g of input.qualification.groups) if (g.program === 'LEG') g.participationOnly = true;
    const reading = records[0].reading;
    const accounts = reading.observation.accounts;
    const paths: EnrolmentPath[] = accounts
      .filter((a) => a.role === 'student')
      .map((a) => ({
        id: a.id,
        via: reading.observation.direct.some((d) => d.id === a.id) ? 'directa' : 'cohorte',
        status: 'active',
      }));
    if (input.courseId === 701) paths.push({ id: 4, via: 'cohorte', status: 'active' });
    input.population = enrollmentAtCut(input, reading, accounts, paths, 'Matrícula ficticia', true);
    return data;
  }
  function runBatch(data: CourseEvidence[], during?: () => void) {
    const inputs = data.map((c) => c.input);
    const stamp = authority(...inputs);
    const calls: number[] = [];
    const acquire = () =>
      collectReport(
        inputs,
        () => both,
        stamp,
        async (slot) => {
          calls.push(slot.courseId);
          during?.();
          return data
            .find((c) => c.input.courseId === slot.courseId)!
            .records.find((r) => r.reading.context.activity.cmid === slot.cmid)!;
        },
        () => Date.parse(at),
        () => true,
      );
    const setup = () =>
      configurationReport(
        inputs.map((input) => ({ input, history: new Map() })),
        () => both,
        stamp,
        at,
      );
    return { acquire, setup, calls };
  }

  describe('V6 · literal de la edición SPAI', () => {
    for (const previous of [true, false])
      for (const reverse of [false, true]) {
        const label = ' · base anterior ' + previous + ' · invertido ' + reverse;
        it('contrasta cada fuente antes de observar el lote' + label, async () => {
          for (const source of ['DI', 'matrícula', 'oferta']) {
            for (const literal of [undefined, '', '202', '0202.', '999.']) {
              const data = twoCourses(previous);
              const second = data[1],
                x = second.input;
              const row = second.records[0].reading.spai!.imparticiones![0];
              expect(row.numero).toBe('202.');
              const { population, ...offer } = x;
              if (population.rule !== 'matricula-di-v1' || x.link.state !== 'confirmada')
                throw Error();
              const ordered = reverse ? [...data].reverse() : data;
              const frozen = runBatch(ordered);
              const original = structuredClone(offer);
              const obj = source === 'DI' ? x.di! : source === 'oferta' ? x.offering : population;
              const key = source === 'oferta' ? 'numero' : 'locator';
              if (literal === undefined) Reflect.deleteProperty(obj, key);
              else Object.assign(obj, { [key]: literal });
              if (source === 'matrícula') {
                expect(offer).toEqual(original);
                expect(preselect(offer)).toMatchObject({
                  state: 'candidata',
                  rule: 'matricula-di-v1',
                });
                expect(x.link.evidence?.reference).toBeTruthy();
                expect(x.di).toMatchObject({ level: 'maestría', locator: row.numero });
              }
              expect(preselect(x).state).toBe('revisar');
              for (const batch of [frozen, runBatch(ordered)]) {
                await expect(batch.acquire()).rejects.toThrow(/revisar/);
                expect(batch.setup).toThrow(/revisar/);
                expect(batch.calls).toEqual([]);
              }
            }
          }
        });
        it('separa matrícula ausente, incompleta y referencia vacía' + label, async () => {
          for (const missing of ['ausente', 'incompleta', 'referencia']) {
            const data = twoCourses(previous),
              x = data[1].input;
            if (x.link.state !== 'confirmada') throw Error();
            if (missing === 'ausente') Reflect.deleteProperty(x, 'population');
            else if (missing === 'incompleta') snapshot(data[1]).complete = false;
            else snapshot(data[1]).reference = '';
            expect(x.link.evidence?.reference).toBeTruthy();
            const batch = runBatch(reverse ? data.reverse() : data);
            await expect(batch.acquire()).rejects.toThrow(/matrícula|revisar/i);
            expect(batch.setup).toThrow(/matrícula|revisar/i);
            expect(batch.calls).toEqual([]);
          }
        });
        it(
          'conserva dos literales distintos válidos y rechaza sustitución posterior' + label,
          async () => {
            const data = twoCourses(previous);
            const x = data[1].input;
            expect(data.map((c) => c.input.offering.numero)).toEqual(['101.', '202.']);
            const ordered = reverse ? [...data].reverse() : data;
            const initial = runBatch(ordered);
            // Sustitución coherente en las tres fuentes, pero posterior a la autoridad.
            for (const { reading } of data[1].records) {
              reading.spai!.imparticiones![0].numero = '0101.';
              reading.courses[0].fullname = '0101. Seminario ficticio 27-2';
            }
            x.offering.numero = spaiLocator(x.offering, data[1].records[0].reading.spai);
            x.di!.locator = '0101.';
            refresh(data[1]);
            await expect(initial.acquire()).rejects.toThrow(/Calendario/);
            expect(initial.setup).toThrow();
            expect(initial.calls).toEqual([]);
            const current = runBatch(ordered);
            expect((await current.acquire()).summary).toMatchObject({
              studentCourses: 10,
              expected: 210,
            });
            expect(current.calls).toHaveLength(42);
            expect(current.setup().expected).toBe(42);
          },
        );
      }

    it('interrumpe si el dictamen o la fila leída cambian durante la primera observación', async () => {
      for (const source of ['dictamen', 'lectura']) {
        const data = twoCourses(true);
        const batch = runBatch(data, () => {
          if (source === 'dictamen') data[1].input.di!.locator = '202';
          else data[0].records[0].reading.spai!.imparticiones![0].numero = '101';
        });
        await expect(batch.acquire()).rejects.toThrow(/vigencia|localizador/);
        expect(batch.calls).toEqual([701]);
      }
    });
    it('reabre el formato V6 previo sin literal solo como histórico y con permiso actual', async () => {
      const data = twoCourses(true);
      for (const { input } of data) {
        delete input.offering.numero;
        Reflect.deleteProperty(input.di!, 'locator');
      }
      const batch = runBatch(data);
      await expect(batch.acquire()).rejects.toThrow();
      expect(batch.setup).toThrow();
      let granted = true;
      const open = reviewCut(
        'anterior',
        at,
        data,
        data.map(({ input }) => ({ input, history: new Map() })),
        authority(...data.map((c) => c.input)),
        () => (granted ? both : null),
      );
      expect(open().report.summary?.expected).toBe(210);
      granted = false;
      expect(open).toThrow();
      expect(batch.calls).toEqual([]);
    });
  });
  describe('V6 · admisión previa de todo el corte', () => {
    for (const previous of [true, false])
      for (const reverse of [false, true]) {
        for (const missing of [
          'referencia',
          'evidencia',
          'materia',
          'pertenencias',
          'referencia vacía con matrícula',
        ]) {
          it(
            'rechaza ' + missing + ' · anterior ' + previous + ' · invertido ' + reverse,
            async () => {
              const data = twoCourses(previous);
              const x = data[1].input;
              if (x.link.state !== 'confirmada') throw Error();
              if (missing !== 'referencia vacía con matrícula') x.population = { rule: 'plan-v1' };
              if (missing === 'materia') delete x.offering.materia;
              else if (missing === 'evidencia') delete x.link.evidence;
              else if (missing === 'pertenencias') x.link.evidence!.memberships = [];
              else x.link.evidence!.reference = '';
              expect(preselect(x).state).toBe('revisar');
              const batch = runBatch(reverse ? data.reverse() : data);
              const acquired = await batch.acquire().catch(() => null);
              const config = (() => {
                try {
                  return batch.setup().expected;
                } catch {
                  return null;
                }
              })();
              expect({
                reads: batch.calls.length,
                expected: acquired?.summary?.expected ?? null,
                excluded: acquired?.excluded ?? null,
                config,
              }).toEqual({ reads: 0, expected: null, excluded: null, config: null });
            },
          );
        }
      }
    it('compara matrículas ficticias en ambos órdenes, mezclas y constancias', async () => {
      for (const previous of [true, false])
        for (const reverse of [false, true])
          for (const mixed of [true, false, undefined])
            for (const proof of ['ninguna', 'vacía', 'vencida', 'revocada', 'vigente']) {
              const data = twoCourses(previous);
              const q = data[0].input.qualification;
              const certificate = q.equivalences![0];
              for (const c of data) c.input.offering.mixed = mixed;
              q.equivalences =
                proof === 'ninguna'
                  ? undefined
                  : proof === 'vacía'
                    ? []
                    : [
                        {
                          ...certificate,
                          revoked: proof === 'revocada',
                          until: proof === 'vencida' ? at : expires,
                        },
                      ];
              const batch = runBatch(reverse ? data.reverse() : data);
              const report = await batch.acquire();
              expect(report.summary).toMatchObject({ studentCourses: 10, expected: 210 });
              expect(batch.setup().expected).toBe(42);
              expect(batch.calls.filter((id) => id === 701)).toHaveLength(21);
              expect(batch.calls.filter((id) => id === 702)).toHaveLength(21);
            }
    }, 30000);
    it('no rescata una oferta sin estatus, ni traslada un uso de especialidad a otra oferta', async () => {
      const data = twoCourses(true);
      const x = data[1].input;
      if (x.link.state !== 'confirmada') throw Error();
      const proof = x.di!;
      for (const status of [null, '', 'Pendiente', 'En proceso', 'Otro']) {
        proof.source.status = status;
        const batch = runBatch(data);
        await expect(batch.acquire()).rejects.toThrow(/revisar/);
        expect(batch.setup).toThrow();
        expect(batch.calls).toHaveLength(0);
      }
      const single = runBatch([data[0]]);
      expect((await single.acquire()).summary?.expected).toBe(126);
      proof.source.status = 'Finalizado';
      proof.regime = 'anterior';
      expect(preselect(x).state).toBe('revisar');
      proof.regime = 'meturs';
      proof.source.program = x.catalog.filas[0].PROGRAMA = 'DEMO-ORIGEN';
      proof.source.level = 'especialidad';
      proof.level = 'licenciatura';
      x.link.evidence!.memberships[0].level = 'licenciatura';
      x.link.evidence!.memberships = [
        ...x.link.evidence!.memberships,
        { program: 'DEMO-ORIGEN', level: 'especialidad', plan: 'A', track: 'otra' },
      ];
      expect(preselect(x).state).toBe('revisar');
      proof.reuse = 'Dictamen sintético acotado';
      expect(preselect(x)).toMatchObject({ state: 'candidata', rule: 'matricula-di-v1' });
      expect((await runBatch(data).acquire()).summary?.studentCourses).toBe(10);
      proof.row++;
      expect(preselect(x).state).toBe('revisar');
    });
    it('registra contradicciones de unidades sin sustituir el Estatus literal', async () => {
      const first = twoCourses(false)[0];
      const row = first.input.catalog.filas[0];
      row.DESARROLLADAS = 0;
      row.ESTADO = 'PENDIENTE';
      expect(preselect(first.input)).toMatchObject({ state: 'candidata', qualityIssue: true });
      expect((await runBatch([first]).acquire()).summary?.studentCourses).toBe(6);
      delete first.input.di;
      const missing = runBatch([first]);
      await expect(missing.acquire()).rejects.toThrow(/revisar/);
      expect(missing.calls).toHaveLength(0);
    });
    it('no adquiere un histórico sin nivel y sí permite reabrirlo hasta revocación', async () => {
      const prior = evidence();
      prior.input.qualification.allocations[0].placement.assignment = 'anterior';
      let granted = true;
      const open = reviewCut('previo', at, [prior], [], authority(prior.input), () =>
        granted ? scope : null,
      );
      const batch = runBatch([prior]);
      const report = await batch.acquire().catch(() => null);
      expect({ reads: batch.calls.length, expected: report?.summary?.expected ?? null }).toEqual({
        reads: 0,
        expected: null,
      });
      expect(open().report.summary?.expected).toBe(63);
      granted = false;
      expect(open).toThrow();
      expect(batch.calls).toEqual([]);
    });
  });
  function twoCourses(previous: boolean) {
    const first = shared().data;
    const second = evidence();
    const x = second.input;
    if (x.link.state !== 'confirmada') throw Error();
    x.week = structuredClone(first.input.week);
    x.courseId = x.link.courseId = 702;
    x.offering.row = x.link.row = 17;
    const q = x.qualification;
    x.offering.mixed = true;
    q.placement.plan = previous ? 'anterior' : 'meturs';
    if (previous) q.groups.reverse();
    x.offering.group = q.groups[0].group;
    for (const person of q.allocations) {
      const old = person.id === 2;
      person.placement.assignment = old ? 'anterior' : 'meturs';
      if (person.id === 3) {
        person.career = person.program = 'OTRA';
        person.coordination = 'Sur';
        person.mode = 'Virtual';
        person.placement = { term: 7, regular: false };
      }
      person.id += 10;
    }
    for (const { reading, rule, facts } of second.records) {
      const o = reading.observation;
      for (const ctx of [reading.context, o.context, rule.context]) {
        ctx.activity.courseId = 702;
        ctx.offering = { ...x.offering };
      }
      for (const mod of reading.modules) mod.courseId = 702;
      const row = reading.spai!.imparticiones![0];
      row.fila = 17;
      row.numero = '202.';
      row.grupo = x.offering.group;
      row.comparte = q.groups[1].group;
      reading.courses = [{ id: 702, fullname: '202. Seminario ficticio 27-2' }];
      for (const a of reading.saeko!.filas)
        a.matricula = 'TUP00' + (Number(a.matricula.slice(3)) + 10);
      for (const a of o.accounts) {
        a.id += 10;
        a.username = 'tup00' + a.id;
      }
      o.accounts.push(
        { id: 99, role: 'service', state: 'active' },
        { id: 98, role: 'staff', state: 'active', staffType: 'administrativo' },
        { id: 97, role: 'staff', state: 'active', staffType: 'docente' },
      );
      for (const proof of o.direct) {
        proof.courseId = 702;
        proof.id += 10;
      }
      o.participants = o.participants.map((id) => id + 10);
      o.submissions = o.submissions.map((id) => id + 10);
      for (const fact of facts) fact.id += 10;
    }
    return [activeCourse(first), activeCourse(second, 'maestría')];
  }
  for (const previous of [true, false]) {
    it(
      'DI activa · dos cursos con base ' +
        (previous ? 'anterior' : 'METURS') +
        ' sin constancia en el segundo',
      () => {
        const data = twoCourses(previous);
        const stamp = authority(...data.map((d) => d.input));
        const report = laboratoryReport(data, both, stamp);
        expect.soft(report.excluded).toBe(0);
        expect.soft(report.issues).toEqual([]);
        expect.soft(report.summary?.expected).toBe(210);
        expect(
          configurationReport(
            data.map(({ input }) => ({ input, history: new Map() })),
            () => both,
            stamp,
            at,
          ).expected,
        ).toBe(42);
      },
    );
  }
  function shared() {
    const x = course();
    x.week = {
      version: 'v1',
      cycle: '27-2',
      zone: 'America/Cancun',
      block: 'escolarizada',
      startsAt: '2027-01-04T00:00:00-05:00',
      deadline: '2027-01-11T00:00:00-05:00',
      checkGrading: true,
    };
    x.offering.mixed = true;
    const q = x.qualification;
    const cohort = '27-2 DEM 11 03A';
    q.policy.durations['LEG'] = 8;
    x.catalog.filas[0].AREA = 'PROFESIONALIZANTE';
    q.groups.push({ program: 'LEG', group: cohort, origin: 'anterior' });
    const original = q.allocations[0];
    q.allocations = [1, 2, 3, 5, 4, 6].map((id, i) => {
      const { program, group } = q.groups[Math.floor(i / 2)];
      return {
        ...original,
        id,
        program,
        career: program,
        cohort: group,
        placement: {
          regular: true,
          term: i >= 4 ? 3 : i < 2 ? 1 : 2,
          plan: i >= 4 ? 'anterior' : 'meturs',
          assignment: i >= 4 ? 'anterior' : 'meturs',
          reference: 'asignación ' + id,
        },
      };
    });
    const proof = {
      reference: 'acta demo',
      courseId: x.courseId,
      cycle: q.policy.cycle,
      sheet: x.offering.sheet,
      row: x.offering.row,
      origin: 'anterior' as const,
      program: 'LEG',
      cohort,
      targetProgram: x.offering.program,
      targetPlan: 'A',
      subjectId: 'CI',
      catalogVersion: 'DEMO-1',
      policyVersion: q.policy.version,
      from: submitted,
      until: expires,
      revoked: false,
    };
    q.equivalences = [proof];
    const data = evidence(x);
    for (const { reading, facts } of data.records) {
      const active = reading.observation;
      reading.spai!.imparticiones![0].comparte = q.groups
        .slice(1)
        .map((g) => g.group)
        .join(', ');
      for (const person of q.allocations) {
        const row = reading.saeko!.filas[person.id - 1];
        row.grupo = person.cohort;
        row.plan = person.program;
      }
      active.direct = [{ ...active.direct![0], id: 4 }];
      for (const id of [4, 6]) {
        active.accounts.push({ ...active.accounts[0], id, username: 'tup000' + id });
        active.participants!.push(id);
        facts.push({ ...facts[2], id });
      }
    }
    return {
      data,
      proof,
      stamp: authority(structuredClone(x)),
      history: [{ input: x, history: new Map() }],
    };
  }
  it('concilia tres cohortes, sin duplicar por matrícula directa ni trasladar permisos', () => {
    const { data, stamp, history } = shared();
    const report = laboratoryReport([data], scope, stamp);
    expect(report.issues).toEqual([]);
    expect(report.summary).toMatchObject({
      expected: 126,
      participants: 6,
      graded: 21,
      pending: 21,
    });
    expect(report.byOriginPlan.map((p) => [p.key, p.expected])).toEqual([
      ['meturs', 84],
      ['anterior', 42],
    ]);
    expect(report.byCohort.map((p) => p.expected)).toEqual([42, 42, 42]);
    expect(report.byActivity).toHaveLength(21);
    expect(report.detail?.filter((p) => p.equivalence === 'acta demo')).toHaveLength(42);
    const access = { ...scope, grants: [{ career: 'LEG' }] };
    expect(laboratoryReport([data], access, stamp).summary?.expected).toBe(42);
    for (const grant of [scope, access])
      expect(storedConfiguration(history, () => grant, stamp, at).expected).toBe(21);
    let permitted = true;
    const open = reviewCut('demo', at, [data], history, stamp, () => (permitted ? access : null));
    data.input.qualification.equivalences = [];
    expect(open().report.summary?.expected).toBe(42);
    permitted = false;
    expect(open).toThrow();
  });
  it('no publica una fracción ante pérdida o cambio de constancia', () => {
    const { data, stamp, history, proof } = shared();
    for (const changed of [
      { reference: '' },
      { revoked: true },
      { until: at },
      { from: expires },
      { targetPlan: 'B' },
      { policyVersion: 'otra' },
      { catalogVersion: 'vieja' },
      { courseId: 999 },
      { program: 'DEMO-A' },
      { row: 8 },
      { subjectId: 'otro' },
      { cohort: 'otra' },
      { cycle: '27-3' },
    ]) {
      data.input.qualification.equivalences = [{ ...proof, ...changed }];
      expect(locate(data.input).state).toBe('revisar');
      expect(laboratoryReport([data], scope, stamp).summary).toBeNull();
      expect(() => storedConfiguration(history, () => scope, stamp, at)).toThrow();
    }
    for (const proofs of [
      undefined,
      [],
      [proof, proof],
      [{ ...proof, reference: 'sustitución' }],
    ]) {
      data.input.qualification.equivalences = proofs;
      expect(laboratoryReport([data], scope, stamp).summary).toBeNull();
      expect(() => storedConfiguration(history, () => scope, stamp, at)).toThrow();
    }
  });
  it('una constancia individual admite una matrícula C.A. sin extenderse al grupo', () => {
    const x = course();
    const q = x.qualification;
    const p = q.allocations.find((a) => a.id === 5)!;
    p.placement.assignment = 'anterior';
    const proof = {
      reference: 'constancia personal',
      courseId: x.courseId,
      cycle: q.policy.cycle,
      sheet: x.offering.sheet,
      row: x.offering.row,
      origin: 'anterior' as const,
      studentId: p.id,
      program: p.program,
      cohort: p.cohort,
      targetProgram: x.offering.program,
      targetPlan: 'A',
      subjectId: 'CI',
      catalogVersion: 'DEMO-1',
      policyVersion: q.policy.version,
      from: at,
      until: expires,
      revoked: false,
    };
    q.equivalences = [proof];
    const data = evidence(x);
    expect(
      laboratoryReport([data], scope, authority(x)).byOriginPlan.find((g) => g.key === 'anterior')
        ?.expected,
    ).toBe(21);
    proof.studentId = 1;
    expect(locate(x).state).toBe('revisar');
  });
  it('no excluye prematuramente la cohorte base anterior que cuenta con respaldo de oferta', () => {
    const { data, proof } = shared();
    const x = data.input;
    const q = x.qualification;
    q.placement.plan = 'anterior';
    expect(locate(x).state).toBe('revisar');
    const base = q.groups[0];
    base.origin = 'anterior';
    for (const person of q.allocations.slice(0, 2)) person.placement = { ...q.placement };
    q.equivalences = [proof, { ...proof, program: base.program, cohort: base.group }];
    expect(
      laboratoryReport([data], scope, authority(x)).byOriginPlan.find((p) => p.key === 'anterior'),
    ).toMatchObject({ expected: 84, graded: 21, pending: 21 });
  });
  it('una identidad incierta impide la adquisición', async () => {
    const x = course();
    if (x.link.state !== 'confirmada') throw Error();
    x.link.key = x.catalog.filas[0].CLAVE_VIGENTE = 'GEN05';
    x.catalog.filas[0].AREA = 'GENERICA';
    x.link.title = x.catalog.filas[0].ASIGNATURA = 'Responsabilidad Social';
    x.offering.materia = 'Otra materia';
    let calls = 0;
    await expect(
      collectReport(
        [x],
        () => scope,
        generation,
        async () => {
          calls++;
          throw Error();
        },
        Date.now,
        () => true,
      ),
    ).rejects.toThrow(/revisar/);
    expect(calls).toBe(0);
  });
});
