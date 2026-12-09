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

// Carga el evento y comprueba que el usuario sea su organizador o un administrador.
async function cargarEventoGestionable(eventoId, user) {
  const evento = await prisma.evento.findUnique({
    where: { id: eventoId },
    select: { id: true, organizadorId: true, estado: true },
  });

  if (!evento) {
    throw new HttpError(404, 'Evento no encontrado.');
  }

  const esAdmin = user.rol === 'ADMINISTRADOR';
  if (!esAdmin && evento.organizadorId !== user.userId) {
    throw new HttpError(403, 'Solo el organizador del evento o un administrador puede hacer esto.');
  }

  return evento;
}

async function contarInscripcionesActivas(eventoId) {
  return prisma.inscripcion.count({ where: { eventoId, estado: 'ACTIVA' } });
}

export async function crearEvento(datos, organizadorId) {
  const { fecha, ...resto } = datos;

  const evento = await prisma.evento.create({
    data: {
      ...resto,
      fecha: new Date(`${fecha}T00:00:00.000Z`),
      organizadorId,
      estado: datos.estado ?? 'BORRADOR',
    },
    select: CAMPOS_EVENTO,
  });

  return aEventoPublico(evento);
}

export async function editarEvento(eventoId, datos, user) {
  await cargarEventoGestionable(eventoId, user);

  const cambiaCampoCritico = ['fecha', 'cupo', 'lugar'].some((campo) => datos[campo] !== undefined);
  if (cambiaCampoCritico) {
    const activas = await contarInscripcionesActivas(eventoId);
    if (activas > 0) {
      throw new HttpError(
        400,
        'No se puede cambiar fecha, cupo o lugar: el evento ya tiene inscripciones activas.',
        { inscripcionesActivas: activas }
      );
    }
  }

  const { fecha, ...resto } = datos;

  const evento = await prisma.evento.update({
    where: { id: eventoId },
    data: {
      ...resto,
      ...(fecha ? { fecha: new Date(`${fecha}T00:00:00.000Z`) } : {}),
    },
    select: CAMPOS_EVENTO,
  });

  return aEventoPublico(evento);
}

export async function cancelarEvento(eventoId, user) {
  const evento = await cargarEventoGestionable(eventoId, user);

  if (evento.estado === 'CANCELADO') {
    throw new HttpError(400, 'El evento ya esta cancelado.');
  }

  // Solo cambia el estado. No se envia ninguna notificacion en esta fase.
  const cancelado = await prisma.evento.update({
    where: { id: eventoId },
    data: { estado: 'CANCELADO' },
    select: CAMPOS_EVENTO,
  });

  return aEventoPublico(cancelado);
}
