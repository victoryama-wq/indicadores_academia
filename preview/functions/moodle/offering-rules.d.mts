export function fold(value: string): string;
export function canonical(value: string): string;
export function excluded(value: string): boolean;
export function excludedCourse(row: { grupo: string; carrera: string }): boolean;
export function declaredCycles(label: string): string[];
