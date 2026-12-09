# Tarjetas de Academia en Edge · 8 de diciembre de 2026

Capturas de la compilación privada local con sesión y datos ficticios. La referencia usa `01f9617`. El navegador conserva la densidad y escala predeterminadas. La página de Inicio sin insumos tiene seis indicadores de estado.

| Antes a 320 px | Corrección a 320 px |
| --- | --- |
| ![Texto fuera de las tarjetas](antes-320.png) | ![Seis estados completos en una columna](despues-320.png) |

| Inicio a 360 px | Detalle docente a 375 px | Seguimiento a 320 px |
| --- | --- | --- |
| ![Cifras y estados juntos](inicio-complete-360.png) | ![Cifras con cero](docentes-d02-demo-375.png) | ![Sin criterio de plazo y cero](plazos-320.png) |

La prueba de `scripts/vista-tarjetas.mjs` falló en los seis valores originales a 320 px. También se observó el problema en dos tarjetas al combinar texto y números. La prueba revisa los rectángulos del contenido dentro de cada tarjeta y el tamaño desplazable de sus etiquetas, valores y notas. El ancho total del documento por sí solo no detectaba este defecto.

Para reproducir las capturas usa la [guía de Linux](../VALIDACION-LINUX.md). Las evidencias autenticadas del dominio se mantienen fuera de Git.
