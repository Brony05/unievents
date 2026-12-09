import jwt from 'jsonwebtoken';
import { COOKIE_NOMBRE, obtenerSecreto } from '../config/jwt.config.js';
import { HttpError } from '../lib/http-error.js';

// Lee la cookie httpOnly, verifica el JWT y deja userId y rol en req.user.
export function autenticar(req, res, next) {
  const token = req.cookies?.[COOKIE_NOMBRE];

  if (!token) {
    return next(new HttpError(401, 'No autenticado.'));
  }

  try {
    const contenido = jwt.verify(token, obtenerSecreto());

    if (!contenido?.userId || !contenido?.rol) {
      return next(new HttpError(401, 'Sesion invalida o expirada.'));
    }

    req.user = { userId: contenido.userId, rol: contenido.rol };
    return next();
  } catch {
    return next(new HttpError(401, 'Sesion invalida o expirada.'));
  }
}
