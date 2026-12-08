import request from 'supertest';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { registroSchema } from '../src/modules/auth/auth.dto.js';

// Correos de prueba con un prefijo propio para poder limpiarlos.
const PREFIJO = 'prueba.usr01.';

async function limpiar() {
  await prisma.usuario.deleteMany({ where: { correo: { startsWith: PREFIJO } } });
}

beforeAll(limpiar);
afterAll(async () => {
  await limpiar();
  await prisma.$disconnect();
});

describe('registroSchema (unitarias)', () => {
  test('acepta un correo institucional y aplica minusculas', () => {
    const resultado = registroSchema.safeParse({
      nombre: 'Prueba Alumna',
      correo: 'PRUEBA.USR01.ANA@CORREO.EDU',
      contrasena: 'demo1234',
    });

    expect(resultado.success).toBe(true);
    expect(resultado.data.correo).toBe('prueba.usr01.ana@correo.edu');
  });

  test('rechaza un correo de otro dominio', () => {
    const resultado = registroSchema.safeParse({
      nombre: 'Prueba Alumna',
      correo: 'prueba.usr01.ana@gmail.com',
      contrasena: 'demo1234',
    });

    expect(resultado.success).toBe(false);
  });

  test('rechaza una contrasena corta', () => {
    const resultado = registroSchema.safeParse({
      nombre: 'Prueba Alumna',
      correo: 'prueba.usr01.ana@correo.edu',
      contrasena: 'corta',
    });

    expect(resultado.success).toBe(false);
  });

  test('rechaza el campo rol enviado por el cliente', () => {
    const resultado = registroSchema.safeParse({
      nombre: 'Prueba Alumna',
      correo: 'prueba.usr01.ana@correo.edu',
      contrasena: 'demo1234',
      rol: 'ADMINISTRADOR',
    });

    expect(resultado.success).toBe(false);
  });
});

describe('POST /auth/register (integracion)', () => {
  const datos = {
    nombre: 'Prueba Alumna',
    correo: `${PREFIJO}ana@correo.edu`,
    contrasena: 'demo1234',
  };

  test('crea el usuario como ALUMNO y no devuelve el hash', async () => {
    const respuesta = await request(app).post('/auth/register').send(datos);

    expect(respuesta.status).toBe(201);
    expect(respuesta.body.usuario.correo).toBe(datos.correo);
    expect(respuesta.body.usuario.rol).toBe('ALUMNO');
    expect(respuesta.body.usuario.passwordHash).toBeUndefined();

    const guardado = await prisma.usuario.findUnique({ where: { correo: datos.correo } });
    expect(guardado.rol).toBe('ALUMNO');
    expect(guardado.passwordHash).not.toBe(datos.contrasena);
    expect(guardado.passwordHash.length).toBeGreaterThan(20);
  });

  test('responde 400 si el correo ya existe', async () => {
    const respuesta = await request(app).post('/auth/register').send(datos);

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.error.mensaje).toBe('El correo ya esta registrado.');
  });

  test('responde 400 si el dominio no es institucional', async () => {
    const respuesta = await request(app)
      .post('/auth/register')
      .send({ ...datos, correo: `${PREFIJO}otro@gmail.com` });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.error.mensaje).toBe('Datos invalidos.');
  });

  test('responde 400 si el cliente intenta enviar rol', async () => {
    const respuesta = await request(app)
      .post('/auth/register')
      .send({ ...datos, correo: `${PREFIJO}rol@correo.edu`, rol: 'ADMINISTRADOR' });

    expect(respuesta.status).toBe(400);
  });
});
