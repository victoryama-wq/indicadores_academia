# M1 · Reportes operativos antes y después

El 12 de diciembre de 2026, Desarrollo repitió la medición de la [auditoría](../evidencia-auditoria-020/README.md) sobre el merge `c6b01b25688cc2f91aa7c7242945eef65ca8bdce` y sobre la corrección del [PR M1](https://github.com/victoryama-wq/indicadores_academia/pull/48). Se usó el mismo Edge 158.0.4370.61, la vista privada compilada, el gateway real y la semilla ficticia del [cuaderno de la auditoría](../evidencia-auditoria-020/CUADERNO.md). Los tamaños están en píxeles CSS.

| Ancho | Documento antes → después | Selector antes → después | Borde derecho antes → después |
|---:|---:|---:|---:|
| 320 | 399 → 320 | 385 → 292 | 399 → 306 |
| 375 | 399 → 375 | 385 → 347 | 399 → 361 |
| 768 | 768 → 768 | 728 → 728 | 748 → 748 |
| 1024 | 1024 → 1024 | 722 → 722 | 994 → 994 |
| 1440 | 1440 → 1440 | 1138 → 1138 | 1410 → 1410 |

**NV03.** La etiqueta usa CSS Grid. El tamaño mínimo automático de su columna seguía el ancho intrínseco del select, calculado a partir de las opciones. A 320 px, la columna original ocupó 385 px dentro de una etiqueta de 292 px. La columna de Actividad Moodle ahora puede reducirse al espacio disponible. El selector HTML y su desplegable permiten distribuir las opciones largas en varias líneas. La etiqueta, los valores, la selección del curso y la cuadrícula de filtros conservan sus contratos. [Medición anterior](antes.json) · [Medición posterior](despues.json).

| Estado | Antes | Después |
|---|---|---|
| Actividad Moodle a 320 px | [Referencia](antes-320.png) | [Control dentro de la columna](despues-320.png) |
| Actividad Moodle a 375 px | [Referencia](antes-375.png) | [Control dentro de la columna](despues-375.png) |
| Título largo a 320 px | — | [Opciones abiertas](opciones-320.png) y [selección completa](seleccion-320.png) |

**AX03.** En el mismo corte, el botón visible «2» tenía el nombre «Ver las entregas pendientes de Actividad integradora (Tarea)». Ahora tiene el nombre «2 entregas pendientes de Actividad integradora (Tarea)». La cifra visible y el nombre proceden del mismo conteo. La prueba varía los pendientes entre dos, uno y cero. Verifica ambas formas gramaticales, el detalle y su número de entradas, el retorno del foco y el cero como texto sin acción. La comprobación axe sobre el botón pasó de una infracción `label-content-name-mismatch` a cero. [Árbol accesible y resultado antes](antes.json) · [Después](despues.json).

## Repetición

1. Compilar con Node 24.14.1 y `npm run build:vista`. Usar Node 22, el gateway y Firestore Emulator 1.22.0 en loopback según la [guía Linux](../VALIDACION-LINUX.md). El [cuaderno](../evidencia-auditoria-020/CUADERNO.md) incluye el gateway y la muestra de seis materias por ciclo. Para la comparación del selector basta iniciar el fixture y abrir una sesión ficticia de Sistemas.
2. Abrir `/reportes?fuente=moodle&periodo=p02` y esperar al botón de categoría con valor 2 y a `document.fonts.ready`. En Edge, fijar una altura de 850 px y recorrer los cinco anchos de la tabla. Centrar verticalmente el select con scroll horizontal en cero. Medir `document.documentElement.scrollWidth`, la columna calculada del label y los rectángulos del select y la etiqueta. Las dos series JSON incluyen los mismos campos. Inspeccionar el nombre accesible y ejecutar axe sobre `#pendientes-tipo-tarea`.
3. Con la vista privada compilada y otra instancia limpia del emulador, ejecutar `node --test preview/functions/academic-cuts.browser.test.mjs` con `FIRESTORE_EMULATOR_HOST` en loopback y Edge instalado como canal msedge. La prueba independiente del ancho usa una actividad con título largo y materia, abre las opciones con Enter y elige con Fin y Enter. Mide las líneas de texto en el desplegable abierto, la contención del control y su altura con la selección. Valida el ID en la URL. La segunda prueba recorre singular, plural y cero sobre el lector ficticio y usa el teclado para abrir y cerrar el detalle. [Pruebas versionadas](../../preview/functions/academic-cuts.browser.test.mjs).
4. Ejecutar `npm run test:vista:ui` para repetir las aserciones existentes de filtros y tarjetas en Edge. La [CI](../../.github/workflows/ci.yml) ejecuta estos recorridos y conserva los resultados de Playwright.

## Resultados y límites

Las dos regresiones nuevas fallaron por separado al ejecutar exactamente las mismas pruebas contra el HTML y SCSS de `c6b01b2`. La primera detectó desbordamiento en reposo a 320 px y la segunda recibió el nombre anterior sin «2». Con la corrección pasó la suite de cortes emulada (6/6), incluidos ambos casos nuevos. También pasaron las 66 unitarias, las compilaciones demo y privada y los 27 casos de la suite Edge de la vista privada, incluidas las aserciones originales de geometría de los filtros. Los avisos de presupuesto inicial siguen en 14,36 y 14,23 kB respectivamente. El [PR](https://github.com/victoryama-wq/indicadores_academia/pull/48/checks) identifica las comprobaciones del SHA enviado.

La línea base corresponde a un corte ficticio, con altura y fuente controladas. Se comprobó el árbol accesible, axe y teclado en Edge. El reconocimiento de voz y otros navegadores quedan pendientes de comprobación directa. En navegadores sin soporte para el desplegable personalizable, el select usa la presentación nativa de la plataforma. La evaluación de los demás requisitos de la auditoría y las decisiones operativas de Sistemas conservan su alcance.
