# Informe de Ejecución - Tarea EVT-01

**Fecha:** 2026-12-09
**Estado:** COMPLETADO
**Identificador:** EVT-01

## Descripción de la Tarea

Implementar `GET /events` con filtros opcionales por tipo, fecha, lugar y estado, y `GET /events/:id`. El acceso es solo para usuarios autenticados.

## Qué se Ejecutó Realmente

### 1. Archivos creados o modificados

- `backend/src/modules/events/event.dto.js` (nuevo) — `listadoEventosSchema` con tipo, fecha `AAAA-MM-DD`, lugar y estado.
- `backend/src/modules/events/event.service.js` (nuevo) — `listarEventos` y `obtenerEvento`. Incluye organizador y el número de inscritos.
- `backend/src/modules/events/event.controller.js` (nuevo) — controladores `listar` y `detalle`.
- `backend/src/modules/events/event.routes.js` (nuevo) — rutas con `autenticar`.
- `backend/src/app.js` — monta `/events`.
- `backend/tests/events.list.test.js` (nuevo) — 12 pruebas.
- `informes/EVT-01.md` — este informe.

### 2. Comportamiento

- Sin filtros devuelve solo eventos `PUBLICADO`, ordenados por fecha y título.
- `tipo`: uno de `ACADEMICO`, `CULTURAL`, `DEPORTIVO`, `TECNOLOGIA`.
- `fecha`: un día exacto en formato `AAAA-MM-DD`.
- `lugar`: búsqueda parcial sin distinguir mayúsculas.
- `estado`: por defecto `PUBLICADO`. Para pedir `BORRADOR` o `CANCELADO` se necesita rol `ORGANIZADOR` o `ADMINISTRADOR`; otro rol recibe 403.
- Cada evento incluye `inscritos` (conteo de inscripciones) y `organizador` con `id`, `nombre` y `correo`.
- `GET /events/:id` responde 404 con `Evento no encontrado.` si el id no existe.

Decisión: el plan pide un filtro por estado y también "solo eventos publicados". Para no exponer borradores, el estado distinto de `PUBLICADO` queda limitado a organizador y administrador.

### 3. Pruebas ejecutadas y salidas reales

```
$ npm test
PASS tests/auth.middleware.test.js
PASS tests/events.list.test.js
PASS tests/auth.register.test.js
PASS tests/auth.login.test.js
PASS tests/auth.profile.test.js

Test Suites: 5 passed, 5 total
Tests:       56 passed, 56 total
EXIT_TEST=0
```

Flujo HTTP real con el servidor en `127.0.0.1:3000` y el usuario `ana.alumna@correo.edu`:

```
$ curl /events  (sin sesión)
{"error":{"mensaje":"No autenticado."}} [401]

$ curl /events  (con cookie)
total=6
- evt-2 ACADEMICO 2027-02-20 inscritos=0 org=Marta Ruiz
- evt-3 CULTURAL 2027-02-28 inscritos=0 org=Marta Ruiz
- evt-4 DEPORTIVO 2027-03-02 inscritos=0 org=Marta Ruiz
- evt-5 ACADEMICO 2027-03-09 inscritos=0 org=Marta Ruiz
- evt-1 TECNOLOGIA 2027-03-14 inscritos=0 org=Marta Ruiz
- evt-6 DEPORTIVO 2027-03-22 inscritos=0 org=Marta Ruiz

$ curl "/events?tipo=ACADEMICO"
total=2
- Feria de Ciencias 2027
- Taller de PostgreSQL y Prisma

$ curl "/events?fecha=2027-03-14"
total=1
- Hackathon UniEvents 2026

$ curl "/events?lugar=teatro"
total=1
- Concierto de la Tuna Universitaria | Teatro Universitario

$ curl /events/evt-1
{"evento":{"id":"evt-1","titulo":"Hackathon UniEvents 2026",...}} [200]

$ curl /events/no-existe
{"error":{"mensaje":"Evento no encontrado."}} [404]

$ curl "/events?tipo=MUSICAL"
{"error":{"mensaje":"Datos invalidos.","detalles":{"tipo":"El tipo debe ser uno de: ACADEMICO, CULTURAL, DEPORTIVO, TECNOLOGIA."}}} [400]
```

### 4. Cobertura de las pruebas

- 401 sin sesión en lista y detalle.
- Solo publicados por defecto, con dos eventos de prueba publicados y dos no publicados.
- Filtros por tipo, fecha y lugar (con mayúsculas distintas).
- Alumno pide borradores → 403; administrador → 200.
- Tipo inválido y fecha mal formada → 400.
- Detalle con organizador e inscritos; id inexistente → 404.

## Qué No se Ejecutó (Pendiente)

- Frontend con estos datos: PENDIENTE (integración).
- Paginación: no está en el plan.
- Crear, editar y cancelar eventos: PENDIENTE (EVT-02).

## Estado de Validación

- ✅ 56/56 pruebas pasan.
- ✅ `GET /events` responde 6 eventos publicados reales.
- ✅ Los tres filtros funcionan con datos reales.
- ✅ `GET /events/:id` responde 200 o 404.
- ❌ Pantallas del frontend: aún usan datos falsos.

## Commit Sugerido

`feat: listado y detalle de eventos`

## Próximos Pasos Dependientes

- EVT-02: crear, editar y cancelar eventos (organizador).
- INSC-01: inscripción con control de cupos.
