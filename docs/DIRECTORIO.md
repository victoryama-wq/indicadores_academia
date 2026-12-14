# Usuarios y carreras

Sistemas abre **Usuarios y carreras** para consultar el directorio, editar el ámbito de una ficha o transferir carreras. La pantalla inicial es **Usuarios registrados**. Muestra el total, correo, perfil, claves asignadas y estado. La búsqueda acepta correo, abreviatura o nombre de carrera. A 320 y 375 px las filas se presentan como tarjetas.

## Qué acredita cada fuente

| Dato | Fuente | Efecto de una recarga |
|---|---|---|
| Abreviatura, nombre, plan, estados y observaciones | CSV del catálogo de Saeko | Actualiza los metadatos por abreviatura. ARQ y LARQ pueden compartir nombre. |
| Coordinador responsable en el archivo | Propuesta nominal de Saeko | Se presenta junto a las cuentas vigentes del directorio. Sistemas comprueba por canal institucional a quién corresponde el nombre. |
| Cuenta, perfil, carreras, modalidades, grupos y fechas | Ficha confirmada por Sistemas | Las ediciones y transferencias explícitas gobiernan el acceso. El ingreso comprueba el ámbito vigente. |
| Oferta de un periodo | Versión de SPAI y sus imparticiones | La cobertura se consulta por ciclo. Una carrera activa en Saeko puede estar pendiente de vincular con SPAI. |

El catálogo, la ficha y el historial conservan la abreviatura que Sistemas seleccionó. Para la oferta y la autorización, el servidor compara `COMPUB` de Saeko con `CONPUB` de SPAI como la misma carrera. Aplica también las restricciones de modalidad, grupo, ciclo y vigencia. Una asignación previa bajo la clave equivalente ya cuenta como ocupada al revisar un CSV.

En cada lectura de **Usuarios registrados**, el servidor calcula el estado al día de Cancún, con inicio y fin inclusivos. Una ficha activa con alguna asignación vigente muestra «Activa · Asignación vigente». Si todas vencieron muestra «Sin acceso · Asignación vencida». Si aún no hay ninguna vigente y alguna empieza más adelante, muestra «Sin acceso · Asignación futura». Las fichas sin asignaciones y las dadas de baja conservan sus estados propios.

## Importar el catálogo

1. En **Carreras → Importar catálogo de Saeko**, selecciona el CSV UTF-8 exportado por Saeko. Se admite BOM, separador de coma, comillas dobles y saltos de línea dentro de campos entrecomillados. Los encabezados en orden son **Abreviatura, Nombre del programa, Estado del programa, Nombre del plan, Estado de abreviatura, Coordinador responsable, Observaciones**.
2. Pulsa **Revisar cambios**. Comprueba los conteos y expande los grupos por responsable. Cada registro identifica la fila, abreviatura, propuesta y cuenta vigente. Las claves repetidas idénticas cuentan una vez. Las contradictorias identifican las filas en conflicto e impiden confirmar hasta corregir el archivo. ING e ING-FCS se conservan como excluidas del seguimiento. PSP se muestra «Sin asignar» cuando así figura en el archivo.
3. Para **actualizar solo el catálogo**, pulsa **Confirmar importación** sin seleccionar vinculaciones. Si la propuesta difiere del directorio, la asignación vigente sigue gobernando. Una clave que desaparece del siguiente archivo queda marcada como ausente. Sus asignaciones y su última ficha se conservan. Las carreras manuales anteriores siguen disponibles.
4. Para **conceder acceso** durante una importación, expande el grupo del responsable y marca **Vincular carreras**. Selecciona una cuenta existente o escribe el correo institucional verificado por Sistemas. Revisa las claves seleccionadas, modalidad, grupo e inicio y fin de vigencia antes de confirmar. La confirmación crea la ficha de Coordinación si hace falta y agrega las carreras seleccionadas en una transacción. Una asignación ya registrada, incluso con vigencia futura, se gestiona en la ficha. La precarga de los nombres del CSV por sí sola concede cero permisos.
5. **Cancelar importación** descarta la revisión. Si otra persona modifica el directorio o el catálogo entre la lectura y la confirmación, el servidor rechaza esa vista previa. Pulsa **Revisar cambios** y comprueba de nuevo la propuesta y el responsable vigente. Una recarga idéntica sin vinculaciones ni cambios de datos deja el historial intacto.

