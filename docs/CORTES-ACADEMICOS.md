# Cortes académicos recuperables de 27-2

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
