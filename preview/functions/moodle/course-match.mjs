const cycleNames = { p01: '27-1', p02: '27-2' };
export function cycleName(cycle) {
  return cycleNames[cycle] ?? cycle;
}

const normalize = (s) =>
  s.normalize('NFD').replace(/\p{M}/gu, '').trim().replace(/\s+/g, ' ').toUpperCase();
function locator(number, subject) {
  return JSON.stringify([number, normalize(subject)]);
}

export const linkRule = 'spai-literal-v1';

export function courseReference(cycle, { numero, materia }) {
  if (!/^\d+\.?$/.test(numero.trim()) || !materia.trim())
    throw new Error('Referencia SPAI incompleta');
  return [numero.trim(), materia.trim(), cycleName(cycle)].join(' ');
}

export function matchCourses(cycle, offerings, courses) {
  const candidates = new Map();
  for (const course of courses) {
    const name = /^(\d+\.?)\s+(.+?)\s+(\d{2}-\d+)$/.exec(course.fullname.trim());
    if (!name || name[3] !== cycleName(cycle)) continue;
    const key = locator(name[1], name[2]);
    const found = candidates.get(key) ?? [];
    found.push(course);
    candidates.set(key, found);
  }
  const claims = new Map();
  const keyed = offerings.map(({ row, numero, materia }) => {
    const number = /^(\d+\.?)$/.exec(numero.trim());
    const title = normalize(materia);
    const titles = new Set([title, title.replace(/^[A-Z]{2,8}\d{2,4} - /, '')]);
    const found = number
      ? [...titles].flatMap((t) => candidates.get(locator(number[1], t)) ?? [])
      : [];
    for (const course of found) claims.set(course.id, (claims.get(course.id) ?? 0) + 1);
    return { row, number, found };
  });
  return keyed.map(({ row, number, found }) => {
    if (!number) return { row, status: 'review', reason: 'Número de asignatura no reconocible.' };
    if (number[1].endsWith('.') && cycleName(cycle) >= '27-3')
      return {
        row,
        status: 'review',
        reason: 'Localizador con punto desde 27-3. Verificar el original SPAI.',
      };
    if (!found.length)
      return {
        row,
        status: 'missing',
        reason: 'Sin coincidencia en el catálogo visible de este ciclo.',
      };
    if (found.some((course) => claims.get(course.id) > 1))
      return {
        row,
        status: 'review',
        reason: 'Varias imparticiones SPAI reclaman el mismo localizador, materia y ciclo.',
      };
    if (found.length > 1)
      return {
        row,
        status: 'review',
        reason: 'Más de un curso Moodle coincide con el número, la materia y el ciclo.',
      };
    return { row, status: 'linked', courseId: found[0].id, fullname: found[0].fullname };
  });
}
