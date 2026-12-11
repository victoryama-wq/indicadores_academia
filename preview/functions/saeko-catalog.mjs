import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { isGrantCurrent } from './access.mjs';
import { canonical } from './moodle/offering-rules.mjs';
import { BatchError } from './moodle/cycle-batch.mjs';

const headers = [
  'Abreviatura',
  'Nombre del programa',
  'Estado del programa',
  'Nombre del plan',
  'Estado de abreviatura',
  'Coordinador responsable',
  'Observaciones',
];
const csvError = (message) => {
  throw new BatchError(400, message);
};
export const excludedProgram = (code) => code === 'ING' || code === 'ING-FCS';

function parseCsv(text) {
  if (typeof text !== 'string' || Buffer.byteLength(text) > 256 * 1024)
    csvError('Selecciona un CSV de hasta 256 KiB.');
  const source = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  // A quoted field can contain commas, doubled quotes and embedded line breaks.
  const field = /(?:"((?:[^"]|"")*)"|([^,"\n]*))(,|\n|$)/y;
  const records = [];
  let cells = [],
    line = 1,
    start = 1;
  while (true) {
    const match = field.exec(source);
    if (!match) csvError('Fila ' + start + ': comillas o separador incorrectos.');
    cells.push((match[1]?.replace(/""/g, '"') ?? match[2]).trim());
    line += match[0].split('\n').length - 1;
    if (match[3] !== ',') {
      if (cells.length > 1 || cells[0]) records.push({ line: start, cells });
      cells = [];
      start = line;
    }
    if (!match[3]) break;
  }
  if (!isDeepStrictEqual(records.shift()?.cells, headers))
    csvError('Revisa los siete encabezados de Saeko y su orden.');
  if (!records.length) csvError('El archivo debe contener al menos una carrera.');
  return records;
}

export function catalogPreview(csv, careers, people, today) {
  const imported = new Map(),
    issues = [],
    conflicts = new Set();
  for (const { cells, line } of parseCsv(csv)) {
    const [raw, name, status, plan, abbreviationStatus, proposal, notes] = cells;
    const code = raw.toUpperCase();
    if (
      cells.length !== 7 ||
      !/^[A-Z0-9][A-Z0-9 _-]{0,63}$/.test(code) ||
      !name ||
      !status ||
      !abbreviationStatus ||
      cells.some((v) => v.length > 1000)
    ) {
      issues.push({
        line,
        code,
        reason: 'Revisa las siete columnas, la clave, el nombre y los estados.',
      });
      conflicts.add(code);
      continue;
    }
    const saeko = { status, plan, abbreviationStatus, proposal, notes, present: true };
    const previous = imported.get(code);
    if (previous && (previous.name !== name || !isDeepStrictEqual(previous.saeko, saeko))) {
      conflicts.add(code);
      issues.push({
        line,
        code,
        reason: 'Abreviatura contradictoria con la fila ' + previous.line + '.',
      });
    } else if (!previous) imported.set(code, { line, code, name, saeko });
  }
  const existing = new Map(careers.map((c) => [c.code, c]));
  const rows = [];
  for (const code of new Set([...imported.keys(), ...existing.keys()])) {
    const old = existing.get(code),
      next = imported.get(code);
    if (!next && !old.saeko) continue; // A manual record has never belonged to this file.
    const present = Boolean(next);
    const name = next?.name ?? old.name;
    const saeko = next?.saeko ?? { ...old.saeko, present: false };
    const program = canonical(code);
    const equivalent = (g) => canonical(g.program) === program;
    const owners = people
      .filter(
        (p) =>
          p.role === 'coordinacion' &&
          p.active &&
          p.grants.some((g) => equivalent(g) && isGrantCurrent(g, today)),
      )
      .map((p) => p.email)
      .sort();
    const occupied = people.some((p) => p.role === 'coordinacion' && p.grants.some(equivalent));
    const excluded = excludedProgram(code);
    const proposed =
      present && saeko.proposal && saeko.proposal.toLowerCase() !== 'sin asignar'
        ? saeko.proposal
        : '';
    const kind = !old
      ? 'new'
      : old.name === name && isDeepStrictEqual(old.saeko, saeko)
        ? 'same'
        : 'updated';
    const previous = old?.confirmedLink;
    const reviewReason = !present
      ? 'Clave ausente del archivo. Se conserva su ficha.'
      : owners.length &&
          (!proposed ||
            (previous && (previous.proposal !== proposed || !owners.includes(previous.email))))
        ? 'La propuesta difiere de la asignación vigente.'
        : owners.length && !previous
          ? 'Asignación anterior al vínculo con Saeko. Revisa el responsable.'
          : '';
    rows.push({
      reviewReason,
      code,
      name,
      saeko,
      line: next?.line ?? null,
      owners,
      excluded,
      proposed,
      previousName: old?.name ?? '',
      previousProposal: old?.saeko?.proposal ?? '',
      previousFields: old?.saeko
        ? [
            ['Plan', 'plan'],
            ['Estado del programa', 'status'],
            ['Estado de abreviatura', 'abbreviationStatus'],
            ['Observaciones', 'notes'],
          ]
            .filter(([, key]) => old.saeko[key] !== saeko[key])
            .map(([label, key]) => ({ label, value: old.saeko[key] }))
        : [],
      eligible: Boolean(proposed && !excluded && !occupied && !conflicts.has(code)),
      kind: conflicts.has(code) ? 'review' : kind,
    });
  }
  const counts = { new: 0, updated: 0, same: 0, review: conflicts.size };
  for (const row of rows)
    if (row.kind !== 'review') counts[row.reviewReason ? 'review' : row.kind]++;
  // Bind confirmation to the exact file, catalog values and directory revisions read in this transaction.
  const catalogState = careers.map(({ code, name, saeko, confirmedLink }) => [
    code,
    name,
    saeko?.status,
    saeko?.plan,
    saeko?.abbreviationStatus,
    saeko?.proposal,
    saeko?.notes,
    saeko?.present,
    confirmedLink?.proposal,
    confirmedLink?.email,
  ]);
  const version = createHash('sha256')
    .update(JSON.stringify([csv, today, catalogState, people.map((p) => [p.email, p.revision])]))
    .digest('hex');
  return { rows, issues, counts, version };
}
