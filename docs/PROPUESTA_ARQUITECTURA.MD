# Propuesta de Arquitectura — UniEvents

Este documento presenta tres alternativas de arquitectura para el desarrollo de UniEvents, basadas en los requerimientos funcionales y no funcionales, actores, responsabilidades y reglas de negocio definidos en el análisis previo (`ANALISIS_PROBLEMA.md` y `matriz_actores.md`). No contiene código fuente; es una especificación de diseño de alto nivel para revisión y aprobación.

---

## Contexto y supuestos

* **Usuarios objetivo:** comunidad educativa (alumnos, docentes, personal administrativo, organizadores, administrador del sistema).
* **Funcionalidad core:** catálogo de eventos, inscripciones con control de cupos, registro de asistencia, reportes de participación y notificaciones por correo.
* **Escala esperada:** cientos a pocos miles de usuarios, eventos periódicos, tráfico concentrado en fechas de inscripción masiva.
* **Equipo:** estudiantes con tiempo limitado para desarrollo, pruebas y despliegue.
* **Despliegue objetivo:** servidor único o entorno cloud sencillo (VPS, PaaS) con base de datos relacional.

---

## Alternativa 1: Arquitectura Monolítica Modular

### 1. Funcionamiento general

Toda la aplicación se construye como un único ejecutable o paquete de despliegue. El frontend, la lógica de negocio y el acceso a datos residen en el mismo código base y se despliegan como una sola unidad. Internamente, el código está organizado por módulos independientes (autenticación, eventos, inscripciones, asistencia, reportes, notificaciones) que interactúan mediante llamadas a funciones o servicios internos del mismo proceso.

### 2. Componentes principales

| Componente | Descripción |
|------------|-------------|
| Frontend (UI) | Interfaz web responsiva (vistas del catálogo, formularios de inscripción, panel de asistencia, reportes). Puede renderizarse en el servidor (SSR) o ser una SPA que consume la API interna. |
| Capa de rutas y middleware (autenticación y autorización) | Define las rutas de la aplicación y aplica autenticación y autorización (RBAC) antes de llegar a los módulos de negocio. |
| Módulo de Usuarios y Autenticación | Registro, login, gestión de perfiles, roles y permisos (RBAC). |
| Módulo de Eventos | CRUD de eventos, categorías, espacios, publicación, cancelación. |
| Módulo de Inscripciones | Inscripción, cancelación propia, control de cupos. Lista de espera: opcional, segunda fase. |
| Módulo de Asistencia | Registro de check-in, modificación de asistencia, reportes de asistencia. |
| Módulo de Notificaciones | Envío de correos (confirmación, recordatorio, cancelación): opcional, segunda fase (SMTP). |
| Módulo de Reportes | Consultas agregadas y exportación a CSV/PDF. |
| Base de datos relacional | Almacena usuarios, eventos, inscripciones, asistencia, log de auditoría. |
| Servicio de correo | Integración con SMTP institucional para notificaciones (opcional, segunda fase). |

### 3. Comunicación entre componentes

La comunicación es **in-process** (llamadas directas a clases o funciones del mismo proceso). El frontend se comunica con el backend mediante HTTP/REST (o vistas renderizadas en el servidor). No hay comunicación de red entre servicios internos; todo ocurre dentro de la misma frontera de proceso y comparten la misma base de datos.

### 4. Ventajas y desventajas

**Ventajas:**
* Desarrollo más rápido y sencillo para equipos pequeños.
* Despliegue único: un solo artefacto, un solo servidor.
* Consultas y transacciones simplificadas (ACID nativo en una sola base de datos).
* Menor carga operativa: no hay descubrimiento de servicios, balanceadores de carga internos ni redes de servicios.
* Más fácil de depurar y probar localmente.

**Desventajas:**
* Acoplamiento entre módulos: un cambio en inscripciones puede afectar eventos si no se respetan los límites modulares.
* Escalado vertical únicamente (se debe replicar toda la aplicación, aunque solo un módulo tenga carga alta).
* Riesgo de que el monolito crezca descontroladamente ("big ball of mud") si no se mantienen los límites de módulo.
* Un fallo en un módulo puede afectar la disponibilidad de toda la aplicación.

