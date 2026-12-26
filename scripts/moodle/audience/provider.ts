// Laboratorio sin cliente HTTP. La política versionada se recibe de la autoridad del corte.
import { fold, special } from '../../../src/app/core/reporting/population';
import { validDate } from '../../../src/app/core/reporting/input-validation';
import type { Certificate, Sample } from './contract';
import type { AudienceRequest } from './moodle.mjs';
import { enrolled, matchesReading, type Enrollment } from './enrollment';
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

export function certify(reading: Reading, rule: CommonRule, snapshot?: Enrollment) {
  const { context } = reading;
  const active = snapshot && new Set(snapshot.members.filter(enrolled).map((m) => m.id));
  const observation = active
    ? {
        ...reading.observation,
        accounts: reading.observation.accounts.filter(
          (a) => a.role !== 'student' || active.has(a.id),
        ),
      }
    : reading.observation;
  const students = observation.accounts.filter((a) => a.role === 'student' && a.state === 'active');
  const exceptions = new Set(rule.exceptions.map((e) => e.id));
  const valid =
    (!snapshot || matchesReading(snapshot, reading)) &&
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
  const result = reconcile(
    {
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
    },
    !!snapshot,
  );
  const health = fold(context.offering.mode) === 'SALUD';
  const roster = new Map(result.population?.saeko.map((r) => [r.registration, r.group]));
  const links = new Map(result.assignment?.links.map((l) => [l.registration, l]));
  const direct = new Set(
    snapshot?.members
      .filter((m) => m.paths.some((p) => p.via === 'directa' && p.status === 'active'))
      .map((m) => m.id),
  );
  const membership = result.active.map(({ id, registration }) => {
    const link = links.get(registration);
    const cohort = roster.get(registration);
    return {
      id,
      cohort,
      ca: cohort ? special(cohort) : null,
      via: link?.via ?? [],
      direct: snapshot ? direct.has(id) : !!link?.direct.length,
    };
  });
  if (snapshot && result.certified) {
    const removed = new Map(
      result.population?.history.filter((e) => e.applied).map((e) => [e.registration, e.kind]),
    );
    for (const m of snapshot.members.filter((m) => m.observed)) {
      const movement = removed.get(m.registration ?? '');
      if (
        (movement === 'baja' || movement === 'suspension') !== m.withdrawn ||
        (roster.get(m.registration ?? '') ?? null) !== m.cohort
      ) {
        result.certified = null;
        result.expected = null;
        result.coverage = { state: 'desconocido', reason: 'Cambio de padrón durante el corte' };
        break;
      }
    }
  }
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
  snapshot?: Enrollment,
) {
  const result = certify(reading, rule, snapshot);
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
