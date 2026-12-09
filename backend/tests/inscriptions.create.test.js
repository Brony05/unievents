import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { COOKIE_NOMBRE, obtenerSecreto } from '../src/config/jwt.config.js';

const LUGAR = 'Sala PruebaINSC01';
const PREFIJO = 'prueba.insc01.';

function cookieCon(usuario) {
  const token = jwt.sign({ userId: usuario.id, rol: usuario.rol }, obtenerSecreto(), {
    expiresIn: '1h',
  });
  return `${COOKIE_NOMBRE}=${token}`;
}

let organizador;
let alumnos = [];
const eventos = {};

function datosEvento(extra) {
  return {
    titulo: 'Evento de prueba INSC-01',
    descripcion: 'Descripcion de prueba con mas de diez caracteres.',
    tipo: 'ACADEMICO',
    fecha: new Date('2032-01-15T00:00:00.000Z'),
    horaInicio: '09:00',
    horaFin: '11:00',
    lugar: LUGAR,
    cupo: 5,
    estado: 'PUBLICADO',
    organizadorId: organizador.id,
    ...extra,
  };
}

beforeAll(async () => {
  await prisma.evento.deleteMany({ where: { lugar: { startsWith: LUGAR } } });
  await prisma.usuario.deleteMany({ where: { correo: { startsWith: PREFIJO } } });

  const passwordHash = await bcrypt.hash('demo1234', 10);

  organizador = await prisma.usuario.create({
    data: { nombre: 'Prueba Org INSC01', correo: `${PREFIJO}org@correo.edu`, passwordHash, rol: 'ORGANIZADOR' },
  });

  for (let i = 1; i <= 6; i += 1) {
    const alumno = await prisma.usuario.create({
      data: {
        nombre: `Prueba Alumno ${i}`,
        correo: `${PREFIJO}alumno${i}@correo.edu`,
        passwordHash,
        rol: 'ALUMNO',
      },
    });
    alumnos.push(alumno);
  }

  eventos.normal = await prisma.evento.create({ data: datosEvento({ cupo: 5 }) });
  eventos.lleno = await prisma.evento.create({
    data: datosEvento({ cupo: 1, titulo: 'Evento lleno INSC-01' }),
  });
  eventos.borrador = await prisma.evento.create({
    data: datosEvento({ estado: 'BORRADOR', titulo: 'Evento borrador INSC-01' }),
  });
  eventos.cancelado = await prisma.evento.create({
    data: datosEvento({ estado: 'CANCELADO', titulo: 'Evento cancelado INSC-01' }),
  });
  eventos.reactivar = await prisma.evento.create({
    data: datosEvento({ titulo: 'Evento reactivar INSC-01' }),
  });
  eventos.carrera = await prisma.evento.create({
    data: datosEvento({ cupo: 1, titulo: 'Evento carrera INSC-01' }),
  });
});

afterAll(async () => {
  await prisma.evento.deleteMany({ where: { lugar: { startsWith: LUGAR } } });
  await prisma.usuario.deleteMany({ where: { correo: { startsWith: PREFIJO } } });
  await prisma.$disconnect();
});

describe('POST /inscriptions', () => {
  test('responde 401 sin sesion', async () => {
    const respuesta = await request(app).post('/inscriptions').send({ eventoId: eventos.normal.id });

    expect(respuesta.status).toBe(401);
  });

  test('responde 400 si falta el eventoId', async () => {
    const respuesta = await request(app)
      .post('/inscriptions')
      .set('Cookie', cookieCon(alumnos[0]))
      .send({});

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.error.mensaje).toBe('Datos invalidos.');
  });

  test('responde 404 si el evento no existe', async () => {
    const respuesta = await request(app)
      .post('/inscriptions')
      .set('Cookie', cookieCon(alumnos[0]))
      .send({ eventoId: 'no-existe-999' });

    expect(respuesta.status).toBe(404);
    expect(respuesta.body.error.mensaje).toBe('Evento no encontrado.');
  });

  test('rechaza un evento en borrador', async () => {
    const respuesta = await request(app)
      .post('/inscriptions')
      .set('Cookie', cookieCon(alumnos[0]))
      .send({ eventoId: eventos.borrador.id });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.error.mensaje).toBe('El evento no esta abierto a inscripciones.');
  });

  test('rechaza un evento cancelado', async () => {
    const respuesta = await request(app)
      .post('/inscriptions')
      .set('Cookie', cookieCon(alumnos[0]))
      .send({ eventoId: eventos.cancelado.id });

    expect(respuesta.status).toBe(400);
  });

  test('crea la inscripcion si hay cupo', async () => {
    const respuesta = await request(app)
      .post('/inscriptions')
      .set('Cookie', cookieCon(alumnos[0]))
      .send({ eventoId: eventos.normal.id });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body.inscripcion.estado).toBe('ACTIVA');
    expect(respuesta.body.inscripcion.usuario.id).toBe(alumnos[0].id);
    expect(respuesta.body.inscripcion.evento.id).toBe(eventos.normal.id);

    const guardada = await prisma.inscripcion.findUnique({
      where: { eventoId_usuarioId: { eventoId: eventos.normal.id, usuarioId: alumnos[0].id } },
    });
    expect(guardada.estado).toBe('ACTIVA');
  });

  test('rechaza una segunda inscripcion del mismo usuario', async () => {
    const respuesta = await request(app)
      .post('/inscriptions')
      .set('Cookie', cookieCon(alumnos[0]))
      .send({ eventoId: eventos.normal.id });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.error.mensaje).toBe('Ya estas inscrito en este evento.');
  });

  test('rechaza la inscripcion si no hay cupo', async () => {
    await prisma.inscripcion.create({
      data: { eventoId: eventos.lleno.id, usuarioId: alumnos[4].id, estado: 'ACTIVA' },
    });

    const respuesta = await request(app)
      .post('/inscriptions')
      .set('Cookie', cookieCon(alumnos[1]))
      .send({ eventoId: eventos.lleno.id });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.error.mensaje).toBe('No hay cupos disponibles para este evento.');
  });

  test('reactiva una inscripcion cancelada en lugar de duplicarla', async () => {
    const cancelada = await prisma.inscripcion.create({
      data: { eventoId: eventos.reactivar.id, usuarioId: alumnos[2].id, estado: 'CANCELADA' },
    });

    const respuesta = await request(app)
      .post('/inscriptions')
      .set('Cookie', cookieCon(alumnos[2]))
      .send({ eventoId: eventos.reactivar.id });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body.inscripcion.id).toBe(cancelada.id);
    expect(respuesta.body.inscripcion.estado).toBe('ACTIVA');

    const total = await prisma.inscripcion.count({
      where: { eventoId: eventos.reactivar.id, usuarioId: alumnos[2].id },
    });
    expect(total).toBe(1);
  });

  test('con un solo cupo, cuatro peticiones simultaneas dejan una sola inscripcion', async () => {
    const participantes = [alumnos[0], alumnos[1], alumnos[2], alumnos[3]];

    const respuestas = await Promise.all(
      participantes.map((alumno) =>
        request(app)
          .post('/inscriptions')
          .set('Cookie', cookieCon(alumno))
          .send({ eventoId: eventos.carrera.id })
      )
    );

    const estados = respuestas.map((respuesta) => respuesta.status).sort();
    expect(estados.filter((codigo) => codigo === 201)).toHaveLength(1);
    expect(estados.filter((codigo) => codigo === 400)).toHaveLength(3);

    const activas = await prisma.inscripcion.count({
      where: { eventoId: eventos.carrera.id, estado: 'ACTIVA' },
    });
    expect(activas).toBe(1);
  });
});
