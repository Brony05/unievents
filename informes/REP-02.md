# Informe de Ejecución - Tarea REP-02

**Fecha:** 2026-12-09
**Estado:** COMPLETADO
**Identificador:** REP-02

## Descripción de la Tarea

Reportes globales de participación para el administrador: `GET /reports/global` con métricas globales y exportación a CSV y PDF. Además, definir qué reportes ve el organizador y el docente según `docs/matriz_actores.md`.

## Permisos Definidos (según matriz_actores.md)

| Actor | Reportes | Exportación |
|-------|----------|-------------|
| Administrador | Global, de cualquier evento y resumen de todos los eventos | Global y por evento (CSV/PDF) |
| Organizador | Reporte y resumen de sus propios eventos | Sus propios eventos (CSV/PDF) |
| Docente | Solo su participación personal (`/reports/my-participation`) | Ninguna |
| Alumno | Solo su participación personal | Ninguna |

El docente "supervisor" de la matriz no se implementó porque el modelo no tiene un campo de supervisor. Para eso hace falta una tarea aparte con cambio de esquema.

## Qué se Ejecutó Realmente

### 1. Dependencias instaladas (versiones verificadas con `npm view`)

- `pdfkit@0.21.0` (última estable).
- `json2csv@5.0.7` (última estable de la serie 5; la 6.x es `6.0.0-alpha.2`, una alfa, y no se usó).

### 2. Archivos creados o modificados

- `backend/src/modules/reports/report.service.js` — `metricasGlobales`, `reporteEvento` y `resumenEventosPropios`.
- `backend/src/modules/reports/report.export.js` (nuevo) — `generarCSV` con json2csv y `generarPDF` con pdfkit.
- `backend/src/modules/reports/report.controller.js` — controladores global, exportaciones, evento y mis eventos.
- `backend/src/modules/reports/report.routes.js` — rutas nuevas con control por rol.
- `backend/tests/reports.global.test.js` (nuevo) — 19 pruebas.
- `backend/package.json` y `backend/package-lock.json` — nuevas dependencias.
- `informes/REP-02.md` — este informe.

### 3. Endpoints

- `GET /reports/global` — administrador. Devuelve `resumen` (eventos, inscritos, asistidos, no asistidos, pendientes, canceladas, tasa de asistencia y tasa de no presentación), `eventosMasPopulares` (top 5) y `eventos` con el conteo de cada evento.
- `GET /reports/global/export?formato=csv|pdf` — administrador.
- `GET /reports/events/:id` — organizador dueño o administrador. Usa la lista de asistencia de ATT-02.
- `GET /reports/events/:id/export?formato=csv|pdf` — organizador dueño o administrador.
- `GET /reports/my-events` — resumen de los eventos propios; el administrador ve todos.

Un formato distinto de `csv` o `pdf` responde 400.

### 4. Pruebas ejecutadas y salidas reales

```
$ npm test
PASS tests/auth.register.test.js
PASS tests/events.list.test.js
PASS tests/attendance.mark.test.js
PASS tests/inscriptions.cancel.test.js
PASS tests/attendance.list.test.js
PASS tests/inscriptions.create.test.js
PASS tests/auth.profile.test.js
PASS tests/reports.global.test.js
PASS tests/events.manage.test.js
PASS tests/auth.login.test.js
PASS tests/reports.personal.test.js
PASS tests/auth.middleware.test.js

Test Suites: 12 passed, 12 total
Tests:       129 passed, 129 total
EXIT_TEST=0
```

Flujo HTTP real con el servidor en `127.0.0.1:3000` y un evento de prueba con dos inscritos:

