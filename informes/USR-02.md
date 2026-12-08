# Informe de Ejecución - Tarea USR-02

**Fecha:** 2026-12-08
**Estado:** COMPLETADO
**Identificador:** USR-02

## Descripción de la Tarea

Crear `POST /auth/login`. Valida correo y contraseña, verifica el hash con bcrypt, firma un JWT con `userId` y `rol`, y lo deja en una cookie `httpOnly` con `SameSite=Strict` y `secure` solo en producción.

## Qué se Ejecutó Realmente

### 1. Archivos creados o modificados

- `backend/src/config/jwt.config.js` (nuevo) — nombre de la cookie (`unievents_sesion`), expiración (2 h), secreto desde `JWT_SECRET` (error claro si falta) y opciones de cookie.
- `backend/src/modules/auth/auth.dto.js` — `loginSchema` estricto con `correo` y `contrasena`.
- `backend/src/modules/auth/auth.service.js` — `validarCredenciales` (bcrypt) e `iniciarSesion` (firma JWT).
- `backend/src/modules/auth/auth.controller.js` — `login` deja la cookie y responde 200 con el usuario público.
- `backend/src/modules/auth/auth.routes.js` — `POST /auth/login`.
- `backend/tests/auth.login.test.js` (nuevo) — 11 pruebas.
- `informes/USR-02.md` — este informe.

### 2. Decisiones

- El token **no** va en el cuerpo: solo en la cookie `httpOnly`.
- Correo inexistente y contraseña incorrecta dan el mismo 401 (`Correo o contrasena incorrectos.`) para no revelar cuentas.
- Cuenta con `activo: false` recibe 403.
- `sameSite` va fijo en `strict` porque los criterios de USR-02 lo exigen. Ojo: `.env.example` dice `COOKIE_SAMESITE=Lax`; ese valor no se usa y conviene alinearlo en INT-01.
- `PORT` se lee como `Number(process.env.PORT) || 3000` (corrección de USR-01).

### 3. Pruebas ejecutadas y salidas reales

```
$ npm test
PASS tests/auth.register.test.js
PASS tests/auth.login.test.js

Test Suites: 2 passed, 2 total
Tests:       19 passed, 19 total
EXIT_TEST=0
```

Prueba HTTP real en desarrollo (servidor en `127.0.0.1:3000`):

```
HTTP/1.1 200 OK
Set-Cookie: unievents_sesion=...; Max-Age=7200; Path=/; Expires=Wed, 09 Dec 2026 01:56:38 GMT; HttpOnly; SameSite=Strict
{"usuario":{"id":"cmxfbz4q20000h8uldhfcun59","correo":"ana.alumna@correo.edu",
"nombre":"Ana Gómez","rol":"ALUMNO","activo":true,"createdAt":"2026-12-08T23:28:54.699Z"}}
```

Contraseña incorrecta y correo inexistente:

```
{"error":{"mensaje":"Correo o contrasena incorrectos."}} [401]
{"error":{"mensaje":"Correo o contrasena incorrectos."}} [401]
```

Prueba en modo producción (`NODE_ENV=production`, puerto 3001):

```
HTTP/1.1 200 OK
Set-Cookie: unievents_sesion=...; Max-Age=7200; Path=/; Expires=Wed, 09 Dec 2026 01:54:36 GMT; HttpOnly; Secure; SameSite=Strict
```

La cookie de desarrollo no lleva `Secure`; la de producción sí. Las dos llevan `HttpOnly` y `SameSite=Strict`.

### 4. Problemas encontrados

- El primer intento contra el puerto 3000 devolvió 404 en `/auth/login`. La causa fue un servidor viejo de USR-01 que seguía escuchando en ese puerto. Lo cerré y repetí la prueba con el código nuevo; entonces respondió 200. No quedan servidores del proyecto levantados (solo el Vite del frontend, que no toqué).

## Qué No se Ejecutó (Pendiente)

- Middleware que lea la cookie y proteja rutas: PENDIENTE (USR-03).
- Logout: no está en el plan; se puede agregar si se pide.
- Login desde el frontend: PENDIENTE (integración).

## Estado de Validación

- ✅ 19/19 pruebas pasan.
- ✅ 200 con cookie en credenciales correctas.
- ✅ 401 con contraseña incorrecta o correo inexistente.
- ✅ Cookie `httpOnly` y `SameSite=Strict` en desarrollo y producción.
- ✅ `Secure` solo con `NODE_ENV=production`.
- ✅ El JWT contiene `userId` y `rol`, y expira en 2 h.

## Commit Sugerido

`feat: endpoint de login con cookie httpOnly, SameSite y secure condicional`

## Próximos Pasos Dependientes

- USR-03: middleware de autenticación y autorización RBAC.
