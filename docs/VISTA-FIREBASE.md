# Reemplazo de Seguimiento académico en el sitio predeterminado

La publicación prevista de **Indicadores de Academia** sustituye la portada y las rutas de **Seguimiento académico** en `https://indicadores-academia.web.app`. Sistemas ingresa con su cuenta institucional y ve Coordinación con datos ficticios. Los XLSX institucionales y los cotejos del piloto local permanecen en el equipo de Sistemas. La ruta privada del piloto en Firebase consulta una tarea predeterminada con el token de servicio vinculado a la función.

## Recursos de la candidata de ciclos

El repositorio conserva el trabajador de depuración. Para una publicación limitada al portal, parte del SHA aprobado y prepara un directorio nuevo fuera del checkout. Con Node 24.14.1 activo, indica en `NODE22_BIN` el directorio de ejecutables de Node 22 y ejecuta:

```bash
scripts/preparar-portal-https.sh "$SHA_APROBADO" "$PAQUETE_NUEVO"
```

El script extrae el árbol de Git, instala desde los dos lockfiles, compila la aplicación privada y genera un punto de entrada que reexporta únicamente `vistaAcademia`. El SDK escribe `manifiesto-https.json` en la raíz del paquete. El script comprueba que el único endpoint sea HTTPS de segunda generación y que el manifiesto carezca de requisitos de Cloud Scheduler. Un error interrumpe la preparación.

Coloca la configuración privada verificada por Sistemas en `preview/functions/.env.indicadores-academia` dentro del paquete, con permisos 0600. Confirma la coincidencia de origen, UID y enlace al secreto con la revisión activa, y fija `ACADEMIA_DEPURACION=desactivada`. Mantén el paquete fuera de Git y descarta las trazas detalladas de la CLI que podrían contener la configuración. Ejecuta los comandos de publicación desde la raíz del paquete. Si la CLI requiere habilitar Scheduler, detén la publicación. [Operación y supervisión](CICLOS-RESGUARDO.md) · [Directorio](DIRECTORIO.md).

## Revisión local

Con Node 24.14.1 en la raíz, ejecuta `npm ci`, `npm run build` y `npm run build:vista`. La demo y el piloto local consumen la primera compilación. La segunda fija el perfil de Coordinación y genera `preview/functions/app/browser`. Con Node 22, instala las dependencias mediante `npm ci --engine-strict --prefix preview/functions` y ejecuta `node --test preview/functions/gateway.test.mjs`. El paquete de la función fija la dependencia transitiva `@firebase/database-compat` en 2.1.7 porque 2.1.8 exige Node 24.12 o superior. Con Microsoft Edge instalado, `npm run test:vista:ui` verifica la vista compilada usando identidades ficticias. `npm run test:moodle` y `npm run test:moodle:ui` prueban el piloto local.

El directorio público de Hosting es `preview/public`, con el formulario de ingreso y su JavaScript. La función `vistaAcademia` sirve los archivos de Angular después de validar la sesión, también al abrir directamente `/reportes`. La cookie HttpOnly dura una hora. El servidor comprueba el UID de Sistemas, el proveedor Google y el correo institucional verificado del dominio `tecplayacar.edu.mx`.

## Destino y configuración de acceso

- Proyecto y sitio predeterminado: `indicadores-academia`. En `firebase.json` el destino de Hosting es `vista-sistemas`. En `.firebaserc` ese destino apunta únicamente al sitio `indicadores-academia`. Comprueba la asociación local con `firebase target --project indicadores-academia`.
- Al autorizar la habilitación de Google, revisar primero qué permiten las reglas y funciones existentes a cualquier usuario autenticado. Firebase Authentication es compartido por las aplicaciones del proyecto. Conservar la aplicación web registrada y comprobar el dominio autorizado `indicadores-academia.web.app` y la configuración pública de Hosting en `/__/firebase/init.json`.
- En `preview/functions/.env.indicadores-academia`, fuera de Git, configurar `VISTA_ORIGEN=https://indicadores-academia.web.app` y `VISTA_SISTEMAS_UID` con **un único UID de Firebase Authentication**. Si la persona aún carece de UID, completar su primer ingreso con Google tras autorizar el proveedor. La función deniega el acceso mientras el UID autorizado esté vacío.

## Activar y cotejar el piloto Moodle

