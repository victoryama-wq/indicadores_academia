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
