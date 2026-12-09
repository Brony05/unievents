import { crearInscripcionSchema } from './inscription.dto.js';
import { inscribirUsuario } from './inscription.service.js';

export async function crear(req, res) {
  const { eventoId } = crearInscripcionSchema.parse(req.body);
  const inscripcion = await inscribirUsuario(req.user.userId, eventoId);

  res.status(201).json({ inscripcion });
}
