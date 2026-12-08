# Análisis de Sistema — UniEvents

Este documento constituye la especificación de análisis (estilo SRS ligero) previa a cualquier implementación. Está estructurado para su revisión y aprobación por parte de los patrocinadores del proyecto. No contiene código fuente.

---

## 1. Contexto y descripción formal del problema

**Nombre del producto:** UniEvents  
**Tipo:** Aplicación web empresarial para instituciones educativas  
**Dominio:** Gestión académica, cultural y deportiva / Eventos y asistencia

### 1.1 Planteamiento del problema

En la institución educativa no existe un mecanismo centralizado, confiable y auditable para:

1. **Publicar eventos** académicos, culturales y deportivos de manera oficial y unificada.
2. **Administrar inscripciones** de participantes con control de cupos disponibles en tiempo real.
3. **Controlar la asistencia real** de los inscritos a cada evento.
4. **Generar indicadores de participación** que permitan evaluar el impacto y nivel de asistencia de cada actividad.

Actualmente la difusión y el registro se realizan de forma informal y dispersa: carteles físicos, grupos de mensajería instantánea, listas en papel y hojas de cálculo independientes. Esto genera:

* **Pérdida de información:** no hay un registro único de quién se inscribió y quién asistió.
* **Falta de visibilidad de cupos:** los interesados no saben cuántos lugares quedan disponibles.
* **Sobreinscripción o subinscripción:** se excede el aforo o se desperdician cupos por falta de control.
* **Dificultad para medir resultados:** no existen métricas confiables de participación ni historial de eventos.
* **Baja trazabilidad:** no se puede auditar quién organizó un evento, quién lo modificó o quién validó la asistencia.

### 1.2 Descripción formal

> *Existe una necesidad de un sistema de información que centralice el ciclo de vida de los eventos institucionales (publicación, inscripción, asistencia y reporte), restringido a usuarios autenticados de la comunidad educativa, con control de cupos, registro de asistencia y generación de indicadores de participación, reemplazando los procesos informales y dispersos actuales.*

---

## 2. Objetivo general del sistema

Desarrollar una aplicación web centralizada que permita a la institución educativa publicar eventos académicos, culturales y deportivos, gestionar las inscripciones de los participantes con control de cupos, registrar su asistencia y generar reportes de participación, sustituyendo los métodos informales actuales.

---

## 3. Objetivos específicos

Los objetivos se formulan siguiendo criterios SMART (específicos, medibles, alcanzables, relevantes y temporales):

| ID | Objetivo específico |
|----|---------------------|
| OE-01 | Implantar un catálogo web único de eventos institucional que permita publicar, editar y consultar eventos académicos, culturales y deportivos, clasificados por tipo y fecha. |
| OE-02 | Habilitar un módulo de inscripción en línea con control automático de cupos disponibles, impidiendo inscripciones una vez agotado el aforo o pasada la fecha de cierre. |
| OE-03 | Implementar un registro de asistencia digital (check-in) asociado a cada evento inscrito, diferenciando entre "inscrito", "asistió" y "no asistió". |
| OE-04 | Definir roles de usuario (estudiante, docente, personal administrativo, organizador de eventos y administrador del sistema) con permisos diferenciados sobre eventos, inscripciones y reportes. |
| OE-05 | Generar reportes y tableros de participación (número de inscritos, tasa de asistencia, eventos más populares, participación por programa académico) exportables a formatos comunes. |
| OE-06 | Enviar notificaciones automáticas a los usuarios (confirmación de inscripción, recordatorio del evento, cambios o cancelaciones). |
| OE-07 | Proveer un panel de administración para gestión de usuarios, categorías de eventos, lugares y auditoría básica de acciones críticas. |
| OE-08 | Garantizar que la información de usuarios y eventos esté protegida mediante autenticación, autorización basada en roles y comunicación cifrada (HTTPS). |

---

## 4. Alcance inicial del proyecto

### 4.1 Dentro del alcance (In-scope)

