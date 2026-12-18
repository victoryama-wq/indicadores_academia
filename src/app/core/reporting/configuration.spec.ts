import {
  configuration,
  deadlines,
  type ConfigurationEntry,
  type Extension,
  type ExtensionPolicy,
  type Observation,
} from '../../../../scripts/moodle/audience/configuration';
import type { Located } from '../../../../scripts/moodle/audience/discovery';

// Cancún, calendario y constancias de laboratorio.
const day = (d: number) => '2027-01-' + String(d).padStart(2, '0') + 'T00:00:00-05:00';
const deadline = day(11);
const at = day(31);
const all = () => true;
function slot(): Located {
  return {
    courseId: 12,
    cmid: 100,
    instance: 7,
    kind: 'tarea',
    restricted: false,
    schedule: {
      hoja: 'Ficticia',
      fila: 2,
      bloque: 'escolarizada',
      unidad: 'u01',
      actividad: 'Ejercicio',
      tipo: 'integradora',
      parcial: 'PARCIAL 1 | 30%',
      ponderacion: 10,
      apertura: day(15),
      entrega: day(24),
      corte: day(24),
      recordatorio: null,
    },
  };
}
function seen(observedAt: string, configured = true): Observation {
  return {
    cutId: 'obs-' + observedAt,
    sourceVersion: 'servicio-1',
    observedAt,
    validUntil: '2027-02-01T00:00:00-05:00',
    visible: true,
    restricted: false,
    grading: true,
    dates: configured
      ? { apertura: day(15), entrega: day(24), corte: day(24) }
      : { apertura: null, entrega: null, corte: null },
  };
}
function entry(...observations: Observation[]): ConfigurationEntry {
  return {
    slot: slot(),
    observations,
    policy: {
      cycle: '27-2',
      block: 'escolarizada',
      version: 'v1',
      zone: 'America/Cancun',
      startsAt: day(4),
      deadline,
      checkGrading: true,
    },
  };
}
function change(overrides: Partial<Extension> = {}): Extension {
  return {
    studentId: null,
    field: 'corte',
    previous: day(24),
    until: day(26),
    reference: 'constancia ficticia',
    changedAt: day(6),
    firstSeenAt: day(6),
    ...overrides,
  };
}
function policy(...changes: Extension[]): ExtensionPolicy {
  return {
    version: 'v1',
    sourceVersion: 'm1',
    cutId: 'corte',
    courseId: 12,
    cmid: 100,
    instance: 7,
    kind: 'tarea',
    grading: 'duracion-original',
    changes,
  };
}
function due(
  sent: number | null,
  rules: ExtensionPolicy,
  id = 7,
  teacherUntil: string | null = day(27),
) {
  return deadlines(slot(), { id, at: sent === null ? null : day(sent) }, teacherUntil, at, rules);
}

