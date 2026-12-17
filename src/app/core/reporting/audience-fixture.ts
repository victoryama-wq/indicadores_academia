import { populationSample } from './population-fixtures';
import type { Context, Movement, Sample } from '../../../../scripts/moodle/audience/contract';

export const before = '2026-12-15T11:59:59-05:00';
export const at = '2026-12-15T12:00:00-05:00';
export const after = '2026-12-15T12:00:01-05:00';
export const cycle = 'p02';
export const activity = { courseId: 701, kind: 'tarea', instance: 11, cmid: 201 } as const;
const source = (origin: string) => ({
  origin,
  cycle,
  version: 'v1',
  revision: 1,
  from: '2026-12-01T00:00:00-05:00',
  until: '2027-01-01T00:00:00-05:00',
});

export function sample(time = at) {
  const saeko = populationSample('saeko', cycle);
  const spai = populationSample('spai', cycle);
  if (saeko.tipo !== 'saeko' || spai.tipo !== 'spai' || !spai.imparticiones)
    throw Error('Muestra incorrecta');
  spai.imparticiones[0].matriculas = '0001, 0003, tup0005';
  const context: Context = {
    cycle,
    at: time,
    assignmentReference: 'acta-ficticia-de-asignación',
    delivery: { from: before, until: after },
    site: 'demo.invalid',
    serviceId: 99,
    activity: { ...activity },
    offering: {
      sheet: 'Asignaciones ficticias',
      row: 7,
      program: 'CONPUB',
      group: '27-2 CONPUB 11 04A',
      mode: 'Escolarizada',
    },
    sources: {
      saeko: source('padrón'),
      spai: source('oferta'),
      movements: source('acta'),
      moodle: source('sitio'),
      visibility: source('restricciones'),
    },
  };
  const ids = [1, 2, 3, 5];
  return {
    context,
    saeko,
    saekoComplete: true,
    spai: { ...spai, imparticiones: spai.imparticiones },
    movements: [] as Movement[],
    courses: [{ id: 701, fullname: '101. Seminario ficticio 27-2' }],
    modules: [{ ...activity }, { ...activity, kind: 'foro', cmid: 202 }] as Sample['modules'],
    observation: {
      context: structuredClone(context),
      direct: [],
      participantScope: 'assignment',
      accounts: ids.map((n) => ({
        id: n,
        username: 'tup000' + n,
        state: 'active',
        role: 'student',
      })),
      participants: [...ids],
      submissions: [1, 3],
      allowedGroups: 'all',
      restrictions: ids.map((id) => ({
        id,
        groups: [id],
        section: true,
        individual: true,
        obligation: true,
        availableNow: true,
      })),
      coverage: { state: 'disponible' },
    } as Sample['observation'],
    certificate: {
      context: structuredClone(context),
      issuer: 'demo',
      reference: 'prueba-1',
      verifiedAt: before,
      validUntil: context.sources.saeko.until,
      revoked: false,
      scope: 'course',
      userIds: ids,
    } as NonNullable<Sample['certificate']>,
  } satisfies Sample;
}
