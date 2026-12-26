import { TestBed } from '@angular/core/testing';
import { NEVER } from 'rxjs';
import { ACADEMIC_DATA } from '../models';
import { NavigationContext } from '../navigation-context';
import { CycleInputStore } from './cycle-input-store';
import { CURRICULUM_COLUMNS, type CurriculumRow, replacementIssue } from './curriculum';
import { parseCurriculum } from './curriculum-xlsx';
import { validateInput } from './input-validation';
import { populationSample } from './population-fixtures';
import { academicReference } from './saeko-reference';

const row: CurriculumRow = {
  VERSION: 'DEMO-1',
  VIGENTE_DESDE: '2026-12-01T00:00:00-05:00',
  VIGENTE_HASTA: null,
  PROGRAMA: 'DEMO-A',
  PLAN: '01',
  ID_MATERIA: 'ID-01',
  CLAVE_VIGENTE: '007',
  CLAVES_ANTERIORES: '003;005',
  ASIGNATURA: 'Curso ficticio',
  AREA: 'GENERICA',
  ESTADO: 'PENDIENTE',
  COMPARTIDA: 'NO',
  MEDIDA: 'UNIDAD',
  TOTAL: 7,
  DESARROLLADAS: 0,
  HOJA_ORIGEN: 'Origen',
  FILA_ORIGEN: 2,
};
const parse = (...rows: unknown[]) =>
  validateInput(
    JSON.stringify({ schemaVersion: 1, ciclo: 'p02', tipo: 'catalogo', filas: rows }),
    'catalogo',
    'p02',
  );
describe('Catálogo curricular de demostración', () => {
  it('preserva clave textual, origen, nulo y cero y no agrupa por nombre ni por clave', () => {
    const second = {
      ...row,
      ID_MATERIA: 'ID-02',
      PLAN: '02',
      TOTAL: null,
      DESARROLLADAS: null,
      MEDIDA: 'SESION',
      FILA_ORIGEN: 3,
    };
    const both = [row, second];
    const sheet = {
      sheet: 'Asignaturas',
      data: [[...CURRICULUM_COLUMNS], ...both.map((r) => CURRICULUM_COLUMNS.map((c) => r[c]))],
    };
    expect(parseCurriculum([sheet], 'p02').batch?.filas).toEqual(both);
    expect(parseCurriculum([sheet, sheet], 'p02').batch).toBeNull();
    expect(parseCurriculum([{ ...sheet, sheet: 'Otro' }], 'p02').batch).toBeNull();
    sheet.data[0].reverse();
    expect(parseCurriculum([sheet], 'p02').batch).toBeNull();
  });
  it('exige pertenencias acreditadas para compartir ID', () => {
    const common = { ...row, COMPARTIDA: 'SI' };
    const other = { ...common, PROGRAMA: 'DEMO-B', CLAVE_VIGENTE: 'B07' };
    expect(parse(common).batch).toBeNull();
    expect(parse(row, other).batch).toBeNull();
    expect(parse(common, other).batch?.filas).toHaveLength(2);
  });
  it('marca todo el solapamiento en ambos órdenes y admite intervalos contiguos', () => {
    const later = { ...row, ID_MATERIA: 'ID-02', VIGENTE_DESDE: '2027-01-01T05:00:00Z' };
    for (const pair of [
      [row, later],
      [later, row],
    ])
      expect(parse(...pair).errors.map((e) => e.fila)).toEqual([2, 3]);
    expect(parse(row, { ...row, CLAVE_VIGENTE: '009' }).batch).toBeNull();
    expect(parse({ ...row, VIGENTE_HASTA: '2027-01-01T00:00:00-05:00' }, later).errors).toEqual([]);
  });
  it('bloquea versiones mixtas, ediciones antiguas y reemplazos incompletos', () => {
    const next = { ...row, VERSION: 'DEMO-2' };
    expect(parse(next, { ...row, ID_MATERIA: 'ID-02', PLAN: '02' }).batch).toBeNull();
    expect(replacementIssue([row], [next])).toBeNull();
    expect(replacementIssue([row], [{ ...next, PLAN: '03' }])).toContain('Faltan');
    expect(replacementIssue([next], [row])).toContain('posterior');
    expect(replacementIssue([row], [row])).toContain('posterior');
  });
  it.each([
    { VERSION: 'DI-1' },
    { PROGRAMA: 'A' },
    { FILA_ORIGEN: 0 },
    { PLAN: null },
    { PLAN: 'POR_CONFIRMAR' },
    { ID_MATERIA: '' },
    { CLAVE_VIGENTE: 7 },
    { CLAVES_ANTERIORES: '007' },
    { CLAVES_ANTERIORES: '001;001' },
    { VIGENTE_DESDE: '2027-02-30T00:00:00Z' },
    { VIGENTE_HASTA: row.VIGENTE_DESDE },
    { ESTADO: 'POR_CONFIRMAR' },
    { AREA: 'otro' },
    { DESARROLLADAS: 8 },
    { TOTAL: -1 },
    { MEDIDA: 'DIA' },
    { HOJA_ORIGEN: '' },
    { extra: true },
  ])('no rellena ni convierte %j', (bad) => {
    expect(parse({ ...row, ...bad }).batch).toBeNull();
  });
});
describe('Límite de referencia estudiantil', () => {
  it('preserva ceros y grupo base, sin tratar la referencia como una cuenta', () => {
    const pair = { username: '000123', cohort1: '27-2 DEMO' };
    expect(academicReference(pair)).toEqual({ matricula: '000123', grupoBase: '27-2 DEMO' });
    expect(academicReference({ ...pair, username: 123 })).toBeNull();
    expect(academicReference({ ...pair, cohort1: '' })).toBeNull();
    const extra = Object.defineProperty({ ...pair }, 'password', {
      enumerable: true,
      get() {
        throw Error('No debe acceder al campo');
      },
    });
    expect(academicReference(extra)).toBeNull();
  });
  it('no conserva claves extra en la simulación restaurada ni en errores', () => {
    const batch = populationSample('saeko', 'p02');
    for (const value of [
      { ...batch, extra: 'no-volcar' },
      { ...batch, filas: [{ ...batch.filas[0], extra: 'no-volcar' }] },
    ]) {
      const result = validateInput(JSON.stringify(value), 'saeko', 'p02');
      expect(result.batch).toBeNull();
      expect(JSON.stringify(result)).not.toContain('no-volcar');
    }
  });
});

