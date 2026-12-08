# Matriz de Actores y Responsabilidades — UniEvents

Este documento detalla los actores del sistema, sus responsabilidades, operaciones permitidas y permisos requeridos, con base en el análisis de requerimientos aprobado para UniEvents. Se estructura para servir de insumo al diseño de arquitectura y modelado de control de acceso (RBAC).

---

## 1. Actores principales y secundarios

| Tipo | Actor | Descripción |
|------|-------|-------------|
| Principal | Alumno | Usuario de la comunidad estudiantil que consulta el catálogo de eventos y se inscribe en ellos. |
| Principal | Docente | Usuario del cuerpo docente que consulta eventos y revisa los participantes inscritos en actividades académicas. |
| Principal | Organizador | Usuario autorizado para crear, editar y cancelar eventos, además de administrar inscripciones y marcar asistencia. |
| Principal | Administrador | Usuario con control total sobre la plataforma: gestión de usuarios, categorías, espacios, reportes globales y auditoría. |
| Secundario | Personal administrativo | Apoya al organizador en el registro de asistencia y gestión operativa de eventos. (Puede mapearse como Organizador con permisos restringidos o como rol independiente en futuras versiones). |


## 2. Responsabilidades, operaciones y permisos por actor

### 2.1 Alumno

**Responsabilidades:**
* Mantener actualizados sus datos de perfil institucional.
* Consultar el catálogo de eventos disponibles.
* Inscribirse en eventos con cupo disponible.
* Cancelar su propia inscripción dentro del plazo permitido.
* Asistir a los eventos en los que se haya inscrito.

**Operaciones que puede realizar:**
* Autenticación (inicio de sesión / cierre de sesión).
* Consultar listado de eventos con filtros (tipo, fecha, lugar, estado).
* Ver detalle de un evento (descripción, cupo, fecha, lugar, organizador).
* Inscribirse en un evento.
* Cancelar su inscripción en un evento.
* Consultar su historial de eventos inscritos y asistidos.
* Recibir notificaciones por correo institucional.

**Permisos necesarios:**
* `LEER_EVENTO_PUBLICADO`
* `INSCRIBIRSE_EVENTO`
* `CANCELAR_PROPIA_INSCRIPCION`
* `VER_PROPIO_PERFIL`
* `VER_HISTORIAL_PROPIO`
* `RECIBIR_NOTIFICACIONES`

### 2.2 Docente

**Responsabilidades:**
* Consultar eventos académicos y culturales de su interés.
* Revisar la lista de participantes inscritos en eventos donde tenga interés académico (ej. eventos de su facultad o departamento).
* Validar, cuando sea designado, la asistencia de estudiantes en actividades académicas bajo su supervisión.

**Operaciones que puede realizar:**
* Autenticación (inicio de sesión / cierre de sesión).
* Consultar listado de eventos con filtros.
* Ver detalle de cualquier evento publicado.
* Consultar lista de inscritos y asistentes de eventos (consulta de participación).
* Marcar asistencia solo en eventos donde esté asignado como docente responsable o supervisor.

**Permisos necesarios:**
* `LEER_EVENTO_PUBLICADO`
* `VER_LISTA_INSCRITOS_EVENTO`
* `MARCAR_ASISTENCIA_EVENTO_SUPERVISADO` (restringido a eventos bajo su cargo)
* `VER_PROPIO_PERFIL`
* `RECIBIR_NOTIFICACIONES`

### 2.3 Organizador

**Responsabilidades:**
* Crear eventos académicos, culturales o deportivos con toda su metadata.
* Definir cupo máximo, fecha límite de inscripción y lugar del evento.
* Publicar, editar o cancelar eventos propios.
* Administrar inscripciones de sus eventos (ver lista, gestionar cancelaciones, lista de espera si aplica).
* Marcar y modificar la asistencia de los participantes en sus eventos.
* Notificar a inscritos sobre cambios o cancelaciones del evento.

**Operaciones que puede realizar:**
* Autenticación (inicio de sesión / cierre de sesión).
* Crear evento (borrador / publicado).
* Editar evento propio (solo si está en borrador o publicado sin inscripciones activas, según reglas de negocio).
* Publicar evento propio.
* Cancelar evento propio.
* Consultar lista de inscritos y asistentes de sus eventos.
* Marcar asistencia de participantes en sus eventos.
* Modificar asistencia de participantes en sus eventos (antes del cierre del evento).
* Exportar listados de inscritos/asistentes de sus eventos a CSV/PDF.

**Permisos necesarios:**
* `CREAR_EVENTO`
* `EDITAR_EVENTO_PROPIO`
* `PUBLICAR_EVENTO_PROPIO`
* `CANCELAR_EVENTO_PROPIO`
* `VER_LISTA_INSCRITOS_EVENTO_PROPIO`
* `MARCAR_ASISTENCIA_EVENTO_PROPIO`
* `MODIFICAR_ASISTENCIA_EVENTO_PROPIO`
* `EXPORTAR_LISTADOS_EVENTO_PROPIO`
* `VER_PROPIO_PERFIL`
* `RECIBIR_NOTIFICACIONES`

