import { Router } from 'express';
import { detalle, listar } from './event.controller.js';
import { autenticar } from '../../middleware/auth.middleware.js';

export const eventRouter = Router();

// El catalogo es solo para usuarios autenticados.
eventRouter.get('/', autenticar, listar);
eventRouter.get('/:id', autenticar, detalle);
