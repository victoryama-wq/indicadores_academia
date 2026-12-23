import type { CutAuthority } from './calendar-integrity';
import { inScope, laboratoryReport, type CourseEvidence, type LabScope } from './indicators';
import { configurationReport, type ConfigurationSource } from './configuration-report';

// Ensayo de una proyección ya materializada. El almacenamiento real continúa en M10.3c.
// Cada autorización es una decisión actual de servidor sobre el ID histórico.
export function reviewCut(
  id: string,
  at: string,
  sources: CourseEvidence[],
  histories: ConfigurationSource[],
  authority: CutAuthority,
  access: (cutId: string) => LabScope | null,
) {
  const scope = structuredClone(access(id));
  const generation = authority();
  if (!id.trim() || !generation || !scope || sources.some((s) => s.input.at !== at))
    throw Error('Corte no autorizado');
  const fingerprint = JSON.stringify(scope);
  const report = laboratoryReport(sources, scope, authority);
  if (!report.summary) throw Error('Resultado incompleto');
  const setup = histories.length
    ? configurationReport(histories, () => scope, authority, at)
    : null;
  if (setup) {
    const expected = report.byActivity.map((a) => a.key).sort();
    const observed = setup.rows.map((r) => r.courseId + '/' + r.cmid).sort();
    if (JSON.stringify(expected) !== JSON.stringify(observed))
      throw Error('Inventarios incompatibles');
  }
  const check = () => {
    if (JSON.stringify(access(id)) !== fingerprint)
      throw Error('Acceso histórico fuera del ámbito');
  };
  const rules = [
    ...new Set(
      sources
        .filter((s) => inScope(s.input, scope))
        .map((s) => s.input.population?.rule ?? 'plan-v1'),
    ),
  ];
  const saved = structuredClone({ id, at, generation, rules, report, setup });
  check();
  if (authority() !== generation) throw Error('Corte sustituido');
  return () => {
    check();
    return structuredClone(saved);
  };
}
