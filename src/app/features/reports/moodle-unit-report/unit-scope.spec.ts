import { convertToParamMap } from '@angular/router';
import { unitScope } from './unit-scope';

function scope(params: Record<string, string> = {}) {
  return unitScope(
    convertToParamMap(params),
    4377,
    ['tarea', 'foro', 'examen'],
    '14:21:07 · Cancún',
    { program: 'Demo', groups: ['27-1 DEMO A'], version: 1 },
  );
}
describe('Alcance de la lectura institucional', () => {
  it('presenta ciclo, asignatura y unidad validados como valores fijos', () => {
    const result = scope();
    expect(result.covered).toBe(true);
    expect(result.fields.find(f=>f.key === 'periodo')?.options.map(v=>v.value)).toEqual(['p02','p01']);
    for (const [key, value] of [

      ['carrera', 'Demo'],
      ['asignatura', '4377'],
      ['unidad', 'u01'],
    ]) {
      const field = result.fields.find((f) => f.key === key)!;
      expect(field.value).toBe(value);
      expect(field.options.length).toBe(1);
    }
    expect(scope({ tipoReal: 'tarea' }).type).toBe('tarea');
  });
  it('mantiene el ámbito del curso si falta el cruce y rechaza filtrar por una carrera no acreditada', () => {
    expect(unitScope(convertToParamMap({}), 4377, ['tarea'], 'Corte', null).covered).toBe(true);
    expect(
      unitScope(convertToParamMap({ carrera: 'Demo' }), 4377, ['tarea'], 'Corte', null).covered,
    ).toBe(false);
  });
  it('impide atribuir los totales del curso a una selección sin evidencia', () => {
    for (const [key, value] of Object.entries({
      periodo: 'p02',
      carrera: 'enf',
      modalidad: 'virtual',
      grupo: '27-1 DEMO A',
      docente: 'd01',
      asignatura: '4455',
      unidad: 'u02',
      tipo: 'otro',
      extemporaneas: 'extemporanea',
    })) {
      const result = scope({ [key]: value });
      expect(result.covered, key).toBe(false);
      expect(result.fields.find((f) => f.key === key)?.value).toBe(value);
    }
  });
});
