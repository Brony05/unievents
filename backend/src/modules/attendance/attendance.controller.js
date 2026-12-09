import { marcarAsistenciaSchema } from './attendance.dto.js';
import { marcarAsistencia } from './attendance.service.js';

export async function marcar(req, res) {
  const { asistio } = marcarAsistenciaSchema.parse(req.body);
  const asistencia = await marcarAsistencia(req.params.inscriptionId, asistio, req.user);

  res.json({ asistencia });
}
