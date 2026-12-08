import { registroSchema } from './auth.dto.js';
import { registrarUsuario } from './auth.service.js';

export async function registrar(req, res) {
  const datos = registroSchema.parse(req.body);
  const usuario = await registrarUsuario(datos);

  res.status(201).json({ usuario });
}
