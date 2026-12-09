import express from 'express';
import cookieParser from 'cookie-parser';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { app, manejarErrores } from '../src/app.js';
import { autenticar } from '../src/middleware/auth.middleware.js';
import { requerirRol } from '../src/middleware/role.middleware.js';
import { COOKIE_NOMBRE, obtenerSecreto } from '../src/config/jwt.config.js';

function firmar(userId, rol, opciones = {}) {
  return jwt.sign({ userId, rol }, obtenerSecreto(), { expiresIn: '1h', ...opciones });
}

function cookieCon(token) {
  return `${COOKIE_NOMBRE}=${token}`;
}

// App minima para probar los middlewares sin depender de los modulos de negocio.
const appPrueba = express();
appPrueba.use(cookieParser());
appPrueba.get('/protegida', autenticar, (req, res) => res.json({ user: req.user }));
appPrueba.get('/solo-admin', autenticar, requerirRol('ADMINISTRADOR'), (req, res) =>
  res.json({ ok: true })
);
appPrueba.get(
  '/organizador-o-admin',
  autenticar,
  requerirRol('ORGANIZADOR', 'ADMINISTRADOR'),
  (req, res) => res.json({ ok: true })
);
appPrueba.use(manejarErrores);

describe('autenticar', () => {
  test('responde 401 sin cookie', async () => {
    const respuesta = await request(appPrueba).get('/protegida');

    expect(respuesta.status).toBe(401);
    expect(respuesta.body.error.mensaje).toBe('No autenticado.');
  });

  test('responde 401 con un token invalido', async () => {
    const respuesta = await request(appPrueba)
      .get('/protegida')
      .set('Cookie', cookieCon('esto.no.es.un.jwt'));

    expect(respuesta.status).toBe(401);
    expect(respuesta.body.error.mensaje).toBe('Sesion invalida o expirada.');
  });

  test('responde 401 con un token expirado', async () => {
    const vencido = firmar('usuario-1', 'ALUMNO', { expiresIn: -10 });

    const respuesta = await request(appPrueba)
      .get('/protegida')
      .set('Cookie', cookieCon(vencido));

    expect(respuesta.status).toBe(401);
    expect(respuesta.body.error.mensaje).toBe('Sesion invalida o expirada.');
  });

  test('responde 401 si el token no trae userId o rol', async () => {
    const sinRol = jwt.sign({ userId: 'usuario-1' }, obtenerSecreto(), { expiresIn: '1h' });

    const respuesta = await request(appPrueba)
      .get('/protegida')
      .set('Cookie', cookieCon(sinRol));

    expect(respuesta.status).toBe(401);
  });

  test('deja userId y rol en req.user', async () => {
    const token = firmar('usuario-42', 'DOCENTE');

    const respuesta = await request(appPrueba)
      .get('/protegida')
      .set('Cookie', cookieCon(token));

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.user).toEqual({ userId: 'usuario-42', rol: 'DOCENTE' });
  });
});

describe('requerirRol', () => {
  test('responde 401 si no hay usuario en la peticion', async () => {
    const respuesta = await request(appPrueba).get('/solo-admin');

    expect(respuesta.status).toBe(401);
  });

  test('responde 403 con rol insuficiente', async () => {
    const token = firmar('usuario-1', 'ALUMNO');

    const respuesta = await request(appPrueba)
      .get('/solo-admin')
      .set('Cookie', cookieCon(token));

    expect(respuesta.status).toBe(403);
    expect(respuesta.body.error.mensaje).toBe('No tienes permiso para esta accion.');
  });

  test('permite el rol administrador', async () => {
    const token = firmar('admin-1', 'ADMINISTRADOR');

    const respuesta = await request(appPrueba)
      .get('/solo-admin')
      .set('Cookie', cookieCon(token));

    expect(respuesta.status).toBe(200);
  });

  test('acepta cualquiera de los roles permitidos', async () => {
    for (const rol of ['ORGANIZADOR', 'ADMINISTRADOR']) {
      const respuesta = await request(appPrueba)
        .get('/organizador-o-admin')
        .set('Cookie', cookieCon(firmar('usuario-2', rol)));

      expect(respuesta.status).toBe(200);
    }

    const respuesta = await request(appPrueba)
      .get('/organizador-o-admin')
      .set('Cookie', cookieCon(firmar('usuario-3', 'DOCENTE')));

    expect(respuesta.status).toBe(403);
  });

  test('mapea los cuatro roles del sistema', async () => {
    for (const rol of ['ALUMNO', 'DOCENTE', 'ORGANIZADOR', 'ADMINISTRADOR']) {
      const appRol = express();
      appRol.use(cookieParser());
      appRol.get('/ruta', autenticar, requerirRol(rol), (req, res) => res.json({ ok: true }));
      appRol.use(manejarErrores);

      const respuesta = await request(appRol)
        .get('/ruta')
        .set('Cookie', cookieCon(firmar('usuario-4', rol)));

      expect(respuesta.status).toBe(200);
    }
  });

  test('lanza error al configurar un rol desconocido', () => {
    expect(() => requerirRol('SUPERADMIN')).toThrow('Rol desconocido: SUPERADMIN');
  });
});

describe('GET /auth/session (integracion con la app real)', () => {
  test('responde 401 sin cookie', async () => {
    const respuesta = await request(app).get('/auth/session');

    expect(respuesta.status).toBe(401);
    expect(respuesta.body.error.mensaje).toBe('No autenticado.');
  });

  test('responde 200 con cookie valida', async () => {
    const respuesta = await request(app)
      .get('/auth/session')
      .set('Cookie', cookieCon(firmar('usuario-7', 'ORGANIZADOR')));

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.sesion).toEqual({ userId: 'usuario-7', rol: 'ORGANIZADOR' });
  });
});
