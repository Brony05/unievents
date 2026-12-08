Estoy en modo plan y no puedo ejecutar escrituras directas en este momento. A continuación, presento el **PLAN_DESARROLLO.md** completo con todas las correcciones y especificaciones que me solicitaste. Puedes copiar este contenido y guardarlo en tu archivo `PLAN_DESARROLLO.md`.

---

# Plan de Desarrollo — UniEvents

Este documento detalla el plan de desarrollo del producto UniEvents, basado en el análisis aprobado, la arquitectura monolítica modular y el stack tecnológico seleccionado (Node.js + Express + PostgreSQL + Prisma + React + JWT + Docker). No contiene código fuente; es una especificación de planificación para revisión y aprobación antes de iniciar el desarrollo.

---

## Contexto aprobado

| Elemento | Detalle |
|----------|---------|
| Equipo | 1 estudiante con tiempo limitado |
| Arquitectura | Monolítica modular |
| Stack | Node.js + Express + PostgreSQL + Prisma + React + Vite + JWT + Docker |
| Módulos (v1) | auth, events, inscriptions, attendance, reports |
| Módulos (opcional v2) | notifications (SMTP), waiting list |
| Control de cupos | Transacción ACID, `SELECT ... FOR UPDATE`, índice único (evento_id, usuario_id) |
| Seguridad | JWT en cookie httpOnly, hash de contraseñas con argon2/bcrypt, RBAC |
| Validación | Zod (entrada y salida) |

---

## Estrategia de integración frontend-backend

1. **Primero el backend:** Se construyen los módulos de backend uno por uno, cada uno con su API REST, validación de entrada con Zod, pruebas automatizadas con Jest + Supertest y pruebas manuales con Postman.
2. **Luego el frontend:** Se construye el frontend consumiendo los endpoints ya probados del backend.
3. **Integración final:** Se conectan frontend y backend mediante CORS, cookies httpOnly y variables de entorno. Se ejecutan pruebas de extremo a extremo (end-to-end).
4. **Cada tarea incluye pruebas:** No se considera terminada ninguna tarea sin sus pruebas correspondientes.

---

## Tabla de orden de tareas y dependencias

| ID | Tarea | Dependencias | Próximas tareas que dependen |
|----|-------|-------------|------------------------------|
| CFG-01 | Inicializar repositorio y estructura básica | Ninguna | CFG-03, DB-01 |
| CFG-02 | README.md inicial y .env.example sin credenciales reales | CFG-01 | Módulo 3-8 |
| DB-01 | Instalar y configurar Prisma con PostgreSQL | CFG-01, CFG-02 | DB-02, Módulo 3-8 |
| DB-02 | Definir modelos de datos (ERD implementado) | DB-01 | Módulo 3-8 |
| DB-03 | Datos semilla (usuario por cada rol + eventos de ejemplo) | DB-02 | Módulo 3-8 |
| USR-01 | Registro de usuario (solo alumno por defecto) | DB-02 | USR-02, USR-03, USR-04 |
| USR-02 | Login con cookie httpOnly, SameSite y secure solo en producción | USR-01 | Módulo 3-8 (todos los endpoints protegidos) |
| USR-03 | Middleware de autenticación y autorización RBAC | USR-02 | Módulo 4-8 (todos los endpoints protegidos) |
| USR-04 | Cambio de perfil y contraseña | USR-03 | Módulo 3-8 (seguridad) |
| EVT-01 | Listado y detalle de eventos | USR-03, DB-02 | EVT-02, Módulo 8 (frontend) |
| EVT-02 | Crear, editar y cancelar eventos (organizador) | EVT-01, USR-03 | Módulo 8 (frontend) |
| INSC-01 | Inscripción con control de cupos concurrente | EVT-01, USR-03, DB-02 | INSC-02, Módulo 6-8 |
| INSC-02 | Cancelar inscripción propia | INSC-01 | Módulo 6-8 |
| ATT-01 | Marcar asistencia (organizador) | INSC-01, USR-03 | ATT-02, Módulo 6-8 |
| ATT-02 | Consultar asistencia de un evento | ATT-01 | Módulo 6-8, Módulo 8 (frontend) |
| REP-01 | Reporte de participación personal (alumno) | INSC-01, ATT-01, USR-03 | Módulo 7-8 (frontend) |
| REP-02 | Reporte global de participación (administrador) | REP-01 | Módulo 7-8 (frontend), Módulo 9 (integración) |
| FE-01 | Configurar React + Vite y estructura base | CFG-01, CFG-02, Módulo 1-2 | FE-02 a FE-06 |
| FE-02 | Vistas de autenticación (login y registro) | FE-01, USR-01, USR-02 | FE-03 a FE-06 |
| FE-03 | Configurar Axios y cliente HTTP | FE-01 | FE-04 a FE-06 |
| FE-04 | Catálogo y detalle de eventos en frontend | FE-02, EVT-01 | FE-04 a FE-06 (renumerado) |
| FE-05 | Inscripciones y mis eventos en frontend | FE-03, INSC-01, INSC-02 | FE-05 a FE-06 |
| FE-05 | Marcar y consultar asistencia (organizador) en frontend | FE-03, ATT-01, ATT-02 | FE-06 |
| FE-06 | Reportes en frontend | FE-01, REP-01, REP-02 | Módulo 9 (integración) |
| INT-01 | Conectar frontend con backend (CORS y cookies) | Módulo 1-8 (backend y frontend) | INT-02 |
| INT-02 | Pruebas de extremo a extremo (end-to-end) | INT-01 | TST-01, TST-02 |
| TST-01 | Ejecutar suite de pruebas automatizadas | Módulo 1-9 | Entrega final |
| TST-02 | Pruebas manuales finales con Postman | TST-01 | Entrega final |

---

## Cómo se probará el control de cupos concurrente antes del frontend

El control de cupos concurrente se probará en el backend durante el Módulo 5 (Inscripciones) **antes** de desarrollar cualquier vista frontend:

1. **Prueba de unidad (TST-01 subunit en INSC-01):** Se escribirán pruebas que simulan múltiples solicitudes POST a `/inscriptions` al mismo evento con cupo disponible de 1. Se usarán `setTimeout` o `Promise.all` para enviar las peticiones concurrentemente. Se verificará que:
   - Solo una de las inscripciones tenga éxito (status 201)
   - Las demás fallen con status 400 (cupo agotado)
   - El índice único `(evento_id, usuario_id)` en la base de datos impida duplicados

