# Indicadores de Academia · Estado actual e historial

## IMP-2026-12-14-007 · Homologación visual de Reportes M10.2 · 14 de diciembre de 2026

**Estado vigente.** M10.1 integrada en `8c3c709dabe2f28ef79dc7212f322d3d993a4101`. Sobre esa base, `feat/reportes-homologacion-visual-m10-2` prepara M10.2 para revisión. Consultar el [PR de la rama](https://github.com/victoryama-wq/indicadores_academia/pulls?q=is%3Apr+head%3Afeat%2Freportes-homologacion-visual-m10-2) para el SHA, Validación Angular y E2E Edge. Sin autorización para integrar la candidata. M10 sigue abierta. Última publicación registrada en `64a9b55`, función `vistaacademia-00015-wal` y Hosting `5fdf6f595b340850`.

**Decisiones.** [Inventario y contrato de presentación](INVENTARIO-COMPONENTES.md#m102--presentación-de-las-tres-fuentes), [matriz](MATRIZ-CUMPLIMIENTO-020.md) y [plan](PLAN-MEJORA-TECNICA.md). Cambian la selección de ciclo y corte, las proyecciones y las vistas de Reportes. Se conservan filtros, consultas y ámbitos. El resumen y las filas por tipo distinguen datos observados, estados sin evidencia y tipos sin cobertura. La tabla operativa por actividad se mantiene. Se usa el ciclo habilitado y se comprueba el del corte. Sin cambios de servidor, permisos, lectores, insumos, dependencias ni producción.

**Comprobación local.** [Galería y comparaciones](evidencia-m10-2/README.md) en Edge con gateway, identidades ficticias y Firestore emulado. Se conservaron los valores en 16 pares de resumen y 13 recorridos complementarios. Incluye 27-2, 27-3, la lectura piloto y la demo. Sin desbordamiento ni incidencias detectadas por axe en la muestra de la candidata. Se comprobaron el retorno de foco, el enlace al corte anterior, la revocación y la reapertura sin llamadas Moodle. Sin lecturas institucionales.

**Pruebas.** Node 24.14.1, `npm test` 96/96, `npm run build` y `npm run build:vista` correctos. Avisos de 14,90 y 14,76 kB sobre el presupuesto inicial de 500 kB. Con Node 22.23.5, Edge local y emulador en loopback, `node --test` pasó [vista privada](../scripts/vista.browser.mjs) 27/27, [cortes](../preview/functions/academic-cuts.browser.test.mjs) 7/7 y [procesamiento por ciclo](../preview/functions/moodle/cycle-batch.test.mjs) 8/8. La ejecución inicial de este último sin la variable del emulador fue rechazada por su control de entorno. En la demo, Playwright con Edge local pasó 12/13 de [reports.spec.ts](../e2e/reports.spec.ts). Se reprodujo el doble estado de Insumos al seleccionar un archivo vacío en la línea 383. El alcance de M9 y su regresión quedan registrados en el plan, sin modificar la prueba ni Insumos.

**Reanudación.** Sistemas revisa el SHA y los dos controles obligatorios. Coordinación Académica contrasta la galería con las [vistas aprobadas](ADOPCION-ESTANDAR.md#referencias-aprobadas). Aceptar solo si se conservan cifras, significado, cobertura, navegación y foco por fuente. Tras el dictamen y autorización de Sistemas, M10.3 será la siguiente intervención para generalizar lectores y medir consultas redundantes. Siguen pendientes la certificación de destinatarios y los acuerdos académicos. Cierre técnico el 26 de diciembre de 2026, descanso del 28 de diciembre al 3 de enero, reanudación el 4 y entrega definitiva el 8 de enero de 2027.

## IMP-2026-12-14-006 · Contrato común de Reportes M10.1 · 14 de diciembre de 2026

**Cierre técnico · 14 de diciembre de 2026.** Sistemas aceptó el contrato como base arquitectónica en `872b3da3d17d28b8dc788dd52d8697f25967b938`. [Recibo del #56](https://github.com/victoryama-wq/indicadores_academia/pull/56#issuecomment-7712782108). Merge `8c3c709dabe2f28ef79dc7212f322d3d993a4101`, árbol idéntico `17d53412a86f2fd15c998b67c2f7723e7e9ed033`. Validación Angular y E2E Edge aprobados en el [PR](https://github.com/victoryama-wq/indicadores_academia/actions/runs/49367405857) y en [main](https://github.com/victoryama-wq/indicadores_academia/actions/runs/49382708637). La comparación de 120 archivos que sigue corresponde exclusivamente a M10.1. La conexión visual es posterior.

**Antes del cierre.** M7 integrada en `d3dd107ebd8e0325a082b1dd80b740eefbfedaef`. M10.1 parte de ese SHA en `feat/reportes-contrato-comun-m10-1`. Consultar el [PR de la rama y los dos controles obligatorios](https://github.com/victoryama-wq/indicadores_academia/pulls?q=is%3Apr+head%3Afeat%2Freportes-contrato-comun-m10-1) para el SHA presentado y su CI. Queda en revisión de Sistemas, sin autorización de merge. La última publicación documentada sigue en `64a9b55`, función `vistaacademia-00015-wal` y Hosting `5fdf6f595b340850`. Sin consultas institucionales, datos oficiales, cambios de servicios, permisos, dependencias, despliegues ni activación de trabajadores.

**Alcance.** [Contrato, adaptadores y pruebas](INVENTARIO-COMPONENTES.md#m101--contrato-de-indicadores-y-cobertura) en `core/reporting` y `features/reports/moodle-unit-report`. Solo se exporta el tipo existente de lectura del componente. Se conservan los selectores, el cálculo original de las tres fuentes y la autorización en servidor. Ninguna pantalla usa todavía el nuevo contrato. Se distinguen cero, ausencia comprobada, desconocido, parcialidad y consulta sin cobertura. Sin inferir identidades ni equiparar las notas del foro o examen con entregas. M10 continúa abierta. [Matriz](MATRIZ-CUMPLIMIENTO-020.md) y [plan](PLAN-MEJORA-TECNICA.md).

**Evidencia local ficticia.** Angular 21.2.26 con Node 24.14.1. `npm test` pasó 93 pruebas, 14 nuevas. `npm run build` y `npm run build:vista` pasaron en base y candidata. Avisos preexistentes de 14,82 y 14,68 kB sobre presupuesto, respectivamente. Comparación mediante `find . -type f -print0 | sort -z | xargs -0 sha256sum | sha256sum` en cada salida `browser`. Los 60 archivos de cada variante coinciden byte a byte con la base. Huellas de los manifiestos de demo `1f97b06a6d5cbcfcf69918783b707e16ecaf4cc5f91100d669c6c5a5b9c22908` y privada `ff1e919b6e2dc3ebd11403977bf2dcff9b309a59613260b2143bd80926d1eabe`.

**Edge local.** Con Node 22, Edge local y Firestore en loopback pasaron las 6 comprobaciones de [cortes](../preview/functions/academic-cuts.browser.test.mjs) contando la principal. También pasaron las 27 comprobaciones de la [vista privada](../scripts/vista.browser.mjs), incluidas las de filtros, piloto, operativo, nota de libro y foco a 1440, 375 y 320 px.. En la demo, [reports.spec.ts](../e2e/reports.spec.ts) pasó 12 de 13, incluidos filtros, foco, corte y navegación, con verificaciones a 1440, 375 y 320 px. Incidencia preexistente de Insumos al leer un archivo vacío. El [selector de estado](../e2e/reports.spec.ts#L383) encontró dos elementos simultáneos, [lectura](../src/app/features/admin/cycle-inputs/cycle-inputs.html#L206) y [resultado](../src/app/features/admin/cycle-inputs/cycle-inputs.html#L243). Con `playwright test reports.spec.ts:359 --repeat-each=3` y el ejecutable local de Edge, falló dos veces de tres tanto en la copia aislada de `d3dd107` como en M10.1. Revisar por separado la transición y el destino accesible de la aserción. Sin alterar la prueba ni Insumos.

**Reanudación.** Sistemas revisa las proyecciones, los resultados de CI y la conservación de las vistas [aprobadas](ADOPCION-ESTANDAR.md#referencias-aprobadas) antes de autorizar la integración. Tras el visto bueno, solicitar autorización para M10.2. Coordinación, Escolares y Sistemas completarán la [ficha de decisiones](INVENTARIO-COMPONENTES.md#m10--ficha-de-decisión-para-las-tres-áreas). La comprobación de servicios y `readAudience` siguen pendientes. Quedarían 11,75–21 jornadas-persona tras M10.1 si es viable la certificación privada. Cierre técnico el 26 de diciembre, descanso del 28 de diciembre al 3 de enero, reanudación el 4 y entrega definitiva el 8 de enero de 2027.

## IMP-2026-12-14-005 · Capacidad de cortes M7 y preparación de M10 · 14 de diciembre de 2026

**Cierre de M7.** Sistemas aceptó técnicamente `dcecf7db9b971b552a4a7c6ec6332052a26764ce`. [PR #55](https://github.com/victoryama-wq/indicadores_academia/pull/55) integrado el 14 de diciembre de 2026 a las 13:50:52 de Cancún mediante merge commit `d3dd107` sobre `11ced53`, árbol idéntico al autorizado. Ambos controles obligatorios aprobaron al primer intento en el [PR](https://github.com/victoryama-wq/indicadores_academia/actions/runs/49358351857) y en [main](https://github.com/victoryama-wq/indicadores_academia/actions/runs/49365196800). [Recibo](https://github.com/victoryama-wq/indicadores_academia/pull/55#issuecomment-7710470841). PE03 acreditado solo en los escenarios de laboratorio. PE04, FB03 y SE03 pendientes de verificaciones productivas. Las 1.365 instantáneas adicionales de 450×7 no equivalen a lecturas facturadas. Persisten posibles fragmentos anteriores al abandono de un intento.

**Antes del cierre.** M4 integrada en `11ced531cd58a0a31105b5615cbcb4c9fc65226e`. Rama independiente `fix/escalabilidad-cortes-m7` desde esa base. El [PR de M7 y sus controles](https://github.com/victoryama-wq/indicadores_academia/pulls?q=is%3Apr+head%3Afix%2Fescalabilidad-cortes-m7) identifica el SHA presentado a Sistemas. Sin autorización para integrar M7. La última publicación documentada sigue en `64a9b55`, función `vistaacademia-00015-wal` y Hosting `5fdf6f595b340850`. Sin consultas institucionales, carga oficial, despliegue, cambios de permisos ni activación de procesos.

**Cambio y evidencia.** En `academic-cuts.mjs` se valida la vigencia de cada escritura de página dentro de la transacción. Al sustituir SPAI durante la lectura, la base dejaba una página tardía pese al 409. La candidata deja cero y conserva el último válido. [Método y resultados](CORTES-ACADEMICOS.md#m7--capacidad-y-recuperación-en-laboratorio), [instrumento y control](../scripts/medir-cortes.mjs) con auxiliares en `scripts/m7`, regresión en `cycle-batch.test.mjs` y [matriz](MATRIZ-CUMPLIMIENTO-020.md). Se simularon identidad y transporte Moodle. Se usaron gateway y lector de tareas con Firestore emulado. Las entradas adicionales de foro y examen solo miden volumen. Abrir por ID, día y último corte produjo cero llamadas nuevas al lector. Con 450 imparticiones y siete tareas hubo 25.650 solicitudes simuladas al generar, más una búsqueda de cruce. Antes de una prueba real, Sistemas debe acordar cupo y límites. PE04, FB03 y SE03 pendientes en producción.

**Comprobación local.** `npm run build:vista` pasó con advertencia de 14,68 kB sobre el presupuesto inicial. `npm test` dio 79 pruebas correctas. Con Node 22, `node --test` pasó 31 de lector, 14 de gateway y actividades, 16 de cruce, directorio, catálogo y ciclos en emulador, y 6 del recorrido de cortes en Edge contando la prueba principal. Cuatro tamaños del instrumento aprobados. La CI del PR incluye el control de seis y el recorrido Edge, no las mediciones extensas.

**Reanudación.** Sistemas revisará integridad, capacidad y ambos controles del PR antes de autorizar la integración. Revisar la [guía previa a producción](VISTA-FIREBASE.md#comprobar-el-directorio-antes-de-publicar) por separado. [Ficha M10](INVENTARIO-COMPONENTES.md#m10--ficha-de-decisión-para-las-tres-áreas) para Coordinación, Escolares y Sistemas con consultas futuras de solo lectura y alternativas de certificación. Sin código funcional de M10. El [plan](PLAN-MEJORA-TECNICA.md) propone autorizar primero el contrato ficticio M10.1 y coordinar M6 y M9. Restarían 12,5–22,5 jornadas de Desarrollo tras M7, sujetas a certificación. Cierre técnico el 26 de diciembre, descanso del 28 de diciembre al 3 de enero, reanudación el 4 y entrega el 8 de enero de 2027.

## IMP-2026-12-14-004 · Protección de main y M4 de directorio · 14 de diciembre de 2026

**Cierre de M4.** Sistemas aceptó `7cb7b2c4f30adeb5fd4fb2061f520349cf043d37`. Se integró el [#54](https://github.com/victoryama-wq/indicadores_academia/pull/54) a las 13:03:32 de Cancún del 14 de diciembre de 2026 sobre `929a592` mediante merge commit `11ced53`, árbol idéntico al autorizado. Validación Angular y E2E Edge aprobaron al primer intento en el [PR](https://github.com/victoryama-wq/indicadores_academia/actions/runs/49332748054) y en [main](https://github.com/victoryama-wq/indicadores_academia/actions/runs/49355422364). [Recibo](https://github.com/victoryama-wq/indicadores_academia/pull/54#issuecomment-7709123801). Ambos controles siguen siendo obligatorios en el ruleset 26983172. Se mantienen los límites de búsqueda global, cursores y medición local de M4.

**Antes del cierre.** M8 quedó integrada en `929a5921d05ffe2c9e300e63cc61ca24d4c0829e`. La rama `fix/directorio-optimizacion-m4` parte de ese SHA. El [PR de M4 y su CI](https://github.com/victoryama-wq/indicadores_academia/pulls?q=is%3Apr+head%3Afix%2Fdirectorio-optimizacion-m4) identifica el SHA propuesto. Pendiente de revisión de Sistemas, sin autorización de merge. La última publicación documentada continúa en `64a9b55`, Functions `vistaacademia-00015-wal` y Hosting `5fdf6f595b340850`. No se realizaron consultas institucionales, cargas oficiales, despliegues ni activación de trabajadores.

**QA03 aplicado en GitHub.** Sistemas autorizó añadir E2E Edge al ruleset 26983172. Copia completa anterior conservada en el equipo de Sistemas. [Verificación posterior](evidencia-m4/proteccion.json) de ambos controles obligatorios con integración 15368. Sin cambios en otros parámetros, workflows o permisos. Actualizada la [ficha de adopción](ADOPCION-ESTANDAR.md).

**M4 comprobada localmente.** [Guía](DIRECTORIO.md#lectura-por-pestaña-en-m4), [matriz](MATRIZ-CUMPLIMIENTO-020.md) y [pruebas, incidencias y series](evidencia-m4/README.md). Cambios en Angular del directorio e importador, gateway, repositorio, resumen por versión de SPAI, pruebas y medición. Usuarios evita historial y cobertura. Con 450 imparticiones pasó de 161 a 86 documentos. La búsqueda sigue siendo global. Carreras e Historial admiten cursores. Los insumos anteriores conservan su lectura original. Se reprodujo el 503 de M8 y se verificó en emulación el aislamiento con denegación, aviso y continuidad para fichas válidas. Importar requiere la integridad del directorio. Ninguna reparación automática.

**Reanudación.** Sistemas revisará las cifras, aviso de incidencia, búsqueda, paginación, transferencias y ambos controles del PR. Solo tras autorizar e integrar M4, Desarrollo podrá iniciar M7 con autorización y medir cortes de 450 o más imparticiones con dos perfiles. En paralelo, Sistemas, Coordinación y Escolares deben resolver [fuentes y decisiones de M10](INVENTARIO-COMPONENTES.md#m10--destinatarios-efectivos-y-propuesta-para-readaudience). Solo se investigó el lector. No se modificó Reportes. [Plan revisado](PLAN-MEJORA-TECNICA.md) con 14,5–25,5 jornadas-persona restantes tras M4, sujeto a certificación de destinatarios. Cierre técnico el 26 de diciembre, descanso del 28 de diciembre al 3 de enero, reanudación el 4 y entrega el 8 de enero de 2027.

## IMP-2026-12-14-003 · M8 de contratos y análisis de M10 · 14 de diciembre de 2026

**Cierre de M8.** Sistemas aceptó `eb24fab24306965e8a6f549f3b339e5aafdfbeb6`. [PR #53](https://github.com/victoryama-wq/indicadores_academia/pull/53) integrado el 14 de diciembre de 2026 a las 11:01:50 de Cancún mediante merge commit `929a592` sobre `6a5884e`, árbol idéntico al autorizado. Angular y Edge aprobaron en el [PR](https://github.com/victoryama-wq/indicadores_academia/actions/runs/49314850662) y en [main](https://github.com/victoryama-wq/indicadores_academia/actions/runs/49329371627). [Recibo](https://github.com/victoryama-wq/indicadores_academia/pull/53#issuecomment-7705551604). AR02 acreditado para los contratos probados. El fallo 503 por ficha incompleta se trasladó a M4.

**Antes del cierre.** M3 está en `main` en `6a5884e8547c3960a8422d359784f54a9588d718`. M8 parte de ese SHA en `codex/m8-contratos-directorio`. El [PR de M8 y sus comprobaciones](https://github.com/victoryama-wq/indicadores_academia/pulls?q=is%3Apr+head%3Acodex%2Fm8-contratos-directorio) identifica el SHA entregado y el resultado de CI. La última producción documentada sigue en `64a9b55`, Functions `vistaacademia-00015-wal` y Hosting `5fdf6f595b340850`.

**AR02.** Se precisaron tipos de perfil, identidad pendiente y resumen del historial en `directory.ts`. Una [muestra compartida](../scripts/fixtures/directory-contract.mts) comprueba el intercambio desde [Angular](../src/app/features/admin/directory/directory.spec.ts) y el [gateway con Firestore emulado](../preview/functions/directory.test.mjs). Se conservan las vistas y los permisos. La [guía](DIRECTORIO.md#contrato-probado-en-m8) distingue ficha anterior, alta sin carreras, escritura incompleta y fallo de lectura por registro dañado. Un registro incompleto en almacenamiento puede impedir leer el conjunto. M4 debe conservar la distinción entre indisponibilidad, vacío y datos parciales.

**Verificación local.** En Ubuntu, `npm test` aprobó 77/77 y `npm run test:dependencies` 4/4. Compilaciones demo y privada con avisos iniciales de 514,82 y 514,68 kB frente a 500 kB. Ocho casos de directorio, catálogo y Edge aprobados en loopback con datos ficticios, incluidas vigencias en Cancún, alias COMPUB/CONPUB, relevo de LAF, historial y permisos a 1440, 375 y 320 px. Como control negativo del contrato, cambiar la revisión numérica a texto en memoria produjo cuatro errores de tipos en la muestra. La prueba original pasó. La primera preparación del gateway omitía la raíz estática y se corrigió en el montaje de prueba. Sin cambios en dependencias, reglas ni configuración productiva.

**QA03 y planificación.** [Matriz](MATRIZ-CUMPLIMIENTO-020.md) y [plan revisado](PLAN-MEJORA-TECNICA.md). Propuesta de exigir también Edge, pendiente de autorización específica. El [inventario y contrato de M10](INVENTARIO-COMPONENTES.md#m10--reutilización-de-reportes) es análisis. No se cambió Reportes. Queda confirmar padrón, movimientos, evidencia de destinatarios y criterios académicos. Se estiman 7,5–13,5 jornadas de Desarrollo para M10 y dos ventanas separadas de revisión. Riesgo alto para el objetivo completo. Cierre técnico el 26 de diciembre, sin trabajo del 28 de diciembre al 3 de enero inclusive, reanudación el 4 y entrega definitiva el 8 de enero de 2027.

**Reanudación.** Sistemas revisará el PR de M8 y los dos controles del mismo SHA. Antes de integrar debe verificar compatibilidad de las dos fichas, rechazo sin mutaciones, historial único y ámbito efectivo. Si se autoriza M4 después de integrar M8, Desarrollo empezará midiendo lecturas por pestaña con 6 y 450 imparticiones y contrastará el resultado con el contrato actual. En paralelo, Sistemas debe acordar con Coordinación y Escolares las definiciones e insumos de M10. M9 atenderá FT01 de Ciclos.

## IMP-2026-12-14-002 · Planificación institucional y M3 de Ciclos · 14 de diciembre de 2026

**Cierre de M3 · 14 de diciembre de 2026.** Sistemas aceptó el [#52](https://github.com/victoryama-wq/indicadores_academia/pull/52) en `3fa49b9684e23abc9a9d3abadc5c0885d5890f9e`. Integrado a las 09:45:37 de Cancún en `6a5884e` sobre `a596417`, con árbol idéntico al autorizado. Angular y Edge aprobaron en el [PR](https://github.com/victoryama-wq/indicadores_academia/actions/runs/49307954250) y en [main](https://github.com/victoryama-wq/indicadores_academia/actions/runs/49312867328). [Recibo](https://github.com/victoryama-wq/indicadores_academia/pull/52#issuecomment-7703118979). RX02 cumple para las consultas y el abandono de Ciclos comprobados. FT01 permanece parcial y se reserva para M9.

**Antes del cierre.** M5 se integró en `main` en `a596417cd54afd13bd52fc5ed30651d296faf580`. M3 parte de ese SHA en `fix/ciclos-reactividad-m3`. El [PR de M3 y sus controles](https://github.com/victoryama-wq/indicadores_academia/pulls?q=is%3Apr+head%3Afix%2Fciclos-reactividad-m3) identifica el SHA propuesto. Producción sigue en la última referencia documentada `64a9b55`, Functions `vistaacademia-00015-wal` y Hosting `5fdf6f595b340850`. No se activó depuración.

**Calendario vigente.** Sistemas fija cierre técnico el 26 de diciembre de 2026, descanso sin operaciones del 28 de diciembre al 3 de enero inclusive, reanudación el 4 y entrega definitiva el 8 de enero de 2027. Se cancela la carga del 30. Propuesta sujeta a coordinación con Sistemas, Escolares y Coordinación Académica para validar antes del descanso si hay versiones oficiales autorizadas o hacerlo el 4 de enero y revisar movimientos. El cruce depende de esa validación. [Capacidad, dependencias y decisiones](PLAN-MEJORA-TECNICA.md). Riesgo alto para el alcance completo. Se propone confirmar equipo, insumos y criterios de M10 antes del 16 de diciembre.

**RX02.** El [componente de Ciclos](../src/app/features/admin/cycles/cycles.ts) y el [catálogo](../src/app/core/institutional/cycle-catalog.ts) comparten la cancelación de la lectura al sustituirla o salir. Se protege el estado después de cada operación asíncrona. La recuperación retira el error de lectura sin borrar confirmaciones. No cambian formularios, estilos, plazos, transacciones ni permisos. [Matriz y límites de FT01](MATRIZ-CUMPLIMIENTO-020.md).

**Evidencia local.** En la base fallaron ocho casos de la [regresión](../src/app/features/admin/cycles/cycles.spec.ts) y el control de confirmación pasó. En M3 aprobaron los nueve, la suite de 75 pruebas y ambas compilaciones con el aviso de presupuesto registrado. Edge con Firestore emulado reprodujo el error de la base y verificó la corrección, la navegación, el cierre, la reapertura y el vencimiento exacto. [Capturas, comandos y resultados](evidencia-m3/README.md).

**Siguiente acción.** Sistemas revisa M3, las capturas y el CI del SHA. Aceptar solo si prevalece la última lectura en ambos órdenes, salir evita actualizaciones y se conservan controles y vigencias. La integración requiere autorización separada.

## IMP-2026-12-14-001 · M5, estabilidad de la medición de filtros · 14 de diciembre de 2026

**Cierre técnico · 14 de diciembre de 2026.** Sistemas aceptó el [#51](https://github.com/victoryama-wq/indicadores_academia/pull/51) en `a61f282769d0e101b59b447d1b832ecb172fb097`. A las 09:13:41 de Cancún se integró por merge en `a596417` sobre `24de7d1` con árbol idéntico, aserciones y vistas intactas. Angular y Edge aprobaron en la [rama](https://github.com/victoryama-wq/indicadores_academia/actions/runs/49303255755) y en [main](https://github.com/victoryama-wq/indicadores_academia/actions/runs/49306209875). [Recibo y alcance de QA02](https://github.com/victoryama-wq/indicadores_academia/pull/51#issuecomment-7702111894). Se conserva la incertidumbre sobre el instante exacto de los fallos del #45 y #49.

**Antes del cierre.** M2 está en `main`. M5 se propone por separado en `fix/estabilidad-geometria-filtros-m5` desde `24de7d11e82e31340f883f7effac38b9dbaebdb9`. El [PR de M5 y sus comprobaciones](https://github.com/victoryama-wq/indicadores_academia/pulls?q=is%3Apr+head%3Afix%2Festabilidad-geometria-filtros-m5) identifica la revisión y el CI de la rama. La última publicación documentada sigue en `64a9b55`, Functions `vistaacademia-00015-wal` y Hosting `5fdf6f595b340850`.

**QA02.** Desarrollo reprodujo con Edge ambas firmas históricas durante el cierre de «Más filtros» en Reportes sin insumos. [Diagnóstico, límites y mediciones](evidencia-m5/README.md). En el experimento instrumentado, 29 de 90 lecturas anticipadas incluyeron cuatro controles adicionales. Al exigir el estado cerrado y los cinco campos esperados se obtuvieron 90 de 90 selecciones correctas. [El comparador](../scripts/vista-filtros.mjs) registra rectángulos y contexto en el artefacto de Edge. Conserva las aserciones, las vistas y las dependencias. Se actualizaron la [matriz](MATRIZ-CUMPLIMIENTO-020.md) y el [plan](PLAN-MEJORA-TECNICA.md).

**Verificación local.** `npm run build:vista` aprobó con el aviso existente de 514,66 kB iniciales frente a 500 kB. Tres series de las cuatro vistas a 1440, 375 y 320 px conservaron la distribución en las 180 mediciones. Un desplazamiento deliberado de 1 px en un contexto desechable hizo fallar la prueba. `npm run test:vista:ui` aprobó 27/27 con Edge 158 local, Node 22, gateway y datos ficticios. Se indicó la ruta del ejecutable mediante un lanzador externo. Los registros históricos de CI del #45 y #49 no permiten acreditar el momento exacto de cada medición.

**Siguiente acción.** Sistemas revisa la evidencia de QA02 y los archivos de `playwright-edge` del SHA propuesto. Para autorizar la integración de M5 se requieren Angular y Edge aprobados, trazas de las tres anchuras y aserciones intactas. No se inicia otra intervención. Se mantienen la carga y validación oficial del **30 de diciembre de 2026** y el cruce, verificación y puesta en operación del **4 de enero de 2027**.

## IMP-2026-12-12-003 · M2 de Usuarios y carreras · 12 de diciembre de 2026

**Cierre · 14 de diciembre de 2026.** Sistemas otorgó el visto bueno funcional al [PR #50](https://github.com/victoryama-wq/indicadores_academia/pull/50) en `6156baa909b2da1ae5baa1311abd33f1d307e7e3`. Se integró a las 08:49:54 de Cancún en `24de7d1` sobre `ecdf913`. El árbol coincide con el autorizado. Validación Angular y E2E Edge aprobaron en la [candidata](https://github.com/victoryama-wq/indicadores_academia/actions/runs/49298711831) y en [main](https://github.com/victoryama-wq/indicadores_academia/actions/runs/49301453304). [Recibo](https://github.com/victoryama-wq/indicadores_academia/pull/50#issuecomment-7701355837). Se conserva `79f176c` en la rama local `codex/revision-local-m2` y la evidencia del puesto. AX02 cumple en la recuperación comprobada. Sigue parcial para la regularidad del conjunto de anuncios. El visto bueno funcional no acredita conformidad integral de accesibilidad. FT01 global permanece parcial por Ciclos.

**Seguimiento previo al cierre · 14 de diciembre de 2026.** En el [PR #50](https://github.com/victoryama-wq/indicadores_academia/pull/50) la corrección funcional `d407f0a` retoma la revisión del puesto guardada en el commit local `79f176c` de `codex/revision-local-m2`. En la base `ff35932` la regresión reprodujo la pérdida de foco. El editor conserva la ficha y los datos de la previsualización mientras intenta recuperar la revisión vigente. Un fallo devuelve el foco al botón habilitado y comunica una sola vez que se puede reintentar o cancelar. El cambio abarca el componente del directorio, su regresión, la guía, la matriz y la evidencia.

**Verificación local.** Pasaron las 66 pruebas unitarias y los siete casos de directorio, catálogo y Edge con Firestore emulado. Se comprobaron búsqueda, foco, historial y el permiso efectivo tras el relevo de LAF a 1440, 375 y 320 px. Las cuatro recuperaciones con teclado, zoom nativo, AX, AT-SPI, Orca y axe comprobaron borrador, bloqueo y una emisión por fallo. La revisión anterior y sus trazas permanecen en el laboratorio del puesto. [Evidencia comparativa](evidencia-m2/README.md) · [Matriz](MATRIZ-CUMPLIMIENTO-020.md).

**Siguiente acción.** Sistemas abre el [panel local](http://127.0.0.1:4350/revision) y sigue el caso 6 de la [guía](http://127.0.0.1:4350/revision/guia) al 100 % y al 200 %. El criterio es entender en una escucha que la edición se conserva, reconocer el foco en **Recargar ficha** y poder reintentar o cancelar. El visto bueno final continúa pendiente. El [PR y sus comprobaciones](https://github.com/victoryama-wq/indicadores_academia/pull/50/checks) identifican el SHA entregado. Se mantienen los hitos del 30 de diciembre y del 4 de enero.

### Antecedente del 12 de diciembre

**Estado vigente.** Sistemas aprobó el [PR documental #49](https://github.com/victoryama-wq/indicadores_academia/pull/49) en `b47ad92`. El merge `ecdf913c45328adf450d27a2f5e1e1228b224f17` conserva el árbol autorizado. Angular y Edge aprobaron en main. La primera ejecución de Edge en el PR había fallado en geometría a 375 px. Su reintento y el merge aprobaron; QA02 sigue abierto. [Recibo de integración](https://github.com/victoryama-wq/indicadores_academia/pull/49#issuecomment-7659118139) · [CI del merge](https://github.com/victoryama-wq/indicadores_academia/actions/runs/49020654289).

**Intervención.** La rama `fix/directorio-accesibilidad-m2` parte de ese merge. [PR de M2 y comprobaciones](https://github.com/victoryama-wq/indicadores_academia/pulls?q=is%3Apr+head%3Afix%2Fdirectorio-accesibilidad-m2). Desarrollo actualizó la plantilla, estilos y estado del editor de fichas, la regresión con Firestore emulado y la [guía de Sistemas](DIRECTORIO.md). Se distinguen los errores de campo, el resultado de la escritura y los conflictos que requieren recarga. Las operaciones conservan las revisiones y las transacciones del servidor. AGENTS.md, la ficha de adopción y el plan incorporan el criterio de conservación institucional. [Referencias aprobadas](ADOPCION-ESTANDAR.md#referencias-aprobadas).

**Comprobación local.** Las compilaciones demo y privada y las 66 pruebas unitarias aprobaron. El build privado mantiene el aviso de presupuesto (514,66 kB sobre un umbral de 500 kB). Edge comprobó los recorridos de fichas y LAF a 1440, 375 y 320 px. Los siete casos de directorio, catálogo y navegador aprobaron con identidades ficticias y Firestore emulado. Se verificaron teclado, axe en el directorio, descripción del correo en AX y AT-SPI, zoom nativo al 200 % y salida registrada de Orca. El [informe M2](evidencia-m2/README.md) distingue lo visible, lo expuesto y lo anunciado. AX02 queda parcial. FT01 conserva las brechas de Ciclos. [Matriz](MATRIZ-CUMPLIMIENTO-020.md).

**Reanudación.** Sistemas y la persona revisora repetirán correo vacío e inválido, guardado, error recuperable, conflicto y transferencia con el lector de su puesto. El criterio es reconocer campo, motivo y resultado una sola vez, recuperar el contexto y el foco y evitar repetir la operación. Queda pendiente su visto bueno a M2. Se propone diagnosticar M5 después de M2. M10 espera definición de Sistemas y Coordinación. La última producción documentada corresponde a `64a9b55`, Functions `vistaacademia-00015-wal` y Hosting `5fdf6f595b340850`. Se mantienen la carga y validación de archivos oficiales el **30 de diciembre de 2026** y el cruce, verificación y puesta en operación el **4 de enero de 2027**.

## IMP-2026-12-12-002 · Plan de homologación de Reportes y preparación de M2

**Estado vigente · 12 de diciembre de 2026.** Sistemas aceptó NV03 y AX03 de M1 y la comparación de Reportes con datos simulados, el piloto Moodle 27-1, el corte Moodle 27-2 ficticio y Grupos y asignaturas. El [PR #48](https://github.com/victoryama-wq/indicadores_academia/pull/48) se integró a las 14:37:22 de Cancún. El primer padre del merge es `c6b01b2` y el segundo es la punta autorizada `545d11ec43d80043aab34a7a27a25c4b4e55de91`. El árbol integrado coincide con el autorizado. [Merge en main](https://github.com/victoryama-wq/indicadores_academia/commit/8a2bda61e196e51301e3d88cab492cc9f20e4459) · [CI de la candidata](https://github.com/victoryama-wq/indicadores_academia/actions/runs/49011237982) · [Validación Angular y E2E Edge del merge](https://github.com/victoryama-wq/indicadores_academia/actions/runs/49017237020).

**Conciliación de la revisión local.** El registro privado `fedabbe` conserva los recorridos comparados en Edge sobre la misma ruta, fuente y corte. En cada versión coincidieron los filtros, las cuatro tarjetas, los encabezados, las filas y el detalle disponible en cada fuente. La tarea de título largo cabe en las ventanas de 320 y 375 px después de M1. Al volver del detalle se recupera el foco en la cifra. Sistemas custodia las capturas comparativas, incluida la lectura institucional de solo consulta. El repositorio conserva las [regresiones y capturas ficticias](evidencia-m1/README.md). La última publicación documentada corresponde a `64a9b55`, revisión `vistaacademia-00015-wal` y Hosting `5fdf6f595b340850`.

**Plan documental.** Sobre el merge de M1, la rama `codex/plan-homologacion-reportes` registra en el [plan de mejora](PLAN-MEJORA-TECNICA.md#m10--homologación-funcional-y-visual-de-reportes-entre-fuentes-de-datos) la propuesta M10 y sus dependencias de cobertura. Esta entrada y el plan constituyen la entrega documental. Sistemas y Coordinación revisarán la interpretación de ausencias, notas y cobertura antes de autorizar una implementación.

**Conservación institucional.** Durante la siguiente implementación significativa, Desarrollo incorporará el criterio autorizado a AGENTS.md, la ficha de adopción y el plan de mejora. Para cada vista identificará el área responsable, la aprobación documentada y la referencia visual y funcional. Conservará las estructuras, indicadores, filtros, tablas, jerarquías y recorridos aprobados. Un cambio sustancial deberá justificarse, compararse antes y después y recibir el visto bueno del área responsable. La aprobación del 30 de noviembre acredita las cuatro vistas con datos simulados. La del 8 de diciembre acredita los filtros institucionales y la navegabilidad. [Aceptación de Coordinación](https://github.com/victoryama-wq/indicadores_academia/blob/8a2bda61e196e51301e3d88cab492cc9f20e4459/docs/ESTADO-ACTUAL.md#L524) · [Cierre del 8 de diciembre](https://github.com/victoryama-wq/indicadores_academia/blob/8a2bda61e196e51301e3d88cab492cc9f20e4459/docs/ESTADO-ACTUAL.md#L221) · [Referencias de filtros](evidencia-filtros-institucionales/README.md).

**Punto de reanudación.** Sistemas dispone de la [línea base del directorio](evidencia-auditoria-020/README.md) para acordar con la persona revisora los mensajes y la comprobación con lector de pantalla de M2 (AX02, FT01). Tras la autorización de M2, Desarrollo reproducirá el error de correo vacío, el éxito y el conflicto de revisión con teclado, zoom al 200 % y Firestore emulado. Cada resultado debe anunciarse una vez, conservar la búsqueda y devolver el foco al control correspondiente. Se mantienen la carga y validación de archivos oficiales el **30 de diciembre de 2026** y el cruce, verificación institucional y puesta en operación el **4 de enero de 2027**.

## IMP-2026-12-12-001 · Reportes M1 y cierre de la auditoría · 12 de diciembre de 2026

**Estado vigente.** Sistemas aprobó la etapa 4.1 y autorizó M1 de Reportes. El [PR documental #47](https://github.com/victoryama-wq/indicadores_academia/pull/47) integró en main el SHA autorizado `9fda65f29957af8b978469a953a4ddea833b5269` mediante `c6b01b25688cc2f91aa7c7242945eef65ca8bdce`. Su primer padre es `59f4fa8` y el árbol coincide con el autorizado, `5e93c328895229dbcbb92a05ec75f5eb43830ff0`. Angular y Edge aprobaron en el primer intento. [Recibo en el propio #47](https://github.com/victoryama-wq/indicadores_academia/pull/47#issuecomment-7657501712) · [CI de main](https://github.com/victoryama-wq/indicadores_academia/actions/runs/49009681650).

**Intervención y pruebas.** La rama `fix/reportes-reflujo-accesibilidad-m1` parte de ese merge. La plantilla de ciclo y su hoja de estilos acotan el selector Actividad Moodle y construyen el nombre del botón a partir del conteo de categoría. Las dos regresiones nuevas de la suite de cortes en Edge fallaron contra la base y aprobaron con M1. Con el emulador, a 320 y 375 px el ancho del documento pasó de 399 a 320 y 375 px. También se midieron 768, 1024 y 1440 px. Se comprobaron el título largo, uno, dos y cero pendientes, foco de retorno y axe. Aprobaron las compilaciones demo y privada, las 66 unitarias y los 27 casos de la vista privada, incluida la geometría de filtros. La [matriz](MATRIZ-CUMPLIMIENTO-020.md) distingue los resultados locales de NV03 y AX03 de su línea base. [Evidencia y método](evidencia-m1/README.md) · [Plan](PLAN-MEJORA-TECNICA.md).

**Reanudación.** Sistemas revisa el [PR funcional #48](https://github.com/victoryama-wq/indicadores_academia/pull/48) y las [comprobaciones del SHA](https://github.com/victoryama-wq/indicadores_academia/pull/48/checks). El criterio es poder elegir la actividad de título largo, leer la cifra y su contexto, abrir el detalle y recuperar el foco al volver. La integración funcional requiere otro visto bueno. La última producción documentada sigue en `64a9b55`, Functions `vistaacademia-00015-wal` y Hosting `5fdf6f595b340850`. Se mantienen la carga y validación del **30 de diciembre de 2026** y el cruce, verificación y puesta en operación del **4 de enero de 2027**.

## IMP-2026-12-11-006 · Auditoría técnica integral 0.2.0 · 11 de diciembre de 2026

**Estado vigente.** Desarrollo completó la línea base de la etapa 4.1 sobre `main` en [59f4fa8](https://github.com/victoryama-wq/indicadores_academia/commit/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5). Se verificaron las dos revisiones del rector y la igualdad de sus doce estándares. La rama `docs/auditoria-tecnica-estandar-020` contiene el [informe](AUDITORIA-ESTANDAR-020.md), la [matriz de cumplimiento](MATRIZ-CUMPLIMIENTO-020.md), el [inventario](INVENTARIO-COMPONENTES.md), el [plan priorizado](PLAN-MEJORA-TECNICA.md), las [mediciones y capturas](evidencia-auditoria-020/README.md) y esta entrada. El alcance es documental.

**Recibo del cierre anterior.** El [PR #46](https://github.com/victoryama-wq/indicadores_academia/pull/46) integró la punta autorizada `10cb925255272dda8345ab083c228687e06d7bc4` en `59f4fa8`. El árbol de ambos es `25a53d6f29a22f94c93de67bddbbb7e931f57edc`. Validación Angular y E2E Edge aprobaron el merge. Tecplayacar Webapp Standards 0.2.0 es la referencia adoptada. El directorio de Saeko fue integrado en el #44. La última producción documentada corresponde a `64a9b55`, HTTPS `vistaacademia-00015-wal` y Hosting `5fdf6f595b340850`. [Recibo en el propio #46](https://github.com/victoryama-wq/indicadores_academia/pull/46#issuecomment-7630065083) · [CI de main](https://github.com/victoryama-wq/indicadores_academia/actions/runs/48842300974).

**Laboratorio.** Ambas compilaciones completadas, 66 unitarias y 4 de compatibilidad, 31 del lector, 14 de gateway/unidad/reporte, 19 con Firestore emulado, 37 E2E de la demo, 27 de la vista privada y piloto Edge aprobado. El build privado conserva el aviso de 14,23 kB. Se reprodujeron desbordamiento y nombre accesible incompleto en Reportes y una respuesta de error obsoleta en Ciclos. En el directorio se verificaron zoom 200 %, árbol accesible y salida de Orca con limitaciones para los mensajes finales. Se midió el cruce de 450 filas ficticias y el coste de abrir Usuarios. La causa histórica de geometría de los filtros sigue abierta. [Resultados, muestra y límites](evidencia-auditoria-020/README.md).

**Reanudación.** Sistemas revisa el [PR documental de la etapa 4.1](https://github.com/victoryama-wq/indicadores_academia/pull/47) en borrador. El criterio es poder reproducir los hallazgos y acordar una primera intervención acotada, con responsable, evidencia posterior y criterios M1/M2. El trabajo técnico posterior requiere autorización independiente. Sistemas mantiene la carga y validación de insumos oficiales para el **30 de diciembre de 2026** y el cruce, verificación y puesta en operación para el **4 de enero de 2027**.

## IMP-2026-12-11-005 · Adopción institucional de Tecplayacar Webapp Standards 0.2.0 · 11 de diciembre de 2026

**Decisión de Sistemas.** Tecplayacar Webapp Standards 0.2.0 queda adoptado como referencia institucional para Indicadores Academia. La base normativa es `aa81fbd` y la revisión documental elegida es `fe1a0f6`. Cada implementación significativa comienza con el protocolo de [AGENTS.md](../AGENTS.md) y se cierra con un registro verificable y un punto de reanudación. La [ficha de adopción](ADOPCION-ESTANDAR.md) fija las referencias y conserva las excepciones y las brechas.

**Cierre en GitHub.** El 11 de diciembre a las 12:10:28 de Cancún se integró el [PR #45](https://github.com/victoryama-wq/indicadores_academia/pull/45) mediante [merge commit `c3ac4319c9621c6f54b425ad8087ed80175522f0`](https://github.com/victoryama-wq/indicadores_academia/commit/c3ac4319c9621c6f54b425ad8087ed80175522f0). Al integrar, la base seguía en `a2a6d9c`, la punta coincidía con la autorizada por Sistemas, ambos controles del PR estaban aprobados y GitHub mostraba cero hilos de revisión. Los dos padres del merge son esa base y `95e662642d8e6aaa1e81992fd7b5a0685fe16f13`. Git devolvió el mismo árbol para el merge y la punta revisada. El diferencial se limitó a `AGENTS.md`, `README.md`, `docs/ADOPCION-ESTANDAR.md` y `docs/ESTADO-ACTUAL.md`. Se conserva en la ascendencia la [evidencia de Sistemas en `2872910`](https://github.com/victoryama-wq/indicadores_academia/commit/28729107cc0c5eb75c0bab56e2d27bf40587f5bc). [Validación Angular y E2E Edge del PR](https://github.com/victoryama-wq/indicadores_academia/actions/runs/48830860404) · [Resultados de ambos controles del merge en main](https://github.com/victoryama-wq/indicadores_academia/actions/runs/48833265929).

| Ámbito | Último hito acreditado |
|---|---|
| Directorio integrado | El [PR #44](https://github.com/victoryama-wq/indicadores_academia/pull/44) incorporó el SHA funcional `45eac3f` a `main` en `a2a6d9c`, con el visto bueno de Sistemas al relevo de LAF, la recarga de Saeko, el historial, COMPUB/CONPUB y los permisos efectivos. |
| Producción | La última publicación documentada es la del 10 de diciembre, SHA `64a9b55`, Functions `vistaacademia-00015-wal` y Hosting `5fdf6f595b340850`. El cierre del #45 se verificó en Git y GitHub. |

**Reanudación.** El registro posterior al merge actualiza este archivo y la ficha de adopción en la rama `codex/cierre-estandar-020`. Sistemas puede revisar el [PR del registro de cierre](https://github.com/victoryama-wq/indicadores_academia/pull/46). Para la siguiente revisión técnica autorizada del directorio, Desarrollo deberá documentar el resultado del recorrido con ampliación y tecnología de asistencia y medir tiempos, lecturas y tamaño del paquete con datos ficticios de volumen representativo. Los requisitos pendientes siguen abiertos en la ficha. Las operaciones de producción requieren autorización independiente.

## IMP-2026-12-11-004 · Directorio integrado y adopción documental conciliada · 11 de diciembre de 2026

**Decisión de Sistemas.** Sistemas dio el visto bueno funcional a `45eac3f9344c40b064b54a410d27cbe250376a69` y autorizó integrar el #44. Aceptó el relevo de LAF, la conservación de la asignación tras recargar el catálogo Saeko, el historial, la equivalencia COMPUB/CONPUB y los permisos efectivos. La evidencia local del emulador y las comprobaciones por ciclo se conservan en [`2872910`](https://github.com/victoryama-wq/indicadores_academia/commit/28729107cc0c5eb75c0bab56e2d27bf40587f5bc) y en las entradas siguientes.

**Integración en GitHub.** Validación Angular y E2E Edge aprobaron el SHA autorizado. Desarrollo contestó la observación de COMPUB/CONPUB con enlaces al código y a la prueba del curso 704 y los rechazos 705/706. El hilo quedó resuelto. El 11 de diciembre a las 11:56:30 de Cancún, GitHub integró el [PR #44](https://github.com/victoryama-wq/indicadores_academia/pull/44) en [`a2a6d9c72bfeb3ff63f174e52b6a276bb665a95b`](https://github.com/victoryama-wq/indicadores_academia/commit/a2a6d9c72bfeb3ff63f174e52b6a276bb665a95b). Git confirmó que el árbol del merge coincide con el de la punta aprobada. [Respuesta en el hilo](https://github.com/victoryama-wq/indicadores_academia/pull/44#discussion_r4890966955) · [CI del #44](https://github.com/victoryama-wq/indicadores_academia/actions/runs/48673636331) · [CI del merge en main](https://github.com/victoryama-wq/indicadores_academia/actions/runs/48830634681).

**Entrega documental.** La rama `docs/adopcion-estandar-tecplayacar` incorpora el nuevo `main` mediante merge y conserva el commit `2872910`, la ficha de adopción 0.2.0 y las entradas de ambas ramas, incluida IMP-2026-12-11-001. El diferencial contra `main` abarca únicamente `AGENTS.md`, `README.md`, `docs/ADOPCION-ESTANDAR.md` y este registro. La descripción del [PR #45](https://github.com/victoryama-wq/indicadores_academia/pull/45) conserva el recibo del SHA conciliado y los resultados de sus [comprobaciones de Angular y Edge](https://github.com/victoryama-wq/indicadores_academia/pull/45/checks). La incidencia previa de geometría de filtros en Edge mantiene su evidencia en IMP-2026-12-11-002.

**Reanudación.** El revisor del #45 debe comprobar el mapeo documental, la conservación del historial y los dos controles de la punta conciliada. La integración del #45 requiere autorización posterior. La última producción documentada sigue en `64a9b55`, Functions `vistaacademia-00015-wal` y Hosting `5fdf6f595b340850`. Sistemas decidirá por separado sobre el despliegue, la carga de archivos oficiales y los permisos productivos.

## Validación del relevo de LAF por Sistemas · 11 de diciembre de 2026

**Resultado de IMP-2026-12-11-003.** Sistemas confirmó en el entorno local del [PR #44](https://github.com/victoryama-wq/indicadores_academia/pull/44), SHA `45eac3f`, que B conservó LAF tras recargar el CSV anterior y que A perdió el acceso a esa carrera.

A las 11:53 de Cancún, Desarrollo consultó el mismo emulador desde una sesión de navegador independiente. El listado mostró siete carreras vigentes en A y únicamente LAF en B. El historial contenía una transferencia por `sistemas-demo` con el antes y después de ambas fichas. LAF conservó modalidad Virtual, todos los grupos y su vigencia. La vista previa de la muestra ficticia seguía proponiendo a A y reconocía a B como responsable vigente.

En la API de Reportes, los enlaces LAF 701 (27-2) y 801 (27-3) devolvieron 403 a A y 200 a B. A conservó el curso virtual CONPUB en ambos ciclos mediante su asignación COMPUB. Ambas cuentas recibieron 403 en el curso de otra carrera, el CONPUB presencial y la administración del directorio. Se compararon fichas, catálogo e historial antes y después del cotejo y coincidieron. El entorno conserva la transferencia realizada por Sistemas.

**Reanudación.** El criterio funcional del relevo está validado. Para integrar el #44 falta autorización expresa de Sistemas. Después corresponde conciliar el [PR documental #45](https://github.com/victoryama-wq/indicadores_academia/pull/45) con el nuevo `main` y comprobar la CI de esa punta. El [hilo de equivalencia](https://github.com/victoryama-wq/indicadores_academia/pull/44#discussion_r4880767016) queda para su revisor.

## IMP-2026-12-11-003 · Entorno local de revisión manual para Sistemas · 11 de diciembre de 2026

**Estado en Ubuntu.** Desarrollo inició la vista privada del [PR #44](https://github.com/victoryama-wq/indicadores_academia/pull/44) en el worktree `~/.codex/worktrees/directorio-saeko/indicadores_academia`, rama `codex/directorio-saeko`. El checkout y la punta remota coincidían en `45eac3f9344c40b064b54a410d27cbe250376a69`. El selector está en `http://127.0.0.1:4344/revision`. El servicio de usuario `academia-pr44-local` mantiene la aplicación y Firestore emulado, cuyo puerto principal es `127.0.0.1:18444`. Se comprobó con `ss -ltnp` que también los puertos auxiliares del emulador escuchaban exclusivamente en loopback.

**Acceso.** El selector ofrece Sistemas (`sistemas-demo`), Coordinación A (`coord-demo-a`) y Coordinación B (`relevo-demo`), con identidades de prueba y cuentas lectoras del dominio ficticiamente representado en los ensayos. Cada selección abre una sesión a través del gateway del PR. El directorio, la transferencia, el historial y la autorización de las consultas utilizan el código del SHA indicado. El adaptador local suministra cursos y actividades ficticios. El reloj del directorio está fijado al 4 de enero de 2027 a las 23:59:59 de Cancún, igual que en la prueba del PR.

**Datos y recorrido.** Al iniciar hay 36 claves tomadas de `scripts/fixtures/catalogo-saeko-ficticio.csv`, seis cursos ficticios en cada ciclo (27-2 y 27-3), ocho carreras de modalidad Virtual asignadas a A y una ficha de B sin carreras. La muestra se descarga desde el selector. Para probar con sesiones independientes se puede ejecutar `~/Desarrollo/revision-local-pr44/abrir-edge.sh` con el argumento `sistemas`, `a` o `b` y elegir el perfil correspondiente en cada ventana.

1. Entrar como A, consultar Reportes y conservar la pestaña. Intentar entrar como B y comprobar el 403 inicial.
2. En Sistemas, abrir **Usuarios registrados → Editar** en la ficha de A. Pulsar **Transferir carreras**, seleccionar B y únicamente LAF. Revisar ambas fichas, dejar desmarcada la baja y confirmar.
3. Volver a **Carreras → Importar catálogo de Saeko**, seleccionar el mismo CSV y revisar LAF bajo **Coordinadora A**. Comprobar A como propuesta y B como responsable vigente. Confirmar la importación con las vinculaciones desmarcadas.
4. Buscar LAF e inspeccionar **Historial → Transferencia de carreras**. Volver a consultar con la sesión abierta de A y entrar con B. B debe ser la única de las dos que recibe LAF tanto en 27-2 como en 27-3.

**Verificación y reinicio.** La compilación privada terminó con el aviso conocido de 14,23 kB sobre 500 kB. Desarrollo recorrió en Edge el selector, la transferencia, el rechazo de una vista previa antigua, la recarga y el historial sobre este servidor. En 27-2, el curso LAF 701 respondió 403 a la sesión anterior de A y 200 a B. A pudo abrir el curso CONPUB virtual 704 con su asignación COMPUB. La misma sesión recibió 403 para 705 y 706. Después se reinició el servicio y se comprobaron los datos iniciales, cero transferencias y el contenido exacto del CSV descargable. El lanzador y la prueba manual automatizada quedaron fuera de Git en `~/Desarrollo/revision-local-pr44/`. Para repetir desde el inicio, ejecutar `~/Desarrollo/revision-local-pr44/entorno.sh reiniciar`. Esto descarta los cambios de esta práctica y requiere elegir la identidad otra vez. Después de cerrar la sesión de Ubuntu o reiniciar el equipo, `entorno.sh iniciar` vuelve a preparar el entorno.

**Reanudación.** Sistemas tiene disponible el escenario inicial para revisar el relevo y decidir si acepta que B conserva LAF después de recargar el CSV anterior. Esta entrada registra una comprobación local. La revisión humana, la integración y la publicación siguen pendientes. La CI de referencia para el código funcional es la [ejecución del #44](https://github.com/victoryama-wq/indicadores_academia/actions/runs/48673636331).

## IMP-2026-12-11-002 · Revisión técnica de Usuarios y carreras · 11 de diciembre de 2026

**Estado.** El [PR #44](https://github.com/victoryama-wq/indicadores_academia/pull/44) sigue abierto sobre `main`, en `codex/directorio-saeko` a `45eac3f9344c40b064b54a410d27cbe250376a69`, con [CI aprobada](https://github.com/victoryama-wq/indicadores_academia/actions/runs/48673636331). Desarrollo completó la revisión técnica con datos ficticios. Sistemas tiene pendiente el visto bueno funcional y la autorización de integración. La base remota sigue en [`e217fca`](https://github.com/victoryama-wq/indicadores_academia/actions/runs/48659568147). La referencia publicada documentada es `64a9b55`, revisión `vistaacademia-00015-wal` y Hosting `5fdf6f595b340850`.

**Reproducción local del #44.** Se compiló su propio SHA con Node 24.14.1 y `npm run build:vista`. El paquete inicial midió 514,23 kB, 14,23 kB por encima del umbral de aviso. Con Node 22.23.5, Edge y Firestore emulado en loopback, el siguiente comando aprobó 11 pruebas, incluidas las subpruebas, con cero fallidas u omitidas. Las identidades, el CSV, el catálogo de cursos y el lector de actividades fueron ficticios.

```bash
node --test --test-concurrency=1 preview/functions/saeko-catalog.test.mjs \
  preview/functions/saeko-directory.browser.test.mjs preview/functions/directory.test.mjs \
  preview/functions/academic-cuts.browser.test.mjs
```

| Recorrido comprobado | Resultado observable |
|---|---|
| Transferir LAF y recargar el CSV original | A figuró en la propuesta del CSV y B como responsable vigente. Después de confirmar, buscar LAF devolvió a B. La misma sesión de A dejó de obtener LAF y B obtuvo únicamente LAF en 27-2 y 27-3. El historial conservó un solo movimiento de transferencia con actor y fecha. |
| Cambio concurrente y baja completa | La confirmación de una vista previa anterior a la transferencia o edición recibió 409. De dos transferencias simultáneas con la misma revisión se confirmó una. En el relevo completo con baja, la sesión anterior recibió 403 al volver a abrir el mismo enlace al corte. |
| Equivalencia y vigencia | A las 23:59:59 de Cancún del 4 de enero simulado, el listado distinguió las fichas vigente, futura y vencida. Solo la vigente obtuvo acceso. Se comprobó la vinculación COMPUB/CONPUB y el detalle del curso autorizado con exclusión por carrera y modalidad. |

El recorrido de importación, transferencia y recarga del directorio se repitió en Edge a 1440, 375 y 320 px. Para reproducirlos, usar la muestra del SHA funcional y el emulador antes de ejecutar las pruebas. [Muestra ficticia](https://github.com/victoryama-wq/indicadores_academia/blob/45eac3f9344c40b064b54a410d27cbe250376a69/scripts/fixtures/catalogo-saeko-ficticio.csv) · [Capturas de referencia del #44](https://github.com/victoryama-wq/indicadores_academia/tree/45eac3f9344c40b064b54a410d27cbe250376a69/docs/evidencia-directorio-saeko).

**Respuesta técnica preparada para el hilo COMPUB/CONPUB.** En `45eac3f` el catálogo conserva COMPUB. Al resolver la oferta y al autorizar una consulta, el servidor normaliza ambas claves con la misma función. La restricción de modalidad y grupo sigue aplicándose, y el directorio filtra la vigencia al resolver la sesión. Tras importar COMPUB, la prueba observó «Vinculada con SPAI», consultó la actividad del curso virtual CONPUB 704 (200) y recibió 403 tanto para 705 (otra carrera) como para 706 (misma carrera, presencial). El caso descrito en el hilo pasa en el emulador. Corresponde al revisor valorar la respuesta y a Sistemas aprobar el recorrido. [Hilo abierto](https://github.com/victoryama-wq/indicadores_academia/pull/44#discussion_r4880767016) · [Regla de equivalencia](https://github.com/victoryama-wq/indicadores_academia/blob/45eac3f9344c40b064b54a410d27cbe250376a69/preview/functions/moodle/offering-rules.mjs#L8-L11) · [Oferta](https://github.com/victoryama-wq/indicadores_academia/blob/45eac3f9344c40b064b54a410d27cbe250376a69/preview/functions/gateway.mjs#L147-L150) · [Autorización](https://github.com/victoryama-wq/indicadores_academia/blob/45eac3f9344c40b064b54a410d27cbe250376a69/preview/functions/access.mjs#L30-L42) · [Prueba del listado y del enlace directo](https://github.com/victoryama-wq/indicadores_academia/blob/45eac3f9344c40b064b54a410d27cbe250376a69/preview/functions/saeko-directory.browser.test.mjs#L221-L242).

**Incidencia en la CI documental anterior.** En `1fa9597` del #45 aprobó Angular. Edge falló en las medidas de Reportes en `scripts/vista-filtros.mjs`. A 1440 px midió seis posiciones horizontales para cinco columnas y a 375 px registró cuatro filas adicionales. El primer intento omitió la posterior recuperación de cortes. Al repetir el trabajo sobre el mismo SHA pasaron ambas etapas. El registro acredita la diferencia de geometría, con causa aún indeterminada. Si reaparece, conservar el intento, el ancho y la comparación de medidas antes de repetir. [Primer intento](https://github.com/victoryama-wq/indicadores_academia/actions/runs/48796914800/job/150024381474) · [Reintento](https://github.com/victoryama-wq/indicadores_academia/actions/runs/48796914800/job/150028202291).

**Reanudación.** Esta revisión actualiza el estado y la [ficha de adopción](ADOPCION-ESTANDAR.md) en el [PR documental #45](https://github.com/victoryama-wq/indicadores_academia/pull/45), rama `docs/adopcion-estandar-tecplayacar`. Sistemas debe aceptar que B conserva LAF y que la consulta efectiva coincide con el directorio después de la recarga, y autorizar el #44. Una vez integrado, Desarrollo cotejará el nuevo `main`, preservará ambas entradas y comprobará que el diferencial del #45 contiene solo los cuatro documentos de adopción. Ejecutará Validación Angular y E2E Edge en la punta conciliada antes de pasar el borrador a revisión definitiva. La ejecución de la punta actual se consulta en las [comprobaciones del #45](https://github.com/victoryama-wq/indicadores_academia/pull/45/checks). La revisión humana, la carga oficial y las operaciones de producción quedan pendientes.

## IMP-2026-12-11-001 · Adopción documental del estándar · 11 de diciembre de 2026

**Estado al preparar la entrega (Cancún).** La base integrada es `e217fca11cc326a20ad88f8447a97ffda757023a`, cierre del #43 con ambos trabajos aprobados. El desarrollo funcional activo es **Sistemas → Usuarios y carreras**, rama `codex/directorio-saeko`. El #44 sigue en revisión con Angular y Edge aprobados para `45eac3f9344c40b064b54a410d27cbe250376a69`. Su prueba recorre la importación de COMPUB y la consulta de CONPUB. El hilo de revisión continúa abierto. [CI de main](https://github.com/victoryama-wq/indicadores_academia/actions/runs/48659568147) · [CI del #44](https://github.com/victoryama-wq/indicadores_academia/actions/runs/48673636331) · [Observación y respuesta pendiente de revisión](https://github.com/victoryama-wq/indicadores_academia/pull/44#discussion_r4880767016).

**Entrega documental.** Desarrollo preparó la [ficha de adopción y evaluación del módulo](ADOPCION-ESTANDAR.md), amplió las instrucciones locales en `AGENTS.md`, enlazó la ficha desde `README.md` y añadió esta entrada. Se verificaron las dos revisiones rectoras, los manifiestos, lockfiles, reglas de rama y evidencia fechada del directorio. La rama independiente `docs/adopcion-estandar-tecplayacar` permite revisar el estándar mientras Sistemas evalúa el #44. El SHA de la entrega y los resultados propios de Validación Angular y E2E Edge se consultan en el [PR documental](https://github.com/victoryama-wq/indicadores_academia/pull/45) y en [sus comprobaciones](https://github.com/victoryama-wq/indicadores_academia/pull/45/checks).

**Comprobaciones de esta entrega.** Se resolvieron los enlaces locales de los cuatro documentos, se cotejaron las rutas fijadas a un commit y se comprobó que las entradas históricas permanecen íntegras. `git diff --cached --check` pasó. Una simulación con `git merge-tree` sobre la punta del #44 incorpora ambos diferenciales sin conflictos y conserva el orden de las entradas. El validador del rector pasó en su copia privada. Las pruebas funcionales locales y la consulta a producción se omitieron por el alcance documental.

**Última publicación documentada.** El 10 de diciembre se publicó `64a9b55` (referencia funcional `4a017e8`), con Functions `vistaacademia-00015-wal` y Hosting `5fdf6f595b340850`. La evidencia de producción figura en la entrada de ese día. Esta revisión se hizo en Git y GitHub.

**Reanudación.** Sistemas revisa búsqueda, vigencias, equivalencia y transferencia con recarga de LAF sobre la muestra ficticia del [PR #44](https://github.com/victoryama-wq/indicadores_academia/pull/44). Desarrollo coteja el resultado con la [evaluación](ADOPCION-ESTANDAR.md), atiende el hilo y actualiza este estado sobre el `main` resultante cuando se autorice la integración funcional. Para cerrar la adopción documental, conciliar ambas entradas y los enlaces del README, comprobar los dos trabajos del SHA final de la rama y obtener revisión e integración autorizadas. La carga oficial, el despliegue y la depuración siguen pendientes de autorización de Sistemas.

## Rediseño de Usuarios y carreras en revisión funcional · 10 de diciembre de 2026

La rama `codex/directorio-saeko` parte del merge `e217fca` en `main`. **Usuarios registrados** concentra la consulta, edición y transferencia. El catálogo toma las claves y los metadatos del CSV de Saeko. El directorio conserva las asignaciones confirmadas y SPAI acredita la oferta del ciclo. [Procedimiento de Sistemas](DIRECTORIO.md).

**Firestore emulado y datos ficticios.** Se revisaron 36 abreviaturas, incluidas ARQ y LARQ, 33 claves en cinco propuestas (8, 7, 6, 6 y 6), dos de Inglés excluidas y PSP sin asignar. Se comprobaron la primera importación, la cancelación, las claves contradictorias, la compatibilidad con una ficha anterior y la recarga idéntica. Tras transferir LAF, la recarga que aún propone a la titular anterior conserva el permiso de la receptora. La prueba verifica también cambio de nombre, propuesta «Sin asignar», ausencia del CSV, vigencia, restricciones, edición concurrente, consulta del ámbito en 27-2 y 27-3 y relevo completo con baja. Cada transferencia conserva actor y fecha en el historial.

**Edge.** A 1440, 375 y 320 px el recorrido abre el listado, prepara una cuenta, edita su ficha, cancela y confirma una importación, transfiere LAF y consulta el historial. Comprueba el foco de retorno, los permisos de las sesiones de origen y destino después de la recarga y el rechazo de la vista previa abierta en otra pestaña. El archivo utilizado en las pruebas y las capturas contiene únicamente ejemplos ficticios. [Listado](evidencia-directorio-saeko/listado-1440.png) · [Discrepancia tras la recarga](evidencia-directorio-saeko/discrepancia-375.png) · [Resultado del relevo](evidencia-directorio-saeko/transferencia-320.png).

**Ajustes del PR #44.** En Edge, la importación ficticia conservó `COMPUB` en el catálogo y en la ficha. El cruce de SPAI guardado en Firestore emulado vinculó la oferta `CONPUB`. Con la sesión de Coordinación, Reportes listó el curso virtual 704 y abrió su actividad ficticia por enlace directo. La misma sesión recibió 403 al pedir el curso de otra carrera (705) o el de modalidad presencial (706). Antes y después de recargar el CSV anterior se verificaron el relevo de LAF, el historial y los permisos de ambas cuentas. En el listado se comprobaron las vigencias futura, vencida y vigente con el reloj del servidor fijado al 4 de enero a las 23:59:59 de Cancún. Las tres pruebas de ancho utilizaron el mismo corte y rechazaron el ingreso de las dos fichas sin vigencia. [Listado con las tres vigencias](evidencia-directorio-saeko/listado-1440.png).

**Reproducción local.** Con la aplicación privada compilada mediante `npm run build:vista`, Edge disponible y Firestore emulado en loopback, ejecuta `node --test preview/functions/saeko-catalog.test.mjs preview/functions/saeko-directory.browser.test.mjs`. Los recorridos comprobaron con axe el listado y la vista previa en los tres anchos. La compilación conserva el aviso de presupuesto inicial de 14,23 kB. [Entorno Linux](VALIDACION-LINUX.md).

**Punto de reanudación.** Sistemas revisa el recorrido funcional del [PR #44](https://github.com/victoryama-wq/indicadores_academia/pull/44) con la muestra ficticia y valida la interpretación de propuestas y ámbitos. La importación del archivo oficial y el despliegue requieren su autorización. En producción sigue vigente `vistaacademia-00015-wal`, con Hosting `5fdf6f595b340850`.

## Portal institucional, Usuarios y carreras y Ciclos publicados · 10 de diciembre de 2026

Sistemas autorizó la publicación del [SHA `64a9b551c691d85dc79e03d046f02570bd8553be`](https://github.com/victoryama-wq/indicadores_academia/commit/64a9b551c691d85dc79e03d046f02570bd8553be), con referencia funcional [`4a017e8`](https://github.com/victoryama-wq/indicadores_academia/commit/4a017e8bf304b3a4bf797780c9194a2e1746536f). Validación Angular y E2E Edge aprobaron en el [CI del SHA publicado](https://github.com/victoryama-wq/indicadores_academia/actions/runs/48652414050). El [procedimiento reproducible](VISTA-FIREBASE.md#recursos-de-la-candidata-de-ciclos) conserva la implementación de la función y ambos lockfiles. La compilación privada terminó con un aviso de presupuesto inicial (+14,23 kB). El manifiesto del SDK contiene un único endpoint HTTPS de segunda generación, `vistaAcademia`, y una lista vacía de API requeridas.

| Recurso publicado | Hora de Cancún | Producción | Referencia para recuperación |
|---|---|---|---|
| `functions:vista-academia:vistaAcademia` | 16:53:36 | `vistaacademia-00015-wal`, lista, 100 % del tráfico | `vistaacademia-00014-juc`, antes al 100 % |
| `hosting:vista-sistemas`, canal `live` | 16:54:13 | Versión `5fdf6f595b340850`, release `1796939653266000` | Versión `0032213de1070cee`, release `1796162003188000` |

**Comprobaciones de producción.** Antes de publicar Hosting se verificaron la respuesta de la nueva revisión a Reportes (302 con la ruta y la consulta originales en `continuar`) y el rechazo de la consulta JSON anónima a `/api/perfil` (401). Se repitieron ambas lecturas tras publicar Hosting. Los cinco archivos públicos recuperados del dominio coincidieron byte por byte con el paquete. Edge mostró el ingreso con Google habilitado a 320 y 1440 px. El documento midió exactamente el ancho de cada ventana y los controles quedaron dentro de sus límites. [Captura a 320 px](evidencia-portal/produccion-ingreso-320.png) · [Captura de escritorio](evidencia-portal/produccion-ingreso-1440.png).

Service Usage confirmó Cloud Scheduler en `DISABLED`. El inventario de Functions de todas las regiones confirmó la ausencia de `depurarCiclosAcademia`. El origen y la identidad de Sistemas coincidieron con la configuración privada anterior, el enlace al secreto conservó su versión y la depuración quedó `desactivada`.

**Recorrido autenticado en producción.** Sistemas completó el ingreso con Google desde el enlace privado. Desarrollo verificó en la misma pestaña el retorno exacto a `/reportes?fuente=moodle&periodo=p02`. Reportes mostró «27-2 · Operativo», «Insumos pendientes de carga · SPAI del 27-2» y «Pendiente de lectura» en el corte. Las cuatro tarjetas de estudiantes únicos, entregas calificadas, entregas pendientes y avance mostraron «Por confirmar». En **Sistemas → Usuarios y carreras → Carreras** se seleccionó 27-1, se esperó su lectura y se cambió a 27-2. En **Sistemas → Ciclos** ambos periodos figuraban como «Habilitado». Al pulsar **Salir**, el portal volvió al ingreso. Al abrir el mismo enlace privado en esa pestaña, exigió autenticación y conservó la ruta y sus parámetros en `continuar`. El recorrido fue de consulta. [Reportes 27-2](https://indicadores-academia.web.app/reportes?fuente=moodle&periodo=p02) · [Usuarios y carreras](https://indicadores-academia.web.app/sistemas/usuarios) · [Ciclos](https://indicadores-academia.web.app/sistemas/ciclos).

**Punto de reanudación.** Sistemas puede retomar las altas de coordinadores cuando disponga de las asignaciones autorizadas. Los cierres de ciclo quedan para su momento operativo. El 30 de diciembre corresponde cargar y validar los archivos oficiales. El primer corte institucional de 27-2 queda reservado para el cruce y la verificación del 4 de enero de 2027. Al finalizar el recorrido, a las 17:01 de Cancún, se volvieron a comprobar el tráfico del 100 %, la versión y release de Hosting, la ausencia del trabajador y Cloud Scheduler deshabilitado. [Registro de la publicación y revisión documental · PR #43](https://github.com/victoryama-wq/indicadores_academia/pull/43).

Para recuperar con autorización de Sistemas, dirigir el 100 % del tráfico del servicio `vistaacademia` en `us-central1` a la revisión anterior y revertir el sitio a la versión anterior mediante el historial de Hosting. Verificar el tráfico, el ID de versión en la nueva release de restauración y el retorno al enlace privado. [Revisiones de Cloud Run](https://console.cloud.google.com/run/detail/us-central1/vistaacademia/revisions?project=indicadores-academia) · [Historial de Hosting](https://console.firebase.google.com/project/indicadores-academia/hosting/sites/indicadores-academia).

## Corrección del directorio integrada en `main` · 10 de diciembre de 2026

El [PR #41](https://github.com/victoryama-wq/indicadores_academia/pull/41) parte de `main` en `386d887`, con el código funcional consolidado en `92ec847`. Atiende las [dos observaciones del PR #38](https://github.com/victoryama-wq/indicadores_academia/pull/38#pullrequestreview-6283840283). La ficha y sus asignaciones se editan con signals y actualizaciones inmutables. Al elegir otro ciclo, **Usuarios y carreras** invalida la cobertura anterior y bloquea la confirmación hasta recibir la lectura vigente.

En Edge, con datos ficticios, la respuesta de 27-2 llegó antes que la de 27-1. Tanto con un HTTP 200 tardío como con un 503 tardío de 27-1, se conservaron la oferta y la selección de 27-2. La confirmación se envió a `/api/sistemas/cruces/p02` con la versión y la revisión de la segunda lectura. Con Firestore emulado se ejercitaron el directorio, la previsualización de las dos fichas, la transferencia con baja y la revocación de la sesión anterior. Para repetir el recorrido en el emulador, compila con `npm run build:vista` y ejecuta `node --test preview/functions/directory.test.mjs preview/functions/academic-cuts.browser.test.mjs`. [Preparación en Ubuntu](VALIDACION-LINUX.md).

**Punto de reanudación.** Sistemas puede retomar el correctivo desde el merge [`4a017e8`](https://github.com/victoryama-wq/indicadores_academia/commit/4a017e8bf304b3a4bf797780c9194a2e1746536f), cuyo árbol coincide con el SHA revisado `1e43b3c`. Antes de autorizar la publicación, corresponde verificar las altas del directorio, las reglas efectivas de Firestore y la revisión disponible para recuperación. [CI del merge en main](https://github.com/victoryama-wq/indicadores_academia/actions/runs/48644772209). La referencia publicada sigue siendo `vistaacademia-00014-juc`. El despliegue en Firebase y la activación de la depuración quedan pendientes de autorización de Sistemas.

## Consolidación del portal, directorio y ciclos en `main` · 10 de diciembre de 2026

| Cambio | SHA revisado | Merge en `main` | Validación Angular y E2E Edge |
|---|---|---|---|
| [#38 · Portal y directorio](https://github.com/victoryama-wq/indicadores_academia/pull/38) | `17bb139` | [`01f897e`](https://github.com/victoryama-wq/indicadores_academia/commit/01f897e2fbd0b2ecb98451e115d1ebccaa0b7e08) | [CI del SHA revisado](https://github.com/victoryama-wq/indicadores_academia/actions/runs/48595798323) · [CI del merge](https://github.com/victoryama-wq/indicadores_academia/actions/runs/48599500125) |
| [#39 · Ciclos, resguardo y depuración](https://github.com/victoryama-wq/indicadores_academia/pull/39) | `4037322` | [`92ec847`](https://github.com/victoryama-wq/indicadores_academia/commit/92ec847ac8629fa14ea9061c7753e79f27d02e40) | [CI del PR contra main](https://github.com/victoryama-wq/indicadores_academia/actions/runs/48601372263) · [CI del merge](https://github.com/victoryama-wq/indicadores_academia/actions/runs/48602747379) |

Tras integrar el #38, Desarrollo cambió la base del #39 a `main` y sincronizó su rama con `01f897e`. El árbol de `4037322` coincide con el de la candidata `533d87f` y con el del merge. El diferencial de 36 archivos incorpora el catálogo de ciclos, su uso en las vistas y los cortes, el resguardo, la depuración, las pruebas y sus guías. En el directorio solo cambia la selección del ciclo de la oferta. [Diferencial revisado](https://github.com/victoryama-wq/indicadores_academia/pull/39/files).

**Punto de reanudación para Sistemas.** Producción tiene como última revisión confirmada `vistaacademia-00014-juc`. Para preparar el despliegue, Sistemas debe revisar las altas autorizadas del directorio, las reglas de acceso directo a Firestore y la vía de recuperación. La publicación en Firebase y la activación de `depurarCiclosAcademia` quedan pendientes de autorización de Sistemas. El valor predeterminado de `ACADEMIA_DEPURACION` es `desactivada`. [Directorio](DIRECTORIO.md) · [Ciclos y resguardo](CICLOS-RESGUARDO.md) · [Procedimiento de Firebase](VISTA-FIREBASE.md).

El [PR #40 de cierre documental](https://github.com/victoryama-wq/indicadores_academia/pull/40) registra la integración de esta actualización. El SHA funcional de referencia para Sistemas es `92ec847`.

## Ciclos y resguardo · 10 de diciembre de 2026

En Firestore emulado, 27-3 admite alta, habilitación, cruce, corte y consulta con una identidad preparada previamente. El recorrido de cierre devuelve 410 en las cuatro rutas y las API, reabre el mismo corte y prueba dos generaciones de cierre. El reloj controlado comprueba el límite de 30 días y el reinicio del trabajador tras un lote. El ensayo conserva otro ciclo y el directorio. En Edge, Sistemas habilitó 27-3 desde el menú y la misma lectora seleccionó su carrera en las cuatro rutas, abrió la página de ciclo cerrado a 320 px y recuperó el enlace tras la reapertura. [Captura del resguardo](evidencia-portal/ciclo-cerrado-320.png). [Procedimiento e inventario](CICLOS-RESGUARDO.md).

El recorrido de Edge en Firestore emulado mantiene abierta la ficha durante el vencimiento con un reloj de navegador distinto del servidor. Comprueba el botón un milisegundo antes, en el límite y un minuto después, con el trabajador aún pendiente. El ensayo de servidor comprueba la aceptación antes del límite y el rechazo desde el vencimiento. La evidencia queda en `test-results/ciclos/plazo-vencido.png` del artefacto `playwright-edge`.

## Portal y directorio · 10 de diciembre de 2026

[Procedimiento del directorio](DIRECTORIO.md) · [Ingreso a 320 px](evidencia-portal/ingreso-320.png).

El recorrido de Edge con Firestore emulado prepara a la receptora por correo sin carreras, comprueba el rechazo del ingreso y confirma la transferencia con baja de la titular sobre un corte ficticio. Verifica el rechazo en la sesión anterior, las cifras y el detalle en la nueva, así como un único movimiento con ambas fichas. La captura está en `test-results/directorio/relevo-sin-carreras.png` del artefacto `playwright-edge`.

## Publicación de permisos y cortes de 27-2 · 9 de diciembre de 2026

**Producción.** El 9 de diciembre, de 15:26:46 a 15:28:16 de Cancún, se publicó exclusivamente `functions:vista-academia` desde [`fc9d11070133d4863a0b0727860b89a48e91a124`](https://github.com/victoryama-wq/indicadores_academia/commit/fc9d11070133d4863a0b0727860b89a48e91a124), con [CI aprobada](https://github.com/victoryama-wq/indicadores_academia/actions/runs/48379608083). Cloud Run confirmó `vistaacademia-00014-juc` lista con el 100 % del tráfico. Antes atendía `vistaacademia-00013-nev` al 100 %. Se verificaron la versión de Hosting `0032213de1070cee`, el mismo origen y UID de Sistemas y el enlace a la versión 2 del secreto.

**Firestore.** Se leyó la release activa de `cloud.firestore`, reglamento `025e452e-853c-411a-b4ec-56337ec490dc`. Las concesiones específicas pertenecen a otras colecciones. Para `academiaCortes` y sus descendientes rige la denegación recursiva de lectura y escritura. El simulador de reglas evaluó ese código con 90 casos ficticios de lectura, listado, alta, modificación y baja sobre la cabecera y cinco rutas de subcolección. Todos obtuvieron la denegación esperada. El identificador del reglamento coincidía después del despliegue.

**Acceso y recorrido en el dominio.** Inicio, Grupos y asignaturas, Seguimiento docente y Reportes devolvieron 302 al ingreso anónimo, conservando la ruta y los parámetros de 27-2. Las API de perfil y de corte devolvieron 401. Sistemas completó el ingreso con Google desde el enlace directo. Desarrollo verificó el recorrido en el dominio publicado el 9 de diciembre, con cierre de la comprobación a las 15:34 de Cancún. Google devolvió la sesión al [enlace solicitado de Reportes](https://indicadores-academia.web.app/reportes?fuente=moodle&periodo=p02). Desde allí se recorrieron Inicio, Grupos y asignaturas, Seguimiento docente y Reportes. Las cuatro vistas conservaron la fuente Moodle y el ciclo 27-2 operativo, con el aviso «Insumos pendientes de carga · SPAI del 27-2».

| Vista | Resultado observado con la cuenta de Sistemas |
|---|---|
| Inicio | Los seis indicadores, incluidos «Registros esperados» y «Sin entrega al corte», mostraron «Por confirmar». |
| Grupos y asignaturas | El listado de grupos del ciclo estaba vacío y las cuatro tarjetas de resumen mostraron «Por confirmar». |
| Seguimiento docente | La tabla indicó «Sin docentes con evidencia para esta selección». Las cuatro tarjetas de resumen mostraron «Por confirmar». |
| Reportes | Se recuperó la misma URL y la consulta «Entregas calificadas y pendientes». Estudiantes únicos, entregas calificadas, entregas pendientes y avance de calificación mostraron «Por confirmar». |

Al pulsar **Salir** se abrió el formulario de ingreso. Al reabrir el mismo enlace en esa pestaña, el dominio volvió a exigir Google y conservó el destino completo en `continuar`. El recorrido fue de consulta. El primer corte institucional continúa reservado para el cruce real. [Registro de publicación](https://github.com/victoryama-wq/indicadores_academia/pull/37).

**Perfiles e insumos.** La configuración publicada habilita exclusivamente a Sistemas. Para Coordinación y Dirección faltan, por separado, la identidad institucional Google verificada y su UID, aprobación y vigencia del perfil, estado activo y las combinaciones autorizadas de ciclo, carrera, modalidad y grupo. Sistemas debe recibirlas por canal privado antes de habilitar lectores. El cambio de ámbito sobre un histórico, la restricción de operaciones y la recuperación del corte con cero llamadas nuevas a Moodle se comprobaron con datos ficticios en Edge y Firestore emulado. [Asignaciones](PERFILES-AMBITOS.md) · [Pruebas de cortes](CORTES-ACADEMICOS.md).

**Recuperación y siguiente hito.** Para una reversión autorizada, Sistemas debe confirmar que `vistaacademia-00013-nev` sigue lista en Cloud Run, servicio `vistaacademia`, región `us-central1`, asignarle el 100 % del tráfico y verificar ingreso, retorno, vistas y salida. En 27-2 se comprobó la ausencia de cruce SPAI y de cabecera de cortes. El 30 de diciembre corresponde cargar y validar los archivos oficiales. El primer corte institucional se reserva para el cruce y la verificación real del 4 de enero de 2027. [Procedimiento de recuperación](VISTA-FIREBASE.md#recuperar-solo-la-función-en-ubuntu).

## Perfiles y cortes integrados en main · 9 de diciembre de 2026

| Cambio | SHA revisado | SHA integrado en `main` | Validaciones |
|---|---|---|---|
| [PR #34 · Permisos por perfil y ámbito](https://github.com/victoryama-wq/indicadores_academia/pull/34) | `34dc884` | `78186d299d207d83425aec8e5b05fe0346067c8b` | [CI del PR](https://github.com/victoryama-wq/indicadores_academia/actions/runs/48364859806) · [CI de main](https://github.com/victoryama-wq/indicadores_academia/actions/runs/48376404222) |
| [PR #35 · Cortes académicos recuperables](https://github.com/victoryama-wq/indicadores_academia/pull/35) | `e0323e1` | `ab4ed02aba7c1a900f03accdce56f0f0991df93c` | [CI del PR contra main](https://github.com/victoryama-wq/indicadores_academia/actions/runs/48376466983) · [CI de main](https://github.com/victoryama-wq/indicadores_academia/actions/runs/48378009036) |

Desarrollo revisó ambos PR en ese orden. El diferencial del #35 contra `78186d2` contiene los cortes, su integración con las vistas, las pruebas y la documentación. El árbol integrado coincide con el probado en el PR. Validación Angular y E2E Edge comprobaron ambas compilaciones, las pruebas unitarias, los recorridos de navegación y el acceso a cortes con Firestore emulado.

### Cambio de permiso al reabrir el mismo corte histórico

Se guardaron dos cortes ficticios de 27-2. El enlace de Reportes fijaba el identificador del primero y su actividad 70, con 33 % de avance. El corte más reciente tenía 25 %. Coordinación mantuvo la misma cookie de sesión cuando su asignación cambió de DEMO a OTRA. Dirección conservó su autorización DEMO durante todo el recorrido.

| Identidad y momento | Listado de imparticiones | Indicadores de Reportes | Detalle de la actividad | Llamadas nuevas a Moodle |
|---|---|---|---|---:|
| Coordinación antes del cambio | Curso 701 | 3 personas, 1 calificada, 2 pendientes, 33 % | 3 filas, HTTP 200 | 0 |
| Coordinación después del cambio | Vacío | Cuatro tarjetas «Por confirmar» | Detalle ausente de la vista, HTTP 403 | 0 |
| Dirección antes y después del cambio | Curso 701 en ambas aperturas | 3 personas, 1 calificada, 2 pendientes, 33 % | 3 filas y HTTP 200 en ambas aperturas | 0 |

Comprobado en Ubuntu con Edge y Firestore emulado mediante `node --test preview/functions/academic-cuts.browser.test.mjs`. La prueba cuenta las búsquedas de cursos y las lecturas de catálogos y actividades. [Prueba reproducible](../preview/functions/academic-cuts.browser.test.mjs) · [Recuperación y cobertura](CORTES-ACADEMICOS.md).

**Punto de reanudación.** El siguiente paso corresponde a Sistemas. Preparar las [asignaciones institucionales](PERFILES-AMBITOS.md), comprobar el acceso de la función y las reglas de acceso directo a Firestore, registrar la revisión activa y la vía de recuperación, y publicar exclusivamente `functions:vista-academia` conforme a la [guía de Firebase](VISTA-FIREBASE.md). La última publicación registrada corresponde a `84a785f`, revisión `vistaacademia-00013-nev`. El despliegue de los PR #34 y #35 está pendiente.

## Consolidación en main y preparación de 27-2 · 9 de diciembre de 2026

**Filtros institucionales y navegabilidad aprobados por Coordinación Académica el 8 de diciembre.** El [PR #32](https://github.com/victoryama-wq/indicadores_academia/pull/32) integró la aplicación en [main, SHA 15d6387](https://github.com/victoryama-wq/indicadores_academia/commit/15d63871f5faed40d335e423cf696b88189f7d3a). Sustituye al [PR #30 de filtros](https://github.com/victoryama-wq/indicadores_academia/pull/30) y al [PR #31 del libro de calificaciones](https://github.com/victoryama-wq/indicadores_academia/pull/31). La [CI del PR](https://github.com/victoryama-wq/indicadores_academia/actions/runs/48332064182) corresponde a `d0e3133`. La [CI del merge](https://github.com/victoryama-wq/indicadores_academia/actions/runs/48333710487) corresponde a `15d6387`.

**Publicación vigente.** Aplicación `84a785f`, revisión `vistaacademia-00013-nev` al 100 % y Hosting `0032213de1070cee`. Codex comparó el árbol de aplicación y el paquete de la revisión activa con el código consolidado. La coincidencia permitió conservar el despliegue del 8 de diciembre.

**Siguiente hito.** La [matriz de preparación institucional](AUDITORIA-PREPARACION-27-2.md) identifica las dependencias de población, cobertura de actividades, permisos por ámbito, históricos, volumen y costos. Sistemas, Escolares y Coordinación cargarán y validarán los archivos oficiales el **30 de diciembre de 2026**. El **4 de enero de 2027** corresponde al cruce, la verificación institucional y la puesta en operación con el alcance acreditado.

## Comprobación previa a la consolidación

Sistemas comunicó el visto bueno el 9 de diciembre y autorizó la consolidación.

Desarrollo reconstruyó la combinación de los PR #30 y #31 desde sus puntas `afe5816` y `a8282c9`. El código combinado de aplicación y Functions coincide con `01f9617`. El único conflicto de la reconstrucción correspondió a este registro documental. La modificación funcional posterior fue la corrección de las tarjetas en `84a785f`. Desde esa publicación hasta `0a02e8d` solo cambiaron documentos.

## Antecedente de publicación de la corrección responsiva · 8 de diciembre de 2026

**Estado al finalizar el despliegue del 8 de diciembre.** Candidata publicada y remitida a Coordinación. El cierre de la revisión figura al inicio de este documento.

Codex verificó el [SHA 84a785f842a0132cee73a3fcac87ff27f4273803](https://github.com/victoryama-wq/indicadores_academia/commit/84a785f842a0132cee73a3fcac87ff27f4273803) de [la rama conjunta](https://github.com/victoryama-wq/indicadores_academia/tree/codex/integracion-30-31). La [CI manual](https://github.com/victoryama-wq/indicadores_academia/actions/runs/48148756792) aprobó [Validación Angular](https://github.com/victoryama-wq/indicadores_academia/actions/runs/48148756792/job/147769849334) y [E2E Edge](https://github.com/victoryama-wq/indicadores_academia/actions/runs/48148756792/job/147769848651) para ese SHA. Localmente y en CI pasaron ambas compilaciones, 66 pruebas Angular, 4 de compatibilidad, 31 del lector, 14 de Functions y reportes, 5 del emulador, 37 E2E, el piloto ficticio y 26 comprobaciones de la vista privada. El paquete inicial mantiene un aviso de tamaño (504,77 kB demo y 504,70 kB vista frente a 500 kB).

En Edge local se midieron las etiquetas, cifras, estados y notas en 49 combinaciones de vista y ancho. Los seis fallos originales de Inicio a 320 px desaparecieron. Se verificaron el cero y «Sin criterio de plazo» donde corresponden. En las cuatro vistas se contrastaron los filtros con sus referencias a 320, 360, 375, 390, 768, 1024 y 1440 px. Se conservaron los nueve campos generales, cinco compactos y la distribución de cada ancho. La [galería de prueba](evidencia-tarjetas/README.md) usa datos ficticios. El equipo de Sistemas conserva las capturas en `~/Desarrollo/responsive-academia-20261208/index.html`.

**Cotejo adicional del catálogo SPAI.** A las 15:08:21 de Cancún se contrastó la exportación ODS 27-1 facilitada el día 8 con la versión activa de Firestore. La fila 447 de la hoja, entre 730 asignaciones, coincide por número 5, título normalizado y grupo base con el curso 4377. «Comparte con» y «Matrícula(s)» están vacíos. El ciclo se identifica por el grupo y el nombre del archivo. La fecha del archivo no acredita el corte de Saeko. Sistemas deja para una fase posterior la descarga del padrón activo desde Saeko y la conciliación de identidades. Hasta entonces se mantiene el alcance de la impartición y el estado por confirmar para el grupo.

**Publicación técnica de Codex.** El 8 de diciembre de 2026, de 15:08:47 a 15:10:15 de Cancún, se desplegó únicamente `functions:vista-academia`. El servicio pasó de `vistaacademia-00012-waw` a `vistaacademia-00013-nev` con el 100 % del tráfico. Se conservaron Hosting `0032213de1070cee`, release `1796162003188000`, configuración privada y acceso al secreto existente. A las 15:10:23 las cuatro rutas anónimas devolvieron 302 con retorno íntegro y las dos API privadas respondieron 401. [Recuperación de la función](VISTA-FIREBASE.md#recuperar-solo-la-función-en-ubuntu).

**Verificación del dominio.** Entre las 15:10 y las 15:12 de Cancún, Codex comprobó el ingreso con la sesión institucional de Sistemas y el retorno a [Inicio 27-2](https://indicadores-academia.web.app/inicio?fuente=moodle&periodo=p02). Con SPAI pendiente y seis estados «Por confirmar» de 20 px, se midieron 1, 2, 2, 2, 3, 3 y 6 columnas a 320, 360, 375, 390, 768, 1024 y 1440 px respectivamente en el navegador integrado. Ningún contenido se desbordó. A 1440 px, Inicio, Grupos y Seguimiento docente conservaron nueve filtros en cuatro columnas y Reportes cinco compactos en una fila. Los campos miden 50 px de alto. Al salir se volvió a exigir el ingreso. Las capturas y medidas del dominio se conservan fuera del repositorio en la galería de Sistemas.

**Siguiente paso.** Coordinación revisará la candidata publicada. Se mantienen abiertos [PR #30](https://github.com/victoryama-wq/indicadores_academia/pull/30) y [PR #31](https://github.com/victoryama-wq/indicadores_academia/pull/31), con integración en `main` pendiente de autorización.

## Corrección de tarjetas y conciliación parcial · 8 de diciembre de 2026

En `codex/integracion-30-31` las tarjetas compartidas pasan a una columna por debajo de 360 px. El texto de estado usa 1,25 rem y las cifras conservan 29 px en móvil y 30 px en escritorio. Se mantienen los filtros, consultas y reglas de población. [Prueba de regresión y capturas ficticias](evidencia-tarjetas/README.md). La referencia publicada antes del cambio es `vistaacademia-00012-waw`.

### Auditoría del grupo 27-1 LAF 11 01a · hora de Cancún

- **Saeko.** El [cotejo del 1 de diciembre](#cotejo-por-identidad-del-grupo-27-1-laf-11-01a) registró 19 esperados entre 2,611 matrículas activas, sin fecha de corte confirmada. Las 19 estaban en la tarea junto con una adicional. El informe agregado no contiene el padrón para repetir el cruce individual.
- **SPAI.** Exportación de referencia del 12 de noviembre. Lectura de Firestore el 8 de diciembre a las 14:59:22, versión 1, cruce del 1 de diciembre a las 17:02:08. Entre 730 filas se comprobó un único vínculo del curso 4377 con la asignatura 5 y el grupo base indicado, sin grupo compartido. La versión persistida no almacena el listado de matrículas individuales.
- **Moodle.** Consulta de solo lectura de 14:58:45 a 14:58:46 del 8 de diciembre. Se compararon las inscripciones del curso (todas, activas y suspendidas), los participantes de la tarea 21491 y el último intento por usuario. De 21 cuentas activas, 19 tienen matrícula académica única, una corresponde al servicio y otra tiene rol docente editor sin matrícula identificable. Estas dos últimas no participan. Las 19 identidades académicas coinciden exactamente con los 19 participantes y los 19 envíos vigentes. Hay cero participantes sin envío, cero envíos ajenos a la tarea y cero inscripciones suspendidas visibles. La foto actual no ofrece un historial de retiros.

**Decisión pendiente de Sistemas y Escolares.** La diferencia de totales desapareció. Falta comprobar las altas, ausencias y posibles sustituciones frente a Saeko por matrícula exacta del mismo ciclo y corte. El cero observado en la tarea no habilita «Sin entrega» del grupo. Mantener los indicadores por confirmar y el alcance de curso hasta conciliar destinatarios, excepciones y vigencia, con revisión del responsable antes de cambiar reglas.

## Antecedente de la publicación inicial del 8 de diciembre de 2026 · Cancún

**Estado al finalizar el despliegue del 8 de diciembre.** Candidata publicada y remitida a Coordinación. El cierre de la revisión figura al inicio de este documento.

La [rama conjunta](https://github.com/victoryama-wq/indicadores_academia/tree/codex/integracion-30-31) contiene la [aplicación 01f96175c52b2ae11abdc74c18840ee1435b317e](https://github.com/victoryama-wq/indicadores_academia/commit/01f96175c52b2ae11abdc74c18840ee1435b317e). El [workflow manual](https://github.com/victoryama-wq/indicadores_academia/actions/runs/48139047554) evaluó ese SHA. [Validación Angular](https://github.com/victoryama-wq/indicadores_academia/actions/runs/48139047554/job/147735312907) aprobó ambas compilaciones, 66 unitarias, 4 de compatibilidad, 31 del lector, 14 de Functions y reportes y 5 del cruce emulado. [E2E Edge](https://github.com/victoryama-wq/indicadores_academia/actions/runs/48139047554/job/147735312567) aprobó 37 E2E, el piloto y 25 comprobaciones privadas con datos ficticios. La compilación privada avisó de 504,57 kB frente a 500 kB.

**Verificación técnica de Codex desde Ubuntu.** Entre las 14:18:23 y las 14:19:36 se actualizó exclusivamente `vistaAcademia` de `vista-academia`, Node 22, us-central1. Cloud Run pasó del 100 % en `vistaacademia-00011-kiv` al 100 % en `vistaacademia-00012-waw`. La revisión anterior correspondía al 5 de diciembre y se comprobó directamente antes de publicar. Hosting conservó la versión `0032213de1070cee` y release `1796162003188000`. La función conserva el origen, el UID autorizado y el acceso a la versión 2 habilitada del secreto. [Procedimiento de recuperación](VISTA-FIREBASE.md#recuperar-solo-la-función-en-ubuntu).

**Cotejo técnico de Moodle.** Curso 4377, tarea 21491, módulo 51941, ensayo 27-1, todos en el ámbito de la impartición. A las 14:19:51 y 14:20:12 se contrastaron las respuestas de Moodle y el lector del SHA publicado en el equipo de Sistemas, usando las mismas respuestas en memoria en cada corte. No se conservaron filas personales. Estos controles son independientes de la sesión de navegador.

| Indicador | 5 dic | Moodle 8 dic | Lector 8 dic |
|---|---:|---:|---:|
| Entregas recibidas | 20 | 19 | 19 |
| Calificadas en la actividad | 1 | 1 | 1 |
| Pendientes en la actividad | 19 | 18 | 18 |
| Pendientes con nota en el libro | 19 | 18 | 18 |
| Avance redondeado | 5 % | 5 % | 5 % |

En el segundo corte se identificaron 19 matrículas académicas activas, 19 participantes y 19 identidades con envío vigente, sin duplicados. Las 18 notas de pendientes se reconocen sin promover esas entregas a calificadas. No hubo notas cero en la muestra real. La prueba ficticia de CI comprueba el cero. La evidencia agregada no establece por qué cambió la población desde el día 5.

**Dominio y revisión.** Las cuatro rutas devolvieron 302 al ingreso anónimo conservando el destino y los parámetros. Las dos API privadas devolvieron 401 al solicitar JSON. La consulta de metadatos de solo lectura confirmó la versión completa en 27-1 y ausencia del documento de cruce en 27-2. Sistemas completó el ingreso con Google y Codex confirmó el regreso al enlace con todos sus parámetros. En Reportes, «Todos en mi ámbito» y «Actividad integradora (Tarea)», el corte de las 14:23:41 de Cancún mostró los mismos agregados de las dos lecturas anteriores. Se comprobaron 19 filas distintas, 1 calificada y 18 pendientes con nota. La apertura de la cifra 18 llevó el foco al encabezado de la tarea 21491. Al volver se recuperaron el foco, el filtro y la hora. La ruta Inicio del ensayo permitió volver a la misma consulta. Al salir y reabrir el enlace a las 14:27 se exigió nuevamente el ingreso.

**Diseño en el dominio.** Se recorrieron las cuatro vistas de 27-2 en el navegador integrado de Ubuntu a 1440, 375 y 320 px. Se mantuvieron «Insumos pendientes de carga», «Pendiente de lectura» y las tarjetas «Por confirmar», sin cifras del ensayo. Inicio, Grupos y Seguimiento docente presentan nueve filtros en cuatro columnas de escritorio. Reportes muestra cinco en una fila y otros cuatro al abrir Más filtros. En móvil los campos se apilan. En los doce casos se midieron 50 px de alto por campo y no se detectó desplazamiento horizontal del documento.

**Incidencia detectada en la revisión 00012.** A 320 px en Inicio, «confirmar» ocupa 131 px en un espacio de 103 px y rebasa las seis tarjetas. A 375 px permanece dentro de la tarjeta con poco margen. A 390, 768 y 1440 px cabe en el espacio del valor. Desarrollo debe ajustar y probar el texto de los estados largos en la siguiente revisión autorizada, sin alterar la cuadrícula de filtros. No se cambió ni se volvió a publicar la aplicación durante el recorrido. Las evidencias del dominio están fuera del repositorio en `~/Desarrollo/publicacion-academia-20261208/dominio/index.html`. Sistemas y Escolares podrán contrastar la variación de población con el padrón del mismo corte.

**Enlaces para Coordinación.** Revisar [Inicio](https://indicadores-academia.web.app/inicio?fuente=moodle&periodo=p02), [Grupos](https://indicadores-academia.web.app/grupos?fuente=moodle&periodo=p02), [Seguimiento docente](https://indicadores-academia.web.app/docentes?fuente=moodle&periodo=p02), [Reportes 27-2](https://indicadores-academia.web.app/reportes?fuente=moodle&periodo=p02&reporte=entregas) y [Tarea 27-1](https://indicadores-academia.web.app/reportes?fuente=moodle&periodo=p01&reporte=entregas&tipoReal=tarea). Coordinación mantiene pendiente el visto bueno. La integración en main y el cierre de los PR #30 y #31 requieren confirmación del responsable.

## Antecedente de la candidata conjunta local · 7 de diciembre de 2026

**Lista para revisión de Coordinación.** La rama local `codex/integracion-30-31` está en `~/.codex/worktrees/academia-30-31/indicadores_academia`. Al preparar la candidata, HEAD conservaba el [PR #30](https://github.com/victoryama-wq/indicadores_academia/pull/30) en `afe5816`. El [PR #31](https://github.com/victoryama-wq/indicadores_academia/pull/31) en `a8282c9`, la prueba común y la documentación se incorporaron inicialmente en el índice antes del commit del día 8. La base de ambos PR es `ace6e79`, integración del PR #29. La [CI de filtros](https://github.com/victoryama-wq/indicadores_academia/actions/runs/47540374452) y la [CI del libro](https://github.com/victoryama-wq/indicadores_academia/actions/runs/47548939462) corresponden a sus ramas individuales.

**Validación técnica en Ubuntu.** Pasaron ambas compilaciones, 66 pruebas Angular, 4 de compatibilidad, 31 del lector, 14 de acceso y reportes, 5 del cruce con Firestore emulado, 37 E2E en Edge y 25 comprobaciones de la vista privada. Pasaron también el piloto ficticio y la navegación de la demo sin errores de consola. La primera ejecución privada recibió SIGTERM durante 320 px. La repetición completa terminó sin fallos ni omisiones. Los paquetes iniciales de demo y vista midieron 504,63 y 504,57 kB frente al aviso de 500 kB.

En el ensayo ficticio 27-1, la actividad registra 20 entregas, 1 calificada y 19 pendientes. Las 19 tienen nota en el libro. El avance sigue en 5 %. Al volver al resumen se conserva el foco, el filtro unificado y el corte. Al cambiar a 27-2 se recuperan las cifras del ciclo operativo simulado sin arrastrar el detalle del ensayo. Las 39 capturas de filtros mantienen las dimensiones del PR #30 a 1440, 375 y 320 px. [Procedimiento Linux y criterios de revisión](VALIDACION-LINUX.md).

**Siguiente paso.** Coordinación revisará `GALERIA.html` y Desarrollo revisará el diff y `INFORME.md` en `~/Desarrollo/candidata-indicadores-30-31-20261207/` del equipo Ubuntu. No hubo publicación ni lectura institucional. La última publicación documentada sigue en `b471666`. Antes de una fase de publicación autorizada, Sistemas deberá comprobar la autenticación operativa y la configuración privada. La CLI de Firebase tiene una cuenta local registrada. Google Cloud CLI no está disponible en esta sesión.

## Revisión visual de los filtros institucionales

La rama `fix/filtros-institucionales` restaura los paneles aprobados de Inicio, Grupos y asignaturas, Seguimiento docente y Reportes. La [comparación en Edge](evidencia-filtros-institucionales/README.md) enfrenta cada panel con su referencia simulada al mismo ancho. El ensayo del 27-2 usa insumos ficticios y mantiene el corte de Cancún al navegar. Coordinación revisará las capturas antes de la integración. La carga y el cotejo institucionales siguen el calendario del 27-2.

## Antecedente del PR #31 · Estado de la entrega y nota en el libro

La rama `feat/reportes-nota-libro-tarea` parte de `ace6e79` y se preparó por separado de los filtros del PR #30. En **Reportes → Entregas calificadas y pendientes**, la tarjeta describe «Recibidas y pendientes de calificar en la actividad» e indica cuántas ya tienen nota en el libro. El detalle muestra ambos datos por entrega del mismo corte.

**Cotejo del 5 de diciembre de 2026 a las 12:32:17 de Cancún.** En **27-1 → Todos en mi ámbito**, curso `4377`, tarea `21491`, módulo `51941`, se contrastó el lector local con las respuestas de solo lectura de Moodle en el mismo intervalo. Se compararon los envíos vigentes y la tabla de participantes activos identificados por matrícula con el ítem principal de la tarea en el libro. Se excluyó la cuenta técnica. La evidencia conservada es agregada.

| Indicador de la tarea | Moodle | Reporte |
|---|---:|---:|
| Entregas recibidas | 20 | 20 |
| Calificadas en la actividad | 1 | 1 |
| Pendientes de calificar en la actividad | 19 | 19 |
| De las pendientes, con nota registrada en el libro | 19 | 19 |
| Avance de calificación en la actividad | 5 % | 5 % |

Para una entrega vigente enviada, la tabla de Moodle aporta `submitted`, `submissionstatus` y `requiregrading` mediante `mod_assign_list_participants`. Se cruza por identidad con `gradereport_user_get_grade_items` para el mismo curso, módulo, instancia e ítem principal de tipo `assign`. Una nota de cero está registrada. Un valor nulo en un ítem visible y verificable confirma ausencia de nota. Un ítem ausente, duplicado, oculto, desactualizado o con lectura restringida queda por confirmar. El libro aporta contexto y cada entrega cuenta una sola vez.

**Revisión pendiente.** Sistemas puede reproducir la consulta con el filtro **Actividad integradora (Tarea)**. Las pruebas ficticias cubren un reintento, nota cero, ausencia confirmada, lectura incompleta y regreso al mismo corte. El cotejo institucional se hizo por servicio web. La revisión de esta versión en Firebase queda pendiente. «Sin entrega» del grupo `27-1 LAF 11 01a` continúa pendiente de conciliación con Escolares.

## Antecedente del PR #29 · Corte común de Coordinación para 27-2

**Visto bueno funcional.** Sistemas comunicó la aprobación de Coordinación Académica de las cuatro vistas y su observación de nomenclatura. En el filtro y en el desglose por tipo, «Actividad integradora (Tarea)» reúne los registros `tarea` e `integradora`. En ENF-301 se esperan 18 calificadas, 6 pendientes, 6 sin entrega y 0 sin evidencia. La cifra de pendientes abre las seis entregas de Plan de cuidados. Las actividades conservan su nombre propio. En el ensayo mixto de Ejecutiva, una persona con dos actividades calificadas figura una vez en la consulta de estudiantes. En la prueba completa del ciclo simulado se identifican 42 estudiantes con tarea o integradora calificada. Se mantiene el calendario institucional acordado para 27-2.

Ampliación para revisión funcional del 5 de diciembre de 2026 en la rama `feat/reportes-entregas-moodle`, a partir de `06f06bba6e7d4ddb7cb4480e0cabd95b602f75c4` del [PR #29](https://github.com/victoryama-wq/indicadores_academia/pull/29). La candidata anterior y su CI corresponden a ese commit. El cruce oficial y la cobertura del **27-2** siguen pendientes.

**Qué comparten las cuatro vistas.** La sesión privada recoge las tareas visibles de las imparticiones vinculadas en la misma revisión de SPAI. El lector verifica curso y actividad y excluye la cuenta técnica. Las solicitudes se distribuyen entre un máximo de tres cursos a la vez. Una modificación de la revisión durante la lectura invalida el lote. Los identificadores de estudiante son seudónimos específicos de esa lectura. Los filtros operan en memoria sobre el mismo conjunto para **Todos en mi ámbito** y para la **carrera de la impartición**. Las etiquetas de corte usan Cancún. En un lote con varias horas de lectura se muestran el inicio y el final del intervalo. La consulta por fecha requiere un corte disponible en la pestaña.

| Recorrido de Coordinación | Qué permite comprobar |
| --- | --- |
| Inicio → Pendientes de calificar → Reportes → actividad | Identificar las entregas recibidas pendientes que sustentan la tarjeta. Volver conserva los filtros y el corte. |
| Grupos y asignaturas → grupo → impartición → actividad | Revisar el vínculo SPAI. Mientras falte el padrón conciliado del grupo, las cifras quedan por confirmar. El enlace a la impartición completa permite consultar las entregas con su ámbito de curso explícito. |
| Seguimiento docente → buscar → Ver detalle | Consultar las tareas de la impartición con responsable declarado en SPAI. Un pendiente sin criterio institucional de calificación cuenta en el total y muestra «Sin criterio de plazo» en vencidos y en plazo. |
| Reportes → estudiantes con tarea calificada / entregas / docentes con pendientes | Contar personas por identidad y entregas por par estudiante–actividad. El avance usa la suma de calificadas dividida entre la suma de calificadas y pendientes. La consulta de personas con tarea calificada incluye tareas y actividades integradoras con al menos una calificación registrada. |

Las nuevas cargas conservan docente y modalidad del XLSX. Las versiones anteriores que omitían esos campos dejan la atribución pendiente. **Registros esperados** y **Sin entrega** requieren que el lector acredite la población destinataria de la actividad. La adscripción del curso en SPAI por sí sola no acredita la población del grupo. El desglose identifica las actividades que aportan al subtotal y las que quedaron sin cobertura. Las cifras del foro y examen de Unidad 1 siguen disponibles en el ensayo 27-1. Para el operativo 27-2, el lector de esta entrega cubre tareas individuales de Moodle. Los datos simulados se eligen como fuente separada.

**Aceptación con datos ficticios.** Dos cursos de una carrera comparten un estudiante. Balance tiene una entrega pendiente sin fechas. Costos tiene dos entregas calificadas. El total de carrera es dos estudiantes distintos, tres entregas, dos calificadas, una pendiente y **67 %**. Inventario, con lectura válida vacía, muestra cero. La tarea con lectura fallida y el grupo sin población acreditada muestran «Por confirmar». La suite de la función comprueba la proyección seudónima y la nota registrada de cero. No hubo lectura ni escritura institucional del 27-2 durante esta validación.

<a id="aceptacion-cuatro-vistas"></a>

### Recorrido de aceptación para Coordinación

Este recorrido usa dos cursos ficticios del ciclo 27-2. El corte simulado es el **4 de enero de 2027 a las 10:00 de Cancún**. Para reproducirlo en la raíz del proyecto, prepara la vista con Node 24.14.1 (`npm ci` y `npm run build:vista`). Con Node 22 ejecuta `npm ci --engine-strict --prefix preview/functions` y después `node scripts/vista.browser.mjs --revision-coordinacion`. Se abre Microsoft Edge en Reportes con el cruce y el ingreso de prueba preparados. Cierra la pestaña al terminar.

1. En **Reportes → Entregas calificadas y pendientes → Alcance del reporte**, selecciona la carrera **Demo**. Las tarjetas muestran **2 estudiantes únicos, 2 calificadas, 1 pendiente y 67 % de avance**. Un estudiante participa en ambos cursos. Las tres entregas corresponden a tres pares estudiante–actividad distintos.
2. En **Grupos y asignaturas → 27-2 DEMO A**, identifica **21 · Contabilidad Demo** y **22 · Costos Demo**. La población del grupo está pendiente de conciliación. Pulsa **Volver a grupos** para recuperar el alcance de carrera.
3. En **Inicio**, comprueba **3 entregas recibidas** y abre **Pendientes de calificar**. En el desglose de **Reportes**, pulsa el **1** de **Balance Demo**. En Reportes, la fila identifica al Estudiante 1 como pendiente en la actividad y muestra el cero registrado en el libro. Comprueba el corte y pulsa **Volver al resumen**. El foco vuelve a la cifra que abrió la actividad.
4. En **Seguimiento docente → Docente Alfa → Ver detalle**, abre el pendiente de **Balance Demo**. Comprueba el mismo estudiante pendiente, la carrera y el mismo corte. El desglose de la nota se consulta en Reportes. **Sin criterio de plazo** indica que el pendiente está acreditado y falta el criterio para clasificarlo como vencido o en plazo.
5. En el desglose de **Reportes**, **Inventario Demo** muestra **0** porque la lectura completa acredita que no se recibió ninguna entrega. Una lectura fallida muestra **Por confirmar**. En Grupos, aparece también **Por confirmar** mientras falte acreditar la población. Los subtotales de carrera identifican su cobertura parcial.

La prueba automatizada del mismo recorrido es `npm run test:vista:ui`. Usa identidades de prueba a 1440, 375 y 320 px. El cotejo institucional del 27-2 corresponde a la operación de Sistemas del 4 de enero.

**Validación local del 5 de diciembre (Windows).** Pasaron `npm run build`, `npm run build:vista`, 60 pruebas Angular, 4 de compatibilidad y 29 del lector. Con Node 22 y Firestore emulado pasaron las 18 pruebas de la función, del reporte y del cruce. En Edge pasaron los 36 E2E de la demo, el recorrido del piloto Moodle y las 19 comprobaciones de la vista privada a 1440, 375 y 320 px. La prueba privada siguió el mismo pendiente desde Inicio hasta la actividad y el detalle docente, verificó las tres consultas de Reportes y el grupo sin población conciliada. Una primera ejecución móvil detectó que la prueba reabría el selector Material durante su cierre. La regresión espera a que termine de cerrarse. La compilación privada completó con aviso de tamaño inicial de 503,83 kB frente al umbral de 500 kB. La verificación corresponde a la copia local, con datos e identidades ficticias.

**Siguiente paso.** Coordinación y Sistemas pueden revisar las cuatro rutas en la copia local. El **30 de diciembre de 2026**, Sistemas cargará y validará los archivos oficiales del 27-2, incluidos el responsable y la modalidad. El **4 de enero de 2027**, ejecutará el cruce, revisará las excepciones y comparará las cifras de las cuatro vistas con Moodle para la misma carrera, actividades y corte. Se registrarán entonces los conteos institucionales, las actividades omitidas y las diferencias de población. El curso 4377 y las 559 imparticiones vinculadas pertenecen únicamente al ensayo 27-1.

### Candidata anterior del PR #29

**Candidata operativa 27-2 en revisión funcional en el [PR #29](https://github.com/victoryama-wq/indicadores_academia/pull/29).** La cobertura institucional del 27-2 está pendiente. La aplicación publicada sigue en `b471666`. Las 559 imparticiones vinculadas y la lectura del curso `4377` corresponden al ensayo del **27-1**.

En la candidata, Sistemas entra en la vista privada de Coordinación y abre **Reportes → Entregas calificadas y pendientes**. La entrada predeterminada selecciona Moodle institucional y 27-2. El panel, las cuatro tarjetas y el desglose son los de la vista aprobada. **Datos simulados** permite consultar el ejemplo por separado. Los accesos al cruce y al piloto técnico están en el menú **Sistemas**.

| Fecha en Cancún | Responsable y operación | Evidencia que registrar |
| --- | --- | --- |
| 30 de diciembre de 2026 | Sistemas carga y valida los archivos oficiales del 27-2 y guarda el XLSX de SPAI en **Sistemas → Cruce por ciclo → 27-2 → Guardar insumo validado**. | Versión de SPAI del ciclo. Reportes pasa de «Insumos pendientes de carga» a «Insumos cargados, cruce pendiente». |
| 4 de enero de 2027 | Sistemas ejecuta el cruce de esa versión, revisa excepciones y coteja las actividades con Moodle desde Reportes de Coordinación. | Versión, fecha y hora de Cancún, imparticiones vinculadas y excepciones. Por actividad, registrar curso, tarea, corte, conteos de ambas fuentes y diferencias. |

«Cruce ejecutado» acredita la vinculación de imparticiones y cursos. Para comprobar entregas se selecciona una asignatura vinculada y una tarea de su catálogo. Solo una lectura del ciclo, curso y actividad seleccionados permite mostrar cifras. Las cuatro tarjetas indican «Por confirmar» cuando falta esa lectura. Una tarea leída sin entregas muestra cero calificadas, cero pendientes y «Sin entregas» en avance. La atribución de «Sin entrega» al grupo del ensayo sigue pendiente de conciliación con Escolares.

**Evidencia de la candidata con datos ficticios.** Edge recorrió la compilación privada a 1440, 375 y 320 px. Se probaron los tres estados del ciclo, la apertura por nombre y por cifra de pendientes, el regreso con foco y corte conservados, una lectura válida en cero, una tarea sin cobertura, un fallo de lectura y el cambio al ensayo 27-1. Las capturas de la columna «Lectura» usan una asignatura y una entrega ficticias para revisar la presentación.

Comprobaciones locales en Windows el 4 de diciembre: ambas compilaciones completadas, 58 pruebas Angular, 4 de compatibilidad y 29 del lector aprobadas. Pasaron 17 pruebas de la función con Node 22 y Firestore emulado, 36 E2E de la demo, el recorrido del piloto Moodle y las 19 comprobaciones de la suite Edge de la vista privada. La compilación privada emitió un aviso de tamaño inicial (502,75 kB frente a 500 kB). Los resultados de Ubuntu se consultan en las comprobaciones del PR. El cotejo institucional más reciente de este recorrido sigue siendo el del **27-1** documentado a continuación.

| Ancho | Vista aprobada con datos simulados | 27-2 antes de la carga | Lectura de prueba |
| --- | --- | --- | --- |
| 1440 px | [Aprobada](evidencia-reportes-27-2/aprobada-simulada-1440.png) | [Insumos pendientes](evidencia-reportes-27-2/operativo-pendiente-1440.png) | [Asignatura y tarea](evidencia-reportes-27-2/operativo-con-lectura-demo-1440.png) |
| 375 px | [Aprobada](evidencia-reportes-27-2/aprobada-simulada-375.png) | [Insumos pendientes](evidencia-reportes-27-2/operativo-pendiente-375.png) | [Asignatura y tarea](evidencia-reportes-27-2/operativo-con-lectura-demo-375.png) |

**Ensayo del recorrido de Entregas calificadas y pendientes con Moodle real.** El [PR #29](https://github.com/victoryama-wq/indicadores_academia/pull/29), rama `feat/reportes-entregas-moodle`, parte del cierre documental `82854c9`. Coordinación puede revisar la consulta, el desglose por tipo y el regreso desde **Actividad Integradora**. La aplicación publicada continúa en `b471666`. Las consultas de estudiantes y docentes y su integración en Inicio y Seguimiento corresponden a hitos posteriores.

### Validación local de la consulta · 3 de diciembre de 2026

Con la compilación privada local en Edge y una lectura institucional de solo lectura del curso `4377`, el corte fue **17:08:05 de Cancún**. El navegador recibió los agregados del lector en memoria. El acceso se simuló para probar esta compilación. Las cifras coincidieron con la verificación en producción de las 16:44:16.

| Selección | Estudiantes únicos | Calificadas | Pendientes de calificar | Avance |
| --- | ---: | ---: | ---: | ---: |
| Todas las actividades · Unidad 1 | 20 | 40 | 20 | 67 % |
| Tarea · Actividad Integradora | 20 | 0 | 20 | 0 % |

El detalle identificó la tarea Moodle `21491`. **Volver al resumen** recuperó el filtro Tarea, el corte y el foco tanto al abrir desde la actividad como al abrir desde su cifra de pendientes. El grupo `27-1 LAF 11 01A` mostró «Sin cobertura para esta selección». **Restablecer filtros** recuperó Todas las actividades y sus cuatro cifras usando la misma lectura.

En la suite de Edge se usan identidades e indicadores ficticios para comprobar la consulta de escritorio y móvil, la fuente, el corte y el foco al regresar, el grupo sin cobertura, el restablecimiento y la navegación a Datos simulados. El acceso privado sigue reservado a Sistemas. «Sin entrega» de `27-1 LAF 11 01A` queda pendiente de la conciliación con Escolares.

**Hito anterior · Panel de filtros de Reportes → Moodle real. Publicado y validado en producción.** El hito de «Alcance del reporte / Más filtros» queda cerrado. Sistemas y Escolares tienen pendiente conciliar los destinatarios de la tarea del grupo `27-1 LAF 11 01A` antes de calcular «Sin entrega» para ese grupo.

### Validación del panel en producción · 3 de diciembre de 2026

El [PR #27](https://github.com/victoryama-wq/indicadores_academia/pull/27) se publicó desde el merge `b471666ee9de200145bcb1f94b9df7767a7b483b`. **Validación Angular** y **E2E Edge** aprobaron sobre ese SHA en el [CI de main](https://github.com/victoryama-wq/indicadores_academia/actions/runs/47207432396). Firebase actualizó la función a las **16:43:09 de Cancún**. La revisión `vistaacademia-00009-haq` recibió el 100 % del tráfico y Hosting conservó la versión `0032213de1070cee`.

Con la cuenta institucional de Sistemas, en [Reportes → Moodle real](https://indicadores-academia.web.app/reportes?fuente=moodle), se verificaron las cuatro tarjetas del curso Moodle `4377`, Fundamentos de Administración y Gestión 27-1, Unidad 1. Ambas selecciones mostraron el corte **16:44:16 de Cancún** y coincidieron con el cotejo local de las 16:16:45.

| Selección | Actividades con evidencia | Estudiantes únicos | Entregas calificadas | Entregas pendientes | Avance de calificación |
| --- | ---: | ---: | ---: | ---: | ---: |
| Todos en mi ámbito · Todas las actividades | 3 de 3 | 20 | 40 | 20 | 67 % (40 de 60) |
| Todos en mi ámbito · Tarea | 1 de 1 | 20 | 0 | 20 | 0 % (0 de 20) |

Desde ambas selecciones se abrió **Actividad Integradora**, tarea `21491`. El detalle mostró el mismo corte, 0 calificadas y 20 pendientes. En ambos regresos, **Volver al resumen** conservó el grupo, el tipo de actividad y el corte, y devolvió el foco al botón **Ver detalle de Actividad Integradora**.

Con Tarea y el grupo **27-1 LAF 11 01A**, apareció **«Sin cobertura para esta selección»**. La vista ocultó las tarjetas y los detalles de actividad. **Restablecer filtros** recuperó «Todos en mi ámbito», «Todas las actividades» y las cuatro cifras del curso al mismo corte.

### Cotejo del panel en la copia local · 3 de diciembre de 2026

Edge abrió la compilación privada local con sesión simulada de Sistemas y conexión real de solo lectura al curso 4377. Al corte **16:16:45 de Cancún**, Todos en mi ámbito mostró **20 / 40 / 20 / 67 %** y Tarea mostró **20 / 0 / 20 / 0 %** (estudiantes únicos, calificadas, pendientes y avance). La versión 1 del cruce en Firestore identificó LAF como carrera de la impartición. Tanto en el ámbito completo como en Tarea, Volver desde la actividad 21491 conservó el filtro, el corte y el foco. El grupo SPAI 27-1 LAF 11 01a mostró «Sin cobertura para esta selección», sin tarjetas ni detalle académico. La conciliación de «Sin entrega» sigue a cargo de Sistemas y Escolares. Las pruebas de CI usan datos ficticios.

### Comprobación en producción · 3 de diciembre de 2026

El [PR #25](https://github.com/victoryama-wq/indicadores_academia/pull/25) se integró con el SHA `a0709bd675829fed8e4547b8e8eb4f2abaace7b6`. Validación Angular y E2E Edge aprobaron en el [PR](https://github.com/victoryama-wq/indicadores_academia/actions/runs/47179721653) y en el [merge en main](https://github.com/victoryama-wq/indicadores_academia/actions/runs/47180938527). La actualización de la función quedó registrada a las **14:15:19 de Cancún**. La revisión `vistaacademia-00008-piz` recibió el 100 % del tráfico en sustitución de `vistaacademia-00007-moq`. Hosting conservó la versión `0032213de1070cee`.

En Brave, el reporte del curso 4377 mostró el corte **14:21:07 de Cancún**. Se verificaron las cuatro tarjetas en la misma lectura.

| Selección | Estudiantes únicos | Entregas calificadas | Entregas pendientes | Avance |
| --- | ---: | ---: | ---: | ---: |
| Todas las actividades (tarea, foro y examen) | 20 | 40 | 20 | 67 % (40 de 60 pares) |
| Tarea | 20 | 0 | 20 | 0 % (0 de 20 pares) |

Al abrir **Ver detalle de Actividad Integradora**, la pantalla mostró la tarea 21491 y el foco pasó al encabezado del detalle. **Volver al resumen** devolvió el foco al botón de origen. Se observaron de nuevo el filtro Tarea, las cuatro cifras y el corte de las 14:21:07. El foro mostró 19 participantes, 40 intervenciones y 20 notas globales. El examen mostró 20 estudiantes, 20 intentos finalizados, 0 en curso y 20 notas finales.

### Reportes · lectura local del servicio real del 3 de diciembre de 2026

El lector del PR consultó el curso 4377 a las **13:28:28 de Cancún**. Las tres actividades terminaron sin avisos. Los conteos coinciden con los informes cotejados el 1 de diciembre, que se conservan abajo. Esta lectura se ejecutó desde el equipo de Sistemas. A las **13:39:50 de Cancún**, Edge abrió la compilación privada local con sesión simulada de Sistemas y conexión real a Moodle. La pantalla reprodujo los conteos del lector en los tres detalles y devolvió el foco al botón de origen. El E2E de CI utiliza exclusivamente datos ficticios.

| Filtro | Evidencia del curso 4377, Unidad 1 |
| --- | --- |
| Todos en mi ámbito | 1 curso, 3 actividades, 20 estudiantes distintos con evidencia, 40 calificadas, 20 pendientes y 67 % (40 de 60 pares estudiante–actividad acreditados). |
| Tarea | 0 entregas calificadas y 20 pendientes. Avance de calificación de 0 %. |
| Foro | 19 participantes distintos, 40 intervenciones y 20 notas globales. |
| Examen | 20 estudiantes, 20 intentos finalizados, 0 en curso y 20 notas finales. |

Los identificadores de Moodle se usan en memoria del servidor para deduplicar. El navegador recibe conteos y cortes agregados. La lectura actual se conserva en memoria al explorar sus actividades. Un corte sin lectura disponible muestra «Sin datos para este corte». **Sistemas y Escolares** mantienen pendiente la conciliación de «Sin entrega» del grupo 27-1 LAF 11 01a.

La validación local en Windows cubrió las dos compilaciones, 55 pruebas Angular, 4 de compatibilidad, 29 del lector de tareas y 12 de la función y los lectores de Unidad 1 en Node 22. Edge probó el recorrido de la vista privada a 1440, 375 y 320 px, el piloto local y los 36 escenarios de la demo. El PR enlaza las comprobaciones de Ubuntu del SHA en revisión.

### Publicación y cotejo del 1 de diciembre de 2026 · hora de Cancún

El [PR #23](https://github.com/victoryama-wq/indicadores_academia/pull/23) se integró desde `c532a30`. El SHA de la aplicación publicada es `597643d243f681a3fbed7a8cd9b2085462195c0a`. **Validación Angular** y **E2E Edge** aprobaron en el [CI del push a main](https://github.com/victoryama-wq/indicadores_academia/actions/runs/46777723262).

Se publicó únicamente la función `vistaAcademia` de la base de código `vista-academia`. El servicio quedó listo a las **19:30:56** y se confirmó el **100 % del tráfico** en `vistaacademia-00007-moq`, que sustituyó a `vistaacademia-00006-kes`. El diferencial conservó los archivos públicos y el enrutamiento. Hosting mantuvo la versión `0032213de1070cee`.

La sesión de Sistemas abrió las tres actividades en el dominio publicado. Los registros de la nueva revisión confirmaron los tres GET con HTTP 200. Las páginas del foro y del examen terminaron sin avisos de lectura pendiente.

| Actividad | Corte de Firebase | Resultado verificado |
| --- | --- | --- |
| Actividad Integradora · módulo 51941, tarea 21491 | 19:35:46 | 20 entregas pendientes de calificar, 0 calificadas, 0 borradores y 0 casos por revisar. Se comprobó el regreso desde Google a la tarea. |
| Foro de Participación · módulo 51942, instancia 6807 | 19:36:16 | Firebase mostró 19 estudiantes y 40 intervenciones. Moodle confirmó 20 temas y 20 respuestas académicas. En ambas fuentes hubo 20 notas globales con promedio 92,50/100. |
| Examen · módulo 51943, instancia 15895 | 19:36:22 | En ambas fuentes hubo 20 estudiantes, 20 intentos históricos finalizados, 0 en curso y 20 notas finales con promedio mostrado de 9,58/10. El piloto obtuvo las notas del libro. |

A las 19:33:46 la cuenta técnica identificó las 20 matrículas académicas del curso y el ID de la tarea. Entre las 19:34:47 y las 19:35:03 se cotejaron esas mismas identidades en el libro y en los informes de Moodle. La respuesta adicional que elevaba a 21 las respuestas del foro sin filtrar quedó fuera del padrón académico. Los indicadores de foro y examen coincidieron con la referencia local de las 18:32–18:33. **«Sin entrega» del grupo 27-1 LAF 11 01a sigue pendiente** hasta que Sistemas y Escolares concilien la matrícula adicional.

### Cotejo validado el 1 de diciembre de 2026, de 18:32:21 a 18:33:26 de Cancún

Se comprobó por identidad que las 20 matrículas académicas activas consultadas por el lector correspondían a las mismas 20 del informe del curso 4377. La cuenta técnica quedó excluida. Se abrió la vista privada local con una sesión simulada de Sistemas y la conexión real de Moodle. En Brave se consultaron el libro, el reporte del foro y el informe de intentos con la sesión institucional.

| Indicador | Vista privada local | Informe de Moodle |
| --- | --- | --- |
| Foro 51942, instancia 6807 | 18:32:22 · 19 estudiantes y 40 intervenciones. La lectura de publicaciones a las 18:32:21 desglosó 20 temas y 20 respuestas. | 18:33:05 · 19 estudiantes, 20 temas y 20 respuestas. El informe general incluía una respuesta adicional fuera del padrón cotejado. |
| Nota global del foro | 20 notas, promedio 92,50/100. Calificación global habilitada y valoraciones deshabilitadas. | 18:32:54 · 20 notas, promedio 92,50/100. |
| Examen 51943, instancia 15895 | 18:32:24 · 20 estudiantes, 20 intentos terminados y 0 en curso. | 18:33:26 · 20 estudiantes, 20 intentos terminados y 0 en curso. |
| Nota final del examen | 20 notas en el libro, promedio 9,575/10, mostrado como 9,58/10. | 20 notas, promedio mostrado 9,58/10. |

El catálogo de exámenes y el contenido del curso confirmaron la instancia 15895. El lector usa el campo `coursemodule` del catálogo del examen. Las consultas incluyeron todos los estados e intentos históricos, sin filtrar por las fechas configuradas posteriormente. El libro devolvió las notas del examen en este corte. La alternativa `mod_quiz_get_user_best_grade` se cubre con pruebas ficticias para cuando el libro omita el ítem. Las dos rutas privadas locales respondieron HTTP 200 y el lector terminó sin avisos. La atribución de «Sin entrega» al grupo sigue pendiente de la conciliación con Escolares.

### Primer cotejo con acceso parcial

El siguiente registro corresponde al corte anterior de las 17:52, hora de Cancún.

La vista privada se ejecutó en el equipo de Sistemas con el lector real y una sesión simulada de la función. La referencia independiente se obtuvo en Brave con la sesión institucional de Moodle. Las consultas sucesivas tienen horas distintas dentro del mismo intervalo.

| Indicador | Informe de Moodle, 17:52:50–17:52:59 | Vista privada local, 17:52:27 foro y 17:52:30 examen |
| --- | --- | --- |
| Foro, módulo 51942, instancia 6807 | 19 estudiantes publicaron 20 temas y 20 respuestas. El informe sin filtrar suma una respuesta adicional fuera del padrón académico identificado. | Participantes e intervenciones por confirmar. `mod_forum_get_forum_discussions` devolvió `accessexception`. |
| Calificación global del foro | 20 notas, promedio 92,50/100. | 20 notas, promedio 92,50/100. Diferencia de conteo y promedio: 0. Configuración de valoraciones pendiente de lectura del catálogo. |
| Examen, módulo 51943 | 20 estudiantes, 20 intentos terminados, ninguno en curso. 20 notas, promedio mostrado de 9,58/10. | ID interno, intentos y notas pendientes. `mod_quiz_get_quizzes_by_courses` y `core_course_get_contents` devolvieron `accessexception`. El libro visible al servicio omitió el ítem. |

La matrícula TUP activa del curso define el alcance de estos indicadores. La cuenta técnica queda excluida. Las fechas se configuraron después de la participación. La conciliación con Escolares por la matrícula adicional sigue pendiente antes de calcular «Sin entrega» del grupo 27-1 LAF 11 01a.

**Prueba local.** Pasaron las ocho pruebas de acceso, tarea y actividades con Node 22, las 29 del lector de tareas y el recorrido privado con Edge a 1440, 375 y 320 px. La compilación privada conserva el aviso de tamaño inicial (+1,27 kB). [Procedimiento para repetir el cotejo](MOODLE-LECTURA-PILOTO.md#foro-y-examen-de-unidad-1-en-la-vista-privada)

**Punto de reanudación al 1 de diciembre de 2026.** Cruce automático SPAI–Moodle por ciclo — **Publicado y validado en producción**. El [PR #21](https://github.com/victoryama-wq/indicadores_academia/pull/21) se integró y publicó desde el SHA `9132721082c1207363212c87fd7e2fe7ff449ae9`. Validación Angular y E2E Edge aprobaron en el [CI del merge](https://github.com/victoryama-wq/indicadores_academia/actions/runs/46752247773). El piloto de la tarea se incorporó en el [PR #19](https://github.com/victoryama-wq/indicadores_academia/pull/19), SHA `266ce7e64c70ab2e199f9148dcac43294f74ec55`, con [CI aprobado](https://github.com/victoryama-wq/indicadores_academia/actions/runs/46710961649). El visto bueno de Academia corresponde a las vistas con datos simulados.

**Lectura de la tarea validada en producción.** Al corte del **1 de diciembre de 2026 a las 13:44:17 de Cancún**, el piloto y Moodle coincidieron en **20 entregas pendientes de calificar**. La revisión activa en ese corte fue `vistaacademia-00005-yef`, con el 100 % del tráfico, y la versión de Hosting fue `6e8d7620323fa85c`. El cruce posterior confirmó el vínculo del grupo **27-1 LAF 11 01a** con el curso **4377**. Las 19 matrículas esperadas figuran en la tarea y hay una adicional. La atribución de esa persona y el cálculo de «Sin entrega» quedan pendientes. [Cotejo por identidad](#cotejo-por-identidad-del-grupo-27-1-laf-11-01a)

## Cruce automático SPAI–Moodle por ciclo · Publicado y validado en producción

Sistemas validó el recorrido **Sistemas → seleccionar ciclo e insumo SPAI → ejecutar cruce → revisar excepciones**. La implementación guarda las versiones y sus vínculos en Firestore y conserva el último resultado válido si falla el catálogo. [PR #21](https://github.com/victoryama-wq/indicadores_academia/pull/21)

**Publicación del 1 de diciembre de 2026, hora de Cancún.** La función pasó de `vistaacademia-00005-yef` a `vistaacademia-00006-kes` a las **16:53:04**, con el 100 % del tráfico en la nueva revisión y la versión 2 del secreto. Hosting pasó de `6e8d7620323fa85c` a `0032213de1070cee` a las **16:53:23**. Se verificó que los dos recursos públicos de ingreso coinciden con el artefacto local. La página privada redirigió al ingreso (302), la API del ciclo devolvió 401 sin sesión y Firestore rechazó la lectura anónima directa (403). La identidad de ejecución dispone de permisos para consultar, crear y actualizar los documentos del lote.

**Validación del ciclo 27-1.** Sistemas cotejó el XLSX institucional de SPAI del 12 de noviembre contra los 815 cursos que Moodle anunció y devolvió en la consulta de referencia. El archivo contenía 730 imparticiones, por encima de las 450 estimadas inicialmente. La tabla distingue la referencia local y las dos ejecuciones que Sistemas confirmó en el dominio publicado el 1 de diciembre de 2026.

| Entorno y ejecución | Hora de Cancún | Recibidas | Excluidas por Inglés | Elegibles | Vinculadas | Sin coincidencia | Por revisar |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Equipo de Sistemas · referencia local | 16:22:11 | 730 | 40 | 690 | 559 | 129 | 2 |
| Producción · carga del XLSX, versión 1 | 17:00:06 | 730 | 40 | 690 | 559 | 129 | 2 |
| Producción · reejecución de la versión 1 guardada | 17:02:08 | 730 | 40 | 690 | 559 | 129 | 2 |

El cruce local coincidió fila por fila con el piloto existente. En producción, las **131 excepciones** coincidieron fila por fila entre ambas ejecuciones. Tras cerrar sesión y volver a ingresar, Sistemas recuperó la **versión 1**, el corte de las **17:02:08**, los seis conteos y las mismas **131 excepciones**. Con esa comprobación de persistencia quedó cerrado el hito técnico. [PR #22 de cierre documental](https://github.com/victoryama-wq/indicadores_academia/pull/22)

**Pendientes operativos posteriores al cierre**

- **Sistemas** revisará las **2 imparticiones ambiguas** y las **129 sin coincidencia** en el catálogo visible de Moodle.
- **Sistemas y Escolares** aclararán la matrícula adicional del grupo **27-1 LAF 11 01a** antes de calcular «Sin entrega». La impartición quedó vinculada al curso **4377**. Para la tarea **21491**, el cotejo por identidad de las 13:54 registró **19 coincidencias, 0 esperados sin correspondencia y 1 participante adicional**.

**Pruebas de la rama.** En Windows se compilaron la demo y la vista privada. Se probaron el lector, la compatibilidad, el acceso, los casos de coincidencia y ambigüedad, la búsqueda incompleta y la persistencia transaccional con Firestore emulado, incluidos reintentos y ejecuciones tardías. Pasaron 55 pruebas Angular, 4 de compatibilidad, 29 del lector y 5 de la función y el emulador con Node 22. El recorrido privado en Edge pasó a 1440, 375 y 320 px con el XLSX ficticio, incluida la recarga de la selección. Las compilaciones avisaron que el paquete inicial supera el umbral de 500 kB en aproximadamente 1,3 kB. [Comprobaciones de Ubuntu](https://github.com/victoryama-wq/indicadores_academia/pull/21/checks) La consulta local de las 16:22:11 utilizó Moodle en modo de lectura. La persistencia en producción se comprobó después con la sesión de Sistemas. [Procedimiento de la vista privada](VISTA-FIREBASE.md#cruce-por-ciclo-de-sistemas)

## Última implementación y evidencia

| Ámbito | Resultado confirmado | Evidencia |
| --- | --- | --- |
| Publicación anterior (PR #14) | Incorporó **Grupos y asignaturas** y el retorno al módulo con sus filtros tras renovar la sesión. SHA de aplicación `f17ee45b545b550c7864b68fddcb6797193cba50`. | [PR #14](https://github.com/victoryama-wq/indicadores_academia/pull/14) · [Commit integrado](https://github.com/victoryama-wq/indicadores_academia/commit/f17ee45b545b550c7864b68fddcb6797193cba50) |
| Pruebas del código integrado | **Validación Angular** y **E2E Edge** aprobadas para ese SHA en `main`. | [CI de main](https://github.com/victoryama-wq/indicadores_academia/actions/runs/45440265034) |
| Publicación del PR #14 confirmada por Sistemas | Proyecto `indicadores-academia`. Función `vistaAcademia`, revisión `vistaacademia-00003-vug`, con el 100 % del tráfico al validar. Hosting `vista-sistemas`, versión `9c6a9af4f3b6be4b`, publicada el 24 de noviembre de 2026 a las 11:51:50 de Cancún. | Cierre de publicación comunicado por Sistemas el 24 de noviembre. [Dominio publicado](https://indicadores-academia.web.app/reportes) |
| Recorrido en el dominio | Sistemas abrió ENF-301 y Docente Demo A desde Reportes. El regreso a cada listado conservó ENF-301. Al ingresar con Google desde un enlace sin sesión, volvió a **Grupos y asignaturas** con el grupo `g01`, periodo `p01` y corte `c01`. | [Repetir el recorrido filtrado](https://indicadores-academia.web.app/grupos?corte=c01&grupo=g01&periodo=p01) |
| Aceptación funcional | Coordinación Académica dio el visto bueno a las vistas con datos simulados de Inicio, Grupos y asignaturas, Seguimiento docente y Reportes. Sin ajustes solicitados. | Confirmación comunicada por Sistemas el 30 de noviembre de 2026. |

## Piloto de la Unidad 1

Sistemas identificó el grupo SPAI **27-1 LAF 11 01a** y confirmó la matrícula de la cuenta del servicio web. La consulta directa en Moodle del 1 de diciembre de 2026 confirmó el título **5. FUNDAMENTOS DE ADMINISTRACIÓN Y GESTIÓN 27-1** en el [curso 4377](https://moodle2.tecplayacar.edu.mx/course/view.php?id=4377).

| Actividad | Módulo del curso (cmid) | Fechas mostradas en Moodle, septiembre de 2026 |
| --- | --- | --- |
| [Actividad Integradora](https://moodle2.tecplayacar.edu.mx/mod/assign/view.php?id=51941) | 51941 | Abrió el 15 a las 08:00 y cerró el 18 a las 23:59. |
| [Foro de Participación](https://moodle2.tecplayacar.edu.mx/mod/forum/view.php?id=51942) | 51942 | Fecha esperada el 14 a las 08:00. |
| [Examen](https://moodle2.tecplayacar.edu.mx/mod/quiz/view.php?id=51943) | 51943 | Abrió el 9 a las 08:00 y cerró el 20 a las 23:59. |

El resumen inicial de la tarea en Moodle mostró **20 participantes, 20 enviados y 20 en «Necesita calificarse»**. En ese primer corte faltaban la lectura del servicio web y la comprobación por identidad del grupo.

**Publicación del PR #19 el 1 de diciembre de 2026, hora de Cancún.** En la copia del SHA integrado compilaron la demo y la vista privada con Node 24.14.1. Pasaron las 31 pruebas del lector y de acceso con Node 22 y la prueba de la vista privada en Edge a 1440, 375 y 320 px con datos ficticios.

| Recurso | Antes | Después |
| --- | --- | --- |
| Función `vistaAcademia` | `vistaacademia-00003-vug`, 100 % del tráfico | `vistaacademia-00004-heb`, actualización a las 13:29:14. Se verificó estado activo, 100 % del tráfico y vínculo a la versión habilitada `1` de `MOODLE_PILOTO_TOKEN`. |
| Hosting `vista-sistemas` | `9c6a9af4f3b6be4b` | Versión `6e8d7620323fa85c`, release `1796149784267000`, a las 13:29:44. El formulario de ingreso y su JavaScript coinciden con el SHA publicado. |

Una solicitud anónima a `/piloto-moodle` recibió HTTP 302 hacia `/ingreso.html?continuar=%2Fpiloto-moodle`. La respuesta conservó el destino y protegió los datos académicos.

**Validación en producción del 1 de diciembre de 2026.** Después de Google, la sesión de Sistemas regresó a `/piloto-moodle`. La página identificó la Actividad Integradora de la Unidad 1 de Fundamentos de Administración y Gestión 27-1, curso 4377, módulo 51941. Desde Reportes, el enlace «Consultar la tarea piloto con datos reales de Moodle» abrió la misma actividad.

| Fuente consultada a las 13:31:57–13:31:59 de Cancún | Resultado observado |
| --- | --- |
| [Tarea en Moodle](https://moodle2.tecplayacar.edu.mx/mod/assign/view.php?id=51941), sumario de calificaciones actualizado en la sesión web | 20 participantes, 20 enviados y 20 en «Necesita calificarse». |
| [Piloto publicado](https://indicadores-academia.web.app/piloto-moodle), consulta desde Reportes en el mismo intervalo | «Lectura no disponible». Cloud Run registró HTTP 503 para la solicitud GET en la revisión `vistaacademia-00004-heb`. La pantalla no emitió conteos ni hora de lectura. |

**Resultado a las 13:31.** El acceso y el retorno a la tarea quedaron verificados. En ese intento faltaron los conteos del lector para comparar las fuentes.

El diagnóstico de ese intento comprobó por separado el catálogo, la matrícula activa, los envíos y las calificaciones. [Procedimiento de Firebase](VISTA-FIREBASE.md)

**Diagnóstico de la credencial.** Cloud Logging confirmó dos GET con HTTP 503 a las 13:31:58 y 13:31:59 de Cancún en `vistaacademia-00004-heb`. La configuración de esa revisión apunta a la versión `1` del secreto. Desde el equipo de Sistemas, con esa misma versión, Moodle respondió HTTP 200 con el error de aplicación `invalidtoken` y sin advertencias en `core_webservice_get_site_info`, `mod_assign_get_assignments` y `core_enrol_get_enrolled_users`. El lector de Firebase reprodujo el error en el catálogo. El catálogo no devolvió datos para verificar título, compatibilidad del módulo o ID interno de tarea. Envíos y notas quedaron pendientes hasta obtener ese ID. La causa del rechazo del token dentro de Moodle requiere confirmación de Sistemas.

**Recomprobación a las 13:38:43 de Cancún.** La lista de versiones y el alias `latest` de Secret Manager devolvieron únicamente la versión `1`, habilitada. Al probarla de nuevo, identidad, catálogo y matrícula activa respondieron HTTP 200 con `invalidtoken`. El lector se detuvo en el catálogo. El punto de reanudación es comprobar una versión nueva por número antes de actualizar la función y repetir el cotejo.

### Recuperación y cotejo del 1 de diciembre de 2026

Sistemas registró la versión `2` de `MOODLE_PILOTO_TOKEN`. Se probó esa versión por número antes de publicar la función. Las cinco operaciones desde el equipo de Sistemas devolvieron HTTP 200 sin errores ni advertencias de Moodle.

| Operación de solo lectura | Resultado agregado |
| --- | --- |
| `core_webservice_get_site_info` | Identidad de la cuenta técnica verificada. |
| `mod_assign_get_assignments` | Un curso devuelto, ID `4377`, con coincidencia exacta del título. El módulo `51941` correspondió a una única tarea compatible, ID interno `21491`. |
| `core_enrol_get_enrolled_users` | 22 cuentas activas en el curso. Tras excluir la cuenta técnica, el lector identificó 20 matrículas y encontró una cuenta sin matrícula identificable. |
| `mod_assign_get_submissions` | Para la tarea `21491`, 21 registros de envío de 21 usuarios distintos, antes de clasificar el estado. |
| `mod_assign_get_grades` | Para la misma tarea, 20 registros de 20 usuarios distintos. El lector clasificó 0 entregas como calificadas. |

El lector usado por Firebase devolvió localmente 0 calificadas, 20 pendientes, 0 borradores y 0 por revisar. Se actualizó solo `vistaAcademia` desde el SHA del PR #19. A las 13:43:43 de Cancún quedó activa la revisión `vistaacademia-00005-yef`, con el 100 % del tráfico y la versión `2` vinculada. Hosting continuó en `6e8d7620323fa85c`.

**Cotejo en el dominio.** Se actualizaron las dos vistas entre las 13:44:15 y las 13:44:18 de Cancún. El [piloto publicado](https://indicadores-academia.web.app/piloto-moodle) indicó las **13:44:17** como hora de lectura y mostró **0 calificadas, 20 pendientes, 0 borradores y 0 por revisar**. Cloud Run registró el GET con HTTP 200 en la nueva revisión. El sumario de la [misma tarea en Moodle](https://moodle2.tecplayacar.edu.mx/mod/assign/view.php?id=51941) mostró **20 participantes, 20 enviados y 20 en «Necesita calificarse»**. La diferencia agregada fue **0** en entregas enviadas con estado determinado y **0** en pendientes de calificar.

### Cotejo por identidad del grupo 27-1 LAF 11 01a

El 1 de diciembre, entre las **13:54:48 y las 13:54:53 de Cancún**, se consultaron el catálogo visible de Moodle y los participantes de la tarea. En el equipo de Sistemas se validaron el padrón activo de Saeko del ciclo 27-1 (2,611 matrículas únicas, fecha de corte sin confirmar) y el catálogo SPAI del 12 de noviembre (730 imparticiones). El cruce por lote comparó las 690 imparticiones elegibles con los 815 cursos devueltos por la búsqueda. Por número de asignatura **5**, título normalizado y ciclo, una sola impartición quedó vinculada al curso **4377**. Su grupo base es **27-1 LAF 11 01a**. SPAI dejó vacíos «Comparte con» y «Matrícula(s)». Las 19 matrículas esperadas provienen del grupo base.

Para la tarea **21491** (módulo **51941**), se cruzaron los identificadores de usuario de `mod_assign_list_participants` con la matrícula activa del curso. Se excluyó el ID verificado de la cuenta técnica y se compararon matrículas completas, conservando los ceros iniciales. Las 20 filas de la tarea correspondieron a 20 matrículas identificables distintas.

| Grupo base SPAI | Esperados según Saeko–SPAI | Coincidencias por matrícula | Esperados sin correspondencia | Participantes adicionales en la tarea |
| --- | ---: | ---: | ---: | ---: |
| 27-1 LAF 11 01a | 19 | 19 | 0 | 1 |

La matrícula adicional de la tarea tampoco aparece en el padrón activo completo consultado. Sistemas debe conciliar su adscripción y la vigencia del padrón con Escolares. Por separado, el curso contiene una cuenta activa sin matrícula identificable, pendiente de aclarar su función. Tanto esa cuenta como la cuenta técnica estaban ausentes de las 20 filas de participantes de la tarea. El **0** de esperados sin correspondencia mide cobertura de identidades. El indicador **«Sin entrega» del grupo sigue sin calcularse** hasta resolver el alcance académico.

El [PR documental del cotejo](https://github.com/victoryama-wq/indicadores_academia/pull/20) dejó como siguiente entregable automatizar el cruce por ciclo en Firebase. El apartado «Cruce automático SPAI–Moodle por ciclo» registra el cierre técnico y los totales de producción. Sistemas tiene pendiente conciliar la población de la tarea con Escolares.

## Cómo mantener este registro

Actualiza el apartado afectado al cambiar el estado. Para trabajo en curso, deja la rama o PR, la verificación pendiente y el próximo paso. GitHub conserva el historial de integración y CI. Para producción, anota la última publicación confirmada por Sistemas con su fecha. El encabezado de cada nueva revisión debe indicar cuándo se revisó este resumen. [Protocolo de inicio y cierre](../AGENTS.md) · [Guía de publicación y recuperación](VISTA-FIREBASE.md)
