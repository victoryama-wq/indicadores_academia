import { createHash } from 'node:crypto';
import { BatchError } from './moodle/cycle-batch.mjs';
import { canonical } from './moodle/offering-rules.mjs';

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
function programKey(value) {
  if (typeof value !== 'string' || !/^[A-Z0-9][A-Z0-9 _-]{0,63}$/.test(canonical(value)))
    invalid('Revisa la clave SPAI de la carrera.');
  return canonical(value);
}
function validateGrant(g) {
  const program = programKey(g.program);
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
        .filter((g) => g.start <= today && (!g.end || g.end >= today))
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
  async function change(body, actor) {
    if (!body || typeof body !== 'object') invalid('Falta la operación.');
    return db.runTransaction(async (tx) => {
      if (body.action === 'career') {
        const code = programKey(body.code);
        if (typeof body.name !== 'string' || !body.name.trim() || body.name.length > 180)
          invalid('Indica el nombre oficial.');
        const ref = careers.doc(code);
        if ((await tx.get(ref)).exists)
          throw new BatchError(409, 'La clave SPAI ya está registrada.');
        tx.create(ref, { code, name: body.name.trim() });
        audit(tx, actor, 'alta de carrera', [{ code }]);
        return;
      }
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
        if (body.active && !grants.length) invalid('Asigna al menos una carrera.');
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
      return {
        users: people.map(({ uid, ...u }) => ({ ...u, linked: Boolean(uid) })),
        careers: programs,
        history,
      };
    },
  };
}
