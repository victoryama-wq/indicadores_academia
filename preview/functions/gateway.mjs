import { canonical } from './moodle/offering-rules.mjs';
import { initialCycles } from './cycles.mjs';
import { registerCuts, cutPath } from './cut-routes.mjs';
import { sessionScope, institutional, resolveAccess, scopeCycle, permitsCourse } from './access.mjs';
import { pilotPage } from './moodle/piloto.mjs';
import express from 'express';
import { BatchError, runBatch, saveBatchInput } from './moodle/cycle-batch.mjs';
import { operatingReport } from './moodle/operating-report.mjs';
import { join } from 'node:path';

// Titles, messages and action labels are server-owned. Hrefs contain only local paths and encoded query values.
function portalState(title, message, actions) {
  return '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/portal.css"><title>'+title+
    ' · Indicadores de Academia</title></head><body><header><span class="mark" aria-hidden="true">T↗</span> TEC PLAYA</header><main><section><h1>'+title+'</h1><p>'+message+'</p>'+
    actions.map(([label,href])=>'<p><a class="portal-action" href="'+href+'">'+label+'</a></p>').join('')+'</section></main></body></html>';
}
function deny(req,res) {
  if (!req.path.startsWith('/api/') && req.accepts('html'))
    return res.status(403).type('html').send(portalState('Acceso restringido','Tu cuenta no tiene permiso para esta consulta.',
      [['Volver al ingreso','/ingreso.html?continuar='+encodeURIComponent(req.originalUrl)]]));
  return res.sendStatus(403);
}
const duration = 60 * 60 * 1000;

