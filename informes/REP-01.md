# Informe de Ejecución - Tarea REP-01

**Fecha:** 2026-12-09
**Estado:** COMPLETADO
**Identificador:** REP-01

## Descripción de la Tarea

`GET /reports/my-participation`: devuelve al usuario autenticado su historial de eventos inscritos, con el estado de la inscripción y de la asistencia. Cada usuario ve solo sus datos.

## Qué se Ejecutó Realmente

### 1. Archivos creados o modificados

- `backend/src/modules/reports/report.service.js` (nuevo) — `reportePersonal`.
- `backend/src/modules/reports/report.controller.js` (nuevo) — controlador `miParticipacion`.
- `backend/src/modules/reports/report.routes.js` (nuevo) — `GET /reports/my-participation` con `autenticar`.
- `backend/src/app.js` — monta `/reports`.
- `backend/tests/reports.personal.test.js` (nuevo) — 6 pruebas.
- `informes/REP-01.md` — este informe.

### 2. Respuesta

- `usuario`: id, nombre, correo y rol.
- `resumen`: total, activas, canceladas, asistidos, noAsistidos, pendientes y `tasaAsistencia` (asistidos sobre inscripciones activas).
- `eventos`: una fila por inscripción, con `inscripcionId`, `estadoInscripcion` (`ACTIVA`/`CANCELADA`), `fechaInscripcion`, `asistencia` (`ASISTIO`/`NO_ASISTIO`/`PENDIENTE`), `fechaAsistencia` y los datos del evento.

Los eventos vienen ordenados por fecha del evento, del más reciente al más antiguo. El id del usuario sale del JWT, así que no se puede pedir el reporte de otra persona.

### 3. Pruebas ejecutadas y salidas reales

```
$ npm test
PASS tests/auth.middleware.test.js
PASS tests/auth.register.test.js
PASS tests/events.list.test.js
PASS tests/inscriptions.cancel.test.js
PASS tests/attendance.list.test.js
PASS tests/attendance.mark.test.js
PASS tests/reports.personal.test.js
PASS tests/events.manage.test.js
PASS tests/inscriptions.create.test.js
PASS tests/auth.login.test.js
PASS tests/auth.profile.test.js

Test Suites: 11 passed, 11 total
Tests:       110 passed, 110 total
EXIT_TEST=0
```

Flujo HTTP real con el servidor en `127.0.0.1:3000`:

```
$ GET /reports/my-participation  (docente sin inscripciones)
usuario=carlos.docente@correo.edu eventos=0
{"total":0,"activas":0,"canceladas":0,"asistidos":0,"noAsistidos":0,"pendientes":0,"tasaAsistencia":0}

$ GET /reports/my-participation  (Ana, con una inscripción y asistencia marcada)
{"usuario":{"id":"cmxfbz4q20000h8uldhfcun59","nombre":"Ana Gómez",
"correo":"ana.alumna@correo.edu","rol":"ALUMNO"},
"resumen":{"total":1,"activas":1,"canceladas":0,"asistidos":1,"noAsistidos":0,
"pendientes":0,"tasaAsistencia":100},
"eventos":[{"inscripcionId":"cmxffpjt900012kul1ggpm1ts","estadoInscripcion":"ACTIVA",
"asistencia":"ASISTIO","fechaAsistencia":"2026-12-09T01:13:26.716Z",
"evento":{"titulo":"Evento REP01 HTTP",...}}]} [200]
```

Limpieza: `EVENTOS_BORRADOS=1 ASISTENCIAS=0 INSCRIPCIONES=0`. La base volvió a su estado de semilla.

### 4. Cobertura de las pruebas

- 401 sin sesión.
- 4 inscripciones del usuario: una asistida, una no asistida, una pendiente y una cancelada; cada estado se devuelve bien.
- Orden por fecha descendente.
- Resumen exacto: total 4, activas 3, canceladas 1, asistidos 1, noAsistidos 1, pendientes 1, tasa 33.3.
- Usuario sin inscripciones: lista vacía y tasa 0.
- El token de otro alumno devuelve solo su propia inscripción.

## Qué No se Ejecutó (Pendiente)

- Exportación a CSV o PDF del reporte personal: no pedida; la exportación se trata en REP-02.
- Interfaz de "Mis reportes" con datos reales: PENDIENTE (integración).

## Estado de Validación

- ✅ 110/110 pruebas pasan.
- ✅ El reporte devuelve solo datos del usuario autenticado.
- ✅ Estado de inscripción y asistencia por evento.
- ✅ Resumen con tasa de asistencia.
- ❌ Pantalla de reportes con la API: falta.

## Commit Sugerido

`feat: reporte de participación personal`

## Próximos Pasos Dependientes

- REP-02: reporte global de participación (administrador).
