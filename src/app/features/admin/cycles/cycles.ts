import {
  afterNextRender,
  ChangeDetectionStrategy,
  ElementRef,
  Injector,
  viewChild,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { KeyValuePipe } from '@angular/common';
import { CycleCatalog } from '../../../core/institutional/cycle-catalog';
interface Cycle {
  id: string;
  name: string;
  state: string;
  revision: number;
  closedAt?: string;
  due?: string;
  reopenForMs: number;
  purgedAt?: string;
  counts?: Record<string, number>;
}
interface Preview {
  counts: Record<string, number>;
  closedAt: string;
  due: string;
  revision: number;
}
@Component({
  selector: 'app-cycles',
  imports: [KeyValuePipe],
  host: { '(document:visibilitychange)': 'onVisibilityChange()' },
  templateUrl: './cycles.html',
  styleUrl: '../directory/directory.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Cycles {
  private readonly catalog = inject(CycleCatalog);
  private readonly destroyRef = inject(DestroyRef);
  private deadlineTimer?: number;
  private currentLoad?: AbortController;
  readonly rows = signal<(Cycle & { deadline: number })[]>([]);
  readonly sampledAt = signal(0);
  readonly proposal = signal<(Preview & { id: string }) | null>(null);
  readonly busy = signal(false);
  private readonly feedback = signal<{ source: 'load' | 'action'; text: string } | null>(null);
  readonly message = computed(() => this.feedback()?.text ?? '');
  private readonly injector = inject(Injector);
  private readonly period = viewChild.required<ElementRef<HTMLInputElement>>('period');
  readonly name = signal('');
  readonly periodError = signal('');

  editPeriod(value: string) {
    this.name.set(value);
    this.periodError.set('');
  }
  readonly labels: Record<string, string> = {
    prepared: 'Preparado',
    enabled: 'Habilitado',
    closing: 'Cierre programado',
    closed: 'Cerrado · en resguardo',
    purging: 'Depuración en curso',
    purged: 'Depurado',
  };
  readonly time = new Intl.DateTimeFormat('es-MX', {
    timeZone: 'America/Cancun',
    dateStyle: 'long',
    timeStyle: 'medium',
  });
  format(iso: string) {
    return this.time.format(new Date(iso));
  }
  constructor() {
    this.destroyRef.onDestroy(() => {
      this.currentLoad?.abort();
      window.clearTimeout(this.deadlineTimer);
    });
    void this.load();
  }
  onVisibilityChange() {
    if (document.visibilityState === 'visible') {
      this.updateDeadline();
      void this.load();
    }
  }
  private updateDeadline() {
    window.clearTimeout(this.deadlineTimer);
    const now = performance.now();
    this.sampledAt.set(now);
    const pending = this.rows()
      .map((c) => c.deadline)
      .filter((deadline) => deadline > now);
    if (pending.length) {
      // Browsers limit a single timeout to about 24.8 days. Resample longer retention periods.
      const delay = Math.min(Math.ceil(Math.min(...pending) - now), 2_147_483_647);
      this.deadlineTimer = window.setTimeout(() => this.updateDeadline(), delay);
    }
  }
  async load() {
    this.currentLoad?.abort();
    this.currentLoad = new AbortController();
    const { signal } = this.currentLoad;
    const requestedAt = performance.now();
    try {
      const r = await fetch('/api/sistemas/ciclos', {
        headers: { Accept: 'application/json' },
        signal,
      });
      if (!r.ok) throw Error();
      const cycles: Cycle[] = await r.json();
      if (signal.aborted) return;
      this.rows.set(cycles.map((c) => ({ ...c, deadline: requestedAt + c.reopenForMs })));
      this.updateDeadline();
      await this.catalog.refresh(signal);
      if (!signal.aborted && this.feedback()?.source === 'load') this.feedback.set(null);
    } catch {
      if (!signal.aborted) {
        this.feedback.set({
          source: 'load',
          text: 'No se pudo recuperar el estado de los ciclos.',
        });
      }
    }
  }
  async preview(id: string) {
    this.busy.set(true);
    this.proposal.set(null);
    try {
      const r = await fetch('/api/sistemas/ciclos?preview=' + encodeURIComponent(id), {
        headers: { Accept: 'application/json' },
      });
      if (!r.ok) throw Error();
      const preview: Preview = await r.json();
      if (!this.destroyRef.destroyed) this.proposal.set({ ...preview, id });
    } catch {
      if (!this.destroyRef.destroyed) {
        this.feedback.set({ source: 'action', text: 'Vista previa no disponible.' });
      }
    } finally {
      if (!this.destroyRef.destroyed) this.busy.set(false);
    }
  }
  async change(action: string, id: string, revision: number, closedAt?: string) {
    if (this.busy()) return;
    if (action === 'reopen') {
      this.updateDeadline();
      if (!this.rows().some((c) => c.id === id && c.deadline > this.sampledAt())) return;
    }
    this.busy.set(true);
    try {
      const r = await fetch('/api/sistemas/ciclos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ action, id, revision, closedAt }),
      });
      if (!r.ok) {
        const { error } = await r.json();
        if (this.destroyRef.destroyed) return;
        if (
          action === 'create' &&
          r.status === 400 &&
          error === 'Indica el periodo institucional AA-N.'
        ) {
          if (this.name() !== id) return;
          this.feedback.set(null);
          this.periodError.set(error);
          afterNextRender(
            () => {
              if (this.periodError()) this.period().nativeElement.focus();
            },
            { injector: this.injector },
          );
          return;
        }
        throw Error(error);
      }
      if (this.destroyRef.destroyed) return;
      if (action === 'create' && this.name() === id) this.editPeriod('');
      this.feedback.set({ source: 'action', text: 'Cambio de ciclo registrado.' });
    } catch (e) {
      if (!this.destroyRef.destroyed) {
        this.feedback.set({
          source: 'action',
          text: e instanceof Error ? e.message : 'Cambio pendiente.',
        });
      }
    } finally {
      if (!this.destroyRef.destroyed) {
        this.proposal.set(null);
        await this.load();
        if (!this.destroyRef.destroyed) this.busy.set(false);
      }
    }
  }
}
