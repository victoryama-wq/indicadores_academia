import type { Evidence, Offering, Task } from '../../../src/app/core/institutional/cycle-cut';
interface Catalog {
  activities: { id: number; name: string; supported: boolean }[];
  partial?: boolean;
  notice?: string;
  evidence?: Evidence;
}
export function readCourseTasks<R extends Catalog>(course: Offering,
  query: (course: number, activity?: number) => Promise<R>,
  same: (result: R) => boolean, signal: AbortSignal): Promise<{ tasks: Task[]; failed: boolean }>;