La importación admite archivos de hasta 256 KiB. Una confirmación admite hasta 499 fichas y carreras modificadas en total, además del registro de historial. La vista **Carreras** conserva un selector independiente de ciclo para revisar la oferta. **Confirmar que la oferta está completa** corresponde a la versión de SPAI leída para la selección vigente.

## Preparar, editar y transferir una ficha

- **Nuevo usuario** permite capturar el correo institucional y seleccionar el perfil. Puede guardarse una ficha activa con cero carreras. Queda «Preparada sin carreras» y podrá ingresar cuando cuente con al menos una asignación vigente.
- **Editar → Editar asignaciones** permite seleccionar la carrera del catálogo y precisar modalidad, grupo y fechas inclusivas de Cancún. «Todas las modalidades» y «Todos los grupos» abarcan la carrera seleccionada. Se mantiene la comprobación de los grupos compartidos de la impartición.
- Para un relevo, prepara primero la cuenta receptora. Abre **Editar → Transferir carreras** en el origen, selecciona el destino y las carreras, y revisa qué conservará cada ficha. La transferencia respeta las restricciones y fechas originales. La baja opcional requiere trasladar todas las carreras de origen. **Confirmar transferencia** guarda ambas fichas y el movimiento en una sola transacción. En la siguiente consulta el servidor aplica el nuevo alcance incluso a una sesión abierta.
- Al guardar o cancelar se recupera el listado con su búsqueda y el foco vuelve al botón de origen. Si la ficha dejó de coincidir con el filtro, el foco vuelve a la búsqueda. En **Historial**, abre «Transferencia de carreras» para consultar el actor, la hora UTC y el antes y el después de ambas fichas.

Al guardar, un correo vacío o ajeno al dominio institucional y una vigencia incompleta o invertida señalan el campo que debe revisarse. El foco se sitúa en el primer campo inválido y la ficha conserva los valores capturados. Tras un guardado correcto se muestra el correo. La confirmación de una transferencia identifica la receptora y las carreras trasladadas.

Si falla la conexión o el servicio, el borrador sigue disponible. Comprueba el directorio y el historial si desconoces si la escritura llegó a completarse. Ante un conflicto de revisión, **Recargar ficha** sustituye el borrador cuando se obtienen los valores vigentes. Si la lectura falla, se conserva íntegra la edición y la confirmación continúa bloqueada. El foco vuelve a **Recargar ficha** y el lector indica que puedes reintentar o cancelar. Verifica de nuevo las asignaciones y la previsualización antes de confirmar. **Cancelar** vuelve al listado con su búsqueda.

## Identidad y recuperación

El primer ingreso reciente con Google vincula el UID al correo institucional verificado. Si otro UID presenta el mismo correo, Sistemas verifica al titular por canal privado antes de autorizar la sustitución desde la ficha. La función utiliza el directorio como fuente de lectores. Cada consulta revalida el ámbito y la revocación de sesión. El UID reservado de Sistemas conserva la administración con el directorio vacío.

Para migrar accesos heredados de `VISTA_AMBITOS`, Sistemas revisa el correo, las restricciones y las fechas antes de registrar al lector en el directorio. Una baja o cambio de correo no recupera el permiso anterior. Al cambiar el ámbito, Angular vuelve a abrir el corte con los permisos vigentes.

Antes de publicar, verificar el origen autorizado, Google Workspace y la denegación de acceso directo de clientes a las colecciones del directorio, identidades, carreras e historial. La identidad de ejecución de la función necesita lectura y escritura. Las cargas oficiales, la publicación y la depuración se autorizan por separado. [Procedimiento de Firebase](VISTA-FIREBASE.md) · [Registro y evidencia](ESTADO-ACTUAL.md).

