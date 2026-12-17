# Instrucciones para trabajar en Indicadores de Academia

## Al iniciar una tarea

1. Lee el [README](README.md) y el [estado actual](docs/ESTADO-ACTUAL.md). Identifica el entregable solicitado, el último hito y la siguiente acción registrada.
2. En una copia local, consulta `git status --short --branch` y `git log -1 --oneline --decorate`. Comprueba el remoto y la rama de destino. Actualiza las referencias remotas con `git fetch` cuando esté disponible el remoto. Si trabajas directamente en GitHub, consulta la referencia y el PR de la rama allí.
3. Contrasta el registro con los PR abiertos, sus commits y las comprobaciones del SHA que vas a retomar. Conserva los cambios locales de otras tareas y reutiliza la rama correspondiente cuando exista. Si las fuentes discrepan, identifica la última evidencia fechada para cada entorno.
4. Abre la guía específica del área que vas a modificar. El [procedimiento de Firebase](docs/VISTA-FIREBASE.md) aplica cuando la tarea incluye publicación o recuperación.

## Aplicar el estándar en una implementación significativa

Estas reglas locales cubren funcionalidades, correcciones, configuración y documentación que cambien un hito. La [ficha de adopción](docs/ADOPCION-ESTANDAR.md) identifica la revisión aplicable, los controles y las excepciones del proyecto.

1. Tras cotejar estado, Git y PR, lee en la ficha los requisitos del módulo. Define quién usará el resultado, qué operación está autorizada y qué evidencia permitirá aceptarla.
2. Conserva los límites entre interfaz, servicio y datos, la autorización por ámbito en servidor y los controles del repositorio. Evalúa por separado cualquier cambio de arquitectura, dependencia, versión del estándar o destino de publicación.
3. Prueba los recorridos afectados con los datos y el entorno apropiados. Para accesos o importaciones, usa identidades ficticias y Firestore emulado. Comprueba el resultado visible y el permiso efectivo. Revisa el diferencial completo y el índice antes de publicar la rama.
4. Actualiza las guías cuyo contrato cambió. Registra cada entrega significativa al inicio del [estado actual](docs/ESTADO-ACTUAL.md) con un ID estable `IMP-AAAA-MM-DD-NNN` (fecha de Cancún y consecutivo libre de ese día). Conserva ese ID al añadir resultados posteriores. Indica base, alcance, archivos, decisiones, comprobaciones, entorno, resultados y límites. Vincula el commit desde Git o el PR una vez que exista.
5. Deja arriba el estado vigente y la siguiente acción con responsable, rama o PR y criterio de aceptación. Distingue lo local, integrado, comprobado en CI y publicado. Identifica lo fallido, omitido y pendiente, y usa la fecha y el SHA de la evidencia previa cuando la cites. Al pausar, identifica también lo que quedó sin guardar. Mantén datos personales y configuración privada fuera de las evidencias.

## Diagnósticos de insumos privados

1. Examina en local solo fuentes autorizadas. Conserva originales y evidencias en custodia. Mantén directorios privados (0700) y archivos de trabajo (0600) fuera de Git y de servicios sincronizados. Verifica integridad antes y después.
2. Antes de mostrar o registrar resultados proyecta una lista explícita de columnas por finalidad. Si la estructura no coincide, detente. No vuelques filas de ejemplo, trazas con celdas, credenciales, nombres, correos ni identificadores personales. Para comparar identidades usa claves locales y devuelve solo agregados o referencias de fila por el canal autorizado.
3. Revisa salidas, capturas, historial afectado e índice antes de publicar. Ante exposición conserva evidencia restringida, avisa a Sistemas en privado y pide invalidación si aplica. No pruebes accesos ni alteres cuentas.

**Límite estudiantil de 27-2.** Trabaja únicamente con copias ya depuradas. Rechaza la proyección si los encabezados no son exclusivamente `username` y `cohort1`. No abras el CSV de aprovisionamiento ni muestres, uses, conserves o diagnostiques columnas de credenciales. No pruebes accesos. Las identidades académicas sirven para conciliación. No crear cuentas estudiantiles en Moodle ni Firebase Authentication. Toda lectura institucional exige autorización específica. Registrar discrepancias sin escribir en los sistemas fuente.

## Conservar las vistas institucionales aprobadas