### 2.4 Administrador

**Responsabilidades:**
* Gestionar cuentas de usuario (crear, editar, desactivar, reactivar).
* Asignar y modificar roles de usuarios.
* Gestionar catálogos maestros: categorías de eventos y espacios físicos.
* Supervisar el funcionamiento general de la plataforma.
* Generar reportes globales de participación y asistencia.
* Revisar el log de auditoría de acciones críticas.
* Resolver conflictos y soporte de segundo nivel.

**Operaciones que puede realizar:**
* Autenticación con privilegios de administrador.
* Gestionar usuarios (CRUD completo de cuentas).
* Asignar roles (alumno, docente, organizador, administrador).
* Gestionar categorías de eventos (crear, editar, desactivar).
* Gestionar espacios físicos (aulas, auditorios, canchas; crear, editar, desactivar).
* Ver cualquier evento del sistema (independientemente del organizador).
* Cancelar cualquier evento del sistema.
* Generar reportes globales (inscritos vs. asistidos, eventos más populares, tasa de no presentación).
* Exportar reportes globales a CSV/PDF.
* Consultar log de auditoría.
* Configurar parámetros del sistema (plazo de cancelación, horarios, etc.).

**Permisos necesarios:**
* `GESTIONAR_USUARIOS`
* `ASIGNAR_ROLES`
* `GESTIONAR_CATEGORIAS`
* `GESTIONAR_ESPACIOS`
* `LEER_EVENTO_CUALQUIERA`
* `CANCELAR_EVENTO_CUALQUIERA`
* `GENERAR_REPORTES_GLOBALES`
* `EXPORTAR_REPORTES_GLOBALES`
* `VER_LOG_AUDITORIA`
* `CONFIGURAR_PARAMETROS_SISTEMA`
* `VER_PROPIO_PERFIL`
* `RECIBIR_NOTIFICACIONES`


---

## 3. Matriz de actores y módulos funcionales

La siguiente matriz relaciona cada actor con los módulos funcionales del sistema. Se utilizan los símbolos:
* **●** Acceso total / responsable del módulo.
* **○** Acceso parcial o de consulta.
* **—** Sin acceso.

| Módulo funcional | Alumno | Docente | Organizador | Administrador |
|------------------|--------|---------|-------------|---------------|
| Autenticación y perfiles | ● | ● | ● | ● |
| Catálogo de eventos (consulta pública) | ● | ● | ● | ● |
| Gestión de eventos (crear/editar/cancelar) | — | — | ● (propios) | ● (todos) |
| Inscripciones (inscribirse/cancelar propia) | ● | — | — | — |
| Gestión de inscripciones (lista, lista de espera) | — | ○ (ver) | ● (propios) | ● (todos) |
| Registro de asistencia | — | ○ (supervisados) | ● (propios) | ● (todos) |
| Reportes y consultas personales | ● (propios) | ○ (participación) | ● (propios) | ● (globales) |
| Exportación de reportes (CSV/PDF) | — | — | ● (propios) | ● (globales) |
| Gestión de usuarios y roles | — | — | — | ● |
| Gestión de categorías y espacios | — | — | — | ● |
| Log de auditoría | — | — | — | ● |
| Configuración de parámetros del sistema | — | — | — | ● |
| Notificaciones (envío/recepción) | ○ (recepción) | ○ (recepción) | ○ (envío a sus inscritos) | ● (envío global) |

**Leyenda de acceso:**
* **●** = Puede crear, leer, actualizar y eliminar según sus responsabilidades.
* **○** = Solo lectura o acciones limitadas.
* **—** = No tiene acceso al módulo.


---

## 4. Posibles conflictos de permisos y responsabilidades

Antes de proceder al diseño de la arquitectura, se identifican los siguientes conflictos y ambigüedades que deben resolverse:

### 4.1 Docente vs. Organizador — Marcado de asistencia

**Conflicto:** Ambos actores pueden marcar asistencia, pero en contextos diferentes. El docente lo hace en eventos "supervisados" y el organizador en eventos "propios". Si un docente es también organizador de un evento, ¿qué permiso prevalece?

**Recomendación:** Definir una regla de prioridad: si el usuario es el organizador del evento, se aplican los permisos de organizador (`MARCAR_ASISTENCIA_EVENTO_PROPIO`). Si solo es docente asignado, se aplica `MARCAR_ASISTENCIA_EVENTO_SUPERVISADO`. Evitar que un docente marque asistencia en eventos que no supervise ni organice.

### 4.2 Administrador vs. Organizador — Cancelación de eventos

**Conflicto:** El Administrador puede cancelar cualquier evento (`CANCELAR_EVENTO_CUALQUIERA`), incluido uno publicado con inscripciones activas. Esto podría entrar en conflicto con la regla de negocio RB-06 y con la expectativa del organizador.

