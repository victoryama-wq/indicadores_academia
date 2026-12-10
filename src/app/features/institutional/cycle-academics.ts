import { bookGradeLabel } from '../../core/institutional/assignment-book';
import { TASK_LABEL, reportType } from '../../core/reporting/report-models';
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
import { indicators, selectCourses, selectTasks, Task } from '../../core/institutional/cycle-cut';
import { ContextFilters, ReportFilterField } from '../../shared/context-filters/context-filters';
import {
  deliveryLabels,
  ReportMetric,
  ReportResults,
} from '../reports/report-results/report-results';

const fmt = new Intl.DateTimeFormat('es-MX', {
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
const unknown = 'Por confirmar';
const all = (value?: string) => !value || value === 'todos' || value === 'todas';

@Component({
  selector: 'app-cycle-academics',
  imports: [Metrics, RouterLink, MatButtonModule, ContextFilters, ReportResults],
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
      if (key) f[key] = decodeURIComponent(id);
    }
    return f;
  });
  readonly isDetailPage = computed(() => this.path().split('/').length > 2);
  readonly section = computed(() => this.path().split('/')[1]);
  readonly heading = computed(() => {
    if (this.isDetailPage()) {
      const f = this.filters();
      if (this.section() === 'grupos') return 'Grupo ' + f['grupo'];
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
  readonly query = computed(() =>
    this.report() ? (this.filters()['reporte'] ?? 'entregas') : 'entregas',
  );
  readonly courses = computed(() => selectCourses(this.cut()?.courses ?? [], this.filters()));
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
    const f = this.filters(),
      at = this.stamp();
    if (this.cut()?.status === 'unavailable') return true;
    if (this.cut()?.id) return false;
    return !!(
      (f['lectura'] && f['lectura'] !== at) ||
      (f['fechaReal'] && f['fechaReal'] !== (this.cut()?.day ?? (at && day.format(new Date(at)))))
    );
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
      const state = this.filters()['estado'];
      return state === 'pendiente'
        ? !!counts.pending
        : state === 'calificada'
          ? !!counts.graded
          : true;
    }),
  );
  readonly showTaskCategory = computed(() => this.report() && this.query() === 'entregas');
  readonly taskCategoryLabel = TASK_LABEL;
  readonly categoryCounts = computed(() =>
    indicators(this.breakdown().map(row => row.task), this.filters()['grupo']),
  );
  readonly categoryOpen = computed(() => this.showTaskCategory() &&
    this.filters()['detalleId'] === 'tipo-tarea' && !!this.categoryCounts().pending);
  readonly choices = computed(() =>
    this.cut()
      ? selectTasks(this.cut()!, { ...this.filters(), tareaReal: undefined }).filter(
          (t) => t.id !== null,
        )
      : [],
  );
  readonly detail = computed(() =>
    this.sourceTasks().find(
      (t) =>
        t.id !== null &&
        String(t.id) ===
          (this.filters()['detalleId'] ||
            (this.section() === 'actividades' ? this.filters()['tareaReal'] : null)),
    ),
  );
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
      cs = this.cut()?.courses ?? [];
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
      const opts = options.some((o) => o[0] === value)
        ? options
        : [...options, [value, value + ' · sin cobertura']];
      return { key, label, value, options: opts.map(([value, label]) => ({ value, label })) };
    };
    const csFor = (key: string) => selectCourses(cs, { ...f, [key]: undefined });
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
        ...csFor('asignatura').map((c) => [String(c.id), c.numero + '. ' + c.materia]),
      ]),
      field('tipo', 'Tipo de actividad', [
        ['todos', 'Todas las actividades'],
        ...((this.cut()?.tasks ?? []).some(t => t.id !== null) ? [['tarea', TASK_LABEL]] : []),
      ]),
      field('unidad', 'Unidad', [
        ['todas', 'Todas las unidades'],
        ...unique((this.cut()?.tasks ?? []).map((t) => t.unit)).map(([v]) => [v, 'Unidad ' + v]),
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
  readonly metrics = computed<ReportMetric[]>(() => {
    const s = this.summary();
    const metric = (
      key: ReportMetric['key'],
      label: string,
      value: number | string | null,
      hint: string,
    ): ReportMetric => ({
      key,
      label,
      value: value ?? unknown,
      hint,
      enabled: key === 'pendiente' && !!s.pending,
    });
    if (this.query() === 'estudiantes')
      return [
        metric(
          'personas',
          'Estudiantes con tarea calificada',
          s.gradedStudents,
          'Personas distintas',
        ),
        metric('calificada', 'Entregas calificadas', s.graded, 'Pares estudiante–actividad'),
      ];
    if (this.query() === 'docentes') {
      const ids = new Set(
        this.teachers()
          .filter((t) => t.counts.pending !== 0)
          .map((t) => t.id),
      );
      const attributed = this.tasks().filter(
        (t) => t.course.teacherId && ids.has(t.course.teacherId),
      );
      const allKnown =
        this.tasks().length > 0 && this.tasks().every((t) => t.course.teacherId && t.evidence);
      const counts = indicators(attributed, this.filters()['grupo']);
      const empty = allKnown && !this.groupPending() && !this.historical() && !ids.size;
      if (empty) {
        counts.students = 0;
        counts.graded = 0;
        counts.pending = 0;
      }
      return [
        metric(
          'docentes',
          'Docentes con pendientes',
          counts.pending === null ? null : this.teachers().filter((t) => t.counts.pending).length,
          'Responsable confirmado en SPAI',
        ),
        metric(
          'personas',
          'Estudiantes únicos',
          counts.students,
          'En imparticiones con responsable',
        ),
        metric('calificada', 'Entregas calificadas', counts.graded, 'Pares estudiante–actividad'),
        metric(
          'pendiente',
          'Entregas pendientes',
          counts.pending,
          'En imparticiones con responsable',
        ),
      ];
    }
    return [
      metric('personas', deliveryLabels.personas, s.students, 'Personas distintas'),
      metric('calificada', deliveryLabels.calificada, s.graded, 'Pares estudiante–actividad'),
      { ...metric('pendiente', deliveryLabels.pendiente, s.pending, ''), bookHint: s.pendingBook },
      metric(
        'recibida',
        deliveryLabels.recibida,
        s.advance !== null ? s.advance + ' %' : s.received === 0 ? 'Sin entregas' : null,
        'Sobre las entregas con estado determinado',
      ),
    ];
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
  openCategory() {
    this.origin = 'pendientes-tipo-tarea';
    void this.change({ detalleId: 'tipo-tarea', estadoDetalle: 'pendientes' });
  }
  close() {
    if (this.categoryOpen()) this.origin = 'pendientes-tipo-tarea';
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
      if (saved && !this.filters()['corteId'] && this.nav.operatingCycle()) {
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
      }
    });
  }
}
