import { signal } from '@angular/core';

// Una nueva versión del cruce invalida el corte compartido en esta pestaña.
export const cycleRevision = signal(0);

// Solo para lecturas en vivo. La navegación histórica usa su propia edición.
export const liveSelection = signal<{ cycle: string; revision: number; diStamp: string } | null>(
  null,
);

export async function currentSelection(url: URL) {
  const saved = liveSelection();
  if (
    !saved ||
    url.searchParams.get('corteId') ||
    url.searchParams.get('fechaReal') ||
    url.searchParams.get('periodo') !== saved.cycle ||
    url.searchParams.get('fuente') !== 'moodle'
  )
    return true;
  // Sin curso ni actividad, el gateway comprueba la edición y no invoca al lector.
  const response = await fetch('/api/sistemas/reportes/' + encodeURIComponent(saved.cycle), {
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  });
  if (!response.ok) return false;
  const current = await response.json();
  return (
    current.status === 'complete' &&
    saved.revision === current.revision &&
    saved.cycle === current.cycle &&
    saved.diStamp === current.diStamp
  );
}
