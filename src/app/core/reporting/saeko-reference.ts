import { registration } from './population';

// Contrato de la proyección ya depurada. No es un formato de aprovisionamiento.
export interface AcademicReference {
  readonly matricula: string;
  readonly grupoBase: string;
}

export function academicReference(row: unknown): AcademicReference | null {
  if (!row || typeof row !== 'object' || Array.isArray(row)) return null;
  const keys = Object.keys(row);
  if (keys.length !== 2 || !keys.includes('username') || !keys.includes('cohort1')) return null;
  const { username, cohort1 } = row as Record<string, unknown>;
  if (
    typeof username !== 'string' ||
    typeof cohort1 !== 'string' ||
    !username.trim() ||
    !cohort1.trim()
  )
    return null;
  return { matricula: registration(username), grupoBase: cohort1.trim() };
}
