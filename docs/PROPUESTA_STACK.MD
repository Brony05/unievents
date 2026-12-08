# Propuesta de Stack Tecnológico — UniEvents

Este documento propone el stack tecnológico completo para el desarrollo de UniEvents, basado en la arquitectura monolítica modular seleccionada. No contiene código fuente; es una especificación de diseño para revisión y aprobación antes de iniciar el desarrollo.

---

## Contexto aprobado

| Elemento | Detalle |
|----------|---------|
| Equipo | 1 estudiante con tiempo limitado para desarrollo, pruebas y despliegue |
| Arquitectura | Monolítica modular |
| Módulos (v1) | auth, events, inscriptions, attendance, reports |
| Módulos (opcional v2) | notifications (SMTP), waiting list |
| Control de cupos | Transacción ACID, bloqueo de fila del evento, índice único (evento_id, usuario_id) |
| Reportes | Participación (inscritos vs. asistidos, exportación CSV/PDF) |
| Roles | Alumno, Docente, Organizador, Administrador |
| Seguridad | JWT para autenticación y autorización (RBAC) |

---

---

## Evaluación de tecnologías por categoría

### 1. Backend

| Tecnología | Función | Ventajas | Desventajas | Justificación |
|------------|---------|----------|-------------|---------------|
| Node.js con Express | Servidor y API REST | Curva de aprendizaje baja, ecosistema masivo, desarrollo rápido, un solo lenguaje (JS/TS) en full stack | Menos estructurado que frameworks opinados, requiere disciplina para no convertirse en "spaghetti code" | Ideal para 1 estudiante con tiempo limitado. Permite usar JavaScript/TypeScript en todo el stack. |
| NestJS | Servidor y API REST | Estructura opinada, modularidad nativa, inyección de dependencias, TypeScript de primera clase | Curva de aprendizaje más alta que Express, sobrecarga para un proyecto pequeño | Buena opción si se prefiere estructura, pero puede ser excesivo para un MVP de 1 persona. |
| Spring Boot | Servidor y API REST | Mature, ecosistema empresarial, Spring Security robusto, excelente para Java | Curva de aprendizaje alta, verboso, requiere más configuración inicial, más pesado en recursos | Sobrecargado para un equipo de 1 estudiante con tiempo limitado. |

**Recomendación:** Node.js con Express (o NestJS si se prefiere más estructura, pero Express es más rápido para MVP).

---

### 2. Persistencia (Base de datos)

| Tecnología | Función | Ventajas | Desventajas | Justificación |
|------------|---------|----------|-------------|---------------|
| PostgreSQL | Base de datos relacional principal | Soporte nativo de transacciones ACID, `SELECT ... FOR UPDATE`, índices únicos, JSONB, excelente integridad de datos | Consume más recursos que MySQL en configuraciones básicas | Ideal para control de cupos con concurrencia y requisitos de integridad de inscripciones. |
| MySQL | Base de datos relacional principal | Muy popular, fácil de instalar, buen rendimiento en lecturas | Soporte de `SELECT ... FOR UPDATE` solo con motor InnoDB; menos avanzado que PostgreSQL para consultas analíticas y características de integridad | Alternativa válida, pero PostgreSQL es superior para este caso de uso por su madurez en transacciones y bloqueo de filas. |

**Recomendación:** PostgreSQL.

---

### 3. ORM / Acceso a datos

| Tecnología | Función | Ventajas | Desventajas | Justificación |
|------------|---------|----------|-------------|---------------|
| Prisma | ORM para Node.js | Tipo seguro, migraciones automáticas, excelente DX, soporta transacciones y `$queryRaw` para SQL directo | Requiere configuración adicional para relaciones complejas; no tiene soporte nativo para todos los tipos de datos de PostgreSQL sin ajustes | Muy adecuado para 1 estudiante: fácil de configurar, buen soporte de TypeScript, y permite `SELECT ... FOR UPDATE` vía `$queryRaw`. Código abierto bajo licencia Apache 2.0 sin límites de uso en la versión gratuita. |
| Spring Data JPA | ORM para Java | Maduro, integración total con Spring Boot, repositorios automáticos | Verboso, requiere entender JPA/Hibernate, bloqueo de fila requiere `@Lock` o consultas nativas | Solo tiene sentido si se elige Spring Boot como backend. |

