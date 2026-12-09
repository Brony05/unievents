import { Router } from 'express';
import { miParticipacion } from './report.controller.js';
import { autenticar } from '../../middleware/auth.middleware.js';

export const reportRouter = Router();

// Cada usuario ve solo su propio historial: el id sale del JWT.
reportRouter.get('/my-participation', autenticar, miParticipacion);
