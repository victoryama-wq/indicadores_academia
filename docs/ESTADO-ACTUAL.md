# Estado actual de Indicadores de Academia

**Punto de reanudación al 1 de diciembre de 2026.** La revisión funcional de las vistas con datos simulados está cerrada. Sistemas confirmó la asignatura del piloto y la matrícula de la cuenta técnica. Se identificaron el curso, el grupo comunicado por Sistemas y las tres actividades de la Unidad 1. Ya se consultó el resumen de la tarea en Moodle y queda pendiente cotejarlo con el servicio web.

## Última implementación y evidencia

| Ámbito | Resultado confirmado | Evidencia |
| --- | --- | --- |
| Implementación integrada | El PR #14 incorporó **Grupos y asignaturas** y el retorno al módulo con sus filtros tras renovar la sesión. SHA de aplicación `f17ee45b545b550c7864b68fddcb6797193cba50`. | [PR #14](https://github.com/victoryama-wq/indicadores_academia/pull/14) · [Commit integrado](https://github.com/victoryama-wq/indicadores_academia/commit/f17ee45b545b550c7864b68fddcb6797193cba50) |
| Pruebas del código integrado | **Validación Angular** y **E2E Edge** aprobadas para ese SHA en `main`. | [CI de main](https://github.com/victoryama-wq/indicadores_academia/actions/runs/45440265034) |
| Publicación confirmada por Sistemas | Proyecto `indicadores-academia`. Función `vistaAcademia`, revisión `vistaacademia-00003-vug`, con el 100 % del tráfico al validar. Hosting `vista-sistemas`, versión `9c6a9af4f3b6be4b`, publicada el 24 de noviembre de 2026 a las 11:51:50 de Cancún. | Cierre de publicación comunicado por Sistemas el 24 de noviembre. [Dominio publicado](https://indicadores-academia.web.app/reportes) |
| Recorrido en el dominio | Sistemas abrió ENF-301 y Docente Demo A desde Reportes. El regreso a cada listado conservó ENF-301. Al ingresar con Google desde un enlace sin sesión, volvió a **Grupos y asignaturas** con el grupo `g01`, periodo `p01` y corte `c01`. | [Repetir el recorrido filtrado](https://indicadores-academia.web.app/grupos?corte=c01&grupo=g01&periodo=p01) |
| Aceptación funcional | Coordinación Académica dio el visto bueno a las vistas con datos simulados de Inicio, Grupos y asignaturas, Seguimiento docente y Reportes. Sin ajustes solicitados. | Confirmación comunicada por Sistemas el 30 de noviembre de 2026. |

## Piloto de la Unidad 1

Sistemas identificó el grupo SPAI **27-1 LAF 11 01a** y confirmó la matrícula de la cuenta del servicio web. La consulta directa en Moodle del 1 de diciembre de 2026 confirmó el título **5. FUNDAMENTOS DE ADMINISTRACIÓN Y GESTIÓN 27-1** en el [curso 4377](https://moodle2.tecplayacar.edu.mx/course/view.php?id=4377).

| Actividad | Módulo del curso (cmid) | Fechas mostradas en Moodle, septiembre de 2026 |
| --- | --- | --- |
| [Actividad Integradora](https://moodle2.tecplayacar.edu.mx/mod/assign/view.php?id=51941) | 51941 | Abrió el 15 a las 08:00 y cerró el 18 a las 23:59. |
| [Foro de Participación](https://moodle2.tecplayacar.edu.mx/mod/forum/view.php?id=51942) | 51942 | Fecha esperada el 14 a las 08:00. |
| [Examen](https://moodle2.tecplayacar.edu.mx/mod/quiz/view.php?id=51943) | 51943 | Abrió el 9 a las 08:00 y cerró el 20 a las 23:59. |

El resumen de la tarea en Moodle mostró **20 participantes, 20 enviados y 20 en «Necesita calificarse»**. Son cifras de referencia de la actividad en la sesión web. Quedan por verificar el alcance del grupo, los destinatarios académicos y el resultado del servicio web al mismo corte.

**Siguiente acción de Sistemas.** Se preparó la lectura bajo demanda en Firebase en la rama `codex/piloto-moodle-firebase`. [PR #19 y comprobaciones](https://github.com/victoryama-wq/indicadores_academia/pull/19). Pasaron las 31 pruebas locales del lector y de acceso con datos ficticios mediante `node --test preview/functions/gateway.test.mjs scripts/moodle/reader.test.mjs`. Falta configurar o verificar el secreto en el proyecto, publicar y cotejar los totales desde **Reportes → Consultar la tarea piloto con datos reales de Moodle** con la tarea abierta al mismo corte. El estado de producción confirmado sigue siendo el de la tabla anterior. Falta verificar la correspondencia de la fila SPAI con el curso y sus destinatarios antes de atribuir los totales al grupo o calcular «Sin entrega». [Procedimiento de Firebase](VISTA-FIREBASE.md) · [Piloto local](MOODLE-LECTURA-PILOTO.md)

## Cómo mantener este registro

Actualiza el apartado afectado al cambiar el estado. Para trabajo en curso, deja la rama o PR, la verificación pendiente y el próximo paso. GitHub conserva el historial de integración y CI. Para producción, anota la última publicación confirmada por Sistemas con su fecha. El encabezado de cada nueva revisión debe indicar cuándo se revisó este resumen. [Protocolo de inicio y cierre](../AGENTS.md) · [Guía de publicación y recuperación](VISTA-FIREBASE.md)
