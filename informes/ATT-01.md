# Informe de Ejecución - Tarea ATT-01

**Fecha:** 2026-12-09
**Estado:** COMPLETADO
**Identificador:** ATT-01

## Descripción de la Tarea

Marcar si un inscrito asistió o no. Solo el organizador dueño del evento o un administrador. Guardar la fecha y la hora del marcaje. No permitir cambios después del cierre del evento.

## Qué se Ejecutó Realmente

### 1. Archivos creados o modificados

- `backend/src/modules/attendance/attendance.dto.js` (nuevo) — `asistio` debe ser booleano, sin campos extra.
- `backend/src/modules/attendance/attendance.service.js` (nuevo) — `marcarAsistencia` con permisos, estado de la inscripción, cierre del evento y `upsert`.
- `backend/src/modules/attendance/attendance.controller.js` (nuevo) — controlador `marcar`.
- `backend/src/modules/attendance/attendance.routes.js` (nuevo) — `PATCH /attendance/:inscriptionId` con `requerirRol('ORGANIZADOR', 'ADMINISTRADOR')`.
- `backend/src/app.js` — monta `/attendance`.
- `backend/tests/attendance.mark.test.js` (nuevo) — 10 pruebas.
- `informes/ATT-01.md` — este informe.

### 2. Reglas

| Caso | Respuesta |
|---|---|
| Sin sesión | 401 |
| Rol alumno o docente | 403 (middleware de rol) |
| Organizador de otro evento | 403 |
| Inscripción inexistente | 404 |
| Inscripción cancelada | 400 `La inscripcion no esta activa.` |
| Evento ya cerrado | 400 `El evento ya cerro; no se puede cambiar la asistencia.` |
| `asistio` no booleano | 400 |
| Todo correcto | 200 con la asistencia |

- Una inscripción tiene una sola asistencia: el `upsert` la crea la primera vez y la corrige después. Cada marcaje guarda `fechaRegistro` y quién lo hizo (`registradoPorId`).
- El cierre se calcula como el día del evento más `horaFin`, en UTC. El marcaje se rechaza si la hora actual ya pasó ese momento.

### 3. Pruebas ejecutadas y salidas reales

```
$ npm test
PASS tests/auth.middleware.test.js
PASS tests/auth.register.test.js
PASS tests/events.list.test.js
PASS tests/attendance.mark.test.js
PASS tests/inscriptions.cancel.test.js
PASS tests/events.manage.test.js
PASS tests/inscriptions.create.test.js
PASS tests/auth.login.test.js
PASS tests/auth.profile.test.js

Test Suites: 9 passed, 9 total
Tests:       96 passed, 96 total
EXIT_TEST=0
```

Flujo HTTP real con el servidor en `127.0.0.1:3000`:

```
Evento=cmxff0sn000006sul28q4473g
Inscripcion=cmxff0tba00016sulxkmbmr6c

$ PATCH /attendance/<inscripcion>  (alumna)
{"error":{"mensaje":"No tienes permiso para esta accion."}} [403]

$ PATCH /attendance/<inscripcion>  (docente)
{"error":{"mensaje":"No tienes permiso para esta accion."}} [403]

$ PATCH /attendance/<inscripcion>  (organizadora, asistio=true)
{"asistencia":{"id":"cmxff0tu100026sulvxvfnqjs","asistio":true,
"fechaRegistro":"2026-12-09T00:54:12.727Z","inscripcionId":"cmxff0tba00016sulxkmbmr6c",
"registradoPor":{"id":"cmxfbz4r70002h8ulyeb47nts","nombre":"Marta Ruiz"}}} [200]

$ PATCH /attendance/<inscripcion>  (organizadora, asistio=false)
{"asistencia":{...,"asistio":false,"fechaRegistro":"2026-12-09T00:54:12.906Z",...}} [200]

$ PATCH /attendance/<inscripcion>  (asistio="si")
{"error":{"mensaje":"Datos invalidos.","detalles":{"asistio":"El campo asistio debe ser true o false."}}} [400]
```

Limpieza: `EVENTOS_BORRADOS=1 ASISTENCIAS=0 INSCRIPCIONES=0`. La base volvió a su estado de semilla.

### 4. Cobertura de las pruebas

- 401 sin sesión; 403 para alumno y para otro organizador.
- 200 al marcar como organizador, con fecha dentro del rango de la petición y `registradoPor` correcto.
- Corrección a `false` sin crear una segunda fila.
- 200 para administrador en un evento ajeno.
- 404 con inscripción inexistente; 400 con inscripción cancelada.
- 400 al marcar en un evento ya cerrado (fecha 2020).
- 400 con `asistio: "si"`.

## Qué No se Ejecutó (Pendiente)

- Consultar la lista de asistencia del evento: PENDIENTE (ATT-02).
- Interfaz de asistencia con datos reales: PENDIENTE (integración).
- Notificaciones: fuera de la fase 1.

## Estado de Validación

- ✅ 96/96 pruebas pasan.
- ✅ El organizador dueño marca asistencia con fecha y hora.
- ✅ Otro organizador no dueño recibe 403.
- ✅ No se puede marcar después del cierre del evento.
- ✅ Una sola asistencia por inscripción, con corrección permitida.
- ❌ Pantalla de asistencia con la API: falta.

## Commit Sugerido

`feat: registro de asistencia por organizador`

## Próximos Pasos Dependientes

- ATT-02: `GET /events/:id/attendance` para consultar inscritos y su asistencia.
