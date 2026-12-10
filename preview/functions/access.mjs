import { createHash } from 'node:crypto';
import { canonical } from './moodle/offering-rules.mjs';
// Each grant is one intersection. Combining lists across grants widens authority.
const roles = new Set(['coordinacion', 'direccion']);
const fields = ['program', 'modality', 'group'];
export function institutional(claims) {
  return Boolean(claims.uid && claims.firebase?.sign_in_provider === 'google.com' &&
      claims.email_verified === true && typeof claims.email === 'string' &&
      /^[^@\s]+@tecplayacar\.edu\.mx$/i.test(claims.email));
}
export function resolveAccess(claims, systemsUid, assignments) {
  if (!institutional(claims)) return null;
  if (claims.uid === systemsUid) return { role: 'sistemas' };
  const entry = assignments?.[claims.uid];
  if (!entry || !roles.has(entry.role) || entry.active !== true ||
      !Array.isArray(entry.grants) || !entry.grants.length) return null;
  if (!entry.grants.every(g => g && ['p01', 'p02'].includes(g.cycle) &&
      fields.every(key => typeof g[key] === 'string' && g[key].trim().length > 0))) return null;
  return entry;
}

function matches(granted, value) {
  return granted === '*' || granted === value;
}

export function isGrantCurrent(grant, today) {
  return grant.start <= today && (!grant.end || today <= grant.end);
}

function matchesProgram(granted, program) {
  return granted === '*' || (typeof granted === 'string' && typeof program === 'string' &&
    canonical(granted) === canonical(program));
}

export function permitsCourse(access, cycle, course) {
  if (access.role === 'sistemas') return true;
  const grants = access.grants.filter(g => matches(g.cycle, cycle) &&
    matchesProgram(g.program, course.program) && matches(g.modality, course.modality));
  // A Moodle activity covers the entire offering, including its shared groups.
  return grants.some(g => g.group === '*') || (course.groups?.length > 0 &&
    course.groups.every(group => grants.some(g => g.group === group)));
}

export function scopeCycle(access, state) {
  if (access.role === 'sistemas') return state;
  const courses = state.courses.filter(course => permitsCourse(access, state.cycle, course));
  const unresolved = Object.fromEntries(Object.entries(state.unresolved ?? {}).filter(([program]) =>
    access.grants.some(g => matches(g.cycle, state.cycle) && matchesProgram(g.program, program) &&
      g.modality === '*' && g.group === '*')));
  return { ...state, courses, unresolved };
}

export function sessionScope(uid, access, cycles = []) {
  const grants = (access.grants ?? []).map(g => [g.cycle,g.program,g.modality,g.group]);
  return createHash('sha256').update(JSON.stringify([uid,access.role,grants,cycles])).digest('hex');
}