* Módulo de autenticación y gestión de perfiles de usuarios de la institución.
* Catálogo público de eventos (visible para todos los usuarios autenticados).
* Creación, edición y cancelación de eventos por parte de organizadores autorizados.
* Inscripción en línea de usuarios a eventos con validación de cupos en tiempo real.
* Registro de asistencia (marcar asistió / no asistió) por parte del organizador o personal autorizado.
* Historial de eventos y participación por usuario.
* Reportes básicos de inscripciones y asistencia (vistas web y exportación a CSV/PDF).
* Notificaciones por correo institucional (inscripción confirmada, recordatorio, cancelación).
* Panel de administración de roles, categorías de eventos y espacios físicos.
* Diseño responsivo para acceso desde escritorio, tablet y celular.

### 4.2 Fuera del alcance (Out-of-scope) — Versión 1.0

* Pagos en línea o pasarelas de pago para eventos con costo.
* Integración con sistemas académicos existentes (SGA, ERP, matrícula, control de notas).
* Aplicación móvil nativa (iOS/Android) — solo web responsiva.
* Certificados digitales con firma electrónica o bloquechain.
* Streaming o transmisión en vivo de eventos.
* Gestión de inventarios o reservas de equipos audiovisuales.
* Multitenencia (varias instituciones en una misma instancia).
* Inicio de sesión con redes sociales (Google, Facebook, etc.) — solo correo institucional.

---

## 5. Requerimientos funcionales (RF)

Los requerimientos están organizados por área funcional. Cada uno tiene un identificador, descripción y prioridad (Alta / Media / Baja).

### 5.1 Gestión de usuarios y autenticación

| ID | Requerimiento | Prioridad |
|----|---------------|-----------|
| RF-01 | El sistema permitirá el registro y autenticación de usuarios utilizando correo institucional y contraseña. | Alta |
| RF-02 | El sistema validará que el dominio del correo pertenezca a la institución educativa antes de permitir el registro. | Alta |
| RF-03 | El sistema asignará automáticamente un rol predeterminado (estudiante, docente o administrativo) según el perfil del usuario. | Alta |
| RF-04 | El administrador del sistema podrá crear, editar, desactivar y reactivar cuentas de usuario. | Alta |
| RF-05 | El sistema permitirá restablecer contraseña mediante envío de enlace al correo institucional. | Media |

### 5.2 Gestión de eventos

| ID | Requerimiento | Prioridad |
|----|---------------|-----------|
| RF-06 | Cualquier usuario con rol de "organizador" podrá crear eventos académicos, culturales o deportivos. | Alta |
| RF-07 | Cada evento deberá tener: título, descripción, tipo, fecha y hora de inicio y fin, lugar (espacio físico), cupo máximo, organizador responsable y estado (borrador, publicado, cerrado, cancelado). | Alta |
| RF-08 | El sistema permitirá publicar, editar y cancelar eventos. Un evento publicado no podrá ser eliminado si tiene inscripciones activas. | Alta |
| RF-09 | El catálogo de eventos estará disponible para todos los usuarios autenticados, con filtros por tipo, fecha, lugar y estado. | Alta |
| RF-10 | El organizador podrá definir una fecha límite de inscripción distinta a la fecha del evento. | Media |

### 5.3 Inscripciones

| ID | Requerimiento | Prioridad |
|----|---------------|-----------|
| RF-11 | Un usuario autenticado podrá inscribirse en uno o más eventos, siempre que haya cupos disponibles y el evento esté abierto a inscripciones. | Alta |
| RF-12 | El sistema no permitirá inscripciones duplicadas al mismo evento por parte del mismo usuario. | Alta |
| RF-13 | Cuando el cupo máximo se agote, el sistema bloqueará nuevas inscripciones y podrá habilitar una lista de espera (opcional en v1). | Alta |
| RF-14 | El usuario podrá cancelar su propia inscripción antes del evento, liberando el cupo automáticamente. | Alta |
| RF-15 | El sistema enviará una confirmación de inscripción al correo del usuario. | Media |

### 5.4 Asistencia

