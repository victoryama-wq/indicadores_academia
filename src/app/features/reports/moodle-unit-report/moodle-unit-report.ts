import { academicFetch } from '../../../core/institutional/cycle-catalog';
import { NavigationContext } from '../../../core/navigation-context';
import { bookGradeLabel, DeliveryGrade, pendingBookHint } from '../../../core/institutional/assignment-book';
import { TYPE_LABELS, reportType } from '../../../core/reporting/report-models';
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injectable,
  linkedSignal,
  effect,
  untracked,
  resource,
  signal,
} from '@angular/core';
import { ContextFilters, ReportFilterField } from '../../../shared/context-filters/context-filters';
import {
  deliveryLabels,
  ReportResults,
  MetricKey,
  ReportMetric,
} from '../report-results/report-results';
import { OfferingContext, OperationalCourse, unitScope } from './unit-scope';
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
  deliveries?: DeliveryGrade[];
  title?: string;
  kind: Kind;
  readAt: string | null;
  summary: Summary;
  issues: string[];
  instance: number | null;
  gradeScale: { mean: number; maximum: number } | null;
  metrics: { label: string; value: number | null }[];
}
export interface Reading {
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
      const response = await academicFetch('p01','/api/sistemas/reporte-unidad-1', {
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
  imports: [MatButtonModule, ContextFilters, ReportResults],
  templateUrl: './moodle-unit-report.html',
  styleUrl: './moodle-unit-report.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MoodleUnitReport {
  readonly store = inject(UnitReading);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly params = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap,
  });
  readonly nav = inject(NavigationContext);
  readonly cycle = this.nav.cycle;
  readonly operating = computed(() => this.cycle() !== 'p01');
  readonly selectedCourse = computed(() =>
    this.params().get('asignatura') === 'todas' ? '' : this.params().get('asignatura') || '',
  );
  readonly selectedTask = computed(() => this.params().get('tareaReal') || '');
  readonly operation = resource({
    params: () =>
      this.operating()
        ? new URLSearchParams({
            periodo:this.cycle(), curso: this.selectedCourse(),
            actividad: this.selectedTask(),
          }).toString()
        : undefined,
    loader: async ({
      params,
      abortSignal,
    }): Promise<{
      cycle: string;
      status: 'empty' | 'prepared' | 'running' | 'incomplete' | 'complete';
      serial?: number;
      at?: string;
      courses: OperationalCourse[];
      activities: { id: number; name: string; supported: boolean }[];
      reading: Reading | null;
      notice?: string;
      partial?: boolean;
    }> => {
      const requestedCycle = new URLSearchParams(params).get('periodo')!;
      const res = await academicFetch(requestedCycle,'/api/sistemas/reportes/'+encodeURIComponent(requestedCycle)+'?' + params, {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
        signal: abortSignal,
      });
      if (!res.ok) throw Error();
      const result = await res.json();
      if (result.cycle !== requestedCycle) throw Error();
      return result;
    },
  });
  readonly batch = computed(() => (this.operation.hasValue() ? this.operation.value() : undefined));
  readonly course = computed(() =>
    this.batch()?.courses.find((c) => String(c.id) === this.selectedCourse()),
  );
  readonly busy = computed(() =>
    this.operating() ? this.operation.isLoading() : this.store.busy(),
  );
  readonly titles = titles;
  readonly statusColumns = [
    { key: 'graded', label: 'Calificadas' },
    { key: 'pending', label: 'Pendientes' },
  ] as const;
  readonly types = TYPE_LABELS;
  private origin = '';
  readonly metrics = computed<ReportMetric[]>(() => {
    const summary = this.summary();
    if (!summary && !this.operating()) return [];
    const metric = (
      key: keyof typeof deliveryLabels,
      value: number | null,
      hint: string,
    ): ReportMetric => ({
      key,
      label: deliveryLabels[key],
      value: value ?? 'Por confirmar',
      hint,
      enabled: value !== null && value > 0,
    });
    return [
      metric('personas', summary?.students ?? null, 'Personas distintas'),
      metric('calificada', summary?.graded ?? null, 'Pares estudiante–actividad'),
      {
        ...metric('pendiente', summary?.pending ?? null, ''),
        bookHint: pendingBookHint(this.rows().find(row => row.kind === 'tarea')?.deliveries ?? [], summary?.pending ?? null),
      },
      {
        key: 'recibida',
        label: deliveryLabels.recibida,
        value: summary ? this.percentage(summary) : 'Por confirmar',
        hint:
          summary && summary.determined !== null && summary.graded !== null
            ? summary.graded + ' de ' + summary.determined + ' pares acreditados'
            : 'Estado de calificación por confirmar',
        enabled: !!summary?.determined,
      },
    ];
  });
  exploreMetric(key: MetricKey) {
    const rows = this.rows();
    if (rows.length === 1) this.open(rows[0].kind, 'resultado-resumen-' + key);
    else this.host.nativeElement.querySelector<HTMLElement>('#breakdown-heading')?.focus();
  }
  readonly bookGradeLabel = bookGradeLabel;
  readonly formatGrade = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 2 });

  readonly date = computed(
    () => this.params().get('fechaReal') ?? this.params().get('corte') ?? '',
  );
  readonly paramsCut = computed(() => this.params().get('lectura'));
  readonly draftDate = linkedSignal(this.date);
  readonly reading = computed(() => {
    const data = this.operating() ? this.batch()?.reading : this.store.latest();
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
      this.operating() ? (this.course()?.id ?? 0) : 4377,
      this.operating() ? ['tarea'] : Object.keys(titles),
      this.date() ||
        (this.reading()
          ? this.time(this.reading()!.readAt) + ' · Cancún'
          : 'Pendiente de lectura'),
      this.operating()
        ? this.course()
          ? {
              program: this.course()!.program,
              groups: this.course()!.groups,
              version: this.batch()!.serial!,
            }
          : null
        : (this.store.latest()?.offering ?? null),
      this.operating() ? (this.batch()?.courses ?? []) : undefined,
      this.nav.cycles.options(),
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
    this.rows().find((a) => a.kind === reportType(this.params().get('detalleReal'))),
  );
  readonly time = (at: string) => cancun.format(new Date(at));
  percentage(summary: Summary) {
    if (
      summary.determined === 0 &&
      this.rows().length === 1 &&
      this.rows()[0].kind === 'tarea' &&
      this.rows()[0].metrics.find((m) => m.label === 'Por revisar')?.value === 0
    )
      return 'Sin entregas';
    return summary.determined && summary.graded !== null
      ? Math.round((100 * summary.graded) / summary.determined) + ' %'
      : 'Por confirmar';
  }
  constructor() {
    effect(() => {
      if (
        !this.operating() &&
        this.cycle() === 'p01' &&
        !this.date() &&
        !this.params().has('lectura')
      ) {
        untracked(() => {
          if (!this.store.latest()) void this.store.refresh();
        });
      }
    });
    let last: Kind | undefined;
    afterRenderEffect(() => {
      const current = this.detail()?.kind;
      if (current !== last) {
        const id = current ? 'detalle-real' : this.origin || 'abrir-' + last;
        this.host.nativeElement.querySelector<HTMLElement>('#' + id)?.focus();
      }
      last = current;
    });
  }
  change(values: Record<string, string | null>) {
    return this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { fuente: 'moodle', reporte: 'entregas', periodo: this.cycle(), ...values },
      queryParamsHandling: 'merge',
      scroll: 'manual',
    });
  }
  changeScope({ key, value }: { key: ReportFilterField['key']; value: string }) {
    if (key === 'periodo') {
      void this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { fuente: 'moodle', reporte: 'entregas', periodo: value },
        scroll: 'manual',
      });
      return;
    }
    if (this.operating() && key === 'asignatura') {
      void this.change({
        asignatura: value,
        tareaReal: null,
        lectura: null,
        detalleReal: null,
        carrera: null,
        grupo: null,
      });
      return;
    }
    void this.change(
      key === 'tipo'
        ? { tipoReal: value, tipo: null, detalleReal: null }
        : { [key]: value, detalleReal: null },
    );
  }
  resetScope() {
    const cleared = Object.fromEntries(
      this.scope()
        .fields.filter((f) => f.key !== 'corte' && f.key !== 'periodo')
        .map((f) => [f.key, null]),
    );
    void this.change({
      ...cleared,
      tipoReal: null,
      detalleReal: null,
      ...(this.operating() ? { tareaReal: null, lectura: null } : {}),
    });
  }
  readonly evidenceCount = computed(
    () => this.rows().filter((row) => row.metrics.some((m) => m.value !== null)).length,
  );
  open(kind: Kind, origin = 'abrir-' + kind) {
    this.origin = origin;
    void this.change({ detalleReal: kind, lectura: this.reading()!.readAt });
  }
  async refresh() {
    this.draftDate.set('');
    await this.change({ fechaReal: null, corte: null, lectura: null, detalleReal: null });
    if (this.operating()) this.operation.reload();
    else await this.store.refresh();
  }
}
