import { CycleCatalog } from '../../../core/institutional/cycle-catalog';
import { inject, ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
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
  users: Person[];
  careers: { code: string; name: string; state: string }[];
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
  imports: [FormsModule],
  templateUrl: './directory.html',
  styleUrl: './directory.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Directory {
  readonly tab = signal('Usuarios');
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
  readonly code = signal('');
  readonly name = signal('');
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
      program: this.data().careers[0]?.code ?? '',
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
  async save(body: object, path = '/api/sistemas/directorio') {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      const response = await fetch(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body),
      });
      if (!response.ok) throw Error((await response.json()).error ?? 'Revisa los datos.');
      this.saveMessage.set('Cambio registrado.');
      this.edit();
      this.code.set('');
      this.name.set('');
    } catch (error) {
      this.saveMessage.set(error instanceof Error ? error.message : 'Cambio pendiente.');
    } finally {
      await this.load();
      this.busy.set(false);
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
    return this.save({
      action: 'transfer',
      email: this.person().email,
      revision: this.person().revision,
      target: this.target(),
      targetRevision: this.receiver()?.revision,
      programs: this.selected(),
      deactivate: this.deactivate(),
    });
  }
}
