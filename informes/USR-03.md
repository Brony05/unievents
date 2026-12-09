# Informe de Ejecución - Tarea USR-03

**Fecha:** 2026-12-08
**Estado:** COMPLETADO
**Identificador:** USR-03

## Descripción de la Tarea

Middleware de autenticación: verifica la cookie JWT, extrae `userId` y `rol` y los deja en `req.user`. Middleware de autorización: limita cada ruta a los roles permitidos.

## Qué se Ejecutó Realmente

### 1. Archivos creados o modificados

- `backend/src/middleware/auth.middleware.js` (nuevo) — `autenticar`: lee la cookie `unievents_sesion`, verifica el JWT y deja `req.user = { userId, rol }`. Responde 401 sin cookie, con token inválido o con payload incompleto.
- `backend/src/middleware/role.middleware.js` (nuevo) — `requerirRol(...roles)`: 401 si no hay usuario, 403 si el rol no está permitido. Los nombres se normalizan a mayúsculas y un rol desconocido lanza error al configurar la ruta.
- `backend/src/modules/auth/auth.routes.js` — `GET /auth/session` protegida con `autenticar`. Devuelve lo que el token trae. `GET /auth/profile` queda para USR-04.
- `backend/src/app.js` — el manejador de errores se exporta como `manejarErrores`, para reutilizarlo en las pruebas.
- `backend/tests/auth.middleware.test.js` (nuevo) — 13 pruebas.
- `informes/USR-03.md` — este informe.

### 2. Decisiones

- El rol se toma **solo** del JWT. El cuerpo y la URL no pueden cambiarlo.
- Los roles del sistema son `ALUMNO`, `DOCENTE`, `ORGANIZADOR`, `ADMINISTRADOR`.
- El middleware no consulta la base de datos en cada petición, tal como pide el plan: confía en el JWT firmado.
- Todavía no hay rutas reales de administrador ni de organizador. `requerirRol` está listo y probado con una app mínima; se aplicará en EVT-02, ATT-01 y REP-02.

### 3. Pruebas ejecutadas y salidas reales

```
$ npm test
PASS tests/auth.middleware.test.js
PASS tests/auth.register.test.js
PASS tests/auth.login.test.js

Test Suites: 3 passed, 3 total
Tests:       32 passed, 32 total
EXIT_TEST=0
```

Prueba HTTP real con el servidor en `127.0.0.1:3000`:

```
$ curl /auth/session  (sin cookie)
{"error":{"mensaje":"No autenticado."}} [401]

$ curl -X POST /auth/login -d '{"correo":"marta.organizador@correo.edu",...}'
[200]

$ curl /auth/session  (con la cookie del login)
{"sesion":{"userId":"cmxfbz4r70002h8ulyeb47nts","rol":"ORGANIZADOR"}} [200]

$ curl /auth/session -H 'Cookie: unievents_sesion=abc.def.ghi'
{"error":{"mensaje":"Sesion invalida o expirada."}} [401]
```

### 4. Cobertura de las pruebas

- 401 sin cookie, con token inválido, con token expirado y con token sin `rol`.
- `req.user` contiene `userId` y `rol`.
- 401 en `requerirRol` sin usuario; 403 con rol insuficiente.
- Los cuatro roles funcionan en una ruta que exige su propio rol.
- Una ruta con dos roles permitidos acepta ambos y rechaza un tercero.
- `requerirRol('SUPERADMIN')` lanza error de configuración.
- Integración con la app real: `/auth/session` responde 401 sin cookie y 200 con cookie válida.

## Qué No se Ejecutó (Pendiente)

- Rutas reales restringidas por rol (organizador, administrador): PENDIENTE hasta EVT-02, ATT-01 y REP-02.
- Perfil y cambio de contraseña: PENDIENTE (USR-04).
- Revocación de tokens: no está en el plan.

## Estado de Validación

- ✅ 32/32 pruebas pasan.
- ✅ Sin cookie → 401.
- ✅ Rol insuficiente → 403.
- ✅ `req.user` con `userId` y `rol`.
- ✅ Los cuatro roles se mapean de forma correcta.
- ✅ Servidor real responde lo esperado con cookie de `marta.organizador`.

## Commit Sugerido

`feat: middleware de autenticación y autorización RBAC`

## Próximos Pasos Dependientes

- USR-04: `GET /auth/profile`, cambio de contraseña y cambio de rol solo por administrador.
