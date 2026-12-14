import { CycleCatalog } from './institutional/cycle-catalog';
import { reportType } from './reporting/report-models';
import { computed, inject, Injectable, signal } from '@angular/core';
import { NavigationEnd, NavigationExtras, Params, Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map, startWith } from 'rxjs';
import {
  DEFAULT_CONTEXT,
  TEACHER_CONTEXT,
  Profile,
  PRIVATE_PROFILE,
  QueryContext,
  STATE_LABELS,
  StateFilter,
} from './models';

declare const ACADEMIA_VISTA_COORDINACION: boolean;

@Injectable({ providedIn: 'root' })
export class NavigationContext {
  private readonly router = inject(Router);
  readonly reportScopeOpen = signal(matchMedia('(min-width: 1024px)').matches);
  readonly reportMoreOpen = signal(false);
  readonly params = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      startWith(null),
      map(() => this.router.parseUrl(this.router.url).queryParams),
    ),
    { initialValue: {} as Params },
  );
  readonly path = toSignal(this.router.events.pipe(filter(e=>e instanceof NavigationEnd),map(e=>e.urlAfterRedirects.split(/[?#]/)[0])),{initialValue:this.router.url.split(/[?#]/)[0]});
  readonly context = computed<QueryContext>(() => {
    const p = {...this.params()};
    if (this.vistaCoordinacion && !p['periodo'] && !this.cycles.enabled().some(c => c.id === 'p01')) p['periodo'] = this.cycles.current();
    return Object.fromEntries(
      Object.entries(
        /^\/(docentes|reportes|admin\/insumos)/.test(this.router.url)
          ? TEACHER_CONTEXT
          : DEFAULT_CONTEXT,
      ).map(([key, value]) => [key, key === 'tipo' ? reportType(String(p[key] ?? value)) : String(p[key] ?? value)]),
    ) as unknown as QueryContext;
  });
  readonly operatingCutId = signal<string|null>(null);
  readonly operatingReadAt = signal<string|null>(null);
  readonly vistaCoordinacion =
    typeof ACADEMIA_VISTA_COORDINACION !== 'undefined' && ACADEMIA_VISTA_COORDINACION;
  readonly privateProfile = inject(PRIVATE_PROFILE, { optional: true });
  readonly profile = signal<Profile>(this.readProfile());
  readonly profileLabel = computed(
    () =>
      ({ coordinacion: 'Coordinación', direccion: 'Dirección', sistemas: 'Sistemas' })[
        this.profile()
      ],
  );
  readonly periodLabel = computed(() =>
    this.context().periodo === 'p01'
      ? '27-1 · Sep–Dic 2026'
      : this.context().periodo === 'p02'
        ? '27-2 · Preparación'
        : 'Periodo no disponible',
  );
  readonly cutLabel = computed(
    () =>
      ({
        c01: this.context().periodo === 'p02' ? '06 mar 2027 · 23:59 h' : '06 nov 2026 · 23:59 h',
        c00: 'Corte incompleto',
        error: 'Error simulado',
      })[this.context().corte] ?? 'Corte no disponible',
  );
  readonly state = computed<StateFilter>(() =>
    Object.hasOwn(STATE_LABELS, this.params()['estado'])
      ? (this.params()['estado'] as StateFilter)
      : 'todos',
  );
  readonly canPreview = computed(() => this.profile() !== 'direccion');
  private readonly studentSearches = signal<ReadonlyMap<string, string>>(new Map());
  studentSearch(activityId: string): string {
    return (
      this.studentSearches().get(activityId) ??
      this.readStoredSearch('academia-student-search:' + activityId)
    );
  }
  readonly teacherSearch = signal(this.readStoredSearch('academia-teacher-search'));
  readonly originTeacher = computed(() => String(this.params()['origenDocente'] ?? ''));
  setTeacherSearch(value: string) {
    this.teacherSearch.set(value);
    try {
      sessionStorage.setItem('academia-teacher-search', value);
    } catch {
      /* Optional storage. */
    }
  }
  setStudentSearch(value: string, activityId: string) {
    this.studentSearches.update((searches) => new Map(searches).set(activityId, value));
    try {
      sessionStorage.setItem('academia-student-search:' + activityId, value);
    } catch {
      /* Optional storage. */
    }
  }
  readonly institutionalReports = computed(() => {
    const params = this.params();
    return this.vistaCoordinacion && (params['fuente'] === 'moodle' ||
      (!params['fuente'] && !Object.keys(params).length));
  });

  readonly cycles = inject(CycleCatalog);
  readonly cycle = computed<string>(() => this.params()['periodo'] ?? (this.params()['fuente'] === 'moodle' ? 'p01' : this.cycles.current()));
  readonly enabledCycle = computed(() =>
    this.cycles.enabled().find((option) => option.id === this.cycle())?.id ?? null,
  );
  readonly operatingCycle = computed(() => this.institutionalReports() && !!this.cycle() && this.cycle() !== 'p01');

  query(extra: Params = {}): Params {
    if (this.institutionalReports()) {
      const {detalleId, estadoDetalle, origen, ...filters}=this.params();
      return {...filters, fuente:'moodle', periodo:this.cycle(), ...(this.operatingCycle()?{corteId:filters['corteId'] ?? this.operatingCutId(), lectura:filters['lectura'] ?? this.operatingReadAt()}:{}), ...extra};
    }
    return {
      ...this.context(),
      ...(this.params()['reporte'] ? { reporte: this.params()['reporte'] } : {}),
      ...(this.params()['extemporaneas'] ? { extemporaneas: this.params()['extemporaneas'] } : {}),
      ...(this.originTeacher() ? { origenDocente: this.originTeacher() } : {}),
      ...extra,
    };
  }
  recordQuery(extra: Params = {}): Params {
    return this.query({
      estado: this.state(),
      pagina: this.params()['pagina'] ?? 0,
      tamano: this.params()['tamano'] ?? 10,
      orden: this.params()['orden'] ?? 'asc',
      ...extra,
    });
  }
  updateReportDetail(
    extra: Params,
    options: { fragment?: string; fromResult?: boolean; replaceUrl?: boolean } = {},
  ) {
    const reportReturnY = options.fromResult ? window.scrollY : window.history.state?.reportReturnY;
    return this.update(extra, {
      scroll: 'manual',
      fragment: options.fragment,
      replaceUrl: options.replaceUrl,
      state: { reportReturnY },
    });
  }
  update(
    extra: Params,
    options: Pick<NavigationExtras, 'scroll' | 'fragment' | 'replaceUrl' | 'state'> = {},
  ) {
    const filtersChanged =
      this.router.url.split('?')[0] === '/reportes' &&
      Object.keys(extra).some(
        (key) =>
          (key === 'periodo' || key === 'corte') &&
          extra[key] !== (this.params()[key] ?? this.context()[key as keyof QueryContext]),
      );
    return this.router.navigate([], {
      ...options,
      queryParams: {
        ...this.params(),
        ...this.context(),
        ...(filtersChanged
          ? {
              filaReporte: null,
              indicador: null,
              cursoDetalle: null,
              actividadDetalle: null,
              listaDetalle: null,
            }
          : {}),
        ...extra,
      },
    });
  }
  setProfile(profile: Profile) {
    if (this.vistaCoordinacion) return;
    this.profile.set(profile);
    try {
      sessionStorage.setItem('academia-profile', profile);
    } catch {
      /* Storage is optional. */
    }
    if (this.router.url.startsWith('/admin') && profile !== 'sistemas')
      void this.router.navigate(['/inicio'], { queryParams: this.query() });
  }
  reset() {
    return this.router.navigate(['/inicio'], { queryParams: DEFAULT_CONTEXT });
  }
  resetFilters() {
    if (this.router.url.startsWith('/reportes'))
      return this.update({
        ...TEACHER_CONTEXT,
        periodo: this.context().periodo,
        extemporaneas: 'todas',
      });
    return this.router.url.startsWith('/docentes') ? this.resetTeachers() : this.reset();
  }
  restoreDemoCut() {
    return /^\/(docentes|reportes|admin\/insumos)/.test(this.router.url)
      ? this.update({ corte: 'c01' })
      : this.reset();
  }
  resetTeachers() {
    this.setTeacherSearch('');
    return this.router.navigate(['/docentes'], { queryParams: TEACHER_CONTEXT });
  }
  private readProfile(): Profile {
    if (this.vistaCoordinacion) return this.privateProfile ?? 'coordinacion';
    try {
      const v = sessionStorage.getItem('academia-profile');
      return v === 'direccion' || v === 'sistemas' ? v : 'coordinacion';
    } catch {
      return 'coordinacion';
    }
  }
  private readStoredSearch(key: string) {
    try {
      return sessionStorage.getItem(key) ?? '';
    } catch {
      return '';
    }
  }
}
