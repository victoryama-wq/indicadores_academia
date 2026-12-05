import { deliveryDetails } from './assignment-book.mjs';
import { activities } from './unit-activities.mjs';

const course = { courseId: 4377, fullname: '5. FUNDAMENTOS DE ADMINISTRACIÓN Y GESTIÓN 27-1' };
const cmid = 51941;
const format = new Intl.DateTimeFormat('es-MX', {
  dateStyle: 'long', timeStyle: 'medium', timeZone: 'America/Cancun',
});

export async function readPilot(reader, observe, options) {
  const catalog = await reader.catalog(course);
  const matches = catalog.activities.filter((a) => a.cmid === cmid && a.supported);
  if (matches.length !== 1) throw Error('Tarea del piloto no disponible.');
  const data = await reader.snapshot(matches[0].id, course, observe, options);
  if (data.courseId !== course.courseId || data.activity.cmid !== cmid)
    throw Error('La tarea cambió durante la consulta.');

  const counts = { calificadas: 0, pendientes: 0, borradores: 0, revisar: 0 };
  for (const row of data.students) {
    if (!Object.hasOwn(counts, row.state)) throw Error('Estado sin clasificar.');
    counts[row.state]++;
  }
  return { ...counts, ...(options?.reportGrades ? { deliveries: deliveryDetails(data.students) } : {}), instance: matches[0].id, readAt: data.readAt };
}

function assignmentContent(summary) {
  return summary ? `
    <p>Lectura del ${format.format(new Date(summary.readAt))}, hora de Cancún.</p>
    <table><caption>Entregas de estudiantes con matrícula identificada en el curso</caption>
    <thead><tr><th scope="col">Estado</th><th scope="col">Cantidad</th></tr></thead><tbody>
    <tr><th scope="row">Entregas calificadas</th><td>${summary.calificadas}</td></tr>
    <tr><th scope="row">Entregas pendientes de calificar</th><td>${summary.pendientes}</td></tr>
    <tr><th scope="row">Borradores</th><td>${summary.borradores}</td></tr>
    <tr><th scope="row">Casos por revisar</th><td>${summary.revisar}</td></tr>
    </tbody></table>
    <p>Grupo de referencia SPAI: 27-1 LAF 11 01a. Para informar resultados por grupo
    y estudiantes sin entrega, falta cotejar sus integrantes con los destinatarios de la tarea.</p>`
    : '<p>Lectura no disponible. Comprueba el acceso del servicio web a la tarea y vuelve a consultar.</p>';
}

const number = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 2 });
function unitContent(data, kind) {
  if (!data) return '<p>Lectura no disponible. Vuelve a consultar.</p>';
  const labels = kind === 'foro' ? {
    participants: 'Estudiantes distintos que publicaron', interventions: 'Intervenciones (temas y respuestas)',
  } : { started: 'Estudiantes distintos con intentos', attempts: 'Intentos registrados',
    inprogress: 'En curso', finished: 'Finalizados', overdue: 'Fuera de plazo en trámite', abandoned: 'Abandonados' };
  const table = Object.entries(labels).map(([key,label]) =>
    '<tr><th scope="row">' + label + '</th><td>' + (data.counts?.[key] ?? 'Por confirmar') + '</td></tr>').join('');
  const dateLabels = { expected: 'Fecha esperada', open: 'Apertura', close: 'Cierre' };
  const dates = Object.entries(data.dates ?? {}).filter(([,v]) => Number.isSafeInteger(v) && v > 0)
    .map(([k,v]) => dateLabels[k] + ': ' + format.format(new Date(v * 1000)) + ' (Cancún)');
  const grades = data.grades.map(g => {
    const source = kind === 'examen' ? (g.source === 'quiz' ? 'Calificación final visible en el examen' : 'Calificación del examen en el libro') :
      g.itemnumber === 1 ? 'Calificación global del foro' : 'Calificación por valoraciones';
    const mean = g.mean == null ? '' : ' · Promedio de las notas registradas: ' + number.format(g.mean) +
      (Number.isFinite(g.maximum) ? ' sobre ' + number.format(g.maximum) : '');
    return '<li>' + source + ': ' + g.count + ' con nota registrada' + mean + '.</li>';
  });
  const config = data.grading ? '<p>Calificación global ' + (data.grading.whole ? 'habilitada' : 'deshabilitada') +
    ' · Valoraciones ' + (data.grading.ratings ? 'habilitadas' : 'deshabilitadas') + '.</p>' : '';
  return `<p>Lectura del ${format.format(new Date(data.readAt))}, hora de Cancún. ID interno: ${data.instance ?? 'por confirmar'}.</p>
    <table><caption>Participación visible de estudiantes activos con matrícula identificada en el curso</caption>
    <thead><tr><th scope="col">Indicador</th><th scope="col">Cantidad</th></tr></thead><tbody>${table}</tbody></table>
    <h2>Calificaciones</h2>${config}${grades.length ? '<ul>'+grades.join('')+'</ul>' : '<p>Notas de la actividad por confirmar.</p>'}
    ${data.issues.length ? '<p>Lectura pendiente en ' + data.issues.join(' · ') + '.</p>' : ''}
    <p>${dates.length ? dates.join(' · ') + '. ' : ''}Las fechas se configuraron después de la participación. El corte usa publicaciones, intentos y notas visibles.
    «Sin entrega» del grupo 27-1 LAF 11 01a sigue pendiente de conciliación con Escolares.</p>`;
}

export function pilotPage(summary, kind) {
  const activity = kind ? activities[kind] : {title: 'Actividad Integradora', mod: 'assign', cmid};
  const content = kind ? unitContent(summary, kind) : assignmentContent(summary);
  const path = '/piloto-moodle' + (kind ? '?actividad=' + kind : '');
  return `<!doctype html><html lang="es"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Piloto Moodle · Indicadores de Academia</title>
    <style>body{font:1rem/1.6 system-ui,sans-serif;color:#192c39;background:#f5f8fa;margin:0}
    main{background:white;max-width:46rem;margin:2rem auto;padding:clamp(1rem,4vw,2.5rem)}
    h1{line-height:1.2}table{border-collapse:collapse;width:100%}caption{text-align:left;font-weight:600}
    th,td{text-align:left;padding:.55rem;border-bottom:1px solid #ced8df}a{color:#154a76}</style>
    </head><body><main><nav aria-label="Navegación"><a href="/reportes">Volver a Reportes</a></nav>
    <nav aria-label="Actividades de la Unidad 1"><a href="/piloto-moodle">Actividad Integradora</a> ·
    <a href="/piloto-moodle?actividad=foro">Foro de Participación</a> · <a href="/piloto-moodle?actividad=examen">Examen</a></nav>
    <h1>${activity.title} de la Unidad 1</h1><p>${course.fullname}</p>
    <p>Fuente: Moodle · Curso 4377 · Módulo ${activity.cmid}</p>${content}
    <p><a href="${path}">Actualizar lectura</a> ·
    <a href="https://moodle2.tecplayacar.edu.mx/mod/${activity.mod}/view.php?id=${activity.cmid}" rel="noreferrer">Cotejar en Moodle</a></p>
    </main></body></html>`;
}
