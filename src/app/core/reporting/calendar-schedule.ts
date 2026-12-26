/** Programación general: no equivale a una impartición ni a una actividad Moodle vinculada. */
export const CALENDAR_BLOCKS = {
  escolarizada: 'Escolarizada',
  transversal1: 'Transversales · Módulo 1',
  transversal2: 'Transversales · Módulo 2',
  profesionalizante: 'Profesionalizantes · Módulos 1 y 2',
} as const;
export type CalendarBlock = keyof typeof CALENDAR_BLOCKS;
export interface CalendarScheduleRow {
  hoja: string;
  fila: number;
  bloque: CalendarBlock;
  unidad: string;
  actividad: string;
  tipo: 'integradora' | 'foro' | 'examen';
  parcial: string | null;
  ponderacion: number;
  apertura: string;
  entrega: string | null;
  corte: string;
  recordatorio: string | null;
}
export function scheduleModalities(block: CalendarBlock): string[] {
  return block === 'escolarizada' ? ['escolarizada'] : ['ejecutiva', 'virtual', 'posgrados'];
}

/** El llamador resuelve esta edición de confianza. El archivo no decide la ventana. */
export interface CalendarEdition {
  cycle: string;
  version: string;
  from: string;
  until: string;
}
const legacy: Record<string, CalendarEdition> = {
  p01: {
    cycle: '27-1',
    version: 'demo-1',
    from: '2026-09-01T00:00:00-05:00',
    until: '2027-01-01T00:00:00-05:00',
  },
  p02: {
    cycle: '27-2',
    version: 'demo-1',
    from: '2027-01-01T00:00:00-05:00',
    until: '2027-05-01T00:00:00-05:00',
  },
};
export function calendarEdition(key: string, explicit?: CalendarEdition) {
  const saved = Object.hasOwn(legacy, key) ? legacy[key] : undefined;
  if (!explicit) return saved ? { ...saved } : undefined;
  if (
    !/^\d{2}-[1-3]$/.test(explicit.cycle) ||
    explicit.cycle !== (saved?.cycle ?? key) ||
    typeof explicit.version !== 'string' ||
    !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$/.test(explicit.version)
  )
    return undefined;
  return explicit;
}
// Validar el bloque de origen antes de aplicar dispensas. No redistribuir el peso.
export function balanced(rows: CalendarScheduleRow[]) {
  const hundred = (n: number) => Math.abs(n - 100) < 1e-8;
  if (
    !rows.length ||
    rows.some(
      (row) =>
        row.bloque !== rows[0].bloque ||
        !Number.isFinite(row.ponderacion) ||
        row.ponderacion < 0 ||
        row.ponderacion > 100,
    )
  )
    return false;
  if (rows[0].bloque !== 'escolarizada')
    return hundred(rows.reduce((total, r) => total + r.ponderacion, 0));
  const groups = new Map<string, { weight: number; total: number }>();
  for (const row of rows) {
    const match = /^PARCIAL ([1-3])\s*\|\s*(\d+(?:\.\d+)?)%$/.exec(row.parcial ?? '');
    if (!match) return false;
    const [, id, value] = match;
    const weight = Number(value);
    const subtotal = groups.get(id) ?? { weight, total: 0 };
    if (weight !== subtotal.weight || weight > 100) return false;
    subtotal.total += row.ponderacion;
    groups.set(id, subtotal);
  }
  const parts = [...groups.values()];
  return (
    parts.length === 3 &&
    parts.every((p) => hundred(p.total)) &&
    hundred(parts.reduce((sum, p) => sum + p.weight, 0))
  );
}
