# Reportes M10.2 · Comparación para aceptación

14 de diciembre de 2026 · [Referencia integrada](https://github.com/victoryama-wq/indicadores_academia/commit/8c3c709dabe2f28ef79dc7212f322d3d993a4101) y candidata de esta rama. Cada par usa la misma ruta y parámetros, sesión ficticia de Sistemas y datos. Solo cambia el puerto de la aplicación. Las fuentes rotuladas «Moodle institucional» usan lectores ficticios. Las fechas de lectura de enero y mayo son sintéticas y distintas del instante local de guardado.

## Qué se conserva

| Fuente | Estudiantes únicos | Calificadas | Pendientes | Avance | Límite |
|---|---:|---:|---:|---:|---|
| Simulación c01 | 62 | 49 | 19 | 72 % | La población sin confirmar mantiene «No calculable». |
| Piloto 27-1 | 20 | 40 | 20 | 67 % | Resumen mixto original. La tarea tiene 0 calificadas y 20 pendientes. Foro aporta 20 notas globales y Examen 20 finales. |
| Operativo 27-2 | 3 | 1 | 2 | 33 % | Dos tareas leídas de tres. Las dos pendientes tienen nota en el libro, una de ellas cero. |
| Operativo 27-3 | 2 | 1 | 1 | 50 % | Corte independiente, misma cobertura por tipo. |

En los 16 pares de resumen se conservaron cifras y orden. En la demo, los cinco pares de JPEG son idénticos byte a byte. En el piloto se separan «Sin entrega» y «Sin evidencia». En operativo se conserva el listado por actividad debajo de las tres categorías. El avance se calcula con el denominador propio de cada fuente. Estas columnas no acreditan equivalencia académica entre fuentes.

## Galería seleccionada

| Fuente | Ancho en px | Referencia | M10.2 |
|---|---:|---|---|
| Simulación | 1440 | [Antes](antes-simulada-1440.jpg) | Misma imagen |
| Simulación | 320 | [Antes](antes-simulada-320.jpg) | Misma imagen |
| Piloto 27-1 | 1440 | [Antes](antes-piloto-1440.jpg) | [Después](despues-piloto-1440.jpg) |
| Piloto 27-1 | 1024 | [Antes](antes-piloto-1024.jpg) | [Después](despues-piloto-1024.jpg) |
| Piloto 27-1 | 320 | [Antes](antes-piloto-320.jpg) | [Después](despues-piloto-320.jpg) |
| Operativo 27-2 | 1440 | [Antes](antes-operativa-1440.jpg) | [Después](despues-operativa-1440.jpg) |
| Operativo 27-2 | 768 | [Antes](antes-operativa-768.jpg) | [Después](despues-operativa-768.jpg) |
| Operativo 27-2 | 320 | [Antes](antes-operativa-320.jpg) | [Después](despues-operativa-320.jpg) |
| Operativo 27-3 | 1440 | [Antes](antes-posterior-1440.jpg) | [Después](despues-posterior-1440.jpg) |
| Pendiente 27-3 | 375 | [Antes](antes-detalle-375.jpg) | [Después](despues-detalle-375.jpg) |
## Cómo comprobarlo

1. Compilar la vista privada con `npm run build:vista` en la referencia y en la candidata. Servir ambos resultados con el gateway en loopback, el mismo proyecto ficticio de Firestore emulado y la misma identidad. Para el piloto usar [reportFixture](../../scripts/fixtures/unit-report-reader.mjs), versión SPAI 1 y lectura fija del 8 de diciembre a las 16:00 UTC.
2. Seguir la [preparación del corte](../../preview/functions/academic-cuts.browser.test.mjs). En cada ciclo usar una impartición ficticia, tarea 70 con una calificada y dos pendientes en p02 o una pendiente en 27-3, actividad 71 de título largo sin cobertura y tarea 72 con lectura vacía. Recuperar los mismos ID en ambas aplicaciones. Al regenerar los datos, sustituir solo los UUID por los de la nueva sesión.
3. Abrir las [rutas registradas](comparacion.json). Medir tras la aparición de las tarjetas, la carga de las fuentes tipográficas y el fin de las animaciones. Usar 1440, 1024, 768, 375 y 320 px de ancho con 900 de alto en las tres fuentes. Añadir 27-3 a 1440 px. Revisar los cinco filtros, desplegar «Más filtros», cambiar el corte y volver a la misma selección. Comprobar los datos del resumen y las columnas en tabla y en móvil.
4. Acceder con Tab y Entrar a la cifra de pendientes. Verificar pares y libro, regresar al control con el mismo corte y filtros. Repetir con calificadas. En el piloto abrir la cifra de Foro o Examen y comprobar el agregado sin lista individual. Revisar Estudiantes y Docentes en las fuentes que las ofrecen. Comprobar que el grupo sin acreditar y el corte inexistente no presentan resultados ajenos.

## Resultado y límites

Edge 158.0.4370.61, idioma es-MX, America/Cancun, vista privada compilada y Firestore local. En 13 comparaciones adicionales a 375 px se conservaron los valores o la ausencia de tarjetas, incluidos las otras dos consultas, estado, grupo, título largo, cero acreditado, lectura no disponible y acceso directo a pendientes de 27-3. El JSON conserva las cabeceras y filas de 1440 px después de comparar su igualdad en los otros anchos por versión.

En las 29 muestras de la candidata, diferencia horizontal de documento de 0 px y sin infracciones detectadas por axe-core 4.14.0 en `app-reports` con etiquetas `wcag2a`, `wcag2aa`, `wcag21aa`, `wcag22aa`. En las seis muestras operativas de referencia, `link-in-text-block` señaló el enlace al corte guardado. M10.2 lo subraya. Los escaneos adicionales se hicieron en el resumen tras el retorno cuando se abrió un detalle. El muestreo no certifica WCAG integral ni la operación en producción.

[Regresiones de filtros, teclado y detalle](../../scripts/vista.browser.mjs) · [Cortes y permisos efectivos](../../preview/functions/academic-cuts.browser.test.mjs) · [Límites por fuente](../INVENTARIO-COMPONENTES.md#m102--presentación-de-las-tres-fuentes).
