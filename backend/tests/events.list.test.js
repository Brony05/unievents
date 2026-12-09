import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { COOKIE_NOMBRE, obtenerSecreto } from '../src/config/jwt.config.js';

const LUGAR = 'Sala PruebaEVT01';
const PREFIJO = 'prueba.evt01.';

function cookieCon(userId, rol) {
  const token = jwt.sign({ userId, rol }, obtenerSecreto(), { expiresIn: '1h' });
  return `${COOKIE_NOMBRE}=${token}`;
}

let organizador;
let publicadoA;
let publicadoB;

beforeAll(async () => {
  await prisma.evento.deleteMany({ where: { lugar: { startsWith: LUGAR } } });
  await prisma.usuario.deleteMany({ where: { correo: { startsWith: PREFIJO } } });

  organizador = await prisma.usuario.create({
    data: {
      nombre: 'Prueba Organizador EVT',
      correo: `${PREFIJO}org@correo.edu`,
      passwordHash: await bcrypt.hash('demo1234', 10),
      rol: 'ORGANIZADOR',
    },
  });

  const base = { descripcion: 'Evento de prueba', cupo: 10, organizadorId: organizador.id };

  publicadoA = await prisma.evento.create({
    data: {
      ...base,
      titulo: 'Prueba EVT Académico',
      tipo: 'ACADEMICO',
      fecha: new Date('2030-01-10T00:00:00.000Z'),
      horaInicio: '08:00',
      horaFin: '10:00',
      lugar: `${LUGAR} A`,
      estado: 'PUBLICADO',
    },
  });

  publicadoB = await prisma.evento.create({
    data: {
      ...base,
      titulo: 'Prueba EVT Deportivo',
      tipo: 'DEPORTIVO',
      fecha: new Date('2030-02-11T00:00:00.000Z'),
      horaInicio: '14:00',
      horaFin: '16:00',
      lugar: `${LUGAR} B`,
      estado: 'PUBLICADO',
    },
  });

  await prisma.evento.create({
    data: {
      ...base,
      titulo: 'Prueba EVT Borrador',
      tipo: 'CULTURAL',
      fecha: new Date('2030-03-12T00:00:00.000Z'),
      horaInicio: '18:00',
      horaFin: '20:00',
      lugar: `${LUGAR} C`,
      estado: 'BORRADOR',
    },
  });

  await prisma.evento.create({
    data: {
      ...base,
      titulo: 'Prueba EVT Cancelado',
      tipo: 'TECNOLOGIA',
      fecha: new Date('2030-04-13T00:00:00.000Z'),
      horaInicio: '09:00',
      horaFin: '11:00',
      lugar: `${LUGAR} D`,
      estado: 'CANCELADO',
    },
  });
});

afterAll(async () => {
  await prisma.evento.deleteMany({ where: { lugar: { startsWith: LUGAR } } });
  await prisma.usuario.deleteMany({ where: { correo: { startsWith: PREFIJO } } });
  await prisma.$disconnect();
});

describe('GET /events', () => {
  test('responde 401 sin sesion', async () => {
    const respuesta = await request(app).get('/events');

    expect(respuesta.status).toBe(401);
  });

  test('devuelve solo eventos publicados por defecto', async () => {
    const respuesta = await request(app)
      .get('/events')
      .query({ lugar: LUGAR })
      .set('Cookie', cookieCon('usuario-1', 'ALUMNO'));

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.eventos).toHaveLength(2);
    const titulos = respuesta.body.eventos.map((evento) => evento.titulo);
    expect(titulos).toEqual(['Prueba EVT Académico', 'Prueba EVT Deportivo']);
    expect(respuesta.body.eventos[0].estado).toBe('PUBLICADO');
    expect(respuesta.body.eventos[0].inscritos).toBe(0);
  });

  test('filtra por tipo', async () => {
    const respuesta = await request(app)
      .get('/events')
      .query({ lugar: LUGAR, tipo: 'DEPORTIVO' })
      .set('Cookie', cookieCon('usuario-1', 'ALUMNO'));

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.eventos).toHaveLength(1);
    expect(respuesta.body.eventos[0].id).toBe(publicadoB.id);
  });

  test('filtra por fecha', async () => {
    const respuesta = await request(app)
      .get('/events')
      .query({ lugar: LUGAR, fecha: '2030-01-10' })
      .set('Cookie', cookieCon('usuario-1', 'ALUMNO'));

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.eventos).toHaveLength(1);
    expect(respuesta.body.eventos[0].id).toBe(publicadoA.id);
  });

  test('filtra por lugar sin distinguir mayusculas', async () => {
    const respuesta = await request(app)
      .get('/events')
      .query({ lugar: `${LUGAR.toLowerCase()} b` })
      .set('Cookie', cookieCon('usuario-1', 'ALUMNO'));

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.eventos).toHaveLength(1);
    expect(respuesta.body.eventos[0].id).toBe(publicadoB.id);
  });

  test('un alumno no puede pedir eventos en borrador', async () => {
    const respuesta = await request(app)
      .get('/events')
      .query({ lugar: LUGAR, estado: 'BORRADOR' })
      .set('Cookie', cookieCon('usuario-1', 'ALUMNO'));

    expect(respuesta.status).toBe(403);
  });

  test('un administrador puede ver eventos en borrador', async () => {
    const respuesta = await request(app)
      .get('/events')
      .query({ lugar: LUGAR, estado: 'BORRADOR' })
      .set('Cookie', cookieCon('admin-1', 'ADMINISTRADOR'));

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.eventos).toHaveLength(1);
    expect(respuesta.body.eventos[0].titulo).toBe('Prueba EVT Borrador');
  });

  test('rechaza un tipo que no existe', async () => {
    const respuesta = await request(app)
      .get('/events')
      .query({ tipo: 'MUSICAL' })
      .set('Cookie', cookieCon('usuario-1', 'ALUMNO'));

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.error.mensaje).toBe('Datos invalidos.');
  });

  test('rechaza una fecha con formato incorrecto', async () => {
    const respuesta = await request(app)
      .get('/events')
      .query({ fecha: '10-01-2030' })
      .set('Cookie', cookieCon('usuario-1', 'ALUMNO'));

    expect(respuesta.status).toBe(400);
  });
});

describe('GET /events/:id', () => {
  test('responde 401 sin sesion', async () => {
    const respuesta = await request(app).get(`/events/${publicadoA.id}`);

    expect(respuesta.status).toBe(401);
  });

  test('devuelve el detalle del evento', async () => {
    const respuesta = await request(app)
      .get(`/events/${publicadoA.id}`)
      .set('Cookie', cookieCon('usuario-1', 'ALUMNO'));

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.evento.id).toBe(publicadoA.id);
    expect(respuesta.body.evento.organizador.correo).toBe(`${PREFIJO}org@correo.edu`);
    expect(respuesta.body.evento.inscritos).toBe(0);
    expect(respuesta.body.evento.cupo).toBe(10);
  });

  test('responde 404 si el evento no existe', async () => {
    const respuesta = await request(app)
      .get('/events/no-existe-999')
      .set('Cookie', cookieCon('usuario-1', 'ALUMNO'));

    expect(respuesta.status).toBe(404);
    expect(respuesta.body.error.mensaje).toBe('Evento no encontrado.');
  });
});
