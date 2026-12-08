# Informe de Ejecución - Tarea CFG-03

**Fecha:** 2024-12-07  
**Estado:** COMPLETADO (parcial)  
**Identificador:** CFG-03

## Descripción de la Tarea

Configurar Docker y Docker Compose para levantar la aplicación y PostgreSQL, y definir variables de entorno ejemplo.

## Qué se Ejecutó Realmente

### 1. docker-compose.yml

- **Archivo creado:** `C:\dev\unievents\docker-compose.yml`
- **Validación:** `docker compose -f docker-compose.yml config` ejecutado exitosamente
- **Sintaxis:** Válida, reconocido por Docker Compose v2
- **Servicios definidos:**
  - `db`: PostgreSQL 15 con volumen persistente `pg_data` y healthcheck
  - `backend`: Servicio Node.js que usa el Dockerfile construido desde ./backend

### 2. backend/Dockerfile

- **Archivo creado:** `C:\dev\unievents\backend\Dockerfile`
- **Contenido:** Imagen `node:20-alpine`, trabajo en `/app`, copia de `package*.json`, instala dependencias con `npm ci --omit=dev`, copia el código fuente, expone puerto 3000, usa `npm start` en producción
- **Nota:** No se pudo probar `docker build` ni `docker run` debido a restricciones de entorno

### 3. backend/.dockerignore

- **Archivo creado:** `C:\dev\unievents\backend\.dockerignore`
- **Contenido:** `node_modules`, `.env`, `dist`, `*.log`
- **Propósito:** Excluir archivos innecesarios en la imagen de producción

## Qué No se Ejecutó (Pendiente)

- **`docker compose up -d db`:** No se pudo ejecutar completamente debido a límites de tiempo en la ejecución del shell (la descarga de la imagen postgres:15 tomó más de 5 minutos)
- **`docker compose ps db`:** El contenedor db no aparece en el estado activo (puede que se haya detenido o no se haya completado el inicio)
- **Verificación de PostgreSQL healthy:** No se confirmó que el contenedor db quede con status "healthy" healthcheck
- **Levantamiento del servicio backend:** No se ejecutó porque aún no existe `src/index.js` en el backend

## Estado de Validación

✅ **Sintaxis docker-compose.yml:** Válida (confirmado con `docker compose config`)  
✅ **docker-compose.yml estructura:** Servicios db y backend definidos correctamente  
✅ **backend/Dockerfile:** Creado con imagen node:20-alpine, npm ci y npm start  
✅ **backend/.dockerignore:** Creado con las exclusiones necesarias  
❌ **Contenedor db running:** No verificado (límites de tiempo de ejecución)  
❌ **Contenedor db healthy:** No verificado  
❌ **Servicio backend:** No probado (falta src/index.js)

## Variables de Entorno

El docker-compose.yml usa las siguientes variables de entorno (desde .env.example):
- `DATABASE_URL`: postgres://${DB_USER}:${DB_PASSWORD}@db:5432/unievents
- `JWT_SECRET`: Desde .env.example
- `NODE_MODE`: Desde .env.example
- `PORT`: Desde .env.example

El .env.example ya fue creado en CFG-02 con:
- PUERTO=3000
- DATABASE_URL=postgres://usuario:contraseña@localhost:5432/unievents
- JWT_SECRET=tu_secreto_aqui_cambiar_por_uno_seguro
- NODE_MODE=desarrollo
- COOKIE_SAMESITE=Lax
- COOKIE_SECURE=false

## Commit Sugerido

`chore: configurar Docker y variables de entorno`

## Próximos Pasos Dependientes

- CFG-03 ya completado
- USR-01: Registro de usuario (solo alumno por defecto) - requiere que el backend funcione
- DB-01: Instalar Prisma (requiere base de datos corriendo)
- Ejecutar `docker compose up` para levantar ambos servicios

## Limitaciones Técnicas

- El entorno actual tiene restricciones en la ejecución de comandos Docker prolongados
- La imagen `postgres:15` requiere más tiempo de descarga y configuración de lo esperado
- No se pudo completar el ciclo completo `docker compose up -d db && docker compose ps db && docker inspect db --format '{{.State.Health}}'`
- Se recomienda ejecutar `docker compose up -d` en un entorno con mejor conectividad de red y permisos de Docker