// Reportes: historial personal, metricas globales y resumen por evento.
import { prisma } from '../../lib/prisma.js';
import { HttpError } from '../../lib/http-error.js';
import { listarAsistenciaEvento } from '../attendance/attendance.service.js';

function estadoAsistencia(asistencia) {
  if (!asistencia) return 'PENDIENTE';
  return asistencia.asistio ? 'ASISTIO' : 'NO_ASISTIO';
}

function tasa(parte, total) {
  return total > 0 ? Math.round((parte / total) * 1000) / 10 : 0;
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

// Metricas globales: solo administrador.
export async function metricasGlobales() {
  const eventos = await prisma.evento.findMany({
    select: { id: true, titulo: true, tipo: true, estado: true, fecha: true, cupo: true },
    orderBy: { fecha: 'desc' },
  });

  const inscripciones = await prisma.inscripcion.findMany({
    select: { eventoId: true, estado: true, asistencia: { select: { asistio: true } } },
  });

  const resumenPorEvento = new Map();
  for (const evento of eventos) {
    resumenPorEvento.set(evento.id, { activas: 0, asistidos: 0, noAsistidos: 0, pendientes: 0 });
  }

  for (const inscripcion of inscripciones) {
    const fila = resumenPorEvento.get(inscripcion.eventoId);
    if (!fila) continue;

    if (inscripcion.estado === 'ACTIVA') fila.activas += 1;

    if (inscripcion.asistencia?.asistio === true) fila.asistidos += 1;
    else if (inscripcion.asistencia?.asistio === false) fila.noAsistidos += 1;
    else if (inscripcion.estado === 'ACTIVA') fila.pendientes += 1;
  }

  const listado = eventos.map((evento) => {
    const fila = resumenPorEvento.get(evento.id);
    return {
      eventoId: evento.id,
      titulo: evento.titulo,
      tipo: evento.tipo,
      estado: evento.estado,
      fecha: evento.fecha.toISOString().slice(0, 10),
      cupo: evento.cupo,
      inscritos: fila.activas,
      asistidos: fila.asistidos,
      noAsistidos: fila.noAsistidos,
      pendientes: fila.pendientes,
      tasaAsistencia: tasa(fila.asistidos, fila.activas),
    };
  });

  const totalAsistidos = listado.reduce((suma, fila) => suma + fila.asistidos, 0);
  const totalNoAsistidos = listado.reduce((suma, fila) => suma + fila.noAsistidos, 0);
  const totalPendientes = listado.reduce((suma, fila) => suma + fila.pendientes, 0);
  const totalInscritos = listado.reduce((suma, fila) => suma + fila.inscritos, 0);

  const resumen = {
    totalEventos: eventos.length,
    eventosPublicados: eventos.filter((evento) => evento.estado === 'PUBLICADO').length,
    totalInscritos,
    totalAsistidos,
    totalNoAsistidos,
    totalPendientes,
    totalCanceladas: inscripciones.filter((fila) => fila.estado === 'CANCELADA').length,
    tasaAsistencia: tasa(totalAsistidos, totalInscritos),
    tasaNoPresentacion: tasa(totalNoAsistidos, totalInscritos),
  };

  const eventosMasPopulares = [...listado]
    .filter((fila) => fila.inscritos > 0)
    .sort((a, b) => b.inscritos - a.inscritos)
    .slice(0, 5)
    .map((fila) => ({
      eventoId: fila.eventoId,
      titulo: fila.titulo,
      inscritos: fila.inscritos,
      asistidos: fila.asistidos,
      tasaAsistencia: fila.tasaAsistencia,
    }));

  return { resumen, eventosMasPopulares, eventos: listado };
}

// Reporte de un evento: organizador dueno o administrador.
export async function reporteEvento(eventoId, user) {
  const asistencia = await listarAsistenciaEvento(eventoId, user);

  const evento = await prisma.evento.findUnique({
    where: { id: eventoId },
    select: {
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
      organizador: { select: { id: true, nombre: true, correo: true } },
    },
  });

  return { evento, resumen: asistencia.resumen, inscritos: asistencia.inscritos };
}

// Resumen de los eventos propios de un organizador.
export async function resumenEventosPropios(user) {
  const where = user.rol === 'ADMINISTRADOR' ? {} : { organizadorId: user.userId };

  const eventos = await prisma.evento.findMany({
    where,
    select: { id: true, titulo: true, tipo: true, estado: true, fecha: true, cupo: true },
    orderBy: { fecha: 'desc' },
  });

  const inscripciones = await prisma.inscripcion.findMany({
    where: { evento: where },
    select: { eventoId: true, estado: true, asistencia: { select: { asistio: true } } },
  });

  const conteo = new Map(eventos.map((evento) => [evento.id, { inscritos: 0, asistidos: 0 }]));
  for (const inscripcion of inscripciones) {
    const fila = conteo.get(inscripcion.eventoId);
    if (!fila || inscripcion.estado !== 'ACTIVA') continue;
    fila.inscritos += 1;
    if (inscripcion.asistencia?.asistio) fila.asistidos += 1;
  }

  const listado = eventos.map((evento) => {
    const fila = conteo.get(evento.id);
    return {
      ...evento,
      inscritos: fila.inscritos,
      asistidos: fila.asistidos,
      tasaAsistencia: tasa(fila.asistidos, fila.inscritos),
    };
  });

  return {
    totalEventos: listado.length,
    totalInscritos: listado.reduce((suma, fila) => suma + fila.inscritos, 0),
    totalAsistidos: listado.reduce((suma, fila) => suma + fila.asistidos, 0),
    eventos: listado,
  };
}
