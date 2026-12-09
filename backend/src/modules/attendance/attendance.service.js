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

// Lista los inscritos activos del evento con su estado de asistencia.
export async function listarAsistenciaEvento(eventoId, user) {
  const evento = await prisma.evento.findUnique({
    where: { id: eventoId },
    select: { id: true, titulo: true, organizadorId: true },
  });

  if (!evento) {
    throw new HttpError(404, 'Evento no encontrado.');
  }

  const esAdmin = user.rol === 'ADMINISTRADOR';
  if (!esAdmin && evento.organizadorId !== user.userId) {
    throw new HttpError(403, 'Solo el organizador del evento o un administrador puede ver la asistencia.');
  }

  const inscripciones = await prisma.inscripcion.findMany({
    where: { eventoId, estado: 'ACTIVA' },
    select: {
      id: true,
      usuario: { select: { id: true, nombre: true, correo: true } },
      asistencia: { select: { asistio: true, fechaRegistro: true } },
    },
    orderBy: { usuario: { nombre: 'asc' } },
  });

  const inscritos = inscripciones.map((inscripcion) => ({
    inscripcionId: inscripcion.id,
    usuario: inscripcion.usuario,
    estado: inscripcion.asistencia
      ? inscripcion.asistencia.asistio
        ? 'ASISTIO'
        : 'NO_ASISTIO'
      : 'PENDIENTE',
    fechaRegistro: inscripcion.asistencia?.fechaRegistro ?? null,
  }));

  const resumen = {
    total: inscritos.length,
    asistieron: inscritos.filter((fila) => fila.estado === 'ASISTIO').length,
    noAsistieron: inscritos.filter((fila) => fila.estado === 'NO_ASISTIO').length,
    pendientes: inscritos.filter((fila) => fila.estado === 'PENDIENTE').length,
  };

  return { evento: { id: evento.id, titulo: evento.titulo }, resumen, inscritos };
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
