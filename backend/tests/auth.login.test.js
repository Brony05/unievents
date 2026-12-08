import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { iniciarSesion, validarCredenciales } from '../src/modules/auth/auth.service.js';
import { COOKIE_NOMBRE, crearOpcionesCookie, obtenerSecreto } from '../src/config/jwt.config.js';

const PREFIJO = 'prueba.usr02.';
const CONTRASENA = 'demo1234';

const usuarios = [
  { correo: `${PREFIJO}ana@correo.edu`, nombre: 'Prueba Alumna', rol: 'ALUMNO', activo: true },
  { correo: `${PREFIJO}inactiva@correo.edu`, nombre: 'Prueba Inactiva', rol: 'ALUMNO', activo: false },
];

async function limpiar() {
  await prisma.usuario.deleteMany({ where: { correo: { startsWith: PREFIJO } } });
}

beforeAll(async () => {
  await limpiar();
  const passwordHash = await bcrypt.hash(CONTRASENA, 10);
  for (const usuario of usuarios) {
    await prisma.usuario.create({ data: { ...usuario, passwordHash } });
  }
});

afterAll(async () => {
  await limpiar();
  await prisma.$disconnect();
});

describe('validarCredenciales (unitarias)', () => {
  test('acepta la contrasena correcta y no devuelve el hash', async () => {
    const usuario = await validarCredenciales({
      correo: `${PREFIJO}ana@correo.edu`,
      contrasena: CONTRASENA,
    });

    expect(usuario.rol).toBe('ALUMNO');
    expect(usuario.passwordHash).toBeUndefined();
  });

  test('rechaza la contrasena incorrecta con 401', async () => {
    await expect(
      validarCredenciales({ correo: `${PREFIJO}ana@correo.edu`, contrasena: 'incorrecta' })
    ).rejects.toMatchObject({ status: 401 });

    expect(true).toBe(true);
  });

  test('rechaza un correo que no existe con 401', async () => {
    await expect(
      validarCredenciales({ correo: `${PREFIJO}nadie@correo.edu`, contrasena: CONTRASENA })
    ).rejects.toMatchObject({ status: 401 });
  });

  test('rechaza una cuenta desactivada con 403', async () => {
    await expect(
      validarCredenciales({ correo: `${PREFIJO}inactiva@correo.edu`, contrasena: CONTRASENA })
    ).rejects.toMatchObject({ status: 403 });
  });

  test('iniciarSesion firma un JWT con userId y rol', async () => {
    const { usuario, token } = await iniciarSesion({
      correo: `${PREFIJO}ana@correo.edu`,
      contrasena: CONTRASENA,
    });

    const contenido = jwt.verify(token, obtenerSecreto());
    expect(contenido.userId).toBe(usuario.id);
    expect(contenido.rol).toBe('ALUMNO');
    expect(contenido.exp).toBeGreaterThan(contenido.iat);
  });
});

describe('crearOpcionesCookie (unitarias)', () => {
  const entornoOriginal = process.env.NODE_ENV;

  afterEach(() => {
    process.env.NODE_ENV = entornoOriginal;
  });

  test('en desarrollo: httpOnly y SameSite=strict, sin secure', () => {
    process.env.NODE_ENV = 'development';
    const opciones = crearOpcionesCookie();

    expect(opciones.httpOnly).toBe(true);
    expect(opciones.sameSite).toBe('strict');
    expect(opciones.secure).toBe(false);
    expect(opciones.path).toBe('/');
  });

  test('en produccion: secure activo', () => {
    process.env.NODE_ENV = 'production';
    const opciones = crearOpcionesCookie();

    expect(opciones.secure).toBe(true);
    expect(opciones.httpOnly).toBe(true);
  });
});

describe('POST /auth/login (integracion)', () => {
  test('responde 200, deja la cookie httpOnly y no expone el token en el cuerpo', async () => {
    const respuesta = await request(app)
      .post('/auth/login')
      .send({ correo: `${PREFIJO}ana@correo.edu`, contrasena: CONTRASENA });

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.usuario.rol).toBe('ALUMNO');
    expect(respuesta.body.usuario.passwordHash).toBeUndefined();
    expect(respuesta.body.token).toBeUndefined();

    const cookies = respuesta.headers['set-cookie'];
    expect(cookies).toHaveLength(1);
    const cookie = cookies[0];

    expect(cookie.startsWith(`${COOKIE_NOMBRE}=`)).toBe(true);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Strict/i);
    expect(cookie).toMatch(/Path=\//i);
    // En pruebas NODE_ENV no es production, asi que no debe llevar Secure.
    expect(cookie).not.toMatch(/Secure/i);
  });

  test('responde 401 con contrasena incorrecta y no deja cookie', async () => {
    const respuesta = await request(app)
      .post('/auth/login')
      .send({ correo: `${PREFIJO}ana@correo.edu`, contrasena: 'incorrecta' });

    expect(respuesta.status).toBe(401);
    expect(respuesta.body.error.mensaje).toBe('Correo o contrasena incorrectos.');
    expect(respuesta.headers['set-cookie']).toBeUndefined();
  });

  test('responde 401 con correo inexistente', async () => {
    const respuesta = await request(app)
      .post('/auth/login')
      .send({ correo: `${PREFIJO}nadie@correo.edu`, contrasena: CONTRASENA });

    expect(respuesta.status).toBe(401);
  });

  test('responde 400 si faltan datos', async () => {
    const respuesta = await request(app).post('/auth/login').send({ correo: 'no-es-correo' });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.error.mensaje).toBe('Datos invalidos.');
  });
});
