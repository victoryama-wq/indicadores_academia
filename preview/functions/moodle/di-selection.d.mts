type Level = 'licenciatura' | 'maestría' | 'especialidad';
export interface DiProof {
  cycle: string;
  version: string;
  reference: string;
  row: number;
  locator: string;
  materia: string;
  program: string;
  plan: string;
  academic: boolean;
  specialtyApproved?: boolean;
  regime: 'meturs' | 'anterior';
  level: Level;
  coordination?: string;
  reuse?: string;
  source: {
    level: Level;
    program: string;
    plan: string;
    key: string;
    title: string;
    sheet: string;
    row: number;
    subjectId: string;
    status: string | null;
  };
}
interface Offer {
  fila: number;
  materia: string;
  carrera: string;
  grupo: string;
}
export function curriculumDecision(
  row: Offer,
  proof: DiProof | undefined,
  cycle: string,
  version: string,
): string | null;
export function decisionFor(
  row: Offer & { numero?: string },
  proof: DiProof | undefined,
  cycle: string,
  version: string,
): string | null;
