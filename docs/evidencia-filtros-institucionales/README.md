# Comparación de los filtros institucionales

Las capturas proceden de la compilación privada en Microsoft Edge con la identidad simulada de Sistemas. La primera columna muestra la vista de Datos simulados del 27-1. Las otras dos muestran el mismo módulo con el 27-2 vacío y con el cruce de prueba completo. Cada imagen se puede ampliar.

## Inicio

| Ancho | Referencia aprobada | 27-2 pendiente de insumos | 27-2 con cruce ficticio |
|---|---|---|---|
| 1440 px | [![Inicio, referencia, 1440 px](inicio-referencia-1440.png)](inicio-referencia-1440.png) | [![Inicio, empty, 1440 px](inicio-empty-1440.png)](inicio-empty-1440.png) | [![Inicio, complete, 1440 px](inicio-complete-1440.png)](inicio-complete-1440.png) |
| 375 px | [![Inicio, referencia, 375 px](inicio-referencia-375.png)](inicio-referencia-375.png) | [![Inicio, empty, 375 px](inicio-empty-375.png)](inicio-empty-375.png) | [![Inicio, complete, 375 px](inicio-complete-375.png)](inicio-complete-375.png) |
| 320 px | [![Inicio, referencia, 320 px](inicio-referencia-320.png)](inicio-referencia-320.png) | [![Inicio, empty, 320 px](inicio-empty-320.png)](inicio-empty-320.png) | [![Inicio, complete, 320 px](inicio-complete-320.png)](inicio-complete-320.png) |

## Grupos y asignaturas

| Ancho | Referencia aprobada | 27-2 pendiente de insumos | 27-2 con cruce ficticio |
|---|---|---|---|
| 1440 px | [![Grupos y asignaturas, referencia, 1440 px](grupos-referencia-1440.png)](grupos-referencia-1440.png) | [![Grupos y asignaturas, empty, 1440 px](grupos-empty-1440.png)](grupos-empty-1440.png) | [![Grupos y asignaturas, complete, 1440 px](grupos-complete-1440.png)](grupos-complete-1440.png) |
| 375 px | [![Grupos y asignaturas, referencia, 375 px](grupos-referencia-375.png)](grupos-referencia-375.png) | [![Grupos y asignaturas, empty, 375 px](grupos-empty-375.png)](grupos-empty-375.png) | [![Grupos y asignaturas, complete, 375 px](grupos-complete-375.png)](grupos-complete-375.png) |
| 320 px | [![Grupos y asignaturas, referencia, 320 px](grupos-referencia-320.png)](grupos-referencia-320.png) | [![Grupos y asignaturas, empty, 320 px](grupos-empty-320.png)](grupos-empty-320.png) | [![Grupos y asignaturas, complete, 320 px](grupos-complete-320.png)](grupos-complete-320.png) |

## Seguimiento docente

| Ancho | Referencia aprobada | 27-2 pendiente de insumos | 27-2 con cruce ficticio |
|---|---|---|---|
| 1440 px | [![Seguimiento docente, referencia, 1440 px](docentes-referencia-1440.png)](docentes-referencia-1440.png) | [![Seguimiento docente, empty, 1440 px](docentes-empty-1440.png)](docentes-empty-1440.png) | [![Seguimiento docente, complete, 1440 px](docentes-complete-1440.png)](docentes-complete-1440.png) |
| 375 px | [![Seguimiento docente, referencia, 375 px](docentes-referencia-375.png)](docentes-referencia-375.png) | [![Seguimiento docente, empty, 375 px](docentes-empty-375.png)](docentes-empty-375.png) | [![Seguimiento docente, complete, 375 px](docentes-complete-375.png)](docentes-complete-375.png) |
| 320 px | [![Seguimiento docente, referencia, 320 px](docentes-referencia-320.png)](docentes-referencia-320.png) | [![Seguimiento docente, empty, 320 px](docentes-empty-320.png)](docentes-empty-320.png) | [![Seguimiento docente, complete, 320 px](docentes-complete-320.png)](docentes-complete-320.png) |

## Reportes

| Ancho | Referencia aprobada | 27-2 pendiente de insumos | 27-2 con cruce ficticio |
|---|---|---|---|
| 1440 px | [![Reportes, referencia, 1440 px](reportes-referencia-1440.png)](reportes-referencia-1440.png) | [![Reportes, empty, 1440 px](reportes-empty-1440.png)](reportes-empty-1440.png) | [![Reportes, complete, 1440 px](reportes-complete-1440.png)](reportes-complete-1440.png) |
| 375 px | [![Reportes, referencia, 375 px](reportes-referencia-375.png)](reportes-referencia-375.png) | [![Reportes, empty, 375 px](reportes-empty-375.png)](reportes-empty-375.png) | [![Reportes, complete, 375 px](reportes-complete-375.png)](reportes-complete-375.png) |
| 320 px | [![Reportes, referencia, 320 px](reportes-referencia-320.png)](reportes-referencia-320.png) | [![Reportes, empty, 320 px](reportes-empty-320.png)](reportes-empty-320.png) | [![Reportes, complete, 320 px](reportes-complete-320.png)](reportes-complete-320.png) |

## Acciones de fecha en Reportes

Al abrir **Cambiar corte**, las acciones aparecen debajo de los campos principales. Se compara la posición relativa y altura de cada selector antes y después de abrirlas. [1440 px](reportes-fecha-1440.png) · [375 px](reportes-fecha-375.png) · [320 px](reportes-fecha-320.png)

## Recorrido reproducible

Ejecutar `npm run build:vista` y `npm run test:vista:ui` con Edge. La prueba de paneles selecciona la carrera Demo, abre el grupo 27-2 DEMO A, visita Seguimiento docente y regresa. El corte del 4 de enero de 2027 a las 10:00 de Cancún se conserva. La carrera aporta dos estudiantes únicos, dos entregas calificadas y una pendiente (67 %). El grupo queda por confirmar hasta conciliar su población.
