import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { COOKIE_NOMBRE, obtenerSecreto } from '../src/config/jwt.config.js';

const LUGAR = 'Sala PruebaATT02';
const PREFIJO = 'prueba.att02.';

function cookieCon(usuario) {
  const token = jwt.sign({ userId: usuario.id, rol: usuario.rol }, obtenerSecreto(), {
    expiresIn: '1h',
  });
  return `${COOKIE_NOMBRE}=${token}`;
}

let organizador;
let otroOrganizador;
let docente;
let admin;
let evento;
let inscripcionAsistio;
let inscripcionNoAsistio;
let inscripcionPendiente;

beforeAll(async () => {
  await prisma.evento.deleteMany({ where: { lugar: { startsWith: LUGAR } } });
  await prisma.usuario.deleteMany({ where: { correo: { startsWith: PREFIJO } } });

  const passwordHash = await bcrypt.hash('demo1234', 10);
  const crearUsuario = (nombre, correo, rol) =>
    prisma.usuario.create({ data: { nombre, correo: `${PREFIJO}${correo}@correo.edu`, passwordHash, rol } });

  organizador = await crearUsuario('Prueba Org ATT02', 'org', 'ORGANIZADOR');
  otroOrganizador = await crearUsuario('Prueba Otro Org ATT02', 'org2', 'ORGANIZADOR');
  docente = await crearUsuario('Prueba Docente ATT02', 'docente', 'DOCENTE');
  admin = await crearUsuario('Prueba Admin ATT02', 'admin', 'ADMINISTRADOR');

  const alumnos = [];
  for (const nombre of ['Ana', 'Bruno', 'Carla', 'Diego']) {
    alumnos.push(
      await prisma.usuario.create({
        data: {
          nombre: `Prueba ${nombre} ATT02`,
          correo: `${PREFIJO}${nombre.toLowerCase()}@correo.edu`,
          passwordHash,
          rol: 'ALUMNO',
        },
      })
    );
  }

  evento = await prisma.evento.create({
    data: {
      titulo: 'Evento lista ATT02',
      descripcion: 'Descripcion de prueba con mas de diez caracteres.',
      tipo: 'ACADEMICO',
      fecha: new Date('2033-06-01T00:00:00.000Z'),
      horaInicio: '09:00',
      horaFin: '12:00',
      lugar: LUGAR,
      cupo: 10,
      estado: 'PUBLICADO',
      organizadorId: organizador.id,
    },
  });

  inscripcionAsistio = await prisma.inscripcion.create({
    data: { eventoId: evento.id, usuarioId: alumnos[0].id, estado: 'ACTIVA' },
  });
  inscripcionNoAsistio = await prisma.inscripcion.create({
    data: { eventoId: evento.id, usuarioId: alumnos[1].id, estado: 'ACTIVA' },
  });
  inscripcionPendiente = await prisma.inscripcion.create({
    data: { eventoId: evento.id, usuarioId: alumnos[2].id, estado: 'ACTIVA' },
  });
  // Inscripcion cancelada: no debe aparecer en la lista.
  await prisma.inscripcion.create({
    data: { eventoId: evento.id, usuarioId: alumnos[3].id, estado: 'CANCELADA' },
  });

  await prisma.asistencia.create({
    data: {
      inscripcionId: inscripcionAsistio.id,
      asistio: true,
      registradoPorId: organizador.id,
    },
  });
  await prisma.asistencia.create({
    data: {
      inscripcionId: inscripcionNoAsistio.id,
      asistio: false,
      registradoPorId: organizador.id,
    },
  });
});

afterAll(async () => {
  await prisma.evento.deleteMany({ where: { lugar: { startsWith: LUGAR } } });
  await prisma.usuario.deleteMany({ where: { correo: { startsWith: PREFIJO } } });
  await prisma.$disconnect();
});

function consultar(usuario) {
  return request(app).get(`/events/${evento.id}/attendance`).set('Cookie', cookieCon(usuario));
}

describe('GET /events/:id/attendance', () => {
  test('responde 401 sin sesion', async () => {
    const respuesta = await request(app).get(`/events/${evento.id}/attendance`);

    expect(respuesta.status).toBe(401);
  });

  test('un alumno no puede ver la asistencia', async () => {
    const respuesta = await consultar({ id: inscripcionPendiente.usuarioId, rol: 'ALUMNO' });

    expect(respuesta.status).toBe(403);
  });

  test('un docente no puede ver la asistencia', async () => {
    const respuesta = await consultar(docente);

    expect(respuesta.status).toBe(403);
    expect(respuesta.body.error.mensaje).toBe('No tienes permiso para esta accion.');
  });

  test('otro organizador no puede ver la asistencia', async () => {
    const respuesta = await consultar(otroOrganizador);

    expect(respuesta.status).toBe(403);
    expect(respuesta.body.error.mensaje).toBe(
      'Solo el organizador del evento o un administrador puede ver la asistencia.'
    );
  });

  test('responde 404 si el evento no existe', async () => {
    const respuesta = await request(app)
      .get('/events/no-existe-999/attendance')
      .set('Cookie', cookieCon(organizador));

    expect(respuesta.status).toBe(404);
    expect(respuesta.body.error.mensaje).toBe('Evento no encontrado.');
  });

  test('el organizador ve los inscritos activos con su estado', async () => {
    const respuesta = await consultar(organizador);

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.evento.id).toBe(evento.id);
    expect(respuesta.body.inscritos).toHaveLength(3);
    expect(respuesta.body.resumen).toEqual({
      total: 3,
      asistieron: 1,
      noAsistieron: 1,
      pendientes: 1,
    });

    const porCorreo = Object.fromEntries(
      respuesta.body.inscritos.map((fila) => [fila.usuario.correo.split('@')[0], fila])
    );
    expect(porCorreo['prueba.att02.ana'].estado).toBe('ASISTIO');
    expect(porCorreo['prueba.att02.ana'].fechaRegistro).toBeTruthy();
    expect(porCorreo['prueba.att02.bruno'].estado).toBe('NO_ASISTIO');
    expect(porCorreo['prueba.att02.carla'].estado).toBe('PENDIENTE');
    expect(porCorreo['prueba.att02.carla'].fechaRegistro).toBeNull();
    expect(porCorreo['prueba.att02.diego']).toBeUndefined();
  });

  test('los inscritos vienen ordenados por nombre', async () => {
    const respuesta = await consultar(organizador);
    const nombres = respuesta.body.inscritos.map((fila) => fila.usuario.nombre);

    expect(nombres).toEqual([...nombres].sort((a, b) => a.localeCompare(b)));
  });

  test('un administrador puede ver cualquier evento', async () => {
    const respuesta = await consultar(admin);

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.resumen.total).toBe(3);
  });
});
