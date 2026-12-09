import { reportePersonal } from './report.service.js';

export async function miParticipacion(req, res) {
  const reporte = await reportePersonal(req.user.userId);

  res.json(reporte);
}
