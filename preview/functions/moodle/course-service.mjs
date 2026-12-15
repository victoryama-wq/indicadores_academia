// Una instancia por recopilación y cuenta. Sin garantía externa de estabilidad,
// las cuatro consultas siguen siendo independientes, igual que en producción.
const catalogs = new Set([
  'mod_assign_get_assignments',
  'mod_forum_get_forums_by_courses',
  'mod_quiz_get_quizzes_by_courses',
]);

// Lista cerrada. Una variante por grupo, usuario, filtro u opción sigue su propio camino.
export function reusable(method, params) {
  const size = Object.keys(params).length;
  if (catalogs.has(method)) return size === 1 && Object.hasOwn(params, 'courseids[0]');
  if (method === 'core_webservice_get_site_info') return size === 0;
  if (!Object.hasOwn(params, 'courseid')) return false;
  if (method === 'core_enrol_get_enrolled_users')
    return (
      size === 3 &&
      params['options[0][name]'] === 'onlyactive' &&
      params['options[0][value]'] === '1'
    );
  return method === 'gradereport_user_get_grade_items' && size === 2 && params.userid === 0;
}

export function courseService(read, courseId, isCurrent) {
  if (!Number.isSafeInteger(courseId) || courseId <= 0) throw Error('Curso inválido');
  const responses = new Map();
  let expired = false;
  function check() {
    if (!isCurrent) return;
    if (!expired) {
      try {
        if (isCurrent() === true) return;
      } catch {
        // Una revisión no verificable invalida el resto de esta lectura.
      }
    }
    expired = true;
    responses.clear();
    throw Error('La lectura del curso dejó de estar vigente');
  }

  async function call(method, params, warning) {
    check();
    for (const [key, value] of Object.entries(params)) {
      if ((key === 'courseid' || key.startsWith('courseids[')) && Number(value) !== courseId)
        throw Error('Curso distinto');
    }
    if (!isCurrent || !reusable(method, params)) {
      const result = await read(method, params, warning);
      check();
      return result;
    }
    // La clave incluye todas las opciones. Solo se conserva una respuesta ya validada.
    const key = JSON.stringify([method, Object.entries(params).sort()]);
    if (!responses.has(key)) {
      const response = await read(method, params, warning);
      check();
      responses.set(key, response);
    }
    return responses.get(key);
  }
  return { call, check };
}
