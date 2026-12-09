# Informe de Ejecución - Tarea EVT-02

**Fecha:** 2026-12-09
**Estado:** COMPLETADO
**Identificador:** EVT-02

## Descripción de la Tarea

Crear, editar y cancelar eventos. Solo el organizador dueño del evento o un administrador puede gestionarlo. La cancelación solo cambia el estado.

## Qué se Ejecutó Realmente

### 1. Archivos modificados

- `backend/src/modules/events/event.dto.js` — `crearEventoSchema` (todos los campos obligatorios, `estado` inicial opcional `BORRADOR`/`PUBLICADO`, hora de fin posterior a la de inicio) y `editarEventoSchema` (campos opcionales, al menos uno, sin `estado`).
- `backend/src/modules/events/event.service.js` — `crearEvento`, `editarEvento`, `cancelarEvento` y la comprobación de dueño o administrador.
- `backend/src/modules/events/event.controller.js` — controladores `crear`, `editar`, `cancelar`.
- `backend/src/modules/events/event.routes.js` — rutas nuevas con `requerirRol('ORGANIZADOR', 'ADMINISTRADOR')`.
- `backend/tests/events.manage.test.js` (nuevo) — 14 pruebas.
- `informes/EVT-02.md` — este informe.

### 2. Rutas y reglas

| Método y ruta | Quién | Regla |
|---|---|---|
| `POST /events` | ORGANIZADOR o ADMINISTRADOR | Crea en `BORRADOR` por defecto; puede pedir `PUBLICADO` |
| `PUT /events/:id` | dueño o ADMINISTRADOR | Edita campos opcionales; no acepta `estado` |
| `PATCH /events/:id/cancel` | dueño o ADMINISTRADOR | Cambia el estado a `CANCELADO`; sin notificaciones |

- Si hay inscripciones `ACTIVA`, no se puede cambiar `fecha`, `cupo` ni `lugar` (responde 400 con el número de inscripciones activas). Los demás campos sí se pueden editar.
- Cancelar dos veces responde 400 `El evento ya esta cancelado.`
- Evento inexistente → 404. Rol sin permiso → 403.

### 3. Pruebas ejecutadas y salidas reales

```
$ npm test
PASS tests/auth.middleware.test.js
PASS tests/events.list.test.js
PASS tests/auth.register.test.js
PASS tests/events.manage.test.js
PASS tests/auth.login.test.js
PASS tests/auth.profile.test.js

Test Suites: 6 passed, 6 total
Tests:       70 passed, 70 total
EXIT_TEST=0
```

Flujo HTTP real con el servidor en `127.0.0.1:3000`:

```
loginOrg=[200] loginAlumno=[200]

$ POST /events  (alumno)
{"error":{"mensaje":"No tienes permiso para esta accion."}} [403]

$ POST /events  (organizador)
{"evento":{"id":"cmxfe8afr0000coulendbmcio","titulo":"Prueba HTTP EVT02",...,
"cupo":10,"estado":"BORRADOR",...,"organizador":{"nombre":"Marta Ruiz",...},"inscritos":0}}

$ PUT /events/<id>  (título y cupo)
{"evento":{...,"titulo":"Prueba HTTP EVT02 editado",...,"cupo":25,...}}

$ PUT /events/<id>  (horaInicio 25:00)
{"error":{"mensaje":"Datos invalidos.","detalles":{"horaInicio":"La hora debe tener el formato HH:MM (24 horas)."}}} [400]

$ PATCH /events/<id>/cancel
{"evento":{...,"estado":"CANCELADO",...}} [200]

$ PATCH /events/<id>/cancel  (otra vez)
{"error":{"mensaje":"El evento ya esta cancelado."}} [400]
```

Limpieza: `EVENTOS_BORRADOS=1 TOTAL_EVENTOS=6`. La base volvió a tener solo los seis eventos de la semilla.

### 4. Problema encontrado

La primera corrida falló en la prueba del administrador: usaba un `userId` inventado y la base rechazó la clave foránea de `organizadorId` con un 500. Corregí la prueba para crear un administrador real en la base. No fue un error del código de producción: un token con un id que no existe no puede crear eventos porque toda fila necesita un organizador real.

### 5. Cobertura de las pruebas

- 401 sin sesión; 403 para alumno y para otro organizador.
- Creación en borrador, creación publicada por administrador.
- Validación: título corto, cupo 0, horas al revés y estado inicial inválido.
- Edición por dueño y por administrador; 404 con id inexistente; `estado` rechazado por `PUT`.
- Bloqueo de fecha, cupo y lugar con inscripciones activas; título sí se edita.
- Cancelación por dueño, doble cancelación y 404.

## Qué No se Ejecutó (Pendiente)

- Notificación por correo al cancelar: fuera de la fase 1, como pide el plan.
- Pantallas de creación y edición en el frontend: PENDIENTE (integración).
- Eliminación física de eventos: no está en el plan.

## Estado de Validación

- ✅ 70/70 pruebas pasan.
- ✅ `POST /events` crea con los campos obligatorios.
- ✅ `PUT /events/:id` edita solo los campos permitidos y solo al dueño o administrador.
- ✅ `PATCH /events/:id/cancel` solo cambia el estado.
- ✅ Bloqueo de fecha, cupo y lugar con inscripciones activas.
- ❌ Interfaz de gestión de eventos: falta.

## Commit Sugerido

`feat: crear, editar y cancelar eventos (organizador)`

## Próximos Pasos Dependientes

- INSC-01: inscripción con control de cupos concurrente.
