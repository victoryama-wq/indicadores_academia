import { readPilot } from './piloto.mjs';

const kinds = ['tarea', 'foro', 'examen'];
const metric = (label, value) => ({ label, value: value ?? null });

async function activity(reader, kind) {
  // Identidades Moodle únicamente en memoria de la función, durante esta lectura.
  const people = new Set();
  const observe = (ids) => {
    for (const id of ids) people.add(id);
  };
  let readAt, instance, metrics, graded, pending, complete, issues;
  let gradeScale = null, deliveries;
  if (kind === 'tarea') {
    const data = await readPilot(reader, observe, { reportGrades: true });
    deliveries = data.deliveries;
    readAt = data.readAt;
    instance = data.instance;
    const unresolved = deliveries.some(row => row.state === 'revisar');
    graded = unresolved ? null : data.calificadas;
    pending = unresolved ? null : data.pendientes;
    complete = !unresolved;
    issues = unresolved ? ['Estado de la entrega en la actividad por confirmar.'] : [];
    metrics = [
      metric('Entregas calificadas', graded),
      metric('Entregas pendientes', pending),
      metric('Borradores', data.borradores),
      metric('Por revisar', data.revisar),
    ];
  } else {
    const data = await reader.unitActivity(kind, observe);
    const forum = kind === 'foro';
    const grade = data.grades.find((g) => g.itemnumber === (forum ? 1 : 0));
    instance = data.instance;
    if (Number.isFinite(grade?.mean) && Number.isFinite(grade.maximum))
      gradeScale = { mean: grade.mean, maximum: grade.maximum };
    graded = grade?.count ?? (forum && data.grading?.whole === false ? 0 : null);
    // Un intento o una publicación sin nota no acredita una entrega pendiente de calificar.
    pending = null;
    complete = data.counts !== null && graded !== null;
    readAt = data.readAt;
    issues = data.issues;
    metrics = forum
      ? [
          metric('Participantes distintos', data.counts?.participants),
          metric('Intervenciones', data.counts?.interventions),
          metric('Notas globales', graded),
        ]
      : [
          metric('Estudiantes con intentos', data.counts?.started),
          metric('Intentos registrados', data.counts?.attempts),
          metric('Intentos finalizados', data.counts?.finished),
          metric('Intentos en curso', data.counts?.inprogress),
          metric('Notas finales', graded),
        ];
  }
  return { kind, readAt, instance, gradeScale, deliveries, metrics, graded, pending, people, complete, issues };
}

export async function readUnitReport(reader, readOffering) {
  const courseId = 4377;
  // El cruce puede faltar mientras Moodle sigue proporcionando cifras del curso.
  const offering = Promise.resolve()
    .then(() => readOffering?.(courseId) ?? null)
    .catch(() => null);
  const rows = await Promise.all(
    kinds.map(async (kind) => {
      try {
        return await activity(reader, kind);
      } catch {
        return {
          kind,
          readAt: null,
          metrics: [],
          graded: null,
          pending: null,
          complete: false,
          people: new Set(),
          issues: ['Lectura de la actividad pendiente.'],
        };
      }
    }),
  );
  function summary(selected) {
    const people = new Set(selected.flatMap((r) => [...r.people]));
    const graded = selected.every((r) => r.graded !== null)
      ? selected.reduce((n, r) => n + r.graded, 0)
      : null;
    // Solo la tarea acredita el estado pendiente. Las notas de foro y examen
    // aportan al avance, aun cuando sus lectores no acrediten pendientes.
    const task = selected.find((r) => r.kind === 'tarea');
    const pending = task?.pending ?? null;
    const determined =
      graded !== null && (!task || pending !== null) ? graded + (pending ?? 0) : null;
    return {
      students: selected.every((r) => r.complete) ? people.size : null,
      graded,
      pending,
      determined,
    };
  }
  return {
    courseId,
    offering: await offering,
    readAt: new Date().toISOString(),
    summary: summary(rows),
    activities: rows.map((r) => ({
      kind: r.kind,
      readAt: r.readAt,
      instance: r.instance ?? null,
      gradeScale: r.gradeScale ?? null,
      ...(r.deliveries ? { deliveries: r.deliveries } : {}),
      metrics: r.metrics,
      issues: r.issues,
      summary: summary([r]),
    })),
  };
}
