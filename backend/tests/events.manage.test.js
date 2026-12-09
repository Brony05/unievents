import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { COOKIE_NOMBRE, obtenerSecreto } from '../src/config/jwt.config.js';

const LUGAR = 'Auditorio PruebaEVT02';
const PREFIJO = 'prueba.evt02.';

function cookieCon(userId, rol) {
  const token = jwt.sign({ userId, rol }, obtenerSecreto(), { expiresIn: '1h' });
  return `${COOKIE_NOMBRE}=${token}`;
}

const datosValidos = {
  titulo: 'Evento de prueba EVT-02',
  descripcion: 'Descripcion de prueba con mas de diez caracteres.',
  tipo: 'ACADEMICO',
  fecha: '2031-05-01',
  horaInicio: '09:00',
  horaFin: '11:00',
  lugar: LUGAR,
  cupo: 20,
};

let organizador;
let otroOrganizador;
let alumno;
let admin;

beforeAll(async () => {
  await prisma.evento.deleteMany({ where: { lugar: { startsWith: LUGAR } } });
  await prisma.usuario.deleteMany({ where: { correo: { startsWith: PREFIJO } } });

  const passwordHash = await bcrypt.hash('demo1234', 10);

  organizador = await prisma.usuario.create({
    data: { nombre: 'Prueba Org EVT02', correo: `${PREFIJO}org@correo.edu`, passwordHash, rol: 'ORGANIZADOR' },
  });
  otroOrganizador = await prisma.usuario.create({
    data: { nombre: 'Prueba Otro Org', correo: `${PREFIJO}org2@correo.edu`, passwordHash, rol: 'ORGANIZADOR' },
  });
  alumno = await prisma.usuario.create({
    data: { nombre: 'Prueba Alumno EVT02', correo: `${PREFIJO}alumno@correo.edu`, passwordHash, rol: 'ALUMNO' },
  });
  admin = await prisma.usuario.create({
    data: { nombre: 'Prueba Admin EVT02', correo: `${PREFIJO}admin@correo.edu`, passwordHash, rol: 'ADMINISTRADOR' },
  });
});

afterAll(async () => {
  await prisma.evento.deleteMany({ where: { lugar: { startsWith: LUGAR } } });
  await prisma.usuario.deleteMany({ where: { correo: { startsWith: PREFIJO } } });
  await prisma.$disconnect();
});

describe('POST /events', () => {
  test('responde 401 sin sesion', async () => {
    const respuesta = await request(app).post('/events').send(datosValidos);

    expect(respuesta.status).toBe(401);
  });

  test('un alumno no puede crear eventos', async () => {
    const respuesta = await request(app)
      .post('/events')
      .set('Cookie', cookieCon(alumno.id, 'ALUMNO'))
      .send(datosValidos);

    expect(respuesta.status).toBe(403);
  });

  test('un organizador crea el evento en BORRADOR por defecto', async () => {
    const respuesta = await request(app)
      .post('/events')
      .set('Cookie', cookieCon(organizador.id, 'ORGANIZADOR'))
      .send(datosValidos);

    expect(respuesta.status).toBe(201);
    expect(respuesta.body.evento.estado).toBe('BORRADOR');
    expect(respuesta.body.evento.organizador.id).toBe(organizador.id);
    expect(respuesta.body.evento.cupo).toBe(20);
    expect(respuesta.body.evento.inscritos).toBe(0);
  });

  test('un administrador puede crear y publicar', async () => {
    const respuesta = await request(app)
      .post('/events')
      .set('Cookie', cookieCon(admin.id, 'ADMINISTRADOR'))
      .send({ ...datosValidos, titulo: 'Evento admin EVT-02', estado: 'PUBLICADO' });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body.evento.estado).toBe('PUBLICADO');
  });

  test('rechaza datos invalidos', async () => {
    const sinTitulo = await request(app)
      .post('/events')
      .set('Cookie', cookieCon(organizador.id, 'ORGANIZADOR'))
      .send({ ...datosValidos, titulo: 'ab' });

    expect(sinTitulo.status).toBe(400);

    const cupoCero = await request(app)
      .post('/events')
      .set('Cookie', cookieCon(organizador.id, 'ORGANIZADOR'))
      .send({ ...datosValidos, cupo: 0 });

    expect(cupoCero.status).toBe(400);

    const horasAlReves = await request(app)
      .post('/events')
      .set('Cookie', cookieCon(organizador.id, 'ORGANIZADOR'))
      .send({ ...datosValidos, horaInicio: '12:00', horaFin: '10:00' });

    expect(horasAlReves.status).toBe(400);

    const estadoInvalido = await request(app)
      .post('/events')
      .set('Cookie', cookieCon(organizador.id, 'ORGANIZADOR'))
      .send({ ...datosValidos, estado: 'CANCELADO' });

    expect(estadoInvalido.status).toBe(400);
  });
});

