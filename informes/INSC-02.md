# Informe de Ejecución - Tarea INSC-02

**Fecha:** 2026-12-09
**Estado:** COMPLETADO
**Identificador:** INSC-02

## Descripción de la Tarea

Permitir que un usuario cancele su propia inscripción. La cancelación libera el cupo. Nadie puede cancelar la inscripción de otra persona.

## Qué se Ejecutó Realmente

### 1. Archivos modificados

- `backend/src/modules/inscriptions/inscription.service.js` — `cancelarInscripcion`: busca la inscripción, comprueba el dueño y cambia el estado a `CANCELADA`.
- `backend/src/modules/inscriptions/inscription.controller.js` — controlador `cancelar`.
- `backend/src/modules/inscriptions/inscription.routes.js` — `POST /inscriptions/:id/cancel`.
- `backend/tests/inscriptions.cancel.test.js` (nuevo) — 7 pruebas.
- `informes/INSC-02.md` — este informe.

### 2. Comportamiento

- 200 con la inscripción en estado `CANCELADA`.
- 403 si la inscripción es de otro usuario (`Solo puedes cancelar tus propias inscripciones.`).
- 404 si la inscripción no existe.
- 400 si ya estaba cancelada.
- El cupo se libera porque el conteo de ocupados usa solo inscripciones `ACTIVA`. Otro usuario puede inscribirse enseguida.
- El usuario que canceló puede volver a inscribirse: la inscripción se reactiva (comprobado en INSC-01).

### 3. Pruebas ejecutadas y salidas reales

```
$ npm test
PASS tests/auth.middleware.test.js
PASS tests/events.list.test.js
PASS tests/auth.register.test.js
PASS tests/inscriptions.cancel.test.js
PASS tests/events.manage.test.js
PASS tests/inscriptions.create.test.js
PASS tests/auth.login.test.js
PASS tests/auth.profile.test.js

Test Suites: 8 passed, 8 total
Tests:       86 passed, 86 total
EXIT_TEST=0
```

Flujo HTTP real con el servidor en `127.0.0.1:3000` y un evento temporal con cupo 1:

```
$ POST /inscriptions  (ana)
Inscripcion=cmxfeqchv00014sulhafevdat

$ POST /inscriptions/<id>/cancel  (carlos)
{"error":{"mensaje":"Solo puedes cancelar tus propias inscripciones."}} [403]

$ POST /inscriptions/<id>/cancel  (ana)
{"inscripcion":{"id":"cmxfeqchv00014sulhafevdat","estado":"CANCELADA",...}} [200]

$ POST /inscriptions  (carlos, ahora hay cupo)
[201]

$ POST /inscriptions/<id>/cancel  (ana, otra vez)
{"error":{"mensaje":"La inscripcion ya esta cancelada."}} [400]

$ POST /inscriptions  (ana, sin cupo)
{"error":{"mensaje":"No hay cupos disponibles para este evento."}} [400]
```

Limpieza: `EVENTOS_BORRADOS=1 INSCRIPCIONES=0 EVENTOS=6`.

### 4. Cobertura de las pruebas

- 401 sin sesión.
- 404 con inscripción inexistente.
- 403 al cancelar una inscripción ajena, y la inscripción sigue `ACTIVA`.
- 200 al cancelar la propia, estado `CANCELADA` en la base.
- Otro usuario toma el cupo liberado (201).
- 400 al cancelar dos veces.
- El usuario puede volver a inscribirse y se reactiva la misma inscripción.

## Qué No se Ejecutó (Pendiente)

- Lista de espera: fuera de la fase 1.
- Correo de cancelación: fuera de la fase 1.
- Interfaz de "Mis inscripciones" con datos reales: PENDIENTE (integración).

## Estado de Validación

- ✅ 86/86 pruebas pasan.
- ✅ El dueño cancela su inscripción.
- ✅ 403 al cancelar una inscripción ajena.
- ✅ El cupo queda libre y otra persona puede inscribirse.
- ❌ Pantalla de mis inscripciones con la API: falta.

## Commit Sugerido

`feat: cancelar inscripción propia y liberar cupo`

## Próximos Pasos Dependientes

- ATT-01: marcar asistencia (organizador del evento).
