import { z } from 'zod';

export const TIPOS_EVENTO = ['ACADEMICO', 'CULTURAL', 'DEPORTIVO', 'TECNOLOGIA'];
export const ESTADOS_EVENTO = ['BORRADOR', 'PUBLICADO', 'CANCELADO'];

const fechaISO = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha debe tener el formato AAAA-MM-DD.')
  .refine((valor) => !Number.isNaN(Date.parse(`${valor}T00:00:00.000Z`)), {
    message: 'La fecha no es valida.',
  });

// Los filtros llegan por la URL, siempre como texto.
export const listadoEventosSchema = z.object({
  tipo: z.enum(TIPOS_EVENTO, {
    message: `El tipo debe ser uno de: ${TIPOS_EVENTO.join(', ')}.`,
  }).optional(),
  fecha: fechaISO.optional(),
  lugar: z
    .string()
    .trim()
    .min(1, 'El lugar no puede estar vacio.')
    .max(100, 'El lugar es demasiado largo.')
    .optional(),
  estado: z.enum(ESTADOS_EVENTO, {
    message: `El estado debe ser uno de: ${ESTADOS_EVENTO.join(', ')}.`,
  }).optional(),
});
