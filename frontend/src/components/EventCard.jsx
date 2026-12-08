import { Link } from 'react-router-dom';
import { etiquetaTipo, fechaCorta } from '../lib/format.js';

export default function EventCard({ evento }) {
  const disponibles = Math.max(evento.cupo - evento.inscritos, 0);
  const porcentaje = Math.min(Math.round((evento.inscritos / evento.cupo) * 100), 100);
  const lleno = disponibles === 0;

  return (
    <article className="event-card">
      <div className={`event-cover cover-${evento.tipo}`}>
        <span className="type-badge">{etiquetaTipo(evento.tipo)}</span>
      </div>

      <div className="event-body">
        <h3>
          <Link to={`/eventos/${evento.id}`}>{evento.titulo}</Link>
        </h3>

        <div className="meta-row">
          <span className="meta">📅 {fechaCorta(evento.fecha)}</span>
          <span className="meta">🕒 {evento.horaInicio}</span>
        </div>
        <span className="meta">📍 {evento.lugar}</span>

        <div className="event-foot">
          <div className="cupos">
            <div className="cupos-label">
              <span>{lleno ? 'Sin cupos' : `${disponibles} cupos libres`}</span>
              <span>
                {evento.inscritos}/{evento.cupo}
              </span>
            </div>
            <div className="progress">
              <div
                className={`progress-bar ${lleno ? 'full' : ''}`}
                style={{ width: `${porcentaje}%` }}
              />
            </div>
          </div>

          <Link className="btn btn-outline btn-sm" to={`/eventos/${evento.id}`}>
            Ver
          </Link>
        </div>
      </div>
    </article>
  );
}
