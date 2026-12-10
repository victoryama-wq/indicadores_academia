import { TASK_LABEL, reportType } from '../../../core/reporting/report-models';
import { ParamMap } from '@angular/router';
import type { ReportFilterField } from '../../../shared/context-filters/context-filters';

export interface OfferingContext {
  program: string;
  groups: string[];
  version: number;
}
export interface OperationalCourse {
  id: number;
  numero: string;
  materia: string;
  program: string;
  groups: string[];
}
export const cycles = [
  { value: 'p02', label: '27-2 · Operativo' },
  { value: 'p01', label: '27-1 · Ensayo' },
];
type Key = ReportFilterField['key'];
interface Option {
  value: string;
  label: string;
  uncovered?: boolean;
}
const option = (value: string, label: string): Option => ({ value, label });

// Este catálogo describe el alcance del lector de Unidad 1; no contiene catálogos de la demo.
export function unitScope(
  params: ParamMap,
  courseId: number,
  kinds: string[],
  cut: string,
  offering: OfferingContext | null,
  operationalCourses?: OperationalCourse[],
  cycleOptions = cycles,
) {
  const fields: ReportFilterField[] = [];
  let covered = true;
  function field(key: Key, label: string, options: Option[], value = params.get(key)) {
    const selected = value ?? options[0].value;
    const match = options.find((o) => o.value === selected);
    if (!match || match.uncovered) covered = false;
    fields.push({
      key,
      label,
      value: selected,
      options: match ? options : [...options, option(selected, selected + ' · fuera de cobertura')],
    });
    return selected;
  }
  field('periodo', 'Ciclo', cycleOptions, params.get('periodo') ?? (operationalCourses ? 'p02' : 'p01'));
  if (!operationalCourses && params.get('periodo') === 'p02') covered = false;
  field('corte', 'Información al…', [option(cut, cut)], cut);
  const program = offering?.program;
  field(
    'carrera',
    'Carrera',
    [
      program
        ? option(program, program + ' · carrera de la impartición')
        : option('todas', 'Sin desglose por carrera'),
    ],
    params.get('carrera') === 'todas' ? null : params.get('carrera'),
  );
  field('modalidad', 'Modalidad', [option('todas', 'Sin desglose por modalidad')]);
  field('grupo', 'Grupo', [
    option('todos', 'Todos en mi ámbito'),
    ...(offering?.groups ?? []).map((group) => ({
      ...option(group, group + ' · población por conciliar'),
      uncovered: true,
    })),
  ]);
  field('docente', 'Docente', [option('todos', 'Sin desglose por docente')]);
  const course = String(courseId);
  field(
    'asignatura',
    'Asignatura e impartición',
    operationalCourses
      ? [
          option('todas', 'Seleccionar asignatura'),
          ...operationalCourses.map((c) => option(String(c.id), c.numero + '. ' + c.materia)),
        ]
      : [option(course, 'Fundamentos de Administración y Gestión · ' + course)],
    operationalCourses
      ? params.get('asignatura')
      : params.get('asignatura') === 'todas'
        ? course
        : params.get('asignatura'),
  );
  const labels: Record<string, string> = { tarea: TASK_LABEL, foro: 'Foro', examen: 'Examen' };
  const type = field(
    'tipo',
    'Tipo de actividad',
    [
      option('todos', 'Todas las actividades'),
      ...kinds.map((kind) => option(kind, labels[kind] ?? kind)),
    ],
    reportType(params.get('tipoReal') ?? params.get('tipo')),
  );
  field(
    'unidad',
    'Unidad',
    operationalCourses ? [option('todas', 'Sin desglose por unidad')] : [option('u01', 'Unidad 1')],
    !operationalCourses && params.get('unidad') === 'todas' ? 'u01' : params.get('unidad'),
  );
  field('extemporaneas', 'Entregas extemporáneas', [
    option('todas', 'Sin clasificación acreditada'),
  ]);
  return { fields, covered, type };
}