**Recomendación:** Prisma.


---

### 4. Frontend

| Tecnología | Función | Ventajas | Desventajas | Justificación |
|------------|---------|----------|-------------|---------------|
| React | Interfaz de usuario | Ecosistema enorme, componentes reutilizables, mucha documentación, fácil de aprender para JS/TS | Requiere conocer hooks y estado, configuración de build (Vite/Webpack) | Estándar de la industria, muchos recursos para estudiantes, buena integración con Node.js backend. |
| Vue | Interfaz de usuario | Curva de aprendizaje más suave que React, documentación excelente, progresivo | Comunidad más pequeña que React, menos ofertas laborales | Buena alternativa, pero React tiene más recursos disponibles. |
| JavaScript puro (HTML/CSS/JS) | Interfaz de usuario | Sin dependencias, sin build step, inmediato | Difícil de mantener a medida que crece la interfaz, sin componentes reutilizables, más código manual | Solo para prototipos muy simples; no recomendado para una aplicación con múltiples roles y reportes. |

**Recomendación:** React (con Vite para build rápido).

---

### 5. Seguridad (Autenticación y Autorización)

| Tecnología | Función | Ventajas | Desventajas | Justificación |
|------------|---------|----------|-------------|---------------|
| JWT (JSON Web Tokens) | Autenticación stateless y autorización basada en roles | No requiere sesiones en servidor, fácil de escalar, estándar de la industria, funciona bien con APIs REST | Los tokens son difíciles de revocar antes de expirar, tamaño del token crece con más claims | Adecuado para una aplicación monolítica con roles definidos. Se puede usar tiempo de expiración corto (ej. 1 hora). |
| bcrypt o argon2 | Hash de contraseñas | Almacena contraseñas de forma segura, resistente a ataques de fuerza bruta y tablas arcoíris | Requiere tiempo de cómputo adicional en el login | Obligatorio para proteger las credenciales de los usuarios. Se recomienda argon2 si el entorno lo soporta, de lo contrario bcrypt con factor de costo 10-12. |

**Recomendación:** JWT con expiración corta + hash de contraseñas con argon2 (o bcrypt como alternativa).

---

### Decisiones técnicas adicionales

**Almacenamiento del JWT: cookie httpOnly (no localStorage)**

Se recomienda almacenar el JWT en una cookie `httpOnly`, `secure` y `SameSite=Strict` en lugar de `localStorage`.

*Justificación:* `localStorage` es vulnerable a ataques XSS (cualquier script malicioso puede leer el token). Una cookie `httpOnly` no es accesible desde JavaScript, lo que reduce significativamente el riesgo de robo de token mediante XSS. Para una aplicación educativa con usuarios estudiantes, la seguridad de las sesiones es prioritaria. El backend establece la cookie tras el login exitoso y el frontend la envía automáticamente en cada petición.

**Lenguaje: TypeScript (no JavaScript puro)**

Se recomienda TypeScript en todo el stack (backend Node.js y frontend React).

*Justificación:* TypeScript añade tipado estático que detecta errores en tiempo de desarrollo, mejora la documentación implícita del código y facilita el mantenimiento. Para 1 estudiante trabajando solo, esto reduce el tiempo depurando errores de tipos y hace que el código sea más predecible. Tanto Express como React tienen excelente soporte para TypeScript.

**Librería de validación de entrada: Zod**

Se recomienda Zod para validar esquemas de entrada en el backend y frontend.

