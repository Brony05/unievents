import { Link } from 'react-router-dom';
import { useAuth } from '../lib/session.jsx';
import { useData } from '../lib/store.jsx';
import { etiquetaTipo, fechaCorta } from '../lib/format.js';

export default function MyReports() {
  const { usuario } = useAuth();
  const { misInscripciones } = useData();

  const inscripciones = misInscripciones(usuario.email);
  const asistidos = inscripciones.filter((item) => item.asistencia === 'asistio').length;
  const pendientes = inscripciones.filter((item) => item.asistencia === 'pendiente').length;
  const tasa = inscripciones.length ? Math.round((asistidos / inscripciones.length) * 100) : 0;

  return (
    <div className="container">
      <div className="page-head">
        <div>
          <h1>Mi participación</h1>
          <p>Resumen de los eventos en los que participaste, {usuario.nombre}.</p>
        </div>
        <Link className="btn btn-outline" to="/">
          Inscribirme a otro evento
        </Link>
      </div>

      <div className="stat-grid">
        <div className="stat">
          <span>Eventos inscritos</span>
          <strong>{inscripciones.length}</strong>
          <small>Historial completo</small>
        </div>
        <div className="stat">
          <span>Asistencias confirmadas</span>
          <strong>{asistidos}</strong>
          <small>Tasa de {tasa}%</small>
        </div>
        <div className="stat">
          <span>Pendientes de marcar</span>
          <strong>{pendientes}</strong>
          <small>El organizador aún no marcó</small>
        </div>
        <div className="stat">
          <span>Tipos de evento</span>
          <strong>{new Set(inscripciones.map((item) => item.evento.tipo)).size}</strong>
          <small>Variedad de actividades</small>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h2>Historial detallado</h2>
        </div>

        {inscripciones.length === 0 ? (
          <div className="empty">
            <h3>Sin actividad todavía</h3>
            <p>Cuando te inscribas a un evento, aparecerá aquí.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Evento</th>
                  <th>Tipo</th>
                  <th>Fecha</th>
                  <th>Asistencia</th>
                </tr>
              </thead>
              <tbody>
                {inscripciones.map(({ id, evento, asistencia }) => (
                  <tr key={id}>
                    <td>
                      <Link to={`/eventos/${evento.id}`}>
                        <strong>{evento.titulo}</strong>
                      </Link>
                    </td>
                    <td>{etiquetaTipo(evento.tipo)}</td>
                    <td>{fechaCorta(evento.fecha)}</td>
                    <td>
                      <span
                        className={`badge ${
                          asistencia === 'asistio'
                            ? 'badge-ok'
                            : asistencia === 'falto'
                              ? 'badge-danger'
                              : 'badge-muted'
                        }`}
                      >
                        {asistencia === 'asistio'
                          ? 'Asistió'
                          : asistencia === 'falto'
                            ? 'No asistió'
                            : 'Pendiente'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