const batchPath = /^\/api\/sistemas\/cruces\/(p01|p02|\d{2}-[1-3])$/;
export function previewGateway({ auth, origin, systemsUid, registry, cycles, cutsFor, assignments = () => ({}), directory, readPilot, readUnitActivity, readReport, batchStore, cutStore, catalogReader, identifyStudent }) {
  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.set('Cache-Control', 'private, no-store');
    res.set('X-Content-Type-Options', 'nosniff');
    res.vary('Cookie');
    next();
  });

  async function accessFor(claims, bind = false) {
    if (!institutional(claims)) return null;
    if (claims.uid === systemsUid()) return {role:"sistemas"};
    const legacy = () => resolveAccess(claims, systemsUid(), assignments());
    return registry ? registry.resolve(claims, bind) : legacy();
  }
  app.post(['/sesion', '/salir'], (req, res, next) => {
    if (!origin() || req.get('Origin') !== origin()) return res.sendStatus(403);
    next();
  });
  app.post('/salir', (_req, res) => {
    res.clearCookie('__session', { path: '/', httpOnly: true, secure: true, sameSite: 'lax' });
    res.redirect(303, '/ingreso.html');
  });
  app.post('/sesion', express.json({ limit: '16kb' }), async (req, res) => {
    const token = req.body?.idToken;
    if (typeof token !== 'string') return res.sendStatus(400);
    try {
      const claims = await auth.verifyIdToken(token, true);
      const age = Date.now() / 1000 - claims.auth_time;
      if (!Number.isFinite(age) || age < -60 || age > 300) return res.sendStatus(401);
      if (!await accessFor(claims, true)) return res.sendStatus(403);
      const cookie = await auth.createSessionCookie(token, { expiresIn: duration });
      res.cookie('__session', cookie, {
        maxAge: duration,
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
      });
      res.sendStatus(204);
    } catch {
      res.sendStatus(401);
    }
  });
  app.use(async (req, res, next) => {
    const writeBatch = req.method === 'POST' && (batchPath.test(req.path) || cutPath.test(req.path) || req.path === "/api/sistemas/ciclos" || req.path === "/api/sistemas/directorio");
    if (!['GET', 'HEAD'].includes(req.method) && !writeBatch) return res.sendStatus(405);
    if (writeBatch && (!origin() || req.get('Origin') !== origin())) return res.sendStatus(403);
    const cookie = (req.headers.cookie || '').split(/;\s*/).find((c) => c.startsWith('__session='));
    if (cookie) {
      try {
        const claims = await auth.verifySessionCookie(cookie.slice('__session='.length), true);
        res.locals.actor = claims.uid;
        res.locals.access = await accessFor(claims);
        if (!res.locals.access) return deny(req, res);
        return next();
      } catch {
        /* Solicitar una sesión nueva. */
      }
    }
    if (req.accepts(['html', 'json']) === 'html' && !req.path.split('/').at(-1).includes('.')) {
      const login = '/ingreso.html';
      if (req.path === '/') return res.redirect(302, login);
      return res.redirect(302, login + '?continuar=' + encodeURIComponent(req.originalUrl));
    }
    return res.sendStatus(401);
  });
  const enabled = () => cycles ? cycles.enabled() : Promise.resolve(initialCycles);
  app.use(async (req,res,next) => {
    const path = req.path.toLowerCase();
    const api = /^\/api\/(?:cortes|sistemas\/(?:reportes|cruces))\/([^/]+)\/?$/.exec(path);
    const pilot = /^\/(?:piloto-moodle|api\/sistemas\/reporte-unidad-1)\/?$/.test(path);
    const page = /^\/(?:inicio|grupos|docentes|reportes|asignaturas|actividades|seguimiento)(?:\/|$)/.test(path) || path === '/';
    if (!api && !pilot && !page) return next();
    try {
      const id = api?.[1] ?? (pilot ? 'p01' : req.query.periodo ?? (req.query.fuente === 'moodle' ? 'p01' : (await enabled())[0]?.id));
      if (cycles) await cycles.ensure(id);
      else if (!initialCycles.some(c => c.id === id)) return res.sendStatus(403);
      next();
    } catch(e) {
      const status = e instanceof BatchError ? e.status : 503;
      if ((page || pilot && !path.startsWith('/api')) && (status === 410 || status === 404)) {
        let current;
        try { current = (await enabled())[0]; } catch { return res.sendStatus(503); }
        const actions = [];
        if (current) actions.push(['Ir al ciclo vigente','/inicio?fuente=moodle&amp;periodo='+encodeURIComponent(current.id)]);
        if (res.locals.access.role === 'sistemas') actions.push(['Administrar ciclos','/sistemas/ciclos']);
        return res.status(status).type('html').send(portalState('Ciclo cerrado',current ?
          'Este periodo está fuera de consulta. Puedes continuar en el ciclo vigente.' : 'No hay ciclos habilitados.',actions));
      }
      res.status(status).json({error:e instanceof BatchError ? e.message : 'Catálogo no disponible.'});
    }
  });
  registerCuts(app, { cutStore, cutsFor, catalogReader, identifyStudent });
  app.get('/api/perfil', async (_req,res) => {
    try {
      const options = (await enabled()).map(({id,name}) => ({id,name}));
      res.json({role:res.locals.access.role, cycles:options,
        scope:sessionScope(res.locals.actor,res.locals.access,options.map(c => c.id))});
    }
    catch {res.status(503).json({error:'Catálogo de ciclos no disponible.'});}
  });
  app.use(['/api/sistemas/ciclos','/api/sistemas/directorio', '/api/sistemas/cruces', '/sistemas', '/piloto-moodle'], (_req, res, next) =>
    res.locals.access.role === 'sistemas' ? next() : deny(_req, res));
  app.get('/api/sistemas/ciclos', async (req,res) => {
    try { res.json(req.query.preview ? await cycles.preview(req.query.preview) : await cycles.list()); }
    catch(e) { res.status(e instanceof BatchError ? e.status : 503).json({error:'No se pudo consultar el ciclo.'}); }
  });
  app.post('/api/sistemas/ciclos', express.json({limit:'4kb'}), async (req,res) => {
    try { await cycles.change(req.body); res.sendStatus(204); }
    catch(e) { res.status(e instanceof BatchError ? e.status : 503).json({error:e instanceof BatchError ? e.message : 'No se pudo actualizar el ciclo.'}); }
  });
  app.get('/api/sistemas/directorio', async (req,res) => {
    try {
      const {vista, cursor} = req.query;
      if (vista !== undefined && !['usuarios','carreras','historial'].includes(vista)) return res.sendStatus(400);
      if (cursor !== undefined && !['historial','carreras'].includes(vista)) return res.sendStatus(400);
      const data = await registry.list(vista, cursor);
      if (vista === 'usuarios' || vista === 'historial') return res.json(data);
      const options = await enabled();
      const cycle = req.query.periodo || options[0]?.id;
      if (!cycle) return res.json({...data, careers:data.careers.map(c => ({...c,state:'Sin ciclo habilitado'}))});
      if (!options.some(c => c.id === cycle)) return res.sendStatus(410);
      const {programs,...coverage} = await batchStore.programs(cycle);
      const offered = new Set(programs.map(canonical));
      res.json({...data, coverage, careers:data.careers.map(c => ({...c, state:
        offered.has(canonical(c.code)) ? 'Vinculada con SPAI' :
        coverage.complete ? 'Sin oferta en este ciclo' : 'Pendiente de vincular con SPAI'}))});
    } catch (e) { res.sendStatus(e instanceof BatchError ? e.status : 503); }
  });
  app.post('/api/sistemas/directorio', express.json({limit:'512kb'}), async (req,res) => {
    try {
      const preview = await registry.change(req.body,res.locals.actor);
      if (preview) return res.json(preview);
      res.sendStatus(204);
    }
    catch (e) { res.status(e instanceof BatchError ? e.status : 503).json({error:e instanceof BatchError ? e.message : 'No se pudo guardar el cambio.'}); }
  });
  app.get(batchPath, async (req,res) => {
    try {
      res.json(await batchStore.state(req.params[0]));
    } catch {
      res.status(503).json({error:'No se pudo recuperar el estado del ciclo.'});
    }
  });
  app.post(batchPath, express.json({limit:'3mb'}), async (req,res) => {
    if (!req.is('application/json')) return res.sendStatus(415);
    if (req.rawBody?.length > 3 * 1024 * 1024) return res.sendStatus(413);
    try {
      if (req.body?.action === 'confirmOffer') await batchStore.confirmOffer(req.params[0],req.body.version,req.body.revision,res.locals.actor);
      else if (req.body?.action === 'save') await saveBatchInput(batchStore, req.params[0], req.body);
      else await runBatch(batchStore, catalogReader(), req.params[0], req.body);
      res.sendStatus(204);
    } catch (error) {
      if (error instanceof BatchError) return res.status(error.status).json({error:error.message});
      res.status(503).json({error:'No se pudo guardar el cruce. Consulta el estado y reintenta.'});
    }
  });
  app.get(/^\/api\/sistemas\/reportes\/(p02|\d{2}-[1-3])$/, async (req, res) => {
    try {
      const cycle = req.params[0];
      const {curso, actividad, lote} = req.query;
      if (lote !== undefined && (typeof lote !== 'string' || !/^[a-f0-9-]{36}$/.test(lote))) return res.sendStatus(400);
      const access = res.locals.access;
      if (access.role !== 'sistemas' && !access.grants.some(g => [cycle,'*'].includes(g.cycle))) return res.sendStatus(403);
      const state = scopeCycle(access, await batchStore.reportCycle(cycle));
      if (curso && access.role !== 'sistemas' && !state.courses.some(c => String(c.id) === curso)) return res.sendStatus(403);
      const result = await operatingReport({ reportCycle: () => state }, catalogReader(), cycle, curso, actividad,
        lote && identifyStudent ? registration => identifyStudent(lote, registration) : undefined);
      if (lote && curso) delete result.courses;
      res.json(result);
    }
    catch { res.status(503).json({error:'No se pudo comprobar el ciclo.'}); }
  });
  app.get('/api/sistemas/reporte-unidad-1', async (_req, res) => {
    try {
      const access = res.locals.access;
      if (access.role === 'sistemas') return res.json(await readReport());
      const state = await batchStore.reportCycle('p01');
      const pilot = state.courses.find(c => c.id === 4377);
      if (!pilot || !permitsCourse(access, 'p01', pilot)) return res.sendStatus(403);
      const report = await readReport();
      const after = await batchStore.reportCycle('p01');
      if (state.revision !== after.revision || report.courseId !== pilot.id) return res.sendStatus(409);
      res.json(report);
    }
    catch { res.status(503).json({ error: 'No se pudo leer el reporte de Moodle.' }); }
  });
  // Body parser errors can contain the submitted payload. Return only a safe status.
  app.use((error, req, res, next) => {
    if (!batchPath.test(req.path)) return next(error);
    res.status(error.status === 413 ? 413 : 400).json({error:'Solicitud de cruce inválida.'});
  });
  app.use((req, res, next) => {
    if (/^\/(api|admin|reportes\/moodle)(\/|$)/i.test(req.path)) return res.sendStatus(403);
    next();
  });
  app.head('/piloto-moodle', (_req, res) => res.sendStatus(200));
  app.get('/piloto-moodle', async (req, res) => {
    const kind = req.query.actividad;
    if (kind !== undefined && kind !== 'foro' && kind !== 'examen') return res.sendStatus(404);
    try {
      const data = kind ? await readUnitActivity(kind) : await readPilot();
      res.status(kind && !data.counts && !data.grades.length && !data.grading ? 503 : 200)
        .type('html').send(pilotPage(data, kind));
    } catch {
      res.status(503).type('html').send(pilotPage(null, kind));
    }
  });
  app.use(express.static(directory, { index: false, redirect: false, cacheControl: false }));
  app.use((req, res) => {
    if (req.path.includes('.') || !req.accepts('html')) return res.sendStatus(404);
    res.sendFile(join(directory, 'index.html'), { cacheControl: false });
  });
  return app;
}