describe('PUT /events/:id', () => {
  let evento;

  beforeAll(async () => {
    evento = await prisma.evento.create({
      data: {
        titulo: 'Evento para editar',
        descripcion: 'Descripcion de prueba con mas de diez caracteres.',
        tipo: 'CULTURAL',
        fecha: new Date('2031-06-01T00:00:00.000Z'),
        horaInicio: '10:00',
        horaFin: '12:00',
        lugar: `${LUGAR} Edicion`,
        cupo: 15,
        organizadorId: organizador.id,
      },
    });
  });

  test('otro organizador no puede editar', async () => {
    const respuesta = await request(app)
      .put(`/events/${evento.id}`)
      .set('Cookie', cookieCon(otroOrganizador.id, 'ORGANIZADOR'))
      .send({ titulo: 'Intento ajeno' });

    expect(respuesta.status).toBe(403);
  });

  test('el organizador dueno edita campos permitidos', async () => {
    const respuesta = await request(app)
      .put(`/events/${evento.id}`)
      .set('Cookie', cookieCon(organizador.id, 'ORGANIZADOR'))
      .send({ titulo: 'Evento editado', cupo: 30 });

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.evento.titulo).toBe('Evento editado');
    expect(respuesta.body.evento.cupo).toBe(30);
  });

  test('un administrador puede editar cualquier evento', async () => {
    const respuesta = await request(app)
      .put(`/events/${evento.id}`)
      .set('Cookie', cookieCon(admin.id, 'ADMINISTRADOR'))
      .send({ descripcion: 'Descripcion cambiada por el administrador.' });

    expect(respuesta.status).toBe(200);
  });

  test('rechaza cambiar fecha, cupo o lugar si hay inscripciones activas', async () => {
    await prisma.inscripcion.create({
      data: { eventoId: evento.id, usuarioId: alumno.id, estado: 'ACTIVA' },
    });

    const cambioFecha = await request(app)
      .put(`/events/${evento.id}`)
      .set('Cookie', cookieCon(organizador.id, 'ORGANIZADOR'))
      .send({ fecha: '2031-07-01' });
    expect(cambioFecha.status).toBe(400);
    expect(cambioFecha.body.error.detalles).toEqual({ inscripcionesActivas: 1 });

    const cambioCupo = await request(app)
      .put(`/events/${evento.id}`)
      .set('Cookie', cookieCon(organizador.id, 'ORGANIZADOR'))
      .send({ cupo: 50 });
    expect(cambioCupo.status).toBe(400);

    const cambioLugar = await request(app)
      .put(`/events/${evento.id}`)
      .set('Cookie', cookieCon(organizador.id, 'ORGANIZADOR'))
      .send({ lugar: 'Otro lugar' });
    expect(cambioLugar.status).toBe(400);

    // Un campo no critico si se puede editar.
    const cambioTitulo = await request(app)
      .put(`/events/${evento.id}`)
      .set('Cookie', cookieCon(organizador.id, 'ORGANIZADOR'))
      .send({ titulo: 'Titulo con inscripciones' });
    expect(cambioTitulo.status).toBe(200);
  });

  test('responde 404 si el evento no existe', async () => {
    const respuesta = await request(app)
      .put('/events/no-existe-999')
      .set('Cookie', cookieCon(organizador.id, 'ORGANIZADOR'))
      .send({ titulo: 'Nada' });

    expect(respuesta.status).toBe(404);
  });

  test('rechaza el cambio de estado por esta ruta', async () => {
    const respuesta = await request(app)
      .put(`/events/${evento.id}`)
      .set('Cookie', cookieCon(organizador.id, 'ORGANIZADOR'))
      .send({ estado: 'PUBLICADO' });

    expect(respuesta.status).toBe(400);
  });
});

describe('PATCH /events/:id/cancel', () => {
  let evento;

  beforeEach(async () => {
    evento = await prisma.evento.create({
      data: {
        titulo: 'Evento para cancelar',
        descripcion: 'Descripcion de prueba con mas de diez caracteres.',
        tipo: 'DEPORTIVO',
        fecha: new Date('2031-08-01T00:00:00.000Z'),
        horaInicio: '08:00',
        horaFin: '10:00',
        lugar: `${LUGAR} Cancelacion`,
        cupo: 25,
        estado: 'PUBLICADO',
        organizadorId: organizador.id,
      },
    });
  });

  test('otro organizador no puede cancelar', async () => {
    const respuesta = await request(app)
      .patch(`/events/${evento.id}/cancel`)
      .set('Cookie', cookieCon(otroOrganizador.id, 'ORGANIZADOR'));

    expect(respuesta.status).toBe(403);
  });

  test('el organizador cancela y el estado queda CANCELADO', async () => {
    const respuesta = await request(app)
      .patch(`/events/${evento.id}/cancel`)
      .set('Cookie', cookieCon(organizador.id, 'ORGANIZADOR'));

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.evento.estado).toBe('CANCELADO');

    const guardado = await prisma.evento.findUnique({ where: { id: evento.id } });
    expect(guardado.estado).toBe('CANCELADO');

    const segunda = await request(app)
      .patch(`/events/${evento.id}/cancel`)
      .set('Cookie', cookieCon(organizador.id, 'ORGANIZADOR'));
    expect(segunda.status).toBe(400);
    expect(segunda.body.error.mensaje).toBe('El evento ya esta cancelado.');
  });

  test('responde 404 si el evento no existe', async () => {
    const respuesta = await request(app)
      .patch('/events/no-existe-999/cancel')
      .set('Cookie', cookieCon(organizador.id, 'ORGANIZADOR'));

    expect(respuesta.status).toBe(404);
  });
});
