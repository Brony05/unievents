import { loginSchema, registroSchema } from './auth.dto.js';
import { iniciarSesion, registrarUsuario } from './auth.service.js';
import { COOKIE_NOMBRE, crearOpcionesCookie } from '../../config/jwt.config.js';

export async function registrar(req, res) {
  const datos = registroSchema.parse(req.body);
  const usuario = await registrarUsuario(datos);

  res.status(201).json({ usuario });
}

export async function login(req, res) {
  const datos = loginSchema.parse(req.body);
  const { usuario, token } = await iniciarSesion(datos);

  // El token solo viaja en la cookie httpOnly, nunca en el cuerpo.
  res.cookie(COOKIE_NOMBRE, token, crearOpcionesCookie());
  res.status(200).json({ usuario });
}
