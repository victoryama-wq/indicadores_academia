# Inventario de pantallas, componentes y servicios

Censo técnico en `59f4fa8`. «Privada» significa que el gateway resuelve la sesión y el ámbito de Sistemas, Coordinación o Dirección. En la demo el selector de perfil sirve para simular recorridos. El [mapa de rutas](../src/app/app.routes.ts), sus [rutas hijas](../src/app/features/groups/groups.routes.ts) y el [arranque](../src/main.ts) permiten distinguir ambas variantes. El inventario enlaza el contrato de cada módulo con sus consumidores.

| Módulo y ruta | Usuarios y operación | Dependencias y estados | Riesgo o límite concreto | Prueba que lo cubre |
|---|---|---|---|---|
| Portal, `/ingreso.html`, `/sesion`, `/salir` | Usuario institucional abre un enlace, ingresa y regresa al destino. | Hosting, Auth Web, gateway y perfil. Preparación, verificación, denegado, reintento, sesión y cierre. | SDK y configuración necesarios al ingresar. No hay autenticación institucional en el laboratorio. | [Gateway](../preview/functions/gateway.test.mjs), [portal y regreso en Edge](../scripts/vista.browser.mjs). |
| Shell y menú | Usuarios con sesión navegan por rol y ciclo. | NavigationContext, CycleCatalog y router. Menú permanente o lateral móvil, rutas activas y foco de retorno. | Mantener perfil y enlace al corte al cambiar de menú. | [Demo](../e2e/demo.spec.ts), [cortes](../preview/functions/academic-cuts.browser.test.mjs). |
| Inicio, `/inicio` | Las tres funciones lectoras consultan indicadores. | Home, ContextFilters y Metrics. Demo con snapshot o CycleAcademics privado. Carga, cifras, cero, Por confirmar y Sin criterio de plazo. | Una actividad sin fecha cambia la interpretación del plazo. | [Tarjetas](../scripts/vista-tarjetas.mjs), [selectores](../src/app/core/academic-selectors.spec.ts). |
| Grupos, asignaturas y actividad, `/grupos`, `/grupos/:grupoId`, `/asignaturas/:imparticionId`, `/actividades/:actividadId` | Lectores navegan de grupo a curso y actividad dentro del ámbito. | Groups, GroupDetail, SubjectDetail, ActivityDetail, QueryStore y rama institucional. Estados con/sin actividad, detalles por identificador. | Un nombre compartido o matrícula no conciliada impide extrapolar el denominador del grupo. | [Recorrido demo](../e2e/demo.spec.ts), [recuperación y cambio de permiso](../preview/functions/academic-cuts.browser.test.mjs). |
| Ficha de seguimiento, `/seguimiento/:registroId` | Lectura de un registro y regreso al listado. | Followup, QueryStore, contexto, búsqueda y estado en la URL/sesión. Detalle encontrado, ausente o restringido. | La vista de demo por estudiante no acredita un padrón productivo conciliado. | [Lista, ficha y regreso](../e2e/demo.spec.ts). |
| Seguimiento docente, `/docentes`, `/docentes/:docenteId` | Coordinación, Dirección o Sistemas consulta docentes, asignaturas y pendientes. | Teachers y TeacherDetail, contexto/filtros, RecordList y rama CycleAcademics. Búsqueda, resumen, sin coincidencias y detalle. | Preservar la procedencia de los filtros al volver. | [Seguimiento](../e2e/teachers.spec.ts) y [guía de la demo](SEGUIMIENTO-DOCENTE-DEMO.md). |
| Reportes, `/reportes` | Lectores eligen estudiantes con tarea calificada, entregas calificadas y pendientes o docentes con pendientes. | Reports, ReportResults, TaskTracking, MoodleUnitReport (ensayo), CycleAcademics (operativo), report-selectors, calendario y población. Cinco filtros compactos y expansión. Carga, faltantes, lectura parcial, cero, resumen/desglose y detalle. | Las fuentes disponibles condicionan cada consulta. Nombre accesible del total y select de actividad en móvil requieren corrección. | [Tres consultas](../e2e/reports.spec.ts), [unidad](../scripts/unit-report.test.mjs), [filtros](../scripts/vista-filtros.mjs). |
| Usuarios y carreras, `/sistemas/usuarios` | Sistemas busca, crea, edita, transfiere con baja opcional y consulta historia. | Directory, CatalogImport, accessDirectory, catálogo Saeko y cobertura por ciclo. Listado, ficha nueva/sin carreras, transferencia, previsualización, confirmación, historial y conflicto. | Costo de carga conjunta y comunicación del error/éxito. | [Saeko y relevo de LAF](../preview/functions/saeko-directory.browser.test.mjs), [Firestore](../preview/functions/saeko-catalog.test.mjs), [procedimiento](DIRECTORIO.md). |
| Insumos por ciclo, `/admin/insumos` | Perfil Sistemas en demo valida, compara y activa versiones. | CycleInputs, CycleInputStore, MoodleLinks, read-excel-file bajo demanda, validadores de calendario y población. Borrador, incidencias por fila, lectura, validación y almacenamiento de sesión. | Un insumo local de demostración carece de efecto sobre el corte institucional. | [Calendario](../e2e/calendar-import.spec.ts), [población](../e2e/population.spec.ts), [contrato](REPORTES-INSUMOS-DEMO.md). |
| Cruce, `/sistemas/cruce` | Sistemas prepara XLSX SPAI, ejecuta o consulta la última versión válida. | CycleMatch, batch-store, course-match y catálogo Moodle. Vacío, preparado, en curso, completo, incompleto y excepciones. | Nombres ambiguos requieren revisión. 450 materias ficticias prueban vinculación, no lectura de notas de toda la oferta. | [Integración](../preview/functions/moodle/cycle-batch.test.mjs), [medición](evidencia-auditoria-020/volumen.json). |
| Ciclos, `/sistemas/ciclos` | Sistemas crea, habilita, inventaría, confirma cierre y reabre dentro del plazo. | Cycles, cycleCatalog de servidor y temporizador con vencimiento. Preparado, habilitado, cierre programado, cerrado, depurando y depurado. | Error de lectura antigua visible junto al estado válido. Ejecución del trabajador reservada a otra autorización. | [Reloj controlado](../preview/functions/cycles.test.mjs), [Edge](../preview/functions/cycles.browser.test.mjs), [respuesta invertida](evidencia-auditoria-020/escenarios.json). |
| Cortes académicos, transversales a Inicio, Grupos, Docentes y Reportes | Sistemas guarda. Lectores consultan el corte por enlace, fecha y ámbito actual. | CycleCutStore, academicCuts, manifiesto, páginas y versión del cruce. Sin corte, lectura previa, fallo, intento obsoleto y último válido. | Recuperar cientos de cursos puede requerir múltiples peticiones. Una sesión con permiso anterior debe respetar el ámbito vigente. | [Cuatro vistas y dos identidades](../preview/functions/academic-cuts.browser.test.mjs), [contrato](CORTES-ACADEMICOS.md). |
| Integraciones y pilotos | Saeko propone datos de carrera, el directorio gobierna accesos, SPAI prueba oferta, Moodle aporta evidencia. Sistemas usa el piloto privado `/piloto-moodle` o la demo local `/reportes/moodle` en su origen designado. | saeko-catalog, offering-rules, reader, operating-report, unit-activities y piloto. Exclusiones, equivalencias, incompletos, fechas ausentes y notas de cero. | Idempotencia/ámbito y vínculo fiable por curso. El portal no implementa una sincronización automática de todo Saeko. | [Catálogo](../preview/functions/saeko-catalog.test.mjs), [lector](../scripts/moodle/reader.test.mjs), [piloto](MOODLE-LECTURA-PILOTO.md). |
| Sistema, `/restringido`, ruta comodín, `/historicos`, `/calidad`, `/admin/:section` | Recuperación y señalización de secciones futuras según perfil y guardia. | StatusPage, router y contexto. Restringido, inexistente o próximamente. | Una ruta futura no equivale a un módulo disponible en producción. | [Definiciones de rutas](../src/app/app.routes.ts), [navegación](../e2e/demo.spec.ts). |

