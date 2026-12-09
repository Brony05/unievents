import { z } from 'zod';

export const marcarAsistenciaSchema = z.strictObject({
  asistio: z.boolean({ message: 'El campo asistio debe ser true o false.' }),
});