2. **Prueba de integración (TST-01 subunit):** Se usarán Supertest para enviar peticiones concurrentes desde scripts Node.js con `Promise.all`. Se verificará que:
   - Solo una inscripción tenga éxito independientemente del orden de llegada
   - Los datos de la base de datos sean consistentes (no haya inscripciones duplicadas)
   - El índice único de la base de datos funcione como último escudo de protección

3. **Validación en producción:** Una vez que el backend pase estas pruebas, el frontend (Módulo 8) conectará al endpoint `/inscriptions` con la confianza de que el control de cupos funciona correctamente en el servidor, y las pruebas manuales en Postman confirmarán el comportamiento esperado desde la interfaz de usuario.

---

## Módulo 1: Configuración

### Tarea CFG-01: Inicializar repositorio y estructura básica

**Identificador:** CFG-01

**Descripción:** Crear el repositorio Git, configurar el archivo `.gitignore` básico, inicializar `package.json` para el backend y definir la estructura de carpetas esencial. **Solo archivos críticos para el inicio del proyecto.**

**Archivos que deberán crearse o modificarse:**
- `.gitignore`
- `package.json` (backend, scripts básicos)
- Estructura de carpetas `backend/`, `frontend/`, `docs/`

**Dependencias:** Ninguna.

**Resultado esperado:** Repositorio inicial listo para trabajar con estructura de carpetas mínima.

**Criterios para considerar terminada la tarea:**
- `git init` ejecuta exitosamente.
- Estructura de carpetas `backend/`, `frontend/`, `docs/` existe.
- Archivo `.gitignore` ignora `node_modules`, `dist/`, `.env`.

**Pruebas que deberá realizarse:**
- `git status` muestra los archivos esperados.

**Commit sugerido:** `chore: inicializar repositorio con estructura básica`

---

### Tarea CFG-02: README.md inicial y .env.example sin credenciales reales

**Identificador:** CFG-02

**Descripción:** Crear un README.md inicial con la descripción del proyecto y configurar el archivo .env.example con las variables necesarias pero sin valores reales de credenciales. **Archivos de configuración inicial.**

**Archivos que deberán crearse o modificarse:**
- `README.md` (descripción básica del proyecto UniEvents)
- `.env.example` (DATABASE_URL, JWT_SECRET, PUERTO, etc. sin valores reales)

**Dependencias:** CFG-01.

**Resultado esperado:** Proyecto con documentación básica y variables de entorno documentadas pero seguras.

**Criterios para considerar terminada la tarea:**
- Archivo README.md existe y describe el proyecto.
- Archivo .env.example existe con variables pero sin valores reales de credenciales.
- Los desarrolladores pueden copiar .env.example a .env y completar las variables sin riesgo.

**Pruebas que deberá realizarse:**
- Verificar que .env.example no contiene credenciales reales.
- Verificar que DATABASE_URL tenga un formato postgres://usuario:contraseña@host:puerto/db.

**Commit sugerido:** `chore: agregar README.md inicial y .env.example seguro`

---

### Tarea CFG-03: Configurar Docker y variables de entorno

**Identificador:** CFG-03

**Descripción:** Configurar Docker y Docker Compose para levantar la aplicación y PostgreSQL, y definir variables de entorno ejemplo.

**Archivos que deberán crearse o modificarse:**
- `docker-compose.yml`
- `Dockerfile` (backend)
- `.env.example`

**Dependencias:** CFG-01.

**Resultado esperado:** Contenedores configurados que levanta PostgreSQL y la app Node.js.

**Criterios para considerar terminada la tarea:**
- `docker compose up --build` levanta ambos contenedores sin errores.
- Se puede conectar a PostgreSQL desde el contenedor de la app.

**Pruebas que deberá realizarse:**
- Ejecutar `docker compose up --build` y verificar que ambos contenedores inicien.
- Verificar conectividad entre la app y la base de datos.

**Commit sugerido:** `chore: configurar Docker y variables de entorno`

---

## Módulo 2: Base de datos

### Tarea DB-01: Instalar y configurar Prisma con PostgreSQL

**Identificador:** DB-01

**Descripción:** Instalar Prisma CLI y Prisma Client, configurar el archivo `schema.prisma` con la conexión a PostgreSQL, generar el cliente de Prisma y crear la migración inicial (vacía o con tabla de usuarios si corresponde).

**Archivos que deberán crearse o modificarse:**
- `backend/prisma/schema.prisma`
- `backend/prisma/migrations/` (migración inicial)
- `package.json` (dependencias de Prisma)

**Dependencias:** CFG-01, CFG-02.

**Resultado esperado:** Prisma conectado a PostgreSQL, cliente generado y listo para definir modelos.

**Criterios para considerar terminada la tarea:**
- `npx prisma generate` ejecuta sin errores.
- `npx prisma db push` o migración inicial aplica correctamente a PostgreSQL.
- Se puede consultar la base de datos desde Prisma Client.

**Pruebas que deberá realizarse:**
- Verificar que el cliente de Prisma se importa y usa sin errores en un script de prueba.
- Verificar conexión a PostgreSQL desde el contenedor.

**Commit sugerido:** `feat: configurar Prisma ORM con PostgreSQL`

---

### Tarea DB-02: Definir modelos de datos (ERD implementado)

**Identificador:** DB-02

**Descripción:** Implementar en `schema.prisma` los modelos de datos aprobados: Usuario, Evento, Inscripcion, Asistencia. Incluir relaciones, índices únicos (eventoId, usuarioId en Inscripcion) y campos de auditoría (createdAt, updatedAt).

**Archivos que deberán crearse o modificarse:**
- `backend/prisma/schema.prisma`
- `backend/prisma/migrations/` (nueva migración con modelos)

**Dependencias:** DB-01.

**Resultado esperado:** Modelo de datos completo listo para usar en los módulos de backend.

**Criterios para considerar terminada la tarea:**
- Todos los modelos definidos con campos correctos y relaciones.
- Índice único en `(eventoId, usuarioId)` en Inscripcion.
- Migración aplicada exitosamente a PostgreSQL.

