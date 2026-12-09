import { listadoEventosSchema } from './event.dto.js';
import { listarEventos, obtenerEvento } from './event.service.js';
import { HttpError } from '../../lib/http-error.js';

const ROLES_CON_ESTADOS = ['ORGANIZADOR', 'ADMINISTRADOR'];

export async function listar(req, res) {
  const filtros = listadoEventosSchema.parse(req.query);

  // Ver eventos que no estan publicados es solo para organizador y administrador.
  if (filtros.estado && filtros.estado !== 'PUBLICADO' && !ROLES_CON_ESTADOS.includes(req.user.rol)) {
    throw new HttpError(403, 'No tienes permiso para ver eventos en ese estado.');
  }

  const eventos = await listarEventos(filtros);

  res.json({ eventos });
}

export async function detalle(req, res) {
  const evento = await obtenerEvento(req.params.id);

  res.json({ evento });
}
