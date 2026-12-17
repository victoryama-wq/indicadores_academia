import { validateCurriculum } from './curriculum';
import {
  ACTIVITY_TYPES,
  CYCLES,
  InputBatch,
  InputType,
  CycleInputType,
  MODALITIES,
  Validation,
} from './report-models';
import {
  CALENDAR_BLOCKS,
  calendarEdition,
  balanced,
  type CalendarEdition,
} from './calendar-schedule';
import { validatePopulation } from './population-import';

const common = ['ciclo', 'cursoId'];
const fields: Record<InputType, readonly string[]> = {
  saeko: [],
  calendario: [
    ...common,
    'asignatura',
    'grupoId',
    'grupo',
    'carreraId',
    'carrera',
    'modalidad',
    'docenteId',
    'docente',
    'actividadId',
    'actividad',
    'tipo',
    'unidad',
    'apertura',
    'entrega',
    'corte',
    'recordarmeCalificar',
    'propedeutico',
    'pesoTarea',
    'pesoIntegradora',
    'pesoForo',
    'pesoExamen',
  ],
  spai: [...common, 'estudianteId', 'estudiante', 'matricula'],
  bajas: [...common, 'estudianteId', 'fechaBaja'],
  calificaciones: [
    ...common,
    'actividadId',
    'estudianteId',
    'entregaEn',
    'calificacion',
    'calificadaEn',
  ],
};
const nullable = new Set([
  'apertura',
  'entrega',
  'corte',
  'recordarmeCalificar',
  'pesoTarea',
  'pesoIntegradora',
  'pesoForo',
  'pesoExamen',
  'entregaEn',
  'calificacion',
  'calificadaEn',
]);
const dates = new Set([
  'apertura',
  'entrega',
  'corte',
  'recordarmeCalificar',
  'fechaBaja',
  'entregaEn',
  'calificadaEn',
]);
function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
/** ISO con zona y fecha real, no se aceptan las normalizaciones de 30 de febrero de Date.parse. */
export function validDate(value: unknown): value is string {
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(Z|[+-]\d{2}:\d{2})$/.test(value)
  )
    return false;
  const day = value.slice(0, 10);
  if (
    Number(value.slice(11, 13)) > 23 ||
    Number(value.slice(14, 16)) > 59 ||
    Number(value.slice(17, 19)) > 59
  )
    return false;
  try {
    return Number.isFinite(Date.parse(value)) && new Date(day).toISOString().slice(0, 10) === day;
  } catch {
    return false;
  }
}
export function validateInput(
  text: string,
  type: CycleInputType,
  cycle: string,
  edition?: CalendarEdition,
): Validation {
  const result: Validation = { batch: null, errors: [], rowCount: 0, preview: [] };
  const reject = (fila: number, motivo: string) => result.errors.push({ fila, motivo });
  let raw: unknown;
  try {
    raw = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    reject(0, 'JSON inválido. Usa una plantilla ficticia UTF-8.');
    return result;
  }
  if (!object(raw)) {
    reject(0, 'Se requiere un objeto con schemaVersion, tipo, ciclo y filas.');
    return result;
  }
  if (raw['schemaVersion'] !== 1) reject(0, 'schemaVersion debe ser 1.');
  if (raw['tipo'] !== type)
    reject(0, 'El tipo del archivo no coincide con el insumo seleccionado.');
  const period = calendarEdition(cycle, edition);
  const validPeriod =
    period &&
    validDate(period.from) &&
    validDate(period.until) &&
    Date.parse(period.from) < Date.parse(period.until);
  if (edition && (!validPeriod || !['calendario', 'catalogo'].includes(type)))
    reject(0, 'Configuración de ciclo inválida.');
  if (raw['ciclo'] !== cycle || (!CYCLES.some((c) => c.value === cycle) && !edition))
    reject(0, 'El ciclo del archivo no coincide con el ciclo seleccionado.');
  if (!Array.isArray(raw['filas'])) {
    reject(0, 'filas debe ser una lista.');
    return result;
  }
  const rows: unknown[] = raw['filas'];
  if (type === 'catalogo' || type === 'saeko') {
    const allowed = ['schemaVersion', 'tipo', 'ciclo', 'filas'];
    if (type === 'saeko') allowed.push('fechaCorte');
    if (Object.keys(raw).some((k) => !allowed.includes(k))) {
      reject(0, 'El archivo contiene campos no admitidos. Usa la plantilla ficticia.');
      return result;
    }
  }
  if (type === 'catalogo') return validateCurriculum(rows, cycle, result, validDate);
  if (type === 'saeko' || (type === 'spai' && Object.hasOwn(raw, 'imparticiones')))
    return validatePopulation(raw, type, cycle, result);
  if (type === 'calendario' && (edition || Object.hasOwn(raw, 'edicion'))) {
    const bound = raw['edicion'];
    if (
      !edition ||
      !object(bound) ||
      Object.keys(bound).length !== 4 ||
      bound['cycle'] !== edition.cycle ||
      bound['version'] !== edition.version ||
      bound['from'] !== edition.from ||
      bound['until'] !== edition.until
    )
      reject(0, 'El calendario no corresponde a la edición autorizada.');
  }
  if (Object.hasOwn(raw, 'programacion')) {
    if (type !== 'calendario' || !validPeriod || (!edition && cycle !== 'p02') || rows.length) {
      reject(
        0,
        'La programación XLSX requiere un ciclo habilitado sin filas de cursos vinculados.',
      );
      return result;
    }
    const schedule: unknown = raw['programacion'];
    if (!Array.isArray(schedule) || !schedule.length || schedule.length > 5000) {
      reject(0, 'Programación inválida: se requieren entre 1 y 5000 actividades.');
      return result;
    }
    const seen = new Set<string>();
    const blocks = new Set<string>();
    result.rowCount = schedule.length;
    for (const [index, entry] of schedule.entries()) {
      if (!object(entry)) {
        reject(index + 1, 'Actividad de programación inválida.');
        continue;
      }
      const r = entry;
      const fila =
        typeof r['fila'] === 'number' && Number.isInteger(r['fila']) && r['fila'] > 0
          ? r['fila']
          : index + 1;
      const hoja = typeof r['hoja'] === 'string' ? r['hoja'] : 'Archivo';
      const error = (motivo: string) => result.errors.push({ hoja, fila, motivo });
      const fields = [
        'hoja',
        'fila',
        'bloque',
        'unidad',
        'actividad',
        'tipo',
        'parcial',
        'ponderacion',
        'apertura',
        'entrega',
        'corte',
        'recordatorio',
      ];
      if (
        fields.some((k) => !Object.hasOwn(r, k)) ||
        Object.keys(r).some((k) => !fields.includes(k))
      )
        error('Campos de programación ausentes o desconocidos.');
      for (const key of ['hoja', 'bloque', 'unidad', 'actividad', 'tipo'])
        if (typeof r[key] !== 'string' || !r[key].trim() || r[key].length > 180)
          error(`${key}: texto inválido.`);
      if (r['fila'] !== fila) error('Fila de origen inválida.');
      if (!Object.hasOwn(CALENDAR_BLOCKS, String(r['bloque'])))
        error('Bloque de calendario desconocido.');
      blocks.add(String(r['bloque']));
      if (!/^u0[1-7]$/.test(String(r['unidad']))) error('Unidad no reconocida (1 a 7).');
      if (!['integradora', 'foro', 'examen'].includes(String(r['tipo'])))
        error('Tipo de actividad no reconocido.');
      if (
        typeof r['ponderacion'] !== 'number' ||
        !Number.isFinite(r['ponderacion']) ||
        r['ponderacion'] < 0 ||
        r['ponderacion'] > 100
      )
        error('Ponderación inválida.');
      for (const key of ['parcial', 'recordatorio'])
        if (r[key] !== null && (typeof r[key] !== 'string' || r[key].length > 180))
          error(`${key}: texto inválido.`);
      if (
        r['bloque'] === 'escolarizada' &&
        !/^PARCIAL [1-3]\s*\|\s*\d+(\.\d+)?%$/.test(String(r['parcial']))
      )
        error('Parcial inválido.');
      for (const key of ['apertura', 'entrega', 'corte']) {
        if (key === 'entrega' && r['bloque'] !== 'escolarizada') {
          if (r[key] !== null)
            error(
              'En Ejecutiva, Virtual y Posgrados se usa corte como cierre, sin entrega separada.',
            );
          continue;
        }
        if (!validDate(r[key])) error(`${key}: fecha inválida.`);
        else if (
          Date.parse(r[key]) < Date.parse(period.from) ||
          Date.parse(r[key]) >= Date.parse(period.until)
        )
          error(`${key}: fuera del intervalo del ciclo ${period.cycle}.`);
      }
      for (const [a, b] of [
        ['apertura', 'corte'],
        ['apertura', 'entrega'],
        ['entrega', 'corte'],
      ])
        if (validDate(r[a]) && validDate(r[b]) && Date.parse(r[a]) > Date.parse(r[b]))
          error(`${a} debe ser anterior o igual a ${b}.`);
      const key = JSON.stringify([r['bloque'], r['unidad'], r['tipo']]);
      if (seen.has(key)) error('Actividad duplicada dentro del bloque y unidad.');
      seen.add(key);
      result.preview.push({
        hoja,
        fila,
        resumen: `${CALENDAR_BLOCKS[r['bloque'] as keyof typeof CALENDAR_BLOCKS]} · ${r['unidad']} · ${r['actividad']} · Apertura ${r['apertura']} · Entrega ${r['entrega'] ?? 'No aplica'} · Corte ${r['corte']}`,
      });
    }
    for (const b of Object.keys(CALENDAR_BLOCKS))
      if (!blocks.has(b))
        reject(
          0,
          `Programación sin actividades en ${CALENDAR_BLOCKS[b as keyof typeof CALENDAR_BLOCKS]}.`,
        );
    for (const b of blocks)
      for (let unit = 1; unit <= 7; unit++)
        for (const type of ['integradora', 'foro', 'examen'])
          if (!seen.has(JSON.stringify([b, 'u0' + unit, type])))
            reject(
              0,
              `Falta ${type}, unidad ${unit}, bloque ${CALENDAR_BLOCKS[b as keyof typeof CALENDAR_BLOCKS]}.`,
            );
    if (edition && !result.errors.length) {
      const checked = raw as unknown as Extract<InputBatch, { tipo: 'calendario' }>;
      for (const block of blocks) {
        if (!balanced(checked.programacion!.filter((row) => row.bloque === block)))
          reject(0, 'Ponderaciones incompatibles en ' + block);
      }
    }
    if (!result.errors.length) result.batch = raw as unknown as InputBatch;
    return result;
  }
  result.rowCount = rows.length;
  if (rows.length > 5000) {
    reject(0, 'Límite de demostración: 5000 filas.');
    return result;
  }
  if (!rows.length && type !== 'bajas') reject(0, 'El archivo debe contener al menos una fila.');
  const keys = new Set<string>();
  const courses = new Map<string, string>();
  const identities = new Map<string, string>();
  rows.forEach((row, i) => {
    const n = i + 1;
    if (!object(row)) {
      reject(n, 'La fila debe ser un objeto.');
      return;
    }
    result.preview.push({
      fila: n,
      resumen: [row['cursoId'], row['actividadId'], row['estudianteId'], row['actividad']]
        .filter((v) => typeof v === 'string')
        .join(' · '),
    });
    for (const key of fields[type]) {
      const value = row[key];
      if (!Object.hasOwn(row, key)) {
        reject(n, `Falta el campo obligatorio ${key}.`);
        continue;
      }
      if (value === null && nullable.has(key)) continue;
      if (key === 'propedeutico') {
        if (typeof value !== 'boolean') reject(n, 'propedeutico debe ser booleano.');
      } else if (key.startsWith('peso') || key === 'calificacion') {
        if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 100)
          reject(n, `${key} debe estar entre 0 y 100 o ser null.`);
      } else if (typeof value !== 'string' || !value.trim() || value.length > 180)
        reject(n, `${key} requiere texto no vacío (máximo 180 caracteres).`);
      else if (dates.has(key) && !validDate(value))
        reject(n, `${key}: fecha ISO inválida; incluye hora y zona.`);
      else if ((key.endsWith('Id') || key === 'ciclo') && !/^[a-zA-Z0-9_-]+$/.test(value))
        reject(n, `${key}: usa un identificador sin espacios.`);
    }
    for (const key of Object.keys(row))
      if (key === 'cursoCompleto' && type === 'calendario') {
        if (typeof row[key] !== 'boolean') reject(n, 'cursoCompleto debe ser booleano.');
      } else if (type === 'calificaciones' && (key === 'fechaEfectiva' || key === 'borradorEn')) {
        if (!validDate(row[key])) reject(n, 'Se requiere fecha ISO con hora y zona: ' + key);
      } else if (!fields[type].includes(key)) reject(n, 'Campo no reconocido: ' + key + '.');
    if (row['ciclo'] !== cycle) reject(n, 'La fila pertenece a otro ciclo.');
    for (const field of dates)
      if (validDate(row[field])) {
        const timestamp = Date.parse(row[field]);
        if (!period || timestamp < Date.parse(period.from) || timestamp >= Date.parse(period.until))
          reject(n, `${field}: fecha fuera del intervalo ficticio del ciclo.`);
      }
    const key = JSON.stringify(
      type === 'calendario'
        ? [row['cursoId'], row['actividadId']]
        : type === 'calificaciones'
          ? [row['cursoId'], row['actividadId'], row['estudianteId']]
          : [row['cursoId'], row['estudianteId']],
    );
    if (keys.has(key)) reject(n, 'Registro duplicado dentro del archivo.');
    keys.add(key);
    const ordered = (a: string, b: string) => {
      if (validDate(row[a]) && validDate(row[b]) && Date.parse(row[a]) > Date.parse(row[b]))
        reject(n, `${a} debe ser anterior o igual a ${b}.`);
    };
    if (type === 'calendario') {
      if (!ACTIVITY_TYPES.some((t) => t === row['tipo']))
        reject(n, 'Tipo de actividad no reconocido.');
      if (!MODALITIES.some((m) => m === row['modalidad'])) reject(n, 'Modalidad no reconocida.');
      if (!['u01', 'u02'].includes(String(row['unidad'])))
        reject(n, 'Unidad no reconocida (u01 o u02).');
      ordered('apertura', 'corte');
      ordered('apertura', 'entrega');
      ordered('entrega', 'corte');
      const weights = ['pesoTarea', 'pesoIntegradora', 'pesoForo', 'pesoExamen'].map((k) => row[k]);
      if (
        !weights.every((v) => v === null) &&
        (!weights.every((v) => typeof v === 'number') ||
          Math.abs(
            weights.reduce<number>((sum, v) => sum + (typeof v === 'number' ? v : 0), 0) - 100,
          ) > 0.001)
      )
        reject(n, 'La ponderación del curso debe sumar 100%, o usar null en sus cuatro pesos.');
      const course = String(row['cursoId']);
      const signature = JSON.stringify(
        [
          'asignatura',
          'grupoId',
          'grupo',
          'carreraId',
          'carrera',
          'modalidad',
          'docenteId',
          'docente',
          'propedeutico',
          ...['pesoTarea', 'pesoIntegradora', 'pesoForo', 'pesoExamen'],
        ].map((k) => row[k]),
      );
      if (courses.has(course) && courses.get(course) !== signature)
        reject(n, 'El curso tiene datos o ponderaciones contradictorios.');
      courses.set(course, signature);
      for (const [id, data] of [
        [
          'grupo:' + row['grupoId'],
          JSON.stringify([row['grupo'], row['carreraId'], row['carrera'], row['modalidad']]),
        ],
        ['docente:' + row['docenteId'], String(row['docente'])],
        ['carrera:' + row['carreraId'], String(row['carrera'])],
      ]) {
        if (identities.has(id) && identities.get(id) !== data)
          reject(n, 'Identificador de catálogo con datos contradictorios.');
        identities.set(id, data);
      }
    }
    if (type === 'spai') {
      const identity = String(row['estudianteId']);
      const data = JSON.stringify([row['estudiante'], row['matricula']]);
      if (identities.has(identity) && identities.get(identity) !== data)
        reject(n, 'Estudiante con nombre o matrícula contradictorios.');
      identities.set(identity, data);
      const registration = 'matricula:' + row['matricula'];
      if (identities.has(registration) && identities.get(registration) !== identity)
        reject(n, 'Matrícula asociada a más de un estudiante.');
      identities.set(registration, identity);
    }
    if (type === 'calificaciones') {
      ordered('entregaEn', 'calificadaEn');
      if (
        row['calificacion'] !== null &&
        (row['entregaEn'] === null || row['calificadaEn'] === null)
      )
        reject(n, 'Una calificación requiere entregaEn y calificadaEn.');
      if (row['calificacion'] === null && row['calificadaEn'] !== null)
        reject(n, 'Sin calificación, calificadaEn debe ser null.');
    }
  });
  // La conversión ocurre solamente después de validar exhaustivamente la estructura y cada campo.
  if (!result.errors.length) result.batch = raw as unknown as InputBatch;
  return result;
}
