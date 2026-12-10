import { BatchError } from './moodle/cycle-batch.mjs';

export const cutPath = /^\/api\/cortes\/(p02|\d{2}-[1-3])$/;
const uuid = /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/;
export function registerCuts(app, { cutStore, cutsFor, catalogReader, identifyStudent }) {
  app.get(cutPath, async (req, res) => {
    const cycle = req.params[0];
    const store = cutsFor ? cutsFor(cycle) : cutStore;
    const access = res.locals.access;
    if (access.role !== 'sistemas' && !access.grants.some(g => [cycle,'*'].includes(g.cycle))) return res.sendStatus(403);
    const { id, day, course } = req.query;
    if ((course !== undefined && (!id || typeof course !== 'string' || !/^[1-9]\d*$/.test(course))) ||
        (id !== undefined && (typeof id !== 'string' || !uuid.test(id))) ||
        (day !== undefined && (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day))))
      return res.sendStatus(400);
    try {
      res.json(await store.find(access, { id, day, courseId: course === undefined ? undefined : Number(course) }));
    } catch (error) {
      if (error instanceof BatchError) return res.status(error.status).json({ error: error.message });
      res.status(503).json({ error: 'No se pudo recuperar el corte guardado.' });
    }
  });
  app.post(cutPath, async (req, res) => {
    if (res.locals.access.role !== 'sistemas') return res.sendStatus(403);
    const store = cutsFor ? cutsFor(req.params[0]) : cutStore;
    const { action, id, course } = req.query;
    try {
      if (action === 'begin') return res.json(await store.begin());
      if (typeof id !== 'string' || !uuid.test(id)) return res.sendStatus(400);
      if (action === 'finish') return res.json(await store.finish(id));
      if (action !== 'collect' || typeof course !== 'string' || !/^[1-9]\d*$/.test(course))
        return res.sendStatus(400);
      await store.collect(id, Number(course), catalogReader(), identifyStudent);
      res.sendStatus(204);
    } catch (error) {
      if (error instanceof BatchError) return res.status(error.status).json({ error: error.message });
      res.status(503).json({ error: 'No se pudo guardar la lectura. Consulta el último corte válido.' });
    }
  });
}
