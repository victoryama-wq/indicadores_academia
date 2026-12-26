import {
  curriculumDecision,
  decisionFor,
  type DiProof,
} from '../../../preview/functions/moodle/di-selection.mjs';
import { matchesOffer, type Enrollment } from './enrollment';
import { equivalentGroups } from './eligibility';
import {
  confirmedIdentity,
  canonicalCatalog,
  socialResponsibility,
  training,
} from './curricular-rules';
import { amendments, type ExtensionPolicy, type WeekPolicy } from './configuration';
// Solo laboratorio. Los metadatos provienen de la lectura del curso, nunca del filtro del cliente.
import {
  balanced,
  type CalendarEdition,
  type CalendarBlock,
  type CalendarScheduleRow,
} from '../../../src/app/core/reporting/calendar-schedule';
import { validateInput, validDate } from '../../../src/app/core/reporting/input-validation';
import { canonical, declaredCycles, fold } from '../../../src/app/core/reporting/population';
import { reportType, type InputBatch } from '../../../src/app/core/reporting/report-models';
import type { Activity, Context } from './contract';
import { progression, reach, type Binding, type Coverage, type Qualification } from './meturs';
import { discover, type Section } from './moodle.mjs';

export interface CourseInput {
  // Ausente en cortes previos. Estatus literal y uso autorizados para esta fila.
  di?: DiProof;
  // Regla de servidor. plan-v1 conserva cortes previos y especialidades.
  population: Enrollment | { rule: 'plan-v1' };
  cycle: string;
  at: string;
  courseId: number;
  offering: Context['offering'] & { materia?: string; mixed?: boolean; numero?: string };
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
  calendarEdition?: CalendarEdition;
  teacher?: string;
  week?: WeekPolicy;
  extensions?: Readonly<Record<number, ExtensionPolicy>>;
  gradingDeadlines?: Readonly<Record<number, string>>;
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
    ? ['ESCOLARIZADO', 'ESCOLARIZADA', 'SALUD', 'AREA DE LA SALUD'].includes(key)
    : [
        'EJECUTIVO',
        'EJECUTIVA',
        'VIRTUAL',
        'POSGRADO',
        'POSGRADOS',
        'ESPECIALIDAD',
        'ESPECIALIDADES',
        'MAESTRIA',
        'MAESTRIAS',
      ].includes(key);
}

function review(reason: string, coverage: Coverage = 'insuficiente') {
  return {
    coverage,
    state: 'revisar' as const,
    issues: [reason],
    activities: [] as Located[],
    development: null,
  };
}

