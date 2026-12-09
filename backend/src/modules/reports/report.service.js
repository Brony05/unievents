// Historial personal: eventos inscritos por el usuario y su asistencia.
import { prisma } from '../../lib/prisma.js';
import { HttpError } from '../../lib/http-error.js';

function estadoAsistencia(asistencia) {
  if (!asistencia) return 'PENDIENTE';
  return asistencia.asistio ? 'ASISTIO' : 'NO_ASISTIO';
}

export async function reportePersonal(usuarioId) {
  const usuario = await prisma.usuario.findUnique({
    where: { id: usuarioId },
    select: { id: true, nombre: true, correo: true, rol: true },
  });

  if (!usuario) {
    throw new HttpError(404, 'Usuario no encontrado.');
  }

  const inscripciones = await prisma.inscripcion.findMany({
    where: { usuarioId },
    select: {
      id: true,
      estado: true,
      fechaInscripcion: true,
      asistencia: { select: { asistio: true, fechaRegistro: true } },
      evento: {
        select: {
          id: true,
          titulo: true,
          tipo: true,
          fecha: true,
          horaInicio: true,
          horaFin: true,
          lugar: true,
          cupo: true,
          estado: true,
        },
      },
    },
    orderBy: { evento: { fecha: 'desc' } },
  });

  const eventos = inscripciones.map((inscripcion) => ({
    inscripcionId: inscripcion.id,
    estadoInscripcion: inscripcion.estado,
    fechaInscripcion: inscripcion.fechaInscripcion,
    asistencia: estadoAsistencia(inscripcion.asistencia),
    fechaAsistencia: inscripcion.asistencia?.fechaRegistro ?? null,
    evento: inscripcion.evento,
  }));

  const activas = eventos.filter((fila) => fila.estadoInscripcion === 'ACTIVA');
  const asistidos = eventos.filter((fila) => fila.asistencia === 'ASISTIO').length;
  const noAsistidos = eventos.filter((fila) => fila.asistencia === 'NO_ASISTIO').length;
  const pendientes = activas.filter((fila) => fila.asistencia === 'PENDIENTE').length;

  const resumen = {
    total: eventos.length,
    activas: activas.length,
    canceladas: eventos.filter((fila) => fila.estadoInscripcion === 'CANCELADA').length,
    asistidos,
    noAsistidos,
    pendientes,
    // Asistencia sobre las inscripciones activas.
    tasaAsistencia: activas.length > 0 ? Math.round((asistidos / activas.length) * 1000) / 10 : 0,
  };

  return { usuario, resumen, eventos };
}
