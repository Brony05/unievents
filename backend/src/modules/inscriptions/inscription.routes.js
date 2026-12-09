import { Router } from 'express';
import { crear } from './inscription.controller.js';
import { autenticar } from '../../middleware/auth.middleware.js';

export const inscriptionRouter = Router();

// Cualquier usuario autenticado puede inscribirse.
inscriptionRouter.post('/', autenticar, crear);
