import { prisma } from '../../lib/prisma.js';
import { HttpError } from '../../lib/http-error.js';

const CAMPOS_INSCRIPCION = {
  id: true,
  estado: true,
  fechaInscripcion: true,
  createdAt: true,
  evento: { select: { id: true, titulo: true, fecha: true, cupo: true, lugar: true } },
  usuario: { select: { id: true, nombre: true, correo: true } },
};

export async function cancelarInscripcion(inscripcionId, usuarioId) {
  const inscripcion = await prisma.inscripcion.findUnique({
    where: { id: inscripcionId },
    select: { id: true, usuarioId: true, estado: true },
  });

  if (!inscripcion) {
    throw new HttpError(404, 'Inscripcion no encontrada.');
  }

  // Solo el dueno de la inscripcion puede cancelarla.
  if (inscripcion.usuarioId !== usuarioId) {
    throw new HttpError(403, 'Solo puedes cancelar tus propias inscripciones.');
  }

  if (inscripcion.estado === 'CANCELADA') {
    throw new HttpError(400, 'La inscripcion ya esta cancelada.');
  }

  // El cupo queda libre: el conteo usa solo inscripciones ACTIVA.
  return prisma.inscripcion.update({
    where: { id: inscripcionId },
    data: { estado: 'CANCELADA' },
    select: CAMPOS_INSCRIPCION,
  });
}

export async function inscribirUsuario(usuarioId, eventoId) {
  return prisma.$transaction(async (tx) => {
    // Bloquea la fila del evento hasta que termine la transaccion.
    // Asi dos peticiones simultaneas no pueden leer el mismo cupo libre.
    const filas = await tx.$queryRaw`
      SELECT "id", "cupo", "estado"::text AS "estado"
      FROM "eventos"
      WHERE "id" = ${eventoId}
      FOR UPDATE
    `;

    const evento = filas[0];
    if (!evento) {
      throw new HttpError(404, 'Evento no encontrado.');
    }

    if (evento.estado !== 'PUBLICADO') {
      throw new HttpError(400, 'El evento no esta abierto a inscripciones.');
    }

    const existente = await tx.inscripcion.findUnique({
      where: { eventoId_usuarioId: { eventoId, usuarioId } },
    });

    if (existente?.estado === 'ACTIVA') {
      throw new HttpError(400, 'Ya estas inscrito en este evento.');
    }

    // Cupos ocupados: solo cuentan las inscripciones activas.
    const ocupados = await tx.inscripcion.count({ where: { eventoId, estado: 'ACTIVA' } });
    if (ocupados >= evento.cupo) {
      throw new HttpError(400, 'No hay cupos disponibles para este evento.');
    }

    // Si el usuario habia cancelado, se reactiva su inscripcion.
    if (existente) {
      return tx.inscripcion.update({
        where: { id: existente.id },
        data: { estado: 'ACTIVA', fechaInscripcion: new Date() },
        select: CAMPOS_INSCRIPCION,
      });
    }

    return tx.inscripcion.create({
      data: { eventoId, usuarioId, estado: 'ACTIVA' },
      select: CAMPOS_INSCRIPCION,
    });
  });
}