```
$ GET /reports/global  (administrador)
resumen={"totalEventos":7,"eventosPublicados":7,"totalInscritos":1,"totalAsistidos":1,
"totalNoAsistidos":0,"totalPendientes":0,"totalCanceladas":0,
"tasaAsistencia":100,"tasaNoPresentacion":0}
populares=[{"eventoId":"...","titulo":"Evento REP02 HTTP","inscritos":1,"asistidos":1,"tasaAsistencia":100}]

$ GET /reports/global  (docente)
{"error":{"mensaje":"No tienes permiso para esta accion."}} [403]

$ GET /reports/global/export?formato=csv  (administrador)
Content-Type: text/csv; charset=utf-8
Content-Disposition: attachment; filename="reporte-global-2026-12-09.csv"
"titulo","tipo","estado","fecha","inscritos","asistidos","noAsistidos","pendientes","tasaAsistencia"
"Evento REP02 HTTP","DEPORTIVO","PUBLICADO","2033-11-01",1,1,0,0,100

$ GET /reports/global/export?formato=pdf  (administrador)
bytes=2561, comienza con %PDF

$ GET /reports/events/<id>/export?formato=csv  (organizadora)
"nombre","correo","estado","fechaRegistro"
"Ana Gómez","ana.alumna@correo.edu","ASISTIO","2026-12-09T04:20:19.468Z"

$ GET /reports/my-events  (organizadora)
totalEventos=7 inscritos=1 asistidos=1

$ GET /reports/global/export?formato=xlsx
{"error":{"mensaje":"Formato no valido. Usa csv o pdf."}} [400]
```

Texto extraído del PDF global con `pdftotext -enc UTF-8`:

```
Reporte global de participacion - UniEvents
Generado: 2026-12-09T04:22:16.443Z
Eventos: 7 (publicados: 7)
Inscripciones activas: 1
Asistidos: 1 No asistidos: 0 Pendientes: 0
Tasa de asistencia: 100% No presentacion: 0%

titulo                              tipo        estado     fecha       inscritos  ...
Evento REP02 HTTP                   DEPORTIVO   PUBLICADO  2033-11-01  1          ...
Maratón 5K Universitaria            DEPORTIVO   PUBLICADO  2027-03-22  0          ...
```

Texto extraído del PDF del evento:

```
Asistencia del evento - Evento REP02 HTTP
Evento: Evento REP02 HTTP
Fecha: 2033-11-01 Lugar: Sala HTTP REP02
Inscritos: 1 Asistieron: 1 No asistieron: 0 Pendientes: 0

nombre        correo                 estado   fechaRegistro
Ana Gómez     ana.alumna@correo.edu  ASISTIO  2026-12-09 04:20
```

Limpieza: `EVENTOS_BORRADOS=1 ASISTENCIAS=0 INSCRIPCIONES=0`. La base volvió a su estado de semilla.

### 5. Cobertura de las pruebas

- 401 sin sesión y 403 para organizador, docente y alumno en `/reports/global`.
- Métricas globales y conteos por evento (3 inscritos, 2 asistidos, tasa 66.7).
- Top 5 de eventos populares ordenado.
- CSV global con encabezados y datos.
- PDF global con cabecera `%PDF` y más de 1000 bytes.
- 400 con formato desconocido.
- Reporte de evento: dueño 200, otro organizador 403, docente 403, administrador 200.
- Exportaciones del evento en CSV y PDF.
- `/reports/my-events`: el organizador ve solo lo suyo y el administrador ve todo; el docente recibe 403.

## Qué No se Ejecutó (Pendiente)

- Revisión visual del PDF: no hay herramienta de render en este equipo (`pdftoppm` no está instalado). Verifiqué el contenido con `pdftotext`, que mostró el texto y los acentos correctos, pero no vi el diseño de la página.
- Docente supervisor: falta el campo en el modelo.
- Log de auditoría de exportaciones (CF-07 de la matriz): fuera de esta tarea.
- Interfaz de reportes con la API: PENDIENTE (integración).

## Estado de Validación

- ✅ 129/129 pruebas pasan.
- ✅ Métricas globales solo para administrador.
- ✅ Exportación CSV y PDF funcionan por HTTP.
- ✅ Organizador limitado a sus propios eventos.
- ❌ Diseño del PDF no visto; solo texto verificado.
- ❌ Pantalla de reportes con la API: falta.

## Commit Sugerido

`feat: reportes globales de participación con exportación PDF (pdfkit) y CSV`

## Próximos Pasos Dependientes

- Integración del frontend con la API real (última tarea del plan pendiente).
