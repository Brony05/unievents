import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { COOKIE_NOMBRE, obtenerSecreto } from '../src/config/jwt.config.js';

const LUGAR = 'Sala PruebaREP02';
const PREFIJO = 'prueba.rep02.';

function cookieCon(usuario) {
  const token = jwt.sign({ userId: usuario.id, rol: usuario.rol }, obtenerSecreto(), {
    expiresIn: '1h',
  });
  return `${COOKIE_NOMBRE}=${token}`;
}

function leerBinario(respuesta, callback) {
  const partes = [];
  respuesta.on('data', (parte) => partes.push(parte));
  respuesta.on('end', () => callback(null, Buffer.concat(partes)));
}

let admin;
let organizador;
let otroOrganizador;
let docente;
let alumnos;
let eventoUno;
let eventoDos;
let eventoTres;

beforeAll(async () => {
  await prisma.evento.deleteMany({ where: { lugar: { startsWith: LUGAR } } });
  await prisma.usuario.deleteMany({ where: { correo: { startsWith: PREFIJO } } });

  const passwordHash = await bcrypt.hash('demo1234', 10);
  const crearUsuario = (nombre, correo, rol) =>
    prisma.usuario.create({ data: { nombre, correo: `${PREFIJO}${correo}@correo.edu`, passwordHash, rol } });

  admin = await crearUsuario('Prueba Admin REP02', 'admin', 'ADMINISTRADOR');
  organizador = await crearUsuario('Prueba Org REP02', 'org', 'ORGANIZADOR');
  otroOrganizador = await crearUsuario('Prueba Otro Org REP02', 'org2', 'ORGANIZADOR');
  docente = await crearUsuario('Prueba Docente REP02', 'docente', 'DOCENTE');

  alumnos = [];
  for (const nombre of ['Ana', 'Bruno', 'Carla', 'Diego']) {
    alumnos.push(
      await prisma.usuario.create({
        data: {
          nombre: `Prueba ${nombre} REP02`,
          correo: `${PREFIJO}${nombre.toLowerCase()}@correo.edu`,
          passwordHash,
          rol: 'ALUMNO',
        },
      })
    );
  }

  const base = {
    descripcion: 'Descripcion de prueba con mas de diez caracteres.',
    tipo: 'ACADEMICO',
    horaInicio: '09:00',
    horaFin: '11:00',
    lugar: LUGAR,
    cupo: 20,
    estado: 'PUBLICADO',
  };

  eventoUno = await prisma.evento.create({
    data: {
      ...base,
      titulo: 'Evento Uno REP02',
      fecha: new Date('2033-08-01T00:00:00.000Z'),
      organizadorId: organizador.id,
    },
  });
  eventoDos = await prisma.evento.create({
    data: {
      ...base,
      titulo: 'Evento Dos REP02',
      fecha: new Date('2033-09-01T00:00:00.000Z'),
      organizadorId: organizador.id,
    },
  });
  eventoTres = await prisma.evento.create({
    data: {
      ...base,
      titulo: 'Evento Tres REP02',
      fecha: new Date('2033-10-01T00:00:00.000Z'),
      organizadorId: otroOrganizador.id,
    },
  });

  // Evento uno: 2 asistieron y 1 no asistio.
  const inscripcionesUno = [];
  for (const alumno of alumnos.slice(0, 3)) {
    inscripcionesUno.push(
      await prisma.inscripcion.create({
        data: { eventoId: eventoUno.id, usuarioId: alumno.id, estado: 'ACTIVA' },
      })
    );
  }
  await prisma.asistencia.create({
    data: { inscripcionId: inscripcionesUno[0].id, asistio: true, registradoPorId: organizador.id },
  });
  await prisma.asistencia.create({
    data: { inscripcionId: inscripcionesUno[1].id, asistio: true, registradoPorId: organizador.id },
  });
  await prisma.asistencia.create({
    data: { inscripcionId: inscripcionesUno[2].id, asistio: false, registradoPorId: organizador.id },
  });

  // Evento dos: un inscrito pendiente y uno cancelado.
  await prisma.inscripcion.create({
    data: { eventoId: eventoDos.id, usuarioId: alumnos[3].id, estado: 'ACTIVA' },
  });
  await prisma.inscripcion.create({
    data: { eventoId: eventoDos.id, usuarioId: alumnos[0].id, estado: 'CANCELADA' },
  });

  // Evento tres: de otro organizador.
  await prisma.inscripcion.create({
    data: { eventoId: eventoTres.id, usuarioId: alumnos[1].id, estado: 'ACTIVA' },
  });
});

