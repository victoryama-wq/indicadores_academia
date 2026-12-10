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
  readonly data = signal<Registry>({ users: [], careers: [], history: [] });
  readonly busy = signal(false);
  readonly message = signal('');
  person = emptyPerson();
  readonly catalog = inject(CycleCatalog);
  code = ''; name = ''; cycle = this.catalog.current();
  readonly target = signal('');
  readonly selected = signal<string[]>([]);
  deactivate = false;
  readonly receiver = computed(() => this.data().users.find((u) => u.email === this.target()));
  constructor() {
    void this.load();
  }
  storedGrants() {
    return this.data().users.find((u) => u.email === this.person.email)?.grants ?? [];
  }
  edit(person?: Person) {
    this.person = person ? structuredClone(person) : emptyPerson();
    this.target.set('');
    this.selected.set([]);
    this.deactivate = false;
  }
  add() {
    this.person.grants.push({
      program: this.data().careers[0]?.code ?? '',
      modality: '*',
      group: '*',
      start: new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Cancun' }).format(new Date()),
      end: null,
    });
  }
  programs(grants: Grant[]) {
    return [...new Set(grants.map((g) => g.program))];
  }
  select(code: string, checked: boolean) {
    this.selected.update((list) => (checked ? [...list, code] : list.filter((v) => v !== code)));
  }
  movedGrants() {
    return this.storedGrants().filter((g) => this.selected().includes(g.program));
  }
  describe(g: Grant) {
    return [
      g.program,
      g.modality === '*' ? 'Todas las modalidades' : g.modality,
      g.group === '*' ? 'Todos los grupos' : g.group,
      g.start + ' – ' + (g.end || 'sin fecha de fin'),
    ].join(' · ');
  }
  remaining() {
    return this.programs(this.storedGrants()).filter((p) => !this.selected().includes(p));
  }
  resulting() {
    return [...new Set([...this.programs(this.receiver()?.grants ?? []), ...this.selected()])];
  }
  async load() {
    try {
      const response = await fetch(
        '/api/sistemas/directorio?periodo=' + encodeURIComponent(this.cycle),
        { headers: { Accept: 'application/json' } },
      );
      if (!response.ok) throw Error();
      this.data.set(await response.json());
    } catch {
      this.message.set('No se pudo recuperar el directorio.');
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
      this.message.set('Cambio registrado.');
      this.edit();
      this.code = '';
      this.name = '';
    } catch (error) {
      this.message.set(error instanceof Error ? error.message : 'Cambio pendiente.');
    } finally {
      await this.load();
      this.busy.set(false);
    }
  }
  confirmOffer() {
    const info = this.data().coverage;
    if (info?.version)
      return this.save(
        { action: 'confirmOffer', revision: info.revision, version: info.version },
        '/api/sistemas/cruces/' + encodeURIComponent(this.cycle),
      );
    return Promise.resolve();
  }
  transfer() {
    return this.save({
      action: 'transfer',
      email: this.person.email,
      revision: this.person.revision,
      target: this.target(),
      targetRevision: this.receiver()?.revision,
      programs: this.selected(),
      deactivate: this.deactivate,
    });
  }
}
