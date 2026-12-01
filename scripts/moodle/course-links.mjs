import { cycleName, matchCourses } from '../../preview/functions/moodle/course-match.mjs';
export { cycleName, matchCourses };

// One active SPAI version per tab and cycle. Results from superseded requests cannot restore old links.
export function courseLinkRoutes(reader) {
  const active = new Map();
  return async (req, path, json) => {
    const route =
      /^\/api\/moodle\/vinculos\/([a-f0-9-]{36})\/(p01|p02)\/([1-9]\d*)(?:\/(\d+)\/actividades(?:\/([1-9]\d*))?)?$/.exec(
        path,
      );
    if (!route) return json(404, { error: 'Ruta de vinculación desconocida.' });
    const [, tab, cycle, rawVersion, courseId, activity] = route;
    const version = Number(rawVersion);
    if (!Number.isSafeInteger(version)) return json(400, { error: 'Versión inválida.' });
    const scope = tab + ':' + cycle;
    const previous = active.get(scope);
    const stale = () =>
      json(409, { error: 'Vuelve a vincular la versión vigente de SPAI desde Insumos.' });
    if (req.method === 'POST' && courseId === undefined) {
      if (previous && previous.version > version) return stale();
      let size = 0;
      const chunks = [];
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 2 * 1024 * 1024) return json(413, { error: 'Archivo demasiado grande.' });
        chunks.push(chunk);
      }
      let offerings;
      try {
        offerings = JSON.parse(Buffer.concat(chunks).toString());
      } catch {
        return json(400, { error: 'JSON inválido.' });
      }
      if (
        !Array.isArray(offerings) ||
        offerings.length > 5000 ||
        offerings.some(
          (r) =>
            !Number.isSafeInteger(r?.row) ||
            r.row < 0 ||
            typeof r.numero !== 'string' ||
            typeof r.materia !== 'string' ||
            !r.numero.trim() ||
            !r.materia.trim(),
        ) ||
        new Set(offerings.map((r) => r.row)).size !== offerings.length
      ) {
        return json(400, { error: 'Las imparticiones de la versión son inválidas.' });
      }
      if (active.get(scope)?.version > version) return stale();
      const entry = { version, links: null };
      active.set(scope, entry);
      const courses = offerings.length ? await reader.searchCourses(cycleName(cycle)) : [];
      if (active.get(scope) !== entry) return stale();
      entry.links = matchCourses(cycle, offerings, courses);
      return json(200, entry.links);
    }
    if (req.method !== 'GET') return json(405, { error: 'Método no disponible.' });
    if (previous?.version !== version || !previous.links) return stale();
    if (courseId === undefined) return json(200, previous.links);
    const link = previous.links.find(
      (link) => link.courseId === Number(courseId) && link.status === 'linked',
    );
    if (!link) return json(404, { error: 'Impartición sin vínculo confirmado en este ciclo.' });
    const data = activity
      ? await reader.snapshot(Number(activity), link)
      : await reader.catalog(link);
    if (active.get(scope) !== previous) return stale();
    return json(200, data);
  };
}
