import { cycleRevision } from './cycle-revision';
import { Injectable, resource, signal } from '@angular/core';
import { CycleCut, Evidence, Offering, Task } from './cycle-cut';

interface Result {
  unresolved?: Record<string, number>;
  status: string;
  revision?: number;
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
  readonly cut = resource({
    params: () => cycleRevision(),
    loader: ({ abortSignal }) => this.read(abortSignal),
  });
  refresh() {
    cycleRevision.update((n) => n + 1);
  }
  private async read(signal: AbortSignal): Promise<CycleCut> {
    this.progress.set({ read: 0, total: 0 });
    const lote = crypto.randomUUID();
    const query = async (course?: number, task?: number): Promise<Result> => {
      const params = new URLSearchParams({ lote });
      if (course) params.set('curso', String(course));
      if (task) params.set('actividad', String(task));
      const res = await fetch('/api/sistemas/reportes/p02?' + params, {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
        signal,
      });
      if (!res.ok) throw Error('Lectura no disponible');
      return res.json();
    };
    const base = await query();
    const courses = base.courses ?? [];
    const cut: CycleCut = {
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
      r.revision === base.revision &&
      r.status === base.status &&
      r.at === base.at &&
      r.serial === base.serial;
    let changed = false;
    async function readCourse(course: Offering): Promise<Task[]> {
      const unavailable = (name: string, id: number | null, notice: string): Task => ({
        course,
        id,
        name,
        unit: null,
        evidence: null,
        notice,
      });
      let catalog: Result;
      try {
        catalog = await query(course.id);
      } catch {
        signal.throwIfAborted();
        return [
          unavailable('Catálogo de tareas', null, 'Lectura pendiente de verificar en Moodle.'),
        ];
      }
      if (!same(catalog)) {
        changed = true;
        return [];
      }
      const tasks: Task[] = [];
      if (catalog.notice || catalog.partial)
        tasks.push(unavailable('Catálogo de tareas', null, catalog.notice || 'Catálogo parcial'));
      for (const activity of catalog.activities) {
        const task = unavailable(activity.name, activity.id, 'Sin cobertura para esta selección');
        // Solo nombres que identifican expresamente la unidad.
        task.type = /\bactividad\s+integradora\b/i.test(activity.name) ? 'integradora' : 'tarea';
        task.unit = activity.name.match(/\bUnidad\s+(\d+)\b/i)?.[1] ?? null;
        if (activity.supported) {
          try {
            const data = await query(course.id, activity.id);
            if (!same(data)) {
              changed = true;
              break;
            }
            task.evidence = !data.notice && data.evidence ? data.evidence : null;
            task.notice = data.evidence
              ? undefined
              : data.notice || 'Lectura pendiente de verificar en Moodle.';
          } catch {
            signal.throwIfAborted();
            task.notice = 'Lectura pendiente de verificar en Moodle.';
          }
        }
        tasks.push(task);
      }
      return tasks;
    }
    this.progress.set({ read: 0, total: courses.length });
    let index = 0;
    const results: Task[][] = [];
    const worker = async () => {
      while (index < courses.length && !changed) {
        const i = index++;
        results[i] = await readCourse(courses[i]);
        signal.throwIfAborted();
        this.progress.update((p) => ({ ...p, read: p.read + 1 }));
      }
    };
    await Promise.all(Array.from({ length: Math.min(3, courses.length) }, worker));
    if (changed || !same(await query())) throw Error('El cruce cambió durante la lectura');
    cut.tasks = results.flat();
    cut.readAt = cut.tasks.reduce<string | null>((last, t) => {
      const time = t.evidence?.readAt;
      return time && (!last || Date.parse(time) > Date.parse(last)) ? time : last;
    }, null);
    return cut;
  }
}
