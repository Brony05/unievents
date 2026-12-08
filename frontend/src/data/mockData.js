// Datos de ejemplo del prototipo.
// Cuando exista la API del backend, este archivo se reemplaza por las llamadas HTTP.

export const TIPOS = [
  { id: 'academico', etiqueta: 'Académico' },
  { id: 'cultural', etiqueta: 'Cultural' },
  { id: 'deportivo', etiqueta: 'Deportivo' },
  { id: 'tecnologia', etiqueta: 'Tecnología' },
];

export const ROLES = {
  alumno: 'Alumno',
  docente: 'Docente',
  organizador: 'Organizador',
  administrador: 'Administrador',
};

export const USUARIOS_DEMO = [
  {
    email: 'ana.alumna@correo.edu',
    nombre: 'Ana Gómez',
    rol: 'alumno',
  },
  {
    email: 'carlos.docente@correo.edu',
    nombre: 'Carlos Peña',
    rol: 'docente',
  },
  {
    email: 'marta.organizador@correo.edu',
    nombre: 'Marta Ruiz',
    rol: 'organizador',
  },
  {
    email: 'admin@correo.edu',
    nombre: 'Lucía Torres',
    rol: 'administrador',
  },
];

export const EVENTOS = [
  {
    id: 'evt-1',
    titulo: 'Hackathon UniEvents 2026',
    tipo: 'tecnologia',
    fecha: '2027-03-14',
    horaInicio: '08:00',
    horaFin: '20:00',
    lugar: 'Auditorio Principal',
    cupo: 80,
    inscritos: 74,
    organizador: 'Marta Ruiz',
    organizadorEmail: 'marta.organizador@correo.edu',
    descripcion:
      'Una jornada completa para resolver retos reales de la institución en equipos de hasta cuatro personas. Habrá mentores, almuerzo y premios para los tres mejores equipos.',
    requisitos: [
      'Traer computador portátil propio.',
      'Equipos de 2 a 4 estudiantes.',
      'Registro previo obligatorio.',
    ],
  },
  {
    id: 'evt-2',
    titulo: 'Feria de Ciencias 2027',
    tipo: 'academico',
    fecha: '2027-02-20',
    horaInicio: '09:00',
    horaFin: '17:00',
    lugar: 'Patio Central',
    cupo: 120,
    inscritos: 120,
    organizador: 'Facultad de Ciencias',
    organizadorEmail: 'marta.organizador@correo.edu',
    descripcion:
      'Exposición de proyectos de estudiantes de todos los semestres. Los visitantes votan por el mejor proyecto y los ganadores reciben reconocimiento académico.',
    requisitos: ['Inscripción obligatoria para expositores y visitantes.'],
  },
  {
    id: 'evt-3',
    titulo: 'Concierto de la Tuna Universitaria',
    tipo: 'cultural',
    fecha: '2027-02-28',
    horaInicio: '18:30',
    horaFin: '21:00',
    lugar: 'Teatro Universitario',
    cupo: 150,
    inscritos: 96,
    organizador: 'Bienestar Universitario',
    organizadorEmail: 'marta.organizador@correo.edu',
    descripcion:
      'Noche de música tradicional con la Tuna de la universidad y grupos invitados. Entrada libre con cupo limitado.',
    requisitos: ['Presentar carné estudiantil en la entrada.'],
  },
  {
    id: 'evt-4',
    titulo: 'Torneo Relámpago de Fútbol',
    tipo: 'deportivo',
    fecha: '2027-03-02',
    horaInicio: '14:00',
    horaFin: '18:00',
    lugar: 'Cancha Sintética',
    cupo: 40,
    inscritos: 40,
    organizador: 'Coordinación Deportiva',
    organizadorEmail: 'marta.organizador@correo.edu',
    descripcion:
      'Torneo de fútbol 7 con partidos de 20 minutos. Cada equipo debe inscribir mínimo 7 jugadores.',
    requisitos: ['Uniforme deportivo.', 'Certificado médico vigente.'],
  },
  {
    id: 'evt-5',
    titulo: 'Taller de PostgreSQL y Prisma',
    tipo: 'academico',
    fecha: '2027-03-09',
    horaInicio: '10:00',
    horaFin: '13:00',
    lugar: 'Laboratorio 302',
    cupo: 30,
    inscritos: 18,
    organizador: 'Semillero de Software',
    organizadorEmail: 'marta.organizador@correo.edu',
    descripcion:
      'Taller práctico de modelado de datos, migraciones y consultas con PostgreSQL y Prisma ORM. Incluye ejercicios guiados.',
    requisitos: ['Conocimientos básicos de SQL.', 'Computador con Node.js instalado.'],
  },
  {
    id: 'evt-6',
    titulo: 'Maratón 5K Universitaria',
    tipo: 'deportivo',
    fecha: '2027-03-22',
    horaInicio: '07:00',
    horaFin: '10:00',
    lugar: 'Parque del Campus',
    cupo: 200,
    inscritos: 87,
    organizador: 'Coordinación Deportiva',
    organizadorEmail: 'marta.organizador@correo.edu',
    descripcion:
      'Carrera recreativa de 5 kilómetros por el campus. Habrá hidratación, camiseta y medalla para quienes terminen.',
    requisitos: ['Llegar 30 minutos antes.', 'Ropa deportiva.'],
  },
  {
    id: 'evt-7',
    titulo: 'Cine Foro: Ciencia Ficción',
    tipo: 'cultural',
    fecha: '2026-11-21',
    horaInicio: '17:00',
    horaFin: '20:00',
    lugar: 'Auditorio B',
    cupo: 60,
    inscritos: 52,
    organizador: 'Centro de Estudiantes',
    organizadorEmail: 'marta.organizador@correo.edu',
    descripcion:
      'Proyección de una película de ciencia ficción y conversatorio con docentes del programa de Ingeniería.',
    requisitos: ['Entrada libre hasta completar aforo.'],
  },
];

