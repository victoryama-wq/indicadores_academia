# M5 · Cuándo medir los filtros de Reportes

El 14 de diciembre de 2026 se reprodujeron dos lecturas prematuras de la misma cuadrícula. En **Reportes → Moodle → insumos pendientes** la prueba abre «Más filtros» para comprobar que los selectores están deshabilitados. Al cerrarlo, el [comparador anterior](https://github.com/victoryama-wq/indicadores_academia/blob/24de7d11e82e31340f883f7effac38b9dbaebdb9/scripts/vista-filtros.mjs#L54-L81) comprobaba que «Restablecer filtros» era visible. Ese botón también es visible con el bloque abierto.

## Antecedentes en GitHub Actions

Ambos primeros intentos usaron Ubuntu 24.04, imagen `20261129.29.1`, Edge 159.0.4402.55 y Node 22.23.5 para la vista privada. El archivo de prueba tenía el mismo objeto Git `e9873d447fe33485681d3846e791fe840761bffa`.

| Intento | Aserción original de Reportes | Qué se pudo recuperar |
|---|---|---|
| [#45 · 11 de diciembre · 1fa9597](https://github.com/victoryama-wq/indicadores_academia/actions/runs/48796914800/job/150024381474) | A 1440 px hubo 6 posiciones X frente a 5. A 375 px se compararon 9 campos contra 5. | Los cinco primeros coincidieron. Los cuatro adicionales medían 305 × 50 px y comenzaban a 366, 428, 490 y 552 px respecto al primer campo. |
| [#49 · 12 de diciembre · b47ad92](https://github.com/victoryama-wq/indicadores_academia/actions/runs/49017713394/job/150771673238) | A 375 px hubo 2 posiciones X frente a 1. | El fallo de columnas interrumpió la comparación de forma. El [segundo intento](https://github.com/victoryama-wq/indicadores_academia/actions/runs/49017713394/job/150774066875) aprobó el mismo SHA. |

Las bitácoras anteriores carecen de las coordenadas absolutas, la muestra y el estado del DOM al fallar la cuenta de columnas. La explicación siguiente reproduce ambas firmas localmente. Es probable que explique esos fallos históricos, pero no se puede reconstruir el instante exacto del runner.

## Experimento de cierre

Base `24de7d1`, compilación privada, gateway local y sesión y lector ficticios de [vista.browser.mjs](../../scripts/vista.browser.mjs). Edge 158.0.4370.61 sin interfaz, Node 22.23.5, altura 900 px. Se aisló el caso `empty` en un banco temporal. Se usaron tres procesos de diez vueltas por ancho y un cuarto de control sin observador. Cada vuelta abrió un contexto nuevo. Se conservó cada primera lectura, incluso si era incorrecta.

1. En el segundo clic de «Más filtros», registrar al final del manejador los campos visibles y sus DOMRect. Observar la mutación de `hidden` en [advanced-fields](../../src/app/shared/context-filters/context-filters.html#L18-L33). Al recibirla, medir tanto la selección guardada como una nueva selección visible.
2. En el punto donde se comparaba la geometría, tomar la primera muestra con `mat-form-field:visible` y `evaluateAll`. Volver a medir al confirmar el cierre y después de `document.fonts.ready` y las animaciones finitas presentes en el panel. Estas lecturas de contraste pertenecen al experimento.
3. Repetir con las mismas sondas y la sincronización de M5. Las sondas añaden trabajo durante el clic. En la primera tanda paralela el control sin observador obtuvo 60 lecturas correctas de 60. Las proporciones bajo instrumentación no estiman la frecuencia en CI.

| Ancho | Antes, cinco correctos | Antes, cuatro adicionales visibles | Antes, cuatro adicionales en cero | Después, cinco correctos |
|---|---:|---:|---:|---:|
| 1440 | 23 | 0 | 7 | 30/30 |
| 375 | 22 | 1 | 7 | 30/30 |
| 320 | 16 | 4 | 10 | 30/30 |

[Series y rectángulos de muestra](geometria.json). En `open` se midió antes de ocultar el bloque. A 375 px se repitieron los cuatro desplazamientos y dimensiones del #45. En `zero` se seleccionaron nueve elementos y al leer sus rectángulos el bloque ya estaba oculto. Los últimos cuatro devolvieron [0, 0, 0, 0]. X = 0 suma una posición a las cinco del escritorio o a la única del móvil. En `five` solo entran los cinco campos principales.

Los cinco rectángulos principales coincidieron en las 180 observaciones con los del cierre y los de la lectura posterior a las animaciones. Las fuentes indicaron `loaded`. Se observaron efectos de pulsación de Material y animaciones de ayudas de campo. El cambio reproducido fue de pertenencia al conjunto visible. La muestra no aporta indicios de un cambio de estilo, un fallo de carga de fuentes o una avería de infraestructura.

## Regresión y diagnóstico futuro

El [recorrido M5](../../scripts/vista-filtros.mjs) exige apertura, cierre mediante `aria-expanded`, bloque oculto y las cinco etiquetas visibles en orden. Conserva la selección completa de campos visibles, redondeo, columnas, primera fila, alturas, forma relativa y comparación al abrir el editor de corte. Sin pausas fijas ni repetición de aserciones geométricas. Como control negativo, en un contexto desechable a 375 px se desplazó el segundo campo 1 px en `empty`. Falló la aserción original de columnas con 2 frente a 1. La traza contiene cinco campos y permite distinguir ese desplazamiento de una selección obsoleta.

Tres ejecuciones completas del comparador con datos ficticios registraron 60 muestras cada una. En cada ancho se midieron Inicio, Grupos y asignaturas, Seguimiento docente y Reportes en referencia simulada, Moodle vacío y Moodle completo, además del editor de corte en ambos estados Moodle. Las 180 mediciones conservaron la [distribución aprobada](../evidencia-filtros-institucionales/README.md). Nueve campos en cuatro columnas y cinco en Reportes a 1440 px, una columna a 375 y 320 px. En 93 muestras había animaciones activas.

Para repetir con las dependencias bloqueadas y Edge instalado, compilar con `npm run build:vista` en Node 24 y ejecutar `npm run test:vista:ui` en Node 22 con las dependencias de Functions instaladas. El [artefacto playwright-edge](../../.github/workflows/ci.yml#L114-L122) conserva siete días los archivos `test-results/filtros/{ancho}.jsonl`. La cabecera identifica navegador y ancho, y en Actions añade SHA ejecutado, ejecución e intento. En eventos de PR el SHA puede ser el merge de prueba. Cada línea siguiente guarda ruta, fuente, muestra, fase, viewport, scroll, documento, fuentes, animaciones, estado avanzado y DOMRect por etiqueta antes de comparar. Si falla el cierre se registra `fallo-cierre`. Ante otra incidencia conservar el primer artefacto y comparar la última muestra con la referencia del mismo ancho y ruta antes de atribuirla al producto.
