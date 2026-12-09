import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { COOKIE_NOMBRE, obtenerSecreto } from '../src/config/jwt.config.js';

const LUGAR = 'Sala PruebaATT01';
const PREFIJO = 'prueba.att01.';

function cookieCon(usuario) {
  const token = jwt.sign({ userId: usuario.id, rol: usuario.rol }, obtenerSecreto(), {
    expiresIn: '1h',
  });
  return `${COOKIE_NOMBRE}=${token}`;
}

let organizador;
let otroOrganizador;
let alumno;
let admin;
let eventoAbierto;
let eventoCerrado;
let inscripcionAbierta;
let inscripcionCerrada;
let inscripcionCancelada;

beforeAll(async () => {
  await prisma.evento.deleteMany({ where: { lugar: { startsWith: LUGAR } } });
  await prisma.usuario.deleteMany({ where: { correo: { startsWith: PREFIJO } } });

  const passwordHash = await bcrypt.hash('demo1234', 10);
  const crearUsuario = (nombre, correo, rol) =>
    prisma.usuario.create({ data: { nombre, correo: `${PREFIJO}${correo}@correo.edu`, passwordHash, rol } });

  organizador = await crearUsuario('Prueba Org ATT01', 'org', 'ORGANIZADOR');
  otroOrganizador = await crearUsuario('Prueba Otro Org ATT01', 'org2', 'ORGANIZADOR');
  alumno = await crearUsuario('Prueba Alumno ATT01', 'alumno', 'ALUMNO');
  admin = await crearUsuario('Prueba Admin ATT01', 'admin', 'ADMINISTRADOR');

  const base = {
    descripcion: 'Descripcion de prueba con mas de diez caracteres.',
    tipo: 'ACADEMICO',
    horaInicio: '08:00',
    horaFin: '23:59',
    lugar: LUGAR,
    cupo: 10,
    estado: 'PUBLICADO',
    organizadorId: organizador.id,
  };

  eventoAbierto = await prisma.evento.create({
    data: { ...base, titulo: 'Evento abierto ATT01', fecha: new Date('2033-01-15T00:00:00.000Z') },
  });
  eventoCerrado = await prisma.evento.create({
    data: { ...base, titulo: 'Evento cerrado ATT01', fecha: new Date('2020-01-15T00:00:00.000Z') },
  });

  inscripcionAbierta = await prisma.inscripcion.create({
    data: { eventoId: eventoAbierto.id, usuarioId: alumno.id, estado: 'ACTIVA' },
  });
  inscripcionCerrada = await prisma.inscripcion.create({
    data: { eventoId: eventoCerrado.id, usuarioId: alumno.id, estado: 'ACTIVA' },
  });
  inscripcionCancelada = await prisma.inscripcion.create({
    data: { eventoId: eventoAbierto.id, usuarioId: admin.id, estado: 'CANCELADA' },
  });
});

afterAll(async () => {
  await prisma.evento.deleteMany({ where: { lugar: { startsWith: LUGAR } } });
  await prisma.usuario.deleteMany({ where: { correo: { startsWith: PREFIJO } } });
  await prisma.$disconnect();
});

function marcar(inscripcionId, asistio, usuario) {
  return request(app)
    .patch(`/attendance/${inscripcionId}`)
    .set('Cookie', cookieCon(usuario))
    .send({ asistio });
}

describe('PATCH /attendance/:inscriptionId', () => {
  test('responde 401 sin sesion', async () => {
    const respuesta = await request(app)
      .patch(`/attendance/${inscripcionAbierta.id}`)
      .send({ asistio: true });

    expect(respuesta.status).toBe(401);
  });

  test('un alumno no puede marcar asistencia', async () => {
    const respuesta = await marcar(inscripcionAbierta.id, true, alumno);

    expect(respuesta.status).toBe(403);
    expect(respuesta.body.error.mensaje).toBe('No tienes permiso para esta accion.');
  });

  test('otro organizador no puede marcar en un evento ajeno', async () => {
    const respuesta = await marcar(inscripcionAbierta.id, true, otroOrganizador);

    expect(respuesta.status).toBe(403);
    expect(respuesta.body.error.mensaje).toBe(
      'Solo el organizador del evento o un administrador puede marcar asistencia.'
    );
  });

  test('el organizador marca asistencia y queda la fecha', async () => {
    const antes = new Date();
    const respuesta = await marcar(inscripcionAbierta.id, true, organizador);
    const despues = new Date();

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.asistencia.asistio).toBe(true);
    expect(respuesta.body.asistencia.inscripcionId).toBe(inscripcionAbierta.id);
    expect(respuesta.body.asistencia.registradoPor.id).toBe(organizador.id);

    const fecha = new Date(respuesta.body.asistencia.fechaRegistro);
    expect(fecha.getTime()).toBeGreaterThanOrEqual(antes.getTime() - 1000);
    expect(fecha.getTime()).toBeLessThanOrEqual(despues.getTime() + 1000);

    const guardada = await prisma.asistencia.findUnique({
      where: { inscripcionId: inscripcionAbierta.id },
    });
    expect(guardada.asistio).toBe(true);
  });

  test('se puede corregir a no asistio sin crear otra fila', async () => {
    const respuesta = await marcar(inscripcionAbierta.id, false, organizador);

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.asistencia.asistio).toBe(false);

    const total = await prisma.asistencia.count({
      where: { inscripcionId: inscripcionAbierta.id },
    });
    expect(total).toBe(1);
  });

  test('un administrador puede marcar en cualquier evento', async () => {
    const respuesta = await marcar(inscripcionAbierta.id, true, admin);

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.asistencia.registradoPor.id).toBe(admin.id);
  });

  test('responde 404 si la inscripcion no existe', async () => {
    const respuesta = await marcar('no-existe-999', true, organizador);

    expect(respuesta.status).toBe(404);
    expect(respuesta.body.error.mensaje).toBe('Inscripcion no encontrada.');
  });

  test('rechaza una inscripcion cancelada', async () => {
    const respuesta = await marcar(inscripcionCancelada.id, true, organizador);

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.error.mensaje).toBe('La inscripcion no esta activa.');
  });

  test('no permite marcar despues del cierre del evento', async () => {
    const respuesta = await marcar(inscripcionCerrada.id, true, organizador);

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.error.mensaje).toBe('El evento ya cerro; no se puede cambiar la asistencia.');
  });

  test('rechaza un valor que no sea booleano', async () => {
    const respuesta = await request(app)
      .patch(`/attendance/${inscripcionAbierta.id}`)
      .set('Cookie', cookieCon(organizador))
      .send({ asistio: 'si' });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.error.mensaje).toBe('Datos invalidos.');
  });
});