## Contenedores, detalles y operaciones de confirmación

| Contenedor real | Apertura, cierre y comprobación |
|---|---|
| Diálogo de exportación | RecordList abre ExportPreview para el conjunto filtrado. Material limita a 720 px y 95vw, aporta título y acciones. Cancelar o Escape retorna el foco al activador. [Implementación](../src/app/shared/record-list/record-list.ts) · [Referencia a 768 px](evidencia-auditoria-020/exportacion-demo-768.png). |
| Lateral principal y desplegables | Shell fija el aside en escritorio. En móvil muestra fondo de cierre, trampa de foco CDK, Escape y botón Cerrar menú. Los selectores Material abren listbox para perfil, filtros, consulta y registros. Los selectores nativos de edición/curso usan interacción del navegador. [Shell](../src/app/app.html) · [Prueba de opciones y cierre](../scripts/vista-filtros.mjs). |
| Paneles de filtros y fecha | ContextFilters contrae o expande la cuadrícula y Más filtros. Cambiar corte abre fecha/lectura después de la cuadrícula. El guardado desde Sistemas es una acción distinta de la consulta. [Plantilla](../src/app/shared/context-filters/context-filters.html) · [Cortes](CORTES-ACADEMICOS.md). |
| Detalles académicos | Grupo, asignatura, actividad, seguimiento y docente son páginas navegables. Los desgloses de tarea/categoría del ciclo son secciones enfocables vinculadas al contexto. Reportes, calendario, población, seguimiento de tareas e insumos usan details/summary para fuentes, incidencias o filas. [Ciclo](../src/app/features/institutional/cycle-academics.html) · [Resultados](../src/app/features/reports/reports/reports.html). |
| Directorio, importación e historial | La ficha abre en el cuerpo de la página y vuelve al control de origen. Transferencia muestra ambas asignaciones y el efecto de la baja antes de confirmar. La pestaña Carreras abre la revisión por responsable y confirma el CSV o cancela. También hay confirmación de cobertura y autorización de sustitución de identidad. Historial despliega antes/después con summary. [Ficha](../src/app/features/admin/directory/directory.html) · [Importador](../src/app/features/admin/directory/catalog-import.html). |
| Operaciones de ciclo e insumo | Ciclos presenta inventario/fechas y confirmación nominada del cierre o cancelación en página. Reabrir usa el plazo devuelto por servidor. Cruce permite preparar insumo y ejecutar una versión. Administración demo muestra versiones, activación y validaciones en la página. [Ciclos](../src/app/features/admin/cycles/cycles.html) · [Cruce](../src/app/features/admin/cycle-match/cycle-match.html) · [Insumos](../src/app/features/admin/cycle-inputs/cycle-inputs.html). |