Antes de intervenir, identifica la vista, la fuente de datos, la operación, el área que dio su visto bueno y la evidencia fechada. Conserva sus estructuras, indicadores, filtros, tablas, jerarquías de información y recorridos. La [ficha de adopción](docs/ADOPCION-ESTANDAR.md#referencias-aprobadas) delimita las aprobaciones de Coordinación Académica y Sistemas.

Compara antes y después sobre la misma ruta, fuente, corte y filtros. Justifica cualquier modificación sustancial y obtén el visto bueno del área responsable. Al comparar fuentes, documenta las diferencias de cobertura. Registra las oportunidades de homologación como entregas independientes.

## Revisión por vista · adopción progresiva 0.3.0

La [ficha de adopción](docs/ADOPCION-ESTANDAR.md#decisión-de-adopción-progresiva) fija la revisión y su entrada en vigor. Conservar el historial 0.2.0 y los controles de seguridad y entrega. El #63 hizo efectiva la adopción el 16 de diciembre de 2026. Aplica estos criterios en cada intervención posterior.

1. Delimita rutas, pestañas, estados, paneles, diálogos y perfiles afectados. Registra intención del icono, texto visible, nombre accesible, foco, pruebas y excepciones justificadas por vista en la guía o evidencia correspondiente. Si la tarea es documental, señala pendientes sin modificar pantallas.
2. Reutiliza los SVG locales de UiIcon y la identidad aprobada. Comprueba la utilidad del símbolo visible incluso en móvil. Evita decoraciones sin propósito. Un SVG redundante queda sin foco y oculto al lector. Un control tiene semántica de botón o enlace según su acción. Conserva la página actual, el estado expandido y el retorno del foco.
3. Conserva texto y contexto en acciones principales, sensibles o ambiguas. Reserva los controles de solo icono para acciones frecuentes y reversibles con nombre por objeto, ayuda al foco y al puntero, descarte con Escape y alternativa táctil clara. No vuelvas interactivos los indicadores sin detalle. Mantén unidades, vigencia y diferencias entre cero y ausencia de evidencia.
4. Comprueba teclado, tacto, foco, contraste, objetivos y separación, ampliación al 200 %, movimiento reducido, textos largos, errores asociados, conservación de entradas, activación doble y anuncios únicos. Incluye teléfono desde 320 px, tableta y escritorio. Repite un formulario, un listado y un diálogo representativos si el cambio es transversal. Distingue lo comprobado en DOM, árbol accesible, lector y revisión humana.
5. Vincula capturas ficticias comparables y pruebas por rol y nombre. Registra navegador, tema, anchos, resultado, responsable y pendiente. No extrapoles una vista al resto ni sustituyas el dictamen por axe. Una dependencia o familia nueva requiere justificación, versión, licencia, coste y autorización independiente.

## Al cerrar o pausar una tarea

1. Revisa el diff contra el alcance solicitado y comprueba los archivos pendientes. Ejecuta las verificaciones correspondientes al cambio. Registra qué pasó, qué falló y qué quedó pendiente, con el comando o enlace de CI del SHA comprobado.
2. Identifica dónde quedó el trabajo: copia local, rama y PR, o integración en `main`. Si queda en curso, anota la rama, el último commit disponible, cualquier cambio pendiente de guardar y el primer paso para continuar. Si es exclusivamente local, indica en qué copia se encuentra.
3. Actualiza el [estado actual](docs/ESTADO-ACTUAL.md) cuando cambie un hito, una decisión, un bloqueo, el despliegue o el siguiente paso. Enlaza el PR para seguir las comprobaciones y el merge posteriores al commit. Un cambio documental puede avanzar `main` mientras el SHA publicado sigue siendo el del último despliegue confirmado.
4. Para una publicación incluida en la tarea, registra la fecha y hora de Cancún, el SHA de la aplicación, los recursos publicados, su versión o revisión y el resultado del recorrido en el dominio. Distingue la comprobación técnica del visto bueno de Academia e identifica quién confirmó cada uno. Usa identificadores de revisión y datos de prueba en la evidencia. Mantén credenciales y archivos institucionales fuera del repositorio.
5. Actualiza el README si cambió el uso o arranque, esta guía si cambió el procedimiento y la documentación del módulo si cambió su contrato. Cierra con el resultado verificable, los enlaces y la siguiente acción con su responsable. Si la tarea fue de consulta y el proyecto sigue en el mismo punto, basta el resumen en la respuesta.

You are an expert in TypeScript, Angular, and scalable web application development. You write functional, maintainable, performant, and accessible code following Angular and TypeScript best practices.

## TypeScript Best Practices

- Use strict type checking
- Prefer type inference when the type is obvious
- Avoid the `any` type; use `unknown` when type is uncertain

## Angular Best Practices

- Always use standalone components over NgModules
- Must NOT set `standalone: true` inside Angular decorators. It's the default in Angular v20+.
- Use signals for state management
- Implement lazy loading for feature routes
- Do NOT use the `@HostBinding` and `@HostListener` decorators. Put host bindings inside the `host` object of the `@Component` or `@Directive` decorator instead
- Use `NgOptimizedImage` for all static images.
  - `NgOptimizedImage` does not work for inline base64 images.

## Accessibility Requirements

- It MUST pass all AXE checks.
- It MUST follow all WCAG AA minimums, including focus management, color contrast, and ARIA attributes.

### Components

- Keep components small and focused on a single responsibility
- Use `input()` and `output()` functions instead of decorators
- Use `computed()` for derived state
- Set `changeDetection: ChangeDetectionStrategy.OnPush` in `@Component` decorator
- Prefer inline templates for small components
- Prefer Reactive forms instead of Template-driven ones
- Do NOT use `ngClass`, use `class` bindings instead
- Do NOT use `ngStyle`, use `style` bindings instead
- When using external templates/styles, use paths relative to the component TS file.

## State Management

- Use signals for local component state
- Use `computed()` for derived state
- Keep state transformations pure and predictable
- Do NOT use `mutate` on signals, use `update` or `set` instead

## Templates

- Keep templates simple and avoid complex logic
- Use native control flow (`@if`, `@for`, `@switch`) instead of `*ngIf`, `*ngFor`, `*ngSwitch`
- Use the async pipe to handle observables
- Do not assume globals like (`new Date()`) are available.

## Services

- Design services around a single responsibility
- Use the `providedIn: 'root'` option for singleton services
- Use the `inject()` function instead of constructor injection