// La primera etapa no necesita matrículas ni metadatos de actividades.
// La generación solo interviene si una regla de identidad la exige.
function assessOffer(input: Omit<CourseInput, 'population'>, active: boolean) {
  const { link, cycle, at, offering, courseId, qualification: q } = input;
  const exclude = (coverage: Coverage) => ({
    state: 'excluida' as const,
    coverage,
    issues: [] as string[],
    activities: [] as Located[],
    development: null,
  });
  if (!validDate(at) || declaredCycles(q.policy.cycle)[0] !== cycle)
    return review('Versión de ciclo incompatible');
  const plan = progression(q.policy, offering.program, q.placement);
  if (
    active &&
    link.state === 'confirmada' &&
    link.evidence?.reference?.trim() &&
    link.evidence.purpose !== 'académica'
  )
    return { ...exclude('fuera'), issues: ['Formación interna o docente'] };
  if (!active && plan.plan === 'ambigua')
    return review('Evidencia curricular contradictoria', 'ambigua');
  if (!active && plan.confirmed && plan.plan === 'anterior' && !q.equivalences?.length)
    return exclude('plan anterior');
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
  if (!active && !plan.confirmed) return review('Generación o plan sin acreditar');
  if (q.exception?.trim()) return exclude('excepción');
  let source = input.catalog;
  if (link.evidence && Array.isArray(source.filas) && source.filas.length <= 5000) {
    try {
      source = { ...source, filas: canonicalCatalog(source.filas) };
    } catch {
      return review('Procedencia curricular inválida');
    }
  }
  const catalog = validateInput(
    JSON.stringify(source),
    'catalogo',
    cycle,
    input.calendarEdition,
  ).batch;
  if (catalog?.tipo !== 'catalogo') return review('Catálogo sin validar');
  const plans = link.evidence?.memberships;
  if (
    plans &&
    !plans.some((m) => canonical(m.program) === canonical(offering.program) && m.plan === link.plan)
  )
    return review('Plan de la oferta sin acreditar');
  if (active) {
    const owners = ownerMemberships(input);
    if (
      !link.evidence?.reference.trim() ||
      owners?.length !== 1 ||
      !['licenciatura', 'maestría'].includes(owners[0].level) ||
      !offering.materia?.trim()
    )
      return review('Nivel o materia de la impartición DI sin acreditar');
  }
  const matches = catalog.filas.filter(
    (r) =>
      r.VERSION === link.version &&
      r.ID_MATERIA === link.subjectId &&
      (plans
        ? plans.some((m) => canonical(m.program) === canonical(r.PROGRAMA) && m.plan === r.PLAN)
        : r.PLAN === link.plan) &&
      Date.parse(r.VIGENTE_DESDE) <= Date.parse(at) &&
      (!r.VIGENTE_HASTA || Date.parse(at) < Date.parse(r.VIGENTE_HASTA)),
  );
  if (matches.some((r) => training(r, link.evidence)))
    return { ...exclude('fuera'), issues: ['Formación interna o docente'] };
  const decision = socialResponsibility({
    materia: offering.materia,
    catalogKey: matches[0]?.CLAVE_VIGENTE,
    title: link.title,
    cycle: q.policy.cycle,
    term: q.placement.term,
    generation: q.placement.admission,
    plan: plan.confirmed ? plan.plan : 'insuficiente',
    mixed: offering.mixed,
    key: link.key,
  });
  if (decision === 'conflicto') return review('Clave incompatible con la denominación', 'ambigua');
  if (decision === 'separar') return review('Separar las generaciones de la oferta');
  if (decision === 'insuficiente') return review('Materia o generación SPAI sin acreditar');
  const prefix = /^([A-Z]*\d+)(?:\s*-\s*|\s+)/.exec(fold(offering.materia ?? ''))?.[1];
  if (
    !link.decision &&
    matches.some((r) => /^1024(?:\.0)?$/.test(r.CLAVE_VIGENTE)) &&
    prefix &&
    prefix !== '1024'
  )
    return review('Prefijo sin rectificación acreditada', 'ambigua');
  let key = decision ?? link.key;
  if (link.decision) {
    const membership = plans?.find(
      (m) => canonical(m.program) === canonical(offering.program) && m.plan === link.plan,
    );
    const target =
      membership &&
      confirmedIdentity(
        {
          cycle: q.policy.cycle,
          program: offering.program,
          level: membership.level,
          plan: link.plan,
          group: offering.group,
          materia: offering.materia ?? '',
        },
        link.decision,
      );
    if (
      !target ||
      fold(link.title) !== fold(link.decision.title) ||
      (key && key !== target) ||
      !matches.some(
        (r) => canonical(r.PROGRAMA) === canonical(offering.program) && r.PLAN === link.plan,
      )
    )
      return review('Dictamen de identidad incompatible', 'ambigua');
    key = target;
  }
  const origin = input.di?.source;
  const reuse = input.di?.reuse?.trim() && origin;
  const content = reuse
    ? matches.filter((r) => r.PROGRAMA === reuse.program && r.PLAN === reuse.plan)
    : matches;
  const access = reach(content, { ...link, key });
  const permits = (program: string) =>
    reuse
      ? canonical(program) === canonical(offering.program) && access?.permits(reuse.program)
      : access?.permits(program);
  if (access?.scope === 'pendiente') return review('Clasificación curricular pendiente');
  if (!access || !permits(offering.program))
    return review('Pertenencia curricular no unívoca', matches.length ? 'ambigua' : 'insuficiente');
  let owners = q.groups.filter((g) => !g.participationOnly);
  if (!active) {
    const equivalents = equivalentGroups(input, matches[0].ESTADO === 'DESARROLLADA');
    if (!equivalents || (plan.plan === 'anterior' && !equivalents.has(canonical(offering.group))))
      return review('Equivalencia de oferta sin acreditar');
    owners = q.groups.filter((g) => !equivalents.has(canonical(g.group)));
  }
  const programs = new Set(owners.map((g) => canonical(g.program)));
  if (
    !q.groups.some(
      (g) =>
        canonical(g.group) === canonical(offering.group) &&
        canonical(g.program) === canonical(offering.program) &&
        (!active || !g.participationOnly),
    ) ||
    q.groups.some((g) => !g.group.trim() || !g.program.trim()) ||
    new Set(q.groups.map((g) => canonical(g.group))).size !== q.groups.length
  )
    return review('Oferta por grupo sin acreditar');
  const development = content[0].ESTADO;
  if (access.area === 'PROFESIONALIZANTE' && programs.size > 1)
    return review('Profesionalizante compartida entre carreras', 'ambigua');
  if ([...programs].some((p) => !permits(p)))
    return review('Programa sin correspondencia curricular', 'ambigua');
  if (
    (link.block === 'profesionalizante' && access.area !== 'PROFESIONALIZANTE') ||
    ((link.block === 'transversal1' || link.block === 'transversal2') &&
      !['GENERICA', 'AXIOMATICA'].includes(access.area))
  )
    return { ...review('Bloque no acreditado para el área curricular'), development };

  return { state: 'candidata' as const, scope: access.scope, development, link, row: content[0] };
}

