import { Router } from 'express';
import { login, registrar } from './auth.controller.js';

export const authRouter = Router();

authRouter.post('/register', registrar);
authRouter.post('/login', login);