| ID | Requerimiento | Prioridad |
|----|---------------|-----------|
| RF-16 | El organizador o personal autorizado podrá marcar la asistencia de un usuario inscrito en un evento (asistió / no asistió). | Alta |
| RF-17 | El registro de asistencia quedará asociado al evento y al usuario, con fecha y hora del marcaje. | Alta |
| RF-18 | No se podrá modificar la asistencia de un evento una vez cerrado el evento o pasado un plazo definido por el organizador. | Media |

### 5.5 Reportes y consultas

| ID | Requerimiento | Prioridad |
|----|---------------|-----------|
| RF-19 | El sistema mostrará al usuario su historial de eventos inscritos y asistidos. | Alta |
| RF-20 | El organizador podrá ver la lista de inscritos y asistentes de sus propios eventos. | Alta |
| RF-21 | El administrador podrá generar reportes globales de participación (inscritos vs. asistidos, eventos más concurridos, tasa de no presentación). | Media |
| RF-22 | Los reportes podrán exportarse a CSV o PDF. | Media |

### 5.6 Notificaciones

| ID | Requerimiento | Prioridad |
|----|---------------|-----------|
| RF-23 | El sistema enviará notificación por correo al confirmarse una inscripción. | Media |
| RF-24 | El sistema enviará recordatorio automático 24 horas antes del evento a los inscritos. | Media |
| RF-25 | El sistema notificará a los inscritos si un evento es cancelado o modificado significativamente. | Media |

### 5.7 Administración

| ID | Requerimiento | Prioridad |
|----|---------------|-----------|
| RF-26 | El administrador podrá gestionar categorías de eventos y espacios físicos (aulas, auditorios, canchas). | Alta |
| RF-27 | El sistema registrará acciones críticas de administración (creación/eliminación de usuarios, cancelación de eventos) con usuario y fecha. | Media |

---

## 6. Requerimientos no funcionales (RNF)

| ID | Categoría | Requerimiento |
|----|-----------|---------------|
| RNF-01 | Disponibilidad | El sistema estará disponible el 99 % del tiempo en horario hábil institucional. |
| RNF-02 | Rendimiento | Tiempo de respuesta inferior a 2 segundos para operaciones de lectura (listado de eventos, inscripción) con hasta 500 usuarios concurrentes. |
| RNF-03 | Seguridad | Comunicación cifrada mediante HTTPS/TLS. Contraseñas almacenadas con hash seguro (bcrypt/argon2). Control de acceso basado en roles (RBAC). |
| RNF-04 | Usabilidad | Interfaz responsiva que funcione en navegadores de escritorio y móviles. Cumplimiento básico de WCAG 2.1 nivel AA. |
| RNF-05 | Escalabilidad | Arquitectura que permita soportar el crecimiento de usuarios y eventos sin reescritura mayor del código. |
| RNF-06 | Mantenibilidad | Código modular, documentado y con pruebas automatizadas para módulos críticos (inscripciones, asistencia). |
| RNF-07 | Portabilidad | Despliegue en servidores web estándar (Linux/Windows) y acceso desde navegadores modernos (Chrome, Firefox, Edge, Safari). |
| RNF-08 | Integridad de datos | Copias de seguridad diarias de la base de datos con política de retención mínima de 30 días. |
| RNF-09 | Internacionalización | Interfaz en español; fechas y monedas con formato local de la institución. |
| RNF-10 | Auditoría | Registro de acciones críticas con usuario, fecha y tipo de operación (log de auditoría). |

---

## 7. Reglas de negocio (RB)