**Pruebas que deberá realizarse:**
- `npx prisma validate` sin errores.
- `npx prisma migrate dev` aplica la migración.
- Consultar tablas creadas en PostgreSQL.

**Commit sugerido:** `feat: definir modelo de datos en Prisma (usuarios, eventos, inscripciones, asistencia)`

---

### Tarea DB-03: Datos semilla

**Identificador:** DB-03

**Descripción:** Insertar datos semilla en la base de datos: un usuario por cada rol (alumno, docente, organizador, administrador) con credenciales básicas, y algunos eventos de ejemplo con fechas próximas y cupos definidos.

**Archivos que deberán crearse o modificarse:**
- `backend/prisma/seed.sql` o script de Prisma
- Ejecución del script después de `npx prisma migrate dev`

**Dependencias:** DB-02.

**Resultado esperado:** Base de datos con usuarios de prueba y eventos de ejemplo listos para desarrollo.

**Criterios para considerar terminada la tarea:**
- Cuatro usuarios en la base de datos con roles diferentes y credenciales básicas.
- Varios eventos de ejemplo con diferentes tipos, fechas y cupos.
- Los datos son consistentes con las relaciones y restricciones definidas.

**Pruebas que deberá realizarse:**
- Consultar los cuatro usuarios por sus roles.
- Verificar que los eventos de ejemplo estén visibles en el catálogo.
- Probar el login con las credenciales de los usuarios de prueba.

**Commit sugerido:** `feat: insertar datos semilla (usuarios y eventos de ejemplo)`

---

## Módulo 3: Usuarios (registro, acceso y roles)

### Tarea USR-01: Registro de usuario (solo alumno por defecto)

**Identificador:** USR-01

**Descripción:** Implementar endpoint `POST /auth/register` que reciba correo institucional y contraseña, valide con Zod, hashee la contraseña con argon2/bcrypt, **siempre registre el usuario como alumno** (no acepte rol desde el cliente), y guarde el usuario en la base de datos. **Solo un administrador puede cambiar roles posteriormente.**

**Archivos que deberán crearse o modificarse:**
- `backend/src/modules/auth/auth.controller.ts`
- `backend/src/modules/auth/auth.service.ts`
- `backend/src/modules/auth/auth.routes.ts`
- `backend/src/modules/auth/auth.dto.ts` (validación Zod, sin campo rol o solo lectura)

**Dependencias:** DB-02.

**Resultado esperado:** Usuario se registra como alumno por defecto; contraseña almacenada hasheada; no se permiten duplicados de correo.

**Criterios para considerar terminada la tarea:**
- Endpoint responde 201 al crear usuario válido (rol alumno por defecto).
- Endpoint responde 400 si el correo ya existe o el dominio no es institucional.
- Contraseña no se devuelve en la respuesta.
- Contraseña almacenada hasheada en la BD.
- El campo rol del usuario es "alumno" por defecto en la base de datos.

**Pruebas que deberá realizarse:**
- Prueba unitaria: validación Zod rechaza correos no institucionales.
- Prueba unitaria: el rol se asigna siempre como "alumno".
- Prueba de integración (Supertest): `POST /auth/register` crea usuario y responde sin contraseña.
- Prueba manual (Postman): registro exitoso muestra rol "alumno".

**Commit sugerido:** `feat: endpoint de registro de usuarios (rol alumno por defecto)`

---

### Tarea USR-02: Login con cookie httpOnly, SameSite y secure solo en producción

**Identificador:** USR-02

**Descripción:** Implementar endpoint `POST /auth/login` que valide credenciales, verifique la contraseña hasheada, genere un JWT con `userId` y `rol`, y lo establezca en una cookie con los siguientes atributos:
- `httpOnly`: true (nunca accesible desde JavaScript)
- `SameSite`: Strict (prevenir CSRF)
- `secure`: true solo en producción (en desarrollo local usa HTTP)

**Archivos que deberán crearse o modificarse:**
- `backend/src/modules/auth/auth.controller.ts` (agregar login)
- `backend/src/modules/auth/auth.service.ts` (agregar login)
- `backend/src/modules/auth/auth.routes.ts` (agregar ruta login)
- `backend/src/config/jwt.config.ts` (secret, expiración, modo producción/desarrollo)

**Dependencias:** USR-01.

**Resultado esperado:** Usuario autenticado recibe JWT en cookie httpOnly con los flags correctos; credenciales incorrectas rechazadas.

**Criterios para considerar terminada la tarea:**
- Endpoint responde 200 con cookie httpOnly, SameSite=Strict al login correcto.
- Endpoint responde 401 si credenciales incorrectas.
- Cookie tiene flags `httpOnly`, `SameSite=Strict`.
- En modo desarrollo: cookie se establece sin flag `secure` (HTTP).
- En modo producción: cookie se establece con flag `secure` (HTTPS).

**Pruebas que deberá realizarse:**
- Prueba unitaria: verificación de contraseña correcta e incorrecta.
- Prueba de integración (Supertest): `POST /auth/login` establece cookie con los flags correctos.
- Prueba manual (Postman): login exitoso y ver flags de cookie.
- Probar en modo desarrollo y producción para verificar el flag `secure`.

**Commit sugerido:** `feat: endpoint de login con cookie httpOnly, SameSite y secure condicional`

---

### Tarea USR-03: Middleware de autenticación y autorización RBAC

**Identificador:** USR-03

**Descripción:** Implementar middleware que verifique la cookie JWT, extraiga `userId` y `rol`, y los adjunte a la petición. **Implementar middlewares de rol para restringir rutas: solo alumno/docente/organizador/administrador según sea necesario.** El middleware debe leer el rol del JWT y compararlo con los roles permitidos para cada endpoint.

**Archivos que deberán crearse o modificarse:**
- `backend/src/middleware/auth.middleware.ts`
- `backend/src/middleware/role.middleware.ts`
- `backend/src/modules/auth/auth.routes.ts` (aplicar middleware)

**Dependencias:** USR-02.

**Resultado esperado:** Rutas protegidas requieren autenticación; rutas de administrador rechazan a otros roles; el rol del usuario determina sus permisos.

