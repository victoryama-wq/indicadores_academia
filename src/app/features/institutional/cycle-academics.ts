import { NgTemplateOutlet } from '@angular/common';
import { operationalReport, matchesCut, matchesState } from '../../core/reporting/operational-report';
import type { Query } from '../../core/reporting/report-breakdown';
import { deliveryCells, deliveryColumns, reportCards } from '../reports/report-results/report-presentation';
import { bookGradeLabel } from '../../core/institutional/assignment-book';
import { TASK_LABEL, TYPE_LABELS, reportType } from '../../core/reporting/report-models';
import { Metrics, ScopeMetric } from '../../shared/metrics/metrics';
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { Router, RouterLink } from '@angular/router';
import { NavigationContext } from '../../core/navigation-context';
import { CycleCutStore } from '../../core/institutional/cycle-cut-store';
import { indicators, coursesFor, filterOptions, selectTasks, Task } from '../../core/institutional/cycle-cut';
import { ContextFilters, ReportFilterField } from '../../shared/context-filters/context-filters';
import { deliveryLabels, ReportResults } from '../reports/report-results/report-results';

const fmt = new Intl.DateTimeFormat('es-MX', {
  dateStyle: 'medium',
  timeStyle: 'medium',
  timeZone: 'America/Cancun',
});
const unknown = 'Por confirmar';
const all = (value?: string) => !value || value === 'todos' || value === 'todas';

