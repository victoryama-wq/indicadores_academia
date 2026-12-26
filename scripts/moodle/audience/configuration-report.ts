import { configuration, type ConfigurationEntry, type Observation } from './configuration';
import { admit, locate, type CourseInput } from './discovery';
import { verifiedCalendar, type CutAuthority } from './calendar-integrity';
import { enrollmentView, inScope, permitted, type LabScope } from './indicators';
import { eligibility } from './eligibility';

export interface ConfigurationSource {
  input: CourseInput;
  history: ReadonlyMap<number, readonly Observation[]>;
}
// Proyección independiente: no exige entregas ni consulta una tabla de calificaciones.
// El proveedor aporta exclusivamente observaciones de la instancia y el corte verificados.
export function configurationReport(
  sources: ConfigurationSource[],
  current: () => LabScope,
  generation: CutAuthority,
  at: string,
) {
  const grant = structuredClone(current());
  const versions = new Set<string>();
  for (const { input } of sources) {
    if (!inScope(input, grant)) continue;
    const offer = admit(input);
    if (
      offer.state === 'candidata' &&
      versions.add(
        JSON.stringify([input.cycle, offer.link.version, input.qualification.policy.version]),
      ).size > 1
    )
      throw Error('Ediciones de configuración incompatibles');
  }
  return storedConfiguration(sources, current, generation, at, grant);
}

// Solo para evidencia ya materializada en un corte. No concede acceso al lector.
export function storedConfiguration(
  sources: ConfigurationSource[],
  current: () => LabScope,
  generation: CutAuthority,
  at: string,
  grant = structuredClone(current()),
) {
  const revision = generation();
  const entries: ConfigurationEntry[] = [];
  const common = new Set<string>();
  const recipients = new Map<number, Set<number>>();
  let authorized = false;
  for (const { input, history } of sources) {
    if (!inScope(input, grant)) continue;
    authorized = true;
    const located = locate(input, 'configuracion');
    if (located.state === 'excluida' || located.coverage === 'desarrollo pendiente') continue;
    const week = input.week;
    const digest = revision && verifiedCalendar(input, generation, revision);
    if (
      !week ||
      week.cycle !== input.qualification.policy.cycle ||
      !digest ||
      common.add(digest).size > 1 ||
      input.at !== at ||
      located.coverage !== 'acreditada' ||
      recipients.has(input.courseId)
    )
      throw Error('Cobertura de configuración no acreditada');
    if (
      new Set(input.qualification.allocations.map((p) => p.id)).size !==
      input.qualification.allocations.length
    )
      throw Error('Asignación ambigua');
    const view = enrollmentView(input, grant);
    const ids = new Set<number>(view?.selected.keys());
    if (!view)
      for (const p of input.qualification.allocations) {
        const plan = eligibility(input, p);
        if (!plan) throw Error('Población sin acreditar');
        if (plan.included && permitted(grant, p, p.cohort)) ids.add(p.id);
      }
    if (grant.grants && !ids.size) continue;
    recipients.set(input.courseId, ids);
    for (const slot of located.activities) {
      entries.push({
        slot,
        policy: week,
        observations: history.get(slot.cmid) ?? [],
        extensions: input.extensions?.[slot.cmid],
      });
    }
  }
  if (!authorized && sources.some(({ input }) => input.population?.rule === 'matricula-di-v1'))
    throw Error('Configuración fuera del ámbito');
  const report = configuration(
    entries,
    at,
    (s) => recipients.has(s.courseId),
    (s, id) => recipients.get(s.courseId)?.has(id) === true,
  );
  if (!revision || generation() !== revision || JSON.stringify(current()) !== JSON.stringify(grant))
    throw Error('Revisión o ámbito sin vigencia');
  return report;
}

// Normalización para metadatos tipados por el lector. No convertir una fecha
// omitida en cero. Rechazar instancias o hitos contradictorios.
export function configurationObservation(
  input: CourseInput,
  slot: ConfigurationEntry['slot'],
  stamp: Pick<
    Observation,
    'observedAt' | 'validUntil' | 'sourceVersion' | 'cutId' | 'grading' | 'completedAt'
  >,
): Observation {
  const modules = input.sections.flatMap((section) =>
    section.modules.filter((m) => m.id === slot.cmid).map((module) => ({ module, section })),
  );
  const [{ module, section } = {}] = modules;
  if (
    !module ||
    !section ||
    modules.length !== 1 ||
    slot.courseId !== input.courseId ||
    module.instance !== slot.instance ||
    module.modname !== ({ tarea: 'assign', foro: 'forum', examen: 'quiz' } as const)[slot.kind]
  )
    throw Error('Módulo incompatible');
  const dates: Observation['dates'] = {};
  for (const { field, timestamp } of module.dates ?? []) {
    if (!field) continue;
    if (!Number.isSafeInteger(timestamp) || timestamp < 0 || Object.hasOwn(dates, field))
      throw Error('Hito sin acreditar');
    dates[field] =
      timestamp === 0 ? null : new Date(timestamp * 1000).toISOString().replace('.000Z', 'Z');
  }
  const visible =
    section.visible === 0 || module.visible === 0
      ? false
      : section.visible === 1 && module.visible === 1
        ? true
        : undefined;
  const restricted =
    module.availability || section.availability
      ? true
      : module.availability === '' && section.availability === ''
        ? false
        : undefined;
  return {
    observedAt: stamp.observedAt,
    validUntil: stamp.validUntil,
    sourceVersion: stamp.sourceVersion,
    cutId: stamp.cutId,
    completedAt: stamp.completedAt,
    grading: stamp.grading,
    dates,
    visible,
    restricted,
  };
}
