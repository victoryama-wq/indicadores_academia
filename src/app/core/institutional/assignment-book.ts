export interface DeliveryGrade {
  state: string;
  // Moodle returns null for a visible item without a grade. An omitted value is unverified.
  bookGrade?: number | null;
}

export function pendingBookHint(rows: readonly DeliveryGrade[], pending: number | null) {
  if (pending === null) return 'Con nota en el libro: Por confirmar';
  const deliveries = rows.filter(row => row.state === 'pendientes');
  const confirmed = deliveries.filter(row => typeof row.bookGrade === 'number').length;
  const unknown = pending - confirmed - deliveries.filter(row => row.bookGrade === null).length;
  if (pending > 0 && unknown === pending) return 'Con nota en el libro: Por confirmar';
  return 'Con nota en el libro: ' + confirmed + (unknown > 0 ? ' · ' + unknown + ' por confirmar' : '');
}

export function bookGradeLabel(grade?: number | null) {
  if (grade === undefined) return 'Por confirmar';
  return grade === null ? 'Sin nota registrada' : 'Nota registrada: ' + grade.toLocaleString('es-MX', {maximumFractionDigits: 5});
}
