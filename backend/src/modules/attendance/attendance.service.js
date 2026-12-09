import { prisma } from '../../lib/prisma.js';
import { HttpError } from '../../lib/http-error.js';

const CAMPOS_ASISTENCIA = {
  id: true,
  asistio: true,
  fechaRegistro: true,
  inscripcionId: true,
  registradoPor: { select: { id: true, nombre: true } },
};

// Fecha y hora de cierre del evento: dia de la fecha + horaFin, en UTC.
function cierreDelEvento(evento) {
  const dia = evento.fecha.toISOString().slice(0, 10);
  return new Date(`${dia}T${evento.horaFin}:00.000Z`);
}

export async function marcarAsistencia(inscripcionId, asistio, user) {
  const inscripcion = await prisma.inscripcion.findUnique({
    where: { id: inscripcionId },
    select: {
      id: true,
      estado: true,
      evento: { select: { id: true, organizadorId: true, fecha: true, horaFin: true } },
    },
  });

  if (!inscripcion) {
    throw new HttpError(404, 'Inscripcion no encontrada.');
  }

  const esAdmin = user.rol === 'ADMINISTRADOR';
  if (!esAdmin && inscripcion.evento.organizadorId !== user.userId) {
    throw new HttpError(403, 'Solo el organizador del evento o un administrador puede marcar asistencia.');
  }

  if (inscripcion.estado !== 'ACTIVA') {
    throw new HttpError(400, 'La inscripcion no esta activa.');
  }

  if (new Date() > cierreDelEvento(inscripcion.evento)) {
    throw new HttpError(400, 'El evento ya cerro; no se puede cambiar la asistencia.');
  }

  // Una sola asistencia por inscripcion: se crea o se actualiza.
  return prisma.asistencia.upsert({
    where: { inscripcionId },
    create: {
      inscripcionId,
      asistio,
      fechaRegistro: new Date(),
      registradoPorId: user.userId,
    },
    update: {
      asistio,
      fechaRegistro: new Date(),
      registradoPorId: user.userId,
    },
    select: CAMPOS_ASISTENCIA,
  });
}
