import { describe, expect, it } from 'vitest';
import { TEACHER_CONTEXT } from '../models';
import type { CycleCut, Task } from '../institutional/cycle-cut';
import { indicators } from '../institutional/cycle-cut';
import type { Measure, ReadScope } from './report-contract';
import { columns, queries } from './report-breakdown';
import { demoCalendar, sampleBatch } from './report-fixtures';
import { INPUT_TYPES } from './report-models';
import { reportCut, selectReport } from './report-selectors';
import { simulatedReport } from './simulated-report';
import { operationalReport } from './operational-report';

const scope: ReadScope = {
  profile: 'coordinacion',
  courses: ['demo-curso', '7', '8'],
  detail: true,
};
const inputs = INPUT_TYPES.map((tipo) => {
  const batch = sampleBatch(tipo, 'p01');
  if (batch.tipo === 'bajas') batch.filas = [];
  if (batch.tipo === 'calendario') batch.filas = [{ ...demoCalendar('p01'), cursoCompleto: true }];
  return { batch, version: 2 };
});
const filters = { ...TEACHER_CONTEXT, unidad: 'u01' };
const at = '2027-01-04T12:00:00Z';
const course = {
  id: 7,
  numero: '007',
  materia: 'Demo',
  program: 'D',
  groups: ['G1', 'G2'],
  teacherId: 'T',
  teacher: 'Docente',
};
const task: Task = {
  course,
  id: 51,
  unit: '1',
  type: 'integradora',
  name: 'Actividad ficticia',
  evidence: {
    expected: null,
    readAt: at,
    rows: [
      { student: 'uno', state: 'calificadas', bookGrade: 9 },
      { student: 'dos', state: 'pendientes', bookGrade: 0 },
    ],
  },
};
const cut: CycleCut = {
  cycle: 'p02',
  status: 'complete',
  id: 'corte-demo',
  readAt: at,
  savedAt: at,
  sourceVersion: 'v3',
  courses: [course],
  tasks: [task],
};
const value = (list: readonly Measure[], key: Measure['key']) => list.find((m) => m.key === key)!;
const project = (tasks: Task[]) =>
  operationalReport('p02', { ...cut, tasks }, {}, 'entregas', scope);

describe('M10.1 · simulación', () => {
  it('preserva el corte, las cuatro tarjetas, columnas, tipos y nota cero de la actividad', () => {
    const view = simulatedReport(inputs, filters, 'entregas', scope);
    const original = selectReport(
      inputs.map((x) => x.batch),
      filters,
    );
    expect(view).toMatchObject({
      source: 'simulada',
      query: 'entregas',
      cycle: 'p01',
      filters,
      readAt: reportCut('p01'),
      versions: { spai: 2 },
      scope,
    });
    expect(view.summary.map((m) => m.value)).toEqual([1, original.counts.graded, 0, 100]);
    expect(view.summary[1]).toMatchObject({ key: 'calificada', value: 1, detail: true });
    expect(view.summary[2]).toMatchObject({
      key: 'pendiente',
      meaning: 'cero-acreditado',
      detail: false,
    });
    expect(view.rows.map((row) => row.kind)).toEqual(['tarea', 'foro', 'examen']);
    for (const row of view.rows) expect(row.measures.map((m) => m.key)).toEqual(columns.entregas);
  });

  it('distingue ausencia acreditada, falta de evidencia y un insumo pendiente', () => {
    const changed = structuredClone(inputs);
    const book = changed.find((x) => x.batch.tipo === 'calificaciones')!.batch;
    if (book.tipo !== 'calificaciones') throw Error();
    book.filas[0].entregaEn = null;
    const missing = () => simulatedReport(changed, filters, 'entregas', scope).rows[0].measures;
    expect(value(missing(), 'sin-entrega')).toMatchObject({
      value: 1,
      meaning: 'ausencia-acreditada',
    });
    book.filas = [];
    expect(value(missing(), 'sin-datos').value).toBe(1);
    expect(value(missing(), 'sin-entrega')).toMatchObject({
      value: null,
      meaning: 'desconocido',
      detail: false,
    });
    expect(simulatedReport([], filters, 'entregas', scope)).toMatchObject({
      coverage: { state: 'insumo-pendiente' },
      summary: [],
      rows: [],
    });
  });

  it('no publica ceros por un corte ausente ni atribuye una nota a dos tipos con el mismo ID', () => {
    expect(simulatedReport(inputs, { ...filters, corte: 'c02' }, 'entregas', scope)).toMatchObject({
      readAt: null,
      summary: [],
      coverage: { state: 'desconocido' },
    });
    const ambiguous = structuredClone(inputs);
    const calendar = ambiguous.find((entry) => entry.batch.tipo === 'calendario')!.batch;
    if (calendar.tipo !== 'calendario') throw Error();
    calendar.filas.push({ ...calendar.filas[0], tipo: 'foro' });
    expect(simulatedReport(ambiguous, filters, 'entregas', scope)).toMatchObject({
      rows: [],
      summary: [],
      coverage: { state: 'desconocido' },
    });
  });

  it('mantiene los selectores de las otras dos consultas', () => {
    expect(
      simulatedReport(inputs, filters, 'estudiantes', scope).summary.map((m) => m.value),
    ).toEqual([1, 1]);
    expect(simulatedReport(inputs, filters, 'docentes', scope).summary.map((m) => m.value)).toEqual(
      [0, 0, 0],
    );
    const denied = simulatedReport(inputs, filters, 'entregas', { ...scope, detail: false });
    expect(
      [...denied.summary, ...denied.rows.flatMap((r) => r.measures)].every((m) => !m.detail),
    ).toBe(true);
  });
});

