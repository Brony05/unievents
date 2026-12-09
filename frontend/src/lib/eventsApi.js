import { z } from 'zod';

// En desarrollo las peticiones pasan por el proxy de Vite (/api) para evitar CORS.
const BASE = import.meta.env?.VITE_API_URL ?? '/api';

export const TIPOS_EVENTO = [
  { id: 'ACADEMICO', etiqueta: 'Académico' },
  { id: 'CULTURAL', etiqueta: 'Cultural' },
  { id: 'DEPORTIVO', etiqueta: 'Deportivo' },
  { id: 'TECNOLOGIA', etiqueta: 'Tecnología' },
];

// Mismas reglas que crearEventoSchema en el backend.
export const crearEventoSchema = z
  .strictObject({
    titulo: z
      .string()
      .trim()
      .min(3, 'El título debe tener al menos 3 caracteres.')
      .max(150, 'El título es demasiado largo.'),
    descripcion: z
      .string()
      .trim()
      .min(10, 'La descripción debe tener al menos 10 caracteres.')
      .max(2000, 'La descripción es demasiado larga.'),
    tipo: z.enum(['ACADEMICO', 'CULTURAL', 'DEPORTIVO', 'TECNOLOGIA']),
    fecha: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha debe tener el formato AAAA-MM-DD.'),
    horaInicio: z
      .string()
      .trim()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'La hora debe tener el formato HH:MM.'),
    horaFin: z
      .string()
      .trim()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'La hora debe tener el formato HH:MM.'),
    lugar: z
      .string()
      .trim()
      .min(3, 'El lugar debe tener al menos 3 caracteres.')
      .max(100, 'El lugar es demasiado largo.'),
    cupo: z.coerce
      .number({ message: 'El cupo es obligatorio.' })
      .int('El cupo debe ser un número entero.')
      .min(1, 'El cupo debe ser al menos 1.')
      .max(10000, 'El cupo es demasiado alto.'),
    estado: z.enum(['BORRADOR', 'PUBLICADO']),
  })
  .refine((datos) => datos.horaFin > datos.horaInicio, {
    message: 'La hora de fin debe ser posterior a la hora de inicio.',
    path: ['horaFin'],
  });

export async function crearEvento(datos, { fetchImpl = globalThis.fetch } = {}) {
  const respuesta = await fetchImpl(`${BASE}/events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(datos),
  });

  const cuerpo = await respuesta.json().catch(() => null);

  if (!respuesta.ok) {
    const mensaje =
      respuesta.status === 401
        ? 'La API rechazó la petición: no hay sesión activa en el servidor. Inicia sesión cuando la conexión esté lista.'
        : (cuerpo?.error?.mensaje ?? 'No se pudo crear el evento.');

    const fallo = new Error(mensaje);
    fallo.status = respuesta.status;
    fallo.detalles = cuerpo?.error?.detalles ?? null;
    throw fallo;
  }

  return cuerpo?.evento ?? cuerpo;
}
