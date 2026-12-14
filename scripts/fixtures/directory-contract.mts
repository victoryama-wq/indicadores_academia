import type { Registry } from '../../src/app/features/admin/directory/directory';

// Un ejemplo de intercambio para el consumidor Angular y el productor HTTP.
const from = 'anterior-demo@tecplayacar.edu.mx';
const to = 'nueva-demo@tecplayacar.edu.mx';
const grant = {
  program: 'LAF',
  modality: 'Virtual',
  group: 'A',
  start: '2027-01-04',
  end: '2027-01-04',
};
const source = { role: 'direccion' as const, active: true, grants: [grant] };
const target = { role: 'coordinacion' as const, active: true, grants: [] };
const active = 'Activa · Asignación vigente';
const audit = { actor: 'sistemas-demo', at: '2027-01-05T04:59:59.000Z' };

export const create = { action: 'user', email: to, revision: 0, ...target };
export const transfer = {
  action: 'transfer',
  email: from,
  revision: 4,
  target: to,
  targetRevision: 1,
  programs: ['LAF'],
  deactivate: true,
};
export const before = {
  users: [
    { ...source, email: from, revision: 4, linked: true, accessStatus: active },
    {
      ...target,
      email: to,
      revision: 1,
      linked: false,
      pendingUid: null,
      accessStatus: 'Preparada sin carreras',
    },
  ],
  careers: [{ code: 'LAF', name: 'Programa ficticio', state: 'Pendiente de vincular con SPAI' }],
  coverage: { version: null, revision: 0, complete: false },
  history: [{ ...audit, action: 'user', changes: [{ email: to, before: null, after: target }] }],
} satisfies Registry;

const retired = { ...source, active: false, grants: [] };
const assigned = { ...target, grants: [grant] };
export const after = {
  ...before,
  users: [
    { ...before.users[0], ...retired, revision: 5, accessStatus: 'Baja' },
    { ...before.users[1], ...assigned, revision: 2, accessStatus: active },
  ],
  history: [
    {
      ...audit,
      at: '2027-01-05T04:59:59.500Z',
      action: 'transfer',
      changes: [
        { email: from, before: source, after: retired },
        { email: to, before: target, after: assigned },
      ],
    },
    ...before.history,
  ],
} satisfies Registry;
