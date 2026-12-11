import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';

interface Row {
  reviewReason: string;
  code: string;
  name: string;
  previousName: string;
  previousProposal: string;
  previousFields: { label: string; value: string }[];
  line: number | null;
  proposed: string;
  owners: string[];
  eligible: boolean;
  excluded: boolean;
  kind: 'new' | 'same' | 'updated' | 'review';
  saeko: {
    plan: string;
    status: string;
    abbreviationStatus: string;
    notes: string;
    present: boolean;
  };
}
interface Review {
  version: string;
  rows: Row[];
  issues: { line: number; code: string; reason: string }[];
  counts: Record<Row['kind'], number>;
}
interface Link {
  email: string;
  codes: string[];
  proposal: string;
  scope: { modality: string; group: string; start: string; end: string };
}
@Component({
  selector: 'app-catalog-import',
  templateUrl: './catalog-import.html',
  styleUrl: './directory.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CatalogImport {
  readonly accounts = input.required<string[]>();
  readonly imported = output<void>();
  readonly busy = signal(false);
  readonly review = signal<Review | null>(null);
  readonly selectedFile = signal<File | null>(null);
  readonly message = signal('');
  readonly links = signal(new Map<string, Link>());
  readonly today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Cancun' }).format(
    new Date(),
  );
  readonly labels = {
    new: 'Nueva',
    same: 'Sin cambios',
    updated: 'Actualizada',
    review: 'Revisar',
  };
  readonly groups = computed(() => {
    const groups = new Map<string, Row[]>();
    for (const row of this.review()?.rows ?? []) {
      const group = !row.saeko.present
        ? 'Ausentes del archivo'
        : row.excluded
          ? 'Excluidas de seguimiento'
          : row.proposed || 'Sin asignar';
      if (!groups.has(group)) groups.set(group, []);
      groups.get(group)!.push(row);
    }
    return Array.from(groups, ([name, rows]) => ({
      name,
      rows,
      attention: rows.filter((row) => row.reviewReason).length,
      eligible: rows.filter((row) => row.eligible),
    }));
  });
  private csv = '';
  choose(file: File | null) {
    this.selectedFile.set(file);
    this.review.set(null);
    this.links.set(new Map());
    this.message.set('');
  }
  toggle(group: string, rows: Row[], enabled: boolean) {
    this.links.update((current) => {
      const next = new Map(current);
      if (enabled)
        next.set(group, {
          proposal: group,
          email: '',
          codes: rows.map((r) => r.code),
          scope: { start: this.today, end: '', group: '*', modality: '*' },
        });
      else next.delete(group);
      return next;
    });
  }
  update(link: Link, fields: Partial<Link>) {
    this.links.update((links) => new Map(links).set(link.proposal, { ...link, ...fields }));
  }
  selectCode(link: Link, code: string, on: boolean) {
    this.update(link, { codes: on ? [...link.codes, code] : link.codes.filter((c) => c !== code) });
  }
  readonly canConfirm = computed(
    () =>
      !!this.review() &&
      !this.review()?.issues.length &&
      Array.from(this.links().values()).every(
        (link) => link.email.trim() && link.scope.start && link.codes.length,
      ),
  );
  async request(confirm: boolean) {
    const file = this.selectedFile();
    if (!file || this.busy()) return;
    this.busy.set(true);
    this.message.set('');
    try {
      if (!confirm) {
        if (file.size > 256 * 1024) throw Error('Selecciona un archivo de hasta 256 KiB.');
        this.csv = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
        this.links.set(new Map());
      }
      const response = await fetch('/api/sistemas/directorio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          action: confirm ? 'importCatalog' : 'previewCatalog',
          csv: this.csv,
          version: this.review()?.version,
          links: confirm ? Array.from(this.links().values()) : [],
        }),
      });
      if (!response.ok) {
        if (response.status === 409) this.review.set(null);
        throw Error((await response.json()).error);
      }
      if (confirm) {
        this.review.set(null);
        this.selectedFile.set(null);
        this.csv = '';
        this.links.set(new Map());
        this.message.set('Importación confirmada.');
        this.imported.emit();
      } else this.review.set(await response.json());
    } catch (e) {
      this.message.set(e instanceof Error ? e.message : 'No se pudo consultar el catálogo.');
    } finally {
      this.busy.set(false);
    }
  }
  cancel() {
    this.choose(null);
    this.csv = '';
    this.message.set('Importación cancelada.');
  }
}