afterAll(async () => {
  await prisma.evento.deleteMany({ where: { lugar: { startsWith: LUGAR } } });
  await prisma.usuario.deleteMany({ where: { correo: { startsWith: PREFIJO } } });
  await prisma.$disconnect();
});

describe('GET /reports/global', () => {
  test('responde 401 sin sesion', async () => {
    const respuesta = await request(app).get('/reports/global');

    expect(respuesta.status).toBe(401);
  });

  test.each(['ORGANIZADOR', 'DOCENTE', 'ALUMNO'])('responde 403 para %s', async (rol) => {
    const usuario = { ORGANIZADOR: organizador, DOCENTE: docente, ALUMNO: alumnos[0] }[rol];
    const respuesta = await request(app).get('/reports/global').set('Cookie', cookieCon(usuario));

    expect(respuesta.status).toBe(403);
  });

  test('el administrador recibe las metricas globales', async () => {
    const respuesta = await request(app)
      .get('/reports/global')
      .set('Cookie', cookieCon(admin));

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.resumen).toEqual(
      expect.objectContaining({
        totalInscritos: expect.any(Number),
        totalAsistidos: expect.any(Number),
        tasaAsistencia: expect.any(Number),
        tasaNoPresentacion: expect.any(Number),
      })
    );
    expect(respuesta.body.resumen.totalInscritos).toBeGreaterThanOrEqual(5);
    expect(respuesta.body.resumen.totalAsistidos).toBeGreaterThanOrEqual(2);
    expect(respuesta.body.resumen.totalNoAsistidos).toBeGreaterThanOrEqual(1);
  });

  test('incluye los eventos con sus conteos', async () => {
    const respuesta = await request(app)
      .get('/reports/global')
      .set('Cookie', cookieCon(admin));

    const porTitulo = Object.fromEntries(
      respuesta.body.eventos.map((fila) => [fila.titulo, fila])
    );

    expect(porTitulo['Evento Uno REP02']).toEqual(
      expect.objectContaining({
        inscritos: 3,
        asistidos: 2,
        noAsistidos: 1,
        pendientes: 0,
        tasaAsistencia: 66.7,
      })
    );
    expect(porTitulo['Evento Dos REP02']).toEqual(
      expect.objectContaining({ inscritos: 1, asistidos: 0, pendientes: 1 })
    );
    expect(porTitulo['Evento Tres REP02'].inscritos).toBe(1);
  });

  test('los eventos mas populares vienen ordenados y limitados', async () => {
    const respuesta = await request(app)
      .get('/reports/global')
      .set('Cookie', cookieCon(admin));
    const populares = respuesta.body.eventosMasPopulares;

    expect(populares.length).toBeLessThanOrEqual(5);
    for (let i = 1; i < populares.length; i += 1) {
      expect(populares[i - 1].inscritos).toBeGreaterThanOrEqual(populares[i].inscritos);
    }
    expect(populares[0].titulo).toBe('Evento Uno REP02');
  });

  test('la exportacion CSV trae encabezados y filas', async () => {
    const respuesta = await request(app)
      .get('/reports/global/export?formato=csv')
      .set('Cookie', cookieCon(admin));

    expect(respuesta.status).toBe(200);
    expect(respuesta.headers['content-type']).toContain('text/csv');
    expect(respuesta.headers['content-disposition']).toContain('attachment');
    expect(respuesta.text).toContain('titulo');
    expect(respuesta.text).toContain('Evento Uno REP02');
  });

  test('la exportacion PDF es un archivo PDF', async () => {
    const respuesta = await request(app)
      .get('/reports/global/export?formato=pdf')
      .set('Cookie', cookieCon(admin))
      .buffer(true)
      .parse(leerBinario);

    expect(respuesta.status).toBe(200);
    expect(respuesta.headers['content-type']).toContain('application/pdf');
    expect(respuesta.body.subarray(0, 4).toString()).toBe('%PDF');
    expect(respuesta.body.length).toBeGreaterThan(1000);
  });

  test('un formato desconocido responde 400', async () => {
    const respuesta = await request(app)
      .get('/reports/global/export?formato=xlsx')
      .set('Cookie', cookieCon(admin));

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.error.mensaje).toBe('Formato no valido. Usa csv o pdf.');
  });
});

