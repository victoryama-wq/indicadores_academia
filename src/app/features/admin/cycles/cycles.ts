import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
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
  imports: [FormsModule, KeyValuePipe],
  host: { '(document:visibilitychange)': 'onVisibilityChange()' },
  templateUrl: './cycles.html',
  styleUrl: '../directory/directory.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Cycles {
  private readonly catalog = inject(CycleCatalog);
  private readonly destroyRef = inject(DestroyRef);
  private deadlineTimer?: number;
  private loadVersion = 0;
  readonly rows = signal<(Cycle & { deadline: number })[]>([]);
  readonly sampledAt = signal(0);
  readonly proposal = signal<(Preview & { id: string }) | null>(null);
  readonly busy = signal(false);
  readonly message = signal('');
  name = '';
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
    this.destroyRef.onDestroy(() => window.clearTimeout(this.deadlineTimer));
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
    const version = ++this.loadVersion;
    const requestedAt = performance.now();
    try {
      const r = await fetch('/api/sistemas/ciclos', { headers: { Accept: 'application/json' } });
      if (!r.ok) throw Error();
      const cycles: Cycle[] = await r.json();
      if (this.destroyRef.destroyed || version !== this.loadVersion) return;
      this.rows.set(cycles.map((c) => ({ ...c, deadline: requestedAt + c.reopenForMs })));
      this.updateDeadline();
      await this.catalog.refresh();
    } catch {
      this.message.set('No se pudo recuperar el estado de los ciclos.');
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
      this.proposal.set({ ...(await r.json()), id });
    } catch {
      this.message.set('Vista previa no disponible.');
    } finally {
      this.busy.set(false);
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
      if (!r.ok) throw Error((await r.json()).error);
      this.name = '';
      this.message.set('Cambio de ciclo registrado.');
    } catch (e) {
      this.message.set(e instanceof Error ? e.message : 'Cambio pendiente.');
    } finally {
      this.proposal.set(null);
      await this.load();
      this.busy.set(false);
    }
  }
}
