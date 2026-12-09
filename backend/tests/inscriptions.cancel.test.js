import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { COOKIE_NOMBRE, obtenerSecreto } from '../src/config/jwt.config.js';

const LUGAR = 'Sala PruebaINSC02';
const PREFIJO = 'prueba.insc02.';

function cookieCon(usuario) {
  const token = jwt.sign({ userId: usuario.id, rol: usuario.rol }, obtenerSecreto(), {
    expiresIn: '1h',
  });
  return `${COOKIE_NOMBRE}=${token}`;
}

let organizador;
let alumnoUno;
let alumnoDos;
let evento;

beforeAll(async () => {
  await prisma.evento.deleteMany({ where: { lugar: { startsWith: LUGAR } } });
  await prisma.usuario.deleteMany({ where: { correo: { startsWith: PREFIJO } } });

  const passwordHash = await bcrypt.hash('demo1234', 10);

  organizador = await prisma.usuario.create({
    data: { nombre: 'Prueba Org INSC02', correo: `${PREFIJO}org@correo.edu`, passwordHash, rol: 'ORGANIZADOR' },
  });
  alumnoUno = await prisma.usuario.create({
    data: { nombre: 'Prueba Alumno Uno', correo: `${PREFIJO}uno@correo.edu`, passwordHash, rol: 'ALUMNO' },
  });
  alumnoDos = await prisma.usuario.create({
    data: { nombre: 'Prueba Alumno Dos', correo: `${PREFIJO}dos@correo.edu`, passwordHash, rol: 'ALUMNO' },
  });

  evento = await prisma.evento.create({
    data: {
      titulo: 'Evento de prueba INSC-02',
      descripcion: 'Descripcion de prueba con mas de diez caracteres.',
      tipo: 'ACADEMICO',
      fecha: new Date('2032-03-10T00:00:00.000Z'),
      horaInicio: '09:00',
      horaFin: '11:00',
      lugar: LUGAR,
      cupo: 1,
      estado: 'PUBLICADO',
      organizadorId: organizador.id,
    },
  });
});

afterAll(async () => {
  await prisma.evento.deleteMany({ where: { lugar: { startsWith: LUGAR } } });
  await prisma.usuario.deleteMany({ where: { correo: { startsWith: PREFIJO } } });
  await prisma.$disconnect();
});

async function inscribir(usuario) {
  const respuesta = await request(app)
    .post('/inscriptions')
    .set('Cookie', cookieCon(usuario))
    .send({ eventoId: evento.id });

  return respuesta;
}

describe('POST /inscriptions/:id/cancel', () => {
  let inscripcion;

  beforeAll(async () => {
    const respuesta = await inscribir(alumnoUno);
    expect(respuesta.status).toBe(201);
    inscripcion = respuesta.body.inscripcion;
  });

  test('responde 401 sin sesion', async () => {
    const respuesta = await request(app).post(`/inscriptions/${inscripcion.id}/cancel`);

    expect(respuesta.status).toBe(401);
  });

  test('responde 404 si la inscripcion no existe', async () => {
    const respuesta = await request(app)
      .post('/inscriptions/no-existe-999/cancel')
      .set('Cookie', cookieCon(alumnoUno));

    expect(respuesta.status).toBe(404);
    expect(respuesta.body.error.mensaje).toBe('Inscripcion no encontrada.');
  });

  test('responde 403 al intentar cancelar una inscripcion ajena', async () => {
    const respuesta = await request(app)
      .post(`/inscriptions/${inscripcion.id}/cancel`)
      .set('Cookie', cookieCon(alumnoDos));

    expect(respuesta.status).toBe(403);
    expect(respuesta.body.error.mensaje).toBe('Solo puedes cancelar tus propias inscripciones.');

    const guardada = await prisma.inscripcion.findUnique({ where: { id: inscripcion.id } });
    expect(guardada.estado).toBe('ACTIVA');
  });

  test('el dueno cancela y el cupo queda libre', async () => {
    const respuesta = await request(app)
      .post(`/inscriptions/${inscripcion.id}/cancel`)
      .set('Cookie', cookieCon(alumnoUno));

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.inscripcion.estado).toBe('CANCELADA');

    const guardada = await prisma.inscripcion.findUnique({ where: { id: inscripcion.id } });
    expect(guardada.estado).toBe('CANCELADA');

    // Con el cupo liberado, otro usuario puede inscribirse.
    const otra = await inscribir(alumnoDos);
    expect(otra.status).toBe(201);
    expect(otra.body.inscripcion.usuario.id).toBe(alumnoDos.id);
  });

  test('rechaza cancelar dos veces la misma inscripcion', async () => {
    const respuesta = await request(app)
      .post(`/inscriptions/${inscripcion.id}/cancel`)
      .set('Cookie', cookieCon(alumnoUno));

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.error.mensaje).toBe('La inscripcion ya esta cancelada.');
  });

  test('el usuario puede volver a inscribirse despues de cancelar', async () => {
    // El evento tiene cupo 1 y ahora lo ocupa alumnoDos. Se libera para la prueba.
    await prisma.inscripcion.updateMany({
      where: { eventoId: evento.id, usuarioId: alumnoDos.id, estado: 'ACTIVA' },
      data: { estado: 'CANCELADA' },
    });

    const respuesta = await inscribir(alumnoUno);

    expect(respuesta.status).toBe(201);
    expect(respuesta.body.inscripcion.estado).toBe('ACTIVA');
    expect(respuesta.body.inscripcion.id).toBe(inscripcion.id);
  });
});
