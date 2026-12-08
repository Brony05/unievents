// Datos semilla de UniEvents (DB-03).
// Se puede ejecutar varias veces: usa upsert y no duplica registros.
// Uso: npm run db:seed

import bcrypt from 'bcrypt';
import { prisma } from '../src/lib/prisma.js';

// Contrasena de desarrollo para los cuatro usuarios de prueba.
// Debe coincidir con la del prototipo del frontend (demo1234).
const CONTRASENA_SEMILLA = 'demo1234';
const COSTO_BCRYPT = 10;

const USUARIOS = [
  {
    correo: 'ana.alumna@correo.edu',
    nombre: 'Ana Gómez',
    rol: 'ALUMNO',
  },
  {
    correo: 'carlos.docente@correo.edu',
    nombre: 'Carlos Peña',
    rol: 'DOCENTE',
  },
  {
    correo: 'marta.organizador@correo.edu',
    nombre: 'Marta Ruiz',
    rol: 'ORGANIZADOR',
  },
  {
    correo: 'admin@correo.edu',
    nombre: 'Lucía Torres',
    rol: 'ADMINISTRADOR',
  },
];

const EVENTOS = [
  {
    id: 'evt-1',
    titulo: 'Hackathon UniEvents 2026',
    descripcion:
      'Una jornada completa para resolver retos reales de la institución en equipos de hasta cuatro personas. Habrá mentores, almuerzo y premios para los tres mejores equipos.',
    tipo: 'TECNOLOGIA',
    fecha: '2027-03-14',
    horaInicio: '08:00',
    horaFin: '20:00',
    lugar: 'Auditorio Principal',
    cupo: 80,
  },
  {
    id: 'evt-2',
    titulo: 'Feria de Ciencias 2027',
    descripcion:
      'Exposición de proyectos de estudiantes de todos los semestres. Los visitantes votan por el mejor proyecto y los ganadores reciben reconocimiento académico.',
    tipo: 'ACADEMICO',
    fecha: '2027-02-20',
    horaInicio: '09:00',
    horaFin: '17:00',
    lugar: 'Patio Central',
    cupo: 120,
  },
  {
    id: 'evt-3',
    titulo: 'Concierto de la Tuna Universitaria',
    descripcion:
      'Noche de música tradicional con la Tuna de la universidad y grupos invitados. Entrada libre con cupo limitado.',
    tipo: 'CULTURAL',
    fecha: '2027-02-28',
    horaInicio: '18:30',
    horaFin: '21:00',
    lugar: 'Teatro Universitario',
    cupo: 150,
  },
  {
    id: 'evt-4',
    titulo: 'Torneo Relámpago de Fútbol',
    descripcion:
      'Torneo de fútbol 7 con partidos de 20 minutos. Cada equipo debe inscribir mínimo 7 jugadores.',
    tipo: 'DEPORTIVO',
    fecha: '2027-03-02',
    horaInicio: '14:00',
    horaFin: '18:00',
    lugar: 'Cancha Sintética',
    cupo: 40,
  },
  {
    id: 'evt-5',
    titulo: 'Taller de PostgreSQL y Prisma',
    descripcion:
      'Taller práctico de modelado de datos, migraciones y consultas con PostgreSQL y Prisma ORM. Incluye ejercicios guiados.',
    tipo: 'ACADEMICO',
    fecha: '2027-03-09',
    horaInicio: '10:00',
    horaFin: '13:00',
    lugar: 'Laboratorio 302',
    cupo: 30,
  },
  {
    id: 'evt-6',
    titulo: 'Maratón 5K Universitaria',
    descripcion:
      'Carrera recreativa de 5 kilómetros por el campus. Habrá hidratación, camiseta y medalla para quienes terminen.',
    tipo: 'DEPORTIVO',
    fecha: '2027-03-22',
    horaInicio: '07:00',
    horaFin: '10:00',
    lugar: 'Parque del Campus',
    cupo: 200,
  },
];

async function main() {
  const passwordHash = await bcrypt.hash(CONTRASENA_SEMILLA, COSTO_BCRYPT);

  const usuarios = {};
  for (const usuario of USUARIOS) {
    const guardado = await prisma.usuario.upsert({
      where: { correo: usuario.correo },
      // No se sobrescribe un usuario que ya existe.
      update: {},
      create: { ...usuario, passwordHash },
    });
    usuarios[usuario.correo] = guardado;
  }

  const organizador = usuarios['marta.organizador@correo.edu'];

  for (const evento of EVENTOS) {
    await prisma.evento.upsert({
      where: { id: evento.id },
      update: {},
      create: {
        id: evento.id,
        titulo: evento.titulo,
        descripcion: evento.descripcion,
        tipo: evento.tipo,
        fecha: new Date(`${evento.fecha}T00:00:00.000Z`),
        horaInicio: evento.horaInicio,
        horaFin: evento.horaFin,
        lugar: evento.lugar,
        cupo: evento.cupo,
        estado: 'PUBLICADO',
        organizadorId: organizador.id,
      },
    });
  }

  const [totalUsuarios, totalEventos] = await Promise.all([
    prisma.usuario.count(),
    prisma.evento.count(),
  ]);

  console.log(`SEMILLA_OK usuarios=${totalUsuarios} eventos=${totalEventos}`);
}

main()
  .catch((error) => {
    console.error('SEMILLA_FALLO', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
