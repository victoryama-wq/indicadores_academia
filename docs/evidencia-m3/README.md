# M3 · Vigencia de las lecturas de Ciclos

Prueba del 14 de diciembre de 2026 en la ruta privada `/sistemas/ciclos`. Base `a596417` y candidata de la rama `fix/ciclos-reactividad-m3`. Se conservan el [recorrido de Sistemas y los plazos](../CICLOS-RESGUARDO.md) y el estado de 27-1 y 27-2 comprobado en consulta el [10 de diciembre](https://github.com/victoryama-wq/indicadores_academia/blob/a596417cd54afd13bd52fc5ed30651d296faf580/docs/ESTADO-ACTUAL.md#L178). La referencia de diseño es la pantalla existente. La revisión funcional de M3 corresponde a Sistemas.

## Reproducción en Edge

Se usaron la vista privada compilada, el gateway real, una identidad ficticia de Sistemas y proyectos aislados de Firestore emulado en loopback. Edge 158.0.4370.61 a 1024 × 900 px. En el laboratorio se retuvo el primer GET de estados en el navegador, se pulsó **Actualizar estados** y se dejó responder al emulador. Tras aparecer «27-2 · Habilitado» se liberó el primer GET con HTTP 503 incluso si el llamador ya había cancelado la lectura. Se comparó el texto de la región de estado y la pantalla completa en ambas versiones.

| Momento | Base | M3 |
|---|---|---|
| Segunda lectura correcta | Dos ciclos habilitados y mensaje vacío | Mismo resultado |
| Llega el 503 de la primera | [Aparece un error ajeno a la lectura vigente](antes-tardio.png) | [La pantalla conserva el estado válido](despues-tardio.png) |

Las capturas de la lectura correcta en ambas versiones y la de M3 tras el 503 tienen idéntico SHA-256 `2866401eb777cb83c4f431ceb9779b610923e05fabccb9d0ce45239ee3c4e18a`. Axe en `app-cycles` registró cero infracciones en ambos estados del ensayo. La prueba del texto falló en la base y pasó en M3. [Referencia de la auditoría](../evidencia-auditoria-020/ciclos-error-tardio-1024.png).

En una segunda prueba se retuvo el GET en la red de Edge y se dejó fallar la lectura siguiente. Se mantuvieron las filas y el error vigente. Al reintentar se retiró el aviso. Con otra petición pendiente se navegó a Usuarios registrados. Edge registró dos cancelaciones de transporte (`net::ERR_ABORTED`), una por sustitución y otra al abandonar la pantalla.

## Qué cambia y cómo verificarlo

La lectura antigua ya comprobaba la versión al recibir filas, pero el bloque de error siempre escribía y la segunda consulta podía reemplazar el catálogo compartido. Como en [Usuarios y carreras](../../src/app/features/admin/directory/directory.ts), cada consulta identifica la operación vigente. En [Ciclos](../../src/app/features/admin/cycles/cycles.ts) se usa la misma señal de cancelación en la lista y en el [perfil](../../src/app/core/institutional/cycle-catalog.ts). Una nueva consulta o la destrucción invalidan la anterior. Se comprueba la señal también tras leer el cuerpo. Una recuperación correcta retira el error de lectura y conserva los mensajes de operaciones. Salir de la vista impide publicar una previsualización o iniciar una nueva lectura al terminar una escritura. Una escritura ya enviada puede completarse en el servidor.

Con Node 24.14.1 y dependencias del lockfile, ejecutar `npm test -- --include src/app/features/admin/cycles/cycles.spec.ts`. Para comprobar el contraste, ejecutar [el mismo archivo](../../src/app/features/admin/cycles/cycles.spec.ts) en la base sin la corrección. Las respuestas diferidas se resuelven en orden controlado.

| Caso | Base | M3 |
|---|---|---|
| Fallo tardío tras volver a la pestaña | Error junto al éxito | Solo resultado correcto |
| Éxito antiguo frente al fallo vigente y posterior recuperación | Conserva filas y error, pero el aviso persiste al recuperar | Conserva filas y error hasta la recuperación |
| Perfil antiguo, éxito y fallo | Sustituye el catálogo o deja un error | Descarta ambos |
| Destrucción con lista fallida o perfil pendiente | Escribe el aviso o el catálogo | Descarta ambos |
| Destrucción con vista previa o escritura pendiente | Publica la propuesta o inicia otra consulta | Descarta la propuesta y evita la consulta |
| Confirmación de cambio seguida de recarga | Conserva la confirmación | Conserva la confirmación |

Ocho fallos y un control aprobado en la base. Nueve aprobados en M3. La suite completa de `npm test` pasó 75/75. `npm run build` y `npm run build:vista` aprobaron con los avisos de tamaño existentes, 514,82 y 514,68 kB iniciales sobre 500 kB. Sin ajuste de umbrales.

Con la vista privada compilada, Node 22.23.5, Edge y el emulador 1.22.0 en loopback, ejecutar `node --test preview/functions/cycles.browser.test.mjs` con `FIRESTORE_EMULATOR_HOST` definido. Se utilizó un lanzador externo para elegir el ejecutable local de Edge. Pasó el [recorrido de 27-3](../../preview/functions/cycles.browser.test.mjs), incluida la restricción de lectura, cierre, regreso al enlace, reapertura y desactivación de Reabrir ciclo en una ficha abierta. Reloj controlado a 1 ms antes del vencimiento, en el límite y 60 s después. Sin trabajador activo.

## FT01 · Evaluación separada

Al intentar crear `27-X` con el gateway local, el servidor devolvió 400. Se conservó el texto y [el aviso general](periodo-invalido.png) indicó el formato AA-N. El campo tenía etiqueta, pero carecía de `required`, `aria-invalid` y `aria-describedby`. El foco no volvió al campo. Axe no señaló infracciones en ese estado. FT01 permanece parcial. Proponer en otra intervención la asociación del motivo con el campo, validación y foco de corrección, sin sustituir la validación del servidor. Este ensayo no acredita conformidad integral de accesibilidad.
