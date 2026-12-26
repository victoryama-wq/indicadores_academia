# Cortes académicos recuperables de 27-2

## Coherencia del lote · IMP-2026-12-26-002

**Discrepancia reproducida en entradas directas.** El inventario ya descartaba dictámenes con localizador distinto. La ruta directa de laboratorio usaba la decisión curricular sin ese cotejo y solo contrastaba la matrícula con la lectura una vez obtenida la actividad. La configuración podía producir un total sin ese último paso. Véase la [comparación por caso](MATRIZ-CUMPLIMIENTO-020.md#contraste-con-la-candidata-publicada).

**Adquisición nueva.** La [decisión compartida](../preview/functions/moodle/di-selection.mjs) y la [admisión del lote](../scripts/moodle/audience/discovery.ts) exigen el literal de la oferta. La matrícula se contrasta cuando la regla la requiere. [Configuración](../scripts/moodle/audience/configuration-report.ts) y [reporte](../scripts/moodle/audience/indicators.ts) pasan por esa admisión antes de generar resultados. La [autoridad de calendario](../scripts/moodle/audience/calendar-integrity.ts) ya cubría oferta, dictamen y población. Se comprueba la entrada vigente frente a su autoridad antes y después de observar, y la fila SPAI de cada respuesta contra la oferta fijada. Una pérdida de vigencia invalida el lote. No se publica un subtotal. Solo la interpretación de evidencia materializada admite el formato anterior sin ambos campos. Se mantiene el permiso actualizado al reabrir.

**Alcance de servicio.** [runBatch](../preview/functions/moodle/cycle-batch.mjs) selecciona antes de buscar. El control sintético con una referencia descartada buscó únicamente la otra. La [composición de Functions](../preview/functions/index.mjs#L24) no inyecta `readEdition`. El [almacén](../preview/functions/moodle/batch-store.mjs#L40-L62) responde 409 en un cruce nuevo de 27-2 sin esa fuente. El emulador confirma el bloqueo previo al lector y que un cambio de edición impide sustituir el último corte válido. El fallo de las funciones directas no acredita una consulta equivocada en la institución.

## Admisión de cortes nuevos y reapertura · IMP-2026-12-26-001

| Fase | Garantía de laboratorio |
|---|---|
| Inventario | [selectInventory](../preview/functions/moodle/di-selection.mjs) contrasta ciclo, versión SPAI, oferta y resolución de la edición DI del servidor. Conserva los motivos de descarte para Sistemas. El lector solo busca las referencias literales elegibles distintas. El cliente no aporta la edición ni adquiere permisos por el dictamen. |
| Nueva adquisición | [preselect y admit](../scripts/moodle/audience/discovery.ts) determinan el criterio por oferta. [collectReport](../scripts/moodle/audience/indicators.ts) valida el lote del ámbito y la autoridad de calendario antes de llamar al lector. La regla histórica solo se admite en una especialidad acreditada bajo su criterio. Una oferta en revisión o sin el respaldo requerido impide el resumen conjunto. Se puede pedir el curso válido aparte. |
| Configuración nueva | [configurationReport](../scripts/moodle/audience/configuration-report.ts) exige la misma admisión. Conserva la distinción entre dato de configuración, visibilidad y evidencia de la actividad. No publica configuraciones parciales como totales. |
| Persistencia | El sello de la edición se contrasta en el catálogo, en la caché y en las transacciones de generación. Si la fuente deja de coincidir, se rechaza la consolidación y se conserva el último corte publicado. |
| Recuperación | [reviewCut](../scripts/moodle/audience/review-cut.ts) reabre evidencia materializada con `laboratoryReport` y `storedConfiguration`. Estas proyecciones y `locate` no autorizan adquisición. El formato anterior conserva su regla. Abrir por ID o fecha aplica permisos actuales y no consulta Moodle. La entrada actual sin ID ni fecha contrasta la edición antes de reutilizar un guardado. |

**Alcance.** La edición sintética solo se inyecta en ensayos. Sin proveedor acreditado, el nuevo cruce operativo responde con conflicto antes de invocar al lector. La pérdida de evidencia de una oferta ya elegida no equivale a un descarte previo válido. Validar vigencia, presupuesto, paginación y trazabilidad antes de conectar una fuente real.

## Matrícula por versión · IMP-2026-12-23-001

La autoridad del laboratorio prepara el curso a partir del [cruce vigente](CRUCE-SAEKO-SPAI-27-1.md#matrícula-activa-en-la-oferta-di--imp-2026-12-23-001). La proyección `matricula-di-v1` identifica curso, ciclo, instante, referencia, cobertura, localizador literal y versiones de fuente. Separa estado de cuenta, rol y estado de cada vía de matrícula. `plan-v1` conserva la interpretación histórica y las especialidades. Un histórico sin marca mantiene su huella anterior. No se migran registros.

La [huella de curso](../scripts/moodle/audience/calendar-integrity.ts) liga la nueva proyección a oferta, vínculo, política, grupos, asignaciones, constancias y calendario. Al cambiar evidencia se debe renovar la autoridad del corte. Con referencia antigua se rechaza la operación. Al renovar solo la constancia puede cambiar la trazabilidad sin modificar las cifras. El [proveedor](../scripts/moodle/audience/provider.ts) contrasta el origen, las cuentas y las versiones en cada actividad y mantiene las dispensas acreditadas. Una página incompleta no acredita cero. Una matrícula completa y vacía sí puede acreditar cero vínculos.

La adquisición requiere permiso independiente para leer el curso completo. La proyección de coordinación se acota antes de agrupar. Las personas sin conciliación suficiente permanecen en el institucional y quedan pendientes de atribución. Los totales por coordinación solo son aditivos con ámbitos disjuntos y cobertura completa. No sumar configuraciones compartidas. La [reapertura](../scripts/moodle/audience/review-cut.ts) usa la copia materializada y revalida acceso sin nuevas lecturas. Ante cambio de permiso se deniega esa proyección. La persistencia y el proveedor institucional de esta regla siguen pendientes.

## Participación por equivalencia · IMP-2026-12-23-001

**Antecedente de b44d15f.** Los requisitos de inclusión de esta sección corresponden a la regla anterior.

Laboratorio. Exigir referencia de servidor, ciclo, curso, hoja y fila de oferta, programa y cohorte de origen, destino curricular con su plan, versiones de catálogo y política, intervalo desde inclusivo hasta exclusivo y ausencia de revocación. Una constancia individual vincula además a la persona. Comprobar siempre asignación, plan, cuenta y destinatarios mediante sus propias fuentes. Las vías de matrícula no multiplican los pares. Aplicar el ámbito de consulta independientemente del respaldo académico.

La huella específica incluye dictámenes, constancias, grupos y asignaciones cuando existen los nuevos respaldos. Se conserva la huella anterior sin ellos. La autoridad debe cambiar la generación al sustituir o revocar evidencia. Un respaldo exigido ausente o incoherente impide publicar un subtotal como si estuviera completo. La reapertura comprueba el permiso actual y conserva el resultado histórico sin nuevas lecturas. No hay migración ni nuevo publicador.

## Regla del vínculo · IMP-2026-12-18-003

El [cruce](../preview/functions/moodle/batch-store.mjs) registra `spai-literal-v1` en la cabecera y el resultado de una ejecución satisfactoria. Un cruce previo sin esa regla debe volver a ejecutarse para alimentar otra lectura. El servidor comprueba la revisión al resolver cursos y al avanzar los cortes de tareas y mixtos. La versión de SPAI y el ciclo siguen delimitando la caché. Una edición antigua sin la marca queda disponible como insumo, sin habilitar el detalle por vínculos heredados.

[Prueba en emulador](../preview/functions/moodle/mixed-cuts.cases.mjs) de cambio de ciclo, rechazo de consolidación y reapertura por ID sin Moodle. No hay migración de cortes publicados. Su recuperación conserva los datos originales y vuelve a comprobar el permiso actual.

## Plazos efectivos · IMP-2026-12-18-001

En la opción C se conserva el mayor plazo docente acreditado hasta la primera ampliación que cubre el envío. Si la propuesta lo recorta se registra teacherConflict sin adelantar la mora. Ejemplo ficticio con cierre del 24 al 26 y propuesta docente del 28 frente al 30 reconocido. Se conserva el 30. Una entrega extendida al 26 y cierre definitivo del 24 no reabre la actividad. Sin ampliación efectiva de cierre, el porcentaje afectado queda indeterminado y se registra incidencia, sin imputar incumplimiento. La excepción individual solo vale para su destinatario y se revisa dentro del ámbito visible. Un foro o examen sin fecha de entrega exigible se valida por sus campos aplicables. Se preservan los cortes originales.

## Integridad del calendario · IMP-2026-12-17-006

En el [laboratorio de servidor](../scripts/moodle/audience/calendar-integrity.ts) una autoridad externa al archivo entrega generación y referencia por curso con origen y SHA-256 esperado. Usar un manifiesto previamente custodiado. Nunca derivar el valor de confianza del mismo lote que se intenta aceptar. El ensayo genera referencias de una plantilla ficticia independiente antes de alterarla. La huella comprueba igualdad, por sí sola no certifica procedencia ni sustituye permisos.

Serialización JSON de tuplas de orden fijo, instantes UTC, texto de actividad NFC y colecciones ordenadas sin descartar duplicados. Se excluye posición física. La identidad común vincula formato, fuente, generación, ciclo, edición, intervalo y programación completa con bloques, modalidades, fechas, tipos, unidades, parciales y ponderaciones. La específica incorpora curso, modalidad, bloque, excepciones y plazos docentes por CMID. Revalidar al adquirir y consolidar. Falta de referencia o diferencia invalida el cálculo. Al recuperar se necesita el manifiesto original y el permiso actual, sin consultar Moodle.

Para DI, versionar identidades por programa, plan, asignatura, antecedentes, alcance y vigencias. Para SPAI, por oferta, grupos, modalidad y localizador. Para Saeko, solo la proyección depurada y su corte, con identificadores seudónimos y huella protegida en servidor. Aplicar a movimientos y restricciones por generación. Pendiente fijar la autoridad, rotación, custodia e invalidación transaccional antes de uso real. No publicar huellas individuales ni recalcular cortes antiguos con fuentes nuevas. M10.3c conserva su formato y su último corte válido.

## Compatibilidad de laboratorio · IMP-2026-12-17-002

El [ensayo METURS](INVENTARIO-COMPONENTES.md#arquitectura-meturs--imp-2026-12-17-002) opera en memoria, fuera del gateway. Un corte conserva la revisión, la política por ciclo y las atribuciones de ese instante. El acceso se vuelve a evaluar con el ámbito vigente. Una generación revocada o incoherente no publica resultados. La prueba usa una copia independiente y las regresiones históricas del emulador cubren el formato existente. No se migraron documentos ni se añadió un formato persistido. Antes de conectar el proveedor, acreditar la captura inmutable de política, duración, alcance, calendario y excepciones en la misma versión de las fuentes. Nunca recalcular un corte histórico con la política posterior.

Desde cualquiera de las cuatro vistas del ciclo operativo, Sistemas abre **Cambiar corte → Guardar nuevo corte**. La función lee en el servidor las imparticiones del cruce vigente. Al terminar, **Enlace a este corte** fija el identificador en la URL. Las cuatro vistas conservan ese identificador al navegar y recalculan sus indicadores sobre las mismas filas seudónimas.

**Ver la lectura actual** abre el último corte guardado. En **Consultar corte por fecha (Cancún)** se recupera el último guardado de ese día. Un enlace por identificador permite distinguir dos cortes del mismo día. La hora de guardado y el intervalo observado de Moodle aparecen por separado. Antes del primer guardado se conserva la consulta en vivo del operativo. La consulta de una fecha o identificador sin corte devuelve un estado sin datos.

## Contenido y control de acceso

En Firestore, `academiaCortes/p02` contiene el intento en curso y el puntero al último corte válido. El manifiesto inmutable de `guardados/{id}` registra hora de guardado UTC, día de Cancún, versión del insumo SPAI, revisión del cruce y cobertura (imparticiones, tareas o incidencias de catálogo y tareas con evidencia). La zona de presentación es `America/Cancun`. El catálogo, las actividades, alias de estudiantes, estados y notas del libro proceden del servidor y se guardan en páginas de hasta 384 KiB bajo `lecturas/{id}`. Los alias comparten clave dentro de un corte para contar personas una vez. El padrón Saeko sigue pendiente y el grupo conserva su indicación de población por confirmar.

La API requiere sesión en cada solicitud. Antes de entregar el catálogo o las tareas guardadas aplica el perfil y ámbito vigentes sobre las imparticiones del corte. Coordinación y Dirección solo consultan. El navegador envía identificadores al solicitar una actualización. La función obtiene directamente del lector la evidencia que persiste.

La candidata de ciclos amplía este mecanismo a los periodos operativos habilitados. El cierre bloquea el enlace histórico y la reapertura durante el resguardo permite recuperar las mismas páginas. [Ciclo de vida y depuración](CICLOS-RESGUARDO.md).

## Recuperación

Una actualización se inicia sobre una revisión SPAI y reúne una respuesta por curso. Una lectura transitoria fallida impide publicar el candidato. Una actividad explícitamente restringida conserva su aviso y cuenta en la cobertura parcial. Al finalizar, una transacción comprueba el identificador del último intento, la revisión SPAI y la cobertura de cursos antes de mover el puntero. El proceso puede interrumpirse entre cursos sin modificar el corte anterior.

Después de un fallo se puede volver con **Ver la lectura actual**, o abrir el enlace fijado a un corte anterior. Se puede repetir **Guardar nuevo corte** para iniciar otra lectura completa. Sistemas debe acordar con TI el periodo de retención y la limpieza de intentos abandonados, y verificar en la revisión previa a publicación que las reglas vigentes impiden el acceso directo de clientes Firestore a `academiaCortes` y sus subcolecciones. Esta entrega utiliza exclusivamente el emulador.

## Evidencia reproducible

El recorrido de Edge usa la función privada, Firestore emulado, identidades ficticias y un lector Moodle instrumentado en memoria. Parte de una impartición con una tarea acreditada y otra de equipo fuera de cobertura.

| Comprobación | Resultado esperado y verificado localmente |
|---|---|
| Guardar desde Reportes | 3 personas, 1 entrega calificada, 2 pendientes y 33 % de avance. Cobertura de 1 impartición y 1 de 2 actividades con evidencia. |
| Inicio, Grupos y asignaturas, Seguimiento docente, Reportes | El mismo ID en cada enlace. Cada ruta se comprueba tras una recarga y en una segunda pestaña. Cero llamadas al lector durante estas consultas y la apertura por fecha. |
| Ámbito al recuperar un corte | Coordinación accede al curso asignado. Dirección con otra carrera obtiene un catálogo vacío y el detalle directo devuelve 403. Ambas identidades reciben 403 al intentar iniciar una actualización. |
| Cambio de permiso sobre el histórico | La misma sesión de Coordinación reabre el mismo enlace al primer corte después de guardar uno más reciente. Al pasar de DEMO a OTRA, el listado pasa de una impartición a ninguna, las tarjetas muestran «Por confirmar» y el detalle responde 403. Dirección mantiene la impartición, las tres filas de detalle, una calificada, dos pendientes y 33 % en el mismo enlace. El contador del lector permanece sin incremento en las cuatro aperturas. |
| Lectura fallida | El curso devuelve 503 y el cierre incompleto devuelve 409. Se recupera el ID anterior. |
| Dos actualizaciones y cambio de insumo | La segunda guarda 1 calificada y 3 pendientes (25 %). El cierre tardío de la primera devuelve 409. El enlace anterior conserva 33 %. Un cambio de revisión SPAI también impide concluir el intento en curso. |

Con la vista privada compilada, Node 22, Microsoft Edge y Firestore escuchando en loopback:

```bash
FIRESTORE_EMULATOR_HOST=127.0.0.1:18481 node --test preview/functions/academic-cuts.browser.test.mjs
```

La prueba produce capturas ficticias de las cuatro vistas en `test-results/corte-guardado/`. En CI forman parte del artefacto **playwright-edge**. [Recorrido y aserciones](../preview/functions/academic-cuts.browser.test.mjs).

## M7 · Capacidad y recuperación en laboratorio

14 de diciembre de 2026 · [base 11ced53](evidencia-m7/base-450.json) · [cuatro escenarios M7](evidencia-m7/volumen.json) · [instrumento](../scripts/medir-cortes.mjs). La base y la candidata usaron el mismo instrumento. La comparación 450×7 evalúa el coste del control transaccional adicional. Ningún resultado procede de producción.

### Repetir la medición

Desde la raíz, con las dependencias de los dos lockfiles, Node 22.23.5, Java 21 y el emulador 1.22.0 verificado con el SHA-256 de [CI](../scripts/firestore-ci.sh). Ejecutar el primer comando en otra terminal, indicando la ruta del JAR local. Detenerlo al terminar. Cada proceso crea un proyecto ficticio independiente. El instrumento rechaza un host distinto de 127.0.0.1.

```bash
java -Xmx3g -jar "$FIRESTORE_JAR" --host 127.0.0.1 --port 18507
```

```bash
set -eo pipefail
export FIRESTORE_EMULATOR_HOST=127.0.0.1:18507 GCE_METADATA_HOST=127.0.0.1:9
for caso in control media operativa ampliada; do
  node scripts/medir-cortes.mjs "$caso"
done | jq -s . > /tmp/m7-volumen.json
node --test preview/functions/moodle/cycle-batch.test.mjs
```

- [Datos generados](../scripts/m7/lector.mjs) para p02 con cinco carreras, dos modalidades, 17 identificadores docentes rotativos y grupo compartido cada nueve filas. En 450 hay 144 grupos de cada tamaño 18, 35 y 60, otros 15 de 180 y tres de 510 para forzar fragmentación. Cada fila vincula un curso. Se prueba una tarea por unidad. En ampliada se agregan dos contratos ficticios por unidad etiquetados Foro y Examen, por el transporte de tarea con estado de revisión. Solo ejercitan volumen. Las 6.300 entradas adicionales no acreditan lectores ni indicadores de esos tipos.
- Se ejecutan el cruce, el gateway HTTP, la autorización, el lector de tareas y Firestore emulado. Solo se sustituye la identidad, la clave de seudonimización y el transporte Moodle por datos generados en memoria. Se comprueban el cero del libro, los estados de entrega y la población sin acreditar. No se aporta certificación de destinatarios ni se simulan prórrogas. La cobertura técnica cuenta entradas con evidencia, sin afirmar cobertura académica.
- Una pasada por muestra en procesos Node separados sobre el mismo emulador. El cruce inicial se mide aparte. Se replica el [flujo Angular](../src/app/core/institutional/cycle-cut-store.ts) con inicio, una petición por curso en serie y cierre. La lectura descarga manifiesto y cursos, con hasta tres solicitudes simultáneas por sesión. Dirección ve las cinco carreras y Coordinación solo DEM1 virtual. En 450 ambas obtuvieron exactamente 450 y 45 cursos respectivamente. El catálogo del cruce aprovecha la caché por versión del proceso.
- [Métricas](../scripts/m7/metricas.mjs). Tiempo total en segundos. Percentiles por petición HTTP de cada fase, rango más próximo superior, desde envío hasta respuesta procesada. Cuerpos en bytes UTF-8 sin cabeceras. Pico HTTP de solicitudes en vuelo. RSS máximo muestreado cada 50 ms y en los extremos, en el mismo proceso de cliente, servidor, lector y SDK. Incluye resultados retenidos, excluye JVM y navegador. El JSON aporta RSS inicial, heap, desglose por etapa y método. Los máximos entre muestras pueden escapar al registro. No son percentiles de sesiones ni memoria por instancia productiva.
- SDK cuenta invocaciones instrumentadas de lectura. Q es el subconjunto de consultas a colecciones. Docs y Aus. cuentan instantáneas existentes y ausentes, incluidas las repetidas. Escr. cuenta operaciones en transacciones, susceptibles de repetición. No equivalen a unidades facturadas. Se excluyen preparación de identidades, inspección posterior y pruebas de fallo. El almacenamiento lógico suma manifiesto, intento, marcadores y páginas según el [modelo de tamaño](https://docs.cloud.google.com/firestore/native/docs/storage-size), sin raíz compartida ni índices.

**Generación completa**

| Muestra | s | HTTP | p50 · p95 · máx. (ms) | Pico HTTP | B total | B máx. | RSS MiB | SDK | Q | Docs | Aus. | Escr. |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Base 450×7 | 12,819 | 452 | 27,15 · 37,83 · 66,24 | 1 | 1794 | 1749 | 186,9 | 4069 | 1 | 3654 | 2710 | 909 |
| 6×1 | 0,269 | 8 | 32,53 · 48,61 · 48,61 | 1 | 114 | 69 | 125,8 | 78 | 1 | 82 | 43 | 18 |
| 150×3 | 4,809 | 152 | 31,82 · 38,08 · 51,95 | 1 | 594 | 549 | 175,2 | 1518 | 1 | 1680 | 907 | 306 |
| 450×7 | 13,827 | 452 | 29,16 · 39,9 · 80,66 | 1 | 1794 | 1749 | 187,1 | 4524 | 1 | 5019 | 2710 | 909 |
| 450×21 | 13,918 | 452 | 29,6 · 40,41 · 91,13 | 1 | 1794 | 1749 | 196,4 | 4530 | 1 | 5028 | 2713 | 912 |

**Recuperación por ID · Sistemas**

| Muestra | s | HTTP | p50 · p95 · máx. (ms) | Pico HTTP | B total | B máx. | RSS MiB | SDK | Q | Docs | Aus. | Escr. |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Base 450×7 | 1,709 | 451 | 10,87 · 15,47 · 21,28 | 3 | 17041207 | 409879 | 213,5 | 1803 | 0 | 1355 | 451 | 0 |
| 6×1 | 0,047 | 7 | 17,72 · 21,34 · 21,34 | 3 | 28564 | 7028 | 126,2 | 27 | 0 | 20 | 7 | 0 |
| 150×3 | 0,658 | 151 | 12,67 · 16,46 · 20,83 | 3 | 2454979 | 175663 | 176,8 | 603 | 0 | 452 | 151 | 0 |
| 450×7 | 1,786 | 451 | 11,7 · 15,72 · 21,19 | 3 | 17041207 | 409879 | 201,8 | 1803 | 0 | 1355 | 451 | 0 |
| 450×21 | 1,966 | 451 | 12,7 · 17,83 · 29,33 | 3 | 45801211 | 1104503 | 270,3 | 1803 | 0 | 1358 | 451 | 0 |

**Dirección por día y Coordinación por último corte en paralelo**

| Muestra | s | HTTP | p50 · p95 · máx. (ms) | Pico HTTP | B total | B máx. | RSS MiB | SDK | Q | Docs | Aus. | Escr. |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Base 450×7 | 2,357 | 497 | 15,34 · 21,87 · 29,7 | 6 | 18460880 | 409879 | 262,1 | 2484 | 1 | 2487 | 497 | 0 |
| 6×1 | 0,069 | 9 | 22,73 · 26,61 · 26,61 | 4 | 31364 | 7028 | 128,3 | 44 | 1 | 44 | 9 | 0 |
| 150×3 | 0,89 | 167 | 17,56 · 26,21 · 31,91 | 6 | 2660087 | 175663 | 181,0 | 834 | 1 | 834 | 167 | 0 |
| 450×7 | 2,405 | 497 | 15,87 · 23,63 · 30,98 | 6 | 18460880 | 409879 | 285,5 | 2484 | 1 | 2487 | 497 | 0 |
| 450×21 | 2,558 | 497 | 16,86 · 24,14 · 31,89 | 6 | 49614520 | 1104503 | 339,6 | 2484 | 1 | 2490 | 497 | 0 |

**Persistencia y transporte simulado**

| Muestra | Docs | B lógicos | B máx. | Pág. catálogo | Pág. datos | Cursos divididos | Actividades | De contrato | REST corte | REST B con cruce | Escr. cruce |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Base 450×7 | 906 | 17327329 | 393395 | 1 | 453 | 3 | 3150 | 0 | 25650 | 218149144 | 50 |
| 6×1 | 15 | 32779 | 7205 | 1 | 6 | 0 | 6 | 0 | 54 | 96069 | 6 |
| 150×3 | 303 | 2550114 | 175842 | 1 | 150 | 0 | 450 | 0 | 3750 | 16157296 | 20 |
| 450×7 | 906 | 17327329 | 393395 | 1 | 453 | 3 | 3150 | 0 | 25650 | 218149144 | 50 |
| 450×21 | 909 | 46087870 | 393395 | 1 | 456 | 3 | 9450 | 6300 | 31950 | 224591524 | 50 |

### Integridad y recuperación

El control de seis cursos se incorpora a [la prueba de cruce de CI](../preview/functions/moodle/cycle-batch.test.mjs). Para reproducir el fallo previo, ejecutar el mismo instrumento con `preview/functions/moodle/academic-cuts.mjs` de [11ced53](https://github.com/victoryama-wq/indicadores_academia/blob/11ced531cd58a0a31105b5615cbcb4c9fc65226e/preview/functions/moodle/academic-cuts.mjs) en una copia aislada. El caso `control` falla en la aserción de páginas tardías con 1 en lugar de 0.

| Caso | Resultado medido |
|---|---|
| Corte completo, lectura por ID, fecha de Cancún y último | Misma identidad de corte, tareas, filas y ámbito esperados. Cero llamadas nuevas al lector y cero escrituras durante las aperturas en los cuatro tamaños. |
| Fallo del lector tras un curso | 503 al recopilar y 409 al finalizar incompleto. Se conserva el último válido por enlace, día y puntero. |
| Cambio SPAI durante una lectura detenida mediante barrera | Antes y después, 409 sin marcador y último válido intacto. Antes se escribía una página tardía. M7 comprueba en cada transacción de página el intento vigente, el estado completo, la revisión y la versión del cruce. Tras el cambio, cero páginas tardías. |
| Intento reemplazado | Cierre anterior rechazado con 409 antes y después de finalizar el nuevo. La lectura antigua sigue disponible por ID. Los fragmentos legítimos anteriores a una interrupción o a una carrera entre solicitudes del mismo curso pueden quedar almacenados. No se borran automáticamente. |
| Cambio de carrera y baja, misma sesión | Coordinación recibe 403 al intentar crear o consultar fuera de ámbito. Tras el cambio pierde el detalle anterior y obtiene el autorizado. Tras la baja se deniegan manifiesto y detalle. Dirección conserva el detalle original. |
| Catálogo parcial explícito | Se recuperan seis cursos y siete entradas, seis con evidencia y una con aviso y evidencia nula. El aviso sobrevive al guardado. Una lectura técnica fallida no se promueve como corte parcial. |

La protección cuesta 455 operaciones adicionales de lectura agrupada en 450×7, tres documentos por operación (1.365 instantáneas más). Corresponden a 453 páginas de respuestas, una de catálogo y la actualización de su contador. Se mantienen 909 escrituras y el mismo tamaño lógico. La diferencia temporal de una pasada no estima por sí sola una penalización estable.

### Límites y recomendación operativa

- [Función HTTPS](../preview/functions/index.mjs) de segunda generación con 120 s y dos instancias máximas. No fija concurrencia. El [valor de referencia de 80](https://firebase.google.com/docs/functions/manage-functions) depende de CPU y configuración. Comprobarlo antes de dimensionar. El límite HTTP sin transmisión continua es [32 MB por respuesta sin comprimir](https://firebase.google.com/docs/functions/quotas). La ruta de [Hosting](../firebase.json) tiene un [máximo de 60 s por solicitud](https://firebase.google.com/docs/hosting/functions). Las 452 peticiones no comparten un solo plazo. La mayor respuesta individual de la ampliada fue 1.104.503 B, aunque el cliente completo recibió 45,8 MB.
- [Firestore](https://firebase.google.com/docs/firestore/quotas) admite documentos de 1 MiB, campos de hasta 1 MiB menos 89 B, solicitudes de 10 MiB y transacciones de 270 s con 60 s de inactividad. [El guardado](../preview/functions/moodle/academic-cuts.mjs) divide a 384 KiB y escribe una página por transacción. El máximo lógico fue 393.395 B. Al leer se reúnen todas las páginas del curso en memoria. La consulta de cierre examina todos los marcadores. El catálogo del corte ocupó una página en todas las muestras. No se probó un catálogo multipágina ni paginación de resultados Moodle. El buscador pide todos los cursos y el lector todos los participantes.
- En 450×7 el p95 de recopilación por curso fue 39,57 ms local. Hay una búsqueda al cruzar y 450 × (1 + 7 × 8) = 25.650 llamadas simuladas al generar. Por tarea se repiten catálogo exterior e interior, matrícula, envíos, notas, sitio, participantes y libro. [El lector](../preview/functions/moodle/reader.mjs) agrupa cuatro de ellas en paralelo y aplica 25 s por llamada. El escenario ampliado añade una consulta exterior por contrato, sin simular el coste de futuros servicios reales.
- Sensibilidad, sin afirmar tiempos institucionales. Con cinco tandas por tarea y una inicial, 36 tandas de 200 ms darían 7,2 s por curso y 54 min en serie para 450, sin cómputo. A 1,7 s por tanda se superarían 60 s por curso. Las fechas individuales y verificaciones futuras pueden añadir llamadas. El emulador no prueba tolerancia a la latencia del sitio, límites del servicio, arranques en frío ni presión de memoria en dispositivos.

**Recomendación para 27-2.** Está acreditada la recuperación local de los tamaños ensayados. No autorizar por esta evidencia una lectura masiva real. Sistemas debe fijar cupo Moodle, memoria, gasto y ventana operativa, comprobar reglas e índices, y autorizar por separado una prueba escalonada con una actualización a la vez. Propuesta inicial de parada ante fallos, discrepancias, memoria sin margen, p95 por curso superior a 30 s o máximo de 45 s o más. Priorizar reutilizar el corte válido. Antes de ampliar, evaluar reducir lecturas repetidas del catálogo y libro dentro de una misma lectura coherente, sin almacenar permisos. No se cambian límites ni se programa ningún proceso.

### Orden de magnitud del coste

Ejemplo en USD con [tarifa pública de Firestore Standard en Iowa](https://cloud.google.com/firestore/pricing) tomada como supuesto, sin inferir región efectiva. Un corte diario durante 30 días y diez pares de sesiones diarias como en la prueba concurrente. Treinta cortes retenidos durante 720 horas en régimen estable. Se presupone una lectura por instantánea existente o ausente para modelar el escenario, una escritura por operación registrada y almacenamiento lógico calculado. El número de llamadas SDK no entra en la fórmula.

- Lecturas hipotéticas = 30 × (instantáneas de generación + 10 × instantáneas del par). Escrituras = 30 × escrituras de generación. Coste = lecturas × 0,03 / 100.000 + escrituras × 0,09 / 100.000 + GiB retenidos × 720 × 0,000205479.
- 450×7 daría 1.127.070 lecturas, 27.270 escrituras y 0,484 GiB retenidos, unos **0,43 USD**. 450×21 daría 1.128.330, 27.360 y 1,288 GiB, unos **0,55 USD**. Las descargas de los pares sumarían 5,16 y 13,86 GiB respectivamente.
- Solo se modelan esos tres conceptos de Firestore. No se aplican franquicias ni se incluyen cruce, autenticación externa, índices, repeticiones, intentos abandonados, copias, borrado, red, Hosting, cómputo o Moodle. La factura y el coste total siguen pendientes de comprobación con región, precios y consumo efectivos.

## M10.3 · Comparación de lectores

14 de diciembre de 2026. [Resultados agregados y huellas](evidencia-m7/m10-3.json). En la base `13b88c0` se reprodujo M7 con 450 cursos y siete tareas por curso en 16,43 s. Para comparar las modalidades sin confundir su efecto con la carga del equipo, se alternó el orden en procesos independientes sobre el mismo código, datos e instrumentación. El transporte ficticio entrega JSON en memoria. El gateway y el almacenamiento utilizan HTTP local y Firestore emulado.

| Método simulado | Antes | Con vigencia acreditada |
|---|---:|---:|
| `mod_assign_get_assignments` | 6.750 | 450 |
| `core_enrol_get_enrolled_users` | 3.150 | 450 |
| `core_webservice_get_site_info` | 3.150 | 450 |
| `gradereport_user_get_grade_items` | 3.150 | 450 |
| `mod_assign_get_submissions` | 3.150 | 3.150 |
| `mod_assign_get_grades` | 3.150 | 3.150 |
| `mod_assign_list_participants` | 3.150 | 3.150 |
| **Generación** | **25.650** | **11.250** |
| Búsqueda inicial independiente, `core_course_search_courses` | 1 | 1 |
| Bytes de respuestas simuladas incluida la búsqueda | 218.149.144 | 49.914.826 |

| Orden | Generación (s) | Recopilación por curso p50 / p95 (ms) | Pico RSS de generación (MiB) | Reapertura por ID (s) |
|---|---:|---:|---:|---:|
| Antes 1 | 13,46 | 28,74 / 37,28 | 184,6 | 1,91 |
| Coherente 1 | 12,65 | 27,15 / 35,08 | 201,0 | 2,01 |
| Coherente 2 | 12,59 | 26,99 / 35,20 | 178,0 | 2,01 |
| Antes 2 | 13,32 | 28,31 / 37,76 | 189,1 | 1,96 |

**Equivalencia.** 56,1 % menos llamadas de generación y 77,1 % menos bytes del transporte. Las dos muestras por modalidad no permiten afirmar una reducción de memoria ni predecir latencia institucional. Las cuatro huellas SHA-256 coinciden. El [instrumento](../scripts/medir-cortes.mjs) valida cada alias HMAC contra la matrícula ficticia antes de normalizarlo y excluye la hora de lectura. Compara metadatos, población, filas y notas. En las 3.150 tareas verificadas hay 143.514 pares, 71.253 calificados y 72.261 pendientes, con 3.150 ceros del libro. Las [pruebas de avisos](../preview/functions/moodle/unit-activities.test.mjs) comparan también un catálogo parcial en ambas modalidades.

**Persistencia.** El formato se conserva. Se midieron 906 documentos, 17.327.329 B lógicos, 453 páginas de respuesta y tres cursos divididos. Al generar se observaron 4.524 llamadas instrumentadas al SDK y 909 escrituras en transacciones. No representan facturación. Abrir por ID devolvió 17.041.207 B acumulados y en todas las reaperturas hubo cero llamadas al lector. En otro proyecto emulado, el código de `13b88c0` escribió seis cursos de siete tareas con un aviso de catálogo parcial. Se compararon el manifiesto por ID, día de Cancún y último válido, y los seis detalles con ambos servidores. Coincidieron íntegramente. Coordinación sin ámbito recibió seis denegaciones. En el control de M7 se conservaron el corte válido tras el fallo 503, el rechazo 409 por revisión SPAI, actualización incompleta o sustituida, y el 403 ante modificación o revocación del ámbito.

**Lectura mixta aislada.** A diferencia de las filas de relleno de la ampliada de M7, [mixta](../scripts/m7/mixta.mjs) ejecuta los [lectores por tipo](MOODLE-LECTURA-PILOTO.md#m103--lectores-por-curso-en-laboratorio) sin guardar resultados. En 450 cursos con siete unidades y tres tipos por unidad, 9.450 actividades y 20.502 inscripciones ficticias, se midieron 162.414 solicitudes simuladas, 148.577.333 B, 2,85 s locales, p50/p95 por curso de 4,95/12,55 ms y RSS muestreado máximo de 311,1 MiB. Las 287.028 comprobaciones de evaluación manual fueron locales y ficticias. No se dispone de un proveedor institucional acreditado.

**Límite operativo.** Solo `mod_quiz_get_user_attempts` requirió 143.514 llamadas. En el curso de 510 inscripciones, siete exámenes con lotes de cuatro implican 896 tandas. Con 100 ms hipotéticos por tanda serían 89,6 s solo en intentos, por encima de los [60 s de Hosting por solicitud](https://firebase.google.com/docs/hosting/functions). Evitar una solicitud mixta por curso hasta evaluar lotes reanudables y tiempos autorizados. Sin aumentar concurrencia ni cambiar límites.

**Reproducción.** Usar Node 22.23.5, dependencias bloqueadas de Functions y un emulador exclusivo ya iniciado en loopback. Ajustar el puerto al del emulador. Comparar `evidence`, `reader`, `stored` y `extraReaderCalls` en los cuatro resultados de operativa.

```bash
export FIRESTORE_EMULATOR_HOST=127.0.0.1:18537
export GCE_METADATA_HOST=127.0.0.1:9
node scripts/medir-cortes.mjs control --coherente
node scripts/medir-cortes.mjs operativa
node scripts/medir-cortes.mjs operativa --coherente
node scripts/medir-cortes.mjs operativa --coherente
node scripts/medir-cortes.mjs operativa
node scripts/m7/mixta.mjs
```

## M10.3c · Cortes mixtos reanudables en laboratorio

15 de diciembre de 2026 · [procesamiento](../preview/functions/moodle/mixed-fragments.mjs) · [persistencia](../preview/functions/moodle/mixed-cuts.mjs) · [pruebas de fallos](../preview/functions/moodle/mixed-cuts.cases.mjs) · [resultados agregados](evidencia-m7/m10-3c.json).

**Alcance.** Solo Firestore emulado en `127.0.0.1`, proyecto `demo-*`, ciclo ficticio `p02` y [proveedor de laboratorio](../scripts/m7/mixed-lab.mjs). La aplicación sigue leyendo sus cortes de tareas. No se expone un endpoint de cortes mixtos, no se conecta el proveedor a Moodle institucional y no hay trabajador. «Publicado» en los ensayos significa que el manifiesto pasó a ser consultable en el proyecto ficticio. No equivale a un despliegue ni a un indicador académico aprobado.

### Avance y recuperación

| Operación de servidor | Control y resultado |
|---|---|
| `begin` | Solo Sistemas. Obtiene del servidor la oferta del cruce completo. Fija intento, operador y revisión de acceso, ciclo y revisión, versión y revisión SPAI, versiones sintéticas de Moodle, padrón y visibilidad, vencimiento y huella del catálogo. Iniciar otro intento sustituye al anterior sin mover el último válido. |
| `step` | Recibe intento, curso y número de paso, inicialmente 0. Reserva ese paso en transacción. Solo admite cursos del catálogo. La pertenencia del módulo se comprueba por curso, tipo, instancia y CMID. Los parámetros de cada consulta identifican la página, discusión, persona o intento. El cliente no suministra resultados, versiones ni permisos. |
| Reanudación | El recibo devuelve el siguiente cursor, avance, siguiente módulo y motivo de pausa. Si se pierde la respuesta se repite el cursor enviado. Un paso confirmado devuelve su recibo sin releer Moodle. Si sigue reservado, se rechaza la solicitud simultánea. Vencida la reserva, un sucesor puede retomarlo. Un propietario anterior no puede escribir aunque vuelva a responder. |
| `finish` | Verifica nuevamente contexto, huella y marcadores de **todos** los cursos. Solo se aceptan actividades con evidencia disponible. Datos parciales, módulos ambiguos, errores o falta de cobertura impiden consolidar. Manifiesto y puntero cambian en una transacción. Repetir la consolidación válida no duplica el corte. |
| `find` | Recupera por ID, día de Cancún o último válido. Aplica el ámbito actual al listado y comprueba de nuevo el permiso antes de devolver el detalle. Verifica las huellas sin usar el transporte. La caducidad del certificado de generación no impide consultar un histórico autorizado. |

La fragmentación **lógica** limita por solicitud las actividades (3), las consultas de intentos por estudiante (64) y las páginas de foro (12). Una página de discusiones contiene hasta 50 entradas. El proveedor ficticio divide también los mensajes en páginas de 50. Esto no acredita paginación nativa de mensajes en Moodle. Se conserva el máximo de cuatro consultas simultáneas del piloto por tanda. Los intentos manuales tienen evidencia sintética independiente. Una nota final no identifica un intento evaluado. Foro y Examen mantienen `pending: null`.

El presupuesto configurable de laboratorio es 30 s por paso. Se reservan 3 s para guardar y se exige margen para el tiempo máximo completo del transporte (5 s) antes de cada nueva consulta. La cancelación y el vencimiento se propagan con una señal. Se esperan las consultas pendientes del lote, se conserva lo válido y se devuelve el motivo de interrupción. El límite de la reserva impide confirmar un paso vencido. No existe una garantía de duración de una transacción Firestore o de la red. Los resultados locales tampoco acreditan el plazo de 60 s de Hosting en producción.

La fragmentación **física** reutiliza las páginas de M7 de 384 KiB y la comprobación transaccional antes de crear cada página. El formato 2 vive bajo `academiaCortes/p02/laboratorio/v2`, con su propio puntero, intentos, recibos y manifiestos. El diario intermedio comprimido conserva las respuestas ficticias comunes y de la actividad aún abierta. Para reanudar se verifican la identidad, el contexto versionado y el resumen SHA-256. El lector reproduce localmente el trabajo ya confirmado sin solicitar de nuevo esos fragmentos. Las actividades completas solo se agregan una vez. Un fallo abrupto antes del recibo puede exigir repetir trabajo todavía sin confirmar.

El resultado final contiene evidencia de tareas por alias, agregados de foro y de examen y sus claves. El diario nunca se devuelve a lectores. Los pasos anteriores y posibles páginas huérfanas permanecen en el emulador. Antes de considerar datos reales se requiere diseñar y autorizar minimización, resguardo y retención, además de acreditar la coherencia temporal del proveedor. No se autoriza trasladar el diario sintético a producción.

### Reproducción

Usar la preparación local de M7, Java 21 y el JAR verificado del emulador 1.22.0. En esta ejecución se usó un emulador local exclusivo con 4 GiB máximos de heap, fuera de Firebase productivo. Desde la raíz con Node 22.23.5 y las dependencias bloqueadas, ajustar el puerto al emulador ya iniciado.

```bash
export FIRESTORE_EMULATOR_HOST=127.0.0.1:18539
export GCE_METADATA_HOST=127.0.0.1:9
node --test preview/functions/moodle/cycle-batch.test.mjs
node scripts/medir-cortes.mjs operativa --coherente
for caso in mixed 100 500 1800; do
  node scripts/m7/medir-mixtos.mjs "$caso"
done
```

El [instrumento](../scripts/m7/medir-mixtos.mjs) separa las mediciones de generación y recuperación de la referencia independiente. Se comparan las llamadas por método y la huella de cada curso, omitiendo solo la hora de lectura. El contador de transporte se congela antes de abrir los históricos. Las latencias añadidas son virtuales y por tanda simultánea. `requestsMs` incluye inicio, pasos y consolidación. `batchesMs` solo incluye pasos. Ambas suman la demora virtual al tiempo local. `inProcess` registra el tiempo local y los bytes JSON sin envoltura HTTP. El control de tareas usa el gateway HTTP de M7. El RSS es del proceso Node y se muestrea durante la ejecución. Los contadores del SDK no son lecturas facturadas.

### Comparación del 15 de diciembre

| Muestra | Solicitudes | Pasos | p50 / p95 / máximo por solicitud (ms) | p50 / p95 / máximo por paso (ms) | Llamadas simuladas |
|---|---:|---:|---:|---:|---:|
| M7 · 450 × 7 tareas | 452 | 450 | 27,29 / 34,57 / 63,76 | 27,20 / 34,23 / 48,34 | 11.250 + 1 búsqueda |
| 450 × 7 × 3 tipos | 3.509 | 3.507 | 50,31 / 76,12 / 172,43 | 50,31 / 76,06 / 154,02 | 162.414 |
| 510 × 7 exámenes · 100 ms | 58 | 56 | 1.701,12 / 1.813,99 / 2.095,11 | 1.712,88 / 1.813,99 / 2.095,11 | 3.575 |
| 510 × 7 exámenes · 500 ms | 58 | 56 | 8.099,96 / 8.618,17 / 10.085,00 | 8.102,51 / 8.618,17 / 10.085,00 | 3.575 |
| 510 × 7 exámenes · 1.800 ms | 72 | 70 | 23.483,68 / 23.494,41 / 23.502,63 | 23.483,88 / 23.494,41 / 23.502,63 | 3.575 |

| Muestra | Tiempo local de generación (s) | Pico RSS (MiB) | Documentos | Escrituras SDK | Bytes simulados de Moodle | Mayor respuesta al recuperar (B) |
|---|---:|---:|---:|---:|---:|---:|
| Tareas | 12,52 | 177,4 | 906 | 909 | 49.914.826 | 409.879 |
| Mixta | 185,21 | 263,7 | 7.468 | 14.034 | 148.577.333 | 298.740 |
| Exámenes · 100 ms | 5,24 | 208,0 | 117 | 230 | 3.170.707 | 2.493 |
| Exámenes · 500 ms | 4,92 | 246,9 | 117 | 230 | 3.170.707 | 2.493 |
| Exámenes · 1.800 ms | 5,94 | 192,1 | 145 | 286 | 3.170.707 | 2.493 |

**Interpretación.** El control conservó la [huella anterior](evidencia-m7/m10-3.json) de 143.514 pares, 71.253 calificados, 72.261 pendientes y 3.150 ceros en libro. En la muestra mixta hay 3.150 actividades de cada tipo. Sus 143.514 pares de tarea incluyen borradores y reentregas. Se comparan con su propio lector de M10.3b. Coincidieron las huellas de cada curso, las llamadas por método y las 287.028 revisiones manuales sintéticas. Recuperar todos los detalles, el ID, el día y el último válido no añadió llamadas en ningún escenario.

Los tres ensayos de 510 inscripciones conservaron idéntica huella y 3.570 solicitudes de intentos más cinco de preparación. Con 1.800 ms por tanda el control de tiempo interrumpió el procesamiento antes de alcanzar el tope de estudiantes. La suma de demoras virtuales de cada ejecución se registra en `virtualMs`. Se acota el tiempo por petición, pero sigue siendo necesario dimensionar la ventana completa y el coste del diario. Las cifras de documentos incluyen páginas, recibos, marcadores, intento y manifiesto. Los dos formatos y poblaciones tienen contenidos distintos. No se debe extrapolar el coste del emulador ni presentar esta prueba como capacidad operativa acreditada.

**Integridad.** En Firestore emulado, las interrupciones y los fallos transitorios permitieron retomar el cursor. Se rechazaron el acceso directo fuera de ámbito, los cambios de operador, cruce, insumos o ciclo, la respuesta obsoleta tras perder la reserva y el fragmento sin vigencia. La consolidación incompleta o interrumpida mantuvo el puntero anterior. Un corte de seis cursos con siete tareas y aviso parcial creado con `5aa524b` se recuperó íntegro por las tres rutas del formato original, con seis detalles denegados a Coordinación sin ámbito y cero consultas nuevas.

### Vigencia al consolidar M10.3c

Revisión del 15 de diciembre de 2026 · [comparación sobre la candidata y la corrección](evidencia-m7/m10-3c-vigencia.json) · [regresiones](../preview/functions/moodle/mixed-cuts.cases.mjs).

En `2d155d0`, `step` comprobaba la señal local de la fuente, pero `finish` solo contrastaba la huella de versiones y la fecha de caducidad. Completar todas las actividades y perder vigencia antes de consolidar permitía mover el puntero. Además, la invalidación dependía de que la reserva todavía fuese válida. Al vencer simultáneamente, el intento podía reutilizarse al recuperarse la señal.

La corrección separa la garantía de la fuente del plazo de la reserva.

1. El [proveedor ficticio](../scripts/m7/mixed-lab.mjs) asigna un identificador a cada periodo continuo de vigencia. Una interrupción lo retira. Al volver se genera otro, aunque los archivos mantengan sus versiones. `versions(tx)` incorpora esa generación al leer los insumos. [context y guard](../preview/functions/moodle/mixed-cuts.mjs) exigen que exista y que coincida con la huella del intento. Una generación ausente o distinta produce conflicto 409.
2. Una reserva vencida puede sustituirse si la fuente sigue vigente. Una pérdida de coherencia del curso invalida el intento independientemente de la reserva. Se comprueban operador e intento antes de retirar el puntero de trabajo. El último publicado se conserva.
3. Dentro de la transacción de `finish`, después de leer los marcadores y antes de escribir, cada curso debe responder afirmativamente a `source.isCurrent()` para esa generación. La comprobación es local y síncrona. No carga personas ni llama a Moodle. Un aval fallido o indeterminado impide crear el manifiesto y el conflicto se devuelve después de confirmar la invalidación. La lectura de un histórico exige autorización actual, sin volver a exigir vigencia de la fuente de generación.
4. Para repetir los casos con el emulador de la sección anterior, ejecutar `node --test --test-name-pattern='vigencia final' preview/functions/moodle/cycle-batch.test.mjs`. La suite completa añade la recuperación del formato original y la sustitución legítima de una reserva. Los intentos anteriores sin generación deben reiniciarse. No hay migración de históricos.

**Límite de la prueba.** En el laboratorio la generación reside en el proveedor del proceso. Volver a abrir el almacén con el mismo proveedor conserva esa identidad. Recrearlo no permite acreditar continuidad. La señal local no forma parte del conjunto de documentos bloqueados por Firestore. La prueba no acredita atomicidad entre sistemas externos y el commit, ni certifica destinatarios.

### Operación institucional futura, pendiente de autorización

**Ventana completa.** Separar el plazo de una llamada del tiempo entre inicio y manifiesto visible. El [límite de Hosting](https://firebase.google.com/docs/hosting/functions) es de 60 s por solicitud. El laboratorio reserva 30 s por paso, incluidos 3 s de margen. En la [línea base de 2d155d0](evidencia-m7/m10-3c.json), 450 cursos mixtos tardaron 185,21 s locales en 3.509 solicitudes, con máximo individual de 172,43 ms. Con 510 inscripciones y 1.800 ms virtuales por tanda, el máximo fue 23,50 s y la ventana serial modelada fue de 1.621,8 s añadidos más 5,94 s locales, aproximadamente 27 min 8 s. Es una simulación previa. Una previsión real debe medir inicio, cola, ruta de lotes dependientes, esperas, reintentos, consolidación y disponibilidad para consulta. No multiplicar el p95 por el número de solicitudes ni sumar tiempos paralelos.

| Alternativa a evaluar | Ventaja y condición de aceptación |
|---|---|
| Continuación asistida por Sistemas | Mantener el cursor y reanudar a demanda. Es la referencia de menor complejidad. Sin operador no avanza. Mostrar último válido y antigüedad durante la espera. |
| Proceso institucional supervisado, iniciado bajo demanda | Evaluar un ejecutor autorizado que solicite pasos, registre el recibo y se detenga por límite, revocación o incidencia. Requiere responsable, credencial delegada revocable, vigilancia, cancelación y prueba de reinicio. |
| Cola administrada por lotes | Evaluar [Cloud Tasks con control de ritmo y reintentos](https://firebase.google.com/docs/functions/task-functions) si el volumen lo justifica. Mantener una clave por intento, curso y cursor, comprobar el ámbito del operador y limitar despacho, coste y reintentos. Requiere autorización separada de infraestructura, identidad, presupuesto y operación. |

**Vigencia institucional.** Antes de autorizar el procesamiento en segundo plano, Sistemas debe acreditar un identificador de instantánea inmutable o una secuencia de versiones y revocaciones sin lagunas, compartida entre procesos y nunca reutilizada. Vincular al ciclo, revisión SPAI, padrón, matrícula y restricciones, contenido y libro de Moodle, ámbito, cuenta de servicio y reloj de confianza. Registrar inicio, fin, caducidad, procedencia y huellas por fragmento. El certificado debe cubrir la ventana completa hasta publicar. Exigir prueba durable y verificable en la transacción final y una garantía de la fuente sobre ese intervalo. Si una fuente no la ofrece, reiniciar o mantener el último válido. Una reconexión o la coincidencia de totales no acredita continuidad.

**Diario y conservación propuesta.** Sujetar los plazos a dictamen de Sistemas y de los responsables de datos. Conservar únicamente referencias de versión, claves seudónimas, curso y módulo, cursor, cobertura, huella, estado, propietario de reserva y marcas de tiempo. Evitar cuerpos de mensajes, nombres, matrículas, notas crudas, tokens y respuestas completas. Si el procesamiento exige estado transitorio adicional, separar y cifrar el mínimo autorizado, con acceso solo del ejecutor y sin volcarlo en trazas. La compresión actual de datos ficticios no ofrece esa protección. Limitar la reanudación a la vigencia acreditada y como máximo 24 h desde el inicio. Proponer revisión de residuos 24 h después de alcanzar estado terminal, con registro agregado de la decisión durante 30 días. No son políticas activas ni afectan al plazo de resguardo de cortes.

**Identificación y protección antes de una eventual limpieza.**

1. Inventariar **todos** los manifiestos guardados, incluidos los históricos por fecha e ID de ambos formatos. Proteger sus catálogos, marcadores, respuestas y páginas alcanzables, además de los intentos activos y las reservas. `latest` por sí solo no delimita lo protegido.
2. Identificar candidatos por ciclo, intento, curso, paso, propietario y ruta. Una página sin marcador confirmado puede pertenecer a una escritura en vuelo. Un intento sustituido ya no es el vigente, pero puede estar publicado. Excluir cualquier referencia ambigua, reserva viva, escritura reciente o retención administrativa.
3. Simular con inventario de rutas y bytes, solicitar aprobación y revalidar referencias y versión inmediatamente antes de cada lote. Aislar primero los candidatos e impedir nuevas referencias concurrentes. Si hay cambios, detener. Considerar expresamente las [subcolecciones de Firestore](https://firebase.google.com/docs/firestore/manage-data/delete-data). Verificar después huellas, permisos y recuperación de todos los cortes protegidos. No se implementó limpieza.

**Coste por dimensionar.** Registrar por fase y por intento los documentos leídos, faltantes y repetidos, consultas e índices recorridos, escrituras confirmadas, reintentos, operaciones fallidas, borrados, crecimiento de páginas e índices, bytes transferidos y días de conservación. Separar generación, reaperturas, consultas concurrentes y limpieza. La muestra mixta previa registró 14.034 operaciones de escritura instrumentadas, 7.468 documentos y 47.713.401 B de páginas. No equivalen a una factura. Contrastar con métricas autorizadas del proyecto y la [facturación aplicable a Firestore](https://firebase.google.com/docs/firestore/pricing). Estimar por escenario mensual con frecuencia de cortes, mezcla de consultas, reintentos, regiones, almacenamiento medio, transferencia y tarifas vigentes. Presupuestar aparte cómputo y cola. Sin esos insumos no se da una cifra monetaria.

### Ámbito de lectura y de consulta · IMP-2026-12-17-004

El laboratorio toma de la autoridad del corte la atribución por identidad, carrera, modalidad y cohorte. Antes de pedir evidencias se cruza el curso autorizado con una misma concesión completa. El servicio requiere además autorización independiente para leer el curso entero y por defecto se deniega. Si la API solo responde por curso, el proveedor confiable debe procesar la respuesta en servidor, sin entregarla al usuario. Se comprueban permisos antes y después de adquirir cada módulo y al consolidar. Se contrasta la cohorte con la conciliada y se proyecta el ámbito antes de calcular estados, totales y detalle. Al recuperar evidencias guardadas se aplica el permiso actual sin contactar la fuente. La autorización técnica del servicio no concede acceso de visualización. No hay conexión operativa en este ensayo.

## Reproducción del laboratorio · IMP-2026-12-17-007

Se amplía la huella específica con la política de primera semana y las cadenas de prórrogas por instancia y alcance. Una [proyección guardada](../scripts/moodle/audience/review-cut.ts) conserva ID, corte, generación, resultados y, cuando se suministra, inventario e historial de configuración compatibles. El ensayo conserva el resultado calculado, sin volver a interpretar obligaciones con reglas posteriores. Abrir devuelve una copia y consulta el permiso actual. Ante un ámbito distinto se deniega la proyección guardada. El ensayo no almacena un expediente global ni reemplaza la proyección institucional de M7.

La primera y última observación delimitan lo conocido. Conservar valores anterior y posterior, referencia, vigencia, versión, fecha real del cambio si está acreditada y diferencias entre cortes. La traza completa de una prórroga pertenece al servidor. No devolver la lista de excepciones de otras personas. Conservar el último corte aceptado si falla el siguiente. Sin migrar el diario de M10.3c ni conectar la función real. La integración durable requerirá manifiesto custodiado por generación, revisión de servicio y ámbito, pruebas de recuperación y presupuesto de operación. Ver [límites Moodle](MOODLE-LECTURA-PILOTO.md#m104b--capacidades-y-muestra-meturs).

## Referencias del cruce · IMP-2026-12-18-002

En una futura persistencia se deberá vincular al corte la versión del diccionario, los orígenes retenidos por pertenencia, el nivel y plan, la edición de SPAI y el dictamen de coordinación de esa impartición. Conservar separadas la asignación al corte y la autorización actual de lectura. Una reatribución no modifica el histórico. No persistir nombres de captura en la proyección de indicadores. Sin migración de históricos ni cambio de formato en producción.
