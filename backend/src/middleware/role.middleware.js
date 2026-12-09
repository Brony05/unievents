import { HttpError } from '../lib/http-error.js';

export const ROLES = ['ALUMNO', 'DOCENTE', 'ORGANIZADOR', 'ADMINISTRADOR'];

// Uso: router.get('/ruta', autenticar, requerirRol('ADMINISTRADOR'), controlador)
// El rol se lee del JWT, nunca del cuerpo ni de la URL.
export function requerirRol(...permitidos) {
  const normalizados = permitidos.map((rol) => String(rol).toUpperCase());

  const desconocidos = normalizados.filter((rol) => !ROLES.includes(rol));
  if (desconocidos.length > 0) {
    throw new Error(`Rol desconocido: ${desconocidos.join(', ')}`);
  }

  return function verificarRol(req, res, next) {
    if (!req.user) {
      return next(new HttpError(401, 'No autenticado.'));
    }

    if (!normalizados.includes(req.user.rol)) {
      return next(new HttpError(403, 'No tienes permiso para esta accion.'));
    }

    return next();
  };
}
