import { describe, it, expect } from 'vitest';
import { coursesFor, filterOptions, indicators, selectCourses, selectTasks, type CycleCut, type Task } from './cycle-cut';

const a = {
  id: 101,
  numero: '001',
  materia: 'Curso A',
  program: 'ADM',
  groups: ['A'],
  teacherId: 'x',
  teacher: 'Docente X',
  modality: 'Virtual',
};
const b = { ...a, id: 102, materia: 'Curso B', groups: ['B'], teacherId: 'y' };
const at = '2027-01-04T16:00:00Z';
const tasks: Task[] = [
  {
    id: 11,
    course: a,
    name: 'Balance',
    unit: null,
    evidence: { expected: null, readAt: at, rows: [{ student: 'uno', state: 'pendientes' }] },
  },
  {
    id: 12,
    course: b,
    name: 'Costos',
    type: 'integradora',
    unit: '1',
    evidence: {
      expected: 3,
      readAt: at,
      rows: [
        { student: 'uno', state: 'calificadas' },
        { student: 'dos', state: 'calificadas' },
        { student: 'tres', state: 'sin-entrega' },
      ],
    },
  },
];
const cut: CycleCut = { cycle: 'p02', status: 'complete', courses: [a, b], tasks, readAt: at };
describe('Corte académico común', () => {
  it('cuenta una vez cada pendiente con nota y conserva la incertidumbre del libro y del grupo', () => {
    const task = { ...tasks[0], evidence: { expected: null, readAt: at, rows: [
      { student: 'uno', state: 'pendientes' as const, bookGrade: 0 },
      { student: 'dos', state: 'pendientes' as const, bookGrade: null },
      { student: 'tres', state: 'pendientes' as const },
    ] } };
    expect(indicators([task, task])).toMatchObject({pending: 3, pendingBook: 'Con nota en el libro: 1 · 1 por confirmar'});
    expect(indicators([task], 'Grupo en conciliación').pendingBook).toBe('Con nota en el libro: Por confirmar');
  });
  it('cuenta una persona en dos cursos y una entrega por persona y actividad, incluso con filas repetidas', () => {
    const sel = selectTasks(cut, { carrera: 'ADM' });
    expect(indicators([...sel, sel[0]])).toMatchObject({
      students: 3,
      gradedStudents: 2,
      pending: 1,
      graded: 2,
      received: 3,
      advance: 67,
      missing: null,
      expected: null,
    });
    expect(indicators(selectTasks(cut, { docente: 'x' }))).toMatchObject({
      pending: 1,
      advance: 0,
    });
    expect(indicators(selectTasks(cut, { asignatura: '102', unidad: '1' }))).toMatchObject({
      graded: 2,
      pending: 0,
      expected: 3,
      missing: 1,
    });
  });
  it.each(['integradora', 'tarea'])('reúne tareas e integradoras con ambos alias (%s)', tipo => {
    const selected = selectTasks(cut, { tipo });
    expect(selected.map(t => t.name)).toEqual(['Balance', 'Costos']);
    expect(indicators([...selected, selected[1]])).toMatchObject({ gradedStudents: 2, received: 3, graded: 2, pending: 1 });
  });
  it('aísla adscripciones, tipos y lecturas fallidas sin fabricar ceros', () => {
    expect(selectCourses(cut.courses, { grupo: 'A' })).toEqual([a]);
    expect(indicators(selectTasks(cut, { grupo: 'A' }), 'A').pending).toBeNull();
    expect(selectTasks(cut, { carrera: 'OTRA' })).toEqual([]);
    expect(selectTasks(cut, { modalidad: 'Ejecutiva' })).toEqual([]);
    expect(selectTasks(cut, { tipo: 'foro' })).toEqual([]);
    const empty = { ...tasks[0], evidence: { expected: null, readAt: at, rows: [] } };
    const failed = { ...tasks[1], evidence: null };
    expect(indicators([empty])).toMatchObject({
      pending: 0,
      graded: 0,
      advance: null,
      missing: null,
    });
    expect(indicators([failed])).toMatchObject({ pending: null, graded: null, verified: 0 });
    expect(indicators([tasks[0], failed])).toMatchObject({
      pending: 1,
      partial: true,
      expected: null,
    });
  });
});

it('usa solo el conjunto autorizado para opciones, detalle y totales entre ciclos', () => {
  const reduced={...cut,courses:[{...a,coordination:'Norte'}]};
  expect(coursesFor(reduced,{coordinacion:'Sur'})).toEqual([]);
  expect(coursesFor(reduced,{coordinacion:'Norte'})).toHaveLength(1);
  expect(coursesFor(reduced,{periodo:'27-3'})).toEqual([]);
  expect(selectTasks(reduced,{periodo:'27-3'})).toEqual([]);
  for(const invalid of [{asignatura:'102'},{docente:'y'},{grupo:'B'},{tareaReal:'12'},{detalleId:'12'},{unidad:'1'}]) {
    expect(coursesFor(reduced,invalid)).toEqual([]);
    expect(selectTasks(reduced,invalid)).toEqual([]);
    expect(indicators(selectTasks(reduced,invalid)).received).toBeNull();
  }
  expect(filterOptions([['todas','Todas'],['101','Curso A']],'102')).toEqual({
    value:'',options:[{value:'todas',label:'Todas'},{value:'101',label:'Curso A'}],
  });
  expect(selectTasks(reduced,{asignatura:'todas'})).toEqual([tasks[0]]);
});
