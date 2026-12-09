import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { COOKIE_NOMBRE, obtenerSecreto } from '../src/config/jwt.config.js';

const LUGAR = 'Sala PruebaREP01';
const PREFIJO = 'prueba.rep01.';

function cookieCon(usuario) {
  const token = jwt.sign({ userId: usuario.id, rol: usuario.rol }, obtenerSecreto(), {
    expiresIn: '1h',
  });
  return `${COOKIE_NOMBRE}=${token}`;
}

let organizador;
let alumno;
let otroAlumno;
let sinEventos;

beforeAll(async () => {
  await prisma.evento.deleteMany({ where: { lugar: { startsWith: LUGAR } } });
  await prisma.usuario.deleteMany({ where: { correo: { startsWith: PREFIJO } } });

  const passwordHash = await bcrypt.hash('demo1234', 10);
  const crearUsuario = (nombre, correo, rol) =>
    prisma.usuario.create({ data: { nombre, correo: `${PREFIJO}${correo}@correo.edu`, passwordHash, rol } });

  organizador = await crearUsuario('Prueba Org REP01', 'org', 'ORGANIZADOR');
  alumno = await crearUsuario('Prueba Alumno REP01', 'alumno', 'ALUMNO');
  otroAlumno = await crearUsuario('Prueba Otro Alumno REP01', 'otro', 'ALUMNO');
  sinEventos = await crearUsuario('Prueba Sin Eventos REP01', 'sin', 'ALUMNO');

  const base = {
    descripcion: 'Descripcion de prueba con mas de diez caracteres.',
    tipo: 'ACADEMICO',
    horaInicio: '09:00',
    horaFin: '11:00',
    lugar: LUGAR,
    cupo: 20,
    estado: 'PUBLICADO',
    organizadorId: organizador.id,
  };

  const eventoA = await prisma.evento.create({
    data: { ...base, titulo: 'Evento A REP01', fecha: new Date('2033-01-10T00:00:00.000Z') },
  });
  const eventoB = await prisma.evento.create({
    data: { ...base, titulo: 'Evento B REP01', fecha: new Date('2033-02-10T00:00:00.000Z') },
  });
  const eventoC = await prisma.evento.create({
    data: { ...base, titulo: 'Evento C REP01', fecha: new Date('2033-03-10T00:00:00.000Z') },
  });
  const eventoD = await prisma.evento.create({
    data: { ...base, titulo: 'Evento D REP01', fecha: new Date('2033-04-10T00:00:00.000Z') },
  });

  // A: asistio. B: no asistio. C: pendiente. D: cancelada.
  const inscripcionA = await prisma.inscripcion.create({
    data: { eventoId: eventoA.id, usuarioId: alumno.id, estado: 'ACTIVA' },
  });
  const inscripcionB = await prisma.inscripcion.create({
    data: { eventoId: eventoB.id, usuarioId: alumno.id, estado: 'ACTIVA' },
  });
  await prisma.inscripcion.create({
    data: { eventoId: eventoC.id, usuarioId: alumno.id, estado: 'ACTIVA' },
  });
  await prisma.inscripcion.create({
    data: { eventoId: eventoD.id, usuarioId: alumno.id, estado: 'CANCELADA' },
  });

  await prisma.asistencia.create({
    data: { inscripcionId: inscripcionA.id, asistio: true, registradoPorId: organizador.id },
  });
  await prisma.asistencia.create({
    data: { inscripcionId: inscripcionB.id, asistio: false, registradoPorId: organizador.id },
  });

  // Inscripcion de otro alumno: no debe aparecer en el reporte de "alumno".
  await prisma.inscripcion.create({
    data: { eventoId: eventoA.id, usuarioId: otroAlumno.id, estado: 'ACTIVA' },
  });
});

afterAll(async () => {
  await prisma.evento.deleteMany({ where: { lugar: { startsWith: LUGAR } } });
  await prisma.usuario.deleteMany({ where: { correo: { startsWith: PREFIJO } } });
  await prisma.$disconnect();
});

describe('GET /reports/my-participation', () => {
  test('responde 401 sin sesion', async () => {
    const respuesta = await request(app).get('/reports/my-participation');

    expect(respuesta.status).toBe(401);
  });

  test('devuelve solo los eventos del usuario autenticado', async () => {
    const respuesta = await request(app)
      .get('/reports/my-participation')
      .set('Cookie', cookieCon(alumno));

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.usuario.id).toBe(alumno.id);
    expect(respuesta.body.eventos).toHaveLength(4);
    expect(respuesta.body.eventos.map((fila) => fila.evento.titulo)).toEqual([
      'Evento D REP01',
      'Evento C REP01',
      'Evento B REP01',
      'Evento A REP01',
    ]);
  });

  test('incluye estado de inscripcion y de asistencia', async () => {
    const respuesta = await request(app)
      .get('/reports/my-participation')
      .set('Cookie', cookieCon(alumno));

    const porTitulo = Object.fromEntries(
      respuesta.body.eventos.map((fila) => [fila.evento.titulo, fila])
    );

    expect(porTitulo['Evento A REP01'].asistencia).toBe('ASISTIO');
    expect(porTitulo['Evento A REP01'].estadoInscripcion).toBe('ACTIVA');
    expect(porTitulo['Evento A REP01'].fechaAsistencia).toBeTruthy();

    expect(porTitulo['Evento B REP01'].asistencia).toBe('NO_ASISTIO');
    expect(porTitulo['Evento C REP01'].asistencia).toBe('PENDIENTE');
    expect(porTitulo['Evento C REP01'].fechaAsistencia).toBeNull();
    expect(porTitulo['Evento D REP01'].estadoInscripcion).toBe('CANCELADA');
  });

  test('el resumen cuenta bien inscripciones y asistencia', async () => {
    const respuesta = await request(app)
      .get('/reports/my-participation')
      .set('Cookie', cookieCon(alumno));

    expect(respuesta.body.resumen).toEqual({
      total: 4,
      activas: 3,
      canceladas: 1,
      asistidos: 1,
      noAsistidos: 1,
      pendientes: 1,
      tasaAsistencia: 33.3,
    });
  });

  test('un usuario sin inscripciones recibe una lista vacia', async () => {
    const respuesta = await request(app)
      .get('/reports/my-participation')
      .set('Cookie', cookieCon(sinEventos));

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.eventos).toEqual([]);
    expect(respuesta.body.resumen).toEqual({
      total: 0,
      activas: 0,
      canceladas: 0,
      asistidos: 0,
      noAsistidos: 0,
      pendientes: 0,
      tasaAsistencia: 0,
    });
  });

  test('el token de otro usuario no muestra datos ajenos', async () => {
    const respuesta = await request(app)
      .get('/reports/my-participation')
      .set('Cookie', cookieCon(otroAlumno));

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.usuario.id).toBe(otroAlumno.id);
    expect(respuesta.body.eventos).toHaveLength(1);
    expect(respuesta.body.eventos[0].evento.titulo).toBe('Evento A REP01');
  });
});