*Justificación:* Zod permite definir esquemas de validación con TypeScript, inferir tipos automáticamente y compartir esquemas entre frontend y backend. Es ligero, fácil de aprender y se integra bien con Express y React. Alternativa: Joi, pero Zod tiene mejor experiencia de desarrollador con TypeScript.

**Librería para exportar CSV/PDF: json2csv (CSV) y Puppeteer o jsPDF (PDF)**

*Justificación:* Para CSV, `json2csv` es sencilla y suficiente. Para PDF, `jsPDF` funciona en el frontend sin necesidad de servidor adicional, o `Puppeteer` en el backend para generar PDFs a partir de HTML con mejor control de diseño. Para el MVP, se sugiere empezar con `json2csv` para CSV y `jsPDF` para PDF básico, y evaluar Puppeteer si se requiere maquetación compleja en v2.


---

### 6. Infraestructura y Despliegue

| Tecnología | Función | Ventajas | Desventajas | Justificación |
|------------|---------|----------|-------------|---------------|
| Docker | Contenedorización de la aplicación y base de datos | Entornos consistentes (dev/prod), fácil de compartir, aislamiento de dependencias, despliegue sencillo | Curva de aprendizaje básica, overhead mínimo | Aporta valor real: evita el "funciona en mi máquina" y simplifica el despliegue en un solo servidor. |
| Kubernetes | Orquestación de contenedores | Escalado automático, autoreparación, despliegues rolling | Complejidad operativa muy alta, sobrecargo para un solo contenedor/monolito | **No se justifica** para este proyecto: 1 estudiante, monolito, pocos usuarios, tiempo limitado. |

**Recomendación:** Docker (sin Kubernetes).


---

## Respuestas a requisitos específicos

### 1. Bloqueo de fila con el ORM elegido (Prisma)

**¿Permite Prisma el bloqueo de fila (SELECT ... FOR UPDATE)?**

Prisma no tiene un método nativo de alto nivel como `prisma.event.update({ lock: true })`. Sin embargo, permite ejecutar SQL crudo mediante `$queryRaw` o `$queryRawUnsafe`, lo que sí permite usar `SELECT ... FOR UPDATE` directamente sobre PostgreSQL.

**Cómo se resolvería:**

```text
1. Iniciar una transacción con Prisma: await prisma.$transaction(async (prisma) => { ... })
2. Dentro de la transacción, ejecutar: await prisma.$queryRaw`SELECT * FROM events WHERE id = ${eventId} FOR UPDATE`
3. Verificar que inscritos_actuales < cupo_maximo
4. Insertar la inscripción e incrementar el contador
5. Si todo sale bien, la transacción se confirma (commit); si hay error, se revierte (rollback)
```

El índice único sobre `(evento_id, usuario_id)` se define en el esquema de Prisma con el atributo `@@unique([eventoId, usuarioId])`, lo que evita inscripciones duplicadas incluso a nivel de base de datos.

---

### 2. Control de acceso por rol (RBAC) con JWT

**Flujo propuesto:**

1. **Login:** El usuario se autentica con correo institucional y contraseña. El servidor valida las credenciales y genera un JWT que contiene el `userId` y el `rol` (alumno, docente, organizador, administrador) en el payload.
2. **Almacenamiento en cliente:** El frontend guarda el JWT (en localStorage o cookie httpOnly) y lo envía en el encabezado `Authorization: Bearer <token>` en cada petición.
3. **Middleware de autenticación:** En el backend, un middleware verifica la firma y expiración del JWT. Si es válido, extrae `userId` y `rol` y los adjunta al objeto de la petición (`req.user`).
4. **Middleware de autorización por rol:** Antes de llegar a los controladores de cada módulo, se verifica que el rol del usuario tenga permiso para la operación. Ejemplos:
   - `POST /inscriptions`: solo `alumno`, `docente`, `organizador`, `administrador`
   - `POST /events`: solo `organizador`, `administrador`
   - `GET /events/:id/attendance`: solo `organizador` (del evento), `docente` (supervisado), `administrador`
   - `GET /reports/global`: solo `administrador`