## Contrato probado en M8

Referencia del 14 de diciembre de 2026 sobre `6a5884e`. [Functions](../preview/functions/index.mjs#L55-L74) compone la función HTTPS con el [gateway](../preview/functions/gateway.mjs#L123-L160), el [directorio](../preview/functions/directory.mjs) y el almacén del cruce. La [pantalla Angular](../src/app/features/admin/directory/directory.ts) consume las rutas del mismo origen. El servidor comprueba identidad, vigencia y permiso en cada consulta.

| Intercambio | Datos que deben conservarse | Casos y límites |
|---|---|---|
| GET `/api/perfil` | Perfil efectivo, ciclos habilitados y referencia de ámbito. | Sistemas tiene identidad reservada. El cliente recibe la proyección, no decide sus permisos. |
| GET `/api/sistemas/directorio?periodo=…` | `users`, `careers`, `history` y, con ciclo, `coverage` con versión, revisión y confirmación. | La ficha contiene correo, rol lector, activo, asignaciones, revisión numérica, vinculación y estado calculado en Cancún. `pendingUid` puede faltar o ser nulo. Carrera manual sin metadatos Saeko admitida. Sin ciclo se omite cobertura. |
| POST `/api/sistemas/directorio` | Alta o edición con revisión, rol, estado y lista de permisos. Transferencia con correo y revisión de ambas fichas, claves y baja explícita. | 204 tras confirmar. Una ficha con lista vacía admite preparación sin habilitar acceso. Si se omiten campos obligatorios con revisión correcta se obtiene 400. Una revisión ausente en el relevo o repetida tras confirmar produce 409. |
| Revisión de catálogo e identidad | La previsualización devuelve propuesta, versión, diferencias e incidencias. La importación requiere la versión y las vinculaciones seleccionadas. La sustitución de identidad requiere solicitud pendiente y revisión. | [Importador](../src/app/features/admin/directory/catalog-import.ts) y [casos de catálogo](../preview/functions/saeko-catalog.test.mjs). No confundir versión de importación con revisión de una ficha. |
| Historial | Actor, fecha, operación y cambios. En fichas, `before` y `after` contienen solo rol, activo y permisos. El alta parte de `null`. Otros movimientos pueden identificar solo carrera o sustitución. | Se conservan los dos lados del relevo. El servidor limita el historial a los últimos 100 movimientos. M4 deberá preservar el orden al introducir paginación. |
| POST `/api/sistemas/cruces/{ciclo}` | `confirmOffer` envía la versión y revisión de cobertura leídas para el ciclo vigente. | La versión nula impide confirmar. Conservar la prueba de inversión de respuestas del #41. |

**Compatibilidad.** La [muestra de intercambio](../scripts/fixtures/directory-contract.mts) utiliza `satisfies Registry` y el resumen de historial deriva de la ficha con `Pick`. La [prueba del consumidor](../src/app/features/admin/directory/directory.spec.ts) exige las solicitudes del editor y comprueba el historial visible. La [prueba del productor](../preview/functions/directory.test.mjs) compara las respuestas HTTP completas contra la misma muestra, con los usuarios ordenados por correo para la comparación. Las pruebas fijan el contrato observado. No introducen validación general del JSON en ejecución.

Se comprueba una ficha de Dirección anterior al catálogo con LAF, una alta de Coordinación sin carreras y una transferencia con baja. El permiso conserva carrera, modalidad, grupo y vigencia inclusiva. Se comprueban denegación antes de vincular, revocación del origen, acceso del destino, rechazo de otra modalidad o grupo compartido fuera de ámbito y pérdida de acceso al cambiar el día en Cancún. La repetición no crea otro movimiento. Se distinguen el rechazo de una escritura incompleta y el fallo de lectura de un registro persistido incompleto. En este último caso el servicio devuelve 503 y la interfaz permite reintentar. La recuperación se probó corrigiendo la muestra en el emulador. Queda como límite operativo que una ficha dañada puede impedir consultar el listado completo. La prueba no repara ni migra documentos institucionales.

**Reproducción.** Ejecutar `npm test`, `npm run build` y `npm run build:vista` en Node 24.14.1. Con Node 22.23.5, Microsoft Edge y Firestore emulado en loopback, definir `FIRESTORE_EMULATOR_HOST` y ejecutar `node --test preview/functions/directory.test.mjs preview/functions/saeko-catalog.test.mjs preview/functions/saeko-directory.browser.test.mjs`. La muestra TypeScript se incluye únicamente desde pruebas. Los trabajos de CI ya ejecutan estos archivos. Mantener la [regresión del directorio](../preview/functions/saeko-directory.browser.test.mjs) en los tres anchos y la consulta real del curso ficticio tras el relevo.

## Lectura por pestaña en M4

Propuesta sobre el [contrato integrado de M8](https://github.com/victoryama-wq/indicadores_academia/pull/53). [Mediciones y pruebas](evidencia-m4/README.md). Al entrar o volver a una pestaña se solicita una lectura nueva. Cada escritura vuelve a acreditar en el servidor la identidad, la autorización y las revisiones afectadas. La información mostrada es la del instante consultado. Una sesión abierta no obtiene permiso de la tabla.

| GET de Sistemas | Alcance |
|---|---|
| Sin `vista` | Contrato anterior con cobertura si hay ciclo, fichas, carreras completas y hasta 100 movimientos. |
| `vista=usuarios` | Fichas válidas, incidencias si existen, claves y nombres de catálogo para localizar y asignar cualquier carrera. Sin historia ni cobertura. Una transacción de lectura obtiene bloques de hasta 64 documentos ordenados por identificador. La lista global de correo y carreras permite buscar y transferir entre páginas. Se muestran 20 fichas por página, en orden de correo. La búsqueda regresa a la primera y el editor conserva la búsqueda. |
| `vista=carreras&periodo=p02` | Catálogo por ID, 40 registros por página y una lectura adicional como indicador de continuación. La cobertura consulta versión y revisión vigentes. Cada insumo nuevo guarda en su versión las claves canónicas únicas si caben en 32 KiB. Los históricos y conjuntos mayores conservan la reconstrucción por páginas sin reescritura. La previsualización del CSV obtiene las cuentas elegibles y verifica todas las fichas en su propia transacción. |
| `vista=historial` | Últimos 20 movimientos por página, con una lectura adicional para comprobar continuidad. Desempate por ID descendente a igual instante. La paginación permite recuperar también movimientos más allá de los primeros 100. |

En Carreras e Historial, enviar el valor `next` de la respuesta codificado como parámetro `cursor` para avanzar. La página anterior vuelve a consultar su posición. Al cambiar de ciclo o pestaña se descartan los cursores anteriores y las respuestas tardías. No se congela el historial entre solicitudes. Para consultar altas concurrentes, volver a la primera página.

### Si aparece «Listado parcial»

1. Sistemas comprueba el motivo y la referencia de cada incidencia. La referencia son los primeros doce caracteres hexadecimales de SHA-256 del ID del documento, para cotejo por un canal privado autorizado. Evitar enviar correos o identificadores a GitHub.
2. La ficha observada no se ofrece para editar ni recibir transferencias y se le deniega acceso. Una ficha preparada válida tiene lista explícita vacía, identidad aún sin vincular explícitamente nula y revisión válida. Una vigencia indefinida se guarda con fin nulo. Un dato ausente no equivale a «todos». Las vinculaciones y sustituciones de identidad también verifican el registro antes de escribir.
3. Las fichas válidas se administran con normalidad si la transacción puede comprobar todos los participantes. La importación y su previsualización requieren conocer el directorio íntegro para identificar carreras ocupadas. Quedan bloqueadas mientras existan fichas inválidas. El historial puede consultarse de forma independiente.
4. Conservar la evidencia y solicitar revisión de origen y autorización específica para una eventual corrección. No recrear la cuenta ni corregir los datos automáticamente. Un error de infraestructura sigue siendo una lectura fallida y permite volver a intentar.
