import { canonical, excludedCourse, fold } from './offering-rules.mjs';

// Evidencia privada del proveedor de servidor. Nunca aceptar esta selección del navegador.
export function decisionFor(row, proof, cycle, version) {
  const reason = curriculumDecision(row, proof, cycle, version);
  if (reason) return reason;
  if (
    typeof row.numero !== 'string' ||
    !/^\d+\.?$/.test(row.numero) ||
    proof.locator !== row.numero
  )
    return 'Localizador SPAI sin acreditar';
  return null;
}

// El formato histórico anterior al literal solo acreditaba el currículo.
export function curriculumDecision(row, proof, cycle, version) {
  if (excludedCourse(row)) return 'Exclusión institucional';
  if (
    !proof ||
    proof.cycle !== cycle ||
    !version ||
    proof.version !== version ||
    !proof.reference?.trim() ||
    proof.row !== row.fila ||
    proof.materia !== row.materia ||
    proof.program !== row.carrera ||
    !proof.plan?.trim() ||
    !['licenciatura', 'maestría', 'especialidad'].includes(proof.level)
  )
    return 'Correspondencia de oferta sin acreditar';
  if (proof.academic !== true) return 'Sin finalidad curricular acreditada';
  if (proof.level === 'especialidad' && proof.specialtyApproved !== true)
    return 'Especialidad fuera de alcance';
  if (proof.regime === 'anterior') return 'Plan anterior';
  if (proof.regime !== 'meturs') return 'Plan pendiente';
  const source = proof.source;
  if (
    !source?.key?.trim() ||
    !source.title?.trim() ||
    !source.sheet?.trim() ||
    !Number.isSafeInteger(source.row) ||
    source.row < 1 ||
    !source.subjectId?.trim() ||
    !source.program?.trim() ||
    !source.plan?.trim() ||
    !['licenciatura', 'maestría', 'especialidad'].includes(source.level)
  )
    return 'Falta identidad de origen DI';
  if (
    (canonical(source.program) !== canonical(proof.program) ||
      source.plan !== proof.plan ||
      source.level !== proof.level) &&
    !proof.reuse?.trim()
  )
    return 'Uso de contenido sin dictamen';
  if (typeof source.status !== 'string' || fold(source.status) !== 'FINALIZADO')
    return 'Estatus DI sin finalizar';
  return null;
}

// La edición certificada se inyecta desde el servidor. Las filas se refieren a una
// versión inmutable de SPAI. No se genera una correspondencia por título.
export function selectInventory(rows, cycle, spaiVersion, edition) {
  if (
    !edition?.version?.trim() ||
    edition.cycle !== cycle ||
    edition.spaiVersion !== spaiVersion ||
    !Array.isArray(edition.proofs)
  )
    throw Error('Falta la edición DI de la oferta');
  const index = new Map();
  for (const proof of edition.proofs) {
    if (index.has(proof.row)) throw Error('Dictamen duplicado');
    index.set(proof.row, proof);
  }
  const selected = [],
    discarded = [];
  for (const row of rows) {
    const proof = index.get(row.fila);
    const reason = decisionFor(row, proof, cycle, edition.version);
    if (reason)
      discarded.push({
        fila: row.fila,
        materia: row.materia,
        grupo: row.grupo,
        reason,
        discarded: true,
      });
    else selected.push(row);
  }
  return { selected, discarded };
}