describe('GET /reports/events/:id', () => {
  test('el organizador dueno ve el reporte del evento', async () => {
    const respuesta = await request(app)
      .get(`/reports/events/${eventoUno.id}`)
      .set('Cookie', cookieCon(organizador));

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.evento.titulo).toBe('Evento Uno REP02');
    expect(respuesta.body.resumen).toEqual({
      total: 3,
      asistieron: 2,
      noAsistieron: 1,
      pendientes: 0,
    });
    expect(respuesta.body.inscritos).toHaveLength(3);
  });

  test('otro organizador recibe 403', async () => {
    const respuesta = await request(app)
      .get(`/reports/events/${eventoUno.id}`)
      .set('Cookie', cookieCon(otroOrganizador));

    expect(respuesta.status).toBe(403);
  });

  test('un docente recibe 403', async () => {
    const respuesta = await request(app)
      .get(`/reports/events/${eventoUno.id}`)
      .set('Cookie', cookieCon(docente));

    expect(respuesta.status).toBe(403);
  });

  test('el administrador ve cualquier evento', async () => {
    const respuesta = await request(app)
      .get(`/reports/events/${eventoTres.id}`)
      .set('Cookie', cookieCon(admin));

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.resumen.total).toBe(1);
  });

  test('la exportacion CSV del evento trae a los inscritos', async () => {
    const respuesta = await request(app)
      .get(`/reports/events/${eventoUno.id}/export?formato=csv`)
      .set('Cookie', cookieCon(organizador));

    expect(respuesta.status).toBe(200);
    expect(respuesta.headers['content-type']).toContain('text/csv');
    expect(respuesta.text).toContain('correo');
    expect(respuesta.text).toContain('prueba.rep02.ana@correo.edu');
    expect(respuesta.text).toContain('ASISTIO');
  });

  test('la exportacion PDF del evento funciona', async () => {
    const respuesta = await request(app)
      .get(`/reports/events/${eventoUno.id}/export?formato=pdf`)
      .set('Cookie', cookieCon(organizador))
      .buffer(true)
      .parse(leerBinario);

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.subarray(0, 4).toString()).toBe('%PDF');
  });
});

describe('GET /reports/my-events', () => {
  test('el organizador ve solo sus eventos', async () => {
    const respuesta = await request(app)
      .get('/reports/my-events')
      .set('Cookie', cookieCon(organizador));
    const ids = respuesta.body.eventos.map((fila) => fila.id);

    expect(respuesta.status).toBe(200);
    expect(ids).toEqual(expect.arrayContaining([eventoUno.id, eventoDos.id]));
    expect(ids).not.toContain(eventoTres.id);
    expect(respuesta.body.totalEventos).toBe(2);
  });

  test('el administrador ve todos los eventos', async () => {
    const respuesta = await request(app)
      .get('/reports/my-events')
      .set('Cookie', cookieCon(admin));
    const ids = respuesta.body.eventos.map((fila) => fila.id);

    expect(ids).toEqual(expect.arrayContaining([eventoUno.id, eventoTres.id]));
  });

  test('un docente recibe 403', async () => {
    const respuesta = await request(app)
      .get('/reports/my-events')
      .set('Cookie', cookieCon(docente));

    expect(respuesta.status).toBe(403);
  });
});
