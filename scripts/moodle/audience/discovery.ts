// Solo laboratorio. Los metadatos provienen de la lectura del curso, nunca del filtro del cliente.
import type {
  CalendarBlock,
  CalendarScheduleRow,
} from '../../../src/app/core/reporting/calendar-schedule';
import { validateInput, validDate } from '../../../src/app/core/reporting/input-validation';
import { canonical, declaredCycles, fold } from '../../../src/app/core/reporting/population';
import { reportType, type InputBatch } from '../../../src/app/core/reporting/report-models';
import type { Activity, Context } from './contract';
import { progression, reach, type Binding, type Coverage, type Qualification } from './meturs';
import { discover, type Section } from './moodle.mjs';

export interface CourseInput {
  cycle: string;
  at: string;
  courseId: number;
  offering: Context['offering'];
  qualification: Qualification;
  // Relación de la oferta con DI acreditada por versión, nunca por similitud de título.
  link:
    | { state: 'fuera' | 'desconocida' }
    | (Binding & {
        state: 'confirmada';
        cycle: string;
        courseId: number;
        row: number;
        sheet: string;
        plan: string;
        subjectId: string;
        version: string;
        block: CalendarBlock | null;
      });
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

// Validar el bloque de origen antes de aplicar dispensas. No redistribuir el peso.
export function balanced(rows: CalendarScheduleRow[]) {
  const hundred = (n: number) => Math.abs(n - 100) < 1e-8;
  if (
    !rows.length ||
    rows.some(
      (row) =>
        row.bloque !== rows[0].bloque ||
        !Number.isFinite(row.ponderacion) ||
        row.ponderacion < 0 ||
        row.ponderacion > 100,
    )
  )
    return false;
  if (rows[0].bloque !== 'escolarizada')
    return hundred(rows.reduce((total, r) => total + r.ponderacion, 0));
  const groups = new Map<string, { weight: number; total: number }>();
  for (const row of rows) {
    const match = /^PARCIAL ([1-3])\s*\|\s*(\d+(?:\.\d+)?)%$/.exec(row.parcial ?? '');
    if (!match) return false;
    const [, id, value] = match;
    const weight = Number(value);
    const subtotal = groups.get(id) ?? { weight, total: 0 };
    if (weight !== subtotal.weight || weight > 100) return false;
    subtotal.total += row.ponderacion;
    groups.set(id, subtotal);
  }
  const parts = [...groups.values()];
  return (
    parts.length === 3 &&
    parts.every((p) => hundred(p.total)) &&
    hundred(parts.reduce((sum, p) => sum + p.weight, 0))
  );
}

export function locate(input: CourseInput) {
  const { link, cycle, at, offering, courseId, sections } = input;
  const issues: string[] = [];
  const activities: Located[] = [];
  const q = input.qualification;
  const review = (reason: string, coverage: Coverage = 'insuficiente') => ({
    coverage,
    state: 'revisar' as const,
    issues: [reason],
    activities,
    development: null,
  });
  const exclude = (coverage: Coverage) => ({
    state: 'excluida' as const,
    coverage,
    issues,
    activities,
    development: null,
  });
  if (!validDate(at) || declaredCycles(q.policy.cycle)[0] !== cycle)
    return review('Versión de ciclo incompatible');
  const plan = progression(q.policy, offering.program, q.placement);
  if (plan.plan === 'ambigua') return review('Evidencia curricular contradictoria', 'ambigua');
  if (plan.confirmed && plan.plan === 'anterior') return exclude('plan anterior');
  if (link.state === 'fuera') return exclude('fuera');
  if (
    link.state !== 'confirmada' ||
    !Number.isSafeInteger(courseId) ||
    courseId <= 0 ||
    link.courseId !== courseId ||
    cycle !== link.cycle ||
    link.sheet !== offering.sheet ||
    link.row !== offering.row
  )
    return review('Correspondencia de oferta pendiente');
  if (input.catalog.ciclo !== cycle || input.calendar.ciclo !== cycle)
    return review('Versión de ciclo incompatible');
  if (!plan.confirmed) return review('Generación o plan sin acreditar');
  if (q.exception?.trim()) return exclude('excepción');
  const catalog = validateInput(JSON.stringify(input.catalog), 'catalogo', cycle).batch;
  if (catalog?.tipo !== 'catalogo') return review('Catálogo sin validar');
  const matches = catalog.filas.filter(
    (r) =>
      r.VERSION === link.version &&
      r.ID_MATERIA === link.subjectId &&
      r.PLAN === link.plan &&
      Date.parse(r.VIGENTE_DESDE) <= Date.parse(at) &&
      (!r.VIGENTE_HASTA || Date.parse(at) < Date.parse(r.VIGENTE_HASTA)),
  );
  const access = reach(matches, link);
  if (access?.scope === 'pendiente') return review('Clasificación curricular pendiente');
  if (!access?.permits(offering.program))
    return review('Pertenencia curricular no unívoca', matches.length ? 'ambigua' : 'insuficiente');
  const programs = new Set(q.groups.map((g) => canonical(g.program)));
  if (
    !q.groups.some(
      (g) =>
        canonical(g.group) === canonical(offering.group) &&
        canonical(g.program) === canonical(offering.program),
    ) ||
    q.groups.some((g) => !g.group.trim() || !g.program.trim()) ||
    new Set(q.groups.map((g) => canonical(g.group))).size !== q.groups.length
  )
    return review('Oferta por grupo sin acreditar');
  const development = matches[0].ESTADO;
  if (matches[0].AREA === 'PROFESIONALIZANTE' && programs.size > 1)
    return review('Profesionalizante compartida entre carreras', 'ambigua');
  if ([...programs].some((p) => !access.permits(p)))
    return review('Programa sin correspondencia curricular', 'ambigua');
  if (
    (link.block === 'profesionalizante' && matches[0].AREA !== 'PROFESIONALIZANTE') ||
    ((link.block === 'transversal1' || link.block === 'transversal2') &&
      !['TRANSVERSAL', 'GENERICA', 'AXIOMATICA'].includes(matches[0].AREA))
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
  const required = cal.programacion.filter((row) => row.bloque === link.block);
  if (!balanced(required)) return review('Ponderaciones inconsistentes en el calendario');
  const exemptions = q.exemptions ?? [];
  const schedule = required.filter(
    (row) =>
      !exemptions.some((e) => e.reference.trim() && e.unit === row.unidad && e.type === row.tipo),
  );
  if (required.length !== 21 || required.length - schedule.length !== exemptions.length)
    return review('Programación o excepción sin acreditar');
  if (q.inventory === 'sin vínculo')
    return { ...review('Curso no acreditado', 'sin vínculo Moodle'), development };
  const incompleteInventory =
    q.inventory !== 'completo' ||
    sections.some((s) => s.visible === 0 || s.uservisible === false || !!s.availability);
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
  const optional = new Set<number>();
  for (const { module } of entries.values()) {
    const p = module.purpose;
    if (p) {
      if (
        !p.reference?.trim() ||
        p.courseId !== courseId ||
        p.cmid !== module.id ||
        p.instance !== module.instance ||
        p.modname !== module.modname ||
        !['informativo', 'complementario', 'evaluable'].includes(p.type)
      )
        return review('Finalidad no acreditada');
      if (p.type !== 'evaluable') optional.add(module.id);
    }
    if (!optional.has(module.id) && !['forum', 'assign', 'quiz'].includes(module.modname))
      return review('Recurso adicional sin clasificación');
  }
  const candidates = new Map<CalendarScheduleRow, Located[]>();
  for (const m of modules) {
    if (optional.has(m.cmid)) continue;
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
    if (
      entry.module.purpose?.type !== 'evaluable' &&
      /\b(AVISOS|NOVEDADES|BIENVENIDA|DIAGNOSTICO|SIMULACRO)\b/.test(title)
    ) {
      issues.push('Módulo ' + m.cmid + ' · finalidad académica por confirmar');
      continue;
    }
    const rows = required.filter(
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
    if (!schedule.includes(row)) continue;
    if (
      entry.module.dates?.some(
        ({ field, timestamp }) =>
          field && timestamp > 0 && (!row[field] || Date.parse(row[field]) !== timestamp * 1000),
      )
    ) {
      issues.push('Módulo ' + m.cmid + ' · fecha distinta del calendario');
      continue;
    }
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
  const uncertain =
    incompleteInventory ||
    issues.length > 0 ||
    modules.some((m) => !optional.has(m.cmid) && (m.restricted || m.hidden));
  if (incompleteInventory) issues.push('Inventario parcial');
  const missing = schedule.some((row) => !candidates.has(row));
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
  const coverage: Coverage =
    development !== 'DESARROLLADA'
      ? 'desarrollo pendiente'
      : matches[0].MEDIDA !== 'UNIDAD' || matches[0].TOTAL !== 7 || matches[0].DESARROLLADAS !== 7
        ? 'insuficiente'
        : missing && !uncertain
          ? 'implementación incompleta'
          : issues.length
            ? 'insuficiente'
            : 'acreditada';
  return {
    coverage,
    scope: access.scope,
    state: issues.length ? ('revisar' as const) : ('identificada' as const),
    issues: issues.sort(),
    activities,
    development,
  };
}
