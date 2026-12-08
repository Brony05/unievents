import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../lib/session.jsx';
import { useData } from '../lib/store.jsx';
import { fechaCorta, etiquetaTipo } from '../lib/format.js';

const ETIQUETAS_ASISTENCIA = {
  asistio: { texto: 'Asistió', clase: 'badge-ok' },
  falto: { texto: 'No asistió', clase: 'badge-danger' },
  pendiente: { texto: 'Pendiente', clase: 'badge-muted' },
};

export default function MyInscriptions() {
  const { usuario } = useAuth();
  const { misInscripciones, cancelarInscripcion } = useData();
  const [aviso, setAviso] = useState(null);

  const inscripciones = misInscripciones(usuario.email);

  function cancelar(eventoId) {
    try {
      cancelarInscripcion(eventoId, usuario.email);
      setAviso('Inscripción cancelada. El cupo quedó libre.');
    } catch (fallo) {
      setAviso(fallo.message);
    }
  }

  return (
    <div className="container">
      <div className="page-head">
        <div>
          <h1>Mis inscripciones</h1>
          <p>Historial de los eventos en los que te inscribiste.</p>
        </div>
        <Link className="btn btn-outline" to="/">
          Buscar más eventos
        </Link>
      </div>

      {aviso && <div className="alert alert-ok">{aviso}</div>}

      {inscripciones.length === 0 ? (
        <div className="empty">
          <h3>Todavía no tienes inscripciones</h3>
          <p>Explora el catálogo y elige tu primer evento.</p>
          <Link className="btn btn-primary mt-2" to="/">
            Ver eventos
          </Link>
        </div>
      ) : (
        <div className="panel">
          <div className="panel-head">
            <h2>Eventos inscritos</h2>
            <span className="badge badge-info">{inscripciones.length} en total</span>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Evento</th>
                  <th>Tipo</th>
                  <th>Fecha</th>
                  <th>Asistencia</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {inscripciones.map(({ id, evento, asistencia }) => {
                  const etiqueta = ETIQUETAS_ASISTENCIA[asistencia] ?? ETIQUETAS_ASISTENCIA.pendiente;
                  return (
                    <tr key={id}>
                      <td>
                        <Link to={`/eventos/${evento.id}`}>
                          <strong>{evento.titulo}</strong>
                        </Link>
                        <div className="small muted">📍 {evento.lugar}</div>
                      </td>
                      <td>{etiquetaTipo(evento.tipo)}</td>
                      <td>{fechaCorta(evento.fecha)}</td>
                      <td>
                        <span className={`badge ${etiqueta.clase}`}>{etiqueta.texto}</span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div className="row" style={{ justifyContent: 'flex-end' }}>
                          <Link className="btn btn-outline btn-sm" to={`/eventos/${evento.id}`}>
                            Ver
                          </Link>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => cancelar(evento.id)}
                          >
                            Cancelar
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