5. **Verificación de propiedad:** Para operaciones sobre recursos propios (editar mi evento, cancelar mi inscripción), el backend verifica que el `userId` del JWT coincida con el propietario del recurso, o que el rol sea `administrador`.

---

### 3. Valor de Docker y justificación de Kubernetes

**¿Docker aporta valor real?**

Sí. Docker aporta valor real incluso para un equipo de 1 estudiante:

- **Consistencia de entorno:** La base de datos PostgreSQL y la aplicación Node.js corren igual en desarrollo y en producción.
- **Aislamiento de dependencias:** No es necesario instalar Node.js, PostgreSQL o herramientas de build directamente en el sistema operativo del estudiante.
- **Despliegue sencillo:** Un solo `docker-compose.yml` levanta la aplicación y la base de datos con un comando.
- **Portabilidad:** El contenedor puede llevarse a cualquier servidor (VPS, PaaS) sin reconfigurar nada.

**¿Se justifica Kubernetes?**

No. Kubernetes **no se justifica** en este proyecto porque:

- El sistema es un monolito modular (un solo contenedor de aplicación + un contenedor de base de datos).
- No hay necesidad de escalado automático ni despliegues continuos rolling.
- La curva de aprendizaje y la carga operativa de Kubernetes consumirían tiempo que el estudiante necesita para desarrollar la funcionalidad core.
- Con Docker Compose se tiene todo lo necesario para el MVP.

---

### 4. Estrategia de pruebas (Postman y pruebas automatizadas)

**Pruebas con Postman (manuales y semi-automatizadas):**

- Crear una colección de Postman con todos los endpoints de la API (auth, events, inscriptions, attendance, reports).
- Incluir pruebas de: registro de usuario, login, inscripción a evento con cupo disponible, intento de inscripción cuando no hay cupos (debe fallar), inscripción duplicada (debe fallar por índice único), marcar asistencia, consultar reportes, acceso denegado por rol incorrecto.
- Usar variables de entorno de Postman para el URL base y el token JWT.
- Ejecutar la colección antes de cada entrega para verificar que nada se rompió.

**Pruebas automatizadas:**

- **Pruebas unitarias:** Para funciones puras de cada módulo (ej. validación de horarios superpuestos, cálculo de cupos disponibles, formato de fechas en reportes).
- **Pruebas de integración:** Para endpoints críticos de la API, usando una base de datos de prueba separada (PostgreSQL en contenedor diferente). Incluir pruebas de concurrencia simulando dos inscripciones simultáneas al último cupo. No usar SQLite para estas pruebas, ya que no soporta `SELECT ... FOR UPDATE`.
- **Herramientas sugeridas:** Jest (para Node.js/Express) o Vitest, junto con Supertest para pruebas HTTP.

**Cobertura mínima sugerida (centrada en flujos críticos):**

- Endpoints de autenticación: registro, login y cambio de contraseña.
- Flujo de inscripción completa: inscribirse a evento con cupo disponible, intento de inscripción cuando no hay cupos (debe fallar), inscripción duplicada (debe fallar por índice único).
- Concurrencia de inscripciones: dos intentos simultáneos al último cupo, solo uno debe tener éxito.
- Endpoints de asistencia: marcar asistencia y consultar lista de asistentes.
- Control de acceso por rol: acceso denegado para rol incorrecto en eventos, inscripciones y reportes globales.
- Endpoints de reportes: generación de reporte de participación con datos de ejemplo.


---

## Comparación de combinaciones completas de stack

Se comparan dos combinaciones completas antes de definir la recomendación final.

### Opción A: Stack JavaScript/TypeScript completo

| Capa | Tecnología |
|------|------------|
| Backend | Node.js + Express |
| Persistencia | PostgreSQL |
| ORM | Prisma |
| Frontend | React + Vite |
| Seguridad | JWT (jsonwebtoken) |
| Pruebas | Jest + Supertest + Postman |
| Infraestructura | Docker + Docker Compose |