describe('Conservación de vigencias por edición', () => {
  const next = { ...row, VERSION: 'DEMO-2' };
  const end = '2027-02-01T00:00:00Z';
  const later = '2027-02-01T00:00:01Z';
  it('rechaza inicio tardío, hueco interno de un segundo y recorte final sin aval', () => {
    expect(replacementIssue([row], [{ ...next, VIGENTE_DESDE: end }])).toBeTruthy();
    expect(
      replacementIssue(
        [row],
        [
          { ...next, VIGENTE_HASTA: end },
          { ...next, VIGENTE_DESDE: later },
        ],
      ),
    ).toBeTruthy();
    expect(replacementIssue([row], [{ ...next, VIGENTE_HASTA: end }])).toBeTruthy();
  });
  it('admite tramos adyacentes en otra zona y conserva huecos preexistentes sin inventar continuidad', () => {
    const first = { ...next, VIGENTE_HASTA: end };
    expect(
      replacementIssue([row], [{ ...next, VIGENTE_DESDE: '2027-01-31T19:00:00-05:00' }, first]),
    ).toBeNull();
    const last = { ...next, VIGENTE_DESDE: later };
    expect(
      replacementIssue(
        [
          { ...row, VIGENTE_HASTA: end },
          { ...row, VIGENTE_DESDE: later },
        ],
        [first, last],
      ),
    ).toBeNull();
  });
});
it('solo recorta el final por constancia de ciclo, edición y pertenencia exactos', () => {
  const until = '2027-01-20T00:00:00Z';
  const next = { ...row, VERSION: 'DEMO-2', VIGENTE_HASTA: until };
  const proof = {
    cycle: 'p02',
    fromEdition: row.VERSION,
    toEdition: next.VERSION,
    program: row.PROGRAMA,
    plan: row.PLAN,
    subject: row.ID_MATERIA,
    until,
    reference: 'acta ficticia',
  };
  expect(replacementIssue([row], [next], 'p02', [proof])).toBeNull();
  for (const change of [
    { reference: '' },
    { subject: 'otro' },
    { cycle: 'p01' },
    { fromEdition: 'DEMO-8' },
    { until: '2027-02-01T00:00:00Z' },
  ])
    expect(replacementIssue([row], [next], 'p02', [{ ...proof, ...change }])).toBeTruthy();
  expect(
    replacementIssue([row], [{ ...next, VIGENTE_DESDE: '2027-01-10T00:00:00Z' }], 'p02', [proof]),
  ).toBeTruthy();
});
it('recupera la edición del corte sin perder la vigente al recargar o fallar el reemplazo', () => {
  sessionStorage.clear();
  TestBed.configureTestingModule({
    providers: [
      { provide: ACADEMIC_DATA, useValue: { query: () => NEVER } },
      { provide: NavigationContext, useValue: { profile: () => 'sistemas' } },
    ],
  });
  const store = TestBed.inject(CycleInputStore);
  const save = (r: CurriculumRow) =>
    store.activate('catalogo', 'p02', JSON.stringify(parse(r).batch), 'demo.xlsx');
  expect(save(row)).toBeNull();
  const first = store.catalogAt('p02', 1);
  const next = { ...row, VERSION: 'DEMO-2', ESTADO: 'DESARROLLADA' as const, DESARROLLADAS: 7 };
  expect(save({ ...next, VIGENTE_DESDE: '2027-02-01T00:00:00Z' })).toContain('intervalo');
  expect(store.version('catalogo', 'p02')).toEqual(first);
  expect(save(next)).toBeNull();
  const restore = () => TestBed.runInInjectionContext(() => new CycleInputStore());
  const saved = restore();
  expect(saved.catalogAt('p02', 1)).toEqual(first);
  expect(saved.version('catalogo', 'p02')?.version).toBe(2);
  expect(saved.catalogAt('p01', 1)).toBeNull();
  const key = 'academia-inputs-demo-v1';
  const state = JSON.parse(sessionStorage.getItem(key)!);
  state['p02:catalogo'].batch.filas[0].VIGENTE_DESDE = '2027-01-01T00:00:00Z';
  sessionStorage.setItem(key, JSON.stringify(state));
  const fallback = restore();
  expect(fallback.version('catalogo', 'p02')).toEqual(first);
  expect(fallback.storageWarning()).toBeTruthy();
  sessionStorage.clear();
});

it('acepta una axiomática sin expandir y rechaza identidad profesionalizante entre carreras', () => {
  expect(parse({ ...row, AREA: 'AXIOMATICA' }).batch?.filas).toHaveLength(1);
  const pro = { ...row, AREA: 'PROFESIONALIZANTE', COMPARTIDA: 'SI' };
  expect(parse(pro, { ...pro, PROGRAMA: 'DEMO-B' }).errors.map((e) => e.fila)).toEqual([2, 3]);
});
