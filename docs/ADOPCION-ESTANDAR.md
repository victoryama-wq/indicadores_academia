# Adopción de Tecplayacar Webapp Standards

## Decisión de adopción progresiva

**IMP-2026-12-16-002 · 16 de diciembre de 2026.** Sistemas autorizó la adopción de **0.3.0**, efectiva el 16 de diciembre de 2026 mediante el merge `10ecaed` de `c17c08e`. El [recibo del #63](https://github.com/victoryama-wq/indicadores_academia/pull/63#issuecomment-7784703751) acredita el árbol y los controles. La versión 0.2.0 se conserva como referencia histórica. Aplicación revisada [01cb44d](https://github.com/victoryama-wq/indicadores_academia/commit/01cb44dfa602bb2cbe78021d088136a596b689a0). Responsable operativo, Sistemas. Coordinación conserva el dictamen sobre sus vistas.

La referencia fija del rector privado es [09899b0dbc43a5dd50133fd1cba11a28d8847bac](https://github.com/victoryama-wq/tecplayacar-webapp-standards/tree/09899b0dbc43a5dd50133fd1cba11a28d8847bac). Consultar [rector](https://github.com/victoryama-wq/tecplayacar-webapp-standards/blob/09899b0dbc43a5dd50133fd1cba11a28d8847bac/docs/estandar-rector.md), [iconografía](https://github.com/victoryama-wq/tecplayacar-webapp-standards/blob/09899b0dbc43a5dd50133fd1cba11a28d8847bac/standards/iconography.md), [catálogo por intención](https://github.com/victoryama-wq/tecplayacar-webapp-standards/blob/09899b0dbc43a5dd50133fd1cba11a28d8847bac/references/icon-catalog.md) y [lista visual](https://github.com/victoryama-wq/tecplayacar-webapp-standards/blob/09899b0dbc43a5dd50133fd1cba11a28d8847bac/checklists/visual-review.md). Aplicar los 19 documentos por área intervenida y mantener las referencias de las evaluaciones previas sin recalificarlas.

**Aplicación.** [Instrucciones](../AGENTS.md#revisión-por-vista--adopción-progresiva-030), [matriz prospectiva](MATRIZ-CUMPLIMIENTO-020.md#controles-prospectivos-de-030) y [plan](PLAN-MEJORA-TECNICA.md#criterios-de-030-para-m6-y-m9). Familia inicial de 13 trazados locales versionados con la aplicación, sin dependencia nueva. Documentar procedencia y licencia antes de redistribuir o extender la familia. Conservar las equivalencias y límites de la [evaluación técnica](#evaluación-documental-de-030). Identidad y escala actuales en [estilos](../src/styles.scss). Validar por vista colores, estados, temas y tamaños efectivos, sin imponer otra fuente. Pendientes de comprobación visual el portal, las cuatro vistas académicas y los módulos de Sistemas, incluidos detalles, diálogos y errores. El [inventario existente](INVENTARIO-COMPONENTES.md) identifica dónde comenzar.

No se autoriza por esta decisión un rediseño, una migración de biblioteca, cambios en permisos, lecturas de datos o publicación. Mantener Angular, Material, Tailwind, las versiones bloqueadas, Hosting → Functions y ambos controles obligatorios. La adopción establece el procedimiento de evaluación, sin acreditar cumplimiento general.

## Antecedente de 0.2.0

**Adopción institucional · 11 de diciembre de 2026 (Cancún).** Sistemas aprobó Tecplayacar Webapp Standards **0.2.0** como referencia para las siguientes implementaciones de Indicadores Academia. El [PR #45](https://github.com/victoryama-wq/indicadores_academia/pull/45) integró en `main` el SHA revisado `95e6626` mediante el merge `c3ac431`. Desde esa integración, [AGENTS.md](../AGENTS.md) rige el inicio, la verificación y el cierre de cada implementación significativa. El [estado actual](ESTADO-ACTUAL.md) conserva la propuesta IMP-2026-12-11-001 y el cierre IMP-2026-12-11-005.

## Referencia y alcance

La versión normativa adoptada en diciembre por el #45 fue **0.2.0**. La base es [`aa81fbd97a833379107087ca81151764bc3c1cf0`](https://github.com/victoryama-wq/tecplayacar-webapp-standards/commit/aa81fbd97a833379107087ca81151764bc3c1cf0). Se seleccionó la revisión documental [`fe1a0f6b9cc0b2feb7e714255b19d3ee1abe5614`](https://github.com/victoryama-wq/tecplayacar-webapp-standards/commit/fe1a0f6b9cc0b2feb7e714255b19d3ee1abe5614). Git confirmó dos commits posteriores a la base, con las guías por etapa y sin diferencias en el documento rector, las reglas, la lista de revisión ni las plantillas. Para cambiar de referencia, Desarrollo compara los dos árboles, señala el efecto en los módulos y propone la actualización en un PR.

GitHub identificó esta aplicación como pública y el repositorio rector como privado. Esta ficha publica decisiones propias del proyecto y enlaces a revisiones fijas. Las instrucciones para trabajar con ellas están en [AGENTS.md](../AGENTS.md). Para el equipo con acceso al rector, las fuentes consultadas son:

- [Documento rector][rector], [adopción por etapa][etapa], [adopción progresiva][progresiva], [caso Indicadores][ejemplo] y [uso con Codex][codex].
- [Continuidad][continuidad], [arquitectura][arquitectura], [seguridad][seguridad] y [pruebas y entrega][entrega].
- [Revisión de módulo][revision], [plantilla de instrucciones][agentes] y [plantilla de registro][registro].

## Evaluación documental de 0.3.0

**Evaluación anterior al #63 · 16 de diciembre de 2026 · IMP-2026-12-16-001.** En ese momento regía **0.2.0**. La [comparación interna](https://github.com/victoryama-wq/tecplayacar-webapp-standards/compare/fe1a0f6b9cc0b2feb7e714255b19d3ee1abe5614...09899b0dbc43a5dd50133fd1cba11a28d8847bac) entre la revisión documental adoptada y el [merge del rector del 15 de diciembre](https://github.com/victoryama-wq/tecplayacar-webapp-standards/commit/09899b0dbc43a5dd50133fd1cba11a28d8847bac) cubre 31 archivos. El árbol de ese merge coincide con el de `cbf5ade`. Son referencias del repositorio privado. La propuesta técnica no modifica las aprobaciones de Indicadores.

La carpeta de estándares pasa de 12 a 19 documentos. Cambian diseño y pantallas/navegación. Se añaden iconografía, diseño visual, tipografía, adaptación, movimiento, avisos y visualización de datos. Las normas de accesibilidad, formularios/tablas y diálogos existentes se conservan. Los criterios transversales nuevos amplían su comprobación por vista. También cambian el rector, las guías de adopción y las plantillas. Se incorpora una decisión sobre iconografía, un catálogo de acciones y una [lista visual por vista](https://github.com/victoryama-wq/tecplayacar-webapp-standards/blob/09899b0dbc43a5dd50133fd1cba11a28d8847bac/checklists/visual-review.md). No se sustituyen la auditoría, los identificadores S01–S12 ni sus resultados históricos.

| Tema | Aplicación propuesta en Indicadores y evidencia que faltaría |
|---|---|
| Familia e intención | [UiIcon](../src/app/shared/ui-icon/ui-icon.ts) ya ofrece 13 trazados locales con MatIcon, color heredado, trazo 1,8 y SVG sin foco oculto al lector. Conservarlos como primera opción. Documentar equivalencias por intención, por ejemplo `menu` para abrir navegación y `history` para consultar historial. Revisar usos múltiples de `people` y `settings` junto con su etiqueta. Lucide es una recomendación para proyectos nuevos. Cualquier cambio exigiría revisar licencias, avisos, peso y autorización. |
| Navegación | El [menú](../src/app/app.html) usa destinos activos y un botón móvil con estado expandido. Comprobar símbolo útil visible por ruta, pestaña, panel, diálogo, ingreso, error y vacío cuando el menú quede oculto. Registrar una excepción motivada si no aporta claridad. Mantener enlaces para destinos, botones para acciones y estado actual o expandido verificable. |
| Acciones y accesibilidad | Preservar verbo visible y objeto en la acción principal y en transferencias, bajas y cierre de ciclo. Explicar consecuencias antes de confirmar. Un símbolo sin texto solo se consideraría para acciones claras, frecuentes y reversibles con nombre contextual por registro y ayuda al foco y puntero, descartable con Escape. Conservar texto si el tacto o el contexto lo requieren. Verificar nombre con texto visible, alternancia estable, tabulación, activación, cancelación segura y retorno del foco. |
| Formularios y respuesta | En [Ciclos](../src/app/features/admin/cycles/cycles.html) existe un estado general. Verificar el error del periodo en su campo. En [Insumos](../src/app/features/admin/cycle-inputs/cycle-inputs.html) distinguir carga, vacío, sin resultados, éxito y fallo recuperable. Conservar borrador, impedir envíos dobles y anunciar una sola vez. Probar movimiento reducido, foco inmediato y transición de duración cero. |
| Listados y tablas | En [Usuarios y carreras](../src/app/features/admin/directory/directory.html) conservar Editar y el listado aprobado. Comparar dos filas ficticias por nombre accesible y retorno a la correcta. Evaluar agrupación de acciones secundarias sin ocultar las esenciales. Alinear cifras y mantener acciones disponibles en tarjetas móviles. Si hace falta desplazamiento bidimensional, confinarlo a la tabla. |
| Indicadores | En [ReportResults](../src/app/features/reports/report-results/report-results.html) conservar tarjetas, categorías y detalle de M10.2. Identificar unidad, periodo y corte donde correspondan. Mantener separados cero, pendiente e indisponibilidad. Sin foco en tarjetas informativas. Detalle solo con evidencia. Si hubiera gráficas, verificar lectura equivalente sin depender del color o del puntero. |
| Consistencia visual | Revisar escala y fuente alternativa, espaciado, superficies, bordes, foco, acción principal y estados a partir de [los estilos vigentes](../src/styles.scss). Contrastar texto ordinario a 4,5:1, grande a 3:1 y gráficos necesarios a 3:1. Distinguir dibujo de área activa. Medir 24 × 24 px CSS o justificar excepción. Tomar 44 × 44 como preferencia táctil. No imponer una paleta ni fuente nueva. |

**Secuencia para decisión.** En M9, si se autoriza, empezar con el inventario de Ciclos e Insumos y los casos FT01, sin rediseño. Para cada estado registrar ruta, perfil, fuente y corte, acción, símbolo útil o excepción, texto y nombre accesible, versión, navegador, tema, método de entrada, captura ficticia y resultado. Verificar 320, 375, 768 y 1440 px, ampliación al 200 %, texto largo, teclado y tacto. Comprobar con lector los anuncios pertinentes. Registrar por separado lo no probado. Las capturas y axe por sí solos no acreditan la interacción.

Sistemas puede solicitar después un piloto independiente con comparativa antes y después. Ante cambios transversales repetir al menos formulario, listado y diálogo, respetando las [aprobaciones previas](#referencias-aprobadas). Obtener el visto bueno del área correspondiente antes de alterar una vista. Solo un dictamen expreso de adopción justificaría actualizar la referencia fija, las instrucciones y la matriz prospectiva en otra entrega.

## Dónde trabajar y dónde registrar el resultado

| Necesidad | Fuente del proyecto |
|---|---|
| Entrar al proyecto, instalar y ejecutar | [README](../README.md) |
| Trabajar, probar y retomar una entrega | [AGENTS.md](../AGENTS.md) |
| Encontrar el último resultado y la siguiente acción | Encabezado del [estado actual](ESTADO-ACTUAL.md) |
| Rastrear una decisión, una implementación o una rectificación | Entradas fechadas en ese mismo archivo, de más reciente a más antigua |
| Saber qué edición del estándar aplica y cómo se evaluará un módulo | Esta ficha |
| Consultar contratos por módulo | [Directorio](DIRECTORIO.md), [ámbitos](PERFILES-AMBITOS.md), [cortes](CORTES-ACADEMICOS.md) y [ciclos](CICLOS-RESGUARDO.md) |
| Reproducir pruebas o recuperar una publicación | [Validación Linux](VALIDACION-LINUX.md), [CI](../.github/workflows/ci.yml) y [procedimiento Firebase](VISTA-FIREBASE.md) |

## Referencias aprobadas

| Área y fecha | Alcance que se conserva | Evidencia funcional y visual |
|---|---|---|
| Coordinación Académica, 30 de noviembre de 2026 | Inicio, Grupos y asignaturas, Seguimiento docente y Reportes con datos simulados. | [Registro de aceptación y recorrido](https://github.com/victoryama-wq/indicadores_academia/blob/8a2bda61e196e51301e3d88cab492cc9f20e4459/docs/ESTADO-ACTUAL.md#L524) · [Referencia de Reportes](evidencia-reportes-27-2/aprobada-simulada-1440.png) |
| Coordinación Académica, 8 de diciembre de 2026 | Filtros institucionales y navegabilidad de las cuatro vistas publicadas. | [Cierre y alcance](https://github.com/victoryama-wq/indicadores_academia/blob/8a2bda61e196e51301e3d88cab492cc9f20e4459/docs/ESTADO-ACTUAL.md#L221) · [Paneles por vista, fuente y ancho](evidencia-filtros-institucionales/README.md) |
| Sistemas, PR #44 | Localización y edición de fichas, relevo de LAF, recarga del catálogo, historial, equivalencia de claves y permisos en el directorio. | [Revisión funcional y SHA][pr44] · [Capturas de datos ficticios][capturas44] |

Cada intervención conserva las vistas, estructuras, indicadores, filtros, tablas, jerarquías de información y recorridos comprendidos en su aprobación. Un cambio sustancial requiere justificación, comparación antes y después y visto bueno de Coordinación Académica o Sistemas conforme al alcance. Una validación técnica del lector de Moodle acredita únicamente la cobertura probada.

## Arquitectura y controles que se conservan

Versiones comprobadas en `e217fca` y conservadas al integrar el #44 en `a2a6d9c`, contrastadas con los [paquetes de aplicación](../package.json), su [lockfile](../package-lock.json), los [paquetes de Functions](../preview/functions/package.json), su [lockfile](../preview/functions/package-lock.json) y el [workflow](../.github/workflows/ci.yml).

| Capa | Implementación y comprobación |
|---|---|
| Aplicación | Angular Core 21.2.26, CLI 21.2.29, Material/CDK 21.2.14, TypeScript 5.9.3, RxJS 7.8.2 y Tailwind CSS 4.3.5. Rutas por funcionalidad, componentes standalone, signals y estilos institucionales. |
| Herramientas | Node 24.14.1 en CI Angular, npm 11.11.0 declarado, Vitest 4.1.12 y Playwright 1.65.0 con Edge. Instalación desde lockfiles mediante `npm ci`. |
| Límite de confianza | Hosting sirve el ingreso y reescribe las rutas privadas a la función HTTPS `vistaAcademia`. El portal usa Google Workspace mediante Firebase Auth Web 13.4.0. Functions usa Node 22, Firebase Admin 13.10.0 y Firebase Functions 7.4.0. La API verifica sesión, perfil, ámbito y vigencias antes de entregar datos o aceptar una operación. Firestore conserva el directorio y los cortes. [Rutas de Hosting](../firebase.json) · [Ingreso](../preview/public/ingreso.js) · [Permisos](PERFILES-AMBITOS.md). |
| Entrega | Para PR a main se ejecutan Validación Angular y E2E Edge. Desde el 14 de diciembre de 2026 el ruleset activo exige Validación Angular y E2E Edge de GitHub Actions. [Verificación de QA03](evidencia-m4/README.md#protección-de-main). Se conservan ambos trabajos, las compilaciones demo y privada, las identidades ficticias y el emulador. [Protección de main](https://github.com/victoryama-wq/indicadores_academia/rules/26983172). |

**Desarrollo** comprueba los contratos y permisos efectivos, revisa el diferencial y adjunta resultados atribuibles al SHA. Para cada cambio selecciona pruebas positivas, negativas y de recuperación pertinentes. Usa evidencias ficticias en el repositorio público. Si propone una biblioteca o una excepción, registra necesidad, versión, compatibilidad, licencia, riesgo, responsable y condición de revisión.

**Sistemas** confirma la correspondencia entre responsable, cuenta institucional, ámbito y vigencia, revisa el recorrido operativo y autoriza por separado las acciones de producción. Las asignaciones, los archivos oficiales y las credenciales se gestionan por canal privado. Las decisiones sobre filtros y navegación ya aprobadas por Coordinación se conservan.

## Primera evaluación técnica · Usuarios y carreras

Corte del 11 de diciembre sobre el [PR #44 a `45eac3f`][pr44]. **Cumple** se limita al caso, SHA y entorno de la fila. **Pendiente** identifica la evidencia que falta. **No aplica** requiere una razón ligada al recorrido. La evaluación usa la [ejecución previa de CI][ci44], el [procedimiento de esa revisión][guia44], las [pruebas en Edge][edge44] y las [pruebas de catálogo y Firestore][catalogo44]. Los recorridos del rediseño usan datos ficticios y Firestore emulado.

| Criterio | Resultado | Evidencia o comprobación pendiente |
|---|---|---|
| Localizar, editar y volver con búsqueda y foco | Cumple | Edge abre la ruta de Sistemas, filtra por correo y por LAF, cancela o guarda la ficha y comprueba el foco y la búsqueda. |
| Carga, error recuperable, vacío, búsqueda sin resultados y éxito | Cumple | Edge retiene la primera lectura, devuelve 503 y reintenta. Distingue directorio vacío de búsqueda sin coincidencias y comprueba el resultado de la confirmación. |
| Formularios y confirmación de operaciones | Cumple | Alta sin carreras, selección de cuenta, cancelación de la importación, revisión de origen/destino y confirmación de transferencia. La prueba comprueba listado, historial y acceso de ambas sesiones. |
| Presentación, teclado y adaptación | Cumple | Recorridos de 1440, 375 y 320 px, acciones con Enter y retorno de foco. Axe sobre listado y vista previa. [Capturas de esa revisión][capturas44]. |
| Accesibilidad del recorrido completo | Pendiente | Desarrollo debe comprobar ampliación, anuncio de errores y lectura de las confirmaciones con tecnología de asistencia. Las capturas y axe cubren estados concretos. |
| Foco contenido en diálogo modal | No aplica | La ficha y la revisión del archivo son vistas dentro del módulo. Se evalúa el traslado y retorno de foco al cambiar de vista. |
| Selección de ciclo y respuestas obsoletas | Cumple | El editor invalida la lectura anterior y solo acepta la respuesta vigente. La regresión invierte el orden de las respuestas y comprueba ciclo, versión y revisión al confirmar. [Corrección integrada y pruebas](https://github.com/victoryama-wq/indicadores_academia/pull/41). |
| Validación e idempotencia del catálogo | Cumple | El lector prueba BOM, comillas, filas contradictorias y 36 claves ficticias. Cancelar deja el catálogo intacto. Una recarga idéntica conserva asignaciones y movimientos. |
| Equivalencia de clave y límites de acceso | Cumple | Se conserva COMPUB en Saeko, se vincula CONPUB en SPAI, se abre el curso 704 y se deniegan 705 y 706 por carrera o modalidad. Desarrollo publicó la evidencia y resolvió el [hilo de revisión][hilo44] tras el visto bueno de Sistemas. |
| Transferencia, vigencias y revocación | Cumple | Relevo de LAF, recarga del CSV anterior y revisión del historial. Una sesión pierde el ámbito y la otra lo obtiene en la siguiente consulta. El listado distingue vigencia futura, vencida y actual con fecha de Cancún controlada. |
| Ediciones concurrentes y confirmaciones antiguas | Cumple | Un cambio del directorio invalida la vista previa en otra pestaña. La prueba observa el rechazo y comprueba la titularidad después de una nueva lectura. |
| Carga de datos y presupuesto | Pendiente | El contrato limita archivo y transacción. La muestra de 36 claves acredita el recorrido. Falta medir tiempos y lecturas con volumen representativo. El build privado registró 14,23 kB sobre el aviso inicial de 500 kB; el umbral de error es 1 MB. [Presupuestos](../angular.json). |
| Evidencia reproducible | Cumple | La CI del #44 aprobó las pruebas unitarias, compilaciones, Edge y Firestore emulado en su SHA. En el PR están versionados la muestra, las capturas y los comandos de reproducción. |

## Excepciones y siguientes decisiones

| Decisión para esta etapa | Medida y condición para revisarla |
|---|---|
| Usar un solo archivo para estado e historial | Desarrollo mantiene el estado arriba y conserva entradas fechadas con identificadores estables. Revisar el mapeo si deja de ser posible encontrar un hito desde el README. |
| Mantener Hosting → Functions, autenticación y componentes existentes | Las reglas se aplican al módulo que cambie. Para proponer otra arquitectura, App Hosting o nuevas dependencias se requiere un problema demostrado y una evaluación de compatibilidad, seguridad, licencia y recuperación. |
| Mantener el aviso de tamaño con sus umbrales actuales | Desarrollo registra el tamaño al modificar el módulo y compara los artefactos de ambas compilaciones. Priorizar la reducción de carga si crece o afecta la navegación. |

Sistemas dio el visto bueno funcional al SHA `45eac3f` para el relevo de LAF, la recarga de Saeko, el historial, la equivalencia y los permisos. El merge `a2a6d9c` tiene el mismo árbol que ese SHA. La [respuesta técnica][hilo44], las pruebas con datos ficticios y la revisión de Sistemas sustentan el resultado del directorio. El [estado actual](ESTADO-ACTUAL.md) enlaza la CI de integración y las comprobaciones de la entrega documental.

En la siguiente intervención autorizada sobre el directorio, Desarrollo deberá comprobar la ampliación y los anuncios de errores y confirmaciones con tecnología de asistencia. También queda medir tiempos y lecturas con un volumen representativo y comparar el tamaño de la compilación privada con el presupuesto vigente. La matriz identifica qué recorridos y entornos cuentan con evidencia. Los demás módulos se evaluarán al intervenir en ellos.

[rector]: https://github.com/victoryama-wq/tecplayacar-webapp-standards/blob/fe1a0f6b9cc0b2feb7e714255b19d3ee1abe5614/docs/estandar-rector.md
[etapa]: https://github.com/victoryama-wq/tecplayacar-webapp-standards/blob/fe1a0f6b9cc0b2feb7e714255b19d3ee1abe5614/docs/adopcion-por-etapa.md
[progresiva]: https://github.com/victoryama-wq/tecplayacar-webapp-standards/blob/fe1a0f6b9cc0b2feb7e714255b19d3ee1abe5614/docs/adopcion-progresiva.md
[ejemplo]: https://github.com/victoryama-wq/tecplayacar-webapp-standards/blob/fe1a0f6b9cc0b2feb7e714255b19d3ee1abe5614/docs/ejemplo-adopcion-indicadores.md
[codex]: https://github.com/victoryama-wq/tecplayacar-webapp-standards/blob/fe1a0f6b9cc0b2feb7e714255b19d3ee1abe5614/docs/uso-con-codex.md
[continuidad]: https://github.com/victoryama-wq/tecplayacar-webapp-standards/blob/fe1a0f6b9cc0b2feb7e714255b19d3ee1abe5614/standards/project-continuity.md
[arquitectura]: https://github.com/victoryama-wq/tecplayacar-webapp-standards/blob/fe1a0f6b9cc0b2feb7e714255b19d3ee1abe5614/standards/architecture.md
[seguridad]: https://github.com/victoryama-wq/tecplayacar-webapp-standards/blob/fe1a0f6b9cc0b2feb7e714255b19d3ee1abe5614/standards/security.md
[entrega]: https://github.com/victoryama-wq/tecplayacar-webapp-standards/blob/fe1a0f6b9cc0b2feb7e714255b19d3ee1abe5614/standards/testing-and-delivery.md
[revision]: https://github.com/victoryama-wq/tecplayacar-webapp-standards/blob/fe1a0f6b9cc0b2feb7e714255b19d3ee1abe5614/checklists/module-review.md
[agentes]: https://github.com/victoryama-wq/tecplayacar-webapp-standards/blob/fe1a0f6b9cc0b2feb7e714255b19d3ee1abe5614/templates/agents-project.md
[registro]: https://github.com/victoryama-wq/tecplayacar-webapp-standards/blob/fe1a0f6b9cc0b2feb7e714255b19d3ee1abe5614/templates/implementation-record.md
[pr44]: https://github.com/victoryama-wq/indicadores_academia/pull/44
[ci44]: https://github.com/victoryama-wq/indicadores_academia/actions/runs/48673636331
[hilo44]: https://github.com/victoryama-wq/indicadores_academia/pull/44#discussion_r4890966955
[capturas44]: https://github.com/victoryama-wq/indicadores_academia/tree/45eac3f9344c40b064b54a410d27cbe250376a69/docs/evidencia-directorio-saeko
[guia44]: https://github.com/victoryama-wq/indicadores_academia/blob/45eac3f9344c40b064b54a410d27cbe250376a69/docs/DIRECTORIO.md
[edge44]: https://github.com/victoryama-wq/indicadores_academia/blob/45eac3f9344c40b064b54a410d27cbe250376a69/preview/functions/saeko-directory.browser.test.mjs
[catalogo44]: https://github.com/victoryama-wq/indicadores_academia/blob/45eac3f9344c40b064b54a410d27cbe250376a69/preview/functions/saeko-catalog.test.mjs
