import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../lib/session.jsx';
import { useData } from '../lib/store.jsx';
import { esFuturo, etiquetaTipo, fechaLarga } from '../lib/format.js';

export default function EventDetail() {
  const { id } = useParams();
  const { usuario } = useAuth();
  const { obtenerEvento, cuposDisponibles, estaInscrito, inscribirse, cancelarInscripcion } =
    useData();
  const [mensaje, setMensaje] = useState(null);

  const evento = obtenerEvento(id);

  if (!evento) {
    return (
      <div className="container">
        <div className="empty">
          <h3>Evento no encontrado</h3>
          <p>El evento que buscas no existe o fue eliminado.</p>
          <Link className="btn btn-primary mt-2" to="/">
            Ver el catálogo
          </Link>
        </div>
      </div>
    );
  }

  const disponibles = cuposDisponibles(evento);
  const porcentaje = Math.min(Math.round((evento.inscritos / evento.cupo) * 100), 100);
  const inscrito = usuario ? estaInscrito(evento.id, usuario.email) : false;
  const abierto = esFuturo(evento.fecha);

  function inscribirme() {
    try {
      inscribirse(evento.id, usuario.email);
      setMensaje({ tipo: 'ok', texto: 'Inscripción confirmada. ¡Nos vemos allí!' });
    } catch (fallo) {
      setMensaje({ tipo: 'error', texto: fallo.message });
    }
  }

  function cancelar() {
    try {
      cancelarInscripcion(evento.id, usuario.email);
      setMensaje({ tipo: 'ok', texto: 'Cancelaste tu inscripción. El cupo quedó libre.' });
    } catch (fallo) {
      setMensaje({ tipo: 'error', texto: fallo.message });
    }
  }

  return (
    <div className="container">
      <div className="crumbs">
        <Link to="/">Eventos</Link> / {evento.titulo}
      </div>

      <header className={`detail-hero cover-${evento.tipo}`}>
        <span className="type-badge">{etiquetaTipo(evento.tipo)}</span>
        <h1 className="mt-2">{evento.titulo}</h1>
        <div className="meta-row" style={{ marginTop: '0.6rem' }}>
          <span className="meta">📅 {fechaLarga(evento.fecha)}</span>
          <span className="meta">
            🕒 {evento.horaInicio} – {evento.horaFin}
          </span>
          <span className="meta">📍 {evento.lugar}</span>
        </div>
      </header>

      <div className="detail-grid">
        <div>
          <section className="panel">
            <h2 style={{ fontSize: '1.1rem' }}>Sobre el evento</h2>
            <p className="muted">{evento.descripcion}</p>

            {evento.requisitos?.length > 0 && (
              <>
                <h3 style={{ fontSize: '0.95rem', marginTop: '1rem' }}>Requisitos</h3>
                <ul className="bullets">
                  {evento.requisitos.map((requisito) => (
                    <li key={requisito}>{requisito}</li>
                  ))}
                </ul>
              </>
            )}

            <dl className="info-list">
              <div>
                <dt>Organiza</dt>
                <dd>{evento.organizador}</dd>
              </div>
              <div>
                <dt>Tipo</dt>
                <dd>{etiquetaTipo(evento.tipo)}</dd>
              </div>
              <div>
                <dt>Lugar</dt>
                <dd>{evento.lugar}</dd>
              </div>
              <div>
                <dt>Estado</dt>
                <dd>{abierto ? 'Inscripciones abiertas' : 'Evento realizado'}</dd>
              </div>
            </dl>
          </section>
        </div>

        <aside className="panel">
          <h2 style={{ fontSize: '1.05rem' }}>Inscripción</h2>

          <div className="cupos-label">
            <span>{disponibles === 0 ? 'Sin cupos disponibles' : `${disponibles} cupos libres`}</span>
            <span>
              {evento.inscritos} de {evento.cupo}
            </span>
          </div>
          <div className="progress" style={{ height: 10 }}>
            <div
              className={`progress-bar ${disponibles === 0 ? 'full' : ''}`}
              style={{ width: `${porcentaje}%` }}
            />
          </div>

          {mensaje && (
            <div className={`alert ${mensaje.tipo === 'ok' ? 'alert-ok' : 'alert-error'} mt-2`}>
              {mensaje.texto}
            </div>
          )}

          <div className="mt-2" style={{ display: 'grid', gap: '0.5rem' }}>
            {!usuario && (
              <>
                <p className="small muted">Inicia sesión para inscribirte.</p>
                <Link className="btn btn-primary btn-block" to="/login">
                  Iniciar sesión
                </Link>
              </>
            )}

            {usuario && inscrito && (
              <>
                <span className="badge badge-ok">Estás inscrito</span>
                <button type="button" className="btn btn-danger btn-block" onClick={cancelar}>
                  Cancelar inscripción
                </button>
              </>
            )}

            {usuario && !inscrito && (
              <button
                type="button"
                className="btn btn-primary btn-block"
                onClick={inscribirme}
                disabled={disponibles === 0 || !abierto}
              >
                {disponibles === 0 ? 'Cupos agotados' : abierto ? 'Inscribirme' : 'Evento cerrado'}
              </button>
            )}

            {(usuario?.rol === 'organizador' || usuario?.rol === 'administrador') && (
              <Link className="btn btn-outline btn-block" to="/asistencia">
                Gestionar asistencia
              </Link>
            )}
          </div>

          <p className="small muted mt-2">
            La inscripción se guarda en el servidor con control de cupos. Si dos personas piden el
            último cupo, solo una lo obtiene.
          </p>
        </aside>
      </div>
    </div>
  );
}