describe('M10.1 · operativo por corte', () => {
  it('preserva filtros, versión, pendiente, avance y nota directa cero sin crear otra entrega', () => {
    const selection = {
      corteId: cut.id,
      periodo: 'p02',
      carrera: 'D',
      tipoReal: 'integradora',
      unidad: '1',
      tareaReal: '51',
    };
    const view = operationalReport('p02', cut, selection, 'entregas', scope);
    expect(view).toMatchObject({
      filters: selection,
      cutId: cut.id,
      readAt: at,
      savedAt: at,
      versions: { spai: 'v3' },
    });
    expect(view.summary.map((m) => m.value)).toEqual([2, 1, 1, 50]);
    expect(value(view.summary, 'avance').ratio).toEqual({ numerator: 1, denominator: 2 });
    expect(value(view.summary, 'pendiente').detail).toBe(true);
    expect(view.rows[0].activity).toEqual({ course: '7', kind: 'tarea', instance: '51' });
    expect(value(view.rows[0].measures, 'pendiente-con-nota')).toMatchObject({
      value: 1,
      evidence: 'libro',
    });
    expect(value(view.rows[0].measures, 'sin-entrega').value).toBeNull();
    expect(JSON.stringify(view)).not.toContain('uno');
  });

  it('conserva una única persona entre cursos y un par por actividad aunque el curso sea compartido', () => {
    const second = { ...task, course: { ...course, id: 8 }, id: 52 };
    const shared = { ...cut, courses: [course, second.course], tasks: [task, second] };
    const expected = indicators(shared.tasks);
    const projections = queries.map((q) => operationalReport('p02', shared, {}, q.id, scope));
    expect(projections.map((p) => p.summary.map((m) => m.value))).toEqual([
      [1, 2],
      [2, 2, 2, 50],
      [1, 2, 2, 2],
    ]);
    expect(projections[1].summary[0].value).toBe(expected.students);
    expect(projections[1].summary[1].value).toBe(expected.graded);
    const restricted = operationalReport('p02', shared, { grupo: 'G1' }, 'entregas', scope);
    expect(restricted).toMatchObject({ coverage: { state: 'desconocido' }, rows: [], summary: [] });
  });

  it('distingue cero pendiente, población desconocida y ausencia con destinatario acreditado', () => {
    const empty = project([{ ...task, evidence: { readAt: at, expected: null, rows: [] } }]);
    expect(value(empty.summary, 'pendiente')).toMatchObject({
      value: 0,
      meaning: 'cero-acreditado',
    });
    expect(value(empty.summary, 'avance')).toMatchObject({
      value: null,
      coverage: { state: 'no-aplica' },
    });
    expect(value(empty.rows[0].measures, 'esperados').value).toBeNull();
    const known = project([
      {
        ...task,
        evidence: { readAt: at, expected: 1, rows: [{ student: 'u', state: 'sin-entrega' }] },
      },
    ]);
    expect(value(known.rows[0].measures, 'sin-entrega')).toMatchObject({
      value: 1,
      meaning: 'ausencia-acreditada',
    });
  });

  it('no convierte una lectura fallida en cero ni completa notas omitidas', () => {
    const partial = project([
      task,
      { ...task, id: 52, evidence: null, notice: 'Actividad restringida' },
    ]);
    expect(partial.coverage.state).toBe('parcial');
    expect(value(partial.rows[1].measures, 'calificada')).toMatchObject({
      value: null,
      coverage: { state: 'parcial', reason: 'Actividad restringida' },
      detail: false,
    });
    const unknown = project([
      {
        ...task,
        evidence: { readAt: at, expected: null, rows: [{ student: 'u', state: 'pendientes' }] },
      },
    ]);
    expect(value(unknown.rows[0].measures, 'pendiente-con-nota').value).toBeNull();
    expect(value(unknown.summary, 'pendiente').value).toBe(1);
  });

  it('vincula la selección al ciclo habilitado y conserva el ID histórico frente al instante de otra sesión', () => {
    const later = { ...cut, cycle: '27-3' };
    const historical = { periodo: '27-3', corteId: cut.id, lectura: 'instante-anterior' };
    expect(operationalReport('27-3', later, historical, 'entregas', scope)).toMatchObject({
      cycle: '27-3',
      cutId: cut.id,
      summary: project(cut.tasks).summary,
    });
    for (const enabled of [null, '', 'p01', 'p02'])
      expect(operationalReport(enabled, later, historical, 'entregas', scope)).toMatchObject({
        coverage: { state: 'fuera-de-cobertura' },
        summary: [],
        rows: [],
      });
    expect(operationalReport('27-3', cut, {}, 'entregas', scope).summary).toEqual([]);
    expect(
      operationalReport('p02', { ...cut, id: undefined }, { lectura: 'otra' }, 'entregas', scope)
        .summary,
    ).toEqual([]);
  });

  it('el estado filtra el desglose, preserva el resumen y no inventa cobertura de otros tipos', () => {
    const extra = {
      ...task,
      id: 99,
      evidence: {
        readAt: at,
        expected: null,
        rows: [{ student: 'tres', state: 'calificadas' as const }],
      },
    };
    const result = operationalReport(
      'p02',
      { ...cut, tasks: [task, extra] },
      { estado: 'pendiente' },
      'entregas',
      scope,
    );
    expect(result.summary.map((m) => m.value)).toEqual([3, 2, 1, 67]);
    expect(result.categories?.map((c) => c.measures.map((m) => m.value))).toEqual([
      [1, 1, null, null],
      [null, null, null, null],
      [null, null, null, null],
    ]);
    expect(
      result.categories?.[1].measures.every(
        (m) => !m.detail && m.coverage.state === 'fuera-de-cobertura',
      ),
    ).toBe(true);
  });

  it('rechaza ámbito ajeno, corte distinto y tipos sin lector, aun con enlace directo', () => {
    for (const f of [
      { tipo: 'foro' },
      { tipo: 'examen' },
      { periodo: 'p01' },
      { corteId: 'otro' },
      { lectura: 'otra' },
      { fechaReal: '2027-01-03' },
    ])
      expect(operationalReport('p02', cut, f, 'entregas', scope).summary).toEqual([]);
    expect(
      operationalReport('p02', cut, { detalleId: '51' }, 'entregas', { ...scope, courses: [] }),
    ).toMatchObject({
      coverage: { state: 'fuera-de-cobertura' },
      summary: [],
      rows: [],
    });
    const restricted = operationalReport('p02', cut, { detalleId: '51' }, 'entregas', {
      ...scope,
      detail: false,
    });
    expect(restricted.rows[0].activity).toBeUndefined();
    expect(restricted.categories?.every((row) => row.measures.every((m) => !m.detail))).toBe(true);
    expect([...restricted.summary, ...restricted.rows[0].measures].some((m) => m.detail)).toBe(
      false,
    );
    expect(
      operationalReport('p02', { ...cut, status: 'prepared' }, {}, 'entregas', scope).coverage
        .state,
    ).toBe('insumo-pendiente');
  });
});
