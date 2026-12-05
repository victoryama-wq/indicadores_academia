import assert from 'node:assert/strict';
import test from 'node:test';
import { readUnitReport } from '../preview/functions/moodle/unit-report.mjs';
import { reportFixture } from './fixtures/unit-report-reader.mjs';

test('la tarea, la nota global y la nota final acreditan un par por actividad', async () => {
  const report = await readUnitReport(reportFixture());
  assert.deepEqual(report.summary, { students: 20, graded: 40, pending: 20, determined: 60 });
  assert.deepEqual(report.activities[0].summary, {
    students: 20,
    graded: 0,
    pending: 20,
    determined: 20,
  });
  for (const row of report.activities.slice(1)) {
    assert.equal(row.summary.pending, null);
    assert.equal(row.summary.determined, 20);
  }
  assert.equal(JSON.stringify(report).includes('"people"'), false);
});

test('la unión por identidad funciona incluso con poblaciones disjuntas y evidencia repetida', async () => {
  const reader = reportFixture();
  const original = reader.unitActivity;
  reader.unitActivity = (kind, observe) =>
    original(kind, (ids) => observe([...ids].map((id) => (kind === 'foro' ? id + 10 : id + 20))));
  assert.equal((await readUnitReport(reader)).summary.students, 40);
});

test('la falta de lectura no se convierte en cero ni borra los indicadores comprobados', async () => {
  const reader = reportFixture();
  reader.snapshot = () => {
    throw Error('fallo simulado');
  };
  const report = await readUnitReport(reader);
  assert.deepEqual(report.summary, {
    students: null,
    graded: null,
    pending: null,
    determined: null,
  });
  assert.deepEqual(report.activities[0].metrics, []);
  assert.equal(report.activities[1].summary.graded, 20);
});

test('un cruce ilegible conserva la lectura del curso sin atribuirla a una carrera o grupo', async () => {
  const result = await readUnitReport(reportFixture(), async () => {
    throw Error('no disponible');
  });
  assert.equal(result.offering, null);
  assert.equal(result.summary.students, 20);
});

test('la tarea conserva el cruce del mismo corte y expone solo el estado y la nota de cada entrega', async () => {
  const reader = reportFixture();
  const original = reader.snapshot;
  reader.snapshot = async (...args) => {
    const data = await original(...args);
    data.students = data.students.map((_, i) => ({
      name: 'Nombre reservado', registration: 'DEMO-' + i,
      state: i ? 'pendientes' : 'calificadas', bookGrade: i === 1 ? 0 : 8,
    }));
    return data;
  };
  const task = (await readUnitReport(reader)).activities.find(row => row.kind === 'tarea');
  assert.deepEqual(task.summary, {students:20, graded:1, pending:19, determined:20});
  assert.equal(task.deliveries.length,20);
  assert.equal(task.deliveries.filter(r=>r.state==='pendientes' && Number.isFinite(r.bookGrade)).length,19);
  assert.equal(task.deliveries[1].bookGrade,0);
  assert.deepEqual(Object.keys(task.deliveries[0]).sort(), ['bookGrade','state']);
});
