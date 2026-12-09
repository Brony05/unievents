import { z } from 'zod';

// Dominio institucional. Se puede cambiar con la variable CORREO_DOMINIO.
// No se lee .env aqui: los valores llegan por el entorno del proceso.
export const DOMINIO_INSTITUCIONAL = (process.env.CORREO_DOMINIO ?? 'correo.edu').toLowerCase();

const correoInstitucional = z
  .email({ message: 'Escribe un correo valido.' })
  .trim()
  .toLowerCase()
  .refine((correo) => correo.endsWith(`@${DOMINIO_INSTITUCIONAL}`), {
    message: `El correo debe pertenecer al dominio institucional @${DOMINIO_INSTITUCIONAL}.`,
  });

// En el login no se exige el dominio: solo se comprueban las credenciales.
export const loginSchema = z.strictObject({
  correo: z
    .email({ message: 'Escribe un correo valido.' })
    .trim()
    .toLowerCase(),
  contrasena: z.string({ message: 'La contrasena es obligatoria.' }).min(1, 'La contrasena es obligatoria.'),
});

// strictObject: cualquier campo extra (por ejemplo "rol") se rechaza con 400.
export const registroSchema = z.strictObject({
  nombre: z
    .string({ message: 'El nombre es obligatorio.' })
    .trim()
    .min(3, 'El nombre debe tener al menos 3 caracteres.')
    .max(80, 'El nombre es demasiado largo.'),
  correo: correoInstitucional,
  contrasena: z
    .string({ message: 'La contrasena es obligatoria.' })
    .min(8, 'La contrasena debe tener al menos 8 caracteres.')
    // bcrypt solo usa los primeros 72 bytes.
    .max(72, 'La contrasena es demasiado larga.'),
});

export const ROLES_VALIDOS = ['ALUMNO', 'DOCENTE', 'ORGANIZADOR', 'ADMINISTRADOR'];

export const cambioContrasenaSchema = z.strictObject({
  contrasenaActual: z
    .string({ message: 'La contrasena actual es obligatoria.' })
    .min(1, 'La contrasena actual es obligatoria.'),
  contrasenaNueva: z
    .string({ message: 'La contrasena nueva es obligatoria.' })
    .min(8, 'La contrasena nueva debe tener al menos 8 caracteres.')
    .max(72, 'La contrasena nueva es demasiado larga.'),
});

export const cambioRolSchema = z.strictObject({
  rol: z.enum(ROLES_VALIDOS, {
    message: `El rol debe ser uno de: ${ROLES_VALIDOS.join(', ')}.`,
  }),
});
