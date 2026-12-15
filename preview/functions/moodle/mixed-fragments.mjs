// Laboratorio. El diario temporal solo admite el transporte sintético versionado.
// Una actividad terminada conserva su evidencia, nunca su secuencia de llamadas.
import { discover, readDiscovered } from './course-evidence.mjs';
import { courseService, reusable } from './course-service.mjs';
import { BatchError } from './cycle-batch.mjs';

const attempts = 'mod_quiz_get_user_attempts';
const posts = 'mod_forum_get_discussion_posts';
const discussions = 'mod_forum_get_forum_discussions';

export function limits(options = {}) {
  const policy = {
    budgetMs: 30000,
    reserveMs: 3000,
    timeoutMs: 5000,
    students: 64,
    activities: 3,
    pages: 12,
    postsPerPage: 50,
    ...options,
  };
  const { budgetMs, reserveMs, timeoutMs } = policy;
  if (
    !Object.values(policy).every((n) => Number.isSafeInteger(n) && n > 0) ||
    budgetMs > 30000 ||
    timeoutMs > 25000 ||
    reserveMs + timeoutMs >= budgetMs
  )
    throw new RangeError('Presupuesto o lote inválido');
  return policy;
}

async function bounded(operation, signal, timeout) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  const combined = signal ? AbortSignal.any([signal, controller.signal]) : controller.signal;
  let abort;
  try {
    combined.throwIfAborted();
    const cancelled = new Promise((_, reject) => {
      abort = () => reject(combined.reason);
      combined.addEventListener('abort', abort, { once: true });
    });
    return await Promise.race([cancelled, operation(combined)]);
  } finally {
    clearTimeout(timer);
    if (abort) combined.removeEventListener('abort', abort);
  }
}

export async function fragment({ state, source, policy, now, start, signal, check }) {
  const { courseId } = state;
  const until = start + policy.budgetMs - policy.reserveMs;
  const pending = new Set();
  let pause,
    students = 0,
    pages = 0;
  const from = state.activities.length;
  const stop = (reason) => {
    pause ??= reason;
    throw new Error(pause);
  };
  function guard() {
    check();
    if (pause) stop(pause);
    if (signal?.aborted) stop('cancelada');
    if (now() + policy.timeoutMs > until) stop('presupuesto');
  }

  // La clave de una consulta particular incluye la instancia, aun si el foro
  // y el examen tienen el mismo número o se repiten IDs en otros cursos.
  async function query(method, params, run) {
    const spec = state.modules?.[state.activities.length];
    const scope = reusable(method, params) ? state.shared : state.active;
    const key = JSON.stringify([
      scope === state.shared ? null : [spec?.mod, spec?.instance, spec?.cmid],
      method,
      Object.entries(params).sort(),
    ]);
    if (Object.hasOwn(scope, key)) return scope[key];
    guard();
    if (method === attempts && students >= policy.students) stop('lote');
    if ((method === posts || method === discussions) && pages >= policy.pages) stop('páginas');
    if (method === attempts) students++;
    if (method === posts || method === discussions) pages++;
    const before = now();
    try {
      const value = await bounded(run, signal, policy.timeoutMs);
      if (signal?.aborted) stop('cancelada');
      if (now() - before >= policy.timeoutMs || now() > until) stop('tiempo');
      check();
      scope[key] = value;
      return value;
    } catch (error) {
      check();
      stop(signal?.aborted ? 'cancelada' : error?.name === 'AbortError' ? 'tiempo' : 'servicio');
    }
  }

  async function read(method, params, warning) {
    if (method !== posts)
      return query(method, params, (s) => source.read(method, params, warning, s));
    // Contrato exclusivo de laboratorio. El piloto no recibe parámetros inventados.
    const all = [];
    for (let page = 0; page < 100; page++) {
      const range = { ...params, page, limit: policy.postsPerPage };
      const result = await query(method, range, (s) => source.postPage(range, s));
      if (!Array.isArray(result.posts) || result.posts.length > range.limit) stop('servicio');
      all.push(...result.posts);
      if (result.posts.length < range.limit) return { posts: all };
    }
    stop('servicio');
  }

  const tracked = (...args) => {
    const p = read(...args);
    pending.add(p);
    p.then(
      () => pending.delete(p),
      () => pending.delete(p),
    );
    return p;
  };
  const session = courseService(tracked, courseId, () => {
    check();
    return true;
  });
  if (!state.modules) {
    try {
      state.modules = discover(await tracked('core_course_get_contents', { courseid: courseId }));
      state.active = {};
    } catch {
      check();
      if (!pause) throw new BatchError(503, 'Descubrimiento inválido');
    }
  }
  while (
    !pause &&
    state.activities.length < state.modules.length &&
    state.activities.length - from < policy.activities
  ) {
    const spec = state.modules[state.activities.length];
    const result = await readDiscovered({
      courseId,
      modules: [spec],
      session,
      identify: source.identify,
      review: source.review && ((key) => query('manual', key, (s) => source.review(key, s))),
    });
    // Un rechazo de Promise.all no implica que se hayan detenido sus hermanas.
    await Promise.allSettled([...pending]);
    check();
    if (pause) break;
    const [item] = result.activities;
    if (item.status !== 'disponible') {
      // Política estricta de laboratorio. No certificar totales parciales.
      throw new BatchError(503, 'Evidencia incompleta. Se conserva el último corte.');
    }
    state.activities.push(item);
    state.active = {};
  }
  check();
  if (state.modules?.length === 0) throw new BatchError(409, 'Sin módulos verificables');
  const done = state.modules?.length === state.activities.length;
  return {
    done,
    from,
    completed: state.activities.length,
    students,
    pages,
    reason: done ? 'completo' : (pause ?? 'actividades'),
  };
}