## Índice de declaraciones Angular

Las rutas ensamblan las siguientes clases. Los componentes compartidos cubren iconos, selección de perfil, filtros, indicadores, listado/paginador, previsualización, calendario y población. Los servicios conectan contexto URL, catálogo de ciclos, consultas demo, insumos de sesión, lectura de unidad, vínculos de Moodle y cortes. Core conserva además modelos, selectores puros y reglas de agregación. El contrato de confianza reside en Functions.

| Tipo | Declaración | Fuente |
|---|---|---|
| Component | App | [app.ts](../src/app/app.ts) |
| Injectable | DemoData | [demo-data.ts](../src/app/core/demo-data.ts) |
| Injectable | CycleCatalog | [cycle-catalog.ts](../src/app/core/institutional/cycle-catalog.ts) |
| Injectable | CycleCutStore | [cycle-cut-store.ts](../src/app/core/institutional/cycle-cut-store.ts) |
| Injectable | NavigationContext | [navigation-context.ts](../src/app/core/navigation-context.ts) |
| Injectable | QueryStore | [query-store.ts](../src/app/core/query-store.ts) |
| Injectable | CycleInputStore | [cycle-input-store.ts](../src/app/core/reporting/cycle-input-store.ts) |
| Injectable | MoodleLinks | [moodle-links.ts](../src/app/core/reporting/moodle-links.ts) |
| Component | ActivityDetail | [activity-detail.ts](../src/app/features/activities/activity-detail/activity-detail.ts) |
| Component | CycleInputs | [cycle-inputs.ts](../src/app/features/admin/cycle-inputs/cycle-inputs.ts) |
| Component | CycleMatch | [cycle-match.ts](../src/app/features/admin/cycle-match/cycle-match.ts) |
| Component | Cycles | [cycles.ts](../src/app/features/admin/cycles/cycles.ts) |
| Component | CatalogImport | [catalog-import.ts](../src/app/features/admin/directory/catalog-import.ts) |
| Component | Directory | [directory.ts](../src/app/features/admin/directory/directory.ts) |
| Component | Followup | [followup.ts](../src/app/features/followup/followup/followup.ts) |
| Component | GroupDetail | [group-detail.ts](../src/app/features/groups/group-detail/group-detail.ts) |
| Component | Groups | [groups.ts](../src/app/features/groups/groups/groups.ts) |
| Component | Home | [home.ts](../src/app/features/home/home/home.ts) |
| Component | CycleAcademics | [cycle-academics.ts](../src/app/features/institutional/cycle-academics.ts) |
| Component | PilotShell | [pilot.ts](../src/app/features/reports/moodle/pilot.ts) |
| Component | MoodlePilot | [pilot.ts](../src/app/features/reports/moodle/pilot.ts) |
| Injectable | UnitReading | [moodle-unit-report.ts](../src/app/features/reports/moodle-unit-report/moodle-unit-report.ts) |
| Component | MoodleUnitReport | [moodle-unit-report.ts](../src/app/features/reports/moodle-unit-report/moodle-unit-report.ts) |
| Component | ReportResults | [report-results.ts](../src/app/features/reports/report-results/report-results.ts) |
| Component | Reports | [reports.ts](../src/app/features/reports/reports/reports.ts) |
| Component | TaskTracking | [task-tracking.ts](../src/app/features/reports/task-tracking/task-tracking.ts) |
| Component | SubjectDetail | [subject-detail.ts](../src/app/features/subjects/subject-detail/subject-detail.ts) |
| Component | StatusPage | [status-page.ts](../src/app/features/system/status-page/status-page.ts) |
| Component | TeacherDetail | [teacher-detail.ts](../src/app/features/teachers/teacher-detail/teacher-detail.ts) |
| Component | Teachers | [teachers.ts](../src/app/features/teachers/teachers/teachers.ts) |
| Component | CalendarScheduleView | [calendar-schedule-view.ts](../src/app/shared/calendar-schedule-view/calendar-schedule-view.ts) |
| Component | ContextFilters | [context-filters.ts](../src/app/shared/context-filters/context-filters.ts) |
| Component | ExportPreview | [export-preview.ts](../src/app/shared/export-preview/export-preview.ts) |
| Component | Metrics | [metrics.ts](../src/app/shared/metrics/metrics.ts) |
| Component | PopulationView | [population-view.ts](../src/app/shared/population-view.ts) |
| Component | ProfileSelector | [profile-selector.ts](../src/app/shared/profile-selector/profile-selector.ts) |
| Component | RecordList | [record-list.ts](../src/app/shared/record-list/record-list.ts) |
| Component | UiIcon | [ui-icon.ts](../src/app/shared/ui-icon/ui-icon.ts) |

En servidor, el [punto de composición](../preview/functions/index.mjs) enlaza el [gateway](../preview/functions/gateway.mjs), [accesos](../preview/functions/access.mjs), [directorio](../preview/functions/directory.mjs), [catálogo Saeko](../preview/functions/saeko-catalog.mjs), [ciclos](../preview/functions/cycles.mjs), [rutas de corte](../preview/functions/cut-routes.mjs), [persistencia](../preview/functions/moodle/batch-store.mjs) y [lector Moodle](../preview/functions/moodle/reader.mjs). Las guías de [despliegue y recuperación](VISTA-FIREBASE.md) y [validación Linux](VALIDACION-LINUX.md) mantienen los procedimientos operativos.
