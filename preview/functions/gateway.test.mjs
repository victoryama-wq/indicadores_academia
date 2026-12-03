import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { readPilot } from './moodle/piloto.mjs';
import { previewGateway } from './gateway.mjs';

test('la vista y sus recursos requieren una sesión Google de Sistemas', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'academia-vista-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  await writeFile(join(directory, 'index.html'), '<h1>Vista privada</h1>');
  await writeFile(join(directory, 'main.js'), '/* privado */');
  const valid = {
    uid: 'sistemas',
    email: 'sistemas@tecplayacar.edu.mx',
    email_verified: true,
    firebase: { sign_in_provider: 'google.com' },
    auth_time: Math.floor(Date.now() / 1000),
  };
  const users = {
    sistemas: valid,
    coordinacion: { ...valid, uid: 'coord' },
    externo: { ...valid, email: 'test@example.org' },
    sinVerificar: { ...valid, email_verified: false },
    antiguo: { ...valid, auth_time: 0 },
    otroProveedor: { ...valid, firebase: { sign_in_provider: 'password' } },
  };
  let revoked = false;
  let reads = 0;
  let unavailable = false;
  const app = previewGateway({
    directory,
    async readPilot() {
      reads++;
      if (unavailable) throw Error('detalle privado');
      return { calificadas: 13, pendientes: 6, borradores: 2, revisar: 1, readAt: '2026-12-01T18:00:00Z' };
    },
    async readUnitActivity(kind) {
      return { readAt: '2026-12-01T18:00:00Z', instance: 32, counts: null, grades: [],
        grading: null, issues: [kind === 'foro' ? 'mod_forum_get_discussion_posts' : 'mod_quiz_get_user_attempts'] };
    },
    origin: () => 'https://demo.example',
    systemsUid: () => 'sistemas',
    auth: {
      async verifyIdToken(token, checkRevoked) {
        assert.equal(checkRevoked, true);
        if (!users[token]) throw Error();
        return users[token];
      },
      async createSessionCookie() {
        return 'prueba';
      },
      async verifySessionCookie(cookie, checkRevoked) {
        assert.equal(checkRevoked, true);
        if (cookie !== 'prueba' || revoked) throw Error();
        return valid;
      },
    },
  });
  const server = app.listen(0, '127.0.0.1');
  await new Promise((ok) => server.once('listening', ok));
  t.after(() => new Promise((ok) => server.close(ok)));
  const call = (path, options) =>
    fetch('http://127.0.0.1:' + server.address().port + path, { redirect: 'manual', ...options });
  const login = (idToken, origin = 'https://demo.example') =>
    call('/sesion', {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    });
  for (const path of ['/grupos?periodo=p01&grupo=g01', '/docentes/d01?corte=c01', '/reportes', '/piloto-moodle']) {
    const unauthenticated = await call(path);
    assert.equal(unauthenticated.status, 302);
    const loginUrl = new URL(unauthenticated.headers.get('location'), 'http://localhost');
    assert.equal(loginUrl.pathname, '/ingreso.html');
    assert.equal(loginUrl.searchParams.get('continuar'), path);
  }
  const anonymousForum = await call('/piloto-moodle?actividad=foro');
  assert.equal(anonymousForum.status, 302);
  assert.equal(new URL(anonymousForum.headers.get('location'), 'http://localhost').searchParams.get('continuar'), '/piloto-moodle?actividad=foro');
  const reportApi = '/api/sistemas/reporte-unidad-1';
  assert.equal((await call(reportApi, {headers:{Accept:'application/json'}})).status, 401);
  assert.equal((await call('/main.js')).status, 401);
  for (const id of ['externo', 'sinVerificar', 'coordinacion', 'otroProveedor'])
    assert.equal((await login(id)).status, 403);
  assert.equal((await login('sistemas', 'https://otro.example')).status, 403);
  assert.equal((await login('antiguo')).status, 401);
  const session = await login('sistemas');
  assert.equal(session.status, 204);
  assert.match(session.headers.get('set-cookie'), /HttpOnly/i);
  const headers = { Cookie: '__session=prueba' };
  for (const path of ['/reportes', '/main.js']) {
    const response = await call(path, { headers });
    assert.equal(response.status, 200);
    assert.match(response.headers.get('cache-control'), /no-store/);
  }
  assert.equal((await call('/api/moodle', { headers })).status, 403);
  const path='/api/sistemas/cruces/p01';
  assert.equal((await call(path,{headers:{Accept:'application/json'}})).status,401);
  const write = {method:'POST',headers:{...headers,Origin:'https://otra.example',Accept:'application/json','Content-Type':'application/json'},body:'{}'};
  assert.equal((await call(path,write)).status,403);
  assert.equal((await call(path,{...write,headers:{Origin:'https://demo.example',Accept:'application/json'}})).status,401);
  assert.equal((await call('/api/sistemas/cruces/p03',{headers})).status,403);
  assert.equal(reads, 0);
  assert.equal((await call('/piloto-moodle', { method: 'HEAD', headers })).status, 200);
  assert.equal(reads, 0);
  const pilot = await call('/piloto-moodle', { headers });
  assert.equal(pilot.status, 200);
  assert.match(pilot.headers.get('cache-control'), /no-store/);
  assert.match(await pilot.text(), /Entregas pendientes de calificar<\/th><td>6</);
  assert.equal(reads, 1);
  for (const [kind, title] of [['foro','Foro de Participación'], ['examen','Examen']]) {
    const partial = await call('/piloto-moodle?actividad=' + kind, {headers});
    assert.equal(partial.status, 503);
    const html = await partial.text();
    assert.ok(html.includes('<h1>'+title));
    assert.match(html, /Por confirmar/);
    assert.ok(html.includes('href="/piloto-moodle?actividad='+kind+'"'));
  }
  assert.equal((await call('/piloto-moodle?actividad=otro',{headers})).status,404);
  unavailable = true;
  const missing = await call('/piloto-moodle', { headers });
  assert.equal(missing.status, 503);
  const failure = await missing.text();
  assert.match(failure, /Lectura no disponible/);
  assert.doesNotMatch(failure, /detalle privado|<table>/);
  const exit = await call('/salir', {
    method: 'POST',
    headers: { ...headers, Origin: 'https://demo.example' },
  });
  assert.equal(exit.status, 303);
  assert.match(exit.headers.get('set-cookie'), /__session=;/);
  revoked = true;
  assert.equal((await call(reportApi, {headers:{...headers, Accept:'application/json'}})).status, 401);
  assert.equal((await call('/main.js', { headers })).status, 401);
});

test('el piloto resuelve el módulo y devuelve solo conteos de la tarea autorizada', async () => {
  const activity = { id: 83, cmid: 51941, supported: true };
  const reader = {
    async catalog(link) {
      assert.equal(link.courseId, 4377);
      return { activities: [activity] };
    },
    async snapshot(id, link) {
      assert.equal(id, 83);
      return {
        courseId: link.courseId, activity, readAt: '2026-12-01T18:00:00Z',
        students: [{ name: 'Privado', state: 'pendientes' }, { state: 'revisar' }],
      };
    },
  };
  assert.deepEqual(await readPilot(reader), {
    pendientes: 1, calificadas: 0, borradores: 0, revisar: 1, instance: 83, readAt: '2026-12-01T18:00:00Z',
  });
  await assert.rejects(readPilot({ ...reader, catalog: async () => ({ activities: [] }) }));
});
