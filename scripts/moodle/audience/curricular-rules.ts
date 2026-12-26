import { CURRICULUM_COLUMNS, type CurriculumRow } from '../../../src/app/core/reporting/curriculum';
import { canonical, fold } from '../../../src/app/core/reporting/population';

export type StudyLevel = 'licenciatura' | 'especialidad' | 'maestría';
export interface Membership {
  program: string;
  plan: string;
  level: StudyLevel;
  // Atribución curricular explícita, independiente de la modalidad y el nombre de la carrera.
  track: 'enfermería' | 'nutrición' | 'especialidad-enfermería' | 'innovación-educativa' | 'otra';
}
export interface Evidence {
  reference: string;
  purpose: 'académica' | 'capacitación' | 'formación interna' | 'formación docente';
  memberships: readonly Membership[];
  // Columna E del origen DI, por fila, en la edición custodiada.
  health?: readonly { sheet: string; row: number; licenciatura: string }[];
}

const nursing = /^(913|916|917|1006|1014|1019|1020|1024)(?:\.0)?$/;
const commonMaster = /^MAE(0[1-9]|1[0-3])$/;
const healthSheet = 'NUTRICION Y ENFERMERIA';
export function training(row: CurriculumRow, evidence?: Evidence) {
  return (
    (evidence !== undefined && evidence.purpose !== 'académica') ||
    ['CAPACITACION DOCENTE', 'FORMACION INTERNA', 'FORMACION DOCENTE', 'CAPACITACION'].includes(
      fold(row.HOJA_ORIGEN),
    )
  );
}

export function healthScope(label: string) {
  switch (fold(label)) {
    case 'ENFERMERIA':
      return 'enfermería';
    case 'NUTRICION':
      return 'nutrición';
    case 'ASIGNATURA GENERICA EN LICENCIATURAS EN SALUD':
      return 'compartida';
    default:
      return null;
  }
}

// No normalizar los localizadores SPAI ni aceptar una equivalencia fuera de su pertenencia.
export function curricularKey(raw: string, m: Membership) {
  if (m.level === 'especialidad' && m.track === 'especialidad-enfermería' && nursing.test(raw))
    return raw.replace(/\.0$/, '');
  if (m.level === 'maestría' && m.track === 'innovación-educativa')
    return raw.replace(/^(?:MAEIT|MEIT)(0[456])$/, 'MAED$1');
  return raw;
}

export function scopedFamily(row: CurriculumRow, evidence?: Evidence) {
  const sheet = fold(row.HOJA_ORIGEN);
  const code = row.CLAVE_VIGENTE;
  const health = sheet === healthSheet;
  const master = commonMaster.test(code);
  const nursingCode = nursing.test(code);
  const graduate =
    /^(?:MAEIT|MEIT|MAED)0[456]$/.test(code) && sheet === 'M. INNOVACION TECNOLOGICA';
  if (code === 'FCS112' && !health) return null;
  if (!health && !master && !nursingCode && !graduate) return undefined;
  if (!evidence?.reference.trim() || training(row, evidence)) return null;
  const tracks = evidence.memberships.filter(
    (m) => canonical(m.program) === canonical(row.PROGRAMA) && m.plan === row.PLAN,
  );
  if (tracks.length !== 1) return null;
  const [m] = tracks;
  if (health) {
    const matches = evidence.health?.filter(
      (x) => x.sheet === row.HOJA_ORIGEN && x.row === row.FILA_ORIGEN,
    );
    if (
      matches?.length !== 1 ||
      m.level !== 'licenciatura' ||
      !['enfermería', 'nutrición'].includes(m.track)
    )
      return null;
    const type = healthScope(matches[0].licenciatura);
    if (!type || (type !== 'compartida' && type !== m.track)) return null;
    return { m, shared: type === 'compartida' };
  }
  if (master && m.level === 'maestría' && sheet === 'GENERICAS DE MAESTRIA')
    return { m, shared: true };
  if (
    nursingCode &&
    m.level === 'especialidad' &&
    m.track === 'especialidad-enfermería' &&
    sheet === 'ESP. ENFERMERIA'
  )
    return { m, shared: curricularKey(code, m) === '1024' };
  if (graduate && m.level === 'maestría' && m.track === 'innovación-educativa')
    return { m, shared: false };
  return null;
}

