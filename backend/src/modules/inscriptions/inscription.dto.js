import { z } from 'zod';

export const crearInscripcionSchema = z.strictObject({
  eventoId: z
    .string({ message: 'El evento es obligatorio.' })
    .trim()
    .min(1, 'El evento es obligatorio.')
    .max(50, 'El identificador del evento no es valido.'),
});
