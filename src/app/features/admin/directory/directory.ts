import { CycleCatalog } from '../../../core/institutional/cycle-catalog';
import {
  afterNextRender,
  ElementRef,
  Injector,
  inject,
  ChangeDetectionStrategy,
  Component,
  computed,
  signal,
} from '@angular/core';
import { CatalogImport } from './catalog-import';
import { LiveAnnouncer } from '@angular/cdk/a11y';
import { FormsModule } from '@angular/forms';

interface Grant {
  program: string;
  modality: string;
  group: string;
  start: string;
  end: string | null;
}
interface Person {
  email: string;
  role: 'coordinacion' | 'direccion';
  active: boolean;
  grants: Grant[];
  revision: number;
  linked: boolean;
  pendingUid?: string | null;
}
type AccessSnapshot = Pick<Person, 'role' | 'active' | 'grants'>;
export interface Registry {
  issues?: { reference: string; reason: string }[];
  next?: string;
  coverage?: { version: string | null; revision: number; complete: boolean };
  users: (Person & { accessStatus: string })[];
  careers: {
    code: string;
    name: string;
    state?: string;
    saeko?: { plan: string; status: string; abbreviationStatus: string; present: boolean };
  }[];
  history: {
    actor: string;
    action: string;
    at: string;
    changes: {
      email?: string;
      code?: string;
      previous?: string;
      current?: string;
      before?: AccessSnapshot | null;
      after?: AccessSnapshot;
    }[];
  }[];
}
type DirectoryRead =
  | { status: 'loading' | 'error'; cycle: string }
  | { status: 'ready'; cycle: string; registry: Registry };
const emptyRegistry: Registry = { users: [], careers: [], history: [] };

