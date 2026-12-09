import { Router } from 'express';
import { login, registrar } from './auth.controller.js';
import { autenticar } from '../../middleware/auth.middleware.js';

export const authRouter = Router();

authRouter.post('/register', registrar);
authRouter.post('/login', login);

// Ruta protegida minima: devuelve lo que el middleware leyo del JWT.
// USR-04 agregara GET /auth/profile con los datos completos.
authRouter.get('/session', autenticar, (req, res) => {
  res.json({ sesion: req.user });
});
