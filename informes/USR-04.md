# Informe de Ejecución - Tarea USR-04

**Fecha:** 2026-12-09
**Estado:** COMPLETADO
**Identificador:** USR-04

## Descripción de la Tarea

Permitir que el usuario autenticado vea su perfil y cambie su contraseña. Permitir que solo un administrador cambie el rol de otro usuario.

## Qué se Ejecutó Realmente

### 1. Archivos modificados o creados

- `backend/src/modules/auth/auth.dto.js` — `cambioContrasenaSchema` (`contrasenaActual`, `contrasenaNueva` de 8 a 72), `cambioRolSchema` (`rol` entre los cuatro válidos) y la lista `ROLES_VALIDOS`.
- `backend/src/modules/auth/auth.service.js` — `obtenerPerfil`, `cambiarContrasena` y `cambiarRol`.
- `backend/src/modules/auth/auth.controller.js` — controladores `perfil`, `cambiarMiContrasena` y `cambiarRolDeUsuario`.
- `backend/src/modules/auth/auth.routes.js` — rutas nuevas.
- `backend/tests/auth.profile.test.js` (nuevo) — 12 pruebas.
- `informes/USR-04.md` — este informe.

### 2. Rutas

| Método y ruta | Quién | Qué hace |
|---|---|---|
| `GET /auth/profile` | autenticado | Devuelve el perfil sin `passwordHash` |
| `POST /auth/change-password` | autenticado | Cambia la contraseña si la actual es correcta |
| `PATCH /auth/users/:id/role` | solo `ADMINISTRADOR` | Cambia el rol de un usuario |

Códigos de respuesta:

- 401 sin sesión.
- 403 al cambiar rol sin ser administrador.
- 400 si la contraseña actual no coincide, si la nueva es corta o si el rol no existe.
- 404 si el usuario no existe.

### 3. Decisiones

- El cambio de contraseña exige la contraseña actual y vuelve a hashear con bcrypt (costo 10).
- El cambio de rol usa `requerirRol('ADMINISTRADOR')`; nadie puede cambiar su propio rol por otra vía.
- El JWT guarda el rol en el momento del login. Después de cambiar un rol, el usuario conserva el rol viejo en su token hasta que vuelva a iniciar sesión. Se debe documentar o corregir si se pide.

### 4. Pruebas ejecutadas y salidas reales

```
$ npm test
PASS tests/auth.middleware.test.js
PASS tests/auth.register.test.js
PASS tests/auth.login.test.js
PASS tests/auth.profile.test.js

Test Suites: 4 passed, 4 total
Tests:       44 passed, 44 total
EXIT_TEST=0
```

Flujo HTTP real con el servidor en `127.0.0.1:3000` y un usuario temporal:

```
$ POST /auth/register
{"usuario":{"id":"cmxfdsxhe0000l8ul8ikb6uj2",...,"rol":"ALUMNO",...}}

$ GET /auth/profile (con cookie)
{"usuario":{"id":"cmxfdsxhe0000l8ul8ikb6uj2","correo":"prueba.usr04.http@correo.edu",
"nombre":"Prueba HTTP Perfil","rol":"ALUMNO","activo":true,...}} [200]

$ POST /auth/change-password (actual mala)
{"error":{"mensaje":"La contrasena actual es incorrecta."}} [400]

$ POST /auth/change-password (correcto)
{"mensaje":"Contrasena actualizada."} [200]

$ POST /auth/login
vieja=[401] nueva=[200]

$ PATCH /auth/users/<id>/role como ORGANIZADOR
{"error":{"mensaje":"No tienes permiso para esta accion."}} [403]

$ PATCH /auth/users/<id>/role como ADMINISTRADOR
{"usuario":{...,"rol":"DOCENTE",...}} [200]
```

Limpieza: `LIMPIADOS=1`, `QUEDAN=4`. La base volvió a tener solo los cuatro usuarios de la semilla.

### 5. Cobertura de las pruebas

- Perfil: 401 sin cookie, 200 con cookie y sin hash, 404 si el usuario del token no existe.
- Contraseña: 401 sin cookie, 400 con actual incorrecta, 400 con nueva corta, 200 con cambio real y verificación con `bcrypt.compare` y login.
- Rol: 401 sin cookie, 403 con organizador, 200 con administrador y cambio en la base, 400 con rol inválido, 404 con usuario inexistente.

## Qué No se Ejecutó (Pendiente)

- Interfaz de perfil y cambio de contraseña en el frontend: PENDIENTE (integración).
- Revocación de tokens al cambiar contraseña: no está en el plan.
- Recuperación de contraseña por correo (RF-05): fuera de la fase 1.

## Estado de Validación

- ✅ 44/44 pruebas pasan.
- ✅ `GET /auth/profile` devuelve datos sin contraseña.
- ✅ `POST /auth/change-password` actualiza el hash y el login usa la nueva.
- ✅ Contraseña actual incorrecta → 400.
- ✅ Solo administrador cambia roles; organizador recibe 403.

## Commit Sugerido

`feat: perfil de usuario y cambio de contraseña`

## Próximos Pasos Dependientes

- EVT-01: listado y detalle de eventos.
- EVT-02: crear, editar y cancelar eventos (organizador).
