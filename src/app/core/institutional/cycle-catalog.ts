import { computed, inject, Injectable, InjectionToken, signal } from '@angular/core';
export interface CycleOption {
  id: string;
  name: string;
}
export const ENABLED_CYCLES = new InjectionToken<CycleOption[]>('Ciclos habilitados');
@Injectable({ providedIn: 'root' })
export class CycleCatalog {
  readonly enabled = signal(inject(ENABLED_CYCLES, { optional: true }) ?? []);
  readonly current = computed(() => this.enabled()[0]?.id ?? '');
  readonly options = computed(() =>
    this.enabled().map((c) => ({
      value: c.id,
      label: c.name + (c.id === 'p01' ? ' · Ensayo' : ' · Operativo'),
    })),
  );
  name(id: string) {
    return this.enabled().find((c) => c.id === id)?.name ?? id;
  }
  async refresh() {
    const response = await fetch('/api/perfil', {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    if (!response.ok) throw Error('No se pudieron recuperar los ciclos.');
    this.enabled.set((await response.json()).cycles);
  }
}
