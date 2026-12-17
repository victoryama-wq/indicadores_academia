import { replacementIssue, type CurriculumClosure } from './curriculum';
import { computed, inject, Injectable, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of } from 'rxjs';
import { ACADEMIC_DATA, TEACHER_CONTEXT } from '../models';
import { NavigationContext } from '../navigation-context';
import {
  CYCLES,
  CYCLE_INPUT_TYPES,
  InputBatch,
  CycleInputType,
  InputVersion,
} from './report-models';
import { seedBatches } from './report-fixtures';
import { validateInput } from './input-validation';
import { crossPopulation } from './population';
interface Seed {
  status: 'loading' | 'ready' | 'error';
  batches: InputBatch[];
}

@Injectable({
  providedIn: 'root',
})
export class CycleInputStore {
  private readonly nav = inject(NavigationContext);
  private readonly seed = toSignal(
    inject(ACADEMIC_DATA)
      .query(TEACHER_CONTEXT)
      .pipe(
        map((snapshot): Seed => ({ status: 'ready', batches: seedBatches(snapshot) })),
        catchError(() => of<Seed>({ status: 'error', batches: [] })),
      ),
    { initialValue: { status: 'loading' as const, batches: [] } },
  );
  readonly status = computed(() => this.seed().status);
  population(cycle: string, draft?: InputBatch | null) {
    return crossPopulation(
      cycle,
      (['saeko', 'spai'] as const).flatMap((t) => {
        const b =
          draft?.tipo === t && draft.ciclo === cycle ? draft : this.version(t, cycle)?.batch;
        return b ? [b] : [];
      }),
    );
  }
  readonly storageWarning = signal('');
  private readonly storageKey = 'academia-inputs-demo-v1';
  private readonly overrides = signal<Readonly<Record<string, InputVersion>>>(this.restore());
  version(type: CycleInputType, cycle: string): InputVersion | null {
    const saved = this.overrides()[cycle + ':' + type];
    if (saved) return saved;
    const batch = this.seed().batches.find((b) => b.tipo === type && b.ciclo === cycle);
    return batch
      ? {
          batch,
          version: 1,
          filename: 'Conjunto ficticio precargado',
          activatedAt: '2026-11-06T18:00:00-05:00',
        }
      : null;
  }
  catalogAt(cycle: string, version: number): InputVersion | null {
    const current = this.version('catalogo', cycle);
    const entry =
      current?.version === version ? current : this.overrides()[cycle + ':catalogo@' + version];
    return entry ? structuredClone(entry) : null;
  }
  /** Revalidación y reemplazo atómico del tipo/ciclo. */
  activate(
    type: CycleInputType,
    cycle: string,
    text: string,
    filename: string,
    closures: readonly CurriculumClosure[] = [],
  ): string | null {
    if (this.nav.profile() !== 'sistemas')
      return 'Solo el perfil simulado de Sistemas puede activar insumos.';
    const checked = validateInput(text, type, cycle);
    if (!checked.batch) return 'Carga inválida. Se conserva la versión vigente.';
    const current = this.version(type, cycle);
    if (checked.batch.tipo === 'catalogo' && current?.batch.tipo === 'catalogo') {
      const reason = replacementIssue(current.batch.filas, checked.batch.filas, cycle, closures);
      if (reason) return reason;
    }
    const version: InputVersion & { closures?: readonly CurriculumClosure[] } = {
      ...(closures.length ? { closures: structuredClone(closures) } : {}),
      batch: checked.batch,
      version: (current?.version ?? 0) + 1,
      filename,
      activatedAt: new Date().toISOString(),
    };
    const next = { ...this.overrides(), [cycle + ':' + type]: version };
    if (type === 'catalogo' && current)
      next[cycle + ':catalogo@' + current.version] = structuredClone(current);
    try {
      sessionStorage.setItem(this.storageKey, JSON.stringify(next));
    } catch {
      return 'No se pudo guardar la simulación en esta pestaña. Se conserva la versión anterior.';
    }
    this.overrides.set(next);
    return null;
  }
  private restore(): Record<string, InputVersion> {
    try {
      const raw: unknown = JSON.parse(sessionStorage.getItem(this.storageKey) ?? '{}');
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Formato');
      const restored: Record<string, InputVersion> = {};
      for (const cycle of CYCLES)
        for (const type of CYCLE_INPUT_TYPES) {
          const key = cycle.value + ':' + type;
          const entries = raw as Record<string, unknown>;
          const archive =
            type === 'catalogo'
              ? Object.keys(entries)
                  .filter(
                    (k) => k.startsWith(key + '@') && /^[1-9]\d*$/.test(k.slice(key.length + 1)),
                  )
                  .sort((a, b) => Number(a.split('@')[1]) - Number(b.split('@')[1]))
              : [];
          let previous: InputVersion | undefined;
          for (const slot of [...archive, key]) {
            if (entries[slot] === undefined && !previous) continue;
            try {
              const v = entries[slot] as Record<string, unknown>;
              const valid = validateInput(JSON.stringify(v['batch']), type, cycle.value);
              const number = v['version'];
              if (
                !valid.batch ||
                typeof number !== 'number' ||
                !Number.isSafeInteger(number) ||
                number < 1 ||
                (slot !== key && slot !== key + '@' + number) ||
                typeof v['filename'] !== 'string' ||
                typeof v['activatedAt'] !== 'string'
              )
                throw Error();
              const proofs = v['closures'] ?? [];
              if (!Array.isArray(proofs)) throw Error();
              if (
                previous?.batch.tipo === 'catalogo' &&
                valid.batch.tipo === 'catalogo' &&
                (number !== previous.version + 1 ||
                  replacementIssue(previous.batch.filas, valid.batch.filas, cycle.value, proofs))
              )
                throw Error();
              const item = {
                batch: valid.batch,
                version: number,
                filename: v['filename'],
                activatedAt: v['activatedAt'],
                ...(proofs.length ? { closures: proofs } : {}),
              };
              restored[slot] = item;
              previous = item;
            } catch {
              this.storageWarning.set(
                'No se pudo recuperar una edición. Revisa la última versión válida disponible.',
              );
              break;
            }
          }
          if (previous) restored[key] = previous;
        }
      return restored;
    } catch {
      this.storageWarning.set(
        'No se pudo recuperar una simulación guardada. Se muestra el conjunto ficticio inicial.',
      );
      return {};
    }
  }
}
