import { Router } from 'express';
import { cancelar, crear } from './inscription.controller.js';
import { autenticar } from '../../middleware/auth.middleware.js';

export const inscriptionRouter = Router();

// Cualquier usuario autenticado puede inscribirse.
inscriptionRouter.post('/', autenticar, crear);

// Solo el dueno de la inscripcion puede cancelarla.
inscriptionRouter.post('/:id/cancel', autenticar, cancelar);