function ownerMemberships(input: Omit<CourseInput, 'population'>) {
  const link = input.link;
  return link.state === 'confirmada'
    ? link.evidence?.memberships.filter(
        (m) => canonical(m.program) === canonical(input.offering.program) && m.plan === link.plan,
      )
    : undefined;
}
type OfferInput = Omit<CourseInput, 'population'> & Partial<Pick<CourseInput, 'population'>>;

export function preselect(input: OfferInput) {
  return selection(input, false);
}

function selection(input: OfferInput, materialized: boolean) {
  const owners = ownerMemberships(input);
  const { link, di, offering } = input;
  const specialty =
    owners?.length === 1 &&
    owners[0].level === 'especialidad' &&
    !!(link.state === 'confirmada' && link.evidence?.reference.trim());
  if (specialty && di && di.level !== 'especialidad') return review('Nivel de origen incompatible');
  if (
    link.state === 'confirmada' &&
    link.evidence &&
    !['académica', 'capacitación', 'formación docente', 'formación interna'].includes(
      link.evidence.purpose,
    )
  )
    return review('Finalidad sin acreditar');
  const candidate = assessOffer(input, !specialty);
  if (candidate.state !== 'candidata') return candidate;
  const { row, link: binding } = candidate;
  const source = di?.source;
  if (
    !di ||
    !source ||
    !offering.materia ||
    !binding.evidence?.reference.trim() ||
    di.plan !== binding.plan ||
    di.level !== owners?.[0]?.level ||
    source.key !== row.CLAVE_VIGENTE ||
    source.subjectId !== row.ID_MATERIA ||
    source.title !== row.ASIGNATURA ||
    source.program !== row.PROGRAMA ||
    source.plan !== row.PLAN ||
    source.sheet !== row.HOJA_ORIGEN ||
    source.row !== row.FILA_ORIGEN ||
    !binding.evidence.memberships.some(
      (m) => m.program === source.program && m.plan === source.plan && m.level === source.level,
    )
  )
    return review('Estatus o procedencia DI sin acreditar');
  // Solo una proyección materializada puede interpretar el formato anterior.
  const legacy =
    materialized && !Object.hasOwn(offering, 'numero') && !Object.hasOwn(di, 'locator');
  const decide = legacy ? curriculumDecision : decisionFor;
  const reason = decide(
    {
      fila: offering.row,
      numero: offering.numero,
      materia: offering.materia,
      carrera: offering.program,
      grupo: offering.group,
    },
    di,
    input.cycle,
    binding.version,
  );
  if (reason) return review(reason);
  if (
    !legacy &&
    input.population?.rule === 'matricula-di-v1' &&
    !matchesOffer(input.population, input)
  )
    return review('Matrícula incompatible con la oferta SPAI');
  // La métrica de unidades es un control de calidad de la proyección, no el Estatus.
  const qualityIssue =
    candidate.development !== 'DESARROLLADA' ||
    row.MEDIDA !== 'UNIDAD' ||
    row.TOTAL !== 7 ||
    row.DESARROLLADAS !== 7;
  return {
    ...candidate,
    development: 'DESARROLLADA' as const,
    qualityIssue,
    rule: specialty ? ('plan-v1' as const) : ('matricula-di-v1' as const),
  };
}

