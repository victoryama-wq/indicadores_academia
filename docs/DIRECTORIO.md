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
