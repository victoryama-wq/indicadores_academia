import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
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
  templateUrl: './cycles.html',
  styleUrl: '../directory/directory.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Cycles {
  private readonly catalog = inject(CycleCatalog);
  readonly rows = signal<Cycle[]>([]);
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
    void this.load();
  }
  async load() {
    try {
      const r = await fetch('/api/sistemas/ciclos', { headers: { Accept: 'application/json' } });
      if (!r.ok) throw Error();
      this.rows.set(await r.json());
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