### 5. Complejidad de implementación

**Baja a Media.** Es la alternativa más rápida de implementar, ideal para equipos con poca experiencia en arquitecturas distribuidas.

### 6. Posibilidades de crecimiento

Limitado a escalado vertical. Puede particionarse posteriormente en microservicios si los módulos se diseñan con fronteras claras y bajo acoplamiento, pero requeriría refactorización importante.

### 7. Necesidades de infraestructura

* Un servidor (VPS o PaaS) con runtime del lenguaje elegido (Node.js, Python, Java, .NET, etc.).
* Una base de datos relacional (PostgreSQL, MySQL).
* Almacenamiento para archivos exportados (CSV/PDF) y activos estáticos.
* Servicios de correo SMTP (opcional para la v1; se puede usar consola o archivo de logs como fallback).
* Certificado SSL/TLS para HTTPS.


### 8. Separación concreta de módulos (para evitar monolito desordenado)

Para evitar que el monolito se convierta en un "big ball of mud", se aplican los siguientes límites y convenciones de organización:

**Estructura de carpetas (por módulo de dominio):**
```
src/
  modules/
    auth/          # Usuarios, roles, permisos (RBAC), perfiles
    events/        # Eventos, categorías, espacios, estados
    inscriptions/  # Inscripciones, cancelaciones, control de cupos, lista de espera
    attendance/    # Registro de asistencia, check-in
    notifications/ # Envío de correos, plantillas
    reports/       # Consultas agregadas, exportación CSV/PDF
  shared/          # Código común: base de datos, middleware, utilidades, excepciones
  infrastructure/  # Configuración de servidor, conexión a BD, SMTP (opcional)
```

**Capas dentro de cada módulo:**
* **API / Controladores:** endpoints HTTP, validación de entrada, autenticación/autorización.
* **Servicios / Lógica de negocio:** reglas del dominio (ej. "no se puede inscribir si no hay cupos").
* **Repositorios / Acceso a datos:** consultas SQL/ORM, mapeo a tablas.

**Límites entre módulos:**
* Un módulo no accede directamente a las tablas de otro módulo; se comunica a través de interfaces expuestas por el módulo propietario (ej. el módulo de inscripciones pregunta al módulo de eventos si quedan cupos, mediante una función/servicio interno).
* Cada módulo tiene su propio conjunto de pruebas unitarias y de integración.
* Las dependencias entre módulos son unidireccionales y explícitas (documentadas en un archivo `MODULE_DEPENDENCIES.md`).
* No se permite lógica de negocio duplicada en dos módulos; si dos módulos necesitan la misma regla, se extrae a `shared/`.

### 9. Control de cupos bajo concurrencia (inscripciones simultáneas)

Cuando varios alumnos intentan inscribirse al último lugar disponible al mismo tiempo, se aplica el siguiente mecanismo:

1. **Transacción de base de datos:** La operación de inscripción se envuelve en una transacción ACID.
2. **Bloqueo pesimista (SELECT ... FOR UPDATE):** Al leer el evento para verificar cupos, se bloquea la fila del evento hasta que termine la transacción, evitando que otra inscripción lea el mismo estado simultáneamente.
3. **Verificación dentro de la transacción:** Se valida que `inscritos_actuales < cupo_maximo` justo antes de insertar la inscripción.
4. **Inserción atómica:** Si hay cupo, se inserta la inscripción y se incrementa el contador de inscritos en la misma transacción. Si no hay cupo, se revierte la transacción y se devuelve un error al usuario ("Cupos agotados").
5. **Índice único:** Se crea un índice único sobre `(evento_id, usuario_id)` para evitar inscripciones duplicadas a nivel de base de datos, incluso si dos peticiones llegan simultáneamente.

Con este enfoque, la base de datos garantiza que solo una de las inscripciones concurrentes tenga éxito para el último cupo, y las demás reciben una respuesta de error controlado.


---

## Alternativa 2: Arquitectura Cliente-Servidor organizada por Capas

### 1. Funcionamiento general