// Inscripciones iniciales de la alumna de ejemplo.
export const INSCRIPCIONES_INICIALES = [
  { id: 'insc-1', eventoId: 'evt-1', email: 'ana.alumna@correo.edu' },
  { id: 'insc-2', eventoId: 'evt-5', email: 'ana.alumna@correo.edu' },
  { id: 'insc-3', eventoId: 'evt-7', email: 'ana.alumna@correo.edu' },
];

export const ASISTENCIAS_INICIALES = {
  'evt-7': {
    'ana.alumna@correo.edu': 'asistio',
  },
};

// Lista de inscritos por evento (para la vista de asistencia).
export const INSCRITOS_POR_EVENTO = {
  'evt-1': [
    { nombre: 'Ana Gómez', email: 'ana.alumna@correo.edu' },
    { nombre: 'Diego Salazar', email: 'diego.salazar@correo.edu' },
    { nombre: 'Valentina Ríos', email: 'valentina.rios@correo.edu' },
    { nombre: 'Mateo Cárdenas', email: 'mateo.cardenas@correo.edu' },
    { nombre: 'Sofía Herrera', email: 'sofia.herrera@correo.edu' },
    { nombre: 'Julián Ospina', email: 'julian.ospina@correo.edu' },
    { nombre: 'Camila Restrepo', email: 'camila.restrepo@correo.edu' },
  ],
  'evt-5': [
    { nombre: 'Ana Gómez', email: 'ana.alumna@correo.edu' },
    { nombre: 'Andrés Beltrán', email: 'andres.beltran@correo.edu' },
    { nombre: 'Laura Quintero', email: 'laura.quintero@correo.edu' },
    { nombre: 'Tomás Villalba', email: 'tomas.villalba@correo.edu' },
  ],
  'evt-7': [
    { nombre: 'Ana Gómez', email: 'ana.alumna@correo.edu' },
    { nombre: 'Sara Molina', email: 'sara.molina@correo.edu' },
    { nombre: 'Felipe Duarte', email: 'felipe.duarte@correo.edu' },
  ],
};
