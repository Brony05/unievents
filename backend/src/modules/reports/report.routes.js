import { Router } from 'express';
import {
  evento,
  eventoExportado,
  global,
  globalExportado,
  miParticipacion,
  misEventos,
} from './report.controller.js';
import { autenticar } from '../../middleware/auth.middleware.js';
import { requerirRol } from '../../middleware/role.middleware.js';

export const reportRouter = Router();

// Cada usuario ve solo su propio historial: el id sale del JWT.
reportRouter.get('/my-participation', autenticar, miParticipacion);

// Metricas globales y su exportacion: solo administrador.
reportRouter.get('/global', autenticar, requerirRol('ADMINISTRADOR'), global);
reportRouter.get('/global/export', autenticar, requerirRol('ADMINISTRADOR'), globalExportado);

// Reporte de un evento: organizador dueno o administrador.
reportRouter.get('/events/:id', autenticar, requerirRol('ORGANIZADOR', 'ADMINISTRADOR'), evento);
reportRouter.get(
  '/events/:id/export',
  autenticar,
  requerirRol('ORGANIZADOR', 'ADMINISTRADOR'),
  eventoExportado
);

// Resumen de los eventos propios del organizador (el admin ve todos).
reportRouter.get('/my-events', autenticar, requerirRol('ORGANIZADOR', 'ADMINISTRADOR'), misEventos);