describe('Configuración docente independiente por módulo', () => {
  it('distingue anticipada, parcial, ausente, oportuna y el instante de vencimiento de la semana', () => {
    const project = (o: Observation, cut = o.observedAt) =>
      configuration([entry(o)], cut, all).rows[0];
    expect(project(seen(day(2), false))).toMatchObject({
      state: 'no exigible',
      overdue: false,
      pending: false,
    });
    expect(project(seen(day(2)))).toMatchObject({ state: 'anticipada', onTime: true });
    const partial = seen(day(7), false);
    expect(project(partial)).toMatchObject({ state: 'ausente en plazo', pending: true });
    partial.dates.apertura = day(15);
    expect(project(partial, '2027-01-11T04:59:59Z')).toMatchObject({
      state: 'parcial en plazo',
      pending: true,
    });
    expect(project(partial, '2027-01-11T05:00:00Z')).toMatchObject({
      state: 'parcial vencida',
      overdue: true,
    });
    expect(project(seen(day(5)))).toMatchObject({ state: 'oportuna', onTime: true });
    expect(project(seen(deadline, false))).toMatchObject({
      state: 'ausente vencida',
      overdue: true,
    });
  });
  it('conserva incumplimientos anteriores, ordena por corte y no inventa la fecha de primera configuración', () => {
    const current = seen(day(13));
    const lost = seen(day(11), false);
    const late = configuration([entry(current, lost)], at, all).rows[0];
    expect(late).toMatchObject({
      firstSeenAt: deadline,
      lastSeenAt: day(13),
      historicalGap: true,
      onTime: false,
      state: 'extemporánea',
    });
    expect(late.history.map((h) => h.correct)).toEqual([false, true]);
    expect(configuration([entry(current, lost)], deadline, all).overdue).toBe(1);
    const unknown = configuration([entry(current)], at, all);
    expect(unknown).toMatchObject({
      configured: 1,
      configurationPercent: 100,
      timingUnknown: 1,
      timelyPercent: null,
    });
    expect(unknown.rows[0].state).toBe('oportunidad desconocida');
    current.completedAt = day(10);
    expect(configuration([entry(current)], at, all).timelyPercent).toBe(100);
    current.completedAt = day(11);
    expect(configuration([entry(current)], at, all).late).toBe(1);
    current.dates.corte = null;
    expect(late.history[1].dates.corte).toBe(day(24));
  });
  it('verifica fechas y calificación según el bloque, separa ocultación y restricciones', () => {
    const early = seen(day(5));
    early.visible = false;
    const input = entry(early);
    expect(configuration([input], day(5), all)).toMatchObject({
      configured: 1,
      availabilityIssues: 0,
    });
    early.observedAt = day(16);
    early.restricted = true;
    expect(configuration([input], at, all)).toMatchObject({ configured: 1, availabilityIssues: 1 });
    early.visible = true;
    expect(configuration([input], at, all).rows[0].history[0].availability).toBe(
      'restricción por verificar',
    );
    input.slot.kind = 'foro';
    input.slot.schedule.tipo = 'foro';
    input.slot.schedule.entrega = null;
    input.slot.schedule.bloque = input.policy.block = 'transversal1';
    input.policy.checkGrading = false;
    delete early.dates.entrega;
    expect(configuration([input], at, all).configured).toBe(1);
    early.grading = false;
    expect(configuration([input], at, all)).toMatchObject({
      configured: 0,
      implementationIssues: 1,
    });
    delete early.grading;
    expect(configuration([input], at, all)).toMatchObject({
      configurationPercent: null,
      unknown: 1,
      overdue: 0,
    });
  });
  it('sin permisos, vigencia o certeza de apertura no acredita incumplimiento', () => {
    const o = seen(day(10));
    const input = entry(o);
    delete o.dates.corte;
    expect(configuration([input], at, all)).toMatchObject({
      configurationPercent: null,
      overdue: 0,
    });
    o.dates.corte = day(24);
    o.dates.apertura = day(14);
    expect(configuration([input], at, all).rows[0].history[0].changes).toEqual(['apertura']);
    o.validUntil = at;
    expect(configuration([input], at, all).unknown).toBe(1);
    expect(configuration([input], at, () => false)).toMatchObject({
      expected: 0,
      rows: [],
      configurationPercent: null,
    });
    expect(configuration([entry()], at, all).unknown).toBe(1);
  });
  it('incluye las siete unidades de cuatro cursos y cuenta cada actividad compartida una vez', () => {
    const inputs = Array.from({ length: 84 }, (_, i) => {
      const o = seen(day(7), i < 75),
        e = entry(o);
      const s = e.slot;
      s.courseId += Math.floor(i / 21);
      s.instance = i + 1;
      s.cmid += i;
      s.kind = (['tarea', 'foro', 'examen'] as const)[i % 3];
      s.schedule.tipo = s.kind === 'tarea' ? 'integradora' : s.kind;
      s.schedule.unidad = 'u0' + (1 + Math.floor((i % 21) / 3));
      if (i < 6) {
        o.dates.corte = day(26);
        e.extensions = {
          ...policy(change()),
          courseId: s.courseId,
          instance: s.instance,
          cmid: s.cmid,
          kind: s.kind,
        };
      }
      return e;
    });
    const result = configuration([...inputs, structuredClone(inputs[0])], at, all);
    expect(result).toMatchObject({
      expected: 84,
      configured: 75,
      onTime: 75,
      extended: 6,
      overdue: 9,
      configurationPercent: 89.29,
      timelyPercent: 89.29,
    });
    expect(configuration(inputs, at, (s) => s.courseId === 12)).toMatchObject({
      expected: 21,
      configured: 21,
    });
    const conflict = structuredClone(inputs[0]);
    conflict.observations[0].dates.apertura = null;
    expect(() => configuration([...inputs, conflict], at, all)).toThrow('incompatibles');
  });
});

