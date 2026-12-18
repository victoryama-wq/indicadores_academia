import { isGrantCurrent, permitsCourse } from '../../../preview/functions/access.mjs';

// Conciliación de servidor sobre una proyección del directorio ya validada. Nunca crea permisos.
// La referencia opaca de M requiere una correspondencia expresamente dictaminada por Sistemas.
export function reconcileOwnership(offer, day, links, directory) {
  const { cycle, edition, row, owner, modality, groups } = offer;
  if (!owner?.trim()) return 'responsable ausente';
  const iso = (d) =>
    typeof d === 'string' &&
    /^\d{4}-\d\d-\d\d$/.test(d) &&
    Number.isFinite(Date.parse(d)) &&
    new Date(d).toISOString().slice(0, 10) === d;
  if (
    !iso(day) ||
    !edition?.trim() ||
    !cycle?.trim() ||
    !Number.isSafeInteger(row) ||
    row < 1 ||
    !modality?.trim() ||
    !groups?.length ||
    groups.some((g) => !g.program?.trim() || !g.group?.trim())
  )
    return 'oferta incompleta';
  const current = (x) => iso(x.start) && (x.end === null || iso(x.end)) && isGrantCurrent(x, day);
  const matches = links.filter(
    (l) =>
      l.owner === owner &&
      l.cycle === cycle &&
      l.edition === edition &&
      l.row === row &&
      l.reference?.trim() &&
      l.identity?.trim() &&
      current(l),
  );
  const ids = new Set(matches.map((m) => m.identity));
  if (!ids.size) return 'vínculo pendiente';
  if (ids.size !== 1) return 'identidad ambigua';
  const people = directory.filter((person) => ids.has(person.identity));
  if (people.length > 1) return 'identidad ambigua';
  const person = people[0];
  if (!person?.active || !person.linked || person.role !== 'coordinacion' || !person.grants?.length)
    return 'sin ficha vigente';
  const grants = person.grants.filter(current).map((g) => ({ ...g, cycle: g.cycle ?? '*' }));
  return groups.every(({ program, group }) =>
    permitsCourse({ role: person.role, grants }, cycle, { program, modality, groups: [group] }),
  )
    ? 'conciliada'
    : 'ámbito diferente';
}