La aplicación se divide en capas lógicas separadas: capa de presentación (cliente), capa de aplicación/servicios y capa de datos. Cada capa tiene responsabilidades bien definidas y solo comunica con la capa inmediatamente inferior o superior. El cliente (navegador web) consume una API REST expuesta por el servidor. La lógica de negocio se organiza por capas (controladores, servicios, repositorios) dentro del servidor.

### 2. Componentes principales

| Componente | Descripción |
|------------|-------------|
| Capa de Presentación (Cliente) | SPA o aplicación web que consume la API. Interfaz responsiva para alumnos, docentes, organizadores y administrador. |
| Capa de API / Controladores | Endpoints REST que reciben peticiones HTTP, validan entrada y delegan a la capa de servicios. |
| Capa de Servicios (Lógica de Negocio) | Reglas de negocio: control de cupos, validación de horarios, marcado de asistencia, generación de reportes. |
| Capa de Acceso a Datos (Repositorios) | Consultas SQL/ORM a la base de datos. Mapeo de entidades a tablas. |
| Base de datos relacional | Almacenamiento persistente de todos los dominios del sistema. |
| Servicios externos | Proveedor de correo SMTP, almacenamiento de archivos (opcional). |

### 3. Comunicación entre componentes

* Cliente ↔ Servidor: HTTP/REST (JSON).
* Controladores ↔ Servicios: llamadas a métodos dentro del mismo proceso.
* Servicios ↔ Repositorios: llamadas a métodos dentro del mismo proceso.
* Repositorios ↔ Base de datos: conexión SQL directa o mediante ORM.

Toda la comunicación entre capas es síncrona y ocurre dentro del mismo proceso del servidor, excepto la comunicación cliente-servidor que es de red.

### 4. Ventajas y desventajas

**Ventajas:**
* Separación clara de responsabilidades (presentación, lógica, datos).
* Más fácil de mantener y probar que un monolito sin estructura, ya que cada capa tiene un rol definido.
* Posibilidad de reutilizar la API para diferentes clientes (web, móvil futuro).
* Curva de aprendizaje moderada; la mayoría de los frameworks web modernos (Spring, Django, Laravel, ASP.NET, Express) siguen este patrón.
* Despliegue aún sencillo: un servidor backend y una base de datos.

**Desventajas:**
* El servidor sigue siendo una unidad de despliegue única (monolítico en la práctica), aunque con capas bien definidas.
* Las capas están acopladas temporalmente (peticiones síncronas).
* Escalado horizontal posible pero requiere replicar todo el servidor (capa completa).
* Puede convertirse en un cuello de botella si la lógica de negocio crece mucho sin modularización interna.

### 5. Complejidad de implementación

**Media.** Requiere disciplina para respetar las fronteras entre capas y evitar que la lógica de negocio se filtre en controladores o vistas.

### 6. Posibilidades de crecimiento

Buenas para mediano plazo. Puede evolucionar hacia una arquitectura de servicios si se extraen capas específicas a servicios independientes, aunque no es tan granular como microservicios puros.

### 7. Necesidades de infraestructura

* Servidor de aplicaciones (backend API).
* Base de datos relacional.
* Servidor web o proxy inverso (Nginx, Apache) para servir el frontend y dirigir peticiones a la API.
* Certificado SSL/TLS.
* SMTP para notificaciones.

---

## Alternativa 3: Arquitectura basada en Microservicios

### 1. Funcionamiento general

El sistema se descompone en servicios independientes, cada uno responsable de un dominio específico (usuarios, eventos, inscripciones, asistencia, notificaciones, reportes). Cada servicio tiene su propia base de datos o esquema dedicado y se comunica con los demás mediante API REST o mensajería asíncrona (eventos). Un API Gateway actúa como punto de entrada único para el cliente.

### 2. Componentes principales

