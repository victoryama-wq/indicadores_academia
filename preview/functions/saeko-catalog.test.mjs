import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { initializeApp, deleteApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { accessDirectory } from './directory.mjs';
import { permitsCourse, scopeCycle } from './access.mjs';
import { catalogPreview } from './saeko-catalog.mjs';

const csv = await readFile(
  new URL('../../scripts/fixtures/catalogo-saeko-ficticio.csv', import.meta.url),
  'utf8',
);
const scope = { start: '2026-01-01', end: null, group: '*', modality: 'Virtual' };
const identity = (name) => ({ email: name + '@tecplayacar.edu.mx', uid: name });
const a = identity('demo-a'),
  b = identity('demo-b');

test('CSV: BOM, comillas, saltos, incidencias de fila y abreviaturas independientes', () => {
  const parse = (text) => catalogPreview(text, [], [], '2026-12-10');
  const result = parse(csv);
  assert.equal(result.counts.new, 36);
  assert.deepEqual(result.issues, []);
  assert.equal(result.rows.filter((r) => r.eligible).length, 33);
  assert.deepEqual(
    Object.values(
      Object.groupBy(
        result.rows.filter((r) => r.eligible),
        (r) => r.proposed,
      ),
    )
      .map((g) => g.length)
      .sort(),
    [6, 6, 6, 7, 8],
  );
  assert.deepEqual(
    result.rows.filter((r) => r.name === 'Arquitectura').map((r) => r.code),
    ['ARQ', 'LARQ'],
  );
  assert.deepEqual(
    result.rows.filter((r) => r.excluded).map((r) => r.code),
    ['ING', 'ING-FCS'],
  );
  assert.equal(result.rows.find((r) => r.code === 'PSP').proposed, '');
  assert.equal(result.rows[0].saeko.plan, 'Plan de prueba, A');
  const [header, first] = csv.trimEnd().split('\n');
  assert.equal(parse(csv + first + '\n').counts.new, 36);
  const conflict = parse(csv + first.replace('Programa ficticio', 'Cambio') + '\n');
  assert.equal(conflict.issues[0].line, 38);
  assert.match(conflict.issues[0].reason, /fila 2/);
  assert.equal(conflict.counts.review, 1);
  const multiline = parse(header + '\r\n' + first.replace('Ejemplo', 'Doble\r\nlínea') + '\r\n');
  assert.equal(multiline.rows[0].saeko.notes, 'Doble\nlínea "ficticio"');
  assert.throws(() => parse(header + '\n"sin cierre'), /Fila 2/);
});

test('una ficha heredada CONPUB conserva la propuesta COMPUB y sus incidencias de oferta', () => {
  const grant = { ...scope, program: 'CONPUB', cycle: '*', modality: '*' };
  const person = {
    email: a.email,
    role: 'coordinacion',
    active: true,
    revision: 1,
    grants: [grant],
  };
  const row = catalogPreview(csv, [], [person], '2027-01-04').rows.find((r) => r.code === 'COMPUB');
  assert.deepEqual(row.owners, [a.email]);
  assert.equal(row.eligible, false);
  const state = {
    cycle: 'p02',
    courses: [{ program: 'COMPUB' }, { program: 'LAF' }],
    unresolved: { COMPUB: 2, LAF: 1 },
  };
  const visible = scopeCycle(person, state);
  assert.deepEqual(visible.courses, [{ program: 'COMPUB' }]);
  assert.deepEqual(visible.unresolved, { COMPUB: 2 });
});

test('importación atómica, directorio heredado, recarga y transferencia con vigencia entre ciclos', async (t) => {
  assert.match(process.env.FIRESTORE_EMULATOR_HOST ?? '', /^127\.0\.0\.1:\d+$/);
  const id = 'demo-saeko-' + randomUUID().slice(0, 8),
    app = initializeApp({ projectId: id }, id);
  t.after(() => deleteApp(app));
  const directory = accessDirectory(getFirestore(app), () => new Date('2026-12-10T18:00:00Z'));
  const change = (body) => directory.change(body, 'sistemas-demo');
  const review = (source = csv) => change({ action: 'previewCatalog', csv: source });
  const confirm = (snapshot, links = [], source = csv) =>
    change({ action: 'importCatalog', csv: source, version: snapshot.version, links });
  await getFirestore(app)
    .doc('academiaCarreras/LEG')
    .set({ code: 'LEG', name: 'Registro anterior' });
  await change({
    action: 'user',
    email: b.email,
    role: 'coordinacion',
    active: true,
    revision: 0,
    grants: [{ ...scope, program: 'LEG' }],
  });
  const bad =
    csv + csv.split('\n')[1].replace('Programa ficticio LAF', 'Nombre contradictorio') + '\n';
  await assert.rejects(confirm(await review(bad), [], bad), { status: 400 });
  const aliases = csv.replaceAll('FIC09', 'CONPUB');
  await assert.rejects(
    confirm(
      await review(aliases),
      [
        { proposal: 'Coordinadora A', email: a.email, scope, codes: ['COMPUB'] },
        { proposal: 'Coordinador B', email: b.email, scope, codes: ['CONPUB'] },
      ],
      aliases,
    ),
    { status: 400 },
  );
  const initial = await review();
  assert.deepEqual(initial.accounts, [b.email]);
  assert.deepEqual(
    (await directory.list()).careers.map((c) => c.code),
    ['LEG'],
  );
  const group = { proposal: 'Coordinadora A', email: a.email, scope, codes: ['LAF', 'ARQ'] };
  await assert.rejects(confirm(initial, [group, { ...group, email: b.email, codes: ['ING'] }]));
  assert.equal((await directory.list()).users.length, 1);
  await confirm(initial, [
    group,
    { proposal: 'Coordinador B', email: b.email, scope, codes: ['FIC09'] },
  ]);
  assert.equal((await directory.list()).careers.length, 37);
  const access = async (person, bind = false) => directory.resolve(person, bind);
  const can = (actor, cycle, program) =>
    Boolean(
      actor && permitsCourse(actor, cycle, { program, modality: 'Virtual', groups: ['Grupo A'] }),
    );
  assert.ok(can(await access(a, true), 'p02', 'LAF'));
  assert.ok(can(await access(b, true), 'p02', 'LEG'));
  const clean = await review(),
    before = await directory.list();
  assert.equal(clean.counts.same, 36);
  await confirm(clean);
  assert.deepEqual(await directory.list(), before);
  const byEmail = (list, email) => list.users.find((p) => p.email === email);
  await change({
    action: 'transfer',
    email: a.email,
    target: b.email,
    revision: byEmail(before, a.email).revision,
    targetRevision: byEmail(before, b.email).revision,
    programs: ['LAF'],
    deactivate: false,
  });
  await assert.rejects(confirm(clean), { status: 409 });
  const mismatch = await review(),
    laf = mismatch.rows.find((r) => r.code === 'LAF');
  assert.equal(laf.proposed, 'Coordinadora A');
  assert.deepEqual(laf.owners, [b.email]);
  assert.match(laf.reviewReason, /difiere/);
  await assert.rejects(confirm(mismatch, [{ ...group, codes: ['LAF'] }]), { status: 400 });
  await confirm(mismatch);
  for (const cycle of ['p02', '27-3']) {
    assert.equal(can(await access(a), cycle, 'LAF'), false);
    assert.ok(can(await access(b), cycle, 'LAF'));
  }
  const receiver = byEmail(await directory.list(), b.email);
  await change({
    ...receiver,
    action: 'user',
    grants: receiver.grants.map((g) =>
      g.program === 'LAF' ? { ...g, group: 'Grupo A', end: '2027-01-31' } : g,
    ),
  });
  await assert.rejects(confirm(mismatch), { status: 409 });
  const variants = [
    csv.replace('Programa ficticio LAF', 'Nuevo nombre'),
    csv.replace('"Coordinadora A"', '"Sin asignar"'),
    csv
      .split('\n')
      .filter((line) => !line.startsWith('"LAF"'))
      .join('\n'),
  ];
  for (const source of variants) {
    const r = await review(source);
    await confirm(r, [], source);
    const actual = await access(b);
    assert.ok(can(actual, '27-3', 'LAF'));
    assert.equal(
      permitsCourse(actual, '27-3', { program: 'LAF', modality: 'Virtual', groups: ['Grupo B'] }),
      false,
    );
    assert.equal(actual.grants.find((g) => g.program === 'LAF').end, '2027-01-31');
    assert.equal(can(await access(a), 'p02', 'LAF'), false);
  }
  const latest = await directory.list();
  const movement = latest.history.filter((h) => h.action === 'transfer');
  assert.equal(movement.length, 1);
  assert.equal(movement[0].actor, 'sistemas-demo');
  assert.equal(movement[0].at, '2026-12-10T18:00:00.000Z');
  assert.equal(latest.careers.find((c) => c.code === 'LAF').saeko.present, false);
  assert.equal(latest.users.length, 2);
  await change({
    action: 'transfer',
    email: a.email,
    target: b.email,
    revision: byEmail(latest, a.email).revision,
    targetRevision: byEmail(latest, b.email).revision,
    programs: ['ARQ'],
    deactivate: true,
  });
  assert.equal(await access(a), null);
  assert.ok(can(await access(b), '27-3', 'ARQ'));
});
