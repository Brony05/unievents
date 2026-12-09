import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';
import { HttpError } from '../../lib/http-error.js';
import { JWT_EXPIRACION, obtenerSecreto } from '../../config/jwt.config.js';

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

// Comprueba las credenciales y devuelve el usuario publico.
export async function validarCredenciales({ correo, contrasena }) {
  const usuario = await prisma.usuario.findUnique({
    where: { correo },
    select: { ...CAMPOS_PUBLICOS, passwordHash: true },
  });

  // Mismo mensaje para correo inexistente y contrasena incorrecta,
  // para no revelar si una cuenta existe.
  const credencialesInvalidas = new HttpError(401, 'Correo o contrasena incorrectos.');

  if (!usuario) {
    throw credencialesInvalidas;
  }

  const coincide = await bcrypt.compare(contrasena, usuario.passwordHash);
  if (!coincide) {
    throw credencialesInvalidas;
  }

  if (!usuario.activo) {
    throw new HttpError(403, 'La cuenta esta desactivada.');
  }

  const { passwordHash, ...publico } = usuario;
  return publico;
}

// Valida credenciales y firma el JWT con userId y rol.
export async function iniciarSesion(datos) {
  const usuario = await validarCredenciales(datos);

  const token = jwt.sign({ userId: usuario.id, rol: usuario.rol }, obtenerSecreto(), {
    expiresIn: JWT_EXPIRACION,
  });

  return { usuario, token };
}

export async function obtenerPerfil(usuarioId) {
  const usuario = await prisma.usuario.findUnique({
    where: { id: usuarioId },
    select: CAMPOS_PUBLICOS,
  });

  if (!usuario) {
    throw new HttpError(404, 'Usuario no encontrado.');
  }

  return usuario;
}

export async function cambiarContrasena(usuarioId, { contrasenaActual, contrasenaNueva }) {
  const usuario = await prisma.usuario.findUnique({
    where: { id: usuarioId },
    select: { id: true, passwordHash: true },
  });

  if (!usuario) {
    throw new HttpError(404, 'Usuario no encontrado.');
  }

  const coincide = await bcrypt.compare(contrasenaActual, usuario.passwordHash);
  if (!coincide) {
    throw new HttpError(400, 'La contrasena actual es incorrecta.');
  }

  const passwordHash = await bcrypt.hash(contrasenaNueva, COSTO_BCRYPT);

  await prisma.usuario.update({
    where: { id: usuarioId },
    data: { passwordHash },
  });

  return { mensaje: 'Contrasena actualizada.' };
}

export async function cambiarRol(usuarioId, rol) {
  const usuario = await prisma.usuario.findUnique({ where: { id: usuarioId }, select: { id: true } });

  if (!usuario) {
    throw new HttpError(404, 'Usuario no encontrado.');
  }

  return prisma.usuario.update({
    where: { id: usuarioId },
    data: { rol },
    select: CAMPOS_PUBLICOS,
  });
}