| Componente | Descripción |
|------------|-------------|
| API Gateway | Punto de entrada único. Enrutamiento, autenticación, rate limiting y composición de respuestas. |
| Servicio de Usuarios y Autenticación | Gestión de perfiles, roles, permisos y emisión de tokens (JWT). |
| Servicio de Eventos | CRUD de eventos, categorías, espacios, estados y cupos. |
| Servicio de Inscripciones | Inscripciones, cancelaciones, control de cupos, lista de espera. Publica eventos de "inscripción realizada". |
| Servicio de Asistencia | Registro de asistencia, consultas de check-in. Consume eventos de inscripciones para validar quién puede asistir. |
| Servicio de Notificaciones | Cola de correos y envío de notificaciones. Consume eventos de inscripción, cancelación y recordatorio. |
| Servicio de Reportes | Consultas agregadas. Puede leer de una base de datos replicada o de un data warehouse ligero. |
| Base de datos por servicio | Cada servicio tiene su propia base de datos o esquema aislado. |
| Mensajería / Event Bus | RabbitMQ, Kafka o similar para comunicación asíncrona entre servicios (opcional pero recomendado). |
| Frontend | SPA que consume el API Gateway. |

### 3. Comunicación entre componentes

* Cliente ↔ API Gateway: HTTP/REST.
* API Gateway ↔ Servicios: HTTP/REST o gRPC.
* Servicio ↔ Servicio: comunicación asíncrona mediante eventos (pub/sub) para desacoplamiento (ej. cuando una inscripción se confirma, el servicio de notificaciones envía correo y el servicio de asistencia se entera de quién está inscrito).
* Servicios ↔ BD propia: conexión directa.

### 4. Ventajas y desventajas

**Ventajas:**
* Escalado independiente: solo se escala el servicio con alta carga (ej. inscripciones en fechas pico).
* Despliegue independiente: cada equipo puede desplegar su servicio sin afectar a los demás.
* Fallas aisladas: si el servicio de notificaciones cae, el resto de la aplicación sigue funcionando.
* Flexibilidad tecnológica: cada servicio puede usar el lenguaje o base de datos más adecuado (aunque se recomienda homogeneidad para estudiantes).
* Alineado con equipos autónomos y DevOps.

**Desventajas:**
* Alta complejidad operativa: descubrimiento de servicios, balanceo, monitoreo distribuido, tracing, manejo de fallas en red.
* Consistencia eventual: operaciones que abarcan varios servicios requieren patrones como Saga o transacciones compensatorias.
* Más difícil de depurar: un flujo de inscripción toca varios servicios y la trazabilidad es más compleja.
* Mayor consumo de recursos (varias bases de datos, varios procesos, mensaje broker).
* Overhead de red y latencia adicional.

### 5. Complejidad de implementación

**Alta.** Requiere experiencia en arquitecturas distribuidas, contenedores (Docker), orquestación (Kubernetes o similar) y prácticas DevOps. No es adecuada para equipos pequeños con tiempo limitado.

### 6. Posibilidades de crecimiento

Excelentes. Soporta crecimiento grande en usuarios, funcionalidad y equipos de desarrollo. Cada dominio puede evolucionar por separado.

### 7. Necesidades de infraestructura

* Cluster de contenedores (Kubernetes, Docker Swarm) o plataforma PaaS que soporte múltiples servicios.
* API Gateway (Kong, Nginx, Traefik, o managed gateway de cloud).
* Mensajería (RabbitMQ, Kafka, NATS).
* Base de datos por servicio (varias instancias o esquemas).
* Herramientas de monitoreo, logging centralizado y tracing distribuido.
* CI/CD robusto para despliegues independientes.



### 8. Detalle de la alternativa de microservicios

**Servicios independientes realmente necesarios y datos que administraría cada uno:**

| Servicio | Datos que administra |
|----------|---------------------|
| Usuarios y Autenticación | Perfiles, credenciales, roles, tokens de sesión. |
| Eventos | Eventos, categorías, espacios, estados, cupos máximos, organizador responsable. |
| Inscripciones | Inscripciones (usuario-evento-estado-fecha), lista de espera, contador de cupos ocupados. |
| Asistencia | Registros de check-in (usuario-evento-asistió-fecha-hora), modificaciones de asistencia. |
| Notificaciones | Cola de mensajes pendientes, plantillas de correo, historial de envíos. |
| Reportes | Datos agregados para consultas globales (puede leer de una BD replicada o de los otros servicios). |

