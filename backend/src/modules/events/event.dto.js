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

const hora = z
  .string()
  .trim()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'La hora debe tener el formato HH:MM (24 horas).');

const camposEvento = {
  titulo: z
    .string({ message: 'El titulo es obligatorio.' })
    .trim()
    .min(3, 'El titulo debe tener al menos 3 caracteres.')
    .max(150, 'El titulo es demasiado largo.'),
  descripcion: z
    .string({ message: 'La descripcion es obligatoria.' })
    .trim()
    .min(10, 'La descripcion debe tener al menos 10 caracteres.')
    .max(2000, 'La descripcion es demasiado larga.'),
  tipo: z.enum(TIPOS_EVENTO, {
    message: `El tipo debe ser uno de: ${TIPOS_EVENTO.join(', ')}.`,
  }),
  fecha: fechaISO,
  horaInicio: hora,
  horaFin: hora,
  lugar: z
    .string({ message: 'El lugar es obligatorio.' })
    .trim()
    .min(3, 'El lugar debe tener al menos 3 caracteres.')
    .max(100, 'El lugar es demasiado largo.'),
  cupo: z.coerce
    .number({ message: 'El cupo es obligatorio.' })
    .int('El cupo debe ser un numero entero.')
    .min(1, 'El cupo debe ser al menos 1.')
    .max(10000, 'El cupo es demasiado alto.'),
};

function horaFinDespuesDeInicio(datos) {
  return datos.horaFin > datos.horaInicio;
}

export const crearEventoSchema = z
  .strictObject({
    ...camposEvento,
    // Un organizador puede crear el evento en borrador o ya publicado.
    estado: z.enum(['BORRADOR', 'PUBLICADO'], {
      message: 'El estado inicial debe ser BORRADOR o PUBLICADO.',
    }).optional(),
  })
  .refine(horaFinDespuesDeInicio, {
    message: 'La hora de fin debe ser posterior a la hora de inicio.',
    path: ['horaFin'],
  });

// Edicion: los mismos campos, todos opcionales. El estado se cambia con /cancel.
export const editarEventoSchema = z
  .strictObject({
    titulo: camposEvento.titulo.optional(),
    descripcion: camposEvento.descripcion.optional(),
    tipo: camposEvento.tipo.optional(),
    fecha: camposEvento.fecha.optional(),
    horaInicio: camposEvento.horaInicio.optional(),
    horaFin: camposEvento.horaFin.optional(),
    lugar: camposEvento.lugar.optional(),
    cupo: camposEvento.cupo.optional(),
  })
  .refine((datos) => Object.keys(datos).length > 0, {
    message: 'Envia al menos un campo para editar.',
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
