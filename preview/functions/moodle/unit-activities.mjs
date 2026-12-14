// El cliente solo selecciona una actividad de esta lista. Los IDs internos se resuelven en Moodle.
export const activities = Object.freeze({
  foro: {
    cmid: 51942,
    mod: 'forum',
    title: 'Foro de Participación',
    catalog: 'mod_forum_get_forums_by_courses',
  },
  examen: { cmid: 51943, mod: 'quiz', title: 'Examen', catalog: 'mod_quiz_get_quizzes_by_courses' },
});
const courseid = 4377;
const id = (value) => Number.isSafeInteger(value) && value > 0;
const incomplete = () => Error('Respuesta incompleta');
function rows(value) {
  if (!Array.isArray(value)) throw incomplete();
  return value;
}
export function roster(users, technicalId, registrationOf) {
  if (!id(technicalId)) throw incomplete();
  const ids = new Set(),
    registrations = new Set();
  for (const user of rows(users)) {
    if (!id(user.id)) throw incomplete();
    if (user.id === technicalId) continue;
    const registration = registrationOf(user);
    if (!registration) continue;
    if (ids.has(user.id) || registrations.has(registration)) throw incomplete();
    ids.add(user.id);
    registrations.add(registration);
  }
  if (!ids.size) throw incomplete();
  return ids;
}
async function batches(items, fn) {
  const result = [];
  for (let i = 0; i < items.length; i += 4) {
    result.push(...(await Promise.all(items.slice(i, i + 4).map(fn))));
  }
  return result;
}
export async function forumCounts(call, forumId, metadata, users, observe, perpage = 0) {
  const discussions = [];
  const ids = new Set();
  // El piloto conserva su petición única. En la lectura paginada no se acepta
  // el total hasta que coincidan el catálogo, las páginas y los mensajes.
  for (let page = 0; ; page++) {
    if (page >= 100) throw incomplete();
    const response = await call('mod_forum_get_forum_discussions', {
      forumid: forumId,
      page: perpage ? page : -1,
      perpage,
    });
    const batch = rows(response.discussions);
    if (perpage && batch.length > perpage) throw incomplete();
    for (const d of batch) {
      if (!id(d.discussion) || !id(d.id) || ids.has(d.discussion)) throw incomplete();
      ids.add(d.discussion);
      discussions.push(d);
    }
    if (!perpage || batch.length < perpage) break;
  }
  if (metadata?.numdiscussions != null && metadata.numdiscussions !== discussions.length)
    throw incomplete();
  const participants = new Set(),
    posts = new Set();
  let interventions = 0,
    replies = 0;
  await batches(discussions, async (d) => {
    const result = await call('mod_forum_get_discussion_posts', { discussionid: d.discussion });
    const records = rows(result.posts);
    if (
      !Number.isSafeInteger(d.numreplies) ||
      records.length !== d.numreplies + 1 ||
      !records.some((p) => p.id === d.id && !p.parentid)
    )
      throw incomplete();
    const messageIds = new Set(records.map((p) => p.id));
    for (const p of records) {
      if (perpage && p.id !== d.id && (!messageIds.has(p.parentid) || p.parentid === p.id))
        throw incomplete();
      if (!id(p.id) || p.discussionid !== d.discussion || posts.has(p.id) || !id(p.author?.id))
        throw incomplete();
      posts.add(p.id);
      if (!users.has(p.author.id)) continue;
      participants.add(p.author.id);
      interventions++;
      if (p.parentid) replies++;
    }
  });
  observe?.(participants);
  const counts = { participants: participants.size, interventions };
  return perpage ? { ...counts, discussions: discussions.length, replies } : counts;
}
export async function quizCounts(call, quizid, users, observe, finished) {
  const states = { inprogress: 0, finished: 0, overdue: 0, abandoned: 0 };
  const people = new Set(),
    attempts = new Set();
  await batches([...users], async (userid) => {
    const result = await call('mod_quiz_get_user_attempts', {
      quizid,
      userid,
      status: 'all',
      includepreviews: 0,
    });
    const numbers = new Set();
    for (const a of rows(result.attempts)) {
      if (a.quiz !== quizid || a.userid !== userid || !id(a.id)) throw incomplete();
      if (a.preview === 1 || a.preview === true) continue;
      if (finished) {
        if (a.preview !== 0 && a.preview !== false) throw incomplete();
        if (!id(a.attempt) || numbers.has(a.attempt)) throw incomplete();
        numbers.add(a.attempt);
        if (a.state === 'finished') finished.push({ userid, attempt: a.id });
      }
      if (!Object.hasOwn(states, a.state) || attempts.has(a.id)) throw incomplete();
      people.add(userid);
      attempts.add(a.id);
      states[a.state]++;
    }
  });
  observe?.(people);
  return { started: people.size, attempts: attempts.size, ...states };
}
export function gradeSummary(blocks, users, spec, instance, itemnumber, observe) {
  const seen = new Set(),
    values = [];
  const gradedUsers = [];
  let maximum,
    scaled = false;
  for (const block of blocks) {
    if (!users.has(block.userid)) continue;
    const items = rows(block.gradeitems).filter(
      (i) =>
        i.cmid === spec.cmid &&
        i.itemmodule === spec.mod &&
        i.iteminstance === instance &&
        i.itemnumber === itemnumber &&
        i.itemtype === 'mod' &&
        !i.outcomeid,
    );
    if (items.length !== 1 || seen.has(block.userid)) throw incomplete();
    const i = items[0];
    if (
      i.gradeishidden ||
      i.gradehiddenbydate ||
      i.gradeneedsupdate ||
      !Object.hasOwn(i, 'graderaw')
    )
      throw incomplete();
    if (maximum !== undefined && maximum !== i.grademax) throw incomplete();
    maximum = i.grademax;
    scaled ||= Boolean(i.scaleid);
    if (i.graderaw !== null) {
      if (!Number.isFinite(i.graderaw)) throw incomplete();
      values.push(i.graderaw);
      gradedUsers.push(block.userid);
    }
    seen.add(block.userid);
  }
  if (!users.size || seen.size !== users.size) throw incomplete();
  if (itemnumber === (spec.mod === 'forum' ? 1 : 0)) observe?.(gradedUsers);
  return {
    itemnumber,
    count: values.length,
    maximum: scaled ? null : maximum,
    mean: values.length && !scaled ? values.reduce((a, b) => a + b, 0) / values.length : null,
  };
}