const emptyPerson = (): Person => ({
  email: '',
  role: 'coordinacion',
  active: true,
  grants: [],
  revision: 0,
  linked: false,
});
@Component({
  selector: 'app-directory',
  imports: [FormsModule, CatalogImport],
  templateUrl: './directory.html',
  styleUrl: './directory.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Directory {
  readonly tab = signal('Usuarios');
  readonly mode = signal<'list' | 'edit' | 'transfer'>('list');
  readonly search = signal('');
  readonly ready = computed(() => this.read().status === 'ready');
  readonly failed = computed(() => this.read().status === 'error');
  readonly filtered = computed(() => {
    const query = this.search().trim().toLocaleLowerCase('es');
    const careers = new Map(this.data().careers.map((c) => [c.code, c.name]));
    return this.data()
      .users.filter((u) =>
        [u.email, ...u.grants.map((g) => g.program + ' ' + (careers.get(g.program) ?? ''))].some(
          (value) => value.toLocaleLowerCase('es').includes(query),
        ),
      )
      .sort((a, b) => a.email.localeCompare(b.email));
  });
  private readonly pageSize = 20;
  private readonly userPage = signal(0);
  private readonly cursors = signal<string[]>([]);
  readonly page = computed(() =>
    this.tab() === 'Usuarios'
      ? Math.min(
          this.userPage(),
          Math.max(0, Math.ceil(this.filtered().length / this.pageSize) - 1),
        )
      : this.cursors().length,
  );
  readonly visibleUsers = computed(() => {
    const start = this.page() * this.pageSize;
    return this.filtered().slice(start, start + this.pageSize);
  });
  readonly hasNext = computed(() =>
    this.tab() === 'Usuarios'
      ? this.filtered().length > (this.page() + 1) * this.pageSize
      : !!this.data().next,
  );

  filter(value: string) {
    this.search.set(value);
    this.userPage.set(0);
  }
  async turnPage(delta: 1 | -1) {
    if (!this.ready() || (delta === 1 ? !this.hasNext() : !this.page())) return;
    if (this.tab() === 'Usuarios') {
      this.userPage.set(this.page() + delta);
    } else {
      const next = this.data().next;
      const cursors = delta === 1 && next ? [...this.cursors(), next] : this.cursors().slice(0, -1);
      if (!(await this.load(this.cycle(), cursors))) return;
    }
    if (this.ready()) this.focus('page-position');
    else if (this.failed()) this.focus('retry-directory');
  }
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly announcer = inject(LiveAnnouncer);
  private originId = 'new-user';
  private focus(id: string, result?: string) {
    afterNextRender(
      () => {
        const el =
          this.host.nativeElement.ownerDocument.getElementById(id) ??
          this.host.nativeElement.querySelector<HTMLInputElement>('#directory-search');
        el?.focus();
        if (result) void this.announcer.announce(result);
      },
      { injector: this.injector },
    );
  }
  async closeEditor() {
    if (this.conflict() && this.mode() !== 'list') {
      this.busy.set(true);
      await this.load();
      this.busy.set(false);
    }
    this.conflict.set(false);
    this.mode.set('list');
    this.saveMessage.set('');
    this.focus(this.failed() ? 'retry-directory' : this.originId);
  }
  setTab(label: string) {
    this.conflict.set(false);
    this.mode.set('list');
    this.saveMessage.set('');
    this.tab.set(label);
    return this.load();
  }

  readonly catalog = inject(CycleCatalog);
  private readonly read = signal<DirectoryRead>({
    status: 'loading',
    cycle: this.catalog.current(),
  });
  readonly cycle = computed(() => this.read().cycle);
  readonly loading = computed(() => this.read().status === 'loading');
  readonly data = computed(() => {
    const read = this.read();
    return read.status === 'ready' ? read.registry : emptyRegistry;
  });
  readonly offerToConfirm = computed(() => {
    const read = this.read();
    if (read.status !== 'ready') return null;
    const coverage = read.registry.coverage;
    if (!read.cycle || !coverage?.version || coverage.complete) return null;
    return { cycle: read.cycle, version: coverage.version, revision: coverage.revision };
  });
  readonly busy = signal(false);
  readonly saveMessage = signal('');
  readonly conflict = signal(false);
  private readonly submitted = signal(false);
  readonly message = computed(() => {
    if (this.busy()) return '';
    if (this.loading()) return 'Cargando el directorio…';
    if (this.read().status === 'error') return 'No se pudo recuperar el directorio.';
    return '';
  });
  readonly person = signal(emptyPerson());
  readonly fieldErrors = computed(() => {
    const errors: Record<string, string> = {};
    if (!this.submitted()) return errors;
    const draft = this.person();
    if (!draft.email) errors['directory-email'] = 'Indica un correo institucional.';
    else if (draft.email.length > 254 || !/^[^@\s]+@tecplayacar\.edu\.mx$/i.test(draft.email))
      errors['directory-email'] = 'Usa un correo institucional de tecplayacar.edu.mx.';
    draft.grants.forEach((grant, i) => {
      if (!grant.program) errors['program-' + i] = 'Selecciona una carrera del catálogo.';
      for (const key of ['modality', 'group'] as const) {
        if (!grant[key].trim() || grant[key].length > 128)
          errors[key + '-' + i] = 'Indica un valor de hasta 128 caracteres.';
      }
      if (!grant.start) errors['start-' + i] = 'Indica el inicio de la vigencia.';
      if (grant.end && grant.end < grant.start)
        errors['end-' + i] = 'El fin es anterior al inicio.';
    });
    return errors;
  });
  readonly target = signal('');
  readonly selected = signal<string[]>([]);
  readonly deactivate = signal(false);
  readonly receiver = computed(() => this.data().users.find((u) => u.email === this.target()));
  readonly storedGrants = computed(
    () => this.data().users.find((u) => u.email === this.person().email)?.grants ?? [],
  );
  readonly movedGrants = computed(() =>
    this.storedGrants().filter((g) => this.selected().includes(g.program)),
  );
  readonly remaining = computed(() =>
    this.programs(this.storedGrants()).filter((p) => !this.selected().includes(p)),
  );
  readonly resulting = computed(() => [
    ...new Set([...this.programs(this.receiver()?.grants ?? []), ...this.selected()]),
  ]);

  constructor() {
    void this.load();
  }
  edit(person?: Person) {
    this.submitted.set(false);
    this.conflict.set(false);
    this.originId = person ? 'edit-' + person.email : 'new-user';
    this.mode.set('edit');
    this.focus('editor-title');
    this.saveMessage.set('');
    this.person.set(person ?? emptyPerson());
    this.target.set('');
    this.selected.set([]);
    this.deactivate.set(false);
  }
  updatePerson(fields: Partial<Pick<Person, 'email' | 'role' | 'active'>>) {
    this.person.update((person) => ({ ...person, ...fields }));
  }
  add() {
    const grant: Grant = {
      program: this.data().careers.find((c) => !['ING', 'ING-FCS'].includes(c.code))?.code ?? '',
      modality: '*',
      group: '*',
      start: new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Cancun' }).format(new Date()),
      end: null,
    };
    this.person.update((person) => ({ ...person, grants: [...person.grants, grant] }));
  }
  updateGrant(index: number, fields: Partial<Grant>) {
    this.person.update((person) => ({
      ...person,
      grants: person.grants.map((grant, i) => (i === index ? { ...grant, ...fields } : grant)),
    }));
  }
  removeGrant(index: number) {
    this.person.update((person) => ({
      ...person,
      grants: person.grants.filter((_, i) => i !== index),
    }));
  }
  programs(grants: Grant[]) {
    return [...new Set(grants.map((g) => g.program))];
  }
  select(code: string, checked: boolean) {
    this.selected.update((list) => (checked ? [...list, code] : list.filter((v) => v !== code)));
  }
  describe(g: Grant) {
    return [
      g.program,
      g.modality === '*' ? 'Todas las modalidades' : g.modality,
      g.group === '*' ? 'Todos los grupos' : g.group,
      g.start + ' – ' + (g.end || 'sin fecha de fin'),
    ].join(' · ');
  }
  private async fetchRegistry(cycle: string, cursor?: string): Promise<Registry> {
    const params = new URLSearchParams({ vista: this.tab().toLowerCase(), periodo: cycle });
    if (cursor) params.set('cursor', cursor);
    const response = await fetch('/api/sistemas/directorio?' + params, {
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) throw Error();
    return response.json();
  }

  async load(cycle = this.cycle(), cursors: string[] = []) {
    this.cursors.set(cursors);
    if (cycle !== this.cycle()) this.saveMessage.set('');
    const pending = { status: 'loading', cycle } as const;
    this.read.set(pending);
    try {
      const registry = await this.fetchRegistry(cycle, cursors.at(-1));
      if (this.read() !== pending) return false;
      this.read.set({ status: 'ready', cycle, registry });
    } catch {
      if (this.read() !== pending) return false;
      this.read.set({ status: 'error', cycle });
    }
    return true;
  }
  savePerson() {
    this.submitted.set(true);
    const invalid = Object.keys(this.fieldErrors())[0];
    if (invalid) {
      this.saveMessage.set('');
      this.focus(invalid);
      return;
    }
    const { email, role, active, revision, grants } = this.person();
    return this.save(
      { action: 'user', email, role, active, revision, grants },
      '/api/sistemas/directorio',
      'Usuario guardado correctamente. ' + email + '.',
    );
  }

  async reloadPerson() {
    if (this.busy()) return;
    this.busy.set(true);
    const email = this.person().email;
    const cycle = this.cycle();
    let registry: Registry;
    try {
      registry = await this.fetchRegistry(cycle);
      if (registry.issues?.length && !registry.users.some((user) => user.email === email))
        throw Error();
    } catch {
      const message =
        'No se pudo recargar la ficha. Tu edición se conserva. Puedes intentar recargar nuevamente o cancelar';
      this.saveMessage.set(message);
      this.focus('reload-person', message);
      return;
    } finally {
      this.busy.set(false);
    }

    this.read.set({ status: 'ready', cycle, registry });
    const latest = registry.users.find((user) => user.email === email);
    if (latest) {
      const origin = this.originId;
      this.edit(latest);
      this.originId = origin;
    } else {
      this.conflict.set(false);
      await this.closeEditor();
    }
  }

  async save(body: object, path = '/api/sistemas/directorio', success = 'Cambio registrado.') {
    if (this.busy() || (this.mode() !== 'list' && this.conflict())) return;
    const trigger = this.host.nativeElement.ownerDocument.activeElement;
    this.busy.set(true);
    this.saveMessage.set('');
    let result = '';
    try {
      const response = await fetch(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body),
      });
      if (!response.ok) {
        const detail = await response.json().catch(() => null);
        if (response.status === 409 && this.mode() !== 'list') {
          this.conflict.set(true);
          result = 'Otra operación modificó el registro. Recarga antes de confirmar.';
        } else {
          result =
            typeof detail?.error === 'string'
              ? detail.error
              : 'No se pudo confirmar la operación. Revisa el directorio antes de reintentar.';
        }
        if (this.mode() === 'list') await this.load();
      } else {
        result = success;
        this.mode.set('list');
        await this.load();
        const index = this.filtered().findIndex((u) => 'edit-' + u.email === this.originId);
        if (index >= 0) this.userPage.set(Math.floor(index / this.pageSize));
      }
    } catch {
      result =
        'No se pudo confirmar la operación. Comprueba la conexión y revisa el directorio antes de reintentar.';
    } finally {
      this.busy.set(false);
    }
    this.saveMessage.set(result);
    if (this.tab() === 'Usuarios' && this.mode() === 'list') {
      this.focus(this.failed() ? 'retry-directory' : this.originId, result);
    } else if (this.conflict()) {
      this.focus('reload-person', result);
    } else {
      afterNextRender(
        () => {
          if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
          void this.announcer.announce(result);
        },
        { injector: this.injector },
      );
    }
  }
  confirmOffer() {
    const info = this.offerToConfirm();
    if (info)
      return this.save(
        { action: 'confirmOffer', revision: info.revision, version: info.version },
        '/api/sistemas/cruces/' + encodeURIComponent(info.cycle),
      );
    return Promise.resolve();
  }
  transfer() {
    return this.save(
      {
        action: 'transfer',
        email: this.person().email,
        revision: this.person().revision,
        target: this.target(),
        targetRevision: this.receiver()?.revision,
        programs: this.selected(),
        deactivate: this.deactivate(),
      },
      '/api/sistemas/directorio',
      'Transferencia confirmada. ' + this.target() + ' recibió ' + this.selected().join(', ') + '.',
    );
  }
}
