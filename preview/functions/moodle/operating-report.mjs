import { deliveryDetails } from './assignment-book.mjs';
import { matchCourses } from './course-match.mjs';

// Only the current completed batch can supply course IDs for the operating cycle.
export async function operatingReport(store, reader, cycle, course, assignment, identify) {
  const state = await store.reportCycle(cycle);
  const response = { ...state, activities: [], reading: null };
  if (state.status !== 'complete' || !course) return response;
  const linked = state.courses.find((c) => String(c.id) === course);
  if (!linked) return { ...response, notice: 'Sin cobertura para esta selección' };
  try {
    const catalog = await reader.catalog({ courseId: linked.id });
    const [match] = matchCourses(
      cycle,
      [{ row: 1, numero: linked.numero, materia: linked.materia }],
      [{ id: catalog.courseId, fullname: catalog.course }],
    );
    if (match.courseId !== linked.id)
      return { ...response, notice: 'Vínculo del curso por verificar.' };
    response.activities = catalog.activities.map(({ id, name, supported }) => ({
      id,
      name,
      supported,
    }));
    response.partial = catalog.hasRestrictedActivities;
    if (!assignment) return response;
    const task = catalog.activities.find((a) => String(a.id) === assignment);
    if (!task?.supported) return { ...response, notice: 'Sin cobertura para esta selección' };
    const snapshot = await reader.snapshot(task.id, {
      courseId: linked.id,
      fullname: catalog.course,
    }, undefined, { reportGrades: true });
    if (
      snapshot.courseId !== linked.id ||
      snapshot.activity.id !== task.id ||
      !Number.isFinite(Date.parse(snapshot.readAt))
    )
      throw Error();
    const counts = { calificadas: 0, pendientes: 0, borradores: 0, revisar: 0 };
    for (const student of snapshot.students) {
      if (student.state === 'sin-entrega') continue;
      if (!Object.hasOwn(counts, student.state)) throw Error();
      counts[student.state]++;
    }
    const summary = {
      students: new Set(snapshot.students.map((s) => s.registration)).size,
      graded: counts.revisar ? null : counts.calificadas,
      pending: counts.revisar ? null : counts.pendientes,
      determined: counts.revisar ? null : counts.calificadas + counts.pendientes,
    };
    const activity = {
      kind: 'tarea',
      deliveries: deliveryDetails(snapshot.students),
      title: task.name,
      instance: task.id,
      readAt: snapshot.readAt,
      summary,
      issues: counts.revisar ? ['Hay entregas con estado por revisar.'] : [],
      gradeScale: null,
      metrics: [
        { label: 'Entregas calificadas', value: counts.calificadas },
        { label: 'Entregas pendientes', value: counts.pendientes },
        { label: 'Borradores', value: counts.borradores },
        { label: 'Por revisar', value: counts.revisar },
      ],
    };
    if (identify) {
      response.evidence = {
        rows: snapshot.students.map(row => ({ student: identify(row.registration), state: row.state, bookGrade: row.bookGrade })),
        expected: snapshot.expectedCount ?? null,
        readAt: snapshot.readAt,
      };
    }
    response.reading = {
      courseId: linked.id,
      readAt: snapshot.readAt,
      summary,
      offering: { program: linked.program, groups: linked.groups, version: state.serial },
      activities: [activity],
    };
    return response;
  } catch {
    return { ...response, notice: 'Lectura pendiente de verificar en Moodle.' };
  }
}
