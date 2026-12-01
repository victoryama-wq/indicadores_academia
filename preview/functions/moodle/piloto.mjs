const course = { courseId: 4377, fullname: '5. FUNDAMENTOS DE ADMINISTRACIÓN Y GESTIÓN 27-1' };
const cmid = 51941;
const format = new Intl.DateTimeFormat('es-MX', {
  dateStyle: 'long', timeStyle: 'medium', timeZone: 'America/Cancun',
});

export async function readPilot(reader) {
  const catalog = await reader.catalog(course);
  const matches = catalog.activities.filter((a) => a.cmid === cmid && a.supported);
  if (matches.length !== 1) throw Error('Tarea del piloto no disponible.');
  const data = await reader.snapshot(matches[0].id, course);
  if (data.courseId !== course.courseId || data.activity.cmid !== cmid)
    throw Error('La tarea cambió durante la consulta.');

  const counts = { calificadas: 0, pendientes: 0, borradores: 0, revisar: 0 };
  for (const row of data.students) {
    if (!Object.hasOwn(counts, row.state)) throw Error('Estado sin clasificar.');
    counts[row.state]++;
  }
  return { ...counts, readAt: data.readAt };
}

export function pilotPage(summary) {
  const content = summary ? `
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
  return `<!doctype html><html lang="es"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Piloto Moodle · Indicadores de Academia</title>
    <style>body{font:1rem/1.6 system-ui,sans-serif;color:#192c39;background:#f5f8fa;margin:0}
    main{background:white;max-width:46rem;margin:2rem auto;padding:clamp(1rem,4vw,2.5rem)}
    h1{line-height:1.2}table{border-collapse:collapse;width:100%}caption{text-align:left;font-weight:600}
    th,td{text-align:left;padding:.55rem;border-bottom:1px solid #ced8df}a{color:#154a76}</style>
    </head><body><main><nav aria-label="Navegación"><a href="/reportes">Volver a Reportes</a></nav>
    <h1>Actividad Integradora de la Unidad 1</h1><p>${course.fullname}</p>
    <p>Fuente: Moodle · Curso 4377 · Módulo 51941</p>${content}
    <p><a href="/piloto-moodle">Actualizar lectura</a> ·
    <a href="https://moodle2.tecplayacar.edu.mx/mod/assign/view.php?id=51941" rel="noreferrer">Cotejar en Moodle</a></p>
    </main></body></html>`;
}