// El descarte de inventario ocurre antes de seleccionar. Una pérdida posterior
// de acreditación invalida la adquisición completa, sin recurrir al plan del grupo.
export function admit(input: CourseInput) {
  const selected = preselect(input);
  if (selected.state === 'excluida') return selected;
  if (selected.state !== 'candidata')
    throw Error('Oferta DI por revisar: ' + selected.issues.join(', '));
  if (input.population?.rule !== selected.rule) throw Error('Falta matrícula de la oferta DI');
  return selected;
}

// Intérprete de evidencias materializadas. No autoriza una adquisición.
export function locate(input: CourseInput, purpose: 'evidencia' | 'configuracion' = 'evidencia') {
  const { cycle, at, courseId, sections, offering, qualification: q, population } = input;
  if (input.di?.level === 'especialidad' && population?.rule !== 'plan-v1')
    return review('Regla de especialidad incompatible');
  if (population && !['plan-v1', 'matricula-di-v1'].includes(population.rule))
    return review('Regla de población desconocida');
  const offer = input.di
    ? selection(input, true)
    : assessOffer(input, population?.rule === 'matricula-di-v1');
  if (offer.state !== 'candidata') return offer;
  if ('rule' in offer && offer.rule !== population?.rule)
    return review('Regla incompatible con la oferta');
  const { development, link, row: subject, scope } = offer;
  const issues: string[] = [];
  const activities: Located[] = [];

  if (
    population?.rule === 'matricula-di-v1' &&
    development === 'DESARROLLADA' &&
    (!population.complete ||
      population.courseId !== courseId ||
      population.cycle !== cycle ||
      population.at !== at ||
      !population.reference.trim())
  )
    return review('Matrícula de curso sin acreditar');
  const cal = validateInput(
    JSON.stringify(input.calendar),
    'calendario',
    cycle,
    input.calendarEdition,
  ).batch;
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
      // Una prórroga o una fecha por revisar puede coincidir con otra unidad.
      // Para el inventario de configuración prima la unidad acreditada por metadatos.
      if (labels.size && (purpose === 'configuracion' || input.extensions?.[m.cmid])) break;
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
    if (labels.size !== 1 || rows.length !== 1 || (purpose === 'evidencia' && m.hidden)) {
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
    const slot = {
      courseId,
      kind: m.kind,
      cmid: m.cmid,
      instance: m.instance,
      restricted: m.restricted,
      schedule: row,
    };
    const { effective, review: invalid } = amendments(slot, input.at, input.extensions?.[m.cmid]);
    const dates = { apertura: row.apertura, ...effective };
    if (
      purpose === 'evidencia' &&
      (invalid ||
        entry.module.dates?.some(
          ({ field, timestamp }) =>
            field &&
            timestamp > 0 &&
            (!dates[field] || Date.parse(dates[field]) !== timestamp * 1000),
        ))
    ) {
      issues.push('Módulo ' + m.cmid + ' · fecha distinta del calendario');
      continue;
    }
    const list = candidates.get(row) ?? [];
    list.push(slot);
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
      : !input.di &&
          (subject.MEDIDA !== 'UNIDAD' || subject.TOTAL !== 7 || subject.DESARROLLADAS !== 7)
        ? 'insuficiente'
        : missing && !uncertain
          ? 'implementación incompleta'
          : issues.length
            ? 'insuficiente'
            : 'acreditada';
  return {
    coverage,
    qualityIssue: 'qualityIssue' in offer && offer.qualityIssue === true,
    scope,
    state: issues.length ? ('revisar' as const) : ('identificada' as const),
    issues: issues.sort(),
    activities,
    development,
  };
}
