import { CycleCatalog } from '../../../core/institutional/cycle-catalog';
import { cycleRevision } from '../../../core/institutional/cycle-revision';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import type { TeachingRow } from '../../../core/reporting/population';

type Cycle = string;
type Row = Pick<
  TeachingRow,
  | 'fila'
  | 'numero'
  | 'materia'
  | 'carrera'
  | 'grupo'
  | 'comparte'
  | 'cicloOrigen'
  | 'docente'
  | 'modalidad'
>;
interface BatchState {
  cycle: Cycle;
  revision: number;
  status: 'prepared' | 'empty' | 'running' | 'complete' | 'incomplete';
  at: string | null;
  version: string | null;
  versions: { id: string; serial: number }[];
  result: {
    at: string;
    serial: number;
    controlLinked: boolean;
    counts: {
      received: number;
      excluded: number;
      eligible: number;
      linked: number;
      missing: number;
      review: number;
    };
    exceptions: { fila: number; materia: string; grupo: string; reason: string }[];
  } | null;
}

@Component({
  selector: 'app-cycle-match',
  imports: [RouterLink, MatButtonModule],
  templateUrl: './cycle-match.html',
  styleUrl: './cycle-match.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CycleMatch {
  readonly catalog = inject(CycleCatalog);
  readonly cycle = signal<Cycle>(this.catalog.current());
  readonly data = signal<BatchState | null>(null);
  readonly selected = signal('');
  readonly rows = signal<Row[] | null>(null);
  readonly busy = signal(false);
  readonly message = signal('');
  readonly time = new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'medium',
    timeStyle: 'medium',
    timeZone: 'America/Cancun',
  });
  private request = 0;
  private sourceHash = '';

  constructor() {
    if (this.cycle()) void this.open(this.cycle());
  }

  async open(cycle: Cycle) {
    this.cycle.set(cycle);
    this.data.set(null);
    this.selected.set('');
    this.rows.set(null);
    this.message.set('');
    const id = ++this.request;
    this.busy.set(true);
    try {
      await this.refresh(cycle, id);
    } catch {
      if (id === this.request)
        this.message.set('No se pudo recuperar el ciclo. Vuelve a consultar.');
    } finally {
      if (id === this.request) this.busy.set(false);
    }
  }

  private async refresh(cycle: Cycle, id: number) {
    const response = await fetch('/api/sistemas/cruces/' + cycle, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    this.checkSession(response);
    if (!response.ok) throw Error();
    const data: BatchState = await response.json();
    if (id !== this.request) return;
    this.data.set(data);
    this.selected.set(data.version ?? '');
  }

  async prepare(file?: File) {
    const id = ++this.request;
    this.rows.set(null);
    this.selected.set('');
    this.message.set('');
    if (!file) return;
    this.busy.set(true);
    try {
      if (!file.name.toLowerCase().endsWith('.xlsx') || file.size > 2 * 1024 * 1024)
        throw Error('Selecciona un XLSX de SPAI de hasta 2 MiB.');
      const { default: read } = await import('read-excel-file/universal');
      const { parsePopulationSheets, populationXlsxOptions } =
        await import('../../../core/reporting/population-import');
      const bytes = await file.arrayBuffer();
      const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
      const checked = parsePopulationSheets(
        await read(bytes, populationXlsxOptions),
        'spai',
        this.cycle(),
      );
      if (id !== this.request) return;
      const batch = checked.batch;
      if (batch?.tipo !== 'spai' || !batch.imparticiones) {
        const first = checked.errors[0];
        this.message.set(
          'Insumo inválido. ' +
            (first ? 'Fila ' + first.fila + ': ' + first.motivo : 'Verifica los encabezados.'),
        );
        return;
      }
      this.sourceHash = Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('');
      this.rows.set(
        batch.imparticiones.map(
          ({
            fila,
            numero,
            materia,
            carrera,
            grupo,
            comparte,
            cicloOrigen,
            docente,
            modalidad,
          }) => ({
            fila,
            numero,
            materia,
            carrera,
            grupo,
            comparte,
            cicloOrigen,
            docente,
            modalidad,
          }),
        ),
      );
      this.message.set(checked.rowCount + ' imparticiones listas para el cruce.');
    } catch {
      if (id === this.request)
        this.message.set(
          'No se pudo leer el XLSX de SPAI. Revisa el formato y el límite de 2 MiB.',
        );
    } finally {
      if (id === this.request) this.busy.set(false);
    }
  }

  async execute(saveOnly = false) {
    const data = this.data();
    if (this.busy() || !data || (!this.rows() && !this.selected())) return;
    const cycle = this.cycle(),
      id = ++this.request;
    this.busy.set(true);
    this.message.set(
      saveOnly ? 'Guardando la versión de SPAI…' : 'Consultando el catálogo visible de Moodle…',
    );
    try {
      const response = await fetch('/api/sistemas/cruces/' + cycle, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          revision: data.revision,
          ...(saveOnly ? { action: 'save' } : {}),
          ...(this.rows()
            ? { rows: this.rows(), sourceHash: this.sourceHash }
            : { version: this.selected() }),
        }),
      });
      if (id !== this.request) return;
      this.checkSession(response);
      if (cycle !== 'p01') cycleRevision.update((n) => n + 1);
      const message = response.ok
        ? saveOnly
          ? 'Versión de SPAI guardada.'
          : 'Cruce completado.'
        : (await response.json()).error;
      if (id !== this.request) return;
      this.message.set(message);
      this.rows.set(null);
      await this.refresh(cycle, id);
    } catch {
      if (id === this.request)
        this.message.set('No se pudo comprobar el resultado. Vuelve a consultar el ciclo.');
    } finally {
      if (id === this.request) this.busy.set(false);
    }
  }

  private checkSession(response: Response) {
    if (response.status === 401) {
      location.assign('/ingreso.html?continuar=%2Fsistemas%2Fcruce');
      throw Error('Sesión vencida');
    }
  }

  activeSerial(state: BatchState) {
    return state.versions.find((v) => v.id === state.version)?.serial;
  }
  stamp(iso: string) {
    return this.time.format(new Date(iso));
  }
}
