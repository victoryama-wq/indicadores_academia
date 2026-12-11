# Auditoría técnica integral · Etapa 4.1

**Corte del 11 de diciembre de 2026, Cancún.** Sistemas puede tomar como referencia de revisión las cuatro vistas, el relevo de carreras y la recuperación de cortes en el código integrado. Las primeras correcciones propuestas afectan el acceso al detalle de Reportes a ancho reducido y la comunicación accesible de acciones y resultados. Los datos de laboratorio también justifican separar el coste de abrir el directorio del coste de leer su historial y toda la cobertura SPAI. [Matriz por requisito](MATRIZ-CUMPLIMIENTO-020.md) · [Inventario de recorridos](INVENTARIO-COMPONENTES.md) · [Entregas propuestas](PLAN-MEJORA-TECNICA.md)

## Alcance y procedencia

| Fuente | Verificación y alcance |
|---|---|
| Aplicación pública | Al inicio, copia principal limpia en `main`, mismo SHA remoto tras fetch, cero PR abiertos. El worktree independiente parte de [59f4fa8](https://github.com/victoryama-wq/indicadores_academia/commit/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5). El [recibo del #46](https://github.com/victoryama-wq/indicadores_academia/pull/46#issuecomment-7630065083) acredita la igualdad de árbol con la punta autorizada `10cb925` y el cierre documental. [CI del merge](https://github.com/victoryama-wq/indicadores_academia/actions/runs/48842300974). |
| Norma adoptada | [Base 0.2.0](https://github.com/victoryama-wq/tecplayacar-webapp-standards/commit/aa81fbd97a833379107087ca81151764bc3c1cf0) → [revisión documental](https://github.com/victoryama-wq/tecplayacar-webapp-standards/commit/fe1a0f6b9cc0b2feb7e714255b19d3ee1abe5614). Dos commits de distancia. El diff del rector y los doce archivos de estándares está vacío. Los enlaces normativos de la matriz requieren acceso al rector. La [ficha](ADOPCION-ESTANDAR.md) conserva la decisión y excepciones. |
| Laboratorio | Ubuntu 26.04.1 LTS, Intel i5-1340P, Node 24.14.1 para Angular y 22.23.5 para Functions, lockfiles del SHA base, Microsoft Edge 158.0.4370.61, Java 21 y Firestore Emulator 1.22.0. Servidores en loopback, SDK Admin contra proyecto demo, reloj institucional controlado y lector Moodle ficticio. [Método, archivos de medición y capturas](evidencia-auditoria-020/README.md). |
| Producción | Evidencia histórica del SHA `64a9b55`, HTTPS `vistaacademia-00015-wal` y Hosting `5fdf6f595b340850`. El rediseño del directorio está integrado en GitHub desde el #44. No se inspeccionaron cuentas, reglas vigentes, tráfico, facturación, archivos ni cortes institucionales durante esta etapa. [Procedimiento y referencias de recuperación](VISTA-FIREBASE.md). |

La [auditoría de preparación del 27-2](AUDITORIA-PREPARACION-27-2.md) conserva el dictamen operativo de su fecha. Aquí se evalúa el software del SHA base. El laboratorio usó asignaciones sintéticas, la muestra pública y cursos generados. Los resultados de población y oferta oficial requieren los archivos del 30 de diciembre y el cruce y verificación del 4 de enero.

## Arquitectura observada

```mermaid
flowchart TD
    B[Navegador] --> H[Firebase Hosting]
    H --> P[Portal estático]
    P --> G[Google mediante Firebase Auth]
    P -->|sesión| F[Función HTTPS vistaAcademia]
    H -->|rewrite de rutas privadas| F
    F -->|Angular privado y perfil| A[Shell, router y contexto URL]
    A --> V[Cuatro vistas y módulos de Sistemas]
    V --> S[Stores, selectores y componentes compartidos]
    V -->|directorio, ciclo y cruce| F
    S -->|corte y reportes| F
    F --> D[Directorio y ámbito por consulta]
    F --> C[Ciclos, cruces y cortes versionados]
    D --> DB[(Firestore)]
    C --> DB
    C --> M[Adaptador de lectura Moodle]
    L[Angular demo local] --> Q[QueryStore, datos ficticios e insumos en navegador]
    Q --> S
```

Los guardias de Angular controlan el recorrido. La función valida la sesión y calcula el ámbito antes de devolver datos. El cliente utiliza filtros y un identificador de corte para construir vistas de una lectura autorizada. La demo y el piloto local tienen puntos de entrada propios. Algunos módulos puros de normalización y lectura se importan desde la carpeta de Functions tanto en Angular como en el servidor. Esta reutilización evita divergencias de negocio, pero mover esos archivos afecta a dos compilaciones. [Entrada](../src/main.ts) · [Rutas](../src/app/app.routes.ts) · [Ámbitos](../preview/functions/access.mjs) · [Almacén de cortes](../src/app/core/institutional/cycle-cut-store.ts)

### Oportunidad acotada para el directorio

```mermaid
flowchart LR
    UI[Lista, búsqueda y ficha] --> Q[Consulta de usuarios y carreras]
    HI[Pestaña Historial] --> H[Historial paginado]
    CA[Pestaña Carreras] --> V[Cobertura del ciclo y versión]
    Q --> F[Gateway con autorización de Sistemas]
    H --> F
    V --> F
    F --> DB[(Mismo Firestore)]
    WR[Transferencia, baja e importación] --> T[Transacciones con revisión y auditoría]
    T --> DB
```

Es una propuesta para comparar contra los 161 documentos observados por lectura de repositorios en el escenario ampliado. Antes de dividir la consulta hay que demostrar que búsqueda, estados efectivos, previsualización y rechazo de ediciones obsoletas conservan su contrato. La decisión depende del coste medido y de la frecuencia de uso. [Plan, entrega M4](PLAN-MEJORA-TECNICA.md)

## Hallazgos en los doce estándares

| Área | Resultado que afecta la decisión |
|---|---|
| Arquitectura | 30 declaraciones de componentes y 30 estrategias OnPush. Rutas por funcionalidad y carga diferida. Hay ocho servicios inyectables. `CycleAcademics` reúne navegación, agregación, filtros y detalle de cuatro vistas en 499 líneas TypeScript, y `Reports` ocupa 413. Priorizar pruebas por recorrido antes de extraer responsabilidades. [Inventario](INVENTARIO-COMPONENTES.md) |
| Diseño | Inter local, iconografía SVG propia, escala tipográfica fluida, colores institucionales, foco visible, tema y controles Material con utilidades Tailwind. Directorio redefine botones, bordes, etiquetas de tabla y el punto de cambio a tarjetas a 680 px. La tabla académica usa 639 px. Los paneles globales fijan radios de 12 px y sombra ligera, con otros valores locales para tarjetas y controles. Conservar diferencias funcionales y comparar estados antes de compartir estilos. [Tema](../src/styles.scss) · [Tabla académica](../src/app/shared/_report-table.scss) · [Directorio](../src/app/features/admin/directory/directory.scss) |
| Pantallas | Hay rutas de acceso directo con filtros y corte en URL, regreso al listado y recuperación del foco. Las secciones futuras y la falta de evidencia tienen tratamientos explícitos. En Reportes, con actividad ficticia, el documento mide 399 px tanto a 320 como a 375 px. La medición se repite con el menú abierto y cerrado. El elemento que rebasa el borde es un select. [Geometría](evidencia-auditoria-020/ampliacion.json) |
| Diálogos y paneles | Un diálogo Material de previsualización, menú lateral con trampa de foco, desplegables Material y nativos, detalles académicos y confirmaciones en página. Escape devuelve el foco desde el diálogo y cerrar el menú lo devuelve al activador. La edición y el relevo requieren consultar varias asignaciones y conservar la búsqueda. [Mapa de interacciones](INVENTARIO-COMPONENTES.md) |
| Formularios y tablas | El directorio diferencia error, carga, vacío y búsqueda sin coincidencias. Mantiene revisiones al escribir. La ficha usa signals y ngModel, con error general de servidor. El intento de guardar correo vacío presenta el mensaje, pero no se identifica en el campo mediante aria-invalid o aria-describedby. El listado del directorio obtiene el conjunto antes de filtrar. [Ficha](../src/app/features/admin/directory/directory.html) · [Prueba del recorrido](../preview/functions/saeko-directory.browser.test.mjs) |
| Accesibilidad | En Edge se comprobó el retorno de foco del editor y un error de correo a zoom nativo 200 % (720 px CSS disponibles y ocupados). El árbol expone un status polite. Orca distinguió el botón de confirmar, con evidencia limitada para el anuncio del resultado. En Reportes axe detectó que el nombre accesible omite el número visible del botón de pendientes. [Resultados y límites del lector](evidencia-auditoria-020/README.md) |
| Reactividad | QueryStore cancela la consulta anterior con switchMap. El store de cortes usa resource y AbortSignal. El directorio descarta respuestas y errores fuera de orden por identidad de lectura. Signals, computed y control de revisión cubren responsabilidades distintas. En Ciclos se reprodujo la excepción: un error tardío contradice la segunda lectura correcta. [Respuestas controladas](evidencia-auditoria-020/escenarios.json). [QueryStore](../src/app/core/query-store.ts) · [Directorio](../src/app/features/admin/directory/directory.ts) |
| Rendimiento | Ambas compilaciones exceden el aviso inicial. En el escenario de 50 fichas y 450 imparticiones, el listado leyó la colección de personas, carreras, historia reciente y las páginas del insumo para cobertura. El filtro local sigue siendo rápido en esta muestra. La sesión, la región y la concurrencia institucional pueden cambiar los tiempos. [Mediciones](#mediciones-reproducibles) |
| Firebase | El rewrite dirige el tráfico privado a la función HTTPS. Las lecturas guardadas usan fragmentos y manifiestos en Firestore. El cruce y el directorio usan transacciones con revisión. El trabajador está en fuentes y se excluye del paquete HTTPS de publicación. Las pruebas emuladas con Admin evalúan lógica del servidor. Las garantías de reglas de cliente, índices, latencia de región y costes vigentes requieren evidencia independiente. [Configuración](../firebase.json) · [Cortes](CORTES-ACADEMICOS.md) · [Ciclos](CICLOS-RESGUARDO.md) |
| Seguridad | Google institucional, sesión verificada en servidor, comprobación de origen para mutaciones, recomprobación de ámbito y vigencias, límites de carga y revisión transaccional. Se evaluó el diseño y las pruebas positivas y negativas con identidades ficticias. Las pruebas de caja de aplicación no certifican configuración operativa de IAM ni Secrets. [Perfiles](PERFILES-AMBITOS.md) · [Pruebas de gateway](../preview/functions/gateway.test.mjs) |
| Pruebas y entrega | Dos trabajos de CI con Node fijado para Angular y major 22 para Functions. Instalaciones por lockfile, emulator JAR con SHA-256 y acciones de GitHub por commit. El ruleset consultado exige Angular. En el #45 Edge midió seis posiciones para cinco columnas a 1440 px y cuatro filas adicionales a 375 px. Pasó al reintentar el mismo SHA. La causa sigue abierta. [Fallo histórico](https://github.com/victoryama-wq/indicadores_academia/actions/runs/48796914800/job/150024381474) · [Reintento](https://github.com/victoryama-wq/indicadores_academia/actions/runs/48796914800/job/150028202291) |
| Continuidad | El recibo del #46 cierra el hito documental. El nuevo registro enlaza esta línea base, sus límites y el responsable del siguiente paso. La auditoría propone intervenciones independientes para revisión. [Estado vigente](ESTADO-ACTUAL.md) · [Adopción](ADOPCION-ESTANDAR.md) |

## Mediciones reproducibles

Compilación de producción con stats y los dos lockfiles del mismo SHA. Tamaños en kB decimales de Angular CLI. Los tamaños de transferencia son estimaciones del compilador.

| Artefacto | Inicial bruto | Transferencia estimada | Aviso / error | Exceso del aviso |
|---|---:|---:|---:|---:|
| Demo | 514,36 | 135,59 | 500 kB / 1 MB | 14,36 |
| Privado | 514,23 | 135,51 | 500 kB / 1 MB | 14,23 |

En el privado predominan los chunks iniciales de 214,33 kB (Angular Core) y 123,97 kB (router/common), 38,38 kB con Material y 34,41 kB de estilos. Entre las cargas diferidas figuran el detalle de actividad (85,37 kB), Reportes (66,29 kB), directorio (32,88 kB) y ciclos (9,41 kB). Hay cuatro pesos de Inter en WOFF y WOFF2 como alternativas, además de favicon. Conviene perfilar qué importa el shell y qué recursos descarga Edge por recorrido. Cambiar el presupuesto ocultaría la diferencia sin reducir el trabajo inicial. [Configuración de presupuestos](../angular.json) · [Tema y fuentes](../src/styles.scss)

| Recorrido sobre el mismo equipo | Base, 2 fichas y 6 imparticiones | Ampliado, 50 fichas y 450 imparticiones |
|---|---:|---:|
| Claves de carrera / movimientos de historial | 36 / 2 | 36 / 50 |
| Documentos devueltos a list y programs (consultas + transacción) | 40 + 3 | 136 + 25 |
| Escrituras durante esa lectura | 0 | 0 |
| Respuesta JSON del GET de Sistemas | 12 638 B | 31 376 B |
| HTTP, mediana / p95, 12 consultas calientes | 27,53 / 30,40 ms | 33,22 / 37,63 ms |
| Recargar hasta que estén las filas, mediana de 5 | 129,37 ms | 132,07 ms |
| Filtrar y esperar dos fotogramas, mediana de 5 | 15,50 ms | 14,00 ms |

El cruce vinculó 450 de 450 filas en 48,80 ms, con una llamada al catálogo en memoria, tres documentos de lectura transaccional y 50 operaciones de escritura (48 set y dos update). Esto mide la vinculación de oferta. La extracción completa de actividades, entregas y notas de 450 cursos tiene otro patrón de consultas. La concurrencia del lector de cursos en el navegador queda limitada a tres. La recuperación de un corte usa manifiesto y páginas por curso y evita volver a Moodle. Medir el coste de esa recuperación a escala requiere cursos con actividades y varias páginas. [Datos crudos](evidencia-auditoria-020/volumen.json) · [Implementación de lectura](../src/app/core/institutional/cycle-cut-store.ts)

CDP registró entre 10,5 y 29,9 MB decimales de heap JS usado en el renderizador. Las muestras incluyen recolección de basura y recargas en una pestaña. Se conservaron las series para repetirlas bajo condiciones similares. No hay observación de usuarios reales, red móvil, arranque frío de Functions, factura ni percentiles de campo LCP, INP o CLS. La latencia HTTP local y los fotogramas del filtro describen únicamente este laboratorio.

## Decisión propuesta

Atender primero el control numérico y el reflujo de Reportes, y verificar el anuncio operativo de error y éxito del directorio. Conservar el diseño aprobado, el conteo y los vínculos a detalle. Después, caracterizar la geometría intermitente y el coste de consultas y carga inicial. El [plan](PLAN-MEJORA-TECNICA.md) fija responsables, dependencias y evidencia de aceptación. No se identificó un P0 comprobado en el alcance observado. La evaluación operativa del 27-2 y cualquier cambio productivo siguen sujetos a Sistemas.
