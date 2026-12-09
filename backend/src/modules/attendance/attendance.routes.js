import { Router } from 'express';
import { marcar } from './attendance.controller.js';
import { autenticar } from '../../middleware/auth.middleware.js';
import { requerirRol } from '../../middleware/role.middleware.js';

export const attendanceRouter = Router();

// El servicio ademas comprueba que el organizador sea el dueno del evento.
attendanceRouter.patch(
  '/:inscriptionId',
  autenticar,
  requerirRol('ORGANIZADOR', 'ADMINISTRADOR'),
  marcar
);
