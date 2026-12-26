// Laboratorio sin cliente HTTP. La política versionada se recibe de la autoridad del corte.
import { fold, special } from '../../../src/app/core/reporting/population';
import { validDate } from '../../../src/app/core/reporting/input-validation';
import type { Certificate, Sample } from './contract';
import type { AudienceRequest } from './moodle.mjs';
import { reconcile } from './reconcile';

export interface CommonRule extends Omit<Certificate, 'scope' | 'userIds'> {
  exceptions: { id: number; reference: string }[];
  // Incluye la revisión de la regla, DI y calendario. El emisor invalida la generación completa.
  generation: string;
  // Solo dictamen expreso para una excepción manual de esta instancia y corte.
  manualException?: string;
  moodleVersion: string;
  restrictionsChecked: boolean;
}
export type Reading = Omit<Sample, 'certificate' | 'observation'> & {
  observation: Omit<Sample['observation'], 'allowedGroups' | 'restrictions'>;
};

export function certify(reading: Reading, rule: CommonRule) {
  const { observation, context } = reading;
  const students = observation.accounts.filter((a) => a.role === 'student' && a.state === 'active');
  const exceptions = new Set(rule.exceptions.map((e) => e.id));
  const valid =
    observation.participantScope === 'assignment' &&
    context.site.endsWith('.invalid') &&
    rule.restrictionsChecked === true &&
    !!rule.generation.trim() &&
    !!rule.moodleVersion.trim() &&
    exceptions.size === rule.exceptions.length &&
    rule.exceptions.every((e) => e.reference.trim() && students.some((a) => a.id === e.id)) &&
    observation.accounts.every(
      (a) =>
        ['staff', 'service', 'student'].includes(a.role) &&
        ['active', 'suspended', 'withdrawn'].includes(a.state),
    );
  // La población propuesta se compara contra Saeko + SPAI + constancias directas y contra
  // la tabla de participantes. No se deriva de dicha tabla ni de los envíos recibidos.
  const certificate: Certificate | null = valid
    ? {
        ...rule,
        scope: exceptions.size ? 'restricted' : 'course',
        userIds: students.filter((a) => !exceptions.has(a.id)).map((a) => a.id),
      }
    : null;
  const result = reconcile({
    ...reading,
    certificate,
    observation: {
      ...observation,
      allowedGroups: 'all',
      restrictions: students.map(({ id }) => ({
        id,
        groups: null,
        section: true,
        individual: true,
        obligation: !exceptions.has(id),
        availableNow: null,
      })),
    },
  });
  const health = fold(context.offering.mode) === 'SALUD';
  const roster = new Map(result.population?.saeko.map((r) => [r.registration, r.group]));
  const links = new Map(result.assignment?.links.map((l) => [l.registration, l]));
  const membership = result.active.map(({ id, registration }) => {
    const link = links.get(registration);
    const cohort = roster.get(registration);
    return {
      id,
      cohort,
      ca: cohort ? special(cohort) : null,
      via: link?.via ?? [],
      direct: !!link?.direct.length,
    };
  });
  return {
    ...result,
    membership,
    synchronization: health ? 'sin sincronización' : 'sincronización de cohorte',
    compareAgain: health && !!result.population?.history.length,
    nonStudents: observation.accounts
      .filter((a) => a.role !== 'student')
      .map((a) => (a.role === 'service' ? 'técnica' : (a.staffType ?? 'personal'))),
  };
}

// Se liga al intento del servidor, no a parámetros de alcance elegidos por el usuario.
export function provider(
  reading: Reading,
  rule: CommonRule,
  generation: () => string | null,
  now = Date.now,
) {
  const result = certify(reading, rule);
  const { activity, serviceId, sources } = result.context;
  const { generation: revision, moodleVersion } = rule;
  const certificate = result.evidence;
  const active = new Set(result.active.map((a) => a.id));
  const deadlines = Object.values(sources).map((s) => Date.parse(s?.until));
  const certified = result.certified?.slice();
  let invalid = false;
  function isCurrent() {
    if (invalid) return false;
    const time = now();
    try {
      invalid =
        !certificate ||
        !certified ||
        generation() !== revision ||
        !Number.isFinite(time) ||
        time < Date.parse(result.context.at) ||
        time >= Date.parse(certificate.validUntil) ||
        deadlines.some((end) => !(time < end)) ||
        !validDate(certificate.verifiedAt) ||
        time < Date.parse(certificate.verifiedAt);
    } catch {
      invalid = true;
    }
    return !invalid;
  }
  function readAudience(request: AudienceRequest) {
    const ids = request.activeUserIds;
    if (
      !isCurrent() ||
      !certificate ||
      !certified ||
      activity.kind !== 'tarea' ||
      request.courseId !== activity.courseId ||
      request.activity.id !== activity.instance ||
      request.activity.cmid !== activity.cmid ||
      request.site.userid !== serviceId ||
      String(request.site.version) !== moodleVersion ||
      ids.length !== active.size ||
      new Set(ids).size !== active.size ||
      ids.some((id) => !active.has(id))
    )
      return undefined;
    return {
      courseId: activity.courseId,
      assignmentId: activity.instance,
      cmid: activity.cmid,
      serviceUserId: serviceId,
      version: moodleVersion,
      verifiedAt: certificate.verifiedAt,
      validUntil: certificate.validUntil,
      scope: certificate.scope,
      userIds: certified.slice(),
    };
  }
  return { isCurrent, readAudience };
}
