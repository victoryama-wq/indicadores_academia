# Validación local desde Ubuntu

## Elegir la copia

Para continuar la revisión conjunta del 7 de diciembre de 2026, usa la copia de integración. La carpeta original sigue en `main`. Antes de repetir una integración comprueba `git worktree list` y el estado de la copia. La aplicación publicada corresponde a `01f9617`. Consulta el [estado de publicación](ESTADO-ACTUAL.md) antes de trabajar sobre la rama.

```bash
cd ~/.codex/worktrees/academia-30-31/indicadores_academia
git status --short --branch
git diff --stat main
. "$HOME/.nvm/nvm.sh"
nvm use 24.14.1
node -v
npm -v
```

Se esperan Node 24.14.1 y npm 11.11.0. La terminal de una aplicación de escritorio puede iniciar con otro Node. La selección de NVM afecta a la sesión. Los comandos siguientes se ejecutan desde la raíz del worktree.

## Preparar una copia nueva

Cada copia necesita sus propios módulos. La candidata actual ya los tiene. Para una instalación nueva, conserva los dos lockfiles y verifica que el último comando no muestre diferencias.

```bash
nvm use 24.14.1
npm ci
nvm use 22.23.5
npm ci --engine-strict --prefix preview/functions
nvm use 24.14.1
git diff --exit-code main -- package-lock.json preview/functions/package-lock.json
```

La demo arranca con `npm start` en [127.0.0.1:4300](http://127.0.0.1:4300). Usa un solo worktree a la vez en ese puerto. Detén el servidor antes de los E2E.

## Reproducir las pruebas

En el equipo recuperado, `P` apunta al lanzador externo de la auditoría de Ubuntu. Requiere su carpeta hermana `tools` y `bwrap`. Monta Edge estable en la ruta del canal `msedge` solo dentro de la prueba. La opción `ciclo` comprueba el SHA-256 del JAR 1.22.0, arranca Java 21 en loopback, ejecuta la suite con un proyecto ficticio y detiene el emulador. Comprueba que los puertos estén libres antes de iniciar.

```bash
P="$HOME/Desarrollo/auditoria-indicadores-20261207/pruebas-locales.sh"
ss -ltn '( sport = :4300 or sport = :18481 )'
bash "$P" version
nvm use 24.14.1
npm run build
npm test
npm run test:dependencies
npm run test:moodle
npm run build:vista
nvm use 22.23.5
node --test preview/functions/gateway.test.mjs \
  preview/functions/moodle/unit-activities.test.mjs scripts/unit-report.test.mjs
bash "$P" ciclo
nvm use 24.14.1
bash "$P" e2e
bash "$P" moodle
bash "$P" vista
```

Con Edge instalado en el sistema, los equivalentes son `npm run test:e2e` y `npm run test:moodle:ui` con Node 24, y `npm run test:vista:ui` con Node 22. Para un equipo sin el lanzador, usa el paso de Firestore de [CI](../.github/workflows/ci.yml), definiendo las rutas temporales y de Java 21 de ese equipo. Comprueba la huella antes de iniciar el JAR y usa únicamente `FIRESTORE_EMULATOR_HOST=127.0.0.1:18481`. Una prueba omitida por ausencia del emulador no valida la persistencia.

## Evidencia de la candidata

El lanzador de recuperación limpia el entorno. Para generar capturas con Edge portátil, usa el lanzador de evidencias guardado con el informe local. Con Edge instalado directamente, usa estas variables para la suite privada.

```bash
nvm use 22.23.5
destino=$(mktemp -d "$HOME/Desarrollo/capturas-academia.XXXXXXXX")
VISTA_CAPTURAS_FILTROS="$destino" VISTA_CAPTURAS_CICLO="$destino" npm run test:vista:ui
nvm use 24.14.1
```

- **Filtros.** En Inicio, Grupos y asignaturas, Seguimiento docente y Reportes, la suite contrasta las posiciones relativas y dimensiones de los campos contra la referencia simulada a 1440, 375 y 320 px. Repite con el ciclo vacío y con cruce, y abre el editor de fecha sin mover la cuadrícula. [Referencia del PR #30](evidencia-filtros-institucionales/README.md).
- **Ensayo 27-1.** El caso sintético compartido por Node y Edge tiene 20 entregas. Una está calificada en la actividad y las 19 pendientes tienen nota en el libro, incluida una de cero. El avance es 1/20 = 5 %. Abrir el 19, revisar las filas y volver debe devolver el foco a la cifra, mantener el corte y conservar «Actividad integradora (Tarea)».
- **Operativo 27-2.** Cambiar el ciclo elimina el detalle anterior y presenta la lectura de prueba de dos estudiantes, dos calificadas y una pendiente, con 67 % de avance. El corte de enero corresponde a la simulación. La cobertura de grupo sin padrón conciliado sigue por confirmar.

El navegador utiliza identidades y respuestas ficticias incluso cuando la interfaz muestra «Moodle real». No se necesitan sesiones operativas, insumos oficiales ni secretos para estas pruebas. La [guía de Firebase](VISTA-FIREBASE.md) separa la configuración de una futura publicación de las comprobaciones locales.

## Tarjetas compartidas

Compila con `npm run build:vista` y Node 24. Selecciona Node 22 y ejecuta `npm run test:vista:ui` con Edge disponible. Para guardar capturas ficticias, define `VISTA_CAPTURAS_TARJETAS` con un directorio de salida fuera del repositorio y permiso de escritura para el navegador. El lanzador aislado de Ubuntu necesita montar ese directorio y pasar la variable al entorno aislado.

La prueba recorre Inicio con y sin insumos, Inicio simulado y los detalles de grupo, asignatura, actividad y docente a 320, 360, 375, 390, 768, 1024 y 1440 px. Comprueba también «Sin criterio de plazo» en las celdas de Seguimiento docente. [Comparación con datos de prueba](evidencia-tarjetas/README.md).
