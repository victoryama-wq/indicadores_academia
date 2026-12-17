import type { Validation } from './report-models';

export const CURRICULUM_COLUMNS = [
  'VERSION',
  'VIGENTE_DESDE',
  'VIGENTE_HASTA',
  'PROGRAMA',
  'PLAN',
  'ID_MATERIA',
  'CLAVE_VIGENTE',
  'CLAVES_ANTERIORES',
  'ASIGNATURA',
  'AREA',
  'ESTADO',
  'COMPARTIDA',
  'MEDIDA',
  'TOTAL',
  'DESARROLLADAS',
  'HOJA_ORIGEN',
  'FILA_ORIGEN',
] as const;

type Column = (typeof CURRICULUM_COLUMNS)[number];
const domains = {
  AREA: ['GENERICA', 'AXIOMATICA', 'PROFESIONALIZANTE', 'TRANSVERSAL', 'OTRA'],
  ESTADO: ['DESARROLLADA', 'PENDIENTE', 'EN_PROCESO'],
  COMPARTIDA: ['SI', 'NO'],
  MEDIDA: ['UNIDAD', 'SESION'],
} as const;
export type CurriculumRow = {
  [K in Column]: K extends 'TOTAL' | 'DESARROLLADAS'
    ? number | null
    : K extends 'FILA_ORIGEN'
      ? number
      : K extends 'VIGENTE_HASTA' | 'CLAVES_ANTERIORES'
        ? string | null
        : K extends keyof typeof domains
          ? (typeof domains)[K][number]
          : string;
};

const text = (v: unknown): v is string =>
  typeof v === 'string' && !!v && v.trim() === v && v.length <= 500 && !/^[=]/.test(v);
const count = (v: unknown): v is number =>
  typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;

function issue(row: unknown, validDate: (v: unknown) => v is string): string | null {
  if (
    !row ||
    typeof row !== 'object' ||
    Array.isArray(row) ||
    Object.keys(row).length !== CURRICULUM_COLUMNS.length
  )
    return 'Se requieren las 17 columnas.';
  const r = row as Record<Column, unknown>;
  for (const k of CURRICULUM_COLUMNS) {
    if (k === 'TOTAL' || k === 'DESARROLLADAS') {
      if (r[k] !== null && !count(r[k])) return k + ' debe ser entero no negativo o quedar vacío.';
    } else if (k === 'FILA_ORIGEN') {
      if (!count(r[k]) || r[k] === 0) return 'FILA_ORIGEN debe ser un entero positivo.';
    } else if (
      !(r[k] === null && (k === 'VIGENTE_HASTA' || k === 'CLAVES_ANTERIORES')) &&
      !text(r[k])
    ) {
      return k + ' requiere texto sin espacios exteriores.';
    }
  }
  if (!/^DEMO-[1-9]\d{0,8}$/.test(String(r.VERSION)) || !/^DEMO-\S+$/u.test(String(r.PROGRAMA)))
    return 'Solo se admiten ediciones DEMO-1, DEMO-2… y programas ficticios DEMO-…';
  if ([r.PLAN, r.ID_MATERIA, r.CLAVE_VIGENTE, r.HOJA_ORIGEN].includes('POR_CONFIRMAR'))
    return 'Confirma la identidad, clave, plan y origen.';
  for (const [k, values] of Object.entries(domains)) {
    if (!values.some((v) => v === r[k as Column]))
      return k + ' requiere confirmación o corrección.';
  }
  if (
    !validDate(r.VIGENTE_DESDE) ||
    (r.VIGENTE_HASTA !== null &&
      (!validDate(r.VIGENTE_HASTA) || Date.parse(r.VIGENTE_HASTA) <= Date.parse(r.VIGENTE_DESDE)))
  )
    return 'Revisa la vigencia ISO con zona e intervalo positivo.';
  if (count(r.DESARROLLADAS) && count(r.TOTAL) && r.DESARROLLADAS > r.TOTAL)
    return 'DESARROLLADAS supera TOTAL.';
  if (typeof r.CLAVES_ANTERIORES === 'string') {
    const keys = r.CLAVES_ANTERIORES.split(';');
    if (!keys.every(text) || new Set([...keys, r.CLAVE_VIGENTE]).size !== keys.length + 1)
      return 'Revisa los antecedentes, sin vacíos, repeticiones ni clave vigente.';
  }
  return null;
}

function membership(r: CurriculumRow) {
  return JSON.stringify([r.PROGRAMA, r.PLAN, r.ID_MATERIA]);
}
// Constancia separada del XLSX. Solo el llamador de laboratorio autorizado puede aportarla.
export interface CurriculumClosure {
  cycle: string;
  fromEdition: string;
  toEdition: string;
  program: string;
  plan: string;
  subject: string;
  until: string;
  reference: string;
}

