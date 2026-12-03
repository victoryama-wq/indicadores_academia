import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injectable,
  linkedSignal,
  OnInit,
  signal,
} from '@angular/core';
import { ContextFilters, ReportFilterField } from '../../../shared/context-filters/context-filters';
import { OfferingContext, unitScope } from './unit-scope';
import { MatButtonModule } from '@angular/material/button';
import { ActivatedRoute, Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';

type Kind = 'tarea' | 'foro' | 'examen';
interface Summary {
  students: number | null;
  graded: number | null;
  pending: number | null;
  determined: number | null;
}
interface Activity {
  kind: Kind;
  readAt: string | null;
  summary: Summary;
  issues: string[];
  instance: number | null;
  gradeScale: { mean: number; maximum: number } | null;
  metrics: { label: string; value: number | null }[];
}
interface Reading {
  courseId: number;
  offering: OfferingContext | null;
  readAt: string;
  activities: Activity[];
  summary: Summary;
}
const titles = { tarea: 'Actividad Integradora', foro: 'Foro de Participación', examen: 'Examen' };
const cancun = new Intl.DateTimeFormat('es-MX', {
  dateStyle: 'medium',
  timeStyle: 'medium',
  timeZone: 'America/Cancun',
});
const day = new Intl.DateTimeFormat('en-CA', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  timeZone: 'America/Cancun',
});

// Se conserva un corte agregado en memoria mientras está abierta la aplicación privada.
@Injectable({ providedIn: 'root' })
class UnitReading {
  readonly latest = signal<Reading | null>(null);
  readonly busy = signal(false);
  readonly failure = signal(false);
  async refresh() {
    if (this.busy()) return;
    this.busy.set(true);
    this.failure.set(false);
    try {
      const response = await fetch('/api/sistemas/reporte-unidad-1', {
        headers: { Accept: 'application/json' },
        credentials: 'same-origin',
        cache: 'no-store',
      });
      if (!response.ok) throw Error();
      this.latest.set((await response.json()) as Reading);
    } catch {
      this.failure.set(true);
    } finally {
      this.busy.set(false);
    }
  }
}

@Component({
  selector: 'app-moodle-unit-report',
  imports: [MatButtonModule, ContextFilters],
  templateUrl: './moodle-unit-report.html',
  styleUrl: './moodle-unit-report.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MoodleUnitReport implements OnInit {
  readonly store = inject(UnitReading);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly params = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap,
  });
  readonly titles = titles;
  readonly formatGrade = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 2 });

  readonly date = computed(
    () => this.params().get('fechaReal') ?? this.params().get('corte') ?? '',
  );
  readonly draftDate = linkedSignal(this.date);
  readonly reading = computed(() => {
    const data = this.store.latest();
    const cut = this.params().get('lectura');
    if (
      !data ||
      (cut && cut !== data.readAt) ||
      (this.date() && this.date() !== day.format(new Date(data.readAt)))
    )
      return null;
    return data;
  });
  readonly scope = computed(() =>
    unitScope(
      this.params(),
      this.store.latest()?.courseId ?? 4377,
      this.store.latest()?.activities.map((a) => a.kind) ?? Object.keys(titles),
      this.date() ||
        (this.reading() ? this.time(this.reading()!.readAt) + ' · Cancún' : 'Lectura actual'),
      this.store.latest()?.offering ?? null,
    ),
  );
  readonly rows = computed(() =>
    this.scope().covered
      ? (this.reading()?.activities.filter(
          (a) => this.scope().type === 'todos' || a.kind === this.scope().type,
        ) ?? [])
      : [],
  );
  readonly summary = computed(() =>
    this.rows().length
      ? this.scope().type === 'todos'
        ? this.reading()?.summary
        : this.rows()[0].summary
      : null,
  );
  readonly detail = computed(() =>
    this.rows().find((a) => a.kind === this.params().get('detalleReal')),
  );
  readonly time = (at: string) => cancun.format(new Date(at));
  percentage(summary: Summary) {
    return summary.determined && summary.graded !== null
      ? Math.round((100 * summary.graded) / summary.determined) + ' %'
      : 'Por confirmar';
  }
  constructor() {
    let last: Kind | undefined;
    afterRenderEffect(() => {
      const current = this.detail()?.kind;
      if (current !== last) {
        const id = current ? 'detalle-real' : 'abrir-' + last;
        this.host.nativeElement.querySelector<HTMLElement>('#' + id)?.focus();
      }
      last = current;
    });
  }
  ngOnInit() {
    if (!this.date() && !this.params().has('lectura') && !this.store.latest())
      void this.store.refresh();
  }
  change(values: Record<string, string | null>) {
    return this.router.navigate([], {
      relativeTo: this.route,
      queryParams: values,
      queryParamsHandling: 'merge',
      scroll: 'manual',
    });
  }
  changeScope({ key, value }: { key: ReportFilterField['key']; value: string }) {
    void this.change(
      key === 'tipo'
        ? { tipoReal: value, tipo: null, detalleReal: null }
        : { [key]: value, detalleReal: null },
    );
  }
  resetScope() {
    const cleared = Object.fromEntries(
      this.scope()
        .fields.filter((f) => f.key !== 'corte')
        .map((f) => [f.key, null]),
    );
    void this.change({ ...cleared, tipoReal: null, detalleReal: null });
  }
  readonly evidenceCount = computed(
    () => this.rows().filter((row) => row.metrics.some((m) => m.value !== null)).length,
  );
  open(kind: Kind) {
    void this.change({ detalleReal: kind, lectura: this.reading()!.readAt });
  }
  async refresh() {
    this.draftDate.set('');
    await this.change({ fechaReal: null, corte: null, lectura: null, detalleReal: null });
    await this.store.refresh();
  }
}