**Recomendación:** Establecer que el Administrador debe notificar al organizador original antes de cancelar un evento ajeno, y registrar en el log de auditoría quién ordenó la cancelación y por qué.

### 4.3 Edición de eventos publicados con inscripciones activas

**Conflicto:** El Organizador puede editar su propio evento, pero RF-08 indica que un evento publicado no podrá ser eliminado si tiene inscripciones activas. Sin embargo, no está claro si se permite editar fecha, cupo o lugar una vez que hay inscritos. Cambiar el cupo a un número menor que los inscritos actuales generaría inconsistencia.

**Recomendación:** Bloquear la edición de campos críticos (fecha, hora, lugar, cupo máximo) una vez que el evento tenga al menos una inscripción activa. Solo permitir editar descripción y campos no críticos.

### 4.4 Personal administrativo como rol secundario sin definición clara

**Conflicto:** El personal administrativo está marcado como secundario, pero no se definió si tendrá un rol propio en el sistema o se le asignarán permisos de Organizador restringidos. Esto genera ambigüedad en el modelo RBAC.

**Recomendación:** Definir formalmente si el personal administrativo es un rol independiente con permisos limitados (ej. `MARCAR_ASISTENCIA_EVENTO_ASIGNADO`) o si se reutiliza el rol de Organizador con restricciones por evento.


### 4.5 Conflicto de agenda de inscripciones (RB-10)

**Conflicto:** La regla de negocio RB-10 indica que un usuario no puede inscribirse a dos eventos con horarios superpuestos. Sin embargo, no se definió quién valida este conflicto ni cómo se maneja si el usuario intenta inscribirse por error.

**Recomendación:** Implementar una validación automática en el módulo de inscripciones que impida la inscripción si hay superposición de horarios con eventos ya inscritos por el mismo usuario. Mostrar mensaje de error claro y sugerir eventos alternativos.

### 4.6 Acceso del Docente a listas de inscritos de cualquier evento

**Conflicto:** El Docente tiene permiso `VER_LISTA_INSCRITOS_EVENTO` sin restricción explícita de facultad o departamento. Esto podría permitirle ver datos personales de estudiantes de otros programas, generando un posible incidente de privacidad.

**Recomendación:** Restringir este permiso a eventos del departamento/facultad del docente o a eventos donde esté asignado como supervisor. Considerar agregación de datos (contar asistentes sin mostrar nombres) para reportes generales.

### 4.7 Exportación de datos sensibles

**Conflicto:** Organizador y Administrador pueden exportar listados de inscritos y asistentes a CSV/PDF. Estos archivos contienen datos personales (nombres, correos institucionales) y podrían filtrarse si no se manejan con cuidado.

**Recomendación:** Marcar las exportaciones en el log de auditoría (quién, cuál evento, cuándo). Aplicar aviso de confidencialidad en los archivos exportados. Evaluar cifrado de archivos exportados con datos personales.

### 4.8 Rol de Administrador como "superusuario" sin controles de doble autorización

**Conflicto:** El Administrador tiene control total, incluida la capacidad de asignarse a sí mismo cualquier rol o desactivar a otros administradores. Esto representa un riesgo de concentración de poder y punto único de falla.

**Recomendación:** Implementar doble autorización para acciones críticas de administración (desactivar otro administrador, cambiar rol de administrador, exportar reportes globales con datos personales). Mantener un log de auditoría inmutable para estas acciones.

### 4.9 Matriz resumida de conflictos y acciones de mitigación

| ID | Conflicto | Actores involucrados | Severidad | Acción de mitigación |
|----|-----------|---------------------|-----------|---------------------|
| CF-01 | Doble permiso de asistencia (docente vs. organizador) | Docente, Organizador | Media | Regla de prioridad: organizador prevalece sobre docente en sus propios eventos. |
| CF-02 | Cancelación de eventos ajenos | Administrador, Organizador | Alta | Notificación obligatoria al organizador y registro de auditoría. |
| CF-03 | Edición de campos críticos con inscritos activos | Organizador | Alta | Bloquear edición de fecha, hora, lugar y cupo si hay inscripciones. |
| CF-04 | Rol secundario sin definición (personal administrativo) | Personal administrativo, Administrador | Media | Definir rol propio o mapeo restringido de Organizador. |
| CF-05 | Conflicto de horarios en inscripciones | Alumno | Media | Validación automática de superposición de horarios. |
| CF-06 | Visibilidad de datos personales en listas | Docente | Alta | Restringir a eventos de su facultad/departamento. |
| CF-07 | Exportación de datos sensibles | Organizador, Administrador | Media | Log de auditoría en exportaciones y aviso de confidencialidad. |
| CF-08 | Concentración de poder en Administrador | Administrador | Alta | Doble autorización para acciones críticas y log inmutable. |



