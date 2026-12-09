# Informe de Ejecución - Tarea INSC-01

**Fecha:** 2026-12-09
**Estado:** COMPLETADO
**Identificador:** INSC-01

## Descripción de la Tarea

Implementar `POST /inscriptions`. Valida el evento, que esté abierto, que haya cupo y que el usuario no esté inscrito. Usa una transacción con `SELECT ... FOR UPDATE` para evitar que dos personas tomen el último cupo.

## Qué se Ejecutó Realmente

### 1. Archivos creados o modificados

- `backend/src/modules/inscriptions/inscription.dto.js` (nuevo) — `crearInscripcionSchema` con `eventoId` obligatorio y sin campos extra.
- `backend/src/modules/inscriptions/inscription.service.js` (nuevo) — `inscribirUsuario` con transacción interactiva.
- `backend/src/modules/inscriptions/inscription.controller.js` (nuevo) — responde 201.
- `backend/src/modules/inscriptions/inscription.routes.js` (nuevo) — `POST /inscriptions` con `autenticar`.
- `backend/src/app.js` — monta `/inscriptions`.
- `backend/tests/inscriptions.create.test.js` (nuevo) — 10 pruebas, incluida una carrera con 4 peticiones simultáneas.
- `informes/INSC-01.md` — este informe.

### 2. Cómo funciona la transacción

Dentro de `prisma.$transaction`:

1. `SELECT "id", "cupo", "estado" FROM "eventos" WHERE "id" = $1 FOR UPDATE` bloquea la fila del evento.
2. Si no existe → 404.
3. Si el estado no es `PUBLICADO` → 400.
4. Si el usuario ya tiene inscripción `ACTIVA` → 400.
5. Cuenta las inscripciones `ACTIVA`; si ya llegan al cupo → 400.
6. Si el usuario tenía una inscripción `CANCELADA`, la reactiva. Si no, crea una nueva.

La fila bloqueada impide que otra petición lea el mismo cupo libre. El `@@unique([eventoId, usuarioId])` es la segunda defensa contra duplicados.

### 3. Pruebas ejecutadas y salidas reales

```
$ npm test
PASS tests/auth.middleware.test.js
PASS tests/auth.register.test.js
PASS tests/events.list.test.js
PASS tests/inscriptions.create.test.js
PASS tests/events.manage.test.js
PASS tests/auth.login.test.js
PASS tests/auth.profile.test.js

Test Suites: 7 passed, 7 total
Tests:       80 passed, 80 total
EXIT_TEST=0
```

Carrera real por HTTP: evento con cupo 1 y cuatro sesiones distintas (`ana.alumna`, `carlos.docente`, `marta.organizador`, `admin`) lanzadas a la vez:

```
=== 4 INSCRIPCIONES SIMULTANEAS ===
201
400
400
400

=== ESTADO DEL EVENTO ===
inscritos=1 cupo=1
```

Después, los cuatro reintentan:

```
ana.alumna: {"error":{"mensaje":"Ya estas inscrito en este evento."}} [400]
carlos.docente: {"error":{"mensaje":"No hay cupos disponibles para este evento."}} [400]
marta.organizador: {"error":{"mensaje":"No hay cupos disponibles para este evento."}} [400]
admin: {"error":{"mensaje":"No hay cupos disponibles para este evento."}} [400]
```

Limpieza: `EVENTOS_BORRADOS=1 INSCRIPCIONES=0 EVENTOS=6`. La base volvió a su estado de semilla.

### 4. Cobertura de las pruebas

- 401 sin sesión.
- 400 sin `eventoId`.
- 404 con evento inexistente.
- 400 con evento en `BORRADOR` y con evento `CANCELADO`.
- 201 con cupo disponible y fila guardada como `ACTIVA`.
- 400 en la segunda inscripción del mismo usuario.
- 400 cuando el evento está lleno.
- Reactivación de una inscripción cancelada sin crear otra fila.
- Carrera de 4 usuarios por 1 cupo: exactamente un 201 y una sola inscripción activa.

## Qué No se Ejecutó (Pendiente)

- Cancelar la propia inscripción: PENDIENTE (INSC-02).
- Lista de espera: fuera de la fase 1.
- Correo de confirmación: fuera de la fase 1.
- Interfaz de inscripción en el frontend: PENDIENTE (integración).

## Estado de Validación

- ✅ 80/80 pruebas pasan.
- ✅ Se crea la inscripción con cupo disponible.
- ✅ 400 sin cupos, duplicado o evento no abierto.
- ✅ `SELECT ... FOR UPDATE` evita tomar dos veces el último cupo (probado con 4 peticiones reales simultáneas).
- ❌ Interfaz de inscripción: falta.

## Commit Sugerido

`feat: inscripción a eventos con control de cupos concurrente`

## Próximos Pasos Dependientes

- INSC-02: cancelar la inscripción propia.
- ATT-01: marcar asistencia.