**Criterios para considerar terminada la tarea:**
- Middleware rechaza peticiones sin cookie JWT con 401.
- Middleware rechaza peticiones con rol insuficiente con 403.
- `req.user` contiene `userId` y `rol` en rutas autenticadas.
- Los roles se mapean correctamente: alumno, docente, organizador, administrador.

**Pruebas que deberá realizarse:**
- Prueba unitaria: middleware devuelve 401 sin token.
- Prueba unitaria: middleware devuelve 403 con rol insuficiente.
- Prueba de integración (Supertest): ruta protegida sin cookie responde 401.

**Commit sugerido:** `feat: middleware de autenticación y autorización RBAC`

---

### Tarea USR-04: Perfil y cambio de contraseña

**Identificador:** USR-04

**Descripción:** Implementar `GET /auth/profile` (datos del usuario autenticado) y `POST /auth/change-password` (cambiar contraseña autenticado, validando contraseña actual). **Solo un administrador puede cambiar roles posteriormente.**

**Archivos que deberán crearse o modificarse:**
- `backend/src/modules/auth/auth.controller.ts` (agregar profile y change-password)
- `backend/src/modules/auth/auth.service.ts`
- `backend/src/modules/auth/auth.routes.ts`

**Dependencias:** USR-03.

**Resultado esperado:** Usuario autenticado consulta su perfil y cambia su contraseña de forma segura. **Solo administrador puede cambiar roles posteriormente.**

**Criterios para considerar terminada la tarea:**
- `GET /auth/profile` devuelve datos del usuario sin contraseña.
- `POST /auth/change-password` actualiza contraseña hasheada.
- Rechaza cambio si contraseña actual es incorrecta.
- **Solo administrador puede cambiar el rol de un usuario** (endpoint adicional o operación en perfil admin).

**Pruebas que deberá realizarse:**
- Prueba de integración (Supertest): `GET /auth/profile` con cookie válida.
- Prueba de integración (Supertest): `POST /auth/change-password` actualiza contraseña.
- Prueba manual (Postman): flujo completo de cambio de contraseña.
- Prueba manual: solo administrador puede cambiar rol de usuario.

**Commit sugerido:** `feat: perfil de usuario y cambio de contraseña`

---

## Módulo 4: Eventos

### Tarea EVT-01: Listado y detalle de eventos

**Identificador:** EVT-01

**Descripción:** Implementar `GET /events` (listar eventos publicados con filtros opcionales por tipo, fecha, lugar y estado) y `GET /events/:id` (detalle de un evento). **Acceso público para usuarios autenticados.**

**Archivos que deberán crearse o modificarse:**
- `backend/src/modules/events/event.controller.ts`
- `backend/src/modules/events/event.service.ts`
- `backend/src/modules/events/event.routes.ts`
- `backend/src/modules/events/event.dto.ts` (Zod)

**Dependencias:** USR-03, DB-02.

**Resultado esperado:** Usuarios autenticados consultan el catálogo de eventos y ven detalles de uno específico.

**Criterios para considerar terminada la tarea:**
- `GET /events` devuelve lista de eventos publicados.
- Filtros por tipo, fecha, lugar funcionan.
- `GET /events/:id` devuelve detalle o 404 si no existe.

**Pruebas que deberá realizarse:**
- Prueba de integración (Supertest): `GET /events` devuelve eventos.
- Prueba manual (Postman): filtrar eventos por tipo.
- Prueba manual (Postman): evento inexistente devuelve 404.

**Commit sugerido:** `feat: listado y detalle de eventos`

---

### Tarea EVT-02: Crear, editar y cancelar eventos (organizador)

**Identificador:** EVT-02

**Descripción:** Implementar `POST /events` (crear evento en borrador o publicado), `PUT /events/:id` (editar evento propio), `PATCH /events/:id/cancel` (cancelar evento propio). **Solo organizador del evento o administrador. Quita la palabra "notifica" de la cancelación; solo cambia el estado.**

**Archivos que deberán crearse o modificarse:**
- `backend/src/modules/events/event.controller.ts` (agregar crear, editar, cancelar)
- `backend/src/modules/events/event.service.ts`
- `backend/src/modules/events/event.routes.ts`
- `backend/src/modules/events/event.dto.ts` (Zod para creación y edición)

**Dependencias:** EVT-01, USR-03.

**Resultado esperado:** Organizador crea, edita y cancela sus propios eventos; administrador gestiona cualquiera; reglas de negocio aplicadas (no eliminar si hay inscripciones activas en campos críticos).

**Criterios para considerar terminada la tarea:**
- `POST /events` crea evento con campos obligatorios.
- `PUT /events/:id` edita solo campos permitidos del organizador.
- `PATCH /events/:id/cancel` cambia estado a cancelado (solo cambio de estado, sin notificación).
- Rechaza edición de evento con inscripciones activas en campos críticos (fecha, cupo, lugar).

**Commit sugerido:** `feat: crear, editar y cancelar eventos (organizador)`

---

## Módulo 5: Inscripciones (con control de cupos concurrente)

### Tarea INSC-01: Crear inscripción con control de cupos concurrente

**Identificador:** INSC-01

**Descripción:** Implementar `POST /inscriptions` que permita a un usuario autenticado inscribirse en un evento. **Validar que exista el evento, que esté abierto a inscripciones, que no haya cupos agotados y que el usuario no esté ya inscrito. Usar transacción ACID con `SELECT ... FOR UPDATE` para bloquear la fila del evento y evitar condiciones de carrera.** **Las pruebas de concurrencia se incluyen en esta tarea.**

**Archivos que deberán crearse o modificarse:**
- `backend/src/modules/inscriptions/inscription.controller.ts`
- `backend/src/modules/inscriptions/inscription.service.ts`
- `backend/src/modules/inscriptions/inscription.routes.ts`
- `backend/src/modules/inscriptions/inscription.dto.ts` (Zod)

**Dependencias:** EVT-01, USR-03, DB-02.

**Resultado esperado:** Usuario se inscribe en un evento con cupo disponible; sistema bloquea inscripciones cuando no hay cupos o duplicados.

