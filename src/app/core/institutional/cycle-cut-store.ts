import { academicFetch } from './cycle-catalog';
import { readCourseTasks } from '../../../../preview/functions/moodle/read-course.mjs';
import { NavigationContext } from '../navigation-context';
import { cycleRevision, liveSelection } from './cycle-revision';
import { computed, inject, Injectable, resource, signal } from '@angular/core';
import { CycleCut, Evidence, Offering, Task } from './cycle-cut';

interface Result {
  cycle: string;
  unresolved?: Record<string, number>;
  status: string;
  revision?: number;
  diStamp?: string;
  serial?: number;
  at?: string;
  courses?: Offering[];
  activities: { id: number; name: string; supported: boolean }[];
  evidence?: Evidence;
  notice?: string;
  partial?: boolean;
}

@Injectable({ providedIn: 'root' })
export class CycleCutStore {
  readonly teacherSearch = signal('');
  readonly progress = signal({ read: 0, total: 0 });
  private readonly nav = inject(NavigationContext);
  readonly saving = signal(false);
  readonly failure = signal(false);
  private readonly selectedId = computed(() => String(this.nav.params()['corteId'] ?? ''));
  private readonly selectedDay = computed(() => String(this.nav.params()['fechaReal'] ?? ''));
  readonly cut = resource({
    params: () =>
      this.nav.operatingCycle() && this.nav.enabledCycle()
        ? {
            cycle: this.nav.cycle(),
            revision: cycleRevision(),
            id: this.selectedId(),
            day: this.selectedDay(),
          }
        : undefined,
    loader: async ({ params, abortSignal }) => {
      liveSelection.set(null);
      const cycle = params.cycle;
      const selector = new URLSearchParams();
      if (params.id) selector.set('id', params.id);
      else if (params.day) selector.set('day', params.day);
      const get = async <T,>(params: URLSearchParams): Promise<T> => {
        const response = await academicFetch(
          cycle,
          '/api/cortes/' + encodeURIComponent(cycle) + '?' + params,
          {
            headers: { Accept: 'application/json' },
            cache: 'no-store',
            signal: abortSignal,
          },
        );
        if (!response.ok) throw Error('No se pudo recuperar el corte');
        return response.json();
      };
      const saved = await get<CycleCut | null>(selector);
      if (
        saved &&
        (saved.cycle !== cycle ||
          (params.id && saved.id !== params.id) ||
          (!params.id && params.day && saved.day !== params.day))
      ) {
        throw Error('El corte no corresponde a la selección');
      }
      if (saved?.id && !params.id && !params.day) {
        const response = await academicFetch(
          cycle,
          '/api/sistemas/reportes/' + encodeURIComponent(cycle),
          {
            headers: { Accept: 'application/json' },
            cache: 'no-store',
            signal: abortSignal,
          },
        );
        if (!response.ok) throw Error('No se pudo contrastar la edición');
        const current: Result = await response.json();
        if (
          current.cycle !== cycle ||
          current.status !== 'complete' ||
          !saved.diStamp ||
          current.revision === undefined ||
          current.diStamp !== saved.diStamp ||
          current.revision !== saved.revision
        )
          return this.read(cycle, abortSignal);
        abortSignal.throwIfAborted();
        liveSelection.set({ cycle, diStamp: saved.diStamp, revision: current.revision });
      }
      if (saved?.id) {
        const id = saved.id;
        saved.tasks = (
          await this.perCourse(saved.courses, async (course) => {
            const rows = await get<Omit<Task, 'course'>[]>(
              new URLSearchParams({ id, course: String(course.id) }),
            );
            return rows.map((row) => ({ ...row, course }));
          })
        ).flat();
        saved.readAt = this.lastReading(saved.tasks);
        return saved;
      }
      if (params.id || params.day)
        return { cycle, status: 'unavailable', courses: [], tasks: [], readAt: null };
      return this.read(cycle, abortSignal);
    },
  });
  refresh() {
    cycleRevision.update((n) => n + 1);
  }
  async save(): Promise<string | null> {
    if (this.saving()) return null;
    this.saving.set(true);
    this.failure.set(false);
    const cycle = this.nav.cycle();
    const post = async (params: Record<string, string>) => {
      const response = await academicFetch(cycle,'/api/cortes/'+encodeURIComponent(cycle)+'?' + new URLSearchParams(params), {
        method: 'POST', headers: { Accept: 'application/json' },
      });
      if (!response.ok) throw Error('No se pudo guardar el corte');
      return response;
    };
    try {
      const { id, courses }: { id: string; courses: number[] } = await (await post({ action: 'begin' })).json();
      for (const course of courses) {
        await post({ action: 'collect', id, course: String(course) });
      }
      await post({ action: 'finish', id });
      return id;
    } catch {
      this.failure.set(true);
      return null;
    } finally {
      this.saving.set(false);
    }
  }
  private async perCourse<T>(courses: Offering[], read: (course: Offering) => Promise<T>) {
    this.progress.set({ read: 0, total: courses.length });
    const results: T[] = [];
    let next = 0;
    const worker = async () => {
      while (next < courses.length) {
        const i = next++;
        results[i] = await read(courses[i]);
        this.progress.update(p => ({ ...p, read: p.read + 1 }));
      }
    };
    await Promise.all(Array.from({ length: Math.min(3, courses.length) }, worker));
    return results;
  }
  private lastReading(tasks: Task[]) {
    return tasks.reduce<string | null>((last, task) => {
      const at = task.evidence?.readAt;
      return at && (!last || Date.parse(at) > Date.parse(last)) ? at : last;
    }, null);
  }
  private async read(cycle:string, signal: AbortSignal): Promise<CycleCut> {
    this.progress.set({ read: 0, total: 0 });
    const lote = crypto.randomUUID();
    const query = async (course?: number, task?: number): Promise<Result> => {
      const params = new URLSearchParams({ lote });
      if (course) params.set('curso', String(course));
      if (task) params.set('actividad', String(task));
      const res = await academicFetch(cycle,'/api/sistemas/reportes/'+encodeURIComponent(cycle)+'?' + params, {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
        signal,
      });
      if (!res.ok) throw Error('Lectura no disponible');
      const result: Result = await res.json();
      if (result.cycle !== cycle) throw Error('El ciclo de la lectura cambió');
      return result;
    };
    const base = await query();
    const courses = base.courses ?? [];
    const cut: CycleCut = {
      cycle,
      status: base.status,
      at: base.at,
      serial: base.serial,
      courses,
      unresolved: base.unresolved,
      tasks: [],
      readAt: null,
    };
    if (base.status !== 'complete') return cut;
    const same = (r: Result) =>
      r.diStamp === base.diStamp &&
      r.revision === base.revision &&
      r.status === base.status &&
      r.at === base.at &&
      r.serial === base.serial;
    const results = await this.perCourse(courses, async course =>
      (await readCourseTasks(course, query, same, signal)).tasks);
    if (!same(await query())) throw Error('El cruce cambió durante la lectura');
    signal.throwIfAborted();
    if (base.diStamp && base.revision !== undefined)
      liveSelection.set({cycle, diStamp:base.diStamp, revision:base.revision});
    cut.tasks = results.flat();
    cut.readAt = this.lastReading(cut.tasks);
    return cut;
  }
}
