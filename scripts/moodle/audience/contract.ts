// Contrato interno del ensayo. No es un DTO de la API ni una autorización de acceso.
import type { InputBatch } from '../../../src/app/core/reporting/report-models';
import type { RosterRow } from '../../../src/app/core/reporting/population';
import type { Kind, Coverage } from '../../../src/app/core/reporting/report-contract';

export interface Activity {
  courseId: number;
  kind: Kind;
  instance: number;
  cmid: number;
}

export interface Source {
  origin: string;
  cycle: string;
  version: string;
  revision: number;
  from: string;
  until: string;
}

export interface Context {
  cycle: string;
  at: string;
  site: string;
  serviceId: number;
  activity: Activity;
  offering: { sheet: string; row: number; program: string; group: string; mode: string };
  sources: Record<'saeko' | 'movements' | 'spai' | 'moodle' | 'visibility', Source>;
}

export type Movement = { id: string; at: string; cycle: string } & (
  | { kind: 'alta'; student: RosterRow }
  | { kind: 'grupo'; registration: string; group: string }
  | { kind: 'baja' | 'suspension'; registration: string }
);

export interface Account {
  id: number;
  username?: string;
  email?: string;
  state: 'active' | 'suspended' | 'withdrawn';
  role: 'student' | 'staff' | 'service';
}

// Valores ya observados en el instante del corte. null no equivale a una exclusión.
export interface Restriction {
  id: number;
  groups: number[] | null;
  section: boolean | null;
  individual: boolean | null;
  window: boolean | null;
}

export interface Certificate {
  context: Context;
  issuer: string;
  reference: string;
  verifiedAt: string;
  validUntil: string;
  revoked: boolean;
  scope: 'course' | 'restricted';
  userIds: number[];
}

export interface Sample {
  context: Context;
  saeko: Extract<InputBatch, { tipo: 'saeko' }> | null;
  spai: Extract<InputBatch, { tipo: 'spai' }> | null;
  movements: Movement[];
  courses: { id: number; fullname: string }[];
  modules: Activity[];
  observation: {
    context: Context;
    accounts: Account[];
    participants: number[];
    submissions: number[];
    // Agrupamiento resuelto a grupos. 'all' exige una declaración explícita.
    allowedGroups: 'all' | number[];
    restrictions: Restriction[];
    coverage: Coverage;
  };
  certificate: Certificate | null;
}
