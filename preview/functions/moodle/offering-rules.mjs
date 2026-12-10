export const fold = (s) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/\s+/g, ' ')
    .toUpperCase();
export const canonical = (s) =>
  fold(s)
    .replace(/\bCOMPUB\b/g, 'CONPUB')
    .replace(/\b27-\s+([12])\b/g, '27-$1');

export const excluded = (s) => /(?:^|\s)ING(?:-FCS)?(?:\s|$)/.test(s);
export const excludedCourse = (row) =>
  excluded(canonical(row.carrera)) || excluded(canonical(row.grupo));

// Unknown and conflicting cycles must not look like a group with no declared cycle.
export function declaredCycles(label) {
  return Array.from(fold(label).matchAll(/\b(?:20)?(\d{2})\s*-\s*(\d+)\b/g), ([, year, term]) =>
    year === '27' && /^0?[12]$/.test(term) ? 'p0' + Number(term) : year + '-' + Number(term),
  );
}
