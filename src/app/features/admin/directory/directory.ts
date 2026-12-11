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
  role: string;
  active: boolean;
  grants: Grant[];
  revision: number;
  linked: boolean;
  pendingUid?: string;
}
interface Registry {
  coverage?: { version: string | null; revision: number; complete: boolean };
  users: (Person & { accessStatus: string })[];
  careers: {
    code: string;
    name: string;
    state: string;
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
      before?: Person;
      after?: Person;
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
  readonly coordinators = computed(() =>
    this.data()
      .users.filter((u) => u.active && u.role === 'coordinacion')
      .map((u) => u.email),
  );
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
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private originId = 'new-user';
  private focus(id: string) {
    afterNextRender(
      () => {
        const el =
          this.host.nativeElement.ownerDocument.getElementById(id) ??
          this.host.nativeElement.querySelector<HTMLInputElement>('#directory-search');
        el?.focus();
      },
      { injector: this.injector },
    );
  }
  closeEditor() {
    this.mode.set('list');
    this.focus(this.originId);
  }
  setTab(label: string) {
    this.mode.set('list');
    this.saveMessage.set('');
    this.tab.set(label);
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
  private readonly saveMessage = signal('');
  readonly message = computed(() => {
    if (this.loading()) return 'Cargando el directorio…';
    if (this.read().status === 'error') return 'No se pudo recuperar el directorio.';
    return this.saveMessage();
  });
  readonly person = signal(emptyPerson());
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
  async load(cycle = this.cycle()) {
    if (cycle !== this.cycle()) this.saveMessage.set('');
    const pending = { status: 'loading', cycle } as const;
    this.read.set(pending);
    try {
      const response = await fetch(
        '/api/sistemas/directorio?periodo=' + encodeURIComponent(cycle),
        { headers: { Accept: 'application/json' } },
      );
      if (!response.ok) throw Error();
      const registry: Registry = await response.json();
      if (this.read() === pending) this.read.set({ status: 'ready', cycle, registry });
    } catch {
      if (this.read() === pending) this.read.set({ status: 'error', cycle });
    }
  }
  async save(body: object, path = '/api/sistemas/directorio', success = 'Cambio registrado.') {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      const response = await fetch(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body),
      });
      if (!response.ok) throw Error((await response.json()).error ?? 'Revisa los datos.');
      this.saveMessage.set(success);
      if (this.mode() !== 'list') this.mode.set('list');
    } catch (error) {
      this.saveMessage.set(error instanceof Error ? error.message : 'Cambio pendiente.');
    } finally {
      await this.load();
      this.busy.set(false);
      if (this.tab() === 'Usuarios' && this.mode() === 'list') this.focus(this.originId);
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