describe('Plazos individuales · opción C', () => {
  it('preserva el plazo original para A y B y concede el 29 solo a C y D', () => {
    const extension = policy(change());
    for (const sent of [23, 24])
      expect(due(sent, extension)).toMatchObject({
        duringExtension: false,
        late: false,
        teacherUntil: day(27),
      });
    for (const sent of [25, 26]) {
      const result = due(sent, extension);
      expect(result).toMatchObject({
        duringExtension: true,
        late: false,
        originalTeacherUntil: day(27),
        close: day(26),
      });
      expect(Date.parse(result.teacherUntil!)).toBe(Date.parse(day(29)));
      expect(result.history[0]).toMatchObject({
        original: day(24),
        changedAt: day(6),
        firstSeenAt: day(6),
        addedMs: 2 * 86400000,
      });
    }
    expect(due(null, extension)).toMatchObject({
      duringExtension: false,
      late: null,
      close: day(26),
    });
    expect(due(27, extension)).toMatchObject({
      duringExtension: false,
      late: true,
      teacherUntil: null,
    });
  });
  it('aplica una prórroga individual solo a su destinatario y protege entregas y reentregas previas', () => {
    const individual = policy(change({ studentId: 7 }));
    expect(due(25, individual, 8)).toMatchObject({
      extended: false,
      late: true,
      teacherUntil: day(27),
    });
    const second = change({
      studentId: 7,
      previous: day(26),
      firstSeenAt: day(26),
      changedAt: day(26),
      until: day(28),
    });
    const successive = policy(second, ...individual.changes);
    const first = due(25, successive);
    expect(Date.parse(first.teacherUntil!)).toBe(Date.parse(day(29)));
    expect(Date.parse(due(27, successive).teacherUntil!)).toBe(Date.parse(day(31)));
    expect(first.history.map((h) => h.previous)).toEqual([day(24), day(26)]);
    const saved = deadlines(slot(), { id: 7, at: day(23) }, day(27), day(25), successive);
    expect(saved).toMatchObject({ close: day(26), teacherUntil: day(27) });
    expect(saved.history).toHaveLength(1);
  });
  it('no supone tres días ni concede ampliaciones sin constancia', () => {
    const extension = policy(change());
    expect(due(25, extension, 7, null).teacherUntil).toBeNull();
    expect(Date.parse(due(25, extension, 7, day(25)).teacherUntil!)).toBe(Date.parse(day(27)));
    delete extension.grading;
    expect(due(25, extension).teacherUntil).toBeNull();
    expect(due(25, policy(change({ teacherUntil: day(30) }))).teacherUntil).toBe(day(30));
    for (const bad of [
      change({ reference: '' }),
      change({ until: day(23) }),
      change({ previous: day(22) }),
    ])
      expect(due(25, policy(bad))).toMatchObject({ review: true, teacherUntil: null, late: null });
    expect(due(25, { ...extension, cmid: 17 })).toMatchObject({ review: true, teacherUntil: null });
  });
  it('reconoce la extensión de entrega sin borrar una configuración inicialmente vencida', () => {
    const closed = seen(day(12), false),
      extended = seen(day(16));
    const input = entry(extended, closed);
    input.slot.schedule.corte = day(28);
    input.extensions = policy(
      change({ field: 'entrega', changedAt: day(15), firstSeenAt: day(15) }),
    );
    extended.dates.entrega = day(26);
    extended.dates.corte = day(28);
    expect(configuration([input], at, all).rows[0]).toMatchObject({
      historicalGap: true,
      extended: true,
      onTime: false,
      correct: true,
    });
  });
});