| ID | Regla de negocio |
|----|------------------|
| RB-01 | Un usuario solo puede inscribirse una vez por evento. |
| RB-02 | El cupo máximo de un evento lo define el organizador al crearlo y no puede exceder la capacidad del lugar asignado. |
| RB-03 | Una vez agotados los cupos, el sistema bloquea nuevas inscripciones automáticamente. |
| RB-04 | Un usuario puede cancelar su inscripción hasta 1 hora antes del inicio del evento (configurable por la institución). |
| RB-05 | Solo el organizador del evento o un administrador puede marcar o modificar la asistencia de un participante. |
| RB-06 | Un evento publicado con inscripciones activas no puede ser eliminado; solo puede ser cancelado (lo cual notifica a los inscritos y libera cupos). |
| RB-07 | Cada evento debe tener al menos un organizador responsable asignado. |
| RB-08 | Los eventos pasados no pueden ser editados, solo consultados para reportes. |
| RB-09 | Solo usuarios con correo institucional activo pueden crear cuentas y participar en eventos. |
| RB-10 | Un usuario no puede inscribirse a dos eventos que se superpongan en horario (regla opcional de validación de conflictos de agenda). |

---

## 8. Actores principales

| Actor | Descripción |
|-------|-------------|
| Estudiante | Usuario que consulta eventos, se inscribe y recibe notificaciones. |
| Docente | Usuario que puede inscribirse y, si tiene rol de organizador, crear eventos. |
| Personal administrativo | Usuario con permisos de apoyo en la gestión de eventos y asistencia. |
| Organizador de eventos | Rol especial que puede crear, editar, cancelar eventos y marcar asistencia de los suyos. |
| Administrador del sistema | Gestiona usuarios, categorías, espacios, reportes globales y auditoría. |

---

## 9. Posibles riesgos del proyecto

| ID | Riesgo | Probabilidad | Impacto | Mitigación |
|----|--------|--------------|---------|------------|
| RIS-01 | Baja adopción o resistencia al cambio por parte de docentes y estudiantes. | Media | Alto | Plan de capacitación, comunicación temprana y pilotos con grupos tempranos. |
| RIS-02 | Conectividad inestable en campus o auditorios al momento de registrar asistencia. | Media | Alto | Permitir registro de asistencia offline con sincronización posterior, o uso de códigos QR generados por el organizador. |
| RIS-03 | Incumplimiento de normativa de protección de datos personales (estudiantes, correos). | Baja | Alto | Minimización de datos, consentimiento explícito, políticas de privacidad y cifrado. |
| RIS-04 | Sobrecarga del sistema en eventos masivos (miles de inscripciones simultáneas). | Baja | Medio | Pruebas de carga, colas de inscripción y caché de lectura. |
| RIS-05 | Dependencia de servicios externos (correo institucional, SMS) para notificaciones. | Media | Medio | Cola de notificaciones con reintentos y canal alternativo (avisos en la aplicación). |
| RIS-06 | Pérdida o corrupción de datos de inscripciones y asistencia. | Baja | Alto | Backups automatizados diarios y plan de recuperación ante desastres. |
| RIS-07 | Crece el alcance (scope creep) solicitando pagos, certificados o app móvil antes de la v1. | Alta | Medio | Documentar formalmente el alcance v1 y usar un proceso de control de cambios. |
| RIS-08 | Falta de capacitación a los organizadores para usar el módulo de asistencia. | Media | Medio | Manuales de usuario, videos tutoriales y sesiones de entrenamiento previo al lanzamiento. |

---

## 10. Criterios de éxito (para aprobación)

El proyecto se dará por exitoso cuando, al finalizar el alcance v1:

1. Exista al menos un catálogo de eventos publicado con inscripciones activas.
2. Se hayan realizado al menos 5 eventos con registro de asistencia digital.
3. Exista un reporte de participación exportable generado por el sistema.
4. El 100 % de los usuarios de prueba puedan inscribirse y verificar sus cupos sin intervención manual.
5. No existan fallos críticos de seguridad o pérdida de datos en el entorno de pruebas.

---

### Siguientes pasos

Este documento de análisis queda a su disposición para revisión y comentarios. Una vez aprobado (o con los ajustes que indique), procederé a:

1. Definir la arquitectura de software y el modelo de datos (ERD).
2. Diseñar las interfaces de usuario (wireframes / prototipos de baja fidelidad).
3. Establecer el plan de sprints y el stack tecnológico recomendado.
4. Iniciar el desarrollo del código.

**¿Desea algún ajuste en el alcance, los requerimientos o las reglas de negocio antes de dar su aprobación?**