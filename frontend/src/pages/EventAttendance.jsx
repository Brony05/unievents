import { useMemo, useState } from 'react';
import { useAuth } from '../lib/session.jsx';
import { useData } from '../lib/store.jsx';
import { INSCRITOS_POR_EVENTO } from '../data/mockData.js';
import { fechaCorta, iniciales } from '../lib/format.js';

export default function EventAttendance() {
  const { usuario } = useAuth();
  const { eventos, estadoAsistencia, marcarAsistencia } = useData();

  const eventosConLista = useMemo(
    () => eventos.filter((evento) => INSCRITOS_POR_EVENTO[evento.id]?.length),
    [eventos]
  );

  const [eventoId, setEventoId] = useState(eventosConLista[0]?.id ?? '');
  const evento = eventos.find((item) => item.id === eventoId);

  const inscritos = INSCRITOS_POR_EVENTO[eventoId] ?? [];
  const asistentes = inscritos.filter(
    (persona) => estadoAsistencia(eventoId, persona.email) === 'asistio'
  ).length;
  const ausentes = inscritos.filter(
    (persona) => estadoAsistencia(eventoId, persona.email) === 'falto'
  ).length;
  const pendientes = inscritos.length - asistentes - ausentes;

  function marcar(email, estado) {
    marcarAsistencia(eventoId, email, estado);
  }

  function marcarTodos(estado) {
    inscritos.forEach((persona) => marcarAsistencia(eventoId, persona.email, estado));
  }

  return (
    <div className="container">
      <div className="page-head">
        <div>
          <h1>Control de asistencia</h1>
          <p>
            {usuario.rol === 'administrador'
              ? 'Puedes marcar asistencia en cualquier evento.'
              : 'Marca la asistencia de los inscritos en tus eventos.'}
          </p>
        </div>
      </div>

      <div className="filters">
        <select
          className="select"
          value={eventoId}
          onChange={(eventoSelect) => setEventoId(eventoSelect.target.value)}
          aria-label="Elegir evento"
        >
          {eventosConLista.map((item) => (
            <option key={item.id} value={item.id}>
              {item.titulo}
            </option>
          ))}
        </select>

        <div className="row" style={{ marginLeft: 'auto' }}>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => marcarTodos('asistio')}
          >
            Marcar todos como asistió
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => marcarTodos('pendiente')}
          >
            Reiniciar
          </button>
        </div>
      </div>

      {evento && (
        <div className="stat-grid">
          <div className="stat">
            <span>Inscritos</span>
            <strong>{inscritos.length}</strong>
            <small>{fechaCorta(evento.fecha)}</small>
          </div>
          <div className="stat">
            <span>Asistieron</span>
            <strong>{asistentes}</strong>
            <small>{inscritos.length ? Math.round((asistentes / inscritos.length) * 100) : 0}% del total</small>
          </div>
          <div className="stat">
            <span>No asistieron</span>
            <strong>{ausentes}</strong>
            <small>Marcados manualmente</small>
          </div>
          <div className="stat">
            <span>Pendientes</span>
            <strong>{pendientes}</strong>
            <small>Sin marcar</small>
          </div>
        </div>
      )}

      <div className="panel">
        <div className="panel-head">
          <h2>Inscritos al evento</h2>
          <span className="badge badge-muted">{inscritos.length} personas</span>
        </div>

        {inscritos.length === 0 ? (
          <div className="empty">
            <h3>Sin inscritos todavía</h3>
            <p>Este evento aún no tiene personas inscritas.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Estudiante</th>
                  <th>Correo</th>
                  <th>Estado</th>
                  <th style={{ textAlign: 'right' }}>Marcar</th>
                </tr>
              </thead>
              <tbody>
                {inscritos.map((persona) => {
                  const estado = estadoAsistencia(eventoId, persona.email);
                  return (
                    <tr key={persona.email}>
                      <td>
                        <div className="row" style={{ gap: '0.55rem' }}>
                          <span className="avatar">{iniciales(persona.nombre)}</span>
                          <strong>{persona.nombre}</strong>
                        </div>
                      </td>
                      <td className="small muted">{persona.email}</td>
                      <td>
                        <span
                          className={`badge ${
                            estado === 'asistio'
                              ? 'badge-ok'
                              : estado === 'falto'
                                ? 'badge-danger'
                                : 'badge-muted'
                          }`}
                        >
                          {estado === 'asistio'
                            ? 'Asistió'
                            : estado === 'falto'
                              ? 'No asistió'
                              : 'Pendiente'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div className="row" style={{ justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            className={`btn btn-sm ${estado === 'asistio' ? 'btn-primary' : 'btn-outline'}`}
                            onClick={() => marcar(persona.email, 'asistio')}
                          >
                            Asistió
                          </button>
                          <button
                            type="button"
                            className={`btn btn-sm ${estado === 'falto' ? 'btn-danger' : 'btn-outline'}`}
                            onClick={() => marcar(persona.email, 'falto')}
                          >
                            No asistió
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
