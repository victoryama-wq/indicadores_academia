import { DeliveryGrade, pendingBookHint } from './assignment-book';
import { reportType } from '../reporting/report-models';
export interface Offering {
  id: number;
  numero: string;
  materia: string;
  program: string;
  groups: string[];
  coordination?: string;
  teacher?: string | null;
  teacherId?: string | null;
  modality?: string | null;
}
export type DeliveryState = 'calificadas' | 'pendientes' | 'sin-entrega' | 'borradores' | 'revisar';
export interface Pair extends DeliveryGrade {
  student: string;
  state: DeliveryState;
}
export interface Evidence {
  rows: Pair[];
  expected: number | null;
  readAt: string;
}
export interface Task {
  type?: 'tarea' | 'integradora';
  course: Offering;
  id: number | null;
  name: string;
  unit: string | null;
  evidence: Evidence | null;
  notice?: string;
}
export interface CycleCut {
  cycle: string;
  id?: string;
  savedAt?: string;
  day?: string;
  sourceVersion?: string;
  diStamp?: string;
  revision?: number;
  unresolved?: Record<string, number>;
  status: string;
  serial?: number;
  at?: string;
  courses: Offering[];
  tasks: Task[];
  readAt: string | null;
}
export type Selection = Readonly<Record<string, string | undefined>>;
const matches = (filter: string | undefined, value: string | null | undefined) =>
  !filter || ['todos', 'todas'].includes(filter) || filter === value;

export function selectCourses(courses: Offering[], filters: Selection) {
  return courses.filter(
    (c) =>
      matches(filters['coordinacion'], c.coordination) &&
      matches(filters['carrera'], c.program) &&
      matches(filters['modalidad'], c.modality) &&
      matches(filters['docente'], c.teacherId) &&
      matches(filters['asignatura'], String(c.id)) &&
      (!filters['grupo'] || filters['grupo'] === 'todos' || c.groups.includes(filters['grupo'])),
  );
}

export function selectTasks(cut: CycleCut, filters: Selection) {
  if (filters['periodo'] && filters['periodo'] !== cut.cycle) return [];
  const courses = new Set(selectCourses(cut.courses, filters).map((c) => c.id));
  const detail = filters['detalleId'];
  const tasks = cut.tasks.filter(
    (t) =>
      courses.has(t.course.id) &&
      matches(reportType(filters['tipoReal'] ?? filters['tipo']), reportType(t.type ?? 'tarea')) &&
      matches(filters['unidad'], t.unit) &&
      (!filters['tareaReal'] || (t.id !== null && String(t.id) === filters['tareaReal'])),
  );
  if (
    detail &&
    detail !== 'tipo-tarea' &&
    !tasks.some((t) => t.id !== null && String(t.id) === detail)
  )
    return [];
  return tasks;
}

// Una URL ajena a la selección no crea opciones ni se interpreta como «Todos».
export function filterOptions(options: string[][], value: string) {
  const known = options.some(([id]) => id === value);
  return {
    value: known ? value : '',
    options: options.map(([value, label]) => ({ value, label })),
  };
}

export function coursesFor(cut: CycleCut, filters: Selection) {
  if (filters['periodo'] && filters['periodo'] !== cut.cycle) return [];
  const courses = selectCourses(cut.courses, filters);
  const narrowed = ['tipo', 'tipoReal', 'unidad', 'tareaReal', 'detalleId'].some(
    (k) => filters[k] && !['todos', 'todas'].includes(filters[k]!),
  );
  if (!narrowed) return courses;
  const ids = new Set(selectTasks(cut, filters).map((t) => t.course.id));
  return courses.filter((c) => ids.has(c.id));
}

// El curso tiene un único vínculo vigente. El ID de tarea es de Moodle y cada intento
// ya está resuelto por el lector. Una adscripción SPAI no acredita los destinatarios.
export function indicators(tasks: Task[], group?: string) {
  const verified = tasks.filter((t) => t.evidence !== null && t.id !== null);
  const pairs = new Map<string, Pair>();
  const activities = new Set<number>();
  let expected = 0,
    audienceComplete = true;
  for (const task of verified) {
    if (activities.has(task.id!)) continue;
    activities.add(task.id!);
    if (task.evidence!.expected === null) audienceComplete = false;
    else expected += task.evidence!.expected;
    for (const pair of task.evidence!.rows) pairs.set(task.id + ':' + pair.student, pair);
  }
  const rows = [...pairs.values()];
  const covered = verified.length > 0 && (!group || group === 'todos');
  const count = (state: DeliveryState) => rows.filter((p) => p.state === state).length;
  const graded = count('calificadas'),
    pending = count('pendientes');
  const determined = !count('revisar') && covered;
  const population = covered && audienceComplete && verified.length === tasks.length;
  return {
    pendingBook: pendingBookHint(rows, determined ? pending : null),
    students: covered ? new Set(rows.map((p) => p.student)).size : null,
    gradedStudents: determined
      ? new Set(rows.filter((p) => p.state === 'calificadas').map((p) => p.student)).size
      : null,
    received: determined ? graded + pending : null,
    graded: determined ? graded : null,
    pending: determined ? pending : null,
    advance:
      determined && graded + pending ? Math.round((100 * graded) / (graded + pending)) : null,
    expected: population ? expected : null,
    missing: population ? count('sin-entrega') : null,
    verified: covered ? activities.size : 0,
    partial: tasks.length > verified.length || count('revisar') > 0,
  };
}