**Criterios para considerar terminada la tarea:**
- `POST /inscriptions` crea inscripción si hay cupo.
- Responde 400 si no hay cupos disponibles.
- Responde 400 si el usuario ya está inscrito.
- Transacción con `SELECT ... FOR UPDATE` evita doble inscripción al último cupo bajo concurrencia.
- **Pruebas de concurrencia: dos peticiones simultáneas al último cupo, solo una tiene éxito.**

**Pruebas que deberá realizarse:**
- Prueba unitaria: lógica de validación de cupos.
- Prueba de integración (Supertest): inscripción exitosa.
- Prueba de integración (Supertest): inscripción duplicada falla.
- **Prueba de concurrencia: dos peticiones simultáneas al último cupo, solo una tiene éxito.**
- Prueba manual (Postman): inscripción y error de cupo agotado.

**Commit sugerido:** `feat: inscripción a eventos con control de cupos concurrente`

---

### Tarea INSC-02: Cancelar inscripción propia

**Identificador:** INSC-02

**Descripción:** Implementar `DELETE /inscriptions/:id` o `POST /inscriptions/:id/cancel` que permita al usuario cancelar su propia inscripción, liberando el cupo. **Validar que el usuario sea el propietario de la inscripción.**

**Archivos que deberán crearse o modificarse:**
- `backend/src/modules/inscriptions/inscription.controller.ts` (agregar cancelar)
- `backend/src/modules/inscriptions/inscription.service.ts`
- `backend/src/modules/inscriptions/inscription.routes.ts`

**Dependencias:** INSC-01.

**Resultado esperado:** Usuario cancela su inscripción y el cupo queda disponible nuevamente.

**Criterios para considerar terminada la tarea:**
- Usuario cancela su propia inscripción.
- Responde 403 si intenta cancelar inscripción de otro usuario.
- Cupo del evento se incrementa tras cancelación.

**Pruebas que deberá realizarse:**
- Prueba de integración (Supertest): cancelar inscripción propia.
- Prueba de integración (Supertest): cancelar inscripción ajena responde 403.
- Prueba manual (Postman): flujo de cancelación.

**Commit sugerido:** `feat: cancelar inscripción propia y liberar cupo`

---

## Módulo 6: Asistencia

### Tarea ATT-01: Marcar asistencia (organizador de evento)

**Identificador:** ATT-01

**Descripción:** Implementar `POST /attendance` o `PATCH /attendance/:inscriptionId` que permita al organizador del evento (o administrador) marcar si un inscrito asistió o no. **Registrar fecha y hora del marcaje. Solo antes de que el evento cierre o plazo definido.**

**Archivos que deberán crearse o modificarse:**
- `backend/src/modules/attendance/attendance.controller.ts`
- `backend/src/modules/attendance/attendance.service.ts`
- `backend/src/modules/attendance/attendance.routes.ts`
- `backend/src/modules/attendance/attendance.dto.ts` (Zod)

**Dependencias:** INSC-01, USR-03.

**Resultado esperado:** Organizador marca asistencia de inscritos en sus eventos; registro queda asociado al evento y usuario.

**Criterios para considerar terminada la tarea:**
- Organizador marca asistencia (asistió / no asistió).
- Registro incluye fecha y hora.
- No permite marcar asistencia en evento no propio (salvo administrador).
- No permite modificar asistencia después del cierre del evento.

**Pruebas que deberá realizarse:**
- Prueba de integración (Supertest): marcar asistencia como organizador.
- Prueba de integración (Supertest): marcar asistencia como no organizador responde 403.
- Prueba manual (Postman): listar inscritos y marcar asistencia.

**Commit sugerido:** `feat: registro de asistencia por organizador`

---

### Tarea ATT-02: Consultar asistencia de un evento

**Identificador:** ATT-02

**Descripción:** Implementar `GET /events/:id/attendance` que liste inscritos y su estado de asistencia (asistió / no asistido / pendiente) para un evento. **Acceso restringido al organizador, docente supervisor o administrador.**

**Archivos que deberán crearse o modificarse:**
- `backend/src/modules/attendance/attendance.controller.ts` (agregar listar)
- `backend/src/modules/attendance/attendance.service.ts`
- `backend/src/modules/attendance/attendance.routes.ts`

**Dependencias:** ATT-01.

**Resultado esperado:** Organizador consulta la lista de asistencia de su evento.

**Criterios para considerar terminada la tarea:**
- `GET /events/:id/attendance` devuelve inscritos con estado de asistencia.
- Acceso restringido a organizador del evento, docente supervisor o administrador.

**Pruebas que deberá realizarse:**
- Prueba de integración (Supertest): listar asistencia como organizador.
- Prueba de integración (Supertest): acceso denegado para alumno no organizador.
- Prueba manual (Postman): ver lista de asistentes.

**Commit sugerido:** `feat: consultar lista de asistencia de evento`

---

## Módulo 7: Reportes

### Tarea REP-01: Reporte de participación personal (alumno)

**Identificador:** REP-01

**Descripción:** Implementar `GET /reports/my-participation` que devuelva al usuario autenticado su historial de eventos inscritos y asistidos (estado de asistencia por evento).

**Archivos que deberán crearse o modificarse:**
- `backend/src/modules/reports/report.controller.ts`
- `backend/src/modules/reports/report.service.ts`
- `backend/src/modules/reports/report.routes.ts`

**Dependencias:** INSC-01, ATT-01, USR-03.

**Resultado esperado:** Usuario ve su historial personal de participación.

**Criterios para considerar terminada la tarea:**
- `GET /reports/my-participation` devuelve eventos del usuario con estado de inscripción y asistencia.
- Solo datos del usuario autenticado.

**Pruebas que deberá realizarse:**
- Prueba de integración (Supertest): reporte personal del usuario autenticado.
- Prueba manual (Postman): verificar historial personal.

**Commit sugerido:** `feat: reporte de participación personal`

---

### Tarea REP-02: Reporte global de participación (administrador)

**Identificador:** REP-02

**Descripción:** Implementar `GET /reports/global` que devuelva métricas globales: total de eventos, total de inscritos, total de asistidos, tasa de asistencia, eventos más populares. **Solo administrador. Usar pdfkit para la generación de PDFs.** **Definir en esta tarea qué reportes puede ver el organizador y el docente revisando matriz_actores.md.**

