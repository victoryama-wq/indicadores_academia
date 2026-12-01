# Estado actual de Indicadores de Academia

**Punto de reanudación al 1 de diciembre de 2026.** La revisión funcional de las vistas con datos simulados está cerrada. Sistemas confirmó la asignatura del piloto y la matrícula de la cuenta técnica. La primera lectura real de la Unidad 1 de esta asignatura está pendiente de cotejo.

## Última implementación y evidencia

| Ámbito | Resultado confirmado | Evidencia |
| --- | --- | --- |
| Implementación integrada | El PR #14 incorporó **Grupos y asignaturas** y el retorno al módulo con sus filtros tras renovar la sesión. SHA de aplicación `f17ee45b545b550c7864b68fddcb6797193cba50`. | [PR #14](https://github.com/victoryama-wq/indicadores_academia/pull/14) · [Commit integrado](https://github.com/victoryama-wq/indicadores_academia/commit/f17ee45b545b550c7864b68fddcb6797193cba50) |
| Pruebas del código integrado | **Validación Angular** y **E2E Edge** aprobadas para ese SHA en `main`. | [CI de main](https://github.com/victoryama-wq/indicadores_academia/actions/runs/45440265034) |
| Publicación confirmada por Sistemas | Proyecto `indicadores-academia`. Función `vistaAcademia`, revisión `vistaacademia-00003-vug`, con el 100 % del tráfico al validar. Hosting `vista-sistemas`, versión `9c6a9af4f3b6be4b`, publicada el 24 de noviembre de 2026 a las 11:51:50 de Cancún. | Cierre de publicación comunicado por Sistemas el 24 de noviembre. [Dominio publicado](https://indicadores-academia.web.app/reportes) |
| Recorrido en el dominio | Sistemas abrió ENF-301 y Docente Demo A desde Reportes. El regreso a cada listado conservó ENF-301. Al ingresar con Google desde un enlace sin sesión, volvió a **Grupos y asignaturas** con el grupo `g01`, periodo `p01` y corte `c01`. | [Repetir el recorrido filtrado](https://indicadores-academia.web.app/grupos?corte=c01&grupo=g01&periodo=p01) |
| Aceptación funcional | Coordinación Académica dio el visto bueno a las vistas con datos simulados de Inicio, Grupos y asignaturas, Seguimiento docente y Reportes. Sin ajustes solicitados. | Confirmación comunicada por Sistemas el 30 de noviembre de 2026. |

## Piloto de la Unidad 1

**Asignatura seleccionada:** 5. FUNDAMENTOS DE ADMINISTRACIÓN Y GESTIÓN 27-1. El 1 de diciembre Sistemas informó que la Actividad Integradora (Tarea), el Foro y el Examen tienen fechas configuradas en Moodle y que la cuenta del servicio web ya está matriculada en el curso.

| Elemento | Punto de partida |
| --- | --- |
| Actividad Integradora (Tarea) | Primer cotejo con el lector local de tareas. Faltan la vinculación con el curso y el grupo, la comprobación de acceso a envíos y calificaciones y el resultado al corte. |
| Foro y Examen | Fechas configuradas según Sistemas. La lectura de participaciones e intentos queda fuera del alcance del lector actual de tareas. |

**Siguiente acción de Sistemas.** Localizar la impartición en SPAI 27-1, confirmar su grupo y comparar el ID vinculado con el de la URL del curso en Moodle. Abrir la Actividad Integradora de la Unidad 1 desde el piloto y anotar la fecha límite efectiva y la hora del cotejo en Cancún. Comparar las entregas recibidas, calificadas y pendientes de calificar. Para contrastar «Sin entrega», confirmar además a quién corresponde la tarea y excluir la cuenta técnica del padrón. Registrar los resultados agregados y cualquier diferencia. [Guía del piloto local](MOODLE-LECTURA-PILOTO.md)

## Cómo mantener este registro

Actualiza el apartado afectado al cambiar el estado. Para trabajo en curso, deja la rama o PR, la verificación pendiente y el próximo paso. GitHub conserva el historial de integración y CI. Para producción, anota la última publicación confirmada por Sistemas con su fecha. El encabezado de cada nueva revisión debe indicar cuándo se revisó este resumen. [Protocolo de inicio y cierre](../AGENTS.md) · [Guía de publicación y recuperación](VISTA-FIREBASE.md)