**Ventajas:**
* Un solo lenguaje (JavaScript/TypeScript) en todo el stack: menos contexto que cambiar para 1 estudiante.
* Express + Prisma tiene una curva de aprendizaje muy baja.
* React es el frontend con más recursos y tutoriales disponibles.
* Docker Compose levanta todo con un comando.

**Desventajas:**
* Express requiere más disciplina para mantener la modularidad (no es tan opinado como NestJS o Spring Boot).

---

### Opción B: Stack Java empresarial

| Capa | Tecnología |
|------|------------|
| Backend | Spring Boot |
| Persistencia | PostgreSQL |
| ORM | Spring Data JPA |
| Frontend | Vue 3 |
| Seguridad | Spring Security + JWT |
| Pruebas | JUnit + MockMvc + Postman |
| Infraestructura | Docker + Docker Compose |

**Ventajas:**
* Spring Security es muy robusto para RBAC.
* Spring Data JPA abstrae bien el acceso a datos.
* Estructura muy definida que guía al desarrollador.

**Desventajas:**
* Curva de aprendizaje alta para 1 estudiante con tiempo limitado (Java, Spring, JPA, Hibernate).
* Más código boilerplate y configuración inicial.
* Consume más memoria RAM (JVM + PostgreSQL + frontend).
* Vue tiene menos recursos disponibles que React para un estudiante que empieza.


---

### Tabla comparativa de combinaciones

| Criterio | Opción A (Node.js + Express + Prisma + React) | Opción B (Spring Boot + JPA + Vue) |
|----------|-----------------------------------------------|------------------------------------|
| Curva de aprendizaje | Baja | Alta |
| Tiempo de desarrollo inicial (MVP) | Rápido | Lento |
| Un solo lenguaje full stack | Sí (JavaScript/TypeScript) | No (Java + Vue JS) |
| Control de cupos con bloqueo de fila | Sí (Prisma $queryRaw + PostgreSQL) | Sí (JPA @Lock + PostgreSQL) |
| RBAC con JWT | Sí (jsonwebtoken + middleware propio) | Sí (Spring Security) |
| Pruebas automatizadas | Jest + Supertest | JUnit + MockMvc |
| Dockerización | Sencilla | Sencilla |
| Kubernetes justificado | No | No |
| Adecuación para 1 estudiante con tiempo limitado | Muy alta | Baja |

---

## Recomendación final de stack

Se recomienda la **Opción A: Node.js + Express + PostgreSQL + Prisma + React + JWT + Docker**.

**Justificación principal:** Es la combinación que mejor se adapta al contexto de **1 estudiante con tiempo limitado**. Permite entregar el MVP más rápido, con menos complejidad operativa y con un solo lenguaje en todo el stack.


---

## Tabla final de stack y cómo se integran las tecnologías

| Capa | Tecnología | Versión sugerida | Función en el sistema | Integración con otras tecnologías |
|------|------------|------------------|----------------------|-----------------------------------|
| Frontend | React + Vite | React 18+, Vite 5+ | Interfaz de usuario para los 4 roles; consume la API REST del backend | Consume endpoints de Express mediante `fetch` o `axios`. Envía JWT en cookie httpOnly. |
| Backend | Node.js + Express | Node.js 22 LTS, Express 4.18+ | API REST, lógica de negocio, control de acceso por rol, orquestación de módulos | Recibe peticiones de React. Usa Prisma para hablar con PostgreSQL. Genera y valida JWT, hashea contraseñas con argon2/bcrypt. |
| ORM | Prisma | Prisma 5+ | Mapeo objeto-relacional, migraciones, transacciones, `$queryRaw` para `SELECT ... FOR UPDATE` | Se conecta a PostgreSQL. Exporta clientes tipados para usar en los servicios de cada módulo. |
| Base de datos | PostgreSQL | PostgreSQL 15+ | Almacenamiento de usuarios, eventos, inscripciones, asistencia, log de auditoría | Recibe conexiones de Prisma. Soporta transacciones ACID y bloqueo de fila. |
| Seguridad | JWT + argon2/bcrypt | jsonwebtoken 9+, argon2 0.4+ o bcrypt 5+ | Generación, firma y verificación de tokens con rol embebido; hash seguro de contraseñas | Express middleware verifica el token en cookie httpOnly en cada petición protegida. Hashea contraseñas antes de guardarlas en PostgreSQL. |
| Pruebas | Jest + Supertest | Jest 29+, Supertest 6+ | Pruebas unitarias y de integración de endpoints | Prueba los controladores de Express y la lógica de servicios. |
| Pruebas manuales | Postman | Postman 10+ | Colección de pruebas de API, validación de flujos de usuario | Envía peticiones HTTP al servidor Express en desarrollo o producción. |
| Infraestructura | Docker + Docker Compose | Docker 24+, Compose v2 | Contenedorización de la app Node.js y PostgreSQL | `docker-compose.yml` define dos servicios: `app` (Node.js) y `db` (PostgreSQL), conectados por red interna. |

