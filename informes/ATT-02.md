# Informe de Ejecución - Tarea ATT-02

**Fecha:** 2026-12-09
**Estado:** COMPLETADO
**Identificador:** ATT-02

## Descripción de la Tarea

Consultar la lista de inscritos de un evento con su estado de asistencia: `ASISTIO`, `NO_ASISTIO` o `PENDIENTE`. Solo para el organizador dueño del evento o un administrador.

## Qué se Ejecutó Realmente

### 1. Archivos modificados

- `backend/src/modules/attendance/attendance.service.js` — `listarAsistenciaEvento`: 404 si el evento no existe, 403 si no es dueño ni administrador, lista de inscripciones `ACTIVA` con usuario y asistencia, y un resumen.
- `backend/src/modules/attendance/attendance.controller.js` — controlador `listar`.
- `backend/src/modules/events/event.routes.js` — `GET /events/:id/attendance` con `requerirRol('ORGANIZADOR', 'ADMINISTRADOR')`.
- `backend/tests/attendance.list.test.js` (nuevo) — 8 pruebas.
- `informes/ATT-02.md` — este informe.

### 2. Respuesta

```json
{
  "evento": { "id": "evt-1", "titulo": "Hackathon UniEvents 2026" },
  "resumen": { "total": 1, "asistieron": 1, "noAsistieron": 0, "pendientes": 0 },
  "inscritos": [
    {
      "inscripcionId": "...",
      "usuario": { "id": "...", "nombre": "Ana Gómez", "correo": "ana.alumna@correo.edu" },
      "estado": "ASISTIO",
      "fechaRegistro": "2026-12-09T01:05:56.672Z"
    }
  ]
}
```

- Solo aparecen inscripciones `ACTIVA`; las canceladas quedan fuera.
- Los inscritos vienen ordenados por nombre.

Decisión: el plan menciona también al "docente supervisor", pero el modelo no tiene campo de supervisor. La tarea pedida dice "organizador del evento o administrador", así que un `DOCENTE` recibe 403. Para supervisores haría falta agregar ese campo al esquema.

### 3. Pruebas ejecutadas y salidas reales

```
$ npm test
PASS tests/auth.middleware.test.js
PASS tests/attendance.list.test.js
PASS tests/inscriptions.cancel.test.js
PASS tests/auth.register.test.js
PASS tests/inscriptions.create.test.js
PASS tests/attendance.mark.test.js
PASS tests/events.list.test.js
PASS tests/events.manage.test.js
PASS tests/auth.login.test.js
PASS tests/auth.profile.test.js

Test Suites: 10 passed, 10 total
Tests:       104 passed, 104 total
EXIT_TEST=0
```

Flujo HTTP real con el evento `evt-1`, Ana inscrita y su asistencia marcada por Marta:

```
$ GET /events/evt-1/attendance  (docente)
{"error":{"mensaje":"No tienes permiso para esta accion."}} [403]

$ GET /events/evt-1/attendance  (organizadora)
{"evento":{"id":"evt-1","titulo":"Hackathon UniEvents 2026"},
"resumen":{"total":1,"asistieron":1,"noAsistieron":0,"pendientes":0},
"inscritos":[{"inscripcionId":"cmxfffwqo0000gsuluy2fz9sj",
"usuario":{"id":"cmxfbz4q20000h8uldhfcun59","nombre":"Ana Gómez","correo":"ana.alumna@correo.edu"},
"estado":"ASISTIO","fechaRegistro":"2026-12-09T01:05:56.672Z"}]} [200]

$ GET /events/no-existe/attendance
{"error":{"mensaje":"Evento no encontrado."}} [404]
```

Limpieza: `INSCRIPCIONES_BORRADAS=1 ASISTENCIAS=0 INSCRIPCIONES=0`. La base volvió a su estado de semilla.

### 4. Cobertura de las pruebas

- 401 sin sesión.
- 403 para alumno, docente y organizador que no es dueño.
- 404 con evento inexistente.
- 200 para el organizador con 3 inscritos activos: `ASISTIO`, `NO_ASISTIO` y `PENDIENTE`.
- Resumen con los tres conteos correctos.
- La inscripción cancelada no aparece.
- Orden por nombre.
- 200 para administrador en un evento ajeno.

## Qué No se Ejecutó (Pendiente)

- "Docente supervisor": requiere un campo nuevo en el modelo; no se agregó.
- Interfaz de asistencia con la API: PENDIENTE (integración).
- Exportación a CSV o PDF: fuera de esta tarea.

## Estado de Validación

- ✅ 104/104 pruebas pasan.
- ✅ Lista de inscritos con estado y fecha.
- ✅ Acceso solo para organizador dueño o administrador.
- ✅ La inscripción cancelada no aparece.
- ❌ Pantalla de asistencia con la API: falta.

## Commit Sugerido

`feat: consultar asistencia de un evento`

## Próximos Pasos Dependientes

- REP-01: reporte de participación personal.
- REP-02: reporte global de participación.