**Archivos que deberán crearse o modificarse:**
- `backend/src/modules/reports/report.controller.ts` (agregar global y exportación)
- `backend/src/modules/reports/report.service.ts`
- `backend/src/modules/reports/report.routes.ts`
- `backend/src/modules/reports/report.export.ts` (utilidades pdfkit y json2csv para CSV)

**Dependencias:** REP-01.

**Resultado esperado:** Administrador genera reportes globales y los exporta. **Organizador y docente pueden ver reportes resumidos por evento según su definición en matriz_actores.md.**

**Criterios para considerar terminada la tarea:**
- `GET /reports/global` devuelve métricas globales.
- Exportación a CSV funciona.
- Exportación a PDF (pdfkit) funciona.
- **Solo administrador tiene acceso total; organizador y docente ven reportes resumidos según define matriz_actores.md.**

**Pruebas que deberá realizarse:**
- Prueba de integración (Supertest): reporte global como administrador.
- Prueba de integración (Supertest): acceso denegado para no administrador.
- Prueba manual (Postman): descargar CSV y PDF.
- **Revisar matriz_actores.md para definir permisos de organizador y docente.**

**Commit sugerido:** `feat: reportes globales de participación con exportación PDF (pdfkit) y CSV`

---

## Módulo 8: Frontend

### Tarea FE-01: Configurar React + Vite y estructura base

**Identificador:** FE-01

**Descripción:** Crear la aplicación frontend con React + Vite, configurar rutas básicas (React Router), y definir estructura de carpetas por módulos (auth, events, inscriptions, attendance, reports). **Solo archivos esenciales para comenzar el desarrollo frontend.**

**Archivos que deberán crearse o modificarse:**
- `frontend/package.json`
- `frontend/vite.config.ts`
- `frontend/src/main.tsx`
- `frontend/src/App.tsx`
- `frontend/src/routes/`
- `frontend/src/pages/` (estructura base)

**Dependencias:** CFG-01, CFG-02.

**Resultado esperado:** Aplicación frontend lista con enrutamiento básico.

**Criterios para considerar terminada la tarea:**
- `npm run dev` levanta el frontend en Vite.
- La aplicación renderiza una página inicial.

**Pruebas que deberá realizarse:**
- Verificar que el frontend carga en el navegador.

**Commit sugerido:** `feat: configurar estructura básica de React + Vite`

---

### Tarea FE-02: Vistas de autenticación (login y registro)

**Identificador:** FE-02

**Descripción:** Implementar páginas de registro y login con formularios validados con Zod (compartido con backend o duplicado en frontend), manejo de errores y redirección tras autenticación exitosa.

**Archivos que deberán crearse o modificarse:**
- `frontend/src/pages/Login.tsx`
- `frontend/src/pages/Register.tsx`
- `frontend/src/components/auth/`
- `frontend/src/lib/validation.ts` (esquemas Zod compartidos o duplicados)

**Dependencias:** FE-01, USR-01, USR-02.

**Resultado esperado:** Usuario puede registrarse e iniciar sesión desde el frontend; errores se muestran en pantalla.

**Criterios para considerar terminada la tarea:**
- Formulario de registro valida campos con Zod.
- Formulario de login valida y envía credenciales.
- Tras login exitoso, redirige a catálogo de eventos.
- Errores de servidor (400, 401) se muestran al usuario.

**Pruebas que deberá realizarse:**
- Prueba manual: registro exitoso desde el navegador.
- Prueba manual: login exitoso y redirección.
- Prueba manual: mensaje de error por credenciales incorrectas.

**Commit sugerido:** `feat: vistas de login y registro en frontend`

---

### Tarea FE-03: Configurar Axios y cliente HTTP

**Identificador:** FE-03

**Descripción:** Configurar Axios con interceptores para enviar cookies httpOnly y conectar con la API del backend.

**Archivos que deberán crearse o modificarse:**
- `frontend/src/api/axiosInstance.ts`

**Dependencias:** FE-01.

**Resultado esperado:** Frontend puede hacer peticiones HTTP al backend con envío automático de cookies.

**Criterios para considerar terminada la tarea:**
- Axios está configurado con baseURL del backend.
- Interceptor adjunta cookies httpOnly a cada petición.

**Pruebas que deberá realizarse:**
- Verificar que Axios envía cookies al backend (prueba de red en devtools).

**Commit sugerido:** `feat: configurar Axios y cliente HTTP con cookies`

---

### Tarea FE-04: Catálogo y detalle de eventos en frontend

**Identificador:** FE-04

**Descripción:** Implementar página de listado de eventos con filtros (tipo, fecha, lugar) y página de detalle de evento con botón de inscripción si hay cupos.

**Archivos que deberán crearse o modificarse:**
- `frontend/src/pages/EventsList.tsx`
- `frontend/src/pages/EventDetail.tsx`
- `frontend/src/components/events/`

**Dependencias:** FE-02, EVT-01.

**Resultado esperado:** Usuario navega el catálogo de eventos, filtra y ve detalles de un evento.

**Criterios para considerar terminada la tarea:**
- Lista de eventos se carga desde el backend.
- Filtros funcionan y se reflejan en la URL o estado.
- Detalle de evento muestra cupos disponibles.
- Botón de inscripción aparece si hay cupos y usuario autenticado.

**Pruebas que deberá realizarse:**
- Prueba manual: navegar catálogo y filtrar eventos.
- Prueba manual: ver detalle de evento.
- Prueba manual: botón de inscripción deshabilitado si no hay cupos.

**Commit sugerido:** `feat: catálogo y detalle de eventos en frontend`

---

### Tarea FE-05: Inscripciones y mis eventos en frontend

**Identificador:** FE-05

**Descripción:** Implementar flujo de inscripción desde el detalle del evento, vista de "Mis inscripciones" con historial y botón de cancelar inscripción propia.

**Archivos que deberán crearse o modificarse:**
- `frontend/src/pages/MyInscriptions.tsx`
- `frontend/src/components/inscriptions/`

**Dependencias:** FE-03, INSC-01, INSC-02.

**Resultado esperado:** Usuario se inscribe en eventos, ve sus inscripciones y las cancela.

