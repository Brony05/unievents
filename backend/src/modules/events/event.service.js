import { prisma } from '../../lib/prisma.js';
import { HttpError } from '../../lib/http-error.js';

const CAMPOS_EVENTO = {
  id: true,
  titulo: true,
  descripcion: true,
  tipo: true,
  fecha: true,
  horaInicio: true,
  horaFin: true,
  lugar: true,
  cupo: true,
  estado: true,
  createdAt: true,
  updatedAt: true,
  organizador: {
    select: { id: true, nombre: true, correo: true },
  },
  _count: { select: { inscripciones: true } },
};

// Quita _count y deja el numero de inscritos como campo simple.
function aEventoPublico(evento) {
  const { _count, ...resto } = evento;
  return { ...resto, inscritos: _count.inscripciones };
}

export async function listarEventos({ tipo, fecha, lugar, estado = 'PUBLICADO' }) {
  const where = { estado };

  if (tipo) where.tipo = tipo;
  if (lugar) where.lugar = { contains: lugar, mode: 'insensitive' };
  if (fecha) {
    const inicio = new Date(`${fecha}T00:00:00.000Z`);
    const fin = new Date(inicio);
    fin.setUTCDate(fin.getUTCDate() + 1);
    where.fecha = { gte: inicio, lt: fin };
  }

  const eventos = await prisma.evento.findMany({
    where,
    select: CAMPOS_EVENTO,
    orderBy: [{ fecha: 'asc' }, { titulo: 'asc' }],
  });

  return eventos.map(aEventoPublico);
}

export async function obtenerEvento(eventoId) {
  const evento = await prisma.evento.findUnique({
    where: { id: eventoId },
    select: CAMPOS_EVENTO,
  });

  if (!evento) {
    throw new HttpError(404, 'Evento no encontrado.');
  }

  return aEventoPublico(evento);
}
