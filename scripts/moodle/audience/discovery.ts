// Solo laboratorio. Los metadatos provienen de la lectura del curso, nunca del filtro del cliente.
import type {
  CalendarBlock,
  CalendarScheduleRow,
} from '../../../src/app/core/reporting/calendar-schedule';
import { validateInput, validDate } from '../../../src/app/core/reporting/input-validation';
import { canonical, fold } from '../../../src/app/core/reporting/population';
import { reportType, type InputBatch } from '../../../src/app/core/reporting/report-models';
import type { Activity, Context } from './contract';
import { discover, type Section } from './moodle.mjs';

export interface CourseInput {
  cycle: string;
  at: string;
  courseId: number;
  offering: Context['offering'];
  // Relación de la oferta con DI acreditada por versión, nunca por similitud de título.
  link:
    | { state: 'fuera' | 'desconocida' }
    | {
        state: 'confirmada';
        cycle: string;
        courseId: number;
        row: number;
        sheet: string;
        plan: string;
        subjectId: string;
        version: string;
        block: CalendarBlock | null;
      };
  catalog: Extract<InputBatch, { tipo: 'catalogo' }>;
  calendar: Extract<InputBatch, { tipo: 'calendario' }>;
  sections: Section[];
}
export interface Located extends Activity {
  schedule: CalendarScheduleRow;
  restricted: boolean;
}

const romans = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
function units(text: string) {
  const clean = fold(text.replace(/<[^>]*>|&nbsp;|&#160;/gi, ' '));
  // No confundir un parcial, una fecha o el número de la actividad con una unidad.
  const hits = clean.matchAll(
    /\b(?:UNIDAD(?: TEMATICA)?|UNID|UD|U)\s*[.\-:#º°_]*\s*(?:N(?:O|UMERO)?[.º°]?\s*)?(\d+|[IVX]+)(?![A-Z0-9])/g,
  );
  return Array.from(
    hits,
    ([, n]) => 'u' + String(/^\d+$/.test(n) ? Number(n) : romans.indexOf(n) + 1).padStart(2, '0'),
  );
}

function blockAllowed(mode: string, block: CalendarBlock) {
  const key = fold(mode);
  return block === 'escolarizada'
    ? ['ESCOLARIZADO', 'ESCOLARIZADA', 'SALUD'].includes(key)
    : ['EJECUTIVO', 'EJECUTIVA', 'VIRTUAL', 'POSGRADO', 'POSGRADOS'].includes(key);
}

export function locate(input: CourseInput) {
  const { link, cycle, at, offering, courseId, sections } = input;
  const issues: string[] = [];
  const activities: Located[] = [];
  const review = (reason: string) => ({
    state: 'revisar' as const,
    issues: [reason],
    activities,
    development: null,
  });
  if (link.state === 'fuera')
    return { state: 'excluida' as const, issues, activities, development: null };
  if (
    link.state !== 'confirmada' ||
    !validDate(at) ||
    !Number.isSafeInteger(courseId) ||
    courseId <= 0 ||
    link.courseId !== courseId ||
    cycle !== link.cycle ||
    link.sheet !== offering.sheet ||
    link.row !== offering.row
  )
    return review('Correspondencia de oferta pendiente');
  const catalog = validateInput(JSON.stringify(input.catalog), 'catalogo', cycle).batch;
  if (catalog?.tipo !== 'catalogo') return review('Catálogo sin validar');
  const matches = catalog.filas.filter(
    (r) =>
      r.VERSION === link.version &&
      r.ID_MATERIA === link.subjectId &&
      r.PLAN === link.plan &&
      canonical(r.PROGRAMA) === canonical(offering.program) &&
      Date.parse(r.VIGENTE_DESDE) <= Date.parse(at) &&
      (!r.VIGENTE_HASTA || Date.parse(at) < Date.parse(r.VIGENTE_HASTA)),
  );
  if (matches.length !== 1) return review('Pertenencia curricular no unívoca');
  const development = matches[0].ESTADO;
  if (
    (link.block === 'profesionalizante' && matches[0].AREA !== 'PROFESIONALIZANTE') ||
    ((link.block === 'transversal1' || link.block === 'transversal2') &&
      matches[0].AREA !== 'TRANSVERSAL')
  )
    return { ...review('Bloque no acreditado para el área curricular'), development };
  const cal = validateInput(JSON.stringify(input.calendar), 'calendario', cycle).batch;
  if (
    !link.block ||
    !blockAllowed(offering.mode, link.block) ||
    cal?.tipo !== 'calendario' ||
    !cal.programacion
  )
    return { ...review('Bloque de calendario pendiente o incompatible'), development };
  const schedule = cal.programacion.filter((row) => row.bloque === link.block);
  const entries = new Map(
    sections.flatMap((s) => s.modules.map((m) => [m.id, { section: s.name, module: m }] as const)),
  );
  if (entries.size !== sections.reduce((n, s) => n + s.modules.length, 0))
    return { ...review('CMID duplicado entre módulos'), development };
  let modules;
  try {
    modules = discover(sections);
  } catch {
    return { ...review('CMID o instancia inválida o duplicada'), development };
  }
  const candidates = new Map<CalendarScheduleRow, Located[]>();
  for (const m of modules) {
    const entry = entries.get(m.cmid)!;
    const { name, description } = entry.module;
    const labels = new Set([entry.section, name, description ?? ''].flatMap(units));
    // Solo un hito temporal coincidente con una única fila del mismo tipo aporta unidad.
    // Fechas comunes (por ejemplo la apertura de todo un módulo) no desempatan.
    for (const { timestamp, field } of entry.module.dates ?? []) {
      if (!Number.isSafeInteger(timestamp) || timestamp <= 0) continue;
      const matches = schedule.filter(
        (row) =>
          reportType(row.tipo) === m.kind &&
          (field ? [row[field]] : [row.apertura, row.entrega, row.corte]).some(
            (date) => date && Date.parse(date) === timestamp * 1000,
          ),
      );
      if (matches.length === 1) labels.add(matches[0].unidad);
    }
    const title = fold(name);
    if (/\b(AVISOS|NOVEDADES|BIENVENIDA|DIAGNOSTICO|SIMULACRO)\b/.test(title)) {
      issues.push('Módulo ' + m.cmid + ' · finalidad académica por confirmar');
      continue;
    }
    const rows = schedule.filter(
      (row) => reportType(row.tipo) === m.kind && labels.has(row.unidad),
    );
    if (labels.size !== 1 || rows.length !== 1 || m.hidden) {
      issues.push(
        'Módulo ' +
          m.cmid +
          ' · ' +
          (m.hidden
            ? 'oculto'
            : labels.size > 1
              ? 'unidades contradictorias'
              : 'unidad no acreditada'),
      );
      continue;
    }
    const row = rows[0];
    const list = candidates.get(row) ?? [];
    list.push({
      courseId,
      kind: m.kind,
      cmid: m.cmid,
      instance: m.instance,
      restricted: m.restricted,
      schedule: row,
    });
    candidates.set(row, list);
  }
  for (const row of schedule) {
    const list = candidates.get(row) ?? [];
    if (list.length === 1) activities.push(list[0]);
    else
      issues.push(
        row.unidad +
          ' · ' +
          row.tipo +
          (list.length ? ' · varias instancias' : ' · sin correspondencia'),
      );
  }
  if (!schedule.length) issues.push('Sin programación');
  return {
    state: issues.length ? ('revisar' as const) : ('identificada' as const),
    issues: issues.sort(),
    activities,
    development,
  };
}
