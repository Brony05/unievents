import express from 'express';
import cookieParser from 'cookie-parser';
import { ZodError } from 'zod';
import { authRouter } from './modules/auth/auth.routes.js';
import { eventRouter } from './modules/events/event.routes.js';
import { inscriptionRouter } from './modules/inscriptions/inscription.routes.js';
import { attendanceRouter } from './modules/attendance/attendance.routes.js';
import { reportRouter } from './modules/reports/report.routes.js';import { HttpError } from './lib/http-error.js';

export const app = express();

app.use(express.json());
app.use(cookieParser());

app.get('/health', (req, res) => {
  res.json({ ok: true });
});

app.use('/auth', authRouter);
app.use('/events', eventRouter);
app.use('/inscriptions', inscriptionRouter);
app.use('/attendance', attendanceRouter);
app.use('/reports', reportRouter);

// Ruta no encontrada.
app.use((req, res) => {
  res.status(404).json({ error: { mensaje: 'Ruta no encontrada.' } });
});

// Manejador de errores. Express 5 envia aqui los errores de funciones async.
export function manejarErrores(error, req, res, next) {
  if (error instanceof ZodError) {
    const detalles = {};
    for (const problema of error.issues) {
      const campo = problema.path[0] ?? 'formulario';
      if (!detalles[campo]) detalles[campo] = problema.message;
    }
    return res.status(400).json({ error: { mensaje: 'Datos invalidos.', detalles } });
  }

  if (error instanceof HttpError) {
    return res.status(error.status).json({
      error: { mensaje: error.message, detalles: error.detalles },
    });
  }

  if (error?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { mensaje: 'El cuerpo debe ser JSON valido.' } });
  }

  console.error('ERROR_NO_CONTROLADO', error);
  return res.status(500).json({ error: { mensaje: 'Error interno del servidor.' } });
}

app.use(manejarErrores);