**Nota sobre versiones:** Las versiones sugeridas son LTS o estables vigentes a diciembre de 2026. Verifíquelas en los sitios oficiales antes de iniciar el desarrollo: nodejs.org, expressjs.com, prisma.io, react.dev, vitejs.dev, postgresql.org.

---

## Dependencias imprescindibles para el MVP

| Categoría | Dependencia | Propósito |
|-----------|-------------|-----------|
| Backend | `express` | Servidor web y enrutamiento de la API REST |
| Backend | `prisma` | ORM, migraciones y cliente tipado para PostgreSQL |
| Backend | `@prisma/client` | Cliente generado por Prisma para consultas a la BD |
| Backend | `jsonwebtoken` | Generación y verificación de JWT |
| Backend | `argon2` o `bcrypt` | Hash seguro de contraseñas |
| Backend | `zod` | Validación de esquemas de entrada |
| Backend | `cors` | Control de acceso entre frontend y backend |
| Backend | `cookie-parser` | Lectura de cookies httpOnly en el servidor |
| Frontend | `react` | Interfaz de usuario |
| Frontend | `vite` | Servidor de desarrollo y build tool |
| Frontend | `axios` o `fetch` nativo | Cliente HTTP para consumir la API |
| Frontend | `zod` | Validación de formularios en el cliente (compartido con backend) |
| Frontend | `json2csv` | Exportación de reportes a CSV |
| Frontend | `jspdf` | Exportación de reportes a PDF (básico) |
| Infraestructura | `docker` | Contenedorización de la app y la BD |
| Infraestructura | `docker-compose` | Orquestación local de servicios (app + PostgreSQL) |
| Pruebas | `jest` | Framework de pruebas unitarias |
| Pruebas | `supertest` | Pruebas de integración HTTP para Express |
| Pruebas | `postman` | Pruebas manuales de la API |

---

## Riesgos del stack

| Riesgo | Descripción | Mitigación |
|--------|-------------|------------|
| Complejidad de Express sin estructura opinada | Express no impone modularidad; el código puede volverce desordenado si no se cuida | Organizar por módulos de dominio (auth, events, inscriptions, attendance, reports) con capas claras (controladores, servicios, repositorios) |
| Curva de aprendizaje de TypeScript | Si el estudiante no conoce TypeScript, puede ralentizar el inicio | Usar TypeScript solo en archivos críticos; permitir JavaScript en partes simples si es necesario |
| Riesgo de seguridad en JWT | Tokens en cookie httpOnly reducen riesgo XSS, pero no eliminan CSRF completamente | Usar `SameSite=Strict` y `secure` en la cookie; validar origen en peticiones sensibles |
| Dependencia de un solo desarrollador | Todo recae en 1 persona; si hay bloqueo, el proyecto se detiene | Documentar decisiones de arquitectura y stack; mantener commits pequeños y frecuentes |
| Versiones de dependencias | Las versiones LTS sugeridas pueden cambiar antes del inicio del desarrollo | Verificar versiones en sitios oficiales antes de instalar dependencias |
| Exportación de PDF con jsPDF | Funcionalidad limitada para maquetación compleja | Empezar con jsPDF básico; evaluar Puppeteer solo si se requiere diseño avanzado en v2 |


