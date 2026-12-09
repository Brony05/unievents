import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { COOKIE_NOMBRE, obtenerSecreto } from '../src/config/jwt.config.js';

const PREFIJO = 'prueba.usr04.';
const CONTRASENA = 'demo1234';
const NUEVA = 'nuevaClave99';

function cookieCon(usuario) {
  const token = jwt.sign({ userId: usuario.id, rol: usuario.rol }, obtenerSecreto(), {
    expiresIn: '1h',
  });
  return `${COOKIE_NOMBRE}=${token}`;
}

async function limpiar() {
  await prisma.usuario.deleteMany({ where: { correo: { startsWith: PREFIJO } } });
}

let alumna;
let admin;
let organizador;

beforeAll(async () => {
  await limpiar();
  const passwordHash = await bcrypt.hash(CONTRASENA, 10);

  alumna = await prisma.usuario.create({
    data: { nombre: 'Prueba Alumna', correo: `${PREFIJO}ana@correo.edu`, passwordHash, rol: 'ALUMNO' },
  });
  admin = await prisma.usuario.create({
    data: { nombre: 'Prueba Admin', correo: `${PREFIJO}admin@correo.edu`, passwordHash, rol: 'ADMINISTRADOR' },
  });
  organizador = await prisma.usuario.create({
    data: { nombre: 'Prueba Organizador', correo: `${PREFIJO}org@correo.edu`, passwordHash, rol: 'ORGANIZADOR' },
  });
});

afterAll(async () => {
  await limpiar();
  await prisma.$disconnect();
});

describe('GET /auth/profile', () => {
  test('responde 401 sin cookie', async () => {
    const respuesta = await request(app).get('/auth/profile');

    expect(respuesta.status).toBe(401);
  });

  test('devuelve el perfil sin el hash de la contrasena', async () => {
    const respuesta = await request(app).get('/auth/profile').set('Cookie', cookieCon(alumna));

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.usuario.correo).toBe(`${PREFIJO}ana@correo.edu`);
    expect(respuesta.body.usuario.rol).toBe('ALUMNO');
    expect(respuesta.body.usuario.passwordHash).toBeUndefined();
  });

  test('responde 404 si el usuario del token ya no existe', async () => {
    const fantasma = { id: 'no-existe-123', rol: 'ALUMNO' };

    const respuesta = await request(app).get('/auth/profile').set('Cookie', cookieCon(fantasma));

    expect(respuesta.status).toBe(404);
    expect(respuesta.body.error.mensaje).toBe('Usuario no encontrado.');
  });
});

describe('POST /auth/change-password', () => {
  test('responde 401 sin cookie', async () => {
    const respuesta = await request(app)
      .post('/auth/change-password')
      .send({ contrasenaActual: CONTRASENA, contrasenaNueva: NUEVA });

    expect(respuesta.status).toBe(401);
  });

  test('rechaza si la contrasena actual es incorrecta', async () => {
    const respuesta = await request(app)
      .post('/auth/change-password')
      .set('Cookie', cookieCon(alumna))
      .send({ contrasenaActual: 'incorrecta', contrasenaNueva: NUEVA });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.error.mensaje).toBe('La contrasena actual es incorrecta.');
  });

  test('rechaza una contrasena nueva corta', async () => {
    const respuesta = await request(app)
      .post('/auth/change-password')
      .set('Cookie', cookieCon(alumna))
      .send({ contrasenaActual: CONTRASENA, contrasenaNueva: 'corta' });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.error.mensaje).toBe('Datos invalidos.');
  });

  test('cambia la contrasena y el login funciona con la nueva', async () => {
    const cambio = await request(app)
      .post('/auth/change-password')
      .set('Cookie', cookieCon(alumna))
      .send({ contrasenaActual: CONTRASENA, contrasenaNueva: NUEVA });

    expect(cambio.status).toBe(200);
    expect(cambio.body.mensaje).toBe('Contrasena actualizada.');

    const loginNueva = await request(app)
      .post('/auth/login')
      .send({ correo: alumna.correo, contrasena: NUEVA });
    expect(loginNueva.status).toBe(200);

    const loginVieja = await request(app)
      .post('/auth/login')
      .send({ correo: alumna.correo, contrasena: CONTRASENA });
    expect(loginVieja.status).toBe(401);

    const guardado = await prisma.usuario.findUnique({ where: { id: alumna.id } });
    expect(await bcrypt.compare(NUEVA, guardado.passwordHash)).toBe(true);
    expect(await bcrypt.compare(CONTRASENA, guardado.passwordHash)).toBe(false);
  });
});

describe('PATCH /auth/users/:id/role', () => {
  test('responde 401 sin cookie', async () => {
    const respuesta = await request(app).patch(`/auth/users/${alumna.id}/role`).send({ rol: 'DOCENTE' });

    expect(respuesta.status).toBe(401);
  });

  test('responde 403 si quien pide no es administrador', async () => {
    const respuesta = await request(app)
      .patch(`/auth/users/${alumna.id}/role`)
      .set('Cookie', cookieCon(organizador))
      .send({ rol: 'DOCENTE' });

    expect(respuesta.status).toBe(403);
    expect(respuesta.body.error.mensaje).toBe('No tienes permiso para esta accion.');
  });

  test('un administrador cambia el rol', async () => {
    const respuesta = await request(app)
      .patch(`/auth/users/${alumna.id}/role`)
      .set('Cookie', cookieCon(admin))
      .send({ rol: 'DOCENTE' });

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.usuario.rol).toBe('DOCENTE');

    const guardado = await prisma.usuario.findUnique({ where: { id: alumna.id } });
    expect(guardado.rol).toBe('DOCENTE');
  });

  test('rechaza un rol que no existe', async () => {
    const respuesta = await request(app)
      .patch(`/auth/users/${organizador.id}/role`)
      .set('Cookie', cookieCon(admin))
      .send({ rol: 'SUPERADMIN' });

    expect(respuesta.status).toBe(400);
  });

  test('responde 404 si el usuario no existe', async () => {
    const respuesta = await request(app)
      .patch('/auth/users/no-existe-123/role')
      .set('Cookie', cookieCon(admin))
      .send({ rol: 'ALUMNO' });

    expect(respuesta.status).toBe(404);
  });
});
