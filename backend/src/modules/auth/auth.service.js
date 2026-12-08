import bcrypt from 'bcrypt';
import { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';
import { HttpError } from '../../lib/http-error.js';

const COSTO_BCRYPT = 10;

// Datos que se pueden devolver al cliente: nunca el hash de la contrasena.
const CAMPOS_PUBLICOS = {
  id: true,
  correo: true,
  nombre: true,
  rol: true,
  activo: true,
  createdAt: true,
};

export async function registrarUsuario({ nombre, correo, contrasena }) {
  const passwordHash = await bcrypt.hash(contrasena, COSTO_BCRYPT);

  try {
    // El rol nunca viene del cliente: el registro siempre crea un alumno.
    return await prisma.usuario.create({
      data: {
        nombre,
        correo,
        passwordHash,
        rol: 'ALUMNO',
      },
      select: CAMPOS_PUBLICOS,
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new HttpError(400, 'El correo ya esta registrado.', {
        correo: 'Este correo ya tiene una cuenta.',
      });
    }
    throw error;
  }
}
