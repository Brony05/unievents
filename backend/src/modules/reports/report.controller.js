import { HttpError } from '../../lib/http-error.js';
import { generarCSV, generarPDF } from './report.export.js';
import {
  metricasGlobales,
  reporteEvento,
  reportePersonal,
  resumenEventosPropios,
} from './report.service.js';

const COLUMNAS_EVENTOS = [
  'titulo',
  'tipo',
  'estado',
  'fecha',
  'inscritos',
  'asistidos',
  'noAsistidos',
  'pendientes',
  'tasaAsistencia',
];

const COLUMNAS_INSCRITOS = ['nombre', 'correo', 'estado', 'fechaRegistro'];

function leerFormato(req) {
  const formato = (req.query.formato ?? 'csv').toString().toLowerCase();
  if (!['csv', 'pdf'].includes(formato)) {
    throw new HttpError(400, 'Formato no valido. Usa csv o pdf.');
  }
  return formato;
}

function enviarDescarga(res, formato, nombreBase, { titulo, resumen, columnas, filas }) {
  const fecha = new Date().toISOString().slice(0, 10);

  if (formato === 'csv') {
    const csv = generarCSV(filas, columnas);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${nombreBase}-${fecha}.csv"`);
    res.send(csv);
    return;
  }

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${nombreBase}-${fecha}.pdf"`);

  return generarPDF({ titulo, resumen, columnas, filas }).then((pdf) => res.send(pdf));
}

export async function miParticipacion(req, res) {
  const reporte = await reportePersonal(req.user.userId);

  res.json(reporte);
}

export async function global(req, res) {
  res.json(await metricasGlobales());
}

export async function globalExportado(req, res) {
  const formato = leerFormato(req);
  const datos = await metricasGlobales();

  const resumenPdf = [
    `Eventos: ${datos.resumen.totalEventos} (publicados: ${datos.resumen.eventosPublicados})`,
    `Inscripciones activas: ${datos.resumen.totalInscritos}`,
    `Asistidos: ${datos.resumen.totalAsistidos}  No asistidos: ${datos.resumen.totalNoAsistidos}  Pendientes: ${datos.resumen.totalPendientes}`,
    `Tasa de asistencia: ${datos.resumen.tasaAsistencia}%  No presentacion: ${datos.resumen.tasaNoPresentacion}%`,
  ];

  return enviarDescarga(res, formato, 'reporte-global', {
    titulo: 'Reporte global de participacion - UniEvents',
    resumen: resumenPdf,
    columnas: COLUMNAS_EVENTOS,
    filas: datos.eventos,
  });
}

export async function evento(req, res) {
  res.json(await reporteEvento(req.params.id, req.user));
}

export async function eventoExportado(req, res) {
  const formato = leerFormato(req);
  const datos = await reporteEvento(req.params.id, req.user);

  const filas = datos.inscritos.map((fila) => ({
    nombre: fila.usuario.nombre,
    correo: fila.usuario.correo,
    estado: fila.estado,
    fechaRegistro: fila.fechaRegistro
      ? new Date(fila.fechaRegistro).toISOString().slice(0, 16).replace('T', ' ')
      : '',
  }));

  const resumenPdf = [
    `Evento: ${datos.evento.titulo}`,
    `Fecha: ${datos.evento.fecha.toISOString().slice(0, 10)}  Lugar: ${datos.evento.lugar}`,
    `Inscritos: ${datos.resumen.total}  Asistieron: ${datos.resumen.asistieron}  No asistieron: ${datos.resumen.noAsistieron}  Pendientes: ${datos.resumen.pendientes}`,
  ];

  return enviarDescarga(res, formato, 'asistencia-evento', {
    titulo: `Asistencia del evento - ${datos.evento.titulo}`,
    resumen: resumenPdf,
    columnas: COLUMNAS_INSCRITOS,
    filas,
  });
}

export async function misEventos(req, res) {
  res.json(await resumenEventosPropios(req.user));
}
