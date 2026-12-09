// The same projection feeds live views and the immutable cut. Only the server
// can produce material for a saved cut.
export async function readCourseTasks(course, query, same, signal) {
  const tasks = [];
  let failed = false;
  const missing = (name, id, notice) => ({ course, id, name, unit: null, evidence: null, notice });
  async function fetchResult(id) {
    let result;
    try {
      result = await query(course.id, id);
    } catch {
      signal?.throwIfAborted();
    }
    if (result && !same(result)) throw Error('El cruce cambió durante la lectura');
    if (!result || result.notice) failed = true;
    return result;
  }
  const catalog = await fetchResult();
  if (!catalog || catalog.notice || catalog.partial) {
    tasks.push(missing('Catálogo de tareas', null, catalog?.notice ||
      (catalog?.partial ? 'Catálogo parcial' : 'Lectura pendiente de verificar en Moodle.')));
  }
  for (const activity of catalog?.activities ?? []) {
    const task = missing(activity.name, activity.id, 'Sin cobertura para esta selección');
    task.type = /\bactividad\s+integradora\b/i.test(activity.name) ? 'integradora' : 'tarea';
    task.unit = activity.name.match(/\bUnidad\s+(\d+)\b/i)?.[1] ?? null;
    if (activity.supported) {
      const data = await fetchResult(activity.id);
      if (data?.evidence && !data.notice) {
        task.evidence = data.evidence;
        delete task.notice;
      } else {
        failed = true;
        task.notice = data?.notice || 'Lectura pendiente de verificar en Moodle.';
      }
    }
    tasks.push(task);
  }
  return { tasks, failed };
}
