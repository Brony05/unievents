import { Router } from 'express';
import { registrar } from './auth.controller.js';

export const authRouter = Router();

authRouter.post('/register', registrar);
