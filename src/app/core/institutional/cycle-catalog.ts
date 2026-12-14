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
  async refresh(signal: AbortSignal) {
    const response = await fetch('/api/perfil', {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal,
    });
    if (!response.ok) throw Error('No se pudieron recuperar los ciclos.');
    const profile: { cycles: CycleOption[] } = await response.json();
    if (!signal.aborted) this.enabled.set(profile.cycles);
  }
}

// A period can close while its tab is open. Re-enter through the gateway to show the recovery link.
export async function academicFetch(cycle: string, url: string, options: RequestInit) {
  const route = location.href;
  const result = await fetch(url, options);
  if (result.status === 410 && route === location.href && !options.signal?.aborted) {
    const target = new URL(route);
    target.searchParams.set('periodo', cycle);
    location.replace(target.href);
  }
  return result;
}
