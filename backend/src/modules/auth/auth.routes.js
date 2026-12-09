import { Router } from 'express';
import {
  cambiarMiContrasena,
  cambiarRolDeUsuario,
  login,
  perfil,
  registrar,
} from './auth.controller.js';
import { autenticar } from '../../middleware/auth.middleware.js';
import { requerirRol } from '../../middleware/role.middleware.js';

export const authRouter = Router();

authRouter.post('/register', registrar);
authRouter.post('/login', login);

// Ruta protegida minima: devuelve lo que el middleware leyo del JWT.
authRouter.get('/session', autenticar, (req, res) => {
  res.json({ sesion: req.user });
});

authRouter.get('/profile', autenticar, perfil);
authRouter.post('/change-password', autenticar, cambiarMiContrasena);

// Solo un administrador puede cambiar el rol de otro usuario.
authRouter.patch('/users/:id/role', autenticar, requerirRol('ADMINISTRADOR'), cambiarRolDeUsuario);