1. En el proyecto `indicadores-academia`, comprobar si existe el secreto `MOODLE_PILOTO_TOKEN` y tiene una versión habilitada con el token de solo lectura de la cuenta técnica. Si se necesita crear la primera versión, ejecutar `firebase functions:secrets:set MOODLE_PILOTO_TOKEN --project indicadores-academia` e introducir el valor en el indicador interactivo de la terminal. La función obtiene el valor al atender la consulta autenticada.
2. Registrar la revisión de la función, el reparto de tráfico y la versión de Hosting vigentes. Usar el procedimiento de publicación de esta guía. La función contiene el lector y la vista privada. El archivo de ingreso de Hosting conserva el regreso a `/piloto-moodle` después de Google.
3. Desde **Reportes → Consultar la tarea piloto con datos reales de Moodle**, verificar curso 4377 y módulo 51941. La aplicación obtiene el ID de tarea del catálogo, consulta solo al abrir o actualizar la pantalla y devuelve conteos agregados de los estudiantes con matrícula identificada. Se excluye a la cuenta técnica. Si Moodle falla, se muestra lectura no disponible (HTTP 503). Comparar con la tarea en Moodle con igual alcance y hora de Cancún. Una diferencia requiere revisar visibilidad, matrículas e intentos antes de validar el resultado.
4. Comprobar el regreso de Google al enlace directo y el acceso anónimo. Verificar que los demás reportes siguen identificados como simulados. Registrar SHA, revisiones y resultado agregado en el estado actual. El denominador del grupo y «Sin entrega» requieren cotejo de destinatarios con SPAI.

## Cruce por ciclo de Sistemas