**Criterios para considerar terminada la tarea:**
- Botón "Inscribirse" llama al backend y actualiza el estado local.
- Vista "Mis inscripciones" lista eventos del usuario.
- Botón "Cancelar inscripción" funciona y libera cupo en la UI.
- Mensajes de error por cupo agotado o duplicado.

**Pruebas que deberá realizarse:**
- Prueba manual: inscribirse en un evento.
- Prueba manual: ver mis inscripciones.
- Prueba manual: cancelar inscripción.

**Commit sugerido:** `feat: inscripciones y mis eventos en frontend`

---

### Tarea FE-05: Marcar y consultar asistencia (organizador) en frontend

**Identificador:** FE-05

**Descripción:** Implementar vista para que el organizador vea la lista de inscritos de sus eventos y marque asistencia (asistió / no asistido).

**Archivos que deberán crearse o modificarse:**
- `frontend/src/pages/EventAttendance.tsx`
- `frontend/src/components/attendance/`

**Dependencias:** FE-03, ATT-01, ATT-02.

**Resultado esperado:** Organizador marca asistencia de sus inscritos.

**Criterios para considerar terminada la tarea:**
- Organizador ve lista de inscritos de su evento.
- Puede marcar asistió / no asistido por cada inscrito.
- Cambios se reflejan en la UI sin recargar.

**Pruebas que deberá realizarse:**
- Prueba manual: organizar evento y marcar asistencia.
- Prueba manual: no organizador no ve opción de marcar asistencia.

**Commit sugerido:** `feat: marcar asistencia en frontend`

---

### Tarea FE-06: Reportes en frontend

**Identificador:** FE-06

**Descripción:** Implementar vista de reportes personales (mi participación) y globales (administrador) con descarga de CSV/PDF.

**Archivos que deberán crearse o modificarse:**
- `frontend/src/pages/MyReports.tsx`
- `frontend/src/pages/GlobalReports.tsx`
- `frontend/src/components/reports/`

**Dependencias:** FE-01, REP-01, REP-02.

**Resultado esperado:** Usuario ve su participación; administrador ve reportes globales y descarga archivos.

**Criterios para considerar terminada la tarea:**
- Usuario autenticado ve su historial de participación.
- Administrador ve métricas globales.
- Descarga de CSV y PDF funciona desde el frontend.

**Pruebas que deberá realizarse:**
- Prueba manual: ver mis reportes.
- Prueba manual (administrador): ver reportes globales y descargar.

**Commit sugerido:** `feat: reportes en frontend`

---

## Módulo 9: Integración

### Tarea INT-01: Conectar frontend con backend (CORS y cookies)

**Identificador:** INT-01

**Descripción:** Configurar CORS en el backend para aceptar peticiones del frontend, asegurar que las cookies httpOnly se envíen y reciban correctamente entre dominios (localhost o producción), y definir variables de entorno para producción. **.env (frontend y backend) con URLs de producción (sin credenciales reales)**.

**Archivos que deberán crearse o modificarse:**
- `backend/src/config/cors.config.ts`
- `backend/src/app.ts` o `server.ts` (aplicar CORS)
- `.env` (frontend y backend) con URLs de producción (valores de ejemplo, sin credenciales reales)

**Dependencias:** Todos los módulos de backend (1-7) y FE-01 a FE-06.

**Resultado esperado:** Frontend y backend se comunican correctamente con autenticación por cookies.

**Criterios para considerar terminada la tarea:**
- Peticiones del frontend al backend incluyen cookies.
- Backend responde con `Access-Control-Allow-Credentials: true`.
- No hay errores de CORS en el navegador.

**Criterios para considerar terminada la tarea:**
- Peticiones del frontend al backend incluyen cookies.
- Backend responde con `Access-Control-Allow-Credentials: true`.
- No hay errores de CORS en el navegador.

**Commit sugerido:** `feat: integración frontend-backend con CORS y cookies`

---

### Tarea INT-02: Pruebas de extremo a extremo (end-to-end)

**Identificador:** INT-02

**Descripción:** Ejecutar flujos completos: registro → login → ver eventos → inscribirse → marcar asistencia → ver reporte personal. **Verificar que no haya pérdida de datos ni inconsistencias.**

**Archivos que deberán crearse o modificarse:**
- `docs/pruebas-e2e.md` (registro de casos de prueba)
- Scripts de prueba en Postman o colección exportable

**Dependencias:** INT-01.

**Resultado esperado:** Flujo completo del usuario funciona sin errores.

**Criterios para considerar terminada la tarea:**
- Registro de usuario nuevo exitoso.
- Login y acceso a catálogo.
- Inscripción con control de cupos.
- Asistencia marcada por organizador.
- Reporte personal generado.

**Pruebas que deberá realizarse:**
- Ejecutar colección de Postman con todos los endpoints.
- Ejecutar flujo manual completo en el navegador.
- Verificar consola del navegador sin errores de red.

**Commit sugerido:** `feat: pruebas de integración end-to-end completadas`

---

## Módulo 10: Pruebas

### Tarea TST-01: Ejecutar suite de pruebas automatizadas

**Identificador:** TST-01

**Descripción:** Ejecutar todas las pruebas unitarias y de integración (Jest + Supertest) y reportar cobertura. Corregir fallos críticos antes de la entrega.

**Archivos que deberán crearse o modificarse:**
- `backend/src/**/*.test.ts` (archivos de prueba por módulo)
- `package.json` (script test)

**Dependencias:** Todas las tareas anteriores.

**Resultado esperado:** Suite de pruebas verde con cobertura en flujos críticos.

**Criterios para considerar terminada la tarea:**
- `npm test` pasa sin errores.
- Cobertura mínima en endpoints de autenticación, inscripción, asistencia y reportes.

**Pruebas que deberá realizarse:**
- Ejecutar `npm test` y revisar reporte de cobertura.
- Corregir pruebas fallidas.

**Commit sugerido:** `test: suite de pruebas automatizadas completada`

---

### Tarea TST-02: Pruebas manuales finales con Postman

**Identificador:** TST-02

**Descripción:** Ejecutar la colección de Postman con todos los endpoints documentados, validar respuestas, códigos de estado y cuerpos de respuesta.

**Archivos que deberán crearse o modificarse:**
- `docs/postman-collection.json` (colección exportable, opcional)

**Dependencias:** TST-01.

