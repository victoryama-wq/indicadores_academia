# Matriz de cumplimiento · Tecplayacar Webapp Standards 0.3.0

## Dictamen de laboratorio sobre el localizador · IMP-2026-12-26-002

**Resultado favorable para revisión local de Sistemas.** AR02 y QA01 se acreditan en estos contratos sintéticos. FB03 y SE03 continúan parciales hasta demostrar vigencia, visibilidad, permisos y recuperación con el proveedor autorizado. Sin cambio de criterio curricular ni de FT01. Ninguna conclusión sobre el acceso a un curso institucional.

### Contraste con la candidata publicada

Sobre `3a304fd` se ejecutaron 24 contrastes directos de `twoCourses` con objetos nuevos, dos planes base y ambos órdenes. La autoridad se creó después de cada variante. Se mantuvieron el nivel de maestría, la identidad DI y la referencia curricular del segundo curso al cambiar solo la matrícula. La tabla distingue lecturas simuladas de actividad, pares y configuraciones. Un bloqueo no equivale a cero pares.

| Segundo curso ficticio | Inventario previo | Reporte y configuración en V6 publicada | Resultado local |
|---|---|---|---|
| Fila, DI y matrícula `202.` | Admite | 42 lecturas, 210 pares, 42 configuraciones | Igual, 10 vínculos |
| DI `202` | Descarta | 42 lecturas, 210 pares, 42 configuraciones | 0 lecturas, ambos bloqueados |
| DI `0202.` | Descarta | 42 lecturas, 210 pares, 42 configuraciones | 0 lecturas, ambos bloqueados |
| DI sin campo o vacío | Descarta | 42 lecturas, 210 pares, 42 configuraciones | 0 lecturas, ambos bloqueados |
| Solo matrícula `202` | Admite la oferta antes de recibir matrícula | Rechazo tras 22 lecturas o 1 en orden inverso, 42 configuraciones | 0 lecturas, ambos bloqueados |

**Regresión local.** [Casos de admisión](../src/app/core/reporting/automation-lab.spec.ts) con literal ausente, vacío, sin punto, con cero añadido o sustituido, en cada una de las tres fuentes. Se ensayaron tanto la autoridad inicial conservada como una creada tras el cambio. Se separaron ausencia de matrícula, matrícula incompleta, referencia de matrícula vacía y referencia curricular vacía. Sustituir coherentemente las tres entradas después del sello requiere nueva autoridad. El control positivo con `101.` y `0101.` conserva los dos cursos. Una contradicción aparecida durante la primera lectura detiene el lote tras esa lectura. El histórico sin los dos campos nuevos se recupera con permiso actual y se deniega al retirarlo, sin leer actividades.

Se conservaron las 60 combinaciones de base, orden, mezcla y constancias con 10 vínculos, 210 pares, 42 configuraciones y 21 lecturas por curso. Siguen cubiertos Estatus pendiente, nivel perdido, reutilización entre niveles y cambio de edición. [Inventario y publicación en emulador](../preview/functions/moodle/cycle-batch.test.mjs) y [límites de la comprobación](CORTES-ACADEMICOS.md). El [ensayo de M10.4b](MOODLE-LECTURA-PILOTO.md) es independiente de este dictamen.

## V6 · IMP-2026-12-26-001 · Tecplayacar 0.3.0

| Requisito | Evaluación acotada | Prueba y resultado |
|---|---|---|
| AR02, QA01 · selección y población | Cumple en laboratorio | [Regresiones](../src/app/core/reporting/automation-lab.spec.ts). En `6711295`, 21 pruebas nuevas fallaron con 124 controles verdes. Con referencia perdida y regla anterior se observaron 21 lecturas, 126 pares y 21 configuraciones presentados tras descartar el segundo curso. Sin nivel, el ejemplo antiguo permitió 21 lecturas y 63 pares. Ahora ambos lotes se rechazan con cero lecturas y sin subtotal. El histórico legítimo sigue disponible con permiso actual. |
| QA01 · paridad | Cumple en laboratorio | Dos órdenes × dos bases × tres variantes de mezcla × cinco constancias. Las 60 combinaciones mantienen 10 vínculos, 210 pares y 42 configuraciones. El curso válido aislado conserva 126 pares. El Estatus prevalece sobre el conteo de unidades y los usos entre niveles requieren resolución específica. |
| FT01 · filtros | Cumplimiento parcial | [Modelo](../src/app/core/institutional/cycle-cut.spec.ts) y [Edge](../preview/functions/academic-cuts.browser.test.mjs). Enlaces ajenos, navegación atrás, edición retirada y reapertura con permiso vigente. Sin opciones fabricadas ni detalle ampliado. Sin cambios a iconografía o disposición. No se repitió una evaluación integral con tecnología de asistencia. |
| FB03, SE03 · integridad y acceso | Cumplimiento parcial | [Emulador](../preview/functions/moodle/cycle-batch.test.mjs). Solo dos búsquedas de nueve ofertas sintéticas, ninguna a las descartadas. El cambio de Estatus invalida la edición en caché y la publicación pendiente. Se conserva el corte previo, con denegación de detalle sin permiso y sin nuevas lecturas externas. Falta acreditar el proveedor institucional, permisos, vigencia y coste a escala. |

No se extrapolan los ensayos a producción. Los recuentos, referencias y resoluciones por oferta del dictamen curricular quedan fuera del repositorio.

## Matrícula DI · IMP-2026-12-23-001