Desde **Sistemas → Cruce por ciclo**, o desde el enlace de Reportes, selecciona 27-1 o 27-2, carga un XLSX de asignaciones SPAI o elige una versión guardada y pulsa **Ejecutar cruce**. Al volver a ingresar, selecciona el ciclo para recuperar su última ejecución y el último resultado válido. La versión se identifica por la huella SHA-256 del XLSX y las filas utilizadas. Subir el mismo archivo o volver a ejecutar una versión conserva su número. [Formato del insumo](CRUCE-SAEKO-SPAI-27-1.md#archivos-y-vigencia)

El XLSX se valida en el navegador. A la función llegan la huella, la fila, el ciclo de origen, el número, la materia, la carrera, el grupo base y «Comparte con». El archivo, los nombres de docentes y las matrículas permanecen en el equipo. La función verifica la sesión de Sistemas y el origen de la operación, consulta el catálogo con el secreto existente y comprueba el total devuelto, la integridad de los cursos y la unicidad de sus IDs. Una consulta incompleta deja visible la versión y la hora del último resultado válido.

El SDK Admin de la función guarda en Firestore `academiaCrucesSpai/{ciclo}` y su subcolección `versiones`. Cada versión contiene las filas de su insumo y los resultados por fila. Las transacciones comprueban la revisión vigente antes de guardar. Al preparar la publicación, comprobar que la identidad de ejecución puede leer y escribir esta colección y que los clientes de Firestore siguen sin acceso directo. Verificar con la sesión de Sistemas la carga, la reejecución y la recuperación después de salir. Los cambios en Firebase y la prueba en el dominio se registran en el [estado de publicación](ESTADO-ACTUAL.md).

## Comprobar el directorio antes de publicar

Sistemas debe autorizar esta lectura privada por separado. M4 se probó con datos ficticios. Antes de publicar una versión que incluya el directorio, verificar la compatibilidad con [las reglas de ficha de la versión candidata](../preview/functions/directory.mjs#L57-L92).

1. Con permisos de solo lectura, recorrer en entorno privado todas las páginas de `academiaUsuarios` ordenadas por ID de documento. Incluir documentos sin correo. Usar una instantánea consistente o repetir si hubo cambios. No usar el ingreso ni la vinculación de identidad como prueba, pues pueden escribir. No copiar fichas al repositorio ni al laboratorio.
2. Cotejar el ID SHA-256 del correo institucional canónico, perfil de Coordinación o Dirección, estado booleano, revisión entera positiva, UID válido o nulo y UID pendiente opcional. Comparar las vinculaciones vigentes con `academiaIdentidades` y detectar colisiones. Distinguir una ficha anterior válida de una incompleta.
3. Exigir lista de asignaciones explícita, incluso si está vacía. Revisar claves y equivalencias con el catálogo, modalidad y grupo explícitos, inicio y fin válido o nulo. El comodín debe ser intencional. Verificar ciclo ausente o `*`. Una ficha preparada sin carreras, vencida o futura no equivale a acceso vigente.
4. Conciliar total leído con válidas e incidencias. Registrar por canal privado fecha, versión, responsable, conteos y motivos. Ante discrepancias de identidad, alcance o integridad, suspender el pase y solicitar dictamen a Sistemas. Mantener la denegación y bloquear la importación si hay fichas dañadas. Ninguna reparación, migración, alta ni baja forma parte de este control.

## Identificar la versión vigente antes de publicar

Ejecutar esta consulta de solo lectura y guardar su resultado con el registro de la publicación. Repetirla inmediatamente antes de cualquier reemplazo.

```powershell
$canales = firebase hosting:channel:list --site indicadores-academia --project indicadores-academia --json | ConvertFrom-Json
if ($canales.status -ne 'success') { throw 'No se pudo consultar el historial de Hosting.' }
$live = $canales.result.channels | Where-Object { $_.name -like '*/channels/live' }
if (-not $live.release.version.name) { throw 'Falta el identificador de la versión vigente.' }
$live.release | Select-Object name, releaseTime, @{Name='version'; Expression={$_.version.name}}
```

En la consulta del 20 de noviembre de 2026, el canal `live` apuntaba a la versión `6e70baa72c6ccfb3`, release `1791824929119000`, publicada el 12 de octubre de 2026 a las 12:08:49 de Cancún. Comprobar en el historial de Hosting que esa versión, o la que la haya sustituido, quedará retenida durante la validación.

## Publicación y restauración con autorización

1. Confirmar el destino, el registro previo y la disponibilidad del nombre `vistaAcademia` y de la base de código `vista-academia`. Revisar cualquier colisión con funciones existentes antes de continuar.
2. Desde el paquete HTTPS verificado, publicar primero la función con `firebase deploy --project indicadores-academia --only functions:vista-academia:vistaAcademia`. Tras confirmar revisión lista, tráfico efectivo y respuesta en el dominio, cambiar el sitio con `firebase deploy --project indicadores-academia --only hosting:vista-sistemas`. La compilación privada permanece en el paquete de la función.
3. En el sitio predeterminado, verificar el ingreso de Sistemas, el rechazo de otra cuenta institucional, la recarga de `/reportes`, la navegación móvil y el cierre de sesión. Registrar la nueva versión del canal `live`.
4. Si se autoriza la restauración, abrir **Firebase Console → Hosting → indicadores-academia → Historial de versiones**, localizar la publicación anterior por versión y hora, abrir su menú y elegir **Revertir (Roll back)**. Consultar de nuevo `live`: la nueva release de restauración debe apuntar al ID de versión anterior. Abrir el sitio en una ventana privada y comprobar el recorrido de Seguimiento académico. Esta operación restaura los archivos y la configuración de Hosting. Los usuarios, los datos, los proveedores de acceso y las funciones se administran por separado.

[Historial y restauración de Firebase Hosting](https://firebase.google.com/docs/hosting/manage-hosting-resources) · [Ingreso con Google](https://firebase.google.com/docs/auth/web/google-signin) · [Cookies de sesión](https://firebase.google.com/docs/auth/admin/manage-cookies)

## Recuperar solo la función en Ubuntu

En una publicación limitada a Functions se conserva Hosting. Antes del despliegue, verificar el SHA de CI, el proyecto explícito, la única función de la base de código, la revisión lista de Cloud Run, el reparto de tráfico y el canal live. Confirmar el acceso de la identidad de ejecución al secreto existente por sus metadatos y la coincidencia del origen y UID con la configuración activa. El archivo de configuración privada de Functions debe permanecer ignorado, con permisos 0600. La CLI de Firebase puede publicar con Node 24.14.1 para el predeploy de Angular y el runtime de Functions fijado en Node 22.

Para la corrección `vistaacademia-00013-nev` del 8 de diciembre, la revisión que recibía el 100 % antes de publicar fue `vistaacademia-00012-waw` (SHA `01f9617`). La anterior a la publicación inicial era `vistaacademia-00011-kiv`. Si Sistemas autoriza una reversión, comprobar que `vistaacademia-00012-waw` sigue lista en Cloud Run, proyecto `indicadores-academia`, región `us-central1`, servicio `vistaacademia`. En Revisiones → Administrar tráfico, asignarle el 100 % y dejar en 0 % la candidata. Verificar el tráfico efectivo, el acceso anónimo, el ingreso, el retorno a Reportes y la salida. Registrar hora de Cancún, responsable y resultado. Revisar esa asignación fija antes de una publicación posterior. La reversión del sitio de Hosting no revierte el código de la función.
