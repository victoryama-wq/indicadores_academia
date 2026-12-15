# Plan priorizado de mejora

Propuesta para decisión de Sistemas, vinculada a la [matriz](MATRIZ-CUMPLIMIENTO-020.md). Los esfuerzos son jornadas de Desarrollo e incluyen regresión y documentación. La revisión con usuarios requiere una ventana adicional. Cada fila es una entrega independiente posterior a esta auditoría. P0 corresponde a riesgo crítico comprobado, P1 a impacto alto, P2 a mejoras relevantes y P3 a homologaciones progresivas. El laboratorio no acreditó un P0.

## Revisión final de M10.3c · 15 de diciembre de 2026

**Decisión vigente.** [PR #59](https://github.com/victoryama-wq/indicadores_academia/pull/59) en borrador. Sistemas valoró favorablemente la candidata `2d155d0` en laboratorio. La [corrección de vigencia](CORTES-ACADEMICOS.md#vigencia-al-consolidar-m103c) requiere revisión final. Completar los controles y revisar los conflictos al consolidar y al recuperar reservas. No habilitar procesamiento institucional con el identificador de continuidad local.

**Calendario.** La corrección y la revisión de esta entrega se estiman en 0,5–1 jornada dentro del 15 de diciembre. Tras aceptar el laboratorio, el saldo del alcance anterior continúa en 8,75–15,5 jornadas-persona, incluidas 2,5–4 para M10.4 y 1,25–2,5 para M10.5. Del 16 al 24 hay 14 jornadas teóricas para dos personas, con riesgo de hasta 1,5 jornadas de desfase. En paralelo se requieren 2–4 días de dictamen. Reservar 2–3 jornadas de acompañamiento en enero. No se garantiza el alcance completo si se retrasa el padrón o la certificación.

**Esfuerzo adicional condicional.** Para una futura prueba institucional acotada, estimar 1–2 jornadas para evidencia durable de continuidad si el proveedor ya la ofrece, 1–2 para ejecución supervisada y cancelación, 1–2 para minimizar el diario y ensayar recuperación y limpieza en seco, y 0,5–1 para medir costes y ventana. Total preliminar de 3,5–7 adicionales. Incluirlo antes del cierre elevaría el saldo a 12,25–22,5 y el riesgo máximo a 8,5 jornadas. No está autorizado ni incluido en el compromiso de laboratorio. Faltan datos para dimensionar colas, integración productiva, ventanas reales y garantías entre sistemas. El eventual servicio de destinatarios (3–5 jornadas más aprobación e instalación) sería independiente. [Opciones, exclusiones y métricas](CORTES-ACADEMICOS.md#operación-institucional-futura-pendiente-de-autorización).

### Comprobaciones previas a M10.4 y M10.5

Solo planificación. La [ficha de decisiones](INVENTARIO-COMPONENTES.md#m10--ficha-de-decisión-para-las-tres-áreas) conserva los casos y el [procedimiento de consulta](INVENTARIO-COMPONENTES.md#comprobación-de-solo-lectura-para-readaudience). Ninguna casilla implica permiso concedido.

- [ ] **Sistemas** debe autorizar por separado el curso y las actividades de muestra, operador, ventana, funciones de lectura, cuota y tratamiento privado de resultados. Comprobar la visibilidad efectiva por grupo y restricciones con los permisos existentes. Cualquier ampliación requiere otro dictamen.
- [ ] **Escolares y responsable de SPAI** deben acreditar padrón, fecha de corte y versión de oferta. Conciliar por identidad textual única con Moodle. Revisar bajas, suspendidos, altas, duplicados, grupos compartidos, excepciones y cuentas técnicas. Ensayar el reemplazo de una identidad sin variar el total.
- [ ] **Sistemas con Escolares** debe contrastar activos, participantes visibles y destinatarios por separado. Acreditar curso, módulo, instancia, CMID, grupos y agrupamientos, disponibilidad, excepciones, versión del sitio, observador, instante y caducidad. Resolver discrepancias o declarar cobertura desconocida. Validar revocación durante la generación y recuperación con el ámbito actual.
- [ ] **Sistemas** debe aprobar la fuente de certificación y su capacidad de demostrar continuidad. Conservar la [entrada y salida de readAudience](INVENTARIO-COMPONENTES.md#integración-propuesta-sin-activar) y sus verificaciones. Ninguna ausencia se deriva de un agregado, de una fuente parcial o de una certificación de otro módulo. Autorizar expresamente M10.4 antes de conectar el proveedor.
- [ ] **Coordinación Académica** debe dictaminar reentregas, nota directa y cero, participación en foro, intento válido, revisión manual, plazos, denominadores, pendientes, «Sin entrega» y «Sin evidencia». Exigir conciliación de cifras y detalle y comparar la presentación con M10.2. M10.5 requiere esas decisiones, cobertura acreditada y autorización propia.

Cierre técnico el 26 de diciembre de 2026, descanso del 28 de diciembre al 3 de enero, reanudación el 4 y entrega definitiva prevista el 8 de enero de 2027. Si falta evidencia, conservar la cobertura conocida y el último corte válido.

## M10.3a–b integradas y M10.3c en revisión · 15 de diciembre de 2026

**Alcance y esfuerzo.** [Recibo #58](https://github.com/victoryama-wq/indicadores_academia/pull/58#issuecomment-7737980636). Sistemas aprobó solo las capacidades acreditadas en laboratorio. Antes de iniciar M10.3c se estimaron 2–3,5 jornadas adicionales por reserva transaccional y reanudación (1–1,5), pruebas de interrupción e integridad (0,5–1) y mediciones y continuidad (0,5–1). Se reutilizan las páginas de M7, el control de cruce y ámbito, y los lectores aprobados. Sin nuevo servicio o cambio de infraestructura.

**Capacidad del equipo.** Sumada al saldo anterior, la previsión al iniciar era 10,75–19 jornadas frente a 16 teóricas del 15 al 24 para dos personas. Tras aceptar el laboratorio quedarían 8,75–15,5, con 14 disponibles del 16 al 24 bajo el mismo supuesto. Riesgo de hasta 1,5 jornadas de desfase incluso con certificación privada. Estas cifras no incluyen una integración institucional de los lectores, aún sin estimación fiable. Un servicio adicional de destinatarios requeriría 3–5 jornadas más aprobación e instalación. Conservar aparte 2–4 días para dictámenes y 2–3 jornadas de acompañamiento en enero.

**Decisión de Sistemas.** Revisar la [capacidad e integridad](CORTES-ACADEMICOS.md#m103c--cortes-mixtos-reanudables-en-laboratorio) y el coste de conservar los pasos. Exigir igualdad de evidencia, cero consultas al recuperar, rechazo de versiones obsoletas y ambos controles de GitHub. No habilitar la lectura real mediante esta entrega. Antes de estimar su adaptación se requieren garantía verificable de vigencia, política para el diario temporal, presupuesto de Firestore y latencias y límites de Moodle autorizados. Si no se pueden acreditar, conservar el circuito vigente de tareas.

**Próximas decisiones.** Tramitar en paralelo los dictámenes de la [ficha existente](INVENTARIO-COMPONENTES.md#m10--ficha-de-decisión-para-las-tres-áreas). M10.4 y M10.5 no han comenzado. Permanecen M6, M9 (incluido el doble estado de Insumos), accesibilidad, continuidad, seguridad y recuperación. Cierre técnico el 26 de diciembre de 2026, periodo no laborable del 28 de diciembre al 3 de enero, reanudación el 4 y entrega definitiva el 8 de enero de 2027. La fecha sigue siendo objetivo, condicionada por el dictamen y la capacidad restante.

## M10.2 integrada y M10.3 en revisión · 14 de diciembre de 2026

**Aceptación.** [Recibo #57](https://github.com/victoryama-wq/indicadores_academia/pull/57#issuecomment-7713720383). Se conserva la [referencia visual](evidencia-m10-2/README.md) con sus diferencias de cobertura. La transición entre dos regiones de estado simultáneas al seleccionar un archivo vacío en Insumos sigue pendiente en M9, con la regresión y los criterios registrados abajo.

**Revisión de Sistemas.** Contrastar la [medición por método](CORTES-ACADEMICOS.md#m103--comparación-de-lectores), las huellas de pares y la [lectura por tipo](MOODLE-LECTURA-PILOTO.md#m103--lectores-por-curso-en-laboratorio). Exigir CI aprobada, recuperación de cortes anteriores sin nuevas lecturas y distinción entre nota, entrega e intento. El alto número de consultas individuales de examen impide recomendar la ejecución mixta en una sola solicitud por curso. Antes de conectar lectores reales habrá que medir con autorización independiente y evaluar fragmentación por actividad y lotes reanudables, conservando revisión, ámbito y publicación atómica. No aumentar concurrencia para compensarlo.

**Esfuerzo tras la aceptación.** Al descontar las 2,5–4,5 jornadas estimadas para esta entrega de laboratorio quedarían 8,75–15,5 jornadas-persona bajo el supuesto de certificación privada. M10.4 requeriría 2,5–4 y M10.5 otras 1,25–2,5. M6 y M9 suman 2–4, accesibilidad y continuidad 1–2, seguridad y recuperación 2–3. Si hace falta un servicio de destinatarios, añadir 3–5 jornadas más aprobación e instalación. Esta previsión excluye una eventual adaptación productiva por lotes hasta disponer de mediciones autorizadas. Con 16 jornadas de capacidad estimada, el extremo alto deja solo media jornada de margen. Los 2–4 días de dictamen y las 2–3 jornadas de acompañamiento en enero se mantienen separados.

**Reanudación.** Tras el visto bueno y autorización de Sistemas, M10.4 dependerá del padrón, los destinatarios acreditados y la revisión de servicios. M10.5 requiere las [decisiones de las tres áreas](INVENTARIO-COMPONENTES.md#m10--ficha-de-decisión-para-las-tres-áreas). Ambas siguen pendientes. Cierre técnico el 26 de diciembre de 2026, sin actividad del 28 de diciembre al 3 de enero, reanudación el 4 y entrega definitiva el 8 de enero de 2027.

## M10.1 integrada y M10.2 en revisión · 14 de diciembre de 2026

**M10.2.** [Cierre técnico del contrato](https://github.com/victoryama-wq/indicadores_academia/pull/56#issuecomment-7712782108). Sistemas verificará ciclos, corte, permisos y enlaces. Coordinación revisará la [galería comparativa](evidencia-m10-2/README.md) con las referencias aprobadas del 30 de noviembre y 8 de diciembre. Para aceptar se requieren las mismas cifras por fuente, diferencias de cobertura explícitas, filtros y retorno de foco conservados y ambos controles del SHA de revisión aprobados. La aceptación de M10.1 no anticipa la de M10.2.

**M9 · Insumos.** Incorporar a las brechas de Ciclos una corrección acotada. Con Edge, ejecutar `npx playwright test reports.spec.ts:359 --repeat-each=3` y seleccionar un archivo de calendario vacío. En M10.1 falló 2/3 tanto en la base como en la candidata. En M10.2 volvió a fallar [la aserción estricta](../e2e/reports.spec.ts#L383) al coexistir [lectura](../src/app/features/admin/cycle-inputs/cycle-inputs.html#L206) y [resultado](../src/app/features/admin/cycle-inputs/cycle-inputs.html#L243). Conservar esta regresión. Validar la transición con archivos vacíos, inválidos y válidos, un solo estado comprensible en cada paso y ausencia de anuncios duplicados. Conservar la versión vigente al rechazar o cancelar y hasta la activación explícita de una carga válida. Contrastar árbol accesible y lector. Esta entrega no toca Insumos ni su prueba.

**Después de la aceptación.** Solicitar autorización para M10.3. Generalizar lectores por tipo y unidad y comparar las consultas repetidas con la línea base M7 de 450×7 descrita abajo. Exigir igualdad de cifras, ámbitos, cobertura y reapertura histórica sin lecturas Moodle. M10.4 y M10.5 esperan certificación de población y decisiones académicas. Ninguna de estas fases se inicia aquí.

**Calendario.** Tras aceptar M10.2 quedarían 11,25–20 jornadas-persona si es viable la certificación privada, descontando 0,5–1 de la estimación anterior. De ellas, 6,25–11 corresponden a M10.3–5. El extremo superior supera en cuatro jornadas la capacidad de dos personas del 15 al 24. Dictámenes y acompañamiento de enero siguen separados. Cierre técnico el 26 de diciembre de 2026, sin trabajo del 28 de diciembre al 3 de enero, reanudación el 4 y entrega definitiva el 8 de enero de 2027.

## M7 integrada y M10.1 en revisión · 14 de diciembre de 2026

[Recibo del #55](https://github.com/victoryama-wq/indicadores_academia/pull/55#issuecomment-7710470841). Sistemas acepta PE03 en los volúmenes ficticios de [M7](CORTES-ACADEMICOS.md#m7--capacidad-y-recuperación-en-laboratorio). Siguen pendientes PE04, FB03 y SE03 en producción. El control de intento y versión añade 1.365 instantáneas en 450×7. Los fragmentos escritos antes de abandonar intentos pueden permanecer. No se contabilizan como un corte publicado ni se propone borrarlos automáticamente.

**M10.1.** Revisar el [contrato y las tres proyecciones](INVENTARIO-COMPONENTES.md#m101--contrato-de-indicadores-y-cobertura) con datos ficticios. Exigir equivalencia con las cifras de cada origen, rechazo de contextos incompatibles y ambas comprobaciones del PR. El plan inferior conserva la estimación inicial por entrega. No se asume aprobación de M10.2–5.

**Secuencia posterior.** M10.2 comparará Entregas sobre la misma fuente, ruta, corte y filtros, manteniendo tarjetas, columnas, navegación y diferencias justificadas. No inferir detalle por existir una cifra. M10.3 empezará con la tarea individual y su libro, seguirá con el foro por discusión y página y después con examen por intento y nota final. Antes de ampliar la cobertura, verificar permisos, versiones, duplicados y avisos por tipo. Conservar lecturas anteriores de cortes. La certificación de población y el proveedor `readAudience` siguen pendientes para M10.4. Las decisiones de M10.5 se revisarán con las áreas en la [ficha](INVENTARIO-COMPONENTES.md#m10--ficha-de-decisión-para-las-tres-áreas).

### Comprobación de lecturas para M10.3

Usar como control [450×7 de M7](evidencia-m7/volumen.json), con 25.650 llamadas ficticias al generar, más una búsqueda de cruce. El escenario de 21 entradas por curso solo modela volumen. No proyectar a partir de sus sustitutos el coste real de foros y exámenes.

| Consulta repetida en 450×7 | Posible reutilización dentro de la misma lectura | Motivo para invalidar o mantener separada |
|---|---|---|
| Catálogo, 6.750 | Compartir en memoria el catálogo validado por curso entre descubrimiento, selección y lector de tarea. | Invalidar si cambian cuenta, visibilidad, cruce o catálogo. Mantener avisos de módulos restringidos y contraste del vínculo. |
| Matrícula activa, 3.150 | Reutilizar por curso, grupos visibles y opciones idénticas si hay garantía de estabilidad al corte. | Movimientos, grupos o lectura parcial obligan a verificar de nuevo. No reemplaza participantes ni disponibilidad por actividad. |
| Información del sitio, 3.150 | Una respuesta por sitio y cuenta técnica dentro de la petición, para versión y funciones anunciadas. | La lista no acredita permisos. Validar sesión y ámbito en cada petición. Nunca conservar autorizaciones entre peticiones. |
| Libro de calificaciones, 3.150 | Compartir la respuesta íntegra del mismo curso y observador si procede del mismo instante lógico. Indexar por módulo, instancia, CMID e ítem. | Preservar ocultas, pendientes de cálculo, ausencia, cero y procedencia. No intercambiar nota global, nota final y entrega. |

Mantener por actividad los participantes, entregas, estados, intentos, restricciones y excepciones. Sin garantía de coherencia, mantener la lectura independiente. Comparar llamadas por método, p95, memoria, tamaño, cobertura y pares antes y después. Exigir que un cambio de permisos o versión interrumpa la reutilización, que el resultado académico sea idéntico y que el histórico siga abriendo sin tráfico Moodle. No se ha implementado caché ni cambiado el cliente.

**Esfuerzo tras aceptar M10.1.** Descontando 0,75–1,5 de 12,5–22,5 quedan **11,75–21 jornadas-persona**. M10.2–5 requieren 6,75–12, M6 y M9 suman 2–4, accesibilidad y continuidad 1–2, seguridad y recuperación 2–3. Si la certificación privada no es viable y se autoriza el servicio específico, el intervalo sube a 14,75–26 más aprobación e instalación. La evaluación de consultas está incluida en M10.3. Cualquier optimización adicional dependerá del diagnóstico y del cupo acordado. Mantener 2–4 días de dictamen separados del desarrollo y 2–3 jornadas de acompañamiento en enero. Ocho días hábiles del 15 al 24 con dos personas darían 16 jornadas. El extremo alto excede esa capacidad en cinco y requiere trabajo paralelo adicional. Los permisos, padrón y certificación aún sin acreditar impiden garantizar la cobertura real para la fecha objetivo.

**Hitos vigentes.** Cierre técnico el 26 de diciembre de 2026. Sin trabajo del 28 de diciembre al 3 de enero inclusive. Reanudación el 4 y entrega definitiva el 8 de enero de 2027. Sin cargas ni comprobaciones institucionales implícitas.

## M4 integrada y propuesta M7 · 14 de diciembre de 2026

[Recibo del #54](https://github.com/victoryama-wq/indicadores_academia/pull/54#issuecomment-7709123801). La [verificación previa del directorio](VISTA-FIREBASE.md#comprobar-el-directorio-antes-de-publicar) requiere autorización de lectura privada. Se mantienen los dos controles obligatorios.

**M7 en revisión.** Sistemas debe revisar la [comparación y recomendación operativa](CORTES-ACADEMICOS.md#m7--capacidad-y-recuperación-en-laboratorio), el rechazo de páginas tardías, el coste transaccional y ambos controles. La descarga de históricos no necesita consultas Moodle. La generación masiva real queda condicionada por latencia, límites de peticiones, disponibilidad de insumos, memoria y autorización de Sistemas. PE04, FB03 y SE03 conservan comprobaciones de campo pendientes. Sin ampliar la configuración.

### Preparación de M10 por entregas

Secuencia propuesta para autorizar por separado. [Ficha de decisiones y comprobación de servicios](INVENTARIO-COMPONENTES.md#m10--ficha-de-decisión-para-las-tres-áreas). M7 no modifica Reportes. Toda comparación respeta fuente, ruta, corte, filtros y aprobaciones del 30 de noviembre y 8 de diciembre. Los cambios sustanciales requieren evidencia comparativa y visto bueno del área responsable.

| Entrega | Jornadas | Qué puede comenzar con datos ficticios tras autorización | Condición de aceptación |
|---|---:|---|---|
| M10.1 · Contrato común de indicadores y cobertura | 0,75–1,5 | Proyecciones del simulado, piloto y operativo. Reutilizar selectores y contratos vigentes. | Probar cero, desconocido, parcial, consulta no disponible y unidad de conteo sin alterar el significado por origen. |
| M10.2 · Homologación visual | 0,5–1 | Sobre M10.1, componer filtros, tarjetas, tabla y retorno al control. | Comparar en Edge las tres fuentes, escritorio y móvil. Coordinación valida la referencia y diferencias justificadas. |
| M10.3 · Generalización de lectores | 2,5–4,5 | En paralelo a M10.2, reutilizar tareas y piloto para construir casos por tipo, unidad, libro e intento, con transporte ficticio. | Validar capacidades por tipo, incidencias, volumen y persistencia. La cobertura real exige servicios ya autorizados y dictamen académico. |
| M10.4 · Población y destinatarios | 2,5–4 | Probar cotejo Saeko–SPAI y adaptador de certificaciones ficticias con grupos, restricciones y caducidad. | Escolares acredita padrón y cambios. Sistemas y Coordinación certifican alcance por actividad. Bloquear inferencias ante discrepancia. |
| M10.5 · Indicadores, detalle y aceptación | 1,25–2,5 | Diseñar pruebas de las decisiones A–G desde M10.1. Integrar tras las anteriores. | Conciliar cifras y detalle autorizado sin duplicar personas, recuperar corte y foco. Exigir aprobación funcional sobre cobertura certificada. |

**Capacidad tras aceptar M7.** De 14,5–25,5 se descuentan 2–3 jornadas de M7. Quedan **12,5–22,5 jornadas-persona** antes del cierre técnico. M6 1–2, M9 1–2 incluida FT01 en Ciclos, M10 7,5–13,5, accesibilidad y continuidad 1–2, seguridad y recuperación 2–3. El cálculo supone certificación privada utilizable. Si se requiere el servicio Moodle específico, subiría a 15,5–27,5 más el plazo externo. Cualquier optimización adicional de la lectura masiva se estimará al conocer el cupo. Reservar 2–4 días hábiles de dictamen, propuestos para el 15–16 y 22–23 de diciembre, fuera del esfuerzo de Desarrollo. Dos personas en ocho días hábiles del 15 al 24 cubren 16 jornadas. El extremo alto requiere paralelismo y disponibilidad confirmada. Sistemas debe asignar responsables y resolver el método de certificación antes de comprometer el alcance operativo.

**Calendario.** Cierre técnico el 26 de diciembre de 2026. Sin trabajo del 28 de diciembre al 3 de enero inclusive. Reanudación el 4 de enero, con validación de insumos si se autoriza y están disponibles. Reservar otras 2–3 jornadas de acompañamiento hasta la entrega definitiva del 8 de enero de 2027.

## Revisión tras M8 y propuesta M4 · 14 de diciembre de 2026

Sistemas aceptó M8. [Recibo del #53](https://github.com/victoryama-wq/indicadores_academia/pull/53#issuecomment-7705551604). La [protección efectiva](evidencia-m4/proteccion.json) incorpora E2E Edge junto a Validación Angular. La propuesta QA03 inferior se conserva como antecedente.

**M4 en revisión.** [Medición antes y después](evidencia-m4/README.md) y [procedimiento](DIRECTORIO.md#lectura-por-pestaña-en-m4). Se aisló en el emulador el HTTP 503 por ficha incompleta. No se ejecutaron reparaciones. Se conserva el contrato completo, la búsqueda global y el conjunto de destinos. El coste de Usuarios sigue dependiendo del número de fichas y claves. Si el volumen crece, medir otra vez antes de proponer índices de búsqueda o cambiar la semántica de búsqueda parcial.

**Capacidad tras aceptar M4.** De las 16,5–29,5 jornadas-persona estimadas tras M8 se retiran 2–4 de M4. Restan **14,5–25,5 jornadas de Desarrollo** previas al cierre. Se mantiene el objetivo completo y el riesgo alto. M6 requiere 1–2, M7 2–3, M9 1–2, M10 7,5–13,5, accesibilidad y continuidad 1–2 y seguridad y recuperación 2–3. Enero requiere además 2–3 jornadas de acompañamiento. Los ocho días hábiles del 15 al 24 representarían 16 jornadas con dos personas o 24 con tres. Incluso tres personas quedarían por debajo del extremo alto. Sistemas debe confirmar capacidad y disponibilidad de revisores e insumos antes del 16.

1. **M7, previa autorización.** Partir del main que integre M4. Reutilizar el [generador y contador](../scripts/medir-directorio.mjs), las pruebas de cortes y dos perfiles ficticios. Extender a 450 o más imparticiones con varias actividades y páginas. Medir p50, p95, memoria, consultas, escrituras y fallos parciales. Aceptar con cifras reproducibles, último corte válido recuperable, ámbito reevaluado y cero llamadas nuevas a Moodle al reabrir. Sistemas fija límites de capacidad y gasto. La medición del directorio no prueba escalabilidad del corte.
2. **M10, decisiones en paralelo.** Resolver el [cotejo de destinatarios](INVENTARIO-COMPONENTES.md#m10--destinatarios-efectivos-y-propuesta-para-readaudience) con Sistemas, Escolares y Coordinación. Mantener las ventanas propuestas del 15–16 y 22–23 de diciembre, 2–4 días hábiles en total separados del desarrollo. El intervalo de M10 supone que existe una certificación privada utilizable. Si se necesita una extensión Moodle o un servicio nuevo, estimarlo y autorizarlo por separado antes de comprometer fecha. Mientras no haya certificación, conservar las métricas conocidas y la población por confirmar.
3. M6 puede perfilar sin interferir con los contratos. M9 atenderá FT01 de Ciclos y la homologación solo con comparativas y aprobación. Conservar el margen de validación, seguridad y recuperación.

**Hitos.** Cierre técnico el 26 de diciembre de 2026. Sin trabajo del 28 de diciembre al 3 de enero inclusive. Reanudación el 4 de enero y entrega definitiva el 8 de enero de 2027. No programar cargas durante el descanso. La validación oficial queda condicionada a insumos autorizados y decisión de Sistemas.

## Revisión del plan tras M3 · 14 de diciembre de 2026

Se mantiene el objetivo de completar todas las intervenciones. **Cierre técnico el 26 de diciembre de 2026. Sin trabajo del 28 de diciembre al 3 de enero, ambos incluidos. Reanudación el 4 y entrega definitiva el 8 de enero de 2027.** Se mantiene la decisión de adelantar la validación de archivos si las áreas certifican versiones definitivas, o reservarla para el 4 de enero y condicionar el cruce a su aceptación. El calendario detallado inferior conserva sus hitos. Los cálculos siguientes sustituyen la estimación inicial, que se conserva como antecedente.

### Esfuerzo restante y secuencia

El [inventario de M10 y contrato propuesto](INVENTARIO-COMPONENTES.md#m10--reutilización-de-reportes) permite separar trabajo nuevo de adaptaciones. Las cifras son estimaciones de Desarrollo con pruebas y documentación. Son intervalos de planificación, sin compromisos de disponibilidad.

| Entrega de M10 | Original | Revisada | Reutilización y esfuerzo nuevo |
|---|---:|---:|---|
| Visual | 1–2 | 0,5–1 | Mantener ReportResults, tarjetas, tabla, filtros y estilos. Componer las filas de cada fuente y contrastar capturas. |
| Funcional | 1–2 | 0,75–1,5 | Conservar consultas y estado de navegación. Adaptar las tres proyecciones al mismo contrato de cobertura y corte. |
| Tareas | 1–2 | 0,5–1 | Mantener lector, intentos, libro y pruebas de cero. Adaptar la salida al desglose y comprobar parcialidad. |
| Foros y exámenes | 2–4 | 2–3,5 | Aprovechar el piloto para validar notas y participación. Quedan descubrimiento por unidad, permisos, fallos parciales, coste y extensión de cortes. |
| Población y destinatarios | 3–5 | 2,5–4 | Reutilizar normalización Saeko–SPAI, cruce y comprobaciones de destinatarios. Construir enlace privado versionado, resolver excepciones y demostrar cobertura al corte. |
| Indicadores | 1–2 | 0,75–1,5 | Adaptar selectores y pruebas de pares, personas y denominadores. Acreditar resultados por tipo y ámbito. |
| Detalles | 1–2 | 0,5–1 | Conservar detalle de tarea, enlaces y retorno de foco. Cubrir las celdas nuevas con evidencia autorizada. |
| **Total M10** | **10–19** | **7,5–13,5** | Hipótesis de reutilización condicionada a definiciones compatibles y servicios disponibles. |

**Capacidad.** Tras retirar M3, las 20–37 jornadas-persona se reducen a 17,5–31,5 incluyendo la partida de M8. Una vez aceptada M8 se proyectan **16,5–29,5** antes del cierre técnico. Son M4 (2–4), M6 (1–2), M7 (2–3), M9 (1–2), M10 (7,5–13,5), accesibilidad y continuidad (1–2), seguridad y recuperación (2–3). FT01 de Ciclos se incluye en M9 con error asociado, señal de invalidez, conservación del valor y retorno del foco. Si requiere cambiar el modelo de formularios se reestimará antes de intervenir. Se mantienen 2–3 jornadas de acompañamiento técnico en enero.

**Riesgo alto.** En los ocho días de lunes a viernes del 15 al 24, dos personas aportarían como máximo 16 jornadas. El esfuerzo posterior a M8 supone de tres a cuatro personas con dedicación plena y reparto ideal. Los plazos de aprobación y las dependencias pueden alargar el calendario. Antes del 16, Sistemas debe confirmar disponibilidad de equipo, revisores, archivos y servicios. De faltar alguno, elevar el desfase a las áreas responsables sin recortar pruebas, permisos ni cobertura de forma unilateral.

**Tiempo institucional separado.** Propuesta de dos ventanas de decisión de 1–2 días hábiles cada una, pendientes de confirmación. Primera, el 15–16 de diciembre para que Coordinación y Escolares acuerden definiciones, padrón y evidencia de destinatarios. Segunda, el 22–23 para revisar el resultado con muestras comparables si ya está disponible. Son 2–4 días de calendario hábil para revisión, solapables con trabajo independiente. El acceso efectivo a los servicios y la entrega de insumos oficiales no tienen plazo confirmado. La validación institucional del 4 al 8 de enero con datos autorizados es adicional. No se anticipa una aprobación por silencio.

**Secuencia recomendada, sujeta a autorización.** Integrar M8 solo después de la revisión. Para M4 medir primero las consultas de Usuarios, Carreras e Historial con 6 y 450 imparticiones. Usar el contrato de M8 como referencia para separar lecturas por pestaña y paginar historial. Preservar búsqueda global, revisión de ambas fichas, cobertura por ciclo, acceso efectivo y movimientos únicos. Una modificación del contrato debe mantener al consumidor anterior hasta migrarlo y probarlo. Repetir las regresiones de M2, M5 y M8. Diferir cambios comunes de tablas hasta M9.

M6 puede perfilar la carga sin editar Reportes y M7 preparar un banco de volumen reutilizable por M4 y M10. Mantener un único responsable del contrato de corte. En M10 los lectores, la conciliación y la presentación pueden avanzar por separado tras acordar el contrato. Unificar después selectores y detalles y volver a medir sobre la candidata integrada. Reutilizar las pruebas de revocación y recuperación para el cierre técnico, sin contar como aprobados los nuevos tipos de actividad por haber probado tareas.

### QA03 · Propuesta para Sistemas

La consulta de solo lectura del 14 de diciembre de 2026 encontró el [ruleset 26983172](https://github.com/victoryama-wq/indicadores_academia/rules/26983172) activo para `refs/heads/main`. La consulta de reglas efectivas confirmó un único control obligatorio, Validación Angular. La API de protección clásica devolvió 404. La protección efectiva proviene del ruleset. El [workflow](../.github/workflows/ci.yml) ejecuta ambos trabajos en PR a main, push a main y ejecución manual. GitHub Actions publica ambos con la integración 15368.

| Muestra desde M5 | E2E Edge en el primer intento |
|---|---|
| [#51 · a61f282](https://github.com/victoryama-wq/indicadores_academia/actions/runs/49303255755/job/151700895365) | Aprobado en 7 min 23 s |
| [main · a596417](https://github.com/victoryama-wq/indicadores_academia/actions/runs/49306209875/job/151711242919) | Aprobado en 7 min 43 s |
| [#52 · 3fa49b9](https://github.com/victoryama-wq/indicadores_academia/actions/runs/49307954250/job/151717414613) | Aprobado en 7 min 17 s |
| [main · 6a5884e](https://github.com/victoryama-wq/indicadores_academia/actions/runs/49312867328/job/151734842534) | Aprobado en 7 min 43 s |

**Recomendación pendiente de autorización.** Añadir E2E Edge al mismo control de estados obligatorios, manteniendo la política de actualización de base, la integración emisora, el ámbito y las excepciones actuales. Fragmento propuesto solo para los parámetros de `required_status_checks` en ese ruleset.

```json
{
  "strict_required_status_checks_policy": false,
  "do_not_enforce_on_create": false,
  "required_status_checks": [
    { "context": "Validación Angular", "integration_id": 15368 },
    { "context": "E2E Edge", "integration_id": 15368 }
  ]
}
```

El control formalizaría la revisión manual que ya espera los dos resultados. No agrega un tercer trabajo. El tiempo de integración queda condicionado por Edge y por la disponibilidad del runner, el navegador y el emulador. Un cambio de nombre o un workflow sin ejecución puede bloquear incluso un PR documental. Con la política actual, comprobar expresamente la base y el SHA antes de integrar. Las cuatro ejecuciones son evidencia favorable de dos entregas, no una garantía de estabilidad. Se conservan los [límites históricos de QA02](evidencia-m5/README.md).

Si Sistemas lo autoriza, guardar la configuración anterior, comprobar los contextos en un PR y revisar las reglas efectivas tras el cambio. Verificar que un Edge pendiente o fallido impide integrar y que ambos controles verdes satisfacen la regla en la misma revisión. Ante un fallo, conservar el primer artefacto y diagnosticarlo antes de repetir. Si la configuración impide emitir el contexto, Sistemas puede autorizar restaurar la lista anterior y verificarla. No se aplicó ninguna modificación.

## Calendario de referencia y estimación inicial · 14 de diciembre de 2026

**Entrega definitiva el viernes 8 de enero de 2027. Riesgo alto.** Sistemas fijó el cierre técnico previo a producción para el 26 de diciembre, el descanso del 28 de diciembre al 3 de enero inclusive y la reanudación el 4 de enero. Se retira la operación del 30 de diciembre. Las menciones anteriores en el historial y en la auditoría de preparación son antecedentes. Esta planificación no autoriza otras implementaciones, acceso a datos reales ni publicaciones.

Entre el 14 y el 25 de diciembre hay como máximo diez días de lunes a viernes, contando hoy completo y el 25. Se propone congelar la candidata el 24 y reservar el 26 como límite, sin suponer disponibilidad el 25 ni en fin de semana. Del 4 al 8 hay cinco días. Las estimaciones son jornadas-persona de Desarrollo, incluyen pruebas y documentación y excluyen tiempos de espera por insumos, aprobaciones y servicios externos.

| Trabajo anterior al cierre técnico | Jornadas | Dependencias y evidencia de salida |
|---|---:|---|
| M3 · Ciclos | 0,5–1 | Única implementación autorizada. Invertir respuestas, abandonar la vista y verificar controles y vencimiento. Sistemas revisa RX02. |
| M8 · Contratos y controles | 1–2 | Fijar el contrato de directorio con fichas antiguas antes de M4. Separar la decisión de Sistemas sobre exigir Edge en las reglas del repositorio. |
| M4 · Directorio | 2–4 | Sobre el contrato acordado, separar lecturas e historial y medir el coste. Validar búsqueda, operaciones concurrentes y permisos efectivos con Sistemas. |
| M6 · Arquitectura y carga | 1–2 | Perfilar carga inicial, aislar una responsabilidad y contrastar demo y privado. Conservar navegación, foco y umbrales. |
| M7 · Volumen y recuperación de cortes | 2–3 | Modelo de 450 o más imparticiones, varias actividades, páginas y sesiones de dos perfiles. Medir p50/p95, memoria, lecturas, escrituras, coste y fallos parciales. Demostrar recuperación del último corte y cero consultas nuevas al abrirlo. Sistemas acuerda límites de capacidad y gasto. |
| M9 · Sistema de diseño y formularios | 1–2 | Tras M3 y M4, comparar controles, tablas, diálogos y paneles realmente compartidos. Revisar estados, teclado y reflujo con Sistemas. |
| M10 · Reportes e integración de fuentes | 10–19 | Desglose inferior. La conciliación condiciona los indicadores y detalles. |
| Revisión transversal de accesibilidad y continuidad | 1–2 | Repetir AX02 con persona revisora y evaluar FT01, teclado, foco, avisos, axe, zoom y regresión de vistas aprobadas. Verificar los doce estándares en la matriz con evidencia por requisito. |
| Seguridad, preparación y ensayo de reversión | 2–3 | Revisar permisos por ámbito y vigencia, denegación directa, secretos, alertas, índices y configuración. Ensayar restauración de versión y lectura de corte en entorno aislado. Revisión independiente de Sistemas antes de producción. |

**Carga preliminar.** M3, M4, M6, M7, M8 y M9 suman 7,5–14 jornadas. Con M10 y las revisiones transversales se estiman 20,5–38 antes del cierre, más 2–3 de acompañamiento técnico en enero. El rango presupone contratos disponibles y excluye correcciones imprevistas y cambios académicos. En los ocho días de lunes a viernes del 15 al 24 se necesitarían entre tres y cinco personas de Desarrollo a tiempo completo incluso con reparto ideal. No consta esa capacidad. La secuencia de aprobaciones, conciliación y pruebas puede impedir el cierre aun con ese equipo.

**Decisión solicitada a Sistemas antes del 16 de diciembre.** Confirmar capacidad, revisores, disponibilidad de archivos y criterios de entrega con Coordinación y Escolares. Si faltan recursos o decisiones, escalar el desfase y acordar prioridades o una revisión formal del alcance o la fecha. Proteger primero integridad, seguridad, conciliación y recuperación. Posponer mejoras solo con aceptación explícita, dejando el alcance pendiente visible. Un alcance reducido no acredita el cierre integral del estándar.

### Qué puede avanzar en paralelo una vez autorizado

- Separar por ramas M3 en Ciclos, los contratos de M8 y el banco de pruebas de M7. M6 puede perfilar el paquete en paralelo. Reservar los cambios en rutas y carga compartida para una sola rama.
- Integrar los contratos antes de modificar el directorio en M4. Dejar M9 después de M3 y M4 para evitar dos ediciones del mismo formulario. Separar la comprobación de accesibilidad de la extracción visual.
- En M10 acordar primero un contrato único de cobertura. Con ese contrato, maquetar contra muestras y desarrollar los lectores y la conciliación en ramas separadas. Un solo responsable integra selectores, indicadores y detalle. Coordinar con M6 cualquier cambio en Reportes. Reutilizar los escenarios de M7 y repetirlos sobre la candidata integrada.
- Ordenar los PR que compartan archivos, actualizar su base al integrarse el anterior y repetir CI sobre cada SHA. Reservar los ID al iniciar cada entrega y conciliar las entradas nuevas de estado, matriz y plan sin sustituir las históricas.

### Hitos propuestos y condiciones de paso

| Ventana | Responsable y resultado exigible |
|---|---|
| 14–16 dic | Sistemas dimensiona equipo y acceso a entornos. Coordinación define cobertura y criterios de M10. Escolares y responsables de SPAI y Saeko confirman formatos, cortes y disponibilidad. Resolver la viabilidad del calendario. |
| 17–22 dic | Solo con autorización y capacidad confirmadas, integrar por etapas, medir volumen y cubrir contratos, accesibilidad y seguridad. El 22 revisar bloqueos, desfases y cobertura real frente a las doce áreas del estándar. |
| 23–24 dic | Opción anticipada para archivos si las áreas certifican versión final y canal privado autorizado. Validar formato, ciclo, totales, duplicados, bajas, grupos compartidos y excepciones. Registrar versiones y fecha de corte. Si son preliminares, solo ensayar estructura y reservar validación oficial para enero. |
| 24–26 dic | Candidata identificada por SHA, dos controles verdes, comparativas, límites de carga aceptados, revisión de seguridad y prueba de recuperación. Sistemas revisa el expediente. Si faltan controles, registrar el bloqueo antes del descanso. |
| 28 dic–3 ene | Periodo no laborable. Sin operaciones institucionales, cargas, publicaciones ni revisiones programadas. |
| 4 ene | Reanudación. Opción base para recepción y validación oficial si no pudo adelantarse. Revalidar versiones anticipadas y movimientos posteriores. Solo con insumos aceptados, autorización y entorno preparado, ejecutar el cruce 27-2 y reservar su primer corte institucional. |
| 5–6 ene | Sistemas y Escolares concilian padrón, matrícula activa, destinatarios y entregas. Coordinación contrasta cifras, filtros, evidencia y detalles al mismo corte. Repetir las pruebas afectadas por incidencias. |
| 7 ene | Decisión de salida por Sistemas y Coordinación. Para cualquier publicación autorizada identificar primero revisión, versión de Hosting, configuración compatible y copia recuperable. Validar sesión, roles y cifras. Ante divergencias, detener la salida, recuperar las versiones y el último corte válido y verificar de nuevo. |
| 8 ene | Entrega definitiva con acta de aceptación, alcance, matriz, versiones, CI, evidencia institucional por canal privado y responsable de soporte. Si falta cobertura crítica, autorización o conciliación, informar incumplimiento y elevar la decisión. |

### M10 · Estimación inicial antes del inventario

| Parte | Jornadas | Condición para aceptar |
|---|---:|---|
| Homologación visual | 1–2 | Comparar las tres fuentes con la referencia aprobada, cuatro tarjetas, filas por tipo y cuatro columnas, conservando filtros y anchos. |
| Homologación funcional | 1–2 | Contrato común por fuente, corte y ámbito. Distinguir ausencia, cero, falta de cobertura y datos por confirmar. |
| Tareas | 1–2 | Probar todas las unidades y actividades sin fechas. Diferenciar calificación de la actividad y nota directa del libro, incluido cero, sin duplicar entregas. |
| Foros y exámenes | 2–4 | Acreditar participación, intentos y calificación con evidencia suficiente. Coordinación decide qué cuenta como pendiente, qué intento prevalece y cómo tratar notas globales. |
| Población y destinatarios | 3–5 | Conciliar Saeko, SPAI, matrícula activa y asignaciones de actividad por identidad. Resolver excepciones, grupos compartidos, suspendidos y cuentas sin identificar. Escolares valida el denominador antes de calcular Sin entrega. |
| Indicadores | 1–2 | Acordar con Coordinación unidades de conteo, denominadores, Sin evidencia y cobertura parcial. Conciliar totales y subtotales por carrera, ciclo y actividad con la misma población. |
| Navegación a detalle | 1–2 | Cifras respaldadas, ámbito verificado en servidor, regreso con filtros, corte y foco. Validar enlaces directos y navegación por teclado. |

Coordinación debe aprobar las definiciones y la comparación antes y después. Sistemas acredita fuentes, permisos y recuperabilidad. Si el servicio no aporta evidencia suficiente de participación o destinatarios, la ampliación queda bloqueada hasta acordar fuente y alcance. El rango de 10–19 jornadas no incluye ampliar permisos externos ni obtener nuevas fuentes.

**Cierre de M5.** Sistemas aprobó QA02 en el alcance medido y el [#51 se integró con CI aprobada](https://github.com/victoryama-wq/indicadores_academia/pull/51#issuecomment-7702111894).

**Antecedente de M3 antes del cierre.** Desde el merge de M5 en `a596417`, la corrección se limita a RX02 en Ciclos y a su lectura del catálogo. [Resultados antes y después](evidencia-m3/README.md). FT01 sigue parcial. La asociación del motivo de rechazo del periodo, el foco y la validación se proponen para evaluación independiente. Las demás entregas requieren autorización.

## Antecedentes y estimaciones de la auditoría

**Estado al 14 de diciembre de 2026.** Sistemas aceptó funcionalmente M2 en `6156baa`. El [#50](https://github.com/victoryama-wq/indicadores_academia/pull/50) se integró en `24de7d1`. AX02 conserva los límites del [muestreo con lector](evidencia-m2/README.md) y FT01 sigue parcial por Ciclos.

**M5 · QA02 antes del visto bueno.** Se adelantó exclusivamente el diagnóstico de geometría. En Reportes con insumos pendientes se podía medir la selección anterior al cierre de «Más filtros». La [prueba](../scripts/vista-filtros.mjs) comprueba el cierre y las cinco etiquetas antes de tomar los rectángulos. Conserva las comparaciones y deja evidencia en el artefacto de Edge. [Experimento, tres series completas y control negativo](evidencia-m5/README.md). Sistemas revisará la comparación, el primer artefacto y los dos controles del SHA propuesto antes de decidir su integración. La tabla conserva los problemas de partida.

**Cierre de M1 · 12 de diciembre de 2026.** Sistemas aceptó NV03 y AX03 y la comparación de Reportes por fuente y de Grupos y asignaturas. El [PR #48](https://github.com/victoryama-wq/indicadores_academia/pull/48) integró la corrección en `8a2bda6`. [Medidas y regresiones con datos ficticios](evidencia-m1/README.md).

**Criterio para todas las entregas.** Antes de modificar una vista, identificar el alcance aprobado, su responsable y su referencia en la [ficha de adopción](ADOPCION-ESTANDAR.md#referencias-aprobadas). Conservar estructura, indicadores, filtros, tablas, jerarquía y navegación. Una modificación sustancial deberá justificarse, compararse en los mismos recorridos y recibir el visto bueno del área responsable.

| Orden e IDs | Objetivo, módulos y problema comprobado | Propuesta y dependencia | Esfuerzo razonado y riesgo del cambio | Pruebas, criterio de aceptación y evidencia antes/después |
|---|---|---|---|---|
| **M1 · P1** NV03, AX03 | Reportes operativos. El selector Actividad Moodle sobresale 79 px a 320 y 24 a 375. La cifra de pendientes aparece separada de su nombre accesible. | Acotar el select al espacio disponible, mantener texto de opción identificable y construir el nombre del botón a partir de la cifra y categoría visibles. Usar la misma muestra con actividad y pendientes. | 0,5–1 jornada. Son dos controles de una misma vista. Riesgo de truncar la opción elegida o cambiar la geometría de los filtros aprobados. | [Antes](evidencia-auditoria-020/escenarios.json) y [nombre observado](evidencia-auditoria-020/ampliacion.json). Después, medir los cinco anchos, axe y acceso por teclado/voz. El documento cabe, cifra y contexto coinciden, abre/cierra detalle sin perder foco. Mantener aserciones de filtros. |
| **M2 · P1** AX02, FT01 | Usuarios y carreras. Un envío sin correo deja error general. A 200 % se lee en el árbol AX, pero la prueba con Orca no acredita que se comunique el resultado del guardado y relevo. | Asociar error, campo y estado inválido. Revisar la secuencia de mensaje, recarga y cambio de foco. Acordar con Sistemas las frases que permiten decidir si reintentar. | 1–2 jornadas por los tres estados y la comprobación con lector. Riesgo de doble anuncio o pérdida de la búsqueda al regresar. Depende de identidades ficticias y una revisión humana con tecnología de asistencia. | [Antes](evidencia-auditoria-020/error-zoom-nativo.png). Después, repetir correo vacío, éxito y conflicto por revisión, con lector, teclado, zoom y foco. La persona identifica la cuenta y el resultado una sola vez, sin navegar a ciegas ni duplicar el movimiento. |
| **M3 · P2** RX02 | Ciclos. Un fallo antiguo deja una alerta junto al estado válido reciente. | Comprobar vigencia/destrucción también al tratar error. Distinguir actualización manual de retorno de pestaña. Reusar la pauta ya probada en el directorio. | 0,5–1 jornada. Cambio local con dos órdenes de resolución. Riesgo de ocultar un fallo vigente. | [Antes](evidencia-auditoria-020/ciclos-error-tardio-1024.png). Después, error tardío + éxito reciente y orden inverso. Debe mostrarse el resultado de la última lectura, incluido su error real. Repetir el vencimiento exacto sin activar trabajador. |
| **M4 · P2** PE02, FT03, FB04 | Lectura de directorio, catálogo e historial. Abrir Usuarios dispara tres colecciones y reconstrucción de cobertura del ciclo. En la muestra grande se devuelven 161 documentos lógicos. | Comparar lectura por pestaña, historial paginado y un resumen de cobertura versionado. Probar búsqueda global por correo, abreviatura o nombre antes de decidir paginación de fichas. Mantener en servidor transacciones y vigencias. | 2–4 jornadas. Requiere probar consultas y compatibilidad de fichas anteriores. Riesgo de mostrar permisos o cobertura obsoletos en una segunda pestaña. | [Antes](evidencia-auditoria-020/volumen.json). Después, repetir 6 y 450 imparticiones con iguales fichas e historia. Abrir Usuarios evita documentos exclusivos de Historial/cobertura. Mantener LAF, equivalencia, transferencias, 409 y acceso efectivo en la siguiente consulta. |
| **M5 · P2** QA02 | CI de geometría de filtros de Reportes. Un mismo SHA falló y pasó al reintentar. La causa sigue sin determinarse. | Registrar DOMRect, estado de fuentes/animación y viewport en el intento que falla. Comparar referencia, vacío y completo sin alterar aserciones ni diseño. Depende de conservar el artefacto del primer fallo. | 0,5–1 jornada de instrumentación; plazo de reproducción incierto. Riesgo de introducir esperas que oculten el fallo. | [Antes, primer fallo](https://github.com/victoryama-wq/indicadores_academia/actions/runs/48796914800/job/150024381474). Después, ejecuciones con medición idéntica, traza atribuible a SHA/ancho/estado y explicación si se reproduce. Un reintento verde no cierra la causa. |
| **M6 · P2** PE01, AR03, FB05 | Presupuesto Angular. Demo y privado superan 500 kB. Reportes y las vistas de ciclo comparten dependencias, con responsabilidades repartidas entre shell y rutas. | Comparar imports y stats iniciales con recursos realmente usados en Inicio. Evaluar un límite de carga a la vez. Si se extraen selectores o componentes, hacerlo solo donde ya se reutilizan. | 1–2 jornadas de perfilado y un PR pequeño para la mejora elegida. Riesgo de trasladar tiempo de espera a navegación o degradar foco. | [Antes](AUDITORIA-ESTANDAR-020.md#mediciones-reproducibles). Después, stats demo/privado, latencia a Inicio y primer uso de Reportes. Mantener umbrales existentes y jerarquía visual; documentar bytes y tiempos obtenidos. |
| **M7 · P2** PE03–04, FB03, SE03 | Estimar coste de recuperar/guardar el corte completo y capacidad de operación. 450 coincidencias de catálogo se probaron; muchas actividades, múltiples páginas y concurrencia interusuario siguen sin caracterizar. | Generar en emulador actividades, fragmentos y dos roles, separar lectura actual/último guardado/consulta por fecha. Sistemas podrá cotejar después reglas, índices, IAM, métricas agregadas y recuperación en una intervención autorizada. | 2–3 jornadas de modelo y pruebas. Riesgo de extrapolar emulador a región o datos sintéticos a matrícula oficial. Dependencia de distribución agregada aprobada y presupuesto de referencia. | [Antes](evidencia-auditoria-020/volumen.json). Después, p50/p95, llamadas al lector, documentos y memoria por acción, cobertura y recobro tras error. Abrir un corte guardado mantiene cero llamadas nuevas al lector. |
| **M8 · P2** AR02, QA03 | Contratos de directorio y entrega. UI declara DTO local y consume JSON; solo Angular figura como control requerido en el ruleset. | Proponer prueba de contrato con campos obligatorios y datos creados antes del importador. Revisar con Sistemas la conveniencia de exigir Edge por regla y el coste de su intermitencia. Son decisiones separables. | 0,5–1 jornada por decisión. Riesgo de endurecer el contrato sobre registros anteriores o bloquear entregas por el fallo de geometría. | Antes, [código de lectura](../src/app/features/admin/directory/directory.ts) y [ruleset](https://github.com/victoryama-wq/indicadores_academia/rules/26983172). Después, fixtures válidos/antiguos/incompletos y decisión sobre controles documentada por Sistemas. |
| **M9 · P3** DS02, DS04, RX04 | Homologar controles y tablas donde coinciden las necesidades reales. La ficha y ciclos ya comparten estilo y usan ngModel, con estado de formulario distinto. | Comparar tablas y controles a 639/680 px y densidad móvil. Extraer tokens/patrones que beneficien a ambos consumidores. Revisar el nombre del ciclo junto con su formulario. | 1–2 jornadas según las variantes conservadas. Riesgo de perder etiquetas por celda, foco visible o distribución ya aprobada. | [Antes](evidencia-auditoria-020/README.md). Después, capturas comparables, contraste, teclado y datos largos. Conservar etiquetas académicas y administrativas y aprobar cada variante con Sistemas. |

## M10 · Homologación funcional y visual de Reportes entre fuentes de datos

**Estado:** propuesta independiente. Sistemas y Coordinación Académica decidirán el alcance tras revisar qué evidencia respalda cada celda. El desglose vigente figura en la planificación del 14 de diciembre.

La referencia es **Datos simulados → Entregas calificadas y pendientes**. La secuencia es filtros institucionales, resumen con cuatro tarjetas (estudiantes únicos, entregas calificadas, entregas pendientes y avance de calificación) y desglose por Actividad integradora (Tarea), Foro y Examen. La tabla presenta Calificadas, Pendientes, Sin entrega y Sin evidencia. Las cifras con detalle acreditado permiten consultarlo y volver con los filtros, el corte y el foco de origen. [Referencia a 1440 px](evidencia-reportes-27-2/aprobada-simulada-1440.png) · [Referencia a 375 px](evidencia-reportes-27-2/aprobada-simulada-375.png) · [Paneles de filtros por vista](evidencia-filtros-institucionales/README.md).

| Fuente | Diferencia anterior a M1 | Cobertura o decisión pendiente |
|---|---|---|
| Moodle 27-1, piloto de Unidad 1 | Muestra los tres tipos. El desglose tiene Calificadas, Pendientes y Sin entrega. Falta la columna Sin evidencia. | La tarea acredita el estado de cada entrega. El foro aporta notas globales y el examen notas finales. Sus pendientes quedan por confirmar. Para calcular Sin entrega por grupo se requiere conciliar el padrón y los destinatarios de cada actividad. |
| Moodle 27-2, corte operativo | Desglosa las tareas por asignatura e impartición. Calificadas es texto en la tabla. La cifra positiva de pendientes y el nombre de la actividad abren detalle. Faltan Sin entrega y Sin evidencia como columnas. | El lector operativo descubre tareas. Cubrir foros y exámenes de todas las unidades requiere identificar actividades y acreditar sus notas y estados. El cruce SPAI identifica la impartición. El padrón Saeko y los destinatarios en Moodle deben sustentar cualquier indicador por estudiante y grupo. |

**Decisiones y aceptación.** Sistemas verificará la procedencia, vigencia y cobertura por tipo de actividad. Coordinación decidirá con Sistemas las etiquetas y los indicadores que pueden desglosarse. Se requiere distinguir un cero comprobado, una ausencia acreditada, un dato pendiente y una actividad fuera de cobertura. Para revisar una propuesta, repetir con datos ficticios los mismos filtros, grupos y cortes en las tres fuentes, comparar capturas y cifras, abrir los detalles habilitados con teclado y volver al control de origen. La calificación directa del libro conserva su significado diferenciado del estado de la entrega. Cualquier cambio sustancial de indicador o recorrido requiere justificación, comparación y visto bueno del área responsable. [Cobertura por módulo](AUDITORIA-PREPARACION-27-2.md).

## Transferencia posible al estándar institucional

Tras una intervención aceptada, Desarrollo puede proponer al rector tres ejemplos reutilizables con datos sintéticos: una prueba de vigencia de respuestas con dos pestañas, una medición de accesibilidad que contraste DOM, árbol AX y salida de lector, y una ficha de coste por acción que separe documentos leídos, latencia y volumen de respuesta. La elegibilidad de carreras, los alias Saeko–SPAI, los nombres de roles y los umbrales de esta aplicación pertenecen al proyecto.

**Antecedente del 12 de diciembre, antes del cierre de M2.** Sistemas revisa M2 con la persona usuaria del lector de pantalla. Se propone adelantar a continuación el diagnóstico de M5 (QA02). El PR #49 reprodujo el fallo en Reportes a 375 px, con dos posiciones horizontales frente a una. El mismo SHA aprobó al reintentar. Se conservan la medición original y las aserciones; la causa sigue pendiente. [Fallo en Edge](https://github.com/victoryama-wq/indicadores_academia/actions/runs/49017713394/job/150771673238) · [Reintento](https://github.com/victoryama-wq/indicadores_academia/actions/runs/49017713394/job/150774066875).

M10 permanece como propuesta independiente, pendiente de definición funcional con Sistemas y Coordinación Académica. El calendario anterior preveía carga el 30 de diciembre y puesta en operación el 4 de enero. Queda sustituido por el calendario vigente de este documento.