// Dos referencias administrativas se compactan solo si coinciden los datos académicos.
// La pertenencia canónica conserva por separado todas sus coordenadas de origen.
export function masterMemberships(rows: readonly CurriculumRow[]) {
  const groups = new Map<string, CurriculumRow[]>();
  for (const row of rows) {
    if (!commonMaster.test(row.CLAVE_VIGENTE)) continue;
    const key = JSON.stringify([row.VERSION, row.PROGRAMA, row.PLAN, row.CLAVE_VIGENTE]);
    const group = groups.get(key) ?? [];
    group.push(row);
    groups.set(key, group);
  }
  return Array.from(groups.values(), (sources) => {
    const first = sources[0];
    const shared = sources.filter((r) => fold(r.HOJA_ORIGEN) === 'GENERICAS DE MAESTRIA');
    const signature = (r: CurriculumRow) =>
      JSON.stringify([
        r.ID_MATERIA,
        fold(r.ASIGNATURA),
        r.CLAVES_ANTERIORES,
        r.AREA,
        r.COMPARTIDA,
        r.ESTADO,
        r.MEDIDA,
        r.TOTAL,
        r.DESARROLLADAS,
        r.VIGENTE_DESDE,
        r.VIGENTE_HASTA,
      ]);
    const compatible =
      sources.length === 2 &&
      sources.every(
        (r) =>
          !training(r) &&
          Number.isSafeInteger(r.FILA_ORIGEN) &&
          r.FILA_ORIGEN > 0 &&
          r.HOJA_ORIGEN.trim() &&
          r.HOJA_ORIGEN !== 'POR_CONFIRMAR' &&
          Object.keys(r).length === CURRICULUM_COLUMNS.length &&
          CURRICULUM_COLUMNS.every((k) => Object.hasOwn(r, k)),
      ) &&
      shared.length === 1 &&
      sources.every((r) => signature(r) === signature(first) && r.AREA === 'GENERICA');
    return { sources, canonical: compatible ? shared[0] : null };
  });
}

// Separar las filas de control de un catálogo tipado antes de la validación ordinaria.
// Ningún par discordante se descarta. El expediente de origen se conserva intacto.
export function canonicalCatalog(rows: readonly CurriculumRow[]) {
  const controls = new Set<CurriculumRow>();
  for (const { canonical, sources } of masterMemberships(rows)) {
    if (canonical) for (const row of sources) if (row !== canonical) controls.add(row);
  }
  return rows.filter((row) => !controls.has(row));
}

// Regla de identidad del catálogo. No certifica vigencia, curso ni población.
export function socialResponsibility(input: {
  materia?: string;
  cycle: string;
  term: number;
  generation: string | undefined;
  plan: string;
  mixed?: boolean;
  key?: string;
  catalogKey?: string;
  title?: string;
}) {
  const original = fold(input.materia ?? '');
  const prefix = /^([A-Z]+\d+)(?:\s*-\s*|\s+)(.+)$/.exec(original);
  const name = prefix?.[2] ?? original;
  const expected =
    name === 'RESPONSABILIDAD SOCIAL' ? 'GEN05' : name === 'INTERCULTURALIDAD' ? 'GEN04' : null;
  const keys = [input.key, input.catalogKey, prefix?.[1]];
  const linked = keys.some((k) => k === 'GEN04' || k === 'GEN05');
  if (!linked && expected !== 'GEN05') return null;
  if (!original) return 'insuficiente';
  if (
    !expected ||
    keys.some((k) => k && k !== expected) ||
    (input.title !== undefined && fold(input.title) !== name)
  )
    return 'conflicto';
  if (prefix || expected === 'GEN04') return expected;
  if (input.mixed !== false) return 'separar';
  return input.cycle === '27-2' &&
    input.term === 2 &&
    input.plan === 'meturs' &&
    input.generation === '27-1'
    ? 'GEN05'
    : 'insuficiente';
}

// Dictamen por oferta. Conservar sin cambios el localizador y texto de búsqueda.
// La decisión identifica la materia, pero no sustituye la edición vigente de DI.
export interface IdentityScope {
  cycle: string;
  program: string;
  level: StudyLevel;
  plan: string;
  group: string;
  materia: string;
}
export interface IdentityDecision extends IdentityScope {
  reference: string;
  target: string;
  title: string;
  status: 'confirmada' | 'pendiente' | 'revocada';
}
export function confirmedIdentity(scope: IdentityScope, decision: IdentityDecision) {
  if (
    decision.status !== 'confirmada' ||
    !decision.reference?.trim() ||
    !decision.target?.trim() ||
    !decision.title?.trim()
  )
    return null;
  for (const key of ['cycle', 'program', 'level', 'plan', 'group', 'materia'] as const) {
    if (!scope[key]?.trim() || fold(scope[key]) !== fold(decision[key])) return null;
  }
  return decision.target;
}
