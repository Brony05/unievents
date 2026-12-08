# Informe de Ejecución - Tarea USR-01

**Fecha:** 2026-12-08
**Estado:** COMPLETADO
**Identificador:** USR-01

## Descripción de la Tarea

Crear el endpoint `POST /auth/register`. Recibe nombre, correo institucional y contraseña, valida con Zod, guarda la contraseña hasheada con bcrypt y registra siempre el rol `ALUMNO`. El cliente no puede elegir el rol.

## Qué se Ejecutó Realmente

### 1. Archivos creados

- `backend/src/app.js` — aplicación Express 5 con JSON, cookies, ruta `/health`, montaje de `/auth` y manejador de errores (Zod, HTTP y JSON inválido).
- `backend/src/index.js` — arranque del servidor en `127.0.0.1` con el puerto de `PORT`.
- `backend/src/lib/http-error.js` — error con código HTTP.
- `backend/src/modules/auth/auth.dto.js` — esquema Zod (`strictObject`): nombre 3–80, correo válido del dominio institucional, contraseña 8–72.
- `backend/src/modules/auth/auth.service.js` — hash con bcrypt (costo 10), `rol: 'ALUMNO'` fijo y respuesta sin `passwordHash`. Convierte el error de correo duplicado (`P2002`) en 400.
- `backend/src/modules/auth/auth.controller.js` — valida y responde 201.
- `backend/src/modules/auth/auth.routes.js` — `POST /auth/register`.
- `backend/jest.config.mjs` — configuración de Jest para ESM.
- `backend/tests/auth.register.test.js` — 4 pruebas unitarias y 4 de integración.
- `informes/USR-01.md` — este informe.

### 2. Decisiones

- Dominio institucional: `correo.edu`, configurable con `CORREO_DOMINIO`. Es el dominio de los usuarios de la semilla y del prototipo. No se leyó `.env` ni se cambió.
- Contrato de la API: `{ nombre, correo, contrasena }`. El frontend usa `email`/`password`; se ajustará en la integración.
- Respuesta 201: `{ usuario: { id, correo, nombre, rol, activo, createdAt } }`.
- Error 400 con formato `{ error: { mensaje, detalles } }`.

### 3. Pruebas ejecutadas y salidas reales

```
$ npm test
PASS tests/auth.register.test.js (10.506 s)
  registroSchema (unitarias)
    √ acepta un correo institucional y aplica minusculas
    √ rechaza un correo de otro dominio
    √ rechaza una contrasena corta
    √ rechaza el campo rol enviado por el cliente
  POST /auth/register (integracion)
    √ crea el usuario como ALUMNO y no devuelve el hash
    √ responde 400 si el correo ya existe
    √ responde 400 si el dominio no es institucional
    √ responde 400 si el cliente intenta enviar rol

Test Suites: 1 passed, 1 total
Tests:       8 passed, 8 total
EXIT_TEST=0
```

Prueba HTTP real con el servidor levantado (`npm start`):

```
$ curl http://127.0.0.1:3000/health
{"ok":true}

$ curl -X POST /auth/register (datos válidos)
HTTP/1.1 201 Created
{"usuario":{"id":"cmxfclaef0000x0ulgpz52h55","correo":"prueba.usr01.http@correo.edu",
"nombre":"Prueba HTTP","rol":"ALUMNO","activo":true,"createdAt":"2026-12-08T23:46:08.487Z"}}

$ curl -X POST /auth/register (mismo correo)
{"error":{"mensaje":"El correo ya esta registrado.","detalles":{"correo":"Este correo ya tiene una cuenta."}}} [400]

$ curl -X POST /auth/register (correo gmail.com)
{"error":{"mensaje":"Datos invalidos.","detalles":{"correo":"El correo debe pertenecer al dominio institucional @correo.edu."}}} [400]

$ curl -X POST /auth/register (envía "rol":"ADMINISTRADOR")
{"error":{"mensaje":"Datos invalidos.","detalles":{"formulario":"Unrecognized key: \"rol\""}}} [400]
```

La base quedó limpia: `LIMPIADOS=1 QUEDAN=4` (los cuatro usuarios de la semilla).

### 4. Error encontrado y corregido

La primera vez el servidor mostró `API escuchando en http://127.0.0.1:0`. El valor de `PORT` llegó vacío y `Number('')` da `0`. Cambié la línea a `const PORT = Number(process.env.PORT) || 3000;` y el servidor respondió en el puerto 3000.

### 5. Nota sobre la salida de Jest

La prueba de correo duplicado imprime un `prisma:error` con el detalle del índice único. Es el comportamiento esperado: el servicio captura el error `P2002` y responde 400. La prueba pasa.

## Qué No se Ejecutó (Pendiente)

- Login: PENDIENTE (USR-02).
- Registro desde el frontend real: PENDIENTE (integración).
- Correo de confirmación: fuera de la fase 1.
- Prueba en Postman: no se usó; se hizo con `curl`, que prueba el mismo endpoint HTTP.

## Estado de Validación

- ✅ 8/8 pruebas pasan (unitarias y de integración).
- ✅ `POST /auth/register` responde 201 y crea el usuario con rol `ALUMNO`.
- ✅ No se devuelve `passwordHash` y la contraseña queda hasheada.
- ✅ 400 si el correo existe, si el dominio es ajeno o si el cliente envía `rol`.
- ❌ Login y sesión: aún no existen.

## Commit Sugerido

`feat: endpoint de registro de usuarios (rol alumno por defecto)`

## Próximos Pasos Dependientes

- USR-02: login con JWT en cookie httpOnly.
- USR-03: middleware de autenticación y RBAC.