@Component({
  selector: 'app-cycle-academics',
  imports: [NgTemplateOutlet, Metrics, RouterLink, MatButtonModule, ContextFilters, ReportResults],
  templateUrl: './cycle-academics.html',
  styleUrl: '../reports/moodle-unit-report/moodle-unit-report.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CycleAcademics {
  readonly path = input('/reportes');
  readonly nav = inject(NavigationContext);
  readonly store = inject(CycleCutStore);
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly cut = computed(() => (this.store.cut.hasValue() ? this.store.cut.value() : undefined));
  readonly filters = computed(() => {
    const f = { ...this.nav.params() };
    if (f['tipoReal'] || f['tipo']) f['tipo'] = reportType(f['tipoReal'] ?? f['tipo']);
    delete f['tipoReal'];
    const [page, id] = this.path().slice(1).split('/');
    if (id) {
      const key = (
        {
          grupos: 'grupo',
          asignaturas: 'asignatura',
          docentes: 'docente',
          actividades: 'tareaReal',
        } as Record<string, string>
      )[page];
      if (key) {
        let value='';
        try {value=decodeURIComponent(id);} catch { /* Enlace no válido */ }
        f[key]=all(value) ? '∅' : value;
      }
    }
    return f;
  });
  readonly isDetailPage = computed(() => this.path().split('/').length > 2);
  readonly section = computed(() => this.path().split('/')[1]);
  readonly heading = computed(() => {
    if (this.isDetailPage()) {
      const f = this.filters();
      if (this.section() === 'grupos') return this.courses().length ? 'Grupo ' + f['grupo'] : 'Grupo por confirmar';
      if (this.section() === 'asignaturas')
        return this.courses()[0]?.materia ?? 'Impartición por confirmar';
      if (this.section() === 'docentes')
        return this.courses()[0]?.teacher ?? 'Docente por confirmar';
    }
    return (
      {
        inicio: 'Seguimiento a plataforma Moodle',
        grupos: 'Grupos y asignaturas',
        asignaturas: 'Asignatura e impartición',
        actividades: 'Detalle de la actividad',
        docentes: 'Seguimiento docente',
      }[this.section()] ?? 'Reportes'
    );
  });
  readonly report = computed(() => this.section() === 'reportes');
  readonly query = computed<Query>(() => {
    const query = this.filters()['reporte'];
    return this.report() && (query === 'estudiantes' || query === 'docentes') ? query : 'entregas';
  });
  readonly courses = computed(() => this.cut() ? coursesFor(this.cut()!, this.filters()) : []);
  readonly tasks = computed(() => this.cut() ? selectTasks(this.cut()!, this.filters()) : []);
  readonly unlinked = computed(() => {
    const byProgram = this.cut()?.unresolved ?? {};
    const program = this.filters()['carrera'];
    return all(program)
      ? Object.values(byProgram).reduce((a, b) => a + b, 0)
      : (byProgram[program] ?? 0);
  });
  readonly groupPending = computed(() => !all(this.filters()['grupo']));
  readonly firstRead = computed(() =>
    this.cut()?.tasks.reduce<string | null>((first, t) => {
      const at = t.evidence?.readAt;
      return at && (!first || Date.parse(at) < Date.parse(first)) ? at : first;
    }, null),
  );
  readonly stamp = computed(() => this.cut()?.readAt ?? null);
  readonly historical = computed(() => {
    const cut = this.cut();
    return !!cut && !matchesCut(cut, this.filters());
  });
  readonly summary = computed(() =>
    indicators(this.historical() ? [] : this.tasks(), this.filters()['grupo']),
  );
  readonly sourceTasks = computed(() => (this.historical() ? [] : this.tasks()));
  readonly counted = computed(() =>
    this.sourceTasks().map((task) => ({
      task,
      counts: indicators([task], this.filters()['grupo']),
    })),
  );
  readonly breakdown = computed(() =>
    this.counted().filter(({ counts, task }) => {
      if (this.query() === 'estudiantes' && counts.graded === 0) return false;
      if (
        this.query() === 'docentes' &&
        !this.teachers().some((t) => t.id === task.course.teacherId && t.counts.pending !== 0)
      )
        return false;
      return matchesState(counts, this.filters()['estado']);
    }),
  );
  readonly showTaskCategory = computed(() => this.report() && this.query() === 'entregas');
  readonly taskCategoryLabel = TASK_LABEL;
  readonly deliveryColumns = deliveryColumns;
  readonly activityColumns = ['Actividad', 'Asignatura e impartición', 'Calificadas', 'Pendientes'];
  readonly projection = computed(() => {
    const cut = this.cut();
    if (!cut || !this.report()) return null;
    return operationalReport(this.nav.enabledCycle(), cut, this.filters(), this.query(), {
      profile: this.nav.profile(),
      courses: cut.courses.map((course) => String(course.id)),
      detail: !!this.nav.privateProfile,
    });
  });
  readonly categories = computed(
    () =>
      this.projection()?.categories?.map((row) => ({
        kind: row.kind,
        label: TYPE_LABELS[row.kind],
        cells: deliveryCells(row),
      })) ?? [],
  );
  readonly categoryState = computed(() =>
    this.filters()['estadoDetalle'] === 'calificadas' ? 'calificadas' : 'pendientes',
  );
  readonly categoryOpen = computed(() => {
    const key = this.categoryState() === 'calificadas' ? 'calificada' : 'pendiente';
    return (
      this.showTaskCategory() &&
      this.filters()['detalleId'] === 'tipo-tarea' &&
      this.categories().some((row) => row.cells.some((cell) => cell.key === key && cell.detail))
    );
  });
  readonly categoryTitle = computed(() =>
    this.categoryState() === 'pendientes' ? 'Entregas pendientes' : 'Entregas calificadas',
  );
  categoryAction(value: number | string, graded: boolean) {
    const adjective = graded
      ? value === 1
        ? 'calificada'
        : 'calificadas'
      : value === 1
        ? 'pendiente'
        : 'pendientes';
    return value + (value === 1 ? ' entrega ' : ' entregas ') + adjective + ' de ' + TASK_LABEL;
  }
  readonly choices = computed(() =>
    this.cut()
      ? selectTasks(this.cut()!, { ...this.filters(), tareaReal: undefined }).filter(
          (t) => t.id !== null,
        )
      : [],
  );
  readonly detail = computed(() => {
    const id =
      this.filters()['detalleId'] ||
      (this.section() === 'actividades' ? this.filters()['tareaReal'] : null);
    if (!id) return undefined;
    if (this.report()) {
      const view = this.projection();
      if (!view?.scope.detail || !view.summary.length) return undefined;
      return this.breakdown().find(
        ({ task }) => task.evidence && task.id !== null && String(task.id) === id,
      )?.task;
    }
    return this.sourceTasks().find((task) => task.id !== null && String(task.id) === id);
  });
  readonly detailRows = computed(() => {
    if (this.groupPending()) return [];
    const state = this.filters()['estadoDetalle'];
    return this.detail()?.evidence?.rows.filter((p) => !state || p.state === state) ?? [];
  });
  readonly bookGradeLabel = bookGradeLabel;
  readonly labels: Record<string, string> = {
    calificadas: 'Calificada',
    pendientes: 'Pendiente de calificar',
    'sin-entrega': 'Sin entrega',
    borradores: 'Borrador',
    revisar: 'Por confirmar',
  };
  readonly aliases = computed(
    () =>
      new Map(
        [
          ...new Set(
            (this.cut()?.tasks ?? []).flatMap((t) => t.evidence?.rows.map((p) => p.student) ?? []),
          ),
        ]
          .sort()
          .map((id, i) => [id, 'Estudiante ' + (i + 1)]),
      ),
  );
  readonly students = computed(() => {
    const result = new Map<string, Task[]>();
    if (this.groupPending()) return result;
    for (const t of this.sourceTasks())
      for (const p of t.evidence?.rows ?? []) {
        if (p.state !== 'calificadas') continue;
        const list = result.get(p.student) ?? [];
        if (!list.some((a) => a.id === t.id)) list.push(t);
        result.set(p.student, list);
      }
    return result;
  });
  readonly studentEntries = computed(() => [...this.students()]);
  readonly teachers = computed(() => {
    const teachers = new Map(
      this.courses()
        .filter((c) => c.teacherId && c.teacher)
        .map((c) => [c.teacherId!, c.teacher!]),
    );
    return [...teachers].map(([id, name]) => ({
      id,
      name,
      counts: indicators(
        this.sourceTasks().filter((t) => t.course.teacherId === id),
        this.filters()['grupo'],
      ),
    }));
  });
  readonly teacherRows = computed(() =>
    this.teachers().filter(
      (t) =>
        t.name.toLocaleLowerCase().includes(this.store.teacherSearch().toLocaleLowerCase()) &&
        (this.query() !== 'docentes' || t.counts.pending !== 0),
    ),
  );
  readonly groups = computed(() => [...new Set(this.courses().flatMap((c) => c.groups))]);
  readonly fields = computed<ReportFilterField[]>(() => {
    const f = this.filters(),
      cut = this.cut();
    const unique = (values: (string | null | undefined)[]) =>
      [...new Set(values.filter((v): v is string => !!v))].sort().map((v) => [v, v]);
    const field = (
      key: ReportFilterField['key'],
      label: string,
      options: string[][],
      initial = options[0][0],
    ): ReportFilterField => {
      if (key !== 'periodo' && key !== 'corte' && this.cut()?.status !== 'complete') {
        let placeholder = 'Pendiente de carga';
        if (this.store.cut.error()) placeholder = 'Lectura por confirmar';
        else if (this.cut() && this.cut()?.status !== 'empty') placeholder = 'Cruce pendiente';
        return { key, label, value: '', disabled: true, options: [{ value: '', label: placeholder }] };
      }
      const value = key === 'corte' ? initial : String(f[key] ?? initial);
      return { key, label, ...filterOptions(options, value) };
    };
    const csFor = (key: string) => cut ? coursesFor(cut, { ...f, [key]: undefined }) : [];
    const tasksFor = (key: string) => cut ? selectTasks(cut, { ...f, [key]: undefined }) : [];
    return [
      field('periodo', this.report() ? 'Ciclo' : 'Periodo', this.nav.cycles.options().map(c => [c.value,c.label]),this.nav.cycle()),
      field('corte', this.report() ? 'Información al…' : 'Corte', [
        [
          this.stamp() ?? 'actual',
          f['fechaReal'] || (this.stamp() ? this.time(this.stamp()!) + ' · Cancún' : 'Pendiente de lectura'),
        ],
      ]),
      field('carrera', 'Carrera', [
        ['todas', 'Todas las carreras'],
        ...unique(csFor('carrera').map((c) => c.program)),
      ]),
      field('modalidad', 'Modalidad', [
        ['todas', 'Todas las modalidades'],
        ...unique(csFor('modalidad').map((c) => c.modality)),
      ]),
      field('grupo', 'Grupo', [
        ['todos', 'Todos en mi ámbito'],
        ...unique(csFor('grupo').flatMap((c) => c.groups)),
      ]),
      field('docente', 'Docente', [
        ['todos', 'Todos los docentes'],
        ...new Map(
          csFor('docente')
            .filter((c) => c.teacherId)
            .map((c) => [c.teacherId!, c.teacher!]),
        ).entries(),
      ]),
      field('asignatura', 'Asignatura e impartición', [
        ['todas', 'Todas las asignaturas'],
        ...csFor('asignatura').map((c) => [String(c.id), c.numero + ' ' + c.materia]),
      ]),
      field('tipo', 'Tipo de actividad', [
        ['todos', 'Todas las actividades'],
        ...(tasksFor('tipo').some(t => t.id !== null) ? [['tarea', TASK_LABEL]] : []),
      ]),
      field('unidad', 'Unidad', [
        ['todas', 'Todas las unidades'],
        ...unique(tasksFor('unidad').map((t) => t.unit)).map(([v]) => [v, 'Unidad ' + v]),
      ]),
    ];
  });
  readonly homeMetrics = computed<ScopeMetric[]>(() => {
    const s = this.summary();
    const item = (label: string, value: number | null, note: string, state: string) => ({
      label,
      value: value ?? unknown,
      note,
      state,
    });
    return [
      item('Estudiantes únicos', s.students, 'Personas en el ámbito', 'todos'),
      item('Registros esperados', s.expected, 'Requiere destinatarios acreditados', 'todos'),
      item('Entregas recibidas', s.received, 'Pares estudiante–actividad', 'recibida'),
      item('Calificadas', s.graded, 'Con calificación registrada', 'calificada'),
      item('Pendientes de calificar', s.pending, 'Entregas recibidas al corte', 'pendiente'),
      item('Sin entrega al corte', s.missing, 'Requiere destinatarios acreditados', 'sin-entrega'),
    ];
  });
  readonly metrics = computed(() => {
    const projection = this.projection();
    if (projection) return reportCards(projection, { bookHint: this.summary().pendingBook });
    // Las vistas distintas a Reportes conservan su resumen operativo.
    const s = this.summary();
    return [
      {
        key: 'personas',
        label: deliveryLabels.personas,
        value: s.students ?? unknown,
        hint: 'Personas distintas',
        enabled: false,
      },
      {
        key: 'calificada',
        label: deliveryLabels.calificada,
        value: s.graded ?? unknown,
        hint: 'Pares estudiante–actividad',
        enabled: false,
      },
      {
        key: 'pendiente',
        label: deliveryLabels.pendiente,
        value: s.pending ?? unknown,
        hint: '',
        bookHint: s.pendingBook,
        enabled: !!s.pending,
      },
      {
        key: 'recibida',
        label: deliveryLabels.recibida,
        value: s.advance !== null ? s.advance + ' %' : s.received === 0 ? 'Sin entregas' : unknown,
        hint: 'Sobre las entregas con estado determinado',
        enabled: false,
      },
    ] as const;
  });
  readonly dateInput = signal('');
  readonly simulatedPath = computed(() =>
    ['asignaturas', 'actividades'].includes(this.section()) ? '/grupos' : '/' + this.section(),
  );
  readonly time = (s: string) => fmt.format(new Date(s));
  context(extra: Record<string, string | null> = {}) {
    return {
      ...this.filters(),
      fuente: 'moodle',
      periodo: this.nav.cycle(),
      corteId: this.cut()?.id ?? this.filters()['corteId'],
      lectura: this.filters()['lectura'] || this.stamp(),
      detalleId: null,
      estadoDetalle: null,
      ...extra,
    };
  }
  change(extra: Record<string, string | null>, path = this.path()) {
    return this.router.navigate([path], { queryParams: this.context(extra), scroll: 'manual' });
  }
  filter({ key, value }: { key: ReportFilterField['key']; value: string }) {
    if (key === 'periodo') {
      void this.router.navigate([value === 'p01' || this.isDetailPage() ? '/reportes' : this.path()], {
        queryParams: { fuente: 'moodle', periodo: value, reporte: 'entregas' },
      });
      return;
    }
    const base = this.path().split('/').slice(0, 2).join('/');
    void this.change(
      {
        [key]: value,
        tipoReal: null,
        tareaReal: null,
        estado: null,
        ...(key === 'carrera'
          ? { asignatura: null, grupo: null, docente: null, modalidad: null }
          : {}),
      },
      ['/actividades', '/asignaturas'].includes(base) ? '/reportes' : base,
    );
  }
  reset() {
    const section = this.section();
    const list = ['actividades', 'asignaturas'].includes(section) ? 'grupos' : section;
    void this.router.navigate(['/' + list], {
      queryParams: {
        fuente: 'moodle',
        periodo: this.nav.cycle(),
        reporte: this.query(),
        corteId: this.cut()?.id,
        lectura: this.stamp(),
      },
    });
  }
  async save() {
    const cycle = this.nav.cycle();
    const id = await this.store.save();
    if (!id || this.nav.cycle() !== cycle) return;
    await this.change({ corteId: id, lectura: null, fechaReal: null, corte: null });
    this.store.refresh();
  }
  refresh() {
    this.dateInput.set('');
    void this.change({ corteId: null, lectura: null, fechaReal: null, corte: null }).then(() =>
      this.store.refresh(),
    );
  }
  private origin = '';
  private restore = false;
  open(task: Task, origin: string, state: string | null = null) {
    this.origin = origin;
    void this.change({ detalleId: String(task.id), estadoDetalle: state });
  }
  openCategory(graded: boolean) {
    const state = graded ? 'calificadas' : 'pendientes';
    this.origin = state + '-tipo-tarea';
    void this.change({ detalleId: 'tipo-tarea', estadoDetalle: state });
  }
  close() {
    if (this.categoryOpen()) this.origin = this.categoryState() + '-tipo-tarea';
    else if (!this.origin && this.detail()) this.origin = 'act-' + this.detail()!.id;
    if (this.section() === 'actividades') {
      void this.change({ tareaReal: null }, '/reportes');
      return;
    }
    this.restore = true;
    void this.change({ detalleId: null, estadoDetalle: null });
  }
  constructor() {
    effect(() => {
      this.nav.operatingReadAt.set(this.stamp());
      const saved = this.cut()?.id;
      this.nav.operatingCutId.set(saved ?? null);
      if (saved && !this.historical() && !this.filters()['corteId'] && this.nav.operatingCycle()) {
        void this.router.navigate([], { queryParams: { fuente: 'moodle', periodo: this.nav.cycle(), corteId: saved },
          queryParamsHandling: 'merge', replaceUrl: true, scroll: 'manual' });
      }
    });
    afterRenderEffect(() => {
      if (this.detail() || this.categoryOpen())
        this.host.nativeElement.querySelector<HTMLElement>('#detalle-ciclo')?.focus();
      else if (this.restore) {
        this.restore = false;
        this.host.nativeElement.querySelector<HTMLElement>('#' + this.origin)?.focus();
        this.origin = '';
      }
    });
  }
}