it('no expone prórrogas individuales fuera del ámbito ni multiplica la actividad', () => {
  const e = entry(seen(day(7)));
  e.extensions = policy(change({ studentId: 7 }), change({ studentId: 8 }));
  expect(configuration([e], at, all).extended).toBe(0);
  const visible = configuration([e], at, all, (_, id) => id === 7);
  expect(visible).toMatchObject({ expected: 1, configured: 1, extended: 1 });
  expect(JSON.stringify(visible)).not.toContain('studentId');
});

it('registra solo diferencias observadas y rechaza reglas incompatibles para el bloque', () => {
  const first = seen(day(7));
  const next = seen(day(12));
  next.dates.apertura = '2027-01-15T05:00:00Z';
  next.grading = false;
  next.visible = false;
  const e = entry(first, next);
  expect(configuration([e], at, all).rows[0].history[1].changedFields).toEqual([
    'visible',
    'grading',
  ]);
  const other = entry(next);
  other.slot.cmid++;
  other.policy.version = 'v2';
  expect(() => configuration([e, other], at, all)).toThrow('Reglas incompatibles');
});

describe('Coherencia de plazos y cierre efectivo', () => {
  for (const studentId of [null, 7]) {
    it(
      'conserva el plazo docente reconocido ante reducción ' + (studentId ? 'personal' : 'general'),
      () => {
        const rules = policy(change({ studentId, teacherUntil: day(28) }));
        expect(due(25, rules, 7, day(30))).toMatchObject({
          teacherUntil: day(30),
          teacherConflict: true,
          duringExtension: true,
        });
        expect(due(23, rules, 7, day(30)).teacherUntil).toBe(day(30));
        if (studentId) expect(due(25, rules, 8, day(30))).toMatchObject({ teacherConflict: false });
      },
    );
  }
  it('una segunda ampliación no recorta la primera ni modifica el pasado', () => {
    const rules = policy(
      change({ teacherUntil: day(31) }),
      change({
        studentId: 7,
        previous: day(26),
        until: day(28),
        teacherUntil: day(29),
        firstSeenAt: day(27),
      }),
    );
    expect(due(27, rules)).toMatchObject({ teacherUntil: day(31), teacherConflict: true });
    expect(due(25, rules)).toMatchObject({ teacherUntil: day(31), teacherConflict: false });
  });
  it('no convierte una entrega posterior al cierre en autorización de envío', () => {
    const o = seen(day(7));
    o.dates.entrega = day(26);
    const e = entry(o);
    e.extensions = policy(change({ field: 'entrega' }));
    expect(configuration([e], at, all)).toMatchObject({
      configured: 0,
      incidents: 1,
      configurationPercent: null,
    });
    expect(due(25, e.extensions)).toMatchObject({
      review: true,
      close: day(24),
      teacherUntil: null,
    });
    e.extensions = policy(change({ field: 'entrega' }), change({ studentId: 7 }));
    expect(due(25, e.extensions)).toMatchObject({ review: false, duringExtension: true });
    expect(due(25, e.extensions, 8).review).toBe(true);
    expect(configuration([e], at, all, all).configured).toBe(0);
    o.dates.corte = day(26);
    e.extensions = policy(change({ field: 'entrega' }), change());
    expect(configuration([e], at, all).configured).toBe(1);
  });
  it('limita la inconsistencia al ámbito individual y respeta tipos sin fecha de entrega', () => {
    const e = entry(seen(day(7)));
    e.extensions = policy(change({ field: 'entrega', studentId: 7 }));
    expect(configuration([e], at, all, all)).toMatchObject({
      configured: 0,
      incidents: 1,
      unknown: 1,
    });
    expect(configuration([e], at, all, () => false).configured).toBe(1);
    for (const kind of ['foro', 'examen'] as const) {
      const other = entry(seen(day(7)));
      other.slot.kind = kind;
      other.slot.schedule.tipo = kind;
      other.slot.schedule.entrega = null;
      delete other.observations[0].dates.entrega;
      expect(configuration([other], at, all).configured).toBe(1);
    }
  });
});