**Resultado esperado:** Todos los endpoints funcionan según la especificación.

**Criterios para considerar terminada la tarea:**
- Colección de Postman pasa en entorno de desarrollo.
- Endpoints críticos (auth, events, inscriptions, attendance, reports) responden correctamente.

**Pruebas que deberá realizarse:**
- Ejecutar colección completa en Postman.
- Documentar cualquier fallo y corregirlo.

**Commit sugerido:** `test: pruebas manuales con Postman validadas`

---

## Puntos de commit sugeridos por módulo

| ID | Tarea | Commit sugerido |
|----|-------|-----------------|
| CFG-01 | Inicializar repositorio y estructura básica | `chore: inicializar repositorio con estructura básica` |
| CFG-02 | README.md inicial y .env.example sin credenciales reales | `chore: agregar README.md inicial y .env.example seguro` |
| CFG-03 | Configurar Docker y variables de entorno | `chore: configurar Docker y variables de entorno` |
| DB-01 | Instalar y configurar Prisma con PostgreSQL | `feat: configurar Prisma ORM con PostgreSQL` |
| DB-02 | Definir modelos de datos (ERD implementado) | `feat: definir modelo de datos en Prisma (usuarios, eventos, inscripciones, asistencia)` |
| DB-03 | Datos semilla (usuario por cada rol + eventos de ejemplo) | `feat: insertar datos semilla (usuarios y eventos de ejemplo)` |
| USR-01 | Registro de usuario (solo alumno por defecto) | `feat: endpoint de registro de usuarios (rol alumno por defecto)` |
| USR-02 | Login con cookie httpOnly, SameSite y secure solo en producción | `feat: endpoint de login con cookie httpOnly, SameSite y secure condicional` |
| USR-03 | Middleware de autenticación y autorización RBAC | `feat: middleware de autenticación y autorización RBAC` |
| USR-04 | Perfil y cambio de contraseña | `feat: perfil de usuario y cambio de contraseña` |
| EVT-01 | Listado y detalle de eventos | `feat: listado y detalle de eventos` |
| EVT-02 | Crear, editar y cancelar eventos (organizador) | `feat: crear, editar y cancelar eventos (organizador)` |
| INSC-01 | Inscripción con control de cupos concurrente | `feat: inscripción a eventos con control de cupos concurrente` |
| INSC-02 | Cancelar inscripción propia | `feat: cancelar inscripción propia y liberar cupo` |
| ATT-01 | Marcar asistencia (organizador) | `feat: registro de asistencia por organizador` |
| ATT-02 | Consultar asistencia de un evento | `feat: consultar lista de asistencia de evento` |
| REP-01 | Reporte de participación personal (alumno) | `feat: reporte de participación personal` |
| REP-02 | Reporte global de participación (administrador) | `feat: reportes globales de participación con exportación PDF (pdfkit) y CSV` |
| FE-01 | Configurar React + Vite y estructura básica | `feat: configurar estructura básica de React + Vite` |
| FE-02 | Vistas de autenticación (login y registro) | `feat: vistas de login y registro en frontend` |
| FE-03 | Configurar Axios y cliente HTTP | `feat: configurar Axios y cliente HTTP con cookies` |
| FE-04 | Catálogo y detalle de eventos en frontend | `feat: catálogo y detalle de eventos en frontend` |
| FE-05 | Inscripciones y mis eventos en frontend | `feat: inscripciones y mis eventos en frontend` |
| FE-05 | Marcar y consultar asistencia (organizador) en frontend | `feat: marcar asistencia en frontend` |
| FE-06 | Reportes en frontend | `feat: reportes en frontend` |
| INT-01 | Conectar frontend con backend (CORS y cookies) | `feat: integración frontend-backend con CORS y cookies` |
| INT-02 | Pruebas de extremo a extremo (end-to-end) | `feat: pruebas de integración end-to-end completadas` |
| TST-01 | Ejecutar suite de pruebas automatizadas | `test: suite de pruebas automatizadas completada` |
| TST-02 | Pruebas manuales finales con Postman | `test: pruebas manuales con Postman validadas` |

---

## Confirmación de ordenamiento

**Ninguna tarea depende de otra que aparece después en el plan.** El plan utiliza estrictamente un ordenamiento topológico donde todas las flechas apuntan de tareas de módulo inferior a superior. Esto se evidencia en:

1. **Módulo 1 (Configuración):** Tareas CFG-01 y CFG-03 — sin dependencias, primeras en ejecutarse
2. **Módulo 2 (Base de datos):** Tareas DB-01, DB-02 y DB-03 — dependen solo de los módulos de configuración
3. **Módulo 3 (Usuarios):** Tareas USR-01 a USR-04 — dependen solo de la base de datos
4. **Módulo 4 (Eventos):** Tareas EVT-01 y EVT-02 — dependen de usuarios y base de datos
5. **Módulo 5 (Inscripciones):** Tareas INSC-01 y INSC-02 — dependen de eventos, usuarios y base de datos
6. **Módulo 6 (Asistencia):** Tareas ATT-01 y ATT-02 — dependen de inscripciones y usuarios
7. **Módulo 7 (Reportes):** Tareas REP-01 y REP-02 — dependen de inscripciones, asistencia y usuarios
8. **Módulo 8 (Frontend):** Tareas FE-01 a FE-06 — dependen **exclusivamente** de los módulos backend (1-7), nunca al revés
9. **Módulo 9 (Integración):** Tareas INT-01 y INT-02 — dependen de todos los módulos anteriores
10. **Módulo 10 (Pruebas):** Tareas TST-01 y TST-02 — dependen de todos los módulos anteriores

**Principio clave:** El desarrollo fluye en una dirección lineal: configuración → base de datos → lógica backend → frontend → integración → pruebas. No hay retrocesos ni dependencias hacia tareas posteriores, lo que garantiza un progreso constante y medible para un estudiante con tiempo limitado.

---
---
## Siguientes pasos tras aprobación del plan

1. Revisar y aprobar este plan de desarrollo.
2. Iniciar la ejecución del Módulo 1 (Configuración).
3. Avanzar módulo por módulo, verificando cada tarea con sus pruebas.
4. Realizar los commits sugeridos al finalizar cada módulo.

---
PLAN_DESARROLLO.md