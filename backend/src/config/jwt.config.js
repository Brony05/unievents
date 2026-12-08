// Configuracion de JWT y de la cookie de sesion.

export const COOKIE_NOMBRE = 'unievents_sesion';
export const JWT_EXPIRACION = process.env.JWT_EXPIRES_IN ?? '2h';
export const JWT_DURACION_MS = 2 * 60 * 60 * 1000;

export function obtenerSecreto() {
  const secreto = process.env.JWT_SECRET;
  if (!secreto) {
    throw new Error('Falta JWT_SECRET. Revisa el .env de la raiz del proyecto.');
  }
  return secreto;
}

// secure solo en produccion: en desarrollo local se usa HTTP.
// sameSite Strict: la cookie no viaja en peticiones de otros sitios.
export function crearOpcionesCookie() {
  return {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: JWT_DURACION_MS,
  };
}
