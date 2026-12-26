/// <reference types="node" />
import { createHash } from 'node:crypto';
import {
  calendarEdition,
  scheduleModalities,
} from '../../../src/app/core/reporting/calendar-schedule';
import { validDate } from '../../../src/app/core/reporting/input-validation';
import type { CourseInput, Located } from './discovery';

export interface CalendarReference {
  source: string;
  digest: string;
}
export interface CutAuthority {
  (): string | null;
  // Referencia independiente del lote. Solo la proporciona la autoridad del servidor.
  calendar?: (courseId: number) => CalendarReference | undefined;
}
const hash = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const ordered = (values: readonly unknown[]) => values.map((value) => JSON.stringify(value)).sort();
const instant = (s: string | null) => (s === null ? null : new Date(s).toISOString());

// Solo sobre lotes ya validados. El hash común permite contrastar cursos de modalidades
// distintas. El específico impide trasladar dispensas o plazos de un curso a otro.
export function calendarIdentity(input: CourseInput, source: string, generation: string) {
  const edition = calendarEdition(input.cycle, input.calendarEdition);
  if (
    !edition ||
    !input.calendar.programacion ||
    input.link.state !== 'confirmada' ||
    !source.trim() ||
    !generation.trim()
  )
    throw Error('Referencia incompleta');
  const rows = input.calendar.programacion.map((r) => [
    r.bloque,
    scheduleModalities(r.bloque),
    r.unidad,
    r.tipo,
    r.actividad.normalize('NFC'),
    r.parcial,
    r.ponderacion,
    instant(r.apertura),
    instant(r.entrega),
    instant(r.corte),
    r.recordatorio,
  ]);
  const common = hash([
    'calendario/1',
    source,
    generation,
    input.cycle,
    edition.cycle,
    edition.version,
    instant(edition.from),
    instant(edition.until),
    !!input.calendarEdition,
    ordered(rows),
  ]);
  const exemptions = (input.qualification.exemptions ?? []).map((e) => [
    e.unit,
    e.type,
    e.reference,
  ]);
  const deadlines = Object.entries(input.gradingDeadlines ?? {}).map(([cmid, until]) => {
    if (!validDate(until) || !/^[1-9]\d*$/.test(cmid)) throw Error('Plazo inválido');
    return [cmid, instant(until)];
  });
  const extensions = Object.entries(input.extensions ?? {}).map(([cmid, p]) => [
    cmid,
    p.version,
    p.sourceVersion,
    p.cutId,
    p.grading,
    p.courseId,
    p.cmid,
    p.instance,
    p.kind,
    ordered(
      p.changes.map((c) => [
        c.studentId,
        c.field,
        c.previous,
        c.until,
        c.reference,
        c.changedAt,
        c.firstSeenAt,
        c.teacherUntil,
      ]),
    ),
  ]);
  const week = input.week;
  const digest = hash([
    common,
    input.courseId,
    input.offering.mode,
    input.link.block,
    ...(input.di ? ['di/1', input.di, input.catalog.filas, input.link, input.offering] : []),
    ordered(exemptions),
    ordered(deadlines),
    ordered(extensions),
    ...(input.population?.rule === 'matricula-di-v1'
      ? [input.population, input.offering, input.link, input.qualification.policy]
      : []),
    // Preservar la huella de cortes previos sin dictamen ni equivalencias.
    ...(input.population?.rule === 'matricula-di-v1' ||
    input.qualification.equivalences?.length ||
    input.link.decision
      ? [
          input.link.decision,
          ordered(input.qualification.equivalences ?? []),
          ordered(input.qualification.groups),
          ordered(input.qualification.allocations),
        ]
      : []),
    week
      ? [
          week.cycle,
          week.block,
          week.version,
          week.zone,
          week.startsAt,
          week.deadline,
          week.checkGrading,
        ]
      : null,
  ]);
  return { source, digest, common };
}

export function verifiedCalendar(input: CourseInput, authority: CutAuthority, revision: string) {
  try {
    const proof = authority.calendar?.(input.courseId);
    if (!proof) return null;
    const identity = calendarIdentity(input, proof.source, revision);
    return identity.digest === proof.digest ? identity.common : null;
  } catch {
    return null;
  }
}

export function gradingDeadline(input: CourseInput, slot: Located) {
  return input.gradingDeadlines?.[slot.cmid] ?? null;
}