export function replacementIssue(
  before: CurriculumRow[],
  next: CurriculumRow[],
  cycle?: string,
  closures: readonly CurriculumClosure[] = [],
) {
  const edition = (r: CurriculumRow) => Number(r.VERSION.slice(5));
  if (!next.length) return 'Faltan pertenencias vigentes.';
  if (!before.length) return null;
  if (edition(next[0]) <= edition(before[0]))
    return 'Usa una edición posterior. Se conserva la versión vigente.';
  const start = (r: CurriculumRow) => Date.parse(r.VIGENTE_DESDE);
  const end = (r: CurriculumRow) => (r.VIGENTE_HASTA ? Date.parse(r.VIGENTE_HASTA) : Infinity);
  const ranges = indexBy(next, membership);
  const approvals = new Map<string, CurriculumClosure>();
  const invalid = 'Constancia de cierre inválida para esta sustitución.';
  for (const proof of closures) {
    const key = JSON.stringify([proof.program, proof.plan, proof.subject]);
    if (
      !cycle ||
      cycle !== proof.cycle ||
      proof.fromEdition !== before[0].VERSION ||
      proof.toEdition !== next[0].VERSION ||
      !text(proof.reference) ||
      approvals.has(key) ||
      !ranges.get(key)?.some((r) => r.VIGENTE_HASTA === proof.until && !!proof.until)
    )
      return invalid;
    approvals.set(key, proof);
  }
  for (const [key, previous] of indexBy(before, membership)) {
    const rows = ranges.get(key);
    if (!rows) return 'Faltan pertenencias vigentes. Se conserva la versión anterior.';
    rows.sort((a, b) => start(a) - start(b));
    previous.sort((a, b) => start(a) - start(b));
    let index = 0;
    for (const old of previous) {
      let cursor = start(old);
      while (index < rows.length && end(rows[index]) <= cursor) index++;
      while (index < rows.length && start(rows[index]) <= cursor) {
        cursor = end(rows[index]);
        if (cursor >= end(old)) break;
        index++;
      }
      if (cursor >= end(old)) continue;
      // Solo se permite acortar el extremo final. Nunca saltar tramos históricos.
      const proof = approvals.get(key);
      if (
        !proof ||
        old !== previous.at(-1) ||
        cursor <= start(old) ||
        rows.at(-1)?.VIGENTE_HASTA !== proof.until ||
        cursor !== Date.parse(proof.until)
      )
        return 'La edición deja un intervalo sin cobertura. Se conserva la versión anterior.';
      approvals.delete(key);
    }
  }
  return approvals.size ? invalid : null;
}

interface Entry {
  row: CurriculumRow;
  line: number;
}
function indexBy<T>(entries: T[], key: (item: T) => string) {
  const groups = new Map<string, T[]>();
  for (const e of entries) {
    const k = key(e);
    const group = groups.get(k);
    if (group) group.push(e);
    else groups.set(k, [e]);
  }
  return groups;
}
function groupBy(entries: Entry[], key: (r: CurriculumRow) => string) {
  return indexBy(entries, (e) => key(e.row)).values();
}

export function validateCurriculum(
  rows: unknown[],
  cycle: string,
  result: Validation,
  validDate: (v: unknown) => v is string,
): Validation {
  const reject = (fila: number, motivo: string) =>
    result.errors.push({ hoja: 'Asignaturas', fila, motivo });
  result.rowCount = rows.length;
  if (!rows.length || rows.length > 5000) {
    reject(0, 'Se requieren de 1 a 5000 pertenencias.');
    return result;
  }
  const entries: Entry[] = [];
  rows.forEach((raw, i) => {
    const error = issue(raw, validDate);
    if (error) reject(i + 2, error);
    else entries.push({ row: raw as CurriculumRow, line: i + 2 });
  });
  if (new Set(entries.map((e) => e.row.VERSION)).size > 1)
    reject(0, 'Usa una sola edición por archivo.');
  for (const group of groupBy(entries, (r) => r.ID_MATERIA)) {
    const shared =
      new Set(group.map(({ row: r }) => JSON.stringify([r.PROGRAMA, r.PLAN]))).size > 1;
    if (
      new Set(group.map((e) => e.row.PROGRAMA)).size > 1 &&
      group.some((e) => e.row.AREA === 'PROFESIONALIZANTE')
    ) {
      for (const e of group)
        reject(e.line, 'Una profesionalizante requiere identidad exclusiva por carrera.');
    }
    if (group.some(({ row: r }) => r.COMPARTIDA !== (shared ? 'SI' : 'NO'))) {
      for (const e of group)
        reject(e.line, 'La compartición debe corresponder a las pertenencias del ID.');
    }
  }
  for (const key of [
    membership,
    (r: CurriculumRow) => JSON.stringify([r.PROGRAMA, r.PLAN, r.CLAVE_VIGENTE]),
  ]) {
    for (const group of groupBy(entries, key)) {
      group.sort((a, b) => Date.parse(a.row.VIGENTE_DESDE) - Date.parse(b.row.VIGENTE_DESDE));
      let end = -Infinity,
        owner = 0;
      const conflicts = new Set<number>();
      for (const { row: r, line } of group) {
        if (Date.parse(r.VIGENTE_DESDE) < end) {
          conflicts.add(owner);
          conflicts.add(line);
        }
        const until = r.VIGENTE_HASTA ? Date.parse(r.VIGENTE_HASTA) : Infinity;
        if (until > end) {
          end = until;
          owner = line;
        }
      }
      for (const line of conflicts)
        reject(
          line,
          key === membership
            ? 'Pertenencia solapada.'
            : 'Clave vigente solapada en el mismo programa y plan.',
        );
    }
  }
  result.errors.sort((a, b) => a.fila - b.fila);
  if (!result.errors.length) {
    result.batch = {
      schemaVersion: 1,
      tipo: 'catalogo',
      ciclo: cycle,
      filas: entries.map((e) => e.row),
    };
    result.preview = entries.slice(0, 10).map(({ row: r, line }) => ({
      hoja: 'Asignaturas',
      fila: line,
      resumen: [
        r.VERSION,
        r.PROGRAMA,
        r.PLAN,
        r.ID_MATERIA,
        r.CLAVE_VIGENTE,
        r.ASIGNATURA,
        r.ESTADO,
      ].join(' · '),
    }));
  }
  return result;
}
