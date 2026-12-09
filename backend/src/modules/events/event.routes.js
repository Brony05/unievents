import { Router } from 'express';
import { cancelar, crear, detalle, editar, listar } from './event.controller.js';
import { autenticar } from '../../middleware/auth.middleware.js';
import { requerirRol } from '../../middleware/role.middleware.js';

export const eventRouter = Router();

// El catalogo es solo para usuarios autenticados.
eventRouter.get('/', autenticar, listar);
eventRouter.get('/:id', autenticar, detalle);

// Gestion de eventos: organizador o administrador. El servicio ademas
// comprueba que el organizador sea el dueno del evento.
eventRouter.post('/', autenticar, requerirRol('ORGANIZADOR', 'ADMINISTRADOR'), crear);
eventRouter.put('/:id', autenticar, requerirRol('ORGANIZADOR', 'ADMINISTRADOR'), editar);
eventRouter.patch('/:id/cancel', autenticar, requerirRol('ORGANIZADOR', 'ADMINISTRADOR'), cancelar);
