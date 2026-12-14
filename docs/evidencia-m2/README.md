# M2 · Accesibilidad de Usuarios y carreras

## Recarga tras conflicto · 14 de diciembre de 2026

La revisión local `79f176c` del 12 de diciembre registró que al fallar la recarga el foco pasaba al documento. La nueva regresión en Edge a 1440 px falló sobre el código de aplicación `ff35932` en la aserción de foco de **Recargar ficha**. Con `d407f0a` pasó a 1440, 375 y 320 px. La suite de directorio, catálogo y navegador completó siete casos. El editor y la transferencia conservan los valores de sus controles tras el GET fallido, y la transferencia conserva también su previsualización. La prueba verifica que la recuperación hace un único GET, mantiene bloqueada la confirmación obsoleta, devuelve el foco y crea una sola notificación por fallo. [Regresión](../../preview/functions/saeko-directory.browser.test.mjs).

Con la vista privada compilada, el gateway real y Firestore en loopback, una segunda edición ficticia produjo un 409. El laboratorio respondió con un 503 al siguiente GET del directorio. En Edge se activó **Recargar ficha** con Enter. Se comprobaron el mensaje visible, el árbol AX, el foco y el mensaje mediante AT-SPI, el texto del canal CDK y la traza de Orca 50.3. Se ajustó el zoom nativo de la pestaña y se verificó su valor con `chrome.tabs.getZoom`. En cada zoom se probó primero reintentar y luego cancelar. El reintento recuperó la ficha activa con el nuevo perfil. Cancelar conservó «relevo» y devolvió el foco a Editar B.

| Zoom | Salidas comprobadas | Foco tras fallar | Emisiones de Orca por fallo | Infracciones de axe en el directorio |
|---|---|---|---|---|
| 100 % | Reintentar y cancelar | Recargar ficha en ambas | 1 y 1 | 0 |
| 200 % | Reintentar y cancelar | Recargar ficha en ambas | 1 y 1 | 0 |

La [medición por recorrido](recarga-409.json) incluye el intervalo de observación, el mensaje emitido y las verificaciones de estado. Se conserva aparte la evidencia del 12 de diciembre. La aceptación de la claridad del mensaje en el puesto corresponde a Sistemas.

## Línea base del 12 de diciembre


Comparación del 12 de diciembre de 2026 entre el merge documental `ecdf913` y la intervención M2. Desarrollo utilizó la vista privada compilada, el gateway del repositorio, proyectos ficticios independientes en Firestore emulado y la misma operación de Sistemas. La muestra prepara dos fichas ficticias y una asignación de LAF para transferir. [Resultados por estado](comparacion.json) · [Correo vacío antes, 375 px](antes-375.png) · [Después, 375 px](despues-375.png).

| Recorrido | Resultado visible y foco en M2 | Comprobación accesible |
|---|---|---|
| Guardar sin correo o con dominio ajeno | El borrador conserva sus valores. Se señala el motivo junto al correo y el foco llega al campo. Cero POST en ambos casos. | Edge AX y AT-SPI informan campo inválido y descripción exacta. El registro final de Orca contiene cero emisiones coincidentes para estas dos frases. Su anuncio espontáneo queda pendiente. |
| Guardar una ficha | Aparece «Usuario guardado correctamente» con el correo. Se recupera el listado y el botón de origen. | Una emisión de Orca con el resultado en el recorrido final. |
| Servicio no disponible | Se simuló HTTP 503 antes de escribir. Se conserva la ficha y el foco vuelve a Guardar usuario. Se pudo reintentar. | Una emisión de Orca. El detalle del resultado sigue disponible en texto. |
| Otra operación modifica la ficha | La revisión anterior provoca HTTP 409 en el servidor del emulador. Se mantiene la edición y el foco pasa a Recargar ficha. La recarga explícita sustituye el borrador y permite revisar los valores vigentes. | Una emisión de Orca con la instrucción de recarga. |
| Transferir LAF | La confirmación identifica correo receptor y carrera. Búsqueda y foco vuelven al listado. La recarga del CSV conserva el destino, las consultas posteriores respetan el ámbito y el historial contiene una transferencia. | Una emisión de Orca en el recorrido final. En una ejecución anterior con la misma corrección el evento llegó a AT-SPI y la frase faltó en la traza de voz. Queda revisar su regularidad con Sistemas. |

**Método de comparación.** En dos proyectos del emulador, navegar a `/sistemas/usuarios` con la identidad ficticia de Sistemas. En un perfil temporal de Edge 158.0.4370.61 activar zoom nativo con `chrome.tabs.setZoom(2)` y verificar `getZoom() === 2`. Usar pantalla X virtual, bus de accesibilidad aislado, Orca 50.3 con registro de depuración y AT-SPI2 2.60.4. Recorrer correo vacío, dominio inválido, fallo de servicio, guardado, conflicto concurrente y relevo. Después de cada operación comprobar texto visible, control enfocado y árbol con `Accessibility.getFullAXTree`. Consultar la descripción y el estado INVALID_ENTRY del correo por AT-SPI. Contar las líneas de salida `SPEECH OUTPUT` que contienen la frase completa. La medición acredita la salida registrada del lector; queda la escucha humana y la comprensión de los mensajes en el puesto de Sistemas. Las trazas completas se conservan en local.

**Decisión de interfaz.** Se mantiene el editor Angular existente con señales y ngModel. El motivo se asocia mediante `aria-describedby` y el control expone `aria-invalid`. El primer error recibe foco después del renderizado. Para las operaciones asíncronas se comparó la región de estado anterior con un anuncio de CDK LiveAnnouncer tras restituir el foco. La región anterior intercambiaba el resultado con la carga de la lista y la traza de la base omitía resultados. En M2 el resultado visible persiste y un solo canal vivo anuncia la operación. La validación de campo usa foco y descripción para evitar un segundo anuncio simultáneo. Se conservan el CDK y las versiones de dependencias existentes.

**Regresión reproducible.** Con Edge y las dependencias instaladas, compilar con `npm run build:vista` y ejecutar `node --test preview/functions/saeko-directory.browser.test.mjs preview/functions/directory.test.mjs preview/functions/saeko-catalog.test.mjs` con `FIRESTORE_EMULATOR_HOST` en loopback. La suite usa proyectos de prueba nuevos. A 1440, 375 y 320 px comprueba foco, descripción del correo, fechas inválidas, conservación del borrador y búsqueda, reintento, conflicto, destino de LAF y movimiento único. Retiene una petición para comprobar el bloqueo de dobles envíos y observa las mutaciones del canal vivo. Axe se ejecuta en el directorio, incluido el correo inválido. El alcance de FT01 en Ciclos y el comportamiento con otras tecnologías de asistencia quedan pendientes.