**¿Qué pasa si uno falla?**
* Si falla el servicio de Notificaciones, el resto de la aplicación sigue funcionando (los usuarios pueden inscribirse, pero no reciben correos). Se requiere una cola de reintentos para no perder notificaciones.
* Si falla el servicio de Eventos, no se pueden crear ni consultar eventos, pero las inscripciones ya realizadas permanecen en su propia base de datos.
* Si falla el servicio de Inscripciones, no se pueden hacer nuevas inscripciones, pero el catálogo de eventos sigue visible.
* La caída de un servicio no derriba todo el sistema, pero sí requiere mecanismos de *circuit breaker*, reintentos y monitoreo para detectar la falla.

**¿Se necesitaría API Gateway?**
Sí. Es el punto de entrada único para el cliente. Se encarga de enrutamiento, autenticación centralizada, *rate limiting* y composición de respuestas. Sin él, el frontend tendría que conocer la URL de cada servicio individualmente.

**¿Por qué no conviene en este proyecto?**
1. **Complejidad operativa desproporcionada:** Un equipo de estudiantes con tiempo limitado no tiene la experiencia ni el tiempo para operar un clúster de contenedores, servicio de descubrimiento, balanceo, logging centralizado, tracing distribuido y CI/CD para múltiples servicios.
2. **Consistencia eventual:** Operaciones como "inscribirse y enviar correo de confirmación" tocan al menos dos servicios (Inscripciones + Notificaciones). Implementar transacciones distribuidas (Saga) o compensaciones añade complejidad innecesaria para un MVP.
3. **Mayor consumo de recursos:** Varias bases de datos, varios procesos y un *message broker* consumen más memoria y CPU que un monolito, lo cual es innecesario para cientos o pocos miles de usuarios.
4. **Más difícil de depurar:** Un flujo de inscripción cruzaría varios servicios; rastrear un error requiere herramientas de tracing distribuido que el equipo no tendría tiempo de configurar.
5. **Tiempo de desarrollo:** Configurar la infraestructura de microservicios podría tomar tanto tiempo como desarrollar la funcionalidad core, retrasando la entrega del MVP.

---

## Tabla Comparativa

| Criterio | Monolítica Modular | Cliente-Servidor por Capas | Microservicios |
|----------|-------------------|----------------------------|----------------|
| Complejidad de implementación | Baja a Media | Media | Alta |
| Tiempo de desarrollo inicial | Rápido | Moderado | Lento |
| Despliegue | Único artefacto | Único artefacto (backend + frontend) | Múltiples servicios independientes |
| Escalabilidad | Vertical únicamente | Horizontal (todo el servidor) | Horizontal por servicio |
| Aislamiento de fallas | Bajo | Medio | Alto |
| Consistencia de datos | ACID nativo (una BD) | ACID nativo (una BD) | Consistencia eventual (Saga) |
| Carga operativa | Baja | Media | Alta |
| Requisitos de infraestructura | Servidor + BD | Servidor + BD + proxy | Cluster contenedores + gateway + mensajería |
| Curva de aprendizaje del equipo | Baja | Media | Alta |
| Adecuación para equipo estudiantil con tiempo limitado | Muy alta | Alta | Baja |


---

## Recomendación: Arquitectura Monolítica Modular

Dado que el equipo está compuesto por estudiantes con tiempo limitado para desarrollar el proyecto, se recomienda la **Alternativa 1: Arquitectura Monolítica Modular**.

### Justificación

1. **Tiempo de entrega:** Permite entregar un producto mínimo viable (MVP) en pocas semanas, ya que no requiere configurar infraestructura distribuida, servicio de mensajería, API Gateway ni orquestación de contenedores.
2. **Curva de aprendizaje:** Los estudiantes pueden enfocarse en aprender el lenguaje de programación, el framework web y el modelado de base de datos, sin tener que enfrentar simultáneamente los desafíos de arquitecturas distribuidas (consistencia eventual, descubrimiento de servicios, fallas de red, monitoreo distribuido).
3. **Despliegue sencillo:** Una sola base de datos relacional y un solo servidor son suficientes para soportar los cientos o pocos miles de usuarios esperados en la versión inicial.
4. **Mantenibilidad dentro del alcance:** Organizando el código por módulos claros (autenticación, eventos, inscripciones, asistencia, reportes, notificaciones) se puede mantener un buen nivel de modularidad sin pagar el costo operativo de microservicios.
5. **Evolución futura:** Si el proyecto crece y se requiere mayor escalabilidad o equipos más grandes, los módulos bien definidos del monolito pueden extraerse como microservicios en una segunda fase.

