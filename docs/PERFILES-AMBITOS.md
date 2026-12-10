# Asignaciones de acceso institucional

La candidata del [directorio institucional](DIRECTORIO.md) sustituye el parámetro de lectores por asignaciones persistentes desde la aplicación. El siguiente procedimiento corresponde a la revisión publicada.

Sistemas conserva el UID administrador en `VISTA_SISTEMAS_UID`. Para cada lector debe entregar por un canal privado el UID de Firebase Authentication, el correo institucional verificado asociado al ingreso con Google, el perfil aprobado, el estado activo y todas las combinaciones autorizadas de ciclo, carrera, modalidad y grupo. Registrar quién autorizó cada asignación, su vigencia y quién ejecutará su baja. El servidor lee la configuración privada `VISTA_AMBITOS` de la función. El valor inicial es un objeto vacío. La activación o revocación de una asignación requiere aplicar la configuración de la función y revisar la revisión que recibe tráfico. Para revocación urgente Sistemas también puede revocar la sesión Firebase.

Ejemplo exclusivamente ficticio del contenido de ese parámetro:

```json
{
  "uid-coordinacion-ficticio": {
    "role": "coordinacion", "active": true,
    "grants": [{"cycle":"p02","program":"DEMO","modality":"Virtual","group":"27-2 DEMO A"}]
  },
  "uid-direccion-ficticio": {
    "role": "direccion", "active": true,
    "grants": [{"cycle":"p02","program":"DEMO","modality":"Presencial","group":"*"}]
  }
}
```

El ciclo es `p01` o `p02`. Usar la clave de carrera normalizada del cruce SPAI, la modalidad y las etiquetas exactas de grupo. Cada entrada autoriza su combinación completa. Un asterisco requiere aprobación expresa sobre todos los valores de esa dimensión. Para una impartición compartida hay que autorizar todos sus grupos dentro de la carrera y modalidad correspondientes antes de entregar cifras del curso. Las incidencias agrupadas solo por carrera requieren acceso a todas sus modalidades y grupos. Un filtro de pantalla puede reducir la selección. El ámbito procede exclusivamente del servidor.

Sistemas opera el cruce y el piloto técnico. Coordinación y Dirección consultan las cuatro vistas y el detalle de las imparticiones autorizadas. El ensayo de Unidad 1 requiere un vínculo vigente y autorizado al curso de control. Las rutas de administración y el piloto técnico requieren Sistemas. La demo sigue usando sus perfiles ficticios.

La prueba de Firestore emulado prepara tres cursos, uno compartido, con una entrega pendiente por curso. Sistemas recibe tres cursos y tres pendientes, Coordinación uno y uno, Dirección otro curso y un pendiente. La prueba comprueba también el detalle directo, el filtro amplio, la baja de una asignación y el acceso a rutas exclusivas de Sistemas. El recorrido Edge de la vista privada comprueba los cuatro módulos y el enlace directo a una asignatura con identidades ficticias.

En Edge, las dos identidades lectoras establecen su sesión mediante `POST /sesion`. El artefacto **playwright-edge** incluye las capturas de Reportes de ambas sesiones en `test-results/perfiles/`. La autorización se aplica a la impartición completa definida por SPAI. Una asignación de acceso no acredita la matrícula ni habilita indicadores de población por grupo.
