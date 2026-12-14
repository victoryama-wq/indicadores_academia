import { describe, expect, it } from 'vitest';
import type { ReadScope } from '../../../core/reporting/report-contract';
import type { Reading } from './moodle-unit-report';
import { pilotReport } from './pilot-report';

const readAt = '2026-12-01T01:00:00Z';
const scope: ReadScope = { profile: 'sistemas', courses: ['101'], detail: true };
const common = { readAt, instance: 7, gradeScale: null, metrics: [], issues: [] };
const pilot: Reading = {
  courseId: 101,
  readAt,
  offering: { program: 'DEMO', groups: ['G'], version: 4 },
  summary: { students: 2, graded: 3, pending: 1, determined: 4 },
  activities: [
    {
      ...common,
      kind: 'tarea',
      summary: { students: 2, graded: 1, pending: 1, determined: 2 },
      deliveries: [
        { state: 'calificadas', bookGrade: 9 },
        { state: 'pendientes', bookGrade: 0 },
      ],
    },
    { ...common, kind: 'foro', summary: { students: 1, graded: 1, pending: null, determined: 1 } },
    {
      ...common,
      kind: 'examen',
      summary: { students: 2, graded: 1, pending: null, determined: 1 },
    },
  ],
};

describe('M10.1 · piloto de Unidad 1', () => {
  it('preserva el resumen emitido y la clave curso, tipo e instancia sin sumar personas', () => {
    const view = pilotReport(pilot, { fechaReal: '2026-11-30' }, 'entregas', scope);
    expect(view).toMatchObject({ source: 'piloto', cycle: 'p01', readAt, versions: { spai: 4 } });
    expect(view.summary.map((m) => m.value)).toEqual([2, 3, 1, 75]);
    expect(view.summary[1]).toMatchObject({
      unit: 'resultado-piloto',
      evidence: 'resumen-piloto',
      detail: false,
    });
    expect(view.rows.map((r) => r.activity)).toEqual(
      ['tarea', 'foro', 'examen'].map((kind) => ({ kind, instance: '7', course: '101' })),
    );
    expect(view.rows.map((r) => r.measures[1].unit)).toEqual(['par', 'nota-global', 'nota-final']);
    expect(view.rows.every((r) => r.unit === 'u01')).toBe(true);
    const unknown = pilotReport(
      { ...pilot, summary: { ...pilot.summary, graded: null, determined: null } },
      {},
      'entregas',
      scope,
    );
    expect(unknown.summary[1].value).toBeNull();
    expect(unknown.summary[3].ratio).toBeUndefined();
  });
  it('conserva el filtro de integradora, el pendiente y su nota cero en el libro', () => {
    const view = pilotReport(
      pilot,
      { tipoReal: 'integradora', lectura: readAt },
      'entregas',
      scope,
    );
    expect(view.rows).toHaveLength(1);
    expect(view.summary.map((m) => m.value)).toEqual([2, 1, 1, 50]);
    expect(view.rows[0].measures.find((m) => m.key === 'pendiente-con-nota')).toMatchObject({
      key: 'pendiente-con-nota',
      value: 1,
      evidence: 'libro',
    });
  });
  it('solo abre un agregado comprobado y conserva las notas globales sin deducir identidades', () => {
    const reading = structuredClone(pilot);
    reading.activities[1].metrics = [{ label: 'Notas globales', value: 1 }];
    const project = (detail: boolean) => pilotReport(reading, {}, 'entregas', { ...scope, detail });
    const view = project(true);
    expect(view.rows.map((row) => row.canOpen)).toEqual([true, true, false]);
    expect(view.rows[1].measures[1]).toMatchObject({ unit: 'nota-global', value: 1, detail: true });
    expect(view.rows[1].measures[2]).toMatchObject({ value: null, detail: false });
    expect(
      project(false).rows.every((row) => !row.canOpen && row.measures.every((m) => !m.detail)),
    ).toBe(true);
    reading.activities[1].readAt = null;
    expect(project(true).rows[1].canOpen).toBe(false);
  });

  it('expone el motivo de cobertura parcial del foro sin inferir pendientes', () => {
    const partial = structuredClone(pilot);
    partial.activities[1].issues = ['Participación incompleta'];
    partial.activities[1].summary.students = null;
    const view = pilotReport(partial, { tipo: 'foro' }, 'entregas', scope);
    expect(view.coverage.state).toBe('parcial');
    expect(view.summary[0].value).toBeNull();
    expect(view.rows[0].measures[1]).toMatchObject({
      value: 1,
      unit: 'nota-global',
      coverage: { state: 'parcial', reason: 'Participación incompleta' },
    });
    expect(view.summary[2]).toMatchObject({
      value: null,
      coverage: { state: 'fuera-de-cobertura' },
    });
  });
  it('una nota final sin detalle no se convierte en entrega ni identifica a una persona', () => {
    const exam = pilotReport(pilot, { tipo: 'examen' }, 'entregas', scope);
    expect(exam.summary[1]).toMatchObject({
      value: 1,
      unit: 'nota-final',
      evidence: 'examen',
      detail: false,
    });
    expect(exam.summary[2].value).toBeNull();
    expect(exam.rows[0].measures.every((m) => !m.detail)).toBe(true);
    expect(JSON.stringify(exam)).not.toContain('deliveries');
  });
  it('rechaza consultas no soportadas, filtro de grupo sin conciliar y lectura distinta', () => {
    for (const q of ['estudiantes', 'docentes'] as const)
      expect(pilotReport(pilot, {}, q, scope)).toMatchObject({
        coverage: { state: 'fuera-de-cobertura' },
        summary: [],
        rows: [],
      });
    for (const filters of [
      { grupo: 'G' },
      { periodo: 'p02' },
      { lectura: 'anterior' },
      { corteId: 'ajeno' },
      { fechaReal: '2026-12-01' },
    ])
      expect(pilotReport(pilot, filters, 'entregas', scope).rows).toEqual([]);
    expect(pilotReport(pilot, {}, 'entregas', { ...scope, courses: [] }).summary).toEqual([]);
    const reduced = pilotReport(pilot, { tipo: 'tarea' }, 'entregas', { ...scope, detail: false });
    expect(reduced.summary.every((m) => !m.detail)).toBe(true);
    expect(reduced.rows[0].activity).toBeUndefined();
  });
});