---

### Diagrama de integración del stack (Mermaid)

```mermaid
graph TD
    %% Capas
    subgraph Frontend["Frontend (Cliente)"]
        UI[React + Vite]
    end

    subgraph Backend["Backend (Monolito Modular)"]
        API[Express + Rutas y Middleware]
        Auth[Módulo: Auth + JWT]
        Events[Módulo: Events]
        Inscriptions[Módulo: Inscriptions]
        Attendance[Módulo: Attendance]
        Reports[Módulo: Reports]
    end

    subgraph Persistencia["Persistencia"]
        ORM[Prisma ORM]
        DB[(PostgreSQL)]
    end

    subgraph Infra["Infraestructura"]
        Docker[Docker + Docker Compose]
    end

    %% Relaciones
    UI -->|HTTP/REST + JWT| API
    API -->|Usa| Auth
    API -->|Usa| Events
    API -->|Usa| Inscriptions
    API -->|Usa| Attendance
    API -->|Usa| Reports
    Auth --> ORM
    Events --> ORM
    Inscriptions --> ORM
    Attendance --> ORM
    Reports --> ORM
    ORM -->|"SQL con SELECT FOR UPDATE"| DB
    Docker -->|Conteneriza| API
    Docker -->|Conteneriza| DB

    %% Estilos
    classDef frontend fill:#e1f5fe,stroke:#01579b,stroke-width:2px;
    classDef backend fill:#fff3e0,stroke:#ef6c00,stroke-width:2px;
    classDef orm fill:#f3e5f5,stroke:#7b1fa2,stroke-width:2px;
    classDef db fill:#e8f5e9,stroke:#2e7d32,stroke-width:2px;
    classDef infra fill:#fce4ec,stroke:#880e4f,stroke-width:2px;

    class UI frontend;
    class API,Auth,Events,Inscriptions,Attendance,Reports backend;
    class ORM orm;
    class DB db;
    class Docker infra;
```

---

### Siguientes pasos tras aprobación del stack

1. Configurar el repositorio y el `docker-compose.yml`.
2. Definir el esquema de Prisma (modelos de datos para usuarios, eventos, inscripciones, asistencia).
3. Diseñar los endpoints de la API REST por módulo.
4. Configurar variables de entorno (JWT secret, DATABASE_URL, puerto).
5. Planificar los sprints de desarrollo por módulo.

## Decisión del equipo

| Capa | Tecnología | Por qué |
|---|---|---|
| Backend | Node.js + Express 5 | Un solo lenguaje, curva baja |
| Base de datos | PostgreSQL 17 | Transacciones y SELECT ... FOR UPDATE |
| ORM | Prisma | Migraciones y $queryRaw para el bloqueo |
| Frontend | React + Vite | Más recursos disponibles |
| Seguridad | JWT en cookie httpOnly + bcrypt + RBAC | Estándar |
| Infraestructura | Docker (solo base de datos y app); sin Kubernetes | Kubernetes no se justifica |
| Pruebas | Jest + Supertest + Postman | Flujos críticos |

**Alternativas descartadas:** Spring Boot (curva alta), MySQL (PostgreSQL es mejor para este caso), Kubernetes (excesivo).

**Ajustes que hicimos a la propuesta de Cline:**
- Corregimos el diagrama Mermaid (error de sintaxis).
- Exigimos hash de contraseñas y pruebas de concurrencia con PostgreSQL, no SQLite.
- Cambiamos JWT a cookie httpOnly.
- Actualizamos versiones reales (Express 5, Zod 4, Jest 30).