**0.3.0 · laboratorio, 23 de diciembre.** AR02 y QA01 comprobados para el [contrato de laboratorio](INVENTARIO-COMPONENTES.md#matrícula-completa-en-cursos-di--imp-2026-12-23-001) y estas regresiones. FT01, FB03 y SE03 continúan parciales. Faltan la comprobación institucional de las fuentes, la incorporación operativa y su validación de permisos y recuperación. Los resultados siguientes son ficticios.

### Comparación reproducida

Antes de corregir [b44d15f](https://github.com/victoryama-wq/indicadores_academia/commit/b44d15f26c008309a9acddf74813f37bc6634158), las dos pruebas «DI activa» fallaron y las 100 previas pasaron. Con base anterior se obtenían 126 pares, 21 configuraciones, una exclusión y ninguna incidencia. Con base METURS se detenía el resumen por equivalencia sin acreditar y se rechazaba configuración. El descarte por plan ocurría antes del cotejo de la oferta. La elegibilidad volvía a exigir respaldo individual.

Se repitió el contraste en una copia aislada del mismo SHA, manteniendo la constancia grupal del primer curso y variando solo la individual del segundo. Se reconstruyó la referencia de integridad en cada combinación. Dos bases y órdenes × tres marcas de mezcla (sí, no y omitida) × cinco estados (omitida, vacía, vencida, revocada y vigente). En la revisión local se aporta además la proyección explícita de matrícula y de titularidad que requiere el nuevo contrato.

| Escenario | Casos | Antes | Después |
|---|---:|---|---|
| Base anterior, omitida o vacía | 6 | 126 pares y 21 configuraciones | 210 y 42 |
| Base anterior, demás constancias | 9 | Equivalencia sin acreditar | 210 y 42 |
| Base METURS, vencida o revocada, o mezcla explícita afirmativa sin constancia | 8 | Equivalencia sin acreditar | 210 y 42 |
| Base METURS, demás combinaciones | 7 | Evidencia individual insuficiente, sin resumen | 210 y 42 |

### Regresiones de la revisión local

Pasaron las 24 pruebas añadidas en [automation-lab.spec.ts](../src/app/core/reporting/automation-lab.spec.ts). Ejecutar `npm test -- --include='**/automation-lab.spec.ts'`. Los casos adicionales se validaron tras implementar el contrato. La comparación anterior solo atribuye resultados a los casos que se reprodujeron en la base.

| Nombre de la prueba | Resultado observado |
|---|---|
| DI activa · dos cursos con base anterior sin constancia en el segundo | Antes se excluía el segundo curso. Ahora 210 pares y 42 configuraciones. |
| incluye sin depender de constancia · base anterior · mezcla true | 5 variantes de la constancia grupal del primer curso. 126 + 84 pares, 10 vínculos y 42 configuraciones en cada variante. |
| incluye sin depender de constancia · base anterior · mezcla false | 5 variantes de la constancia grupal del primer curso. 126 + 84 pares, 10 vínculos y 42 configuraciones en cada variante. |
| incluye sin depender de constancia · base anterior · mezcla undefined | 5 variantes de la constancia grupal del primer curso. 126 + 84 pares, 10 vínculos y 42 configuraciones en cada variante. |
| DI activa · dos cursos con base METURS sin constancia en el segundo | Antes se interrumpía el cálculo. Ahora 210 pares y 42 configuraciones. |
| incluye sin depender de constancia · base METURS · mezcla true | 5 variantes de la constancia grupal del primer curso. 126 + 84 pares, 10 vínculos y 42 configuraciones en cada variante. |
| incluye sin depender de constancia · base METURS · mezcla false | 5 variantes de la constancia grupal del primer curso. 126 + 84 pares, 10 vínculos y 42 configuraciones en cada variante. |
| incluye sin depender de constancia · base METURS · mezcla undefined | 5 variantes de la constancia grupal del primer curso. 126 + 84 pares, 10 vínculos y 42 configuraciones en cada variante. |
| cuenta seis estudiantes, dos de plan anterior, sin duplicar vías ni configuración | 6 vínculos, 126 pares, 42 de plan anterior, 21 configuraciones y dos vías para una persona. Cambiar solo la constancia exige huella nueva y conserva el resumen. |
| separa la cuenta estudiantil sin cruce de identidad de la ausencia de permiso | 126 pares y un grupo pendiente. La coordinación solo ve el vínculo conciliado dentro de su ámbito. |
| no traslada una lectura a otra oferta ni acredita un grupo por título | Cambio del literal sin respaldo suspende el resumen. Título solo en revisión y capacitación excluida. |
| protege la adquisición y la lectura histórica por coordinación | 21 pares y 21 configuraciones visibles. Sin permiso de curso completo hay cero lecturas y tras revocar se deniega la reapertura. |
| distingue cero acreditado de un listado parcial de matrículas | Una lista vacía acreditada admite 0. La parcial deja el resumen indeterminado y bloquea la configuración. |
| varía solo la constancia individual del segundo curso en ambos órdenes y marcas | 30 combinaciones con 10 vínculos, 210 pares y 42 configuraciones. Solo cambia la traza individual. |
| adquiere las dos ofertas una vez y rechaza reutilizar el criterio histórico | 42 lecturas simuladas por orden. Rechazo de la regla anterior en la nueva adquisición DI con nivel acreditado. |
| selecciona DI avanzada aun con toda la matrícula del plan anterior | El curso avanzado aporta 126 pares, 21 configuraciones y 21 lecturas simuladas. |
| separa discrepancias Saeko, grupo pendiente y asignación ausente sin perder el vínculo | 6 observados y 5 conciliados, un pendiente y 126 pares. La persona sin cruce no se atribuye a la coordinación. |
| la cuenta habilitada sin matrícula, revocada o suspendida queda fuera | 5 vínculos y 105 pares para cada estado sin vía activa. |
| respeta la baja y suspensión escolar efectivas al corte | 6 observados, 1 movimiento efectivo, 5 vínculos computables. |
| aplica la dispensa de un módulo sin cambiar matrícula ni duplicar configuraciones | 6 vínculos y 125 obligaciones, 21 configuraciones. Una dispensa sin referencia invalida el resultado. |
| rechaza rol incierto, matrícula incompleta, duplicados contradictorios y sustituciones | Repetición idéntica sin efecto. Vía contradictoria, rol incierto, página ausente y sustitución no acreditan cobertura. |
| concilia las coordinaciones sin mostrar otras carreras, personas ni detalles | 147 + 42 + 21 = 210 pares en ámbitos disjuntos. Sin concesión no se entrega el total ni se informa cero configuraciones. |
| no confunde pertenencia del estudiante con titularidad DI ni rescata cursos ajenos | Segunda titularidad no acreditada en revisión. Curso externo excluido y 84 pares del curso restante. Se respeta el fin de vigencia. |
| conserva históricos y especialidades con su regla, revalida edición y acceso | Histórico de 63 pares y corte nuevo de 126 con su propia regla. Rechazo por cambio de referencia o acceso. Especialidad sin ampliación. |

**Controles conservados.** Pasaron «contrasta prefijo y título sin reescribir la oferta» para GEN04 y GEN05, «no promueve un foro de avisos a foro evaluable ni combina área y módulo distintos», «concilia 28 calificadas, 14 pendientes y 42 ausentes con exámenes automáticos», «La búsqueda literal envía la materia original, filtra vecinos y exige la página completa» y «M10.3c · un cruce sin regla literal no alimenta cortes nuevos ni invalida los ya publicados». [Serie completa y límites](ESTADO-ACTUAL.md#imp-2026-12-23-001--identidad-y-equivalencias-por-oferta--23-de-diciembre-de-2026).

## Dictámenes de oferta · IMP-2026-12-23-001 · 0.3.0

| Requisito | Estado acotado | Evidencia | Límite para aceptar |
|---|---|---|---|
| AR02 y QA01 | Cumple en laboratorio | [Regresiones](../src/app/core/reporting/automation-lab.spec.ts) de identidad en ambos modos, matrícula directa, excepción individual, cohortes, cobertura, cambio de edición y permisos | Exigir Angular y Edge al actualizar la base |
| FT01 | Parcial | [Validación previa](../scripts/moodle/audience/discovery.ts) distingue ausencia y contradicción. Una clave ratificada no acredita unidades | Contrastar la edición y la correspondencia del padrón sin inferir movimientos |
| FB03 y SE03 | Parcial | [Huella por curso](../scripts/moodle/audience/calendar-integrity.ts) y [reapertura](../scripts/moodle/audience/review-cut.ts) con autorización vigente | Certificar cobertura externa y persistencia operativa por separado |

## Revisión literal · IMP-2026-12-18-003 · 0.3.0

| Requisito | Estado acotado | Evidencia | Pendiente |
|---|---|---|---|
| AR02 y QA01 | Cumple en laboratorio | [Colisiones reales y variantes literales](../scripts/moodle/reader.test.mjs), [población](../src/app/core/reporting/population.spec.ts) e [identidad separada de vigencia](../src/app/core/reporting/automation-lab.spec.ts) | Contrastar las tres referencias en sesión autorizada |
| FT01 | Parcial | Oferta y clave DI independientes en la revisión privada v3 | Identidades, grupos y planes aún sin aval |
| FB03 y SE03 | Parcial | [Cambio de ciclo sin alterar cortes históricos](../preview/functions/moodle/mixed-cuts.cases.mjs) | Alcance productivo sin evaluar. Mantener permisos del directorio |

No se amplía la aprobación visual ni el dictamen de accesibilidad.

## Revisión del 18 de diciembre · IMP-2026-12-18-001 y 002 · 0.3.0

| Requisito | Estado del alcance | Comprobación | Condición pendiente |
|---|---|---|---|
| AR02 y QA01 | Cumple en laboratorio | [Plazo y cierre](../src/app/core/reporting/configuration.spec.ts), [origen, planes y deduplicación](../src/app/core/reporting/automation-lab.spec.ts) | Certificar fechas efectivas e identidades con fuentes vigentes |
| FT01 y AR02 | Parcial | [Diccionario y proyección privada](CRUCE-SAEKO-SPAI-27-1.md#decisiones-curriculares--imp-2026-12-18-002) | Resolver excepciones por nivel, conflictos sin clave y alcance de grupos mixtos |
| SE03 y FB03 | Parcial | [Vínculos y permisos por ámbito](../scripts/moodle/reader.test.mjs), recuperación en emulador | Cotejar el directorio autorizado y la persistencia del contrato mixto antes de activar |

Se mantiene la línea base anterior. Sin cambios de interfaz ni recalificación de accesibilidad o controles de producción.

## Cumplimiento y fuentes · IMP-2026-12-17-007 y 008 · 0.3.0

| Control | Evidencia y alcance | Pendiente |
|---|---|---|
| AR02 y QA01 | Cumple en [laboratorio](../src/app/core/reporting/automation-lab.spec.ts). GEN, AX, profesionalizante, roles, discusión evaluable, exámenes automáticos, cero y cocientes agregados. 28 de 42 evidencias, 66,67 %. | Ratificar procedencia de variantes, ciclos y vigencias. |
| FT01 y AR02 | Cumplimiento parcial. Reprocesamiento privado con procedencia, claves textuales y dictámenes sin fusión. [Criterios](CRUCE-SAEKO-SPAI-27-1.md#alcance-confirmado-por-sistemas--imp-2026-12-17-008). | Resolución de área y coordinación. No hay carga ni cambios de formularios. |
| QA01 y PE03 | Cumple para [casos ficticios](../src/app/core/reporting/configuration.spec.ts). 75 de 84 correctas, 6 con ampliación, 9 vencidas. Primera semana, restricciones, plazo individual y reentrega. | Cobertura real por modalidad y pruebas de volumen con las reglas nuevas. |
| SE03 y FB03 | Cumplimiento parcial. Huella, denegación al cambiar el ámbito, reproducción en memoria y regresiones del emulador para las rutas existentes. | Persistencia del nuevo contrato, trazabilidad histórica y revisión de permisos efectivos en los tres contextos. |
| AX02 y QA02 | Se conservan controles de M9, Edge, axe y geometría sin cambios visuales. | Escucha humana de M9 aún pendiente. Sin dictamen general de accesibilidad. |

IMP-2026-12-16-004 · Referencia vigente desde el [recibo del #63](https://github.com/victoryama-wq/indicadores_academia/pull/63#issuecomment-7784703751). [Controles por vista](#controles-prospectivos-de-030). Los recuentos de la auditoría original se conservan bajo 0.2.0.

Evaluación de `59f4fa8`. Cada ID identifica una comprobación acotada a un módulo y entorno. **Cumple** acredita el requisito descrito. **Cumplimiento parcial** identifica evidencia favorable con una brecha explícita. **No cumple** requiere una observación concreta que contradiga el requisito. **Pendiente de verificar** requiere otra medición o intervención autorizada. **No aplica** incluye el motivo. La prioridad corresponde al impacto del hallazgo. «—» en esa columna identifica controles que se conservan o requisitos inaplicables.

**Resultado del muestreo.** 45 comprobaciones: 23 cumplen, 14 presentan cumplimiento parcial, 4 incumplen el criterio evaluado, 3 quedan pendientes de verificar y 1 no aplica. Los recuentos describen esta matriz, sin ponderar impacto ni extender la evaluación a toda la aplicación.

Las referencias S01–S12 corresponden, en orden, a architecture, design-system, screens-and-navigation, dialogs, forms-and-tables, accessibility, reactivity, performance, firebase, security, testing-and-delivery y project-continuity del [rector adoptado](https://github.com/victoryama-wq/tecplayacar-webapp-standards/tree/fe1a0f6b9cc0b2feb7e714255b19d3ee1abe5614/standards). Las pruebas y fuentes designadas por nombre enlazan la base fija. Los JSON y capturas corresponden al laboratorio de esta etapa. Producción tiene alcance histórico salvo que se indique expresamente. [Método y condiciones](evidencia-auditoria-020/README.md) · [Backlog](PLAN-MEJORA-TECNICA.md)

## METURS · IMP-2026-12-17-002 · 0.3.0

| Control | Resultado acotado | Evidencia y límite |
|---|---|---|
| AR02 · Política y catálogo ficticio | Cumple en laboratorio | [Regresiones de catálogo](../src/app/core/reporting/curriculum.spec.ts) y [progresión](../scripts/moodle/audience/meturs.ts). Duraciones distintas, identidad profesionalizante exclusiva y área transversal acreditada. Esperar diccionarios y vigencias reales |
| QA01 · Cobertura y cocientes | Cumple en los casos ensayados | [Casos por carrera, cohorte, coordinación, modalidad y programa](../src/app/core/reporting/automation-lab.spec.ts). Dos sumas internas erróneas y un reparto de parciales inconsistente bloquean el cálculo. La falta de estructura no genera atrasos. Confirmar fechas, restricciones y hechos reales antes de habilitar el cálculo |
| SE03 y recuperación | Cumplimiento parcial | Cambio de concesiones, detalle y política histórica simulada. Persistencia anterior y acceso probados en emulador. Sin proveedor operativo ni migración |
| Vistas de Insumos y Reportes | Sin modificación visual | Sigue el recorrido Edge ficticio de importación y las vistas privadas. Sin iconos ni acciones nuevas, sin dictamen humano nuevo, sin ampliar el alcance de accesibilidad |
| M10.4b · Certificación | Pendiente de verificar | Preselección privada por trayectoria y área. Faltan dictamen curricular y autorización de lectura. Sin inferir directas reales ni incumplimientos |

## M10.4c y M10.5 · IMP-2026-12-17-001 · 0.3.0

[Regresiones ficticias](../src/app/core/reporting/automation-lab.spec.ts) · [Contratos y límites](INVENTARIO-COMPONENTES.md#automatización-de-laboratorio--imp-2026-12-17-001).

| Control y entorno | Resultado | Evidencia y siguiente condición |
|---|---|---|
| AR02 · Descubrimiento de laboratorio | Cumple | Siete unidades × tres tipos, cuatro bloques de calendario, Salud, secciones desordenadas, conflicto de fechas, CMID y títulos. La falta de vínculo mantiene revisión. Exigir contraste institucional antes de generalizar |
| QA01 · Conciliación ficticia | Cumple | Base, compartida, regular directa y C.A., personal y servicio, discrepancias en ambos sentidos, excepción con constancia y cambio de cohorte sin sincronización. Sin grupos internos |
| SE03 · Vigencia y acceso | Cumplimiento parcial | El ensayo rechaza revocación, sustitución, expiración durante la lectura y detalle fuera de ámbito. El servidor operativo no está conectado al proveedor. La comprobación anterior de G solo acredita el curso, fuera del alcance de indicadores |
| QA01 · Conciliación de indicadores en memoria | Cumple | Los totales por pares coinciden con curso, cohorte, unidad, tipo, actividad y detalle. Incluye proporciones de distinto denominador, cero válido y ausencia de evidencia. Sin cambio de vistas o cortes |
| AR02 y SE03 · M10.4b y operación | Pendiente de verificar | [Nueva selección](PLAN-MEJORA-TECNICA.md#m104b--ficha-operativa-27-2) sin consulta. Exigir dictámenes, permisos efectivos y evidencia por actividad. Certificación de matrícula directa pendiente de caso real |

## M10.4b · IMP-2026-12-16-007 · 17 de diciembre · 0.3.0

| Control y entorno | Resultado | Evidencia, límite y aceptación |
|---|---|---|
| AR02 · Alcance curricular | Cumplimiento parcial | [Regla de las tres fuentes](CRUCE-SAEKO-SPAI-27-1.md#alcance-de-los-indicadores-de-27-2) y preselección local. Faltan equivalencias aprobadas por programa, plan y vigencia. Exigir exclusión de materias ajenas y revisión de vínculos dudosos antes del cálculo |
| QA01 · Roles y vías en laboratorio | Cumple | [Regresiones ficticias](../src/app/core/reporting/audience-lab.spec.ts) de personal, servicio y directas regular y C.A. con y sin inscripción explícita. Comprueban roles ya clasificados, sin acreditar su origen institucional |
| QA01 · Población institucional | Cumplimiento parcial | En R y D se conciliaron vínculos de curso, sin demostrar destinatarios de actividad. El expediente conserva la separación agregada de personal y servicio. Faltan roles específicos, grupos efectivos, restricciones y caso de vía directa |
| SE03 · Verificación de G | Pendiente de verificar | La comprobación de funciones se detuvo ante una denegación. Sin lectura nueva de curso ni certificación. Aplicar la [ficha operativa](PLAN-MEJORA-TECNICA.md#m104b--ficha-operativa-27-2) con autorización nueva |

Las evaluaciones anteriores conservan su corte. Esta revisión no evalúa vistas ni amplía el alcance de producción.

## Insumos · IMP-2026-12-16-006 · 0.3.0

| Requisito | Resultado acotado | Evidencia y límite |
|---|---|---|
| FT01 · validación local | Cumplimiento parcial | [Pruebas del contrato](../src/app/core/reporting/curriculum.spec.ts) y [Edge](../e2e/curriculum.spec.ts). Solo ensayo de valores planos, lectura, revisión, rechazo y recuperación de la edición ficticia. Sin conformidad curricular ni cruce oficial. |
| SE03 · minimización | Cumplimiento parcial | [Límite de referencia](CRUCE-SAEKO-SPAI-27-1.md#límite-ratificado-para-27-2--16-de-diciembre). Rechazar campos adicionales sin leerlos en la proyección y evitar vistas previas del JSON bruto de Saeko. Sin comprobación de permisos productivos, consultas ni alta de identidades. |

## Preparación local de 27-2 y diagnóstico de M6 y M9

16 de diciembre de 2026 · IMP-2026-12-16-003 · [Cierre del #62](https://github.com/victoryama-wq/indicadores_academia/pull/62#issuecomment-7782078609). Diagnóstico inicial bajo 0.2.0. Para las siguientes intervenciones aplican los controles de 0.3.0. Sin recalificar la auditoría previa.

| Requisito y alcance | Estado | Evidencia y siguiente control |
|---|---|---|
| AR02 y QA01 · insumos iniciales | Cumplimiento parcial | [Ficha](PLAN-MEJORA-TECNICA.md#m104b--ficha-operativa-27-2). Estructura y cruce diagnóstico local, calendario validado. Falta resolver las diferencias de identidad, grupos y plan al corte. No hay activación oficial. |
| SE03 · M10.4b | Pendiente de verificar | Clasificación local por fila y posible diferencia de nomenclatura. Sin correcciones automáticas. Requerir permiso acotado, cobertura y constancia de vía directa. Reutilizar [reglas versionadas](PLAN-MEJORA-TECNICA.md#regla-automatizable-de-certificación) y escalar excepciones. |
| AR02 · Desarrollo Instruccional | Pendiente de verificar | [Contrato uniforme propuesto](INVENTARIO-COMPONENTES.md#extracto-uniforme-de-desarrollo-instruccional) tras perfilar la fuente. Se necesitan claves confirmadas y réplica ficticia antes de implementar. |
| PE01 · M6 | Cumplimiento parcial | [Medición](PLAN-MEJORA-TECNICA.md#m6--carga-y-navegación--p2). Persisten los dos avisos de presupuesto. AR03 y FB05 conservan su evaluación anterior. Sin inferir latencia productiva. |
| FT01 · M9 | Cumplimiento parcial | [Experimento de Edge](PLAN-MEJORA-TECNICA.md#m9--formularios--p1). Dos regiones de estado en Insumos y foco perdido tras rechazo en Ciclos. DS02 y DS04 siguen pendientes de homologación. No se ha verificado una corrección ni un anuncio de lector. |

## Integración de M10.4a y preparación de M10.4b

16 de diciembre de 2026 · IMP-2026-12-16-001 · [Recibo del #61](https://github.com/victoryama-wq/indicadores_academia/pull/61#issuecomment-7780381161) · Dictamen de Sistemas limitado al laboratorio. Se mantienen los recuentos históricos y la evaluación bajo 0.2.0. La [comparación con la propuesta 0.3.0](ADOPCION-ESTANDAR.md#evaluación-documental-de-030) no recalifica módulos.

| Requisito de 0.2.0 y alcance | Estado | Evidencia y condición de avance |
|---|---|---|
| AR02, QA01 · M10.4a | Cumple en laboratorio | [Árbol integrado](https://github.com/victoryama-wq/indicadores_academia/commit/c26e001c4ae41746ba566d12b751d05fe9a13d34), [CI de main](https://github.com/victoryama-wq/indicadores_academia/actions/runs/49862891659) y [conciliación ficticia](evidencia-m10-4a/conciliacion.json). Acredita contratos y regresiones, sin proveedor institucional. |
| SE03, AR02, QA01 · M10.4b | Pendiente de verificar | [Ficha 27-2](PLAN-MEJORA-TECNICA.md#m104b--ficha-operativa-27-2) preparada. Faltan IDs reales, versiones, permisos efectivos, operador, ventana, custodia y firmas. Exigir dictamen por identidad y tarea con límites expresos. |
| AR02 · Catálogo de Desarrollo Instruccional | Pendiente de verificar | [Propuesta para Insumos](INVENTARIO-COMPONENTES.md#catálogo-de-desarrollo-instruccional-para-insumos). Falta diccionario autorizado y determinar perfiles de las 31 hojas. Probar claves anteriores y colisiones antes de activar cualquier versión. |
| DS02, DS04, FT01 · M9 | Cumplimiento parcial | Se mantienen las brechas de controles compartidos, estado de archivo vacío y error de periodo. [Secuencia propuesta](PLAN-MEJORA-TECNICA.md#capacidad-y-ruta-crítica-de-diciembre). Inventario visual pendiente. No se ha comprobado la aplicación contra 0.3.0. |

## Controles prospectivos de 0.3.0

IMP-2026-12-16-002 · Evaluar al intervenir las vistas según la [decisión de adopción](ADOPCION-ESTANDAR.md#decisión-de-adopción-progresiva). Mantener esta matriz como referencia histórica 0.2.0. Los siguientes controles no cambian sus 45 resultados ni constituyen resultados de una auditoría 0.3.0.

| Alcance y referencia | Estado frente a 0.3.0 | Verificación y evidencia requeridas |
|---|---|---|
| M6 · PE01, AR03, FB05 · diseño, iconografía y movimiento | Pendiente de verificar | Conservar SVG locales, foco y estados del menú y medir costes iniciales y diferidos de demo y privada. Contrastar Inicio y Reportes con y sin movimiento. |
| M9 · DS02, DS04 · navegación, tipografía, adaptación y color | Pendiente de verificar | Por vista y estado comprobar símbolo útil o excepción, verbo esencial, nombre contextual en dos filas, ayuda descartable, objetivo táctil, contraste, zoom y reflujo. Incluir acciones administrativas sensibles. |
| M9 · FT01 · formularios y avisos | Cumplimiento parcial | [IMP-2026-12-16-005](PLAN-MEJORA-TECNICA.md#m9--evidencia-de-formularios). Reproducidos los dos fallos y comprobados lectura, rechazo, asociación, foco, recuperación y bloqueo de doble creación con datos ficticios. [Emisión de Orca y foco AT-SPI](evidencia-m9/orca.json) en laboratorio. Pendientes escucha humana y autorización final de Sistemas. Sin extrapolar a otros formularios. |
| Indicadores y tablas · visualización de datos | Pendiente de verificar | Confirmar unidades, corte, cobertura, cero, dato pendiente, detalle con permiso, lectura móvil y alternativa a gráficas cuando existan. No extrapolar la prueba de un resumen a todos los perfiles. |

Desarrollo registra por cada caso la versión, ruta, perfil ficticio, estado, símbolo y propósito, acción, nombre, navegador, tema, entrada, dimensiones, captura y prueba. Clasificar como cumple, pendiente, incumple o no aplica con justificación. Sistemas revisa pendientes y excepciones. Las vistas de Coordinación requieren conservar sus aprobaciones.

## M10.4a · Conciliación ficticia

15 de diciembre de 2026 · Revisión del 16 de diciembre · IMP-2026-12-15-003 · [Planificación aceptada en el #60](https://github.com/victoryama-wq/indicadores_academia/pull/60#issuecomment-7746878759) · [Casos y alcance](INVENTARIO-COMPONENTES.md#m104a--laboratorio-de-conciliación-por-actividad). No se recalculan los resultados de la auditoría histórica.

| Requisito y alcance | Estado | Evidencia y límite |
|---|---|---|
| AR02 · S01 · Contrato de laboratorio | Cumple | [Entrada tipada](../scripts/moodle/audience/contract.ts) y [conciliación](../scripts/moodle/audience/reconcile.ts). Comparte el contrato de cobertura, el cruce de Angular y las funciones puras del servidor. Las directas documentadas conservan referencia e intervalo sin duplicar personas. Una contradicción o fuente vencida impide certificar. Se distinguen acceso, ventana y obligación sin alterar importadores ni proveedor operativo. |
| QA01 · S11 · Identidad y vigencia | Cumple | [90 regresiones, 82 previas y 8 nuevas](../src/app/core/reporting/audience-lab.spec.ts) y [nueve escenarios, dos series de cinco cortes y cinco controles](evidencia-m10-4a/conciliacion.json). Traslado al límite, grupos, identidades sustituidas, exclusiones, restricciones, revocación simulada, permutaciones, cero acreditado y nulo. La población con dos directas se mantiene antes y después de la ventana. El movimiento rige desde su fecha efectiva acreditada. Falta certificar los instantes, restricciones y origen de los avales reales. |
| FB02 y SE01 · S09–10 · Regresiones de cortes y ámbito | Cumple | En los recorridos ficticios de [cortes](../preview/functions/academic-cuts.browser.test.mjs) y [vigencia](../preview/functions/moodle/mixed-cuts.cases.mjs) se reevalúa el permiso actual y se conserva el último válido sin nuevas consultas al reabrir. Sin conexión de la conciliación a esos recorridos. La revisión del #61 mantiene M10.2 y comprueba controles de acceso y recuperación por ámbito. |
| SE03 · S10 · Verificación institucional | Pendiente de verificar | [Ficha de decisión](INVENTARIO-COMPONENTES.md#m104--ficha-para-dictamen) sin ejecutar. Queda pendiente validar identidad, servicios, origen, garantías de integridad y revocación en los ámbitos reales. Se conserva el cumplimiento parcial de laboratorio de M10.3c. |
| AR02 y QA01 · M10.4b–c | Pendiente de verificar | Los [acuerdos de Sistemas](INVENTARIO-COMPONENTES.md#acuerdos-institucionales-de-m104a) fijan las reglas. [Muestra 27-2](PLAN-MEJORA-TECNICA.md#m104b--ficha-operativa-27-2) sin ejecutar. Acta por actividad y prueba de integración de `readAudience` sujetas a autorizaciones independientes. No extrapolar a M10.5, filtros ni ausencias por grupo. |

## Cierre de M10.3c y preparación de M10.4

15 de diciembre de 2026 · [Recibo del #59](https://github.com/victoryama-wq/indicadores_academia/pull/59#issuecomment-7744401577) · [CI de main](https://github.com/victoryama-wq/indicadores_academia/actions/runs/49605482004) · [Plan](PLAN-MEJORA-TECNICA.md#m104--propuesta-de-conciliación-por-etapas). El dictamen favorable de Sistemas se limita al laboratorio. Se conservan los resultados de la auditoría original y las mediciones de cada entrega.

| Requisito y entorno | Estado | Evidencia y condición pendiente |
|---|---|---|
| QA01 · S11 · M10.3c, emulador | Cumple | [Vigencia](evidencia-m7/m10-3c-vigencia.json) y [regresiones](../preview/functions/moodle/mixed-cuts.cases.mjs). Rechazo del intento inválido, último corte conservado y recuperación de los dos formatos sin tráfico adicional. La CI comprueba el árbol integrado. |
| FB02 · S09 · Recuperación de formatos ensayados | Cumple | Formatos históricos conservados. El [lector mixto](../preview/functions/moodle/course-evidence.mjs) todavía no recibe destinatarios certificados. La compatibilidad de un proveedor nuevo requiere M10.4a y 4c. |
| PE03, PE04, FB03 · S08 y S09 · Operación institucional | Pendiente de verificar | [Volumen ficticio](evidencia-m7/m10-3c.json). Se mantiene el resultado de laboratorio, sin medición real de latencia, coste, ventana total ni retención. |
| SE03 · S10 · Autorización y vigencia | Cumplimiento parcial | [Garantía local](CORTES-ACADEMICOS.md#vigencia-al-consolidar-m103c). Pendientes acreditación de permisos efectivos, continuidad externa, invalidación y revocación de certificados. |
| AR02, QA01, SE03 · S01, S11 y S10 · M10.4a–c | Pendiente de verificar | [Ficha sin emitir](INVENTARIO-COMPONENTES.md#m104--ficha-para-dictamen). Exigir por separado paridad con los casos de conciliación, acta por actividad y prueba del adaptador con revocación. Ninguna fase implementada ni autorización institucional inferida. |

La planificación no cambia las evaluaciones de M6 ni M9. FT01 permanece parcial en Insumos y Ciclos. Las vistas de M10.2 y las decisiones pendientes de M10.5 mantienen su alcance previo.

## Revisión de vigencia M10.3c · 15 de diciembre de 2026

| Alcance | Estado | Evidencia y límite |
|---|---|---|
| QA01 · S11 · Consolidación y reservas | Cumple en los casos de laboratorio. | La [comparación](evidencia-m7/m10-3c-vigencia.json) reproduce el reemplazo indebido del corte de `2d155d0`. Ahora se rechazan la garantía ausente, la interrupción entre pasos, el aval fallido de un curso y la invalidación al vencer la reserva. Vencer solo la reserva sí permite relevo. |
| AR02 y FB03 · S01 y S09 · Recuperación | Cumple en los dos formatos ensayados. Cumplimiento parcial global. | [Regresiones](../preview/functions/moodle/mixed-cuts.cases.mjs) por identificador, día y último válido, autorización actual y cero llamadas adicionales. Los manifiestos publicados no requieren que la fuente original siga activa. |
| SE03 · S10 · Vigencia | Cumplimiento parcial. | [Garantía sintética compartida](CORTES-ACADEMICOS.md#vigencia-al-consolidar-m103c) comprobada antes de publicar. Faltan certificación institucional y continuidad entre procesos y fuentes reales. |
| PE03, PE04 · S08 · Ventana y coste | Pendiente de verificar en producción. | [Evaluación operativa](CORTES-ACADEMICOS.md#operación-institucional-futura-pendiente-de-autorización) sobre mediciones anteriores. Sin nueva prueba de carga ni facturación verificada. |

## M10.3c · 15 de diciembre de 2026

Sistemas aceptó M10.3a–b en laboratorio en el [#58](https://github.com/victoryama-wq/indicadores_academia/pull/58#issuecomment-7737980636). Evaluación posterior de M10.3c en la rama de revisión. Se conserva la línea base siguiente.

| Alcance | Estado | Evidencia y límite |
|---|---|---|
| AR02 · S01 · Formato de cortes | Cumple para la compatibilidad probada. Cumplimiento parcial global. | [Contrato de laboratorio](CORTES-ACADEMICOS.md#m103c--cortes-mixtos-reanudables-en-laboratorio). Formato 2 separado del histórico de tareas. Sin conversión automática ni integración institucional. |
| PE03 · S08 · Tiempo por solicitud | Cumple en los escenarios ficticios. Pendiente de verificar en producción. | [Volúmenes y latencia simulada](evidencia-m7/m10-3c.json). El presupuesto de tiempo puede interrumpir antes del límite de estudiantes. No se certifican red, cuotas ni tiempos de Hosting. |
| PE04, FB03 · S08–09 · Almacenamiento y recuperación | Cumplimiento parcial. | Páginas con control transaccional, diario comprimido y consulta sin tráfico Moodle. Faltan coste real, retención y tratamiento autorizado de las respuestas intermedias. |
| QA01 · S11 · Integridad | Cumple en los casos ejecutados. | [Regresiones](../preview/functions/moodle/mixed-cuts.cases.mjs) de interrupción, repetición, carrera, vencimiento, publicación fallida y compatibilidad. [Instrumento](../scripts/m7/medir-mixtos.mjs) de comparación por curso. |
| SE03 · S10 · Identidad y ámbito | Cumplimiento parcial. | Operador y revisión comprobados en los pasos de escritura. Acceso de lectura reevaluado incluso en históricos. Faltan acreditar proveedor, permisos y configuración reales. |

## M10.2 integrada y M10.3 en revisión · 14 de diciembre de 2026

| Alcance | Estado | Evidencia y límite |
|---|---|---|
| NV03, AX03 · S03 y S06 · Reportes | Cumple para los recorridos revisados en M10.2. | [Aceptación #57](https://github.com/victoryama-wq/indicadores_academia/pull/57#issuecomment-7713720383). Las 60 salidas privadas de M10.3 coinciden con la referencia. No se amplía la aceptación a criterios académicos ni a WCAG integral. |
| AR02 · S01 · Lectores | Cumple para el contrato de laboratorio. Cumplimiento parcial global. | [Identidad por curso, módulo e instancia](MOODLE-LECTURA-PILOTO.md#m103--lectores-por-curso-en-laboratorio). Pendientes las definiciones institucionales de población y resumen mixto. |
| QA01 · S11 · Integridad | Cumple para los casos ficticios probados. | [Pruebas](../preview/functions/moodle/unit-activities.test.mjs) de paginación, grupos, restricciones, calificaciones, intentos, duplicados y cobertura. El proveedor de revisión manual es ficticio. M9 conserva la incidencia de Insumos. |
| PE03 · S08 · Capacidad | Cumple en la comparación de tareas de laboratorio. Cumplimiento parcial para la lectura mixta. | [Mediciones](CORTES-ACADEMICOS.md#m103--comparación-de-lectores). Mismo contenido con menos solicitudes. La carga de exámenes por usuario requiere evaluación separada antes de conectar datos reales. |
| PE04, FB03 y SE03 · S08–10 | Pendiente de verificar en producción. | La recuperación emulada sin tráfico Moodle y el rechazo por ámbito o revisión no acreditan cuotas, permisos efectivos, latencia ni facturación en el dominio. |

## M10.1 integrada y M10.2 en revisión · 14 de diciembre de 2026

| Requisito y alcance | Estado | Evidencia y límite |
|---|---|---|
| AR02 · S01 · Reportes | Cumple en las tres proyecciones conectadas. Parcial global. | [Recibo #56](https://github.com/victoryama-wq/indicadores_academia/pull/56#issuecomment-7712782108) y [contrato visual](INVENTARIO-COMPONENTES.md#m102--presentación-de-las-tres-fuentes). Se conserva la unidad de cada fuente. La equivalencia académica sigue pendiente. |
| NV03 y AX03 · S03 y S06 · Reportes | Cumple en los recorridos locales evaluados. | [Galería](evidencia-m10-2/README.md) y [regresión de corte y foco](../preview/functions/academic-cuts.browser.test.mjs). Cinco anchos sin desbordamiento en las tres fuentes. El nombre del control incluye cantidad y categoría. El enlace al corte se distingue también por subrayado. Sin dictamen integral de accesibilidad. |
| QA01 y QA02 · S11 · Reportes | Cumple en la muestra local de compatibilidad y geometría. | [Comparaciones](evidencia-m10-2/comparacion.json), [recorridos de filtros y detalles](../scripts/vista.browser.mjs) y [recuperación M7](../preview/functions/moodle/cycle-batch.test.mjs). Conserva el histórico y la restricción de ámbito. No acredita capacidad productiva ni nuevos lectores. |
| FT01 · S05 · Insumos y Ciclos | Cumplimiento parcial. | [Archivo vacío](../e2e/reports.spec.ts#L383) con dos estados simultáneos. [Acción M9](PLAN-MEJORA-TECNICA.md#m101-integrada-y-m102-en-revisión--14-de-diciembre-de-2026). Permanecen las brechas de Ciclos. |

La aceptación de la presentación por Sistemas y Coordinación y la verificación en producción quedan pendientes. Se conservan los resultados históricos de la auditoría.

## Cierre de M7 y M10.1 en revisión · 14 de diciembre de 2026

| Alcance | Estado | Evidencia y límite |
|---|---|---|
| PE03 · S08 · M7 | Cumple para el volumen probado, aceptado por Sistemas. | [Recibo del #55](https://github.com/victoryama-wq/indicadores_academia/pull/55#issuecomment-7710470841) y [coste de integridad](CORTES-ACADEMICOS.md#integridad-y-recuperación). Con 450×7 hay 1.365 instantáneas adicionales. Las páginas anteriores a una interrupción pueden permanecer. Ni el emulador ni los tipos ficticios acreditan operación institucional. |
| PE04, FB03 y SE03 · S08–10 · M7 | Pendiente de verificar en producción. | Se mantienen las condiciones de la evaluación anterior. Faltan rendimiento de campo, consumo, índices, reglas, IAM y secretos efectivos. |
| AR02 · S01 · Reportes | Cumple para las tres proyecciones probadas. Cumplimiento parcial global. | [Contrato](../src/app/core/reporting/report-contract.ts). Tipos y selectores existentes. No habilita nuevas rutas, lectores ni criterios. El resumen mixto recibido del piloto conserva su unidad separada. |
| QA01 · S11 · Compatibilidad | Cumple para los ejemplos ficticios del contrato. Pendiente la integración visual posterior. | [Simulación y operativo](../src/app/core/reporting/report-contract.spec.ts) y [piloto](../src/app/features/reports/moodle-unit-report/pilot-report.spec.ts). Comparación de compilaciones y límites de Edge en [continuidad](ESTADO-ACTUAL.md#imp-2026-12-14-006--contrato-común-de-reportes-m101--14-de-diciembre-de-2026). No se extiende el resultado a todo Insumos. |

El fallo local de selección de dos mensajes de estado en Insumos está fuera de la geometría QA02. Queda registrado por separado para su evaluación. La cobertura académica, certificación de destinatarios y proveedor `readAudience` permanecen pendientes. No se reclasifican las vistas ni se cierra M10.

## M4 integrada y M7 en revisión · 14 de diciembre de 2026

[Recibo de integración de M4](https://github.com/victoryama-wq/indicadores_academia/pull/54#issuecomment-7709123801) · [Medición de M7](CORTES-ACADEMICOS.md#m7--capacidad-y-recuperación-en-laboratorio) · [Resultados por fase](evidencia-m7/volumen.json). Se conservan las evaluaciones anteriores. Los resultados del emulador se aplican exclusivamente a las muestras descritas.

| ID y ámbito | Estado al cierre o revisión | Evidencia, límite y siguiente control |
|---|---|---|
| PE02 · S08 · Usuarios | Cumple para la apertura medida. Cumplimiento parcial en proporcionalidad. | [M4](evidencia-m4/README.md) separa historial y cobertura. Persisten lecturas globales de fichas y claves para búsqueda y destinos. Repetir con el tamaño efectivo antes de dimensionar. |
| FT03 · S05 · Directorio | Cumple en los recorridos evaluados. | [Búsqueda, edición y paginación](DIRECTORIO.md#lectura-por-pestaña-en-m4). Usuarios conserva búsqueda global. El dictamen no se extiende a Alumnos. |
| FB04 · S09 · Directorio | Cumple para orden, desempate y límite de cada consulta. | [Cursores de Carreras e Historial](../preview/functions/directory.test.mjs). El recorrido de todas las páginas no fija un máximo total. [Integridad previa](VISTA-FIREBASE.md#comprobar-el-directorio-antes-de-publicar) pendiente. |
| PE03 · S08 · Cruce y cortes | Cumple la prueba de volumen local. | [Instrumento](../scripts/medir-cortes.mjs) de 6 a 450 imparticiones y hasta 21 actividades. Preserva el último válido y el ámbito, sin releer Moodle. Solo las tareas usan el lector actual. Probar los demás lectores cuando existan. |
| PE04 · S08 · Campo | Pendiente de verificar. | p50/p95 HTTP, RSS y concurrencia de dos perfiles locales registrados. Faltan tiempos de campo por dispositivo, memoria real por instancia y concurrencia sostenible bajo presupuesto de Sistemas. |
| FB03 · S09 · Firestore | Pendiente de verificar. | [Fragmentación y costes ilustrativos](CORTES-ACADEMICOS.md#orden-de-magnitud-del-coste). Verificar región, índices, reglas, consumo y precio efectivos antes de operar. Las cifras del SDK no son lecturas facturadas. |
| SE03 · S10 · Operación | Pendiente de verificar. | [Prueba de permisos históricos](../preview/functions/academic-cuts.browser.test.mjs) y rechazo de páginas obsoletas en emulación. Quedan IAM, secretos y denegación directa de clientes en colecciones y subcolecciones reales con autorización específica. |

## M8 integrada, protección verificada y M4 en revisión · 14 de diciembre de 2026

Esta tabla actualiza solo las filas indicadas. Las calificaciones anteriores se conservan con su fecha. [Evidencias M4](evidencia-m4/README.md).

| ID | Clasificación | Evidencia, límite y aceptación |
|---|---|---|
| AR02 | Cumple para el contrato acreditado. Parcial global. | [M8 integrada](https://github.com/victoryama-wq/indicadores_academia/pull/53#issuecomment-7705551604). M4 conserva el GET completo para consumidores anteriores y las escrituras válidas. Se añade el aislamiento explícito de datos dañados. |
| QA03 | Cumple | La [regla efectiva](evidencia-m4/proteccion.json) exige ambos controles en main desde el 14 de diciembre. La verificación del PR se sigue en GitHub. |
| PE02 | Cumple para la apertura medida de Usuarios. Parcial para coste proporcional a la página. | [Antes](evidencia-m4/antes.json) y [después](evidencia-m4/despues.json). Sin historial ni cobertura. Con 450 imparticiones baja de 161 a 86 documentos y de 31 376 a 11 681 bytes. La búsqueda global conserva lectura completa de fichas y nombres. Volver a medir si crece ese universo. |
| FT03 | Cumple en los recorridos del directorio medidos. Sin reclasificar Alumnos. | [Edge](../preview/functions/saeko-directory.browser.test.mjs) y [Angular](../src/app/features/admin/directory/directory.spec.ts). Búsqueda fuera de página, vuelta al inicio, foco, error parcial, historial y tarjetas a 320 px. Se conserva el orden de correo. |
| FB04 | Cumple para límites por consulta, orden y desempate. | [Pruebas en emulador](../preview/functions/directory.test.mjs) con 105 usuarios, carreras y movimientos a igual hora. Cursor de catálogo e historial. Escaneo ordenado por ID en bloques de 64 para la búsqueda global. El límite por consulta no fija un máximo de lecturas totales. No se verificaron índices ni capacidad en producción. |

FT01 sigue parcial en Ciclos para M9. La [investigación de M10](INVENTARIO-COMPONENTES.md#m10--destinatarios-efectivos-y-propuesta-para-readaudience) no habilita nuevos indicadores ni reclasifica Reportes.

## M3 integrada y M8 en revisión · 14 de diciembre de 2026

| ID | Clasificación vigente | Alcance y evidencia |
|---|---|---|
| RX02 | Cumple | Sistemas aceptó [M3](https://github.com/victoryama-wq/indicadores_academia/pull/52) en `3fa49b9`. [Regresión y límites](evidencia-m3/README.md) de lectura, actualización de catálogo y salida de Ciclos. [CI del merge](https://github.com/victoryama-wq/indicadores_academia/actions/runs/49312867328). |
| FT01 | Cumplimiento parcial | [El periodo rechazado conserva la entrada](evidencia-m3/periodo-invalido.png). M9 atenderá la asociación del mensaje al campo, su invalidez y el foco en Ciclos. |
| AR02 | Cumple en la compatibilidad probada del directorio. Cumplimiento parcial global. | [Contrato](DIRECTORIO.md#contrato-probado-en-m8) entre [Angular](../src/app/features/admin/directory/directory.spec.ts) y [gateway con emulador](../preview/functions/directory.test.mjs). Quedan fuera la separación general de acceso a datos y la validación de cualquier JSON en ejecución. |
| QA03 | Cumplimiento parcial | El [plan](PLAN-MEJORA-TECNICA.md#qa03--propuesta-para-sistemas) detalla la regla vigente, las ejecuciones de Edge y la propuesta. Solo Angular es obligatorio. Sistemas debe decidir y autorizar cualquier cambio antes de comprobar su aplicación. |

El [análisis de M10](INVENTARIO-COMPONENTES.md#m10--reutilización-de-reportes) no modifica la clasificación funcional de Reportes.

## Cierre de M5 y revisión de M3 · 14 de diciembre de 2026

| ID | Alcance vigente | Evidencia y límites |
|---|---|---|
| QA02 | Cumple en las cuatro vistas, tres anchos y tres muestras medidos. Sistemas aceptó el [#51](https://github.com/victoryama-wq/indicadores_academia/pull/51) en `a61f282`. | [60 muestras de CI](https://github.com/victoryama-wq/indicadores_academia/pull/51#issuecomment-7701706900) y [diagnóstico](evidencia-m5/README.md). El merge `a596417` conserva el árbol. Los registros de #45 y #49 no permiten determinar el instante de medición en aquellos intentos. |
| RX02 | Cumple en los casos locales de Ciclos. Revisión de Sistemas pendiente. | [Regresión](../src/app/features/admin/cycles/cycles.spec.ts) y [comparación en Edge](evidencia-m3/README.md). Se descartan resultados y errores obsoletos de lista y catálogo. Al salir no se publica el resultado pendiente. Una lectura vigente fallida conserva las filas válidas y muestra su aviso hasta recuperar. |
| FT01 | Cumplimiento parcial en Ciclos y global. Evaluación sin cambios de formulario. | [Periodo inválido en el emulador](evidencia-m3/periodo-invalido.png). Se conserva la entrada pero falta vincular el aviso con el campo y dirigir el foco. Pendiente de autorización separada. |

## Cierre funcional de M2 y evaluación de M5 · 14 de diciembre de 2026

| ID | Clasificación vigente | Evidencia y límites |
|---|---|---|
| AX02 | Cumple en la recuperación tras conflicto estudiada. Cumplimiento parcial para el conjunto de anuncios del directorio. | Sistemas aceptó funcionalmente el [#50](https://github.com/victoryama-wq/indicadores_academia/pull/50) en `6156baa`. [Cuatro recuperaciones](evidencia-m2/recarga-409.json) con foco y una emisión de Orca por fallo. La [variabilidad de los avisos](evidencia-m2/README.md) y la comprensión de cada mensaje en el puesto carecen de una nueva comprobación específica. |
| FT01 | Cumple en los casos intervenidos en la ficha. Cumplimiento parcial global. | [Conservación del borrador, revisión bloqueada, reintento y cancelación](evidencia-m2/README.md). Las brechas de Ciclos siguen abiertas. |
| QA02 | Cumple en el laboratorio para la medición de los filtros. Revisión de M5 pendiente. | [Experimento y límites](evidencia-m5/README.md). La prueba podía incluir cuatro campos avanzados durante el cierre. Se reprodujeron ambas firmas, se conservaron las aserciones y una desviación real de 1 px siguió fallando. La verificación de la rama se sigue en el [PR de M5](https://github.com/victoryama-wq/indicadores_academia/pulls?q=is%3Apr+head%3Afix%2Festabilidad-geometria-filtros-m5). |

## Seguimiento de M2 previo al visto bueno · 14 de diciembre de 2026

| ID | Estado del alcance revisado | Evidencia y límite |
|---|---|---|
| AX02 | Recarga fallida tras un 409 validada localmente. En las cuatro vueltas, el botón recuperó el foco y Orca emitió el mensaje una vez. El requisito del módulo mantiene cumplimiento parcial. | [Edge, AX, AT-SPI, Orca y axe al 100 % y 200 %](evidencia-m2/recarga-409.json). Pendiente de aceptación de Sistemas en su puesto, incluida la valoración de los mensajes de correo documentados el 12 de diciembre. |
| FT01 | Cumple en la recuperación intervenida de Usuarios y carreras. El borrador y la previsualización sobreviven al fallo, la revisión anterior permanece bloqueada y se puede reintentar o cancelar. | [Regresión y salidas verificadas](evidencia-m2/README.md). FT01 permanece parcial en su alcance global por las brechas de Ciclos. |

## Evolución de M2 · 12 de diciembre de 2026

| ID | Estado y alcance intervenido | Evidencia y pendiente |
|---|---|---|
| AX02 | Cumplimiento parcial en Usuarios y carreras. En la medición final, guardado, transferencia, error 503 y conflicto 409 produjeron una salida de voz cada uno. | La descripción y el estado inválido del correo se comprobaron en Edge y AT-SPI. Falta acreditar el anuncio espontáneo de las validaciones de correo y la regularidad del relevo con la persona revisora. [Prueba, límites y capturas](evidencia-m2/README.md). |
| FT01 | Cumple en los casos locales intervenidos del editor de fichas: identificación de correo y vigencia inválidos, conservación de entradas, reintento y foco. El requisito global permanece parcial. | Ciclos conserva su brecha original. El conflicto requiere recargar explícitamente antes de confirmar el nuevo estado. [Regresión del directorio](../preview/functions/saeko-directory.browser.test.mjs). |
| QA02 | Cumplimiento parcial. Reportes volvió a registrar dos posiciones horizontales frente a una a 375 px en la CI documental del #49. | El [primer intento](https://github.com/victoryama-wq/indicadores_academia/actions/runs/49017713394/job/150771673238) y el [reintento aprobado](https://github.com/victoryama-wq/indicadores_academia/actions/runs/49017713394/job/150774066875) corresponden al mismo SHA. Causa pendiente para M5. |

## Evolución verificada · M1 de Reportes · 12 de diciembre de 2026

| ID | Línea base del #47 | Estado tras M1 en Edge local | Evidencia y límite |
|---|---|---|---|
| NV03 | No cumple. Documento de 399 px a 320 y 375 px. | **Cumple en los cinco anchos comprobados.** El documento cabe a 320, 375, 768, 1024 y 1440 px y el título largo permanece legible al elegir la actividad. | [Comparación y capturas](evidencia-m1/README.md). Prueba con datos ficticios y Firestore emulado. |
| AX03 | No cumple. El nombre accesible omite la cifra visible. | **Cumple para el control comprobado.** El nombre incluye cifra y categoría. Uno, varios y cero conservan su comportamiento y el botón recupera el foco al cerrar el detalle. | [axe y árbol accesible](evidencia-m1/despues.json) · [Regresiones en Edge](../preview/functions/academic-cuts.browser.test.mjs). Verificación por voz pendiente. |

## Línea base histórica de la etapa 4.1

| ID | Estándar | Módulo | Requisito | Estado | Evidencia | Hallazgo | Impacto | Prioridad | Acción | Criterio de aceptación |
|---|---|---|---|---|---|---|---|---|---|---|
| AR01 | S01 Arquitectura | Router | Separar funcionalidades y cargar bajo demanda | Cumple | [Rutas][rutas], [build][audit] | Hay carga diferida de componentes y de rutas hijas de Grupos. | Menor trabajo al entrar a otra funcionalidad | — | Preservar división | Acceso directo y recarga de cada ruta siguen operativos. |
| AR02 | S01 | Shell y features | Standalone, tipado estricto y límites de presentación | Cumplimiento parcial | [Inventario][inv], [configuración][ts], [directorio][dir] | 30 componentes OnPush y modo estricto. Registry tipa JSON en el cliente mediante anotación. El editor también construye peticiones y procesa respuestas. | Evolución coordinada de dos capas | P2 | Probar contrato UI/servidor antes de extraer acceso | Un cambio de revisión o formato falla en pruebas de contrato. |
| AR03 | S01 | Cuatro vistas | Compartir lógica académica sin duplicar indicadores | Cumplimiento parcial | [Ciclo][academic], [store][cutstore] | Las cuatro vistas reutilizan CycleAcademics. La clase de 499 líneas coordina secciones, foco, navegación y agregados. | Una regresión de cálculo afecta cuatro vistas | P2 | Acotar responsabilidad por recorrido | Comparar las mismas cifras y enlaces en cuatro vistas. |
| AR04 | S01 | SPAI y Moodle | Aislar adaptadores y compartir reglas puras | Cumple | [Población][population], [reglas][rules] | UI y backend usan el mismo normalizador de claves. El import atraviesa la frontera de carpetas y exige validar ambas compilaciones. | Misma equivalencia de claves en ambos lados | — | Conservar pruebas de equivalencia | COMPUB/CONPUB coincide y modalidad fuera del ámbito sigue denegada. |
| DS01 | S02 Diseño | Shell, iconos y métricas | Identidad, paleta, tipografía y jerarquía | Cumple | [Tema][theme], [iconos][icons], [inicio][homepic] | Inter local, color de marca, iconos SVG, tarjetas con números y estados en texto. | Indicadores reconocibles entre vistas | — | Preservar jerarquía aprobada | Se distinguen cero, pendiente y cifra a todos los anchos. |
| DS02 | S02 | Directorio, ciclos y tablas | Tokens de bordes, radios, acciones, espaciado y estados compartidos | Cumplimiento parcial | [Directorio SCSS][scss], [tabla][table], [shell][shellcss] | Directorio y ciclos comparten hoja de estilo. Las tablas académicas y administrativas tienen reglas paralelas y puntos de cambio de 639/680 px. La homologación requiere demostrar usos equivalentes. | Cambios de densidad pueden divergir | P3 | Comparar etiquetas, contraste, foco y densidad | Paridad visual documentada con las dos tablas y estados activo/deshabilitado. |
| DS03 | S02 | Portal y Angular | Componer superficies y controles con el sistema vigente | Cumple | [Portal CSS][portalcss], [tema][theme], [estilos de entrada][angular] | Portal estático tiene hoja propia. En Angular conviven Material, Tailwind y SCSS de componentes. | Coherencia entre ingreso y aplicación | — | Revisar ambos recursos en cambios visuales | Mismo reconocimiento institucional en ingreso y shell. |
| DS04 | S02 | Componentes compartidos | Documentar API visual y estados reutilizables | Cumplimiento parcial | [Inventario][inv], [métricas](../src/app/shared/metrics/metrics.ts), [filtros](../src/app/shared/context-filters/context-filters.ts) | El inventario identifica consumidores y estados. No hay una ficha unificada de entradas, eventos, variantes y teclado para cada primitiva. | Reutilizar exige consultar código y ejemplos dispersos | P3 | Documentar dos componentes de uso transversal al intervenir | Otro equipo puede reproducir la variante con inputs/outputs y recorrido documentados. |
| NV01 | S03 Pantallas | Portal y shell | Regresar al destino y recuperar contexto | Cumple | [Ingreso][login], [gateway][gateTest], [navegación][nav] | El retorno admite rutas privadas previstas. Cada navegación privada revalida ámbito cuando corresponde. | Recuperación del contexto de trabajo | — | Mantener recorridos directo, recarga y cierre | Enlace con consulta y sesión nueva vuelve al recurso permitido. |
| NV02 | S03 | Directorio | Distinguir carga, vacío, error, sin coincidencias y éxito | Cumple | [Plantilla][dhtml], [Edge directorio][edgeDir] | La búsqueda y el origen de foco sobreviven a guardar/cancelar. | Evita confundir error con directorio vacío | — | Repetir con lista vacía y lista filtrada | Cada estado tiene texto distinto y reintento disponible en error. |
| NV03 | S03 | Reportes operativos | Reflujo de contenido y acceso a todo el control | No cumple | [Cinco anchos][esc], [captura][overflow] | Actividad Moodle alcanza x=399 en viewports de 320 y 375 px. La página adquiere desplazamiento horizontal. | Desplazamiento horizontal para completar la consulta | P1 | Contener el selector y revisar opciones largas | scrollWidth ≤ innerWidth y opción legible a ambos anchos. |
| NV04 | S03 | Históricos, calidad y admin demo | Identificar rutas todavía previstas | Cumple | [Rutas][rutas] | Muestran estado de sección futura o restringida. El operador puede distinguir disponibilidad. | Expectativas operativas correctas | — | Mantener señalización | No se ofrece una operación sin implementación. |
| DP01 | S04 Diálogos | Vista previa de exportación | Contenedor, título, cancelación y foco | Cumple | [RecordList][record], [captura][dialog], [teclado][edge] | Diálogo Material 720 px, máximo 95vw. Escape devolvió el foco al activador en Edge. | Continuidad del recorrido por teclado | — | Conservar cierre y límite | Diálogo legible a 768 px y retorno de foco comprobado. |
| DP02 | S04 | Menú móvil | Panel lateral y foco acotado | Cumple | [Shell][shell], [teclado][edge] | CDK contiene el foco, el botón de cierre lo devuelve a Abrir menú. | Menú utilizable sin ratón | — | Mantener prueba teclado | El siguiente Tab tras el cierre continúa en el shell. |
| DP03 | S04 | Directorio | Trampa de foco modal en ficha de página | No aplica | [Ficha][dhtml] | La operación ocupa el contenido principal. Corresponde situar foco en título y devolverlo al listado. | Permite recorrer asignaciones extensas | — | Conservar el editor en página | Entrada y retorno identificables con teclado. |
| DP04 | S04 | Transferir y cerrar ciclo | Previsualizar efecto y cancelar antes de escribir | Cumple | [Ficha][dhtml], [ciclos][chtml], [prueba][cycleTest] | Origen/destino y baja, o inventario y fecha, preceden a la confirmación. | Menor riesgo de operación accidental | — | Verificar revisión al confirmar | Cancelar conserva estado y una revisión obsoleta es rechazada. |
| FT01 | S05 Formularios | Ficha y ciclos | Modelar valores y señalizar campos inválidos | Cumplimiento parcial | [Editor][dhtml], [ampliación][zoom] | Se usa ngModel. El servidor rechaza el correo vacío y se conserva la ficha. El error general carece de asociación específica al control. | La persona debe localizar la causa fuera del campo | P1 | Asociar error al campo y probarlo con lector | Foco, valor y motivo se recuperan tras el rechazo. |
| FT02 | S05 | Catálogo Saeko | Validar archivo, revisar cambios, confirmar o cancelar | Cumple | [Importación][catalog], [prueba][saeko] | Valida BOM, filas y duplicados. La propuesta del archivo y los permisos confirmados son independientes. | Reimportar no revoca decisiones confirmadas | — | Conservar pruebas de idempotencia/concurrencia | Recargar tras transferir LAF conserva al titular vigente. |
| FT03 | S05 | Alumnos y directorio | Buscar, ordenar, paginar y leer la tabla en móvil según volumen | Cumplimiento parcial | [RecordList][record], [listado][dhtml], [medición][bench] | RecordList pagina y ordena. El directorio filtra en memoria tras recibir todas las fichas, carreras e historia reciente. | Coste crece aunque haya pocas filas visibles | P2 | Medir paginación/consulta por pestaña | Encontrar una carrera fuera de la primera página y reducir documentos leídos. |
| FT04 | S05 | Cruce SPAI e insumos | Preservar borrador y evitar doble operación | Cumple | [Cruce][match], [integración][batchTest], [calendario][calTest] | Estados y controles busy limitan reenvíos. Servidor compara versión y revisión antes de escribir. | Conserva trabajo válido ante concurrencia | — | Mantener confirmación e incidencias por fila | Intento antiguo conserva el último resultado válido. |
| AX01 | S06 Accesibilidad | Editor | Ampliación 200 %, foco y recuperación | Cumple | [Zoom nativo][zoom], [captura del error][zoomPic] | Viewport efectivo de 720 px, documento de 720 px. Cancelar devolvió foco al botón de origen. | Ficha operable con baja visión en el caso medido | — | Conservar caso en revisiones | Completar y cancelar sin perder acceso a los controles. |
| AX02 | S06 | Directorio | Anunciar error y resultado de transferencia | Cumplimiento parcial | [Prueba Orca][evidence], [status][zoom], [flujo de guardado][dir] | El error está en el árbol accesible. Las trazas del lector reconocen controles, pero no acreditan ambos mensajes finales. Riesgo de repetir una operación. | Incertidumbre sobre si conviene guardar de nuevo | P1 | Probar anuncios estables con Sistemas y tecnología de asistencia | El usuario identifica error y resultado correcto sin mover el foco para buscarlos. |
| AX03 | S06 | Reportes | El nombre accesible contiene la etiqueta visible | No cumple | [axe][edge], [nombre y cifra][zoom], [plantilla][academichtml] | El botón visible «2» ofrece un nombre sin el número. Dificulta activarlo por voz o relacionarlo con la cifra. | Dificultad para referirse al total mostrado | P1 | Incluir cifra y contexto | Nombre contiene el valor mostrado. Desaparece label-content-name-mismatch. |
| AX04 | S06 | Muestra de pantallas | Semántica, foco, teclado y contraste de estados examinados | Cumplimiento parcial | [Diez estados][edge], [galería][evidence] | Nueve estados sin violaciones automáticas, uno con hallazgo. Hay comprobaciones incompletas de axe. Teclado y revisión visual cubren una selección. | Cobertura acotada por muestra y tecnología | P2 | Extender la muestra por estado/rol y combinaciones de contraste | Registro manual por elemento fallido, resolución o límite explícito. |
| RX01 | S07 Reactividad | Consultas y ámbito | Evitar aplicar una lectura anterior | Cumple | [QueryStore][query], [guardia][guard], [directorio][dir] | switchMap, signals y comprobación de la solicitud vigente separan datos antiguos. | Previene confirmar cobertura de otro ciclo | — | Conservar prueba invertida | Un éxito o error de 27-1 no reemplaza 27-2. |
| RX02 | S07 | Ciclos | Solo la petición vigente actualiza estado y error | No cumple | [Escenario de dos respuestas][esc], [load][cycles] | Tras una segunda lectura correcta, el primer 503 muestra un error junto a «27-2 · Habilitado». Puede inducir una repetición innecesaria. | Estado y mensaje contradictorios | P2 | Aplicar la misma vigencia en éxito y error | La segunda lectura gobierna estado y mensaje en ambos órdenes. |
| RX03 | S07 | Shell, cortes y edición | Liberar suscripciones/temporizadores y actualizar sin mutar | Cumple | [Shell TS][app], [cortes][cutstore], [editor][dir], [ciclos][cycles] | takeUntilDestroyed, destroyRef, abortSignal y reemplazo de arrays/mapas cubren los flujos examinados. | Menor trabajo y fugas entre rutas | — | Conservar destrucción, revisión y OnPush | Cambiar de ruta no altera el nuevo recurso desde el anterior. |
| RX04 | S07 | Campo de alta de ciclo | Señales para estado local según AGENTS | Cumplimiento parcial | [Ciclos][cycles], [plantilla][chtml] | La lista/estado usan signals, el nombre nuevo es una propiedad con ngModel. No se midió un fallo de render por ese motivo. | Inconsistencia de mantenimiento | P3 | Tratarlo al intervenir en el formulario | Consistencia con el contrato y pruebas de alta/cancelación. |
| PE01 | S08 Rendimiento | Paquetes Angular | Respetar presupuesto inicial o registrar excepción | Cumplimiento parcial | [Umbrales][angular], [tamaños][audit] | Demo +14,36 kB y privado +14,23 kB de aviso. Ambos por debajo del límite de error. | Más bytes iniciales en cada arranque | P2 | Inspeccionar stats y dependencias iniciales | Reducir bytes medidos o motivar excepción con responsable y fecha. |
| PE02 | S08 | Directorio | Limitar lecturas y transferencias al listado visible | Cumplimiento parcial | [Datos][bench], [list][registry], [cobertura][batch] | De 43 a 161 documentos entre escenarios. Crecen historial y cobertura aunque la primera pestaña es Usuarios. | Coste por apertura depende de datos de otras pestañas | P2 | Separar consultas y medir de nuevo | Menos documentos, p95 y bytes comparables, sin pérdida de búsqueda. |
| PE03 | S08 | Cruce | Medir con volumen de oferta representativo | Cumple | [450 filas][bench], [cruce][matchServer] | 450 vínculos confirmados, catálogo ficticio consultado una vez, 50 escrituras lógicas. | Capacidad de vinculación caracterizada localmente | — | Conservar muestra de comparación | Repetir con el mismo generador y comparar excepciones. |
| PE04 | S08 | Recorridos en producción | Percentiles de campo, presión memoria y concurrencia real | Pendiente de verificar | [Condiciones de laboratorio][evidence] | Loopback y un navegador no representan la distribución de dispositivos o latencia institucional. | Los tiempos no predicen servicio regional | P2 | Acordar observación agregada y periodo autorizado | p75 y tamaño de muestra por tipo de recorrido; sin identificadores personales. |
| FB01 | S09 Firebase | Hosting y Functions | Separar ingreso y HTTPS y prever recuperación | Cumple | [Configuración][firebase], [recuperación][fbguide] | El rewrite protege rutas privadas. El procedimiento empaqueta solo HTTPS y conserva referencias de recuperación por recurso. | Despliegue y reversión separables por recurso | — | Mantener control de manifiesto en la próxima publicación | Procedimiento y revisiones disponibles para Sistemas. |
| FB02 | S09 | Cortes y cruces | Persistencia consistente y recuperación con cero llamadas a Moodle | Cumple | [Cortes][cuts], [prueba de cuatro vistas][cutsTest] | Manifiesto y páginas inmutables identifican el corte. El permiso actual filtra la recuperación. | Comparación reproducible entre pestañas | — | Mantener pruebas de fallo y finalización tardía | Cifras reproducibles y contador Moodle constante. |
| FB03 | S09 | Firestore | Índices, reglas y coste efectivo en la región | Pendiente de verificar | [Consultas][registry], [guía][fbguide] | Búsqueda del historial por fecha y último corte por savedAt presentes en código. Admin en el emulador no verifica reglas de clientes ni gasto facturado. | Coste y protección efectiva vigentes sin medir | P2 | Cotejar metadatos y consumo agregado en una ventana autorizada | Evidencia fechada por entorno y recurso, sin datos restringidos. |
| FB04 | S09 | Consulta de Usuarios y carreras | Imponer límite explícito y orden estable en colecciones del listado | No cumple | [list][registry], [450 imparticiones][bench] | list() lee usuarios y carreras completos. El límite de 100 aplica solamente a historial. El acceso está restringido a Sistemas. | El coste por búsqueda crece con el directorio entero | P2 | Probar una consulta con límite/cursor, orden y desempate para cada lista que crece | Dos páginas con valores de orden iguales no omiten ni duplican fichas; al cambiar la búsqueda se reinicia el cursor. |
| FB05 | S09 | Recursos privados y portal | Distinguir política de caché según recurso y ámbito | Cumplimiento parcial | [Gateway][gate], [Hosting][firebase], [guardia][guard] | El gateway responde private, no-store también a recursos estáticos privados. Hosting define el rewrite, sin política explícita por tipo de archivo en firebase.json. | Posible coste extra de descarga al recargar | P2 | Evaluar con Sistemas HTML, perfil, datos y estáticos versionados por separado | Evidencia de cabeceras por recurso y actualización correcta sin exponer contenido privado. |
| SE01 | S10 Seguridad | Gateway y directorio | Autorizar cada lectura/mutación por sesión, perfil y ámbito | Cumple | [Gateway][gate], [ámbito][access], [directorio Edge][edgeDir] | Sesión validada en servidor y vigencias aplicadas al consultar. Una transferencia modifica quién puede ver el curso. | Aislamiento de datos por titular y vigencia | — | Repetir con origen/destino y enlaces directos | Titular anterior pierde acceso y destino conserva solo el ámbito aprobado. |
| SE02 | S10 | Insumos y acceso | Validar entradas y mantener integridad/auditoría | Cumple | [Catálogo][catalog], [directorio][registry], [cruce][matchServer] | Límites de tamaño, versión y transacción protegen las decisiones confirmadas. La prueba incluye cancelación y conflicto. | Integridad de titularidad e historial | — | Conservar casos negativos con datos ficticios | Sin alta parcial, permiso duplicado ni movimiento repetido al recargar. |
| SE03 | S10 | Operación | Verificar IAM, reglas vigentes, acceso a secretos | Pendiente de verificar | [Procedimiento][fbguide], [parámetros de función][fn] | Fuentes definen referencias y alcance. La posesión de permisos y la configuración efectiva son datos operativos. | Capacidad real requiere comprobación institucional | P2 | Revisión privada por Sistemas al autorizarse | Constancia agregada de acceso necesario y denegación fuera de ámbito. |
| QA01 | S11 Pruebas | Angular y datos | Reproducir unitarias, integración, casos negativos y Edge | Cumple | [CI][ci], [ejecución en base][ciBase], [ejecución local][evidence] | Lockfiles separados, emulador con huella y suites por recorrido. Hay pruebas unitarias, de gateway y regresiones de navegador. | Regresiones detectables por capa | — | Mantener ambos trabajos | SHA y resultados de Angular y Edge asociados al PR. |
| QA02 | S11 | Reportes y filtros | Evidencia de estabilidad de geometría | Cumplimiento parcial | [Primer intento][fail], [reintento][retry], [comparador][filters] | El mismo SHA produjo medidas distintas. Pasar una ejecución posterior no identifica causa. | Reintentos retrasan la revisión | P2 | Guardar rectángulos, fuentes y animaciones del intento original | Explicar condición y conservar aserciones y comparación de nueve/cinco filtros. |
| QA03 | S11 | Gobierno de main | Diferenciar ejecución y obligatoriedad de los dos controles | Cumplimiento parcial | [Ruleset][protection], [workflow][ci] | Ambos corren, la regla exige Validación Angular. E2E Edge se revisa conforme a procedimiento. | Dependencia de verificación humana de Edge | P2 | Sistemas decide si formaliza el segundo control | Documentar decisión y verificar condiciones en la siguiente integración. |
| CO01 | S12 Continuidad | Estado vigente | Trazar autorización, base, commit, CI y siguiente responsable | Cumple | [Recibo #46][receipt], [estado][state], [ficha][adopt] | Cierre documental incorporado en la siguiente intervención significativa, con historia y entornos diferenciados. | Reanudación desde una revisión trazable | — | Vincular revisión de esta auditoría | Sistemas localiza el SHA, evidencia, límites y siguiente decisión. |
| CO02 | S12 | Operación 27-2 | Separar evidencia sintética y hito institucional | Cumple | [Dictamen del ciclo][readiness], [estado][state] | Dependencias del 30/12 y 04/01 permanecen explícitas. | Evita usar datos ficticios para decisiones institucionales | — | Mantener responsables y autorización separada | El primer corte institucional usa insumos oficiales verificados. |

[rutas]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/src/app/app.routes.ts#L10
[ts]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/tsconfig.json
[dir]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/src/app/features/admin/directory/directory.ts#L215
[academic]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/src/app/features/institutional/cycle-academics.ts#L48
[cutstore]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/src/app/core/institutional/cycle-cut-store.ts#L21
[population]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/src/app/core/reporting/population.ts
[rules]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/preview/functions/moodle/offering-rules.mjs
[theme]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/src/styles.scss#L8
[icons]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/src/app/shared/ui-icon/ui-icon.ts#L4
[scss]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/src/app/features/admin/directory/directory.scss
[table]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/src/app/shared/_report-table.scss
[shellcss]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/src/app/app.scss
[portalcss]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/preview/public/portal.css
[angular]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/angular.json#L36
[login]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/preview/public/ingreso.js#L4
[gateTest]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/preview/functions/gateway.test.mjs
[nav]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/src/app/core/navigation-context.ts#L24
[dhtml]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/src/app/features/admin/directory/directory.html#L13
[edgeDir]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/preview/functions/saeko-directory.browser.test.mjs#L28
[record]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/src/app/shared/record-list/record-list.ts#L97
[shell]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/src/app/app.html#L15
[chtml]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/src/app/features/admin/cycles/cycles.html
[cycleTest]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/preview/functions/cycles.test.mjs
[catalog]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/preview/functions/saeko-catalog.mjs
[saeko]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/preview/functions/saeko-catalog.test.mjs
[match]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/src/app/features/admin/cycle-match/cycle-match.ts#L72
[batchTest]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/preview/functions/moodle/cycle-batch.test.mjs
[calTest]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/e2e/calendar-import.spec.ts
[academichtml]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/src/app/features/institutional/cycle-academics.html#L313
[query]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/src/app/core/query-store.ts#L18
[guard]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/src/app/core/private-navigation.ts
[cycles]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/src/app/features/admin/cycles/cycles.ts#L80
[app]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/src/app/app.ts#L71
[registry]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/preview/functions/directory.mjs#L259
[batch]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/preview/functions/moodle/batch-store.mjs#L34
[matchServer]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/preview/functions/moodle/cycle-batch.mjs#L112
[firebase]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/firebase.json
[fbguide]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/docs/VISTA-FIREBASE.md
[cuts]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/preview/functions/moodle/academic-cuts.mjs
[cutsTest]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/preview/functions/academic-cuts.browser.test.mjs
[access]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/preview/functions/access.mjs#L35
[gate]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/preview/functions/gateway.mjs#L35
[fn]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/preview/functions/index.mjs
[ci]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/.github/workflows/ci.yml
[filters]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/scripts/vista-filtros.mjs#L37
[adopt]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/docs/ADOPCION-ESTANDAR.md
[readiness]: https://github.com/victoryama-wq/indicadores_academia/blob/59f4fa8d4facdb0b02e705a99cccb2c5f0b577c5/docs/AUDITORIA-PREPARACION-27-2.md
[inv]: INVENTARIO-COMPONENTES.md
[audit]: AUDITORIA-ESTANDAR-020.md
[state]: ESTADO-ACTUAL.md
[evidence]: evidencia-auditoria-020/README.md
[homepic]: evidencia-auditoria-020/inicio-demo-1440.png
[bench]: evidencia-auditoria-020/volumen.json
[esc]: evidencia-auditoria-020/escenarios.json
[overflow]: evidencia-auditoria-020/reporte-selector-375.png
[dialog]: evidencia-auditoria-020/exportacion-demo-768.png
[edge]: evidencia-auditoria-020/edge.json
[zoom]: evidencia-auditoria-020/ampliacion.json
[zoomPic]: evidencia-auditoria-020/error-zoom-nativo.png
[ciBase]: https://github.com/victoryama-wq/indicadores_academia/actions/runs/48842300974
[fail]: https://github.com/victoryama-wq/indicadores_academia/actions/runs/48796914800/job/150024381474
[retry]: https://github.com/victoryama-wq/indicadores_academia/actions/runs/48796914800/job/150028202291
[protection]: https://github.com/victoryama-wq/indicadores_academia/rules/26983172
[receipt]: https://github.com/victoryama-wq/indicadores_academia/pull/46#issuecomment-7630065083

### IMP-2026-12-17-003 · 0.3.0

AR02 y QA01 en catálogo ficticio cumplen la preservación de intervalos, cierres acotados, ediciones previas y restauración ante un reemplazo inválido. [Pruebas](../src/app/core/reporting/curriculum.spec.ts). Recuperación institucional pendiente de verificar. Insumos conserva la tarjeta, acciones y foco de M9. No se amplía el dictamen de accesibilidad.

### IMP-2026-12-17-004 · 0.3.0

[Regresiones sintéticas](../src/app/core/reporting/automation-lab.spec.ts). QA01 y AR02 cumplen el alcance ensayado sobre finalidad, plan y nota definitiva. SE03 continúa parcial. Otra cohorte genera cero adquisiciones. En un curso compartido, una cohorte autorizada recibe 21 pares de una sola persona tras 21 adquisiciones de módulo. La recuperación conserva el mismo contador y la revocación detiene el proceso. No equivale a llamadas HTTP reales. Verificar el adaptador de servidor y su legitimación antes de operar. Sin cambio de vista ni nuevo dictamen humano.

### IMP-2026-12-17-005 · Evidencia incremental 0.3.0

| Requisito | Resultado y alcance | Evidencia y aceptación pendiente |
|---|---|---|
| AR02 · Contratos | Cumplimiento parcial en calendario. Una edición externa vincula título, versión, fechas y pesos. Compatibilidad de p02 y simulación de 27-3 y 28-1. | [Contrato](REPORTES-INSUMOS-DEMO.md#calendario-versionado-de-laboratorio). El descubrimiento descarta la versión discordante. Pendientes autoridad de versiones y recuperación operativa por corte. |
| FT01 · Insumos | Se mantiene parcial global. Se comprueban en Edge la activación histórica, el aislamiento y el rechazo sin pérdida. | [Regresión](../e2e/calendar-import.spec.ts). Sin nueva UI ni acreditación institucional de otros ciclos. M9 mantiene pendiente la escucha humana. |

### IMP-2026-12-17-006 · AR02, FB03 y SE03

La [prueba de alteración y recuperación](../src/app/core/reporting/automation-lab.spec.ts) acredita integridad de calendario en laboratorio, incluida la comparación entre cursos. Cumplimiento parcial global. Falta provisionar y proteger el manifiesto institucional junto con las revisiones del corte.
