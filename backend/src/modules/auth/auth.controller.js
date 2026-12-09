import { cambioContrasenaSchema, cambioRolSchema, loginSchema, registroSchema } from './auth.dto.js';
import {
  cambiarContrasena,
  cambiarRol,
  iniciarSesion,
  obtenerPerfil,
  registrarUsuario,
} from './auth.service.js';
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

export async function perfil(req, res) {
  const usuario = await obtenerPerfil(req.user.userId);

  res.json({ usuario });
}

export async function cambiarMiContrasena(req, res) {
  const datos = cambioContrasenaSchema.parse(req.body);
  const resultado = await cambiarContrasena(req.user.userId, datos);

  res.json(resultado);
}

export async function cambiarRolDeUsuario(req, res) {
  const { rol } = cambioRolSchema.parse(req.body);
  const usuario = await cambiarRol(req.params.id, rol);

  res.json({ usuario });
}
