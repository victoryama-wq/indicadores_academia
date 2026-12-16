import read from 'read-excel-file/universal';
import { CURRICULUM_COLUMNS } from './curriculum';
import { validateInput } from './input-validation';
import type { Validation } from './report-models';

export function parseCurriculum(
  sheets: { sheet: string; data: unknown[][] }[],
  cycle: string,
): Validation {
  const tab = sheets[0];
  if (
    sheets.length !== 1 ||
    tab.sheet !== 'Asignaturas' ||
    JSON.stringify(tab.data[0]) !== JSON.stringify(CURRICULUM_COLUMNS) ||
    tab.data.length > 5001 ||
    tab.data.some((row) => row.length > CURRICULUM_COLUMNS.length)
  ) {
    return {
      batch: null,
      rowCount: 0,
      preview: [],
      errors: [
        {
          fila: 1,
          motivo:
            'Usa una sola hoja Asignaturas con los 17 encabezados de la plantilla y hasta 5000 filas.',
        },
      ],
    };
  }
  const filas = tab.data
    .slice(1)
    .map((row) => Object.fromEntries(CURRICULUM_COLUMNS.map((key, i) => [key, row[i] ?? null])));
  return validateInput(
    JSON.stringify({ schemaVersion: 1, ciclo: cycle, tipo: 'catalogo', filas }),
    'catalogo',
    cycle,
  );
}
export async function readCurriculum(file: File, cycle: string): Promise<Validation> {
  try {
    return parseCurriculum(await read(await file.arrayBuffer(), { trim: false }), cycle);
  } catch {
    throw new Error('No se pudo leer el XLSX ficticio. Revisa el formato.');
  }
}
