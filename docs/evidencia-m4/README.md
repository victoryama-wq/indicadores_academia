# M4 · Directorio y controles de entrega

14 de diciembre de 2026. Base de comparación [929a592](https://github.com/victoryama-wq/indicadores_academia/commit/929a5921d05ffe2c9e300e63cc61ca24d4c0829e). Aceptación del directorio por Sistemas en [#44](https://github.com/victoryama-wq/indicadores_academia/pull/44), recuperación de M2 y [contrato de M8](../DIRECTORIO.md#contrato-probado-en-m8). La [auditoría original](../evidencia-auditoria-020/volumen.json) se conserva.

## Comparación reproducible

[Antes](antes.json) y [después](despues.json). Mismo proceso de emulación local ya iniciado, proyectos demo independientes, Node 22.23.5, gateway real y sesión ficticia de Sistemas. Reloj del directorio fijado al 4 de enero de 2027 a las 23:59:59 de Cancún. Mismo catálogo ficticio de 36 claves. La muestra de 6 imparticiones tiene 2 fichas y 2 movimientos. La de 450 tiene 50 y 50. La comparación válida es dentro de cada muestra. La variación entre muestras incluye más de un factor.

| Imparticiones | GET inicial o primera página | Usuarios | Catálogo | Historia | Cobertura | Total docs | Llamadas SDK | Bytes JSON | Mediana ms | p95 ms |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 6 | Antes · conjunto | 2 | 36 | 2 | 3 | 43 | 6 | 12 638 | 16,65 | 22,15 |
| 6 | Usuarios | 2 | 36 | 0 | 0 | 38 | 2 | 2 906 | 9,41 | 15,04 |
| 6 | Carreras | 0 | 36 | 0 | 2 | 38 | 3 | 9 770 | 10,18 | 13,10 |
| 6 | Historial | 0 | 0 | 2 | 0 | 2 | 1 | 1 806 | 3,75 | 4,54 |
| 450 | Antes · conjunto | 50 | 36 | 50 | 25 | 161 | 6 | 31 376 | 16,66 | 24,33 |
| 450 | Usuarios | 50 | 36 | 0 | 0 | 86 | 2 | 11 681 | 8,48 | 11,04 |
| 450 | Carreras | 0 | 36 | 0 | 2 | 38 | 3 | 9 806 | 8,41 | 10,83 |
| 450 | Historial | 0 | 0 | 21 | 0 | 21 | 1 | 4 221 | 4,40 | 5,21 |

El [instrumento](../../scripts/medir-directorio.mjs) mide cada GET desde el cliente HTTP hasta leer y decodificar el cuerpo, sin renderizado. Se descartan dos calentamientos y se toman 12 lecturas por serie. Mediana de los dos centrales y p95 por rango superior, aquí el máximo. El contador observa lecturas lógicas mediante Query.get, Transaction.get y getAll. Una consulta por colección y tres llamadas de cobertura en la base, incluidas 1 o 23 páginas de 20 filas en una llamada múltiple. Con M4 son dos consultas en Usuarios, una consulta y dos lecturas puntuales en Carreras con resumen y una consulta en Historial. La autenticación y el catálogo de ciclos están simulados. No son RPC físicos ni facturación. La latencia varía con JVM, equipo y concurrencia. Con fechas idénticas el documento de desempate es aleatorio y el tamaño de la primera página de historial puede variar.

Usuarios ahorra 75 documentos y 19 695 bytes en la muestra grande. Se siguen leyendo todas las fichas y la proyección de claves y nombres para búsqueda y edición global. Al abrir las tres pestañas se leen 78 o 145 documentos en sus primeras páginas. Leer todo el historial cuesta más que leer solo la primera página. Antes, cambiar de pestaña reutilizaba la respuesta inicial. El beneficio depende del recorrido. Cada entrada nueva vuelve al servidor. No se conserva una copia de permisos entre pestañas.

### Cómo repetir

En la raíz de la rama, con las dependencias de ambos lockfiles instaladas, usar un emulador vacío y exclusivo en loopback. El script exige loopback, genera proyectos demo aleatorios y solo carga [la muestra ficticia](../../scripts/fixtures/catalogo-saeko-ficticio.csv). Ejecutar en Linux con el JAR verificado por [CI](../../scripts/firestore-ci.sh) y Java 21. En una terminal ejecutar `java -jar "$JAR" --host 127.0.0.1 --port 18494`. En otra usar Node 22.23.5 y el siguiente bloque. No requiere credenciales ni la aplicación desplegada.

```bash
export FIRESTORE_EMULATOR_HOST=127.0.0.1:18494
lab=$(mktemp -d)
git archive 929a592 preview/functions scripts/fixtures | tar -x -C "$lab"
ln -s "$PWD/preview/functions/node_modules" "$lab/preview/functions/node_modules"
cp scripts/medir-directorio.mjs "$lab/scripts/"
(cd "$lab" && node scripts/medir-directorio.mjs --base) > "$lab/antes.json"
node scripts/medir-directorio.mjs > "$lab/despues.json"
```

Detener el emulador al finalizar. El laboratorio añade una ficha incompleta al terminar ambas muestras. La base responde HTTP 503. M4 devuelve HTTP 200, 50 fichas válidas y una incidencia. El estado del documento dañado se conserva.

## Regresiones

- Angular 21 con Node 24.14.1. `npm test` aprobó 79 pruebas y `npm run test:dependencies` cuatro. `npm run build` y `npm run build:vista` terminaron con los avisos conocidos de 514,82 y 514,68 kB frente a 500 kB. Se mantuvieron los presupuestos.
- Node 22 y Firestore local. `node --test preview/functions/{directory,saeko-catalog,cycles,moodle/cycle-batch}.test.mjs` aprobó 15 casos. Se revisaron 105 documentos por colección con empates, rechazos de escritura y acceso, cambios de versión, carga antigua sin resumen y una versión superior al límite del resumen. [Contrato e integridad](../../preview/functions/directory.test.mjs) y [cobertura](../../preview/functions/moodle/cycle-batch.test.mjs).
- Edge 158.0.4370.61 local mediante lanzador externo a Git. `node --test preview/functions/{saeko-directory,academic-cuts,cycles}.browser.test.mjs` aprobó 10 casos contando subpruebas. Con 1440, 375 y 320 px se comprobó la recuperación de M2, teclado y axe del directorio, transferencia LAF, recarga, búsqueda global de una carrera de la segunda página, cancelación con foco, ficha inválida e historial. También se comprobó baja, permisos del corte histórico y carrera COMPUB/CONPUB. [Escritorio](parcial-1440.png) y [móvil](parcial-320.png) usan datos ficticios. No se repitió una evaluación auditiva con Orca.
- `npm run test:vista:ui` aprobó 27 casos contando subpruebas. M5 conservó las aserciones y 60 mediciones a 1440, 375 y 320 px. No se infiere ausencia definitiva de intermitencia. `npm run test:moodle` aprobó 31 pruebas con respuestas ficticias.
- En desarrollo, Edge detectó que el campo de búsqueda recibía la función signal al salir del editor. Se corrigió la lectura del valor y se repitieron los tres anchos. La primera versión de una prueba usaba una API de Promise fuera del objetivo TypeScript del proyecto. Se sustituyó en la prueba sin cambiar la configuración.

## Protección de main

[Comparación de las reglas efectivas](proteccion.json) del [ruleset 26983172](https://github.com/victoryama-wq/indicadores_academia/rules/26983172). Se conservó copia privada del objeto previo. Los dos trabajos de [main](https://github.com/victoryama-wq/indicadores_academia/actions/runs/49329371627) identifican a GitHub Actions con ID 15368. El 14 de diciembre a las 11:02:38 de Cancún, tras volver a cotejar la copia, se añadió E2E Edge a la regla de controles obligatorios. Se leyó el objeto y después `rules/branches/main` mediante la [API de reglas](https://docs.github.com/en/rest/repos/rules). Se comprobó que solo cambió el segundo contexto y la marca temporal. Continúan el ámbito, nombre, integración, política no estricta, parámetros de creación, estado activo y ausencia de excepciones. No se cambiaron workflows ni permisos.
