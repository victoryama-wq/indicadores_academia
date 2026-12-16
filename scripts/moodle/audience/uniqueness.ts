// Una clave ambigua no tiene un "primer" registro preferente.
export function duplicates<T>(values: readonly T[]) {
  const seen = new Set<T>();
  const repeated = new Set<T>();
  for (const value of values) {
    if (seen.has(value)) repeated.add(value);
    seen.add(value);
  }
  return repeated;
}
