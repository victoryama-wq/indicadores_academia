import type { Account } from './contract';
export function registrationOf(account: Account): string | undefined;
export function roster(
  accounts: readonly Account[],
  serviceId: number,
  identify: typeof registrationOf,
): Set<number>;
export function matchCourses(
  cycle: string,
  offerings: { row: number; numero: string; materia: string }[],
  courses: readonly { id: number; fullname: string }[],
): ({ row: number } & (
  { status: 'linked'; courseId: number } | { status: 'review' | 'missing'; reason: string }
))[];
import type { Activity } from './contract';
export interface Section {
  name: string;
  visible?: number;
  uservisible?: boolean;
  availability?: string;
  modules: {
    id: number;
    instance: number;
    modname: string;
    name: string;
    description?: string;
    // Dictamen del proveedor para el módulo exacto en esta lectura. No deriva del título.
    purpose?: {
      type: 'informativo' | 'complementario' | 'evaluable' | 'desconocido';
      reference: string;
      courseId: number;
      cmid: number;
      instance: number;
      modname: string;
    };
    // Solo si el lector puede distinguir el hito en la respuesta.
    dates?: { timestamp: number; field?: 'apertura' | 'entrega' | 'corte' }[];
    visible?: number;
    uservisible?: boolean;
    availability?: string;
    groupmode?: number;
    groupingid?: number;
  }[];
}
export function discover(sections: Section[]): (Omit<Activity, 'courseId'> & {
  hidden: boolean;
  restricted: boolean;
  unit: string | null;
})[];
export interface AudienceRequest {
  courseId: number;
  activity: { id: number; cmid: number };
  site: { userid: number; version: string | number };
  activeUserIds: number[];
}
export function readerFromService(
  read: (method: string, params: Record<string, string>) => Promise<unknown>,
  provider: (request: AudienceRequest) => unknown,
): {
  snapshot(
    id: number,
    link: { courseId: number },
  ): Promise<{ expectedCount: number | null; students: { state: string }[] }>;
};
