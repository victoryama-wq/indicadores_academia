import { createHash } from 'node:crypto';
import { BatchError } from './moodle/cycle-batch.mjs';
import { catalogPreview, excludedProgram } from './saeko-catalog.mjs';
import { isGrantCurrent } from './access.mjs';
import { canonical } from './moodle/offering-rules.mjs';

function accessStatus(person, today) {
  if (!person.active) return 'Baja';
  if (!person.grants.length) return 'Preparada sin carreras';
  if (person.grants.some((g) => isGrantCurrent(g, today))) return 'Activa · Asignación vigente';
  if (person.grants.some((g) => g.start > today)) return 'Sin acceso · Asignación futura';
  return 'Sin acceso · Asignación vencida';
}

const key = (value) => createHash('sha256').update(value).digest('hex');
const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Cancun', dateStyle: 'short' });
const invalid = (message) => {
  throw new BatchError(400, message);
};
function emailKey(email) {
  if (
    typeof email !== 'string' ||
    email.length > 254 ||
    !/^[^@\s]+@tecplayacar\.edu\.mx$/i.test(email)
  )
    invalid('Indica un correo institucional.');
  return email.toLowerCase();
}
function date(value) {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    !Number.isFinite(Date.parse(value)) ||
    new Date(value).toISOString().slice(0, 10) !== value
  )
    invalid('Revisa las fechas de vigencia.');
}
function validateGrant(g) {
  const program = typeof g?.program === 'string' ? g.program.trim().toUpperCase() : '';
  if (!/^[A-Z0-9][A-Z0-9 _-]{0,63}$/.test(program)) invalid('Selecciona una clave del catálogo.');
  date(g.start);
  if (g.end) {
    date(g.end);
    if (g.end < g.start) invalid('El fin es anterior al inicio.');
  }
  for (const v of [g.modality, g.group])
    if (typeof v !== 'string' || !v.trim() || v.length > 128) invalid('Indica modalidad y grupo.');
  return {
    program,
    modality: g.modality.trim(),
    group: g.group.trim(),
    start: g.start,
    end: g.end || null,
  };
}
function checkRevision(record, revision) {
  if ((record?.revision ?? 0) !== revision)
    throw new BatchError(409, 'Otra operación modificó el registro. Recarga antes de confirmar.');
}
export function accessDirectory(db, now = () => new Date()) {
  const users = db.collection('academiaUsuarios'),
    careers = db.collection('academiaCarreras');
  const bindings = db.collection('academiaIdentidades'),
    log = db.collection('academiaHistorial');
  const userRef = (email) => users.doc(key(emailKey(email)));
  const values = async (query) => (await query.get()).docs.map((d) => d.data());
  const audit = (tx, actor, action, changes) =>
    tx.create(log.doc(), { actor, action, at: now().toISOString(), changes });
  async function resolve(claims, bind) {
    const email = emailKey(claims.email);
    const ref = userRef(email),
      uid = bindings.doc(key(claims.uid));
    return db.runTransaction(async (tx) => {
      const [person, linked] = await tx.getAll(ref, uid);
      if (linked.exists && linked.get('email') !== email) return null;
      if (!person.exists) return null;
      const u = person.data();
      if (!u.active || (!u.uid && !bind)) return null;
      if (u.uid && u.uid !== claims.uid) {
        if (bind && !linked.exists && u.pendingUid !== claims.uid) {
          tx.update(ref, { pendingUid: claims.uid, revision: u.revision + 1 });
          audit(tx, claims.uid, 'solicitud de revisión de identidad', [{ email }]);
        }
        return null;
      }
      const today = day.format(now());
      const grants = u.grants
        .filter((g) => isGrantCurrent(g, today))
        .map((g) => ({ ...g, cycle: '*' }));
      if (!grants.length) return null;
      if (!u.uid) {
        tx.update(ref, { uid: claims.uid, revision: u.revision + 1 });
        tx.set(uid, { email });
        audit(tx, claims.uid, 'vinculación', [{ email }]);
      }
      return { role: u.role, grants };
    });
  }
  async function importCatalog(tx, body, actor) {
    const snapshots = await Promise.all([tx.get(careers), tx.get(users)]);
    const [catalog, people] = snapshots.map((query) => query.docs.map((doc) => doc.data()));
    const preview = catalogPreview(body.csv, catalog, people, day.format(now()));
    if (body.action === 'previewCatalog') return preview;
    if (preview.issues.length) invalid('Corrige las incidencias del archivo.');
    if (body.version !== preview.version)
      throw new BatchError(409, 'Cambió el catálogo o el directorio. Revisa de nuevo el archivo.');
    const links = body.links ?? [];
    if (!Array.isArray(links)) invalid('Revisa las vinculaciones.');
    const linkedPrograms = new Set();
    const selected = new Map(),
      targets = new Map(),
      changes = [];
    for (const link of links) {
      if (!link || typeof link !== 'object') invalid('Revisa la vinculación seleccionada.');
      const email = emailKey(link.email);
      const person = people.find((p) => p.email === email);
      if (person && (!person.active || person.role !== 'coordinacion'))
        invalid('Selecciona una ficha activa de Coordinación.');

      if (!Array.isArray(link.codes) || !link.codes.length)
        invalid('Selecciona las carreras a vincular.');
      const grants = targets.get(email) ?? [...(person?.grants ?? [])];
      for (const code of link.codes) {
        const row = preview.rows.find((r) => r.code === code);
        if (!row?.eligible || row.proposed !== link.proposal || linkedPrograms.has(canonical(code)))
          invalid('La carrera no está disponible para esta propuesta.');
        linkedPrograms.add(canonical(code));
        selected.set(code, { email, proposal: row.proposed });
        grants.push(validateGrant({ ...link.scope, program: code }));
      }
      if (grants.length > 100) invalid('Se superó el límite de asignaciones por ficha.');
      targets.set(email, grants);
    }
    for (const [email, grants] of targets) {
      const person = people.find((p) => p.email === email);
      const before = person
        ? { role: person.role, active: person.active, grants: person.grants }
        : null;
      const after = { role: 'coordinacion', active: true, grants };
      const record = {
        ...(person ?? { email, uid: null, pendingUid: null }),
        ...after,
        revision: (person?.revision ?? 0) + 1,
      };
      if (person) tx.set(userRef(email), record);
      else tx.create(userRef(email), record);
      changes.push({ email, before, after });
    }
    const modified = preview.rows.filter((row) => row.kind !== 'same' || selected.has(row.code));
    if (modified.length + targets.size + 1 > 500)
      invalid('Demasiados cambios para una sola importación.');
    for (const { code, name, saeko } of modified) {
      const metadata = { code, name, saeko };
      if (selected.has(code)) metadata.confirmedLink = selected.get(code);
      tx.set(careers.doc(code), metadata, { merge: true });
    }
    if (modified.length || changes.length)
      audit(tx, actor, 'importación de catálogo', [
        ...modified.map(({ code }) => ({ code })),
        ...changes,
      ]);
  }
  async function change(body, actor) {
    if (!body || typeof body !== 'object') invalid('Falta la operación.');
    return db.runTransaction(async (tx) => {
      if (body.action === 'previewCatalog' || body.action === 'importCatalog')
        return importCatalog(tx, body, actor);
      if (body.action === 'career')
        invalid('Importa el catálogo de Saeko para registrar carreras.');
      const email = emailKey(body.email),
        ref = userRef(email);
      const before = (await tx.get(ref)).data();
      checkRevision(before, body.revision);
      if (body.action === 'approveIdentity') {
        if (!before?.active || !before.pendingUid || body.pendingUid !== before.pendingUid)
          invalid('Revisa la solicitud de vinculación.');
        const next = bindings.doc(key(before.pendingUid));
        if ((await tx.get(next)).exists) invalid('La identidad ya cuenta con vinculación.');
        tx.create(next, { email });
        tx.update(ref, { uid: before.pendingUid, pendingUid: null, revision: before.revision + 1 });
        audit(tx, actor, 'sustitución de identidad', [
          { email, previous: before.uid, current: before.pendingUid },
        ]);
        return;
      }
      const changes = [];
      function put(r, old, record) {
        tx.set(r, { ...record, revision: (old?.revision ?? 0) + 1 });
        const summary = (u) => (u ? { role: u.role, active: u.active, grants: u.grants } : null);
        changes.push({ email: record.email, before: summary(old), after: summary(record) });
      }
      if (body.action === 'user') {
        if (
          !['coordinacion', 'direccion'].includes(body.role) ||
          typeof body.active !== 'boolean' ||
          !Array.isArray(body.grants) ||
          body.grants.length > 100
        )
          invalid('Revisa el perfil y las asignaciones.');
        const grants = body.grants.map(validateGrant);
        if (
          grants.some(
            (g) =>
              excludedProgram(g.program) &&
              !before?.grants.some((old) =>
                ['program', 'modality', 'group', 'start', 'end'].every(
                  (field) => (old[field] ?? null) === g[field],
                ),
              ),
          )
        )
          invalid('Inglés está excluido del seguimiento.');
        const refs = [...new Set(grants.map((g) => g.program))].map((p) => careers.doc(p));
        if (refs.length && (await tx.getAll(...refs)).some((doc) => !doc.exists))
          invalid('Registra primero las carreras.');
        put(ref, before, {
          email,
          uid: before?.uid ?? null,
          pendingUid: before?.pendingUid ?? null,
          role: body.role,
          active: body.active,
          grants,
        });
      } else if (body.action === 'transfer') {
        const target = emailKey(body.target);
        if (
          target === email ||
          !before?.active ||
          !Array.isArray(body.programs) ||
          !body.programs.length ||
          typeof body.deactivate !== 'boolean'
        )
          invalid('Revisa el origen y las carreras.');
        const dest = userRef(target),
          other = (await tx.get(dest)).data();
        checkRevision(other, body.targetRevision);
        if (!other?.active) invalid('La persona receptora debe estar activa.');
        const selected = new Set(body.programs);
        const move = before.grants.filter((g) => selected.has(g.program));
        const keep = before.grants.filter((g) => !selected.has(g.program));
        if (
          new Set(move.map((g) => g.program)).size !== selected.size ||
          (body.deactivate && keep.length)
        )
          invalid('La baja requiere transferir todas las carreras.');
        put(ref, before, { ...before, grants: keep, active: !body.deactivate });
        put(dest, other, {
          ...other,
          grants: [
            ...new Map([...other.grants, ...move].map((g) => [JSON.stringify(g), g])).values(),
          ],
        });
      } else invalid('Operación desconocida.');
      audit(tx, actor, body.action, changes);
    });
  }
  return {
    resolve,
    change,
    async list() {
      const [people, programs, history] = await Promise.all([
        values(users),
        values(careers),
        values(log.orderBy('at', 'desc').limit(100)),
      ]);
      const today = day.format(now());
      return {
        users: people.map(({ uid, ...u }) => ({
          ...u,
          linked: Boolean(uid),
          accessStatus: accessStatus(u, today),
        })),
        careers: programs,
        history,
      };
    },
  };
}