### Cuándo considerar las otras alternativas

* **Cliente-Servidor por Capas:** Si el equipo desea separar estrictamente el frontend del backend desde el inicio (por ejemplo, para desarrollar una aplicación móvil futura que consuma la misma API), esta alternativa es un buen punto intermedio.
* **Microservicios:** Solo se recomienda si el proyecto crece significativamente (miles de usuarios concurrentes, múltiples equipos de desarrollo, necesidad de escalar módulos de forma independiente) y el equipo cuenta con experiencia o tiempo para operar infraestructura distribuida.


---

## Diagrama de Arquitectura Recomendada (Monolítica Modular)

El siguiente diagrama muestra la arquitectura monolítica modular propuesta para UniEvents.

```mermaid
graph TD
    %% Actores
    A[Alumno] -->|"Accede a"| W["Web App / Frontend"]
    D[Docente] -->|"Accede a"| W
    O[Organizador] -->|"Accede a"| W
    AD[Administrador] -->|"Accede a"| W

    %% Aplicación monolítica modular
    subgraph UniEvents["UniEvents (Monolito Modular)"]
        W -->|"HTTP/REST JSON"| API["Capa de rutas y middleware (autenticación y autorización)"]

        API -->|"Usa"| Auth["Módulo: Usuarios y Autenticación"]
        API -->|"Usa"| Events["Módulo: Eventos"]
        API -->|"Usa"| Inscriptions["Módulo: Inscripciones"]
        API -->|"Usa"| Attendance["Módulo: Asistencia"]
        API -->|"Usa"| Notifications["Módulo: Notificaciones"]
        API -->|"Usa"| Reports["Módulo: Reportes"]

        Auth -.->|"SQL"| DB[("Base de Datos Relacional")]
        Events -.->|"SQL"| DB
        Inscriptions -.->|"SQL"| DB
        Attendance -.->|"SQL"| DB
        Reports -.->|"SQL"| DB
    end

    %% Servicios externos (SMTP opcional)
    subgraph Externo["Servicios externos (opcional)"]
        SMTP["Servidor SMTP"]
    end

    Notifications -.->|"SMTP opcional v1"| SMTP

    %% Estilos visuales
    classDef actor fill:#e1f5fe,stroke:#01579b,stroke-width:2px;
    classDef modulo fill:#fff3e0,stroke:#ef6c00,stroke-width:2px;
    classDef bd fill:#e8f5e9,stroke:#2e7d32,stroke-width:2px;
    classDef externo fill:#f3e5f5,stroke:#7b1fa2,stroke-width:2px,stroke-dasharray: 5 5;

    class A,D,O,AD actor;
    class W,API,Auth,Events,Inscriptions,Attendance,Notifications,Reports modulo;
    class DB bd;
    class SMTP externo;
```

---

### Siguientes pasos tras aprobación de la arquitectura

1. Definir el stack tecnológico (lenguaje, framework, base de datos, ORM).
2. Diseñar el modelo de datos (ERD) basado en los actores y reglas de negocio.
3. Diseñar los endpoints de la API REST.
4. Planificar los sprints de desarrollo por módulo.
## Decisión del equipo

**Arquitectura seleccionada:** Monolítica modular

**Justificación:**
- Tiempo disponible: trabajo solo y con tiempo limitado; un servidor y una base de datos bastan para entregar un MVP.
- Rechazamos microservicios: requieren API Gateway, varias bases de datos y consistencia eventual, lo cual es desproporcionado para UniEvents.
- No solo capas: los módulos por dominio (auth, events, inscriptions, attendance, reports) separan mejor las responsabilidades.
- Concurrencia en cupos: aceptamos transacción, bloqueo de fila e índice único (evento_id, usuario_id).

**Ajustes que hicimos a la propuesta de Cline:**
- Pedimos detallar la separación de módulos y el control de cupos concurrente.
- Pedimos el detalle de los microservicios y por qué no convienen.
- Marcamos lista de espera y correo SMTP como opcionales de segunda fase.
- Detectamos errores de sintaxis en el diagrama Mermaid y pedimos corregirlos.