export async function readUnitActivity(kind, read, registrationOf, observe) {
  const spec = activities[kind];
  if (!Object.hasOwn(activities, kind)) throw Error('Actividad no disponible');
  const issues = new Set();
  const call = async (fn, params) => {
    try {
      return await read(fn, params);
    } catch (error) {
      const code =
        /\((accessexception|webservice_access_exception|invalidtoken|invalidparameter|nopermissions|requireloginerror)\)/.exec(
          error.message,
        )?.[1];
      issues.add(fn + (code ? ' (' + code + ')' : ''));
      throw incomplete();
    }
  };
  const optional = async (label, fn) => {
    try {
      return await fn();
    } catch {
      issues.add(label);
      return null;
    }
  };
  const [metadata, module, book, users] = await Promise.all([
    optional('Catálogo de la actividad', async () => {
      const value = await call(spec.catalog, { 'courseids[0]': courseid });
      const matches = rows(kind === 'foro' ? value : value.quizzes).filter(
        (x) => x.course === courseid && (kind === 'foro' ? x.cmid : x.coursemodule) === spec.cmid,
      );
      if (matches.length !== 1 || !id(matches[0].id)) throw incomplete();
      return matches[0];
    }),
    optional('Contenido del curso', async () => {
      const sections = await call('core_course_get_contents', { courseid });
      const matches = rows(sections)
        .flatMap((s) => rows(s.modules))
        .filter((m) => m.id === spec.cmid);
      if (matches.length !== 1 || matches[0].modname !== spec.mod || !id(matches[0].instance))
        throw incomplete();
      return matches[0].instance;
    }),
    optional('Libro de calificaciones', async () => {
      const result = await call('gradereport_user_get_grade_items', { courseid, userid: 0 });
      const blocks = rows(result.usergrades);
      if (blocks.some((b) => b.courseid !== courseid || !Array.isArray(b.gradeitems)))
        throw incomplete();
      return blocks;
    }),
    optional('Padrón académico activo', async () => {
      const [site, users] = await Promise.all([
        call('core_webservice_get_site_info', {}),
        call('core_enrol_get_enrolled_users', {
          courseid,
          'options[0][name]': 'onlyactive',
          'options[0][value]': '1',
        }),
      ]);
      return roster(users, site.userid, registrationOf);
    }),
  ]);
  const items =
    book
      ?.flatMap((b) => b.gradeitems)
      .filter(
        (i) =>
          i.cmid === spec.cmid && i.itemtype === 'mod' && i.itemmodule === spec.mod && !i.outcomeid,
      ) ?? [];
  const candidates = new Set(
    [module, metadata?.id, ...items.map((i) => i.iteminstance)].filter(id),
  );
  const instance = candidates.size === 1 ? [...candidates][0] : null;
  if (!instance) issues.add('Identificación inequívoca del módulo en el curso');
  let counts = null;
  const grades = [];
  if (instance && users) {
    counts = await optional(
      kind === 'foro'
        ? 'Participación visible en el foro'
        : 'Intentos de los estudiantes identificados',
      () =>
        kind === 'foro'
          ? forumCounts(call, instance, metadata, users, observe)
          : quizCounts(call, instance, users, observe),
    );
    for (const number of new Set(
      items.map((i) => i.itemnumber).filter((n) => n === 0 || (kind === 'foro' && n === 1)),
    )) {
      const summary = await optional('Cobertura de las notas del libro', () =>
        gradeSummary(book, users, spec, instance, number, observe),
      );
      if (summary) grades.push(summary);
    }
  }
  // El libro puede ocultar el ítem del examen aunque su informe de resultados sea legible.
  if (kind === 'examen' && instance && users?.size && !grades.length) {
    const quizGrade = await optional('Calificación final del examen', async () => {
      const results = await batches([...users], (userid) =>
        call('mod_quiz_get_user_best_grade', { quizid: instance, userid }),
      );
      if (
        results.some(
          (r) => typeof r.hasgrade !== 'boolean' || (r.hasgrade && !Number.isFinite(r.grade)),
        )
      )
        throw incomplete();
      const values = results.filter((r) => r.hasgrade).map((r) => r.grade);
      // La ausencia de una nota en esta operación también puede reflejar su visibilidad.
      if (!values.length) throw incomplete();
      observe?.([...users].filter((_, index) => results[index].hasgrade));
      return {
        itemnumber: 0,
        source: 'quiz',
        count: values.length,
        maximum: metadata?.grade ?? null,
        mean: values.reduce((a, b) => a + b, 0) / values.length,
      };
    });
    if (quizGrade) grades.push(quizGrade);
  }
  let grading = null;
  if (
    instance &&
    metadata &&
    kind === 'foro' &&
    Number.isFinite(metadata.grade_forum) &&
    Number.isFinite(metadata.assessed)
  ) {
    grading = { whole: metadata.grade_forum !== 0, ratings: metadata.assessed !== 0 };
  }
  const dates =
    kind === 'foro'
      ? { expected: metadata?.duedate }
      : { open: metadata?.timeopen, close: metadata?.timeclose };
  return {
    readAt: new Date().toISOString(),
    instance,
    counts,
    grades,
    grading,
    dates,
    issues: [...issues],
  };
}
