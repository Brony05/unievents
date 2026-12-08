import { useState } from 'react';
import { useData } from '../lib/store.jsx';
import { etiquetaTipo, fechaCorta } from '../lib/format.js';

export default function GlobalReports() {
  const { eventos } = useData();
  const [aviso, setAviso] = useState('');

  const totalInscritos = eventos.reduce((suma, evento) => suma + evento.inscritos, 0);
  const totalCupos = eventos.reduce((suma, evento) => suma + evento.cupo, 0);
  const ocupacion = totalCupos ? Math.round((totalInscritos / totalCupos) * 100) : 0;
  const eventosLlenos = eventos.filter((evento) => evento.inscritos >= evento.cupo).length;

  const populares = [...eventos]
    .sort((a, b) => b.inscritos / b.cupo - a.inscritos / a.cupo)
    .slice(0, 5);

  const porTipo = eventos.reduce((acumulado, evento) => {
    acumulado[evento.tipo] = (acumulado[evento.tipo] ?? 0) + evento.inscritos;
    return acumulado;
  }, {});

  function exportar(formato) {
    setAviso(`La exportación a ${formato} se habilitará cuando el backend entregue los datos reales.`);
    setTimeout(() => setAviso(''), 4000);
  }

  return (
    <div className="container">
      <div className="page-head">
        <div>
          <h1>Reportes globales</h1>
          <p>Vista del administrador: métricas de todos los eventos.</p>
        </div>
        <div className="row">
          <button type="button" className="btn btn-outline" onClick={() => exportar('CSV')}>
            Exportar CSV
          </button>
          <button type="button" className="btn btn-primary" onClick={() => exportar('PDF')}>
            Exportar PDF
          </button>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat">
          <span>Eventos</span>
          <strong>{eventos.length}</strong>
          <small>{eventosLlenos} con cupo agotado</small>
        </div>
        <div className="stat">
          <span>Inscripciones</span>
          <strong>{totalInscritos}</strong>
          <small>De {totalCupos} cupos</small>
        </div>
        <div className="stat">
          <span>Ocupación promedio</span>
          <strong>{ocupacion}%</strong>
          <small>Capacidad utilizada</small>
        </div>
        <div className="stat">
          <span>Tipos activos</span>
          <strong>{Object.keys(porTipo).length}</strong>
          <small>Académico, cultural, deportivo y tecnología</small>
        </div>
      </div>

      <div className="split">
        <div className="panel">
          <div className="panel-head">
            <h2>Eventos más populares</h2>
            <span className="badge badge-info">Ocupación</span>
          </div>

          {populares.map((evento) => {
            const ocupacionEvento = Math.min(
              Math.round((evento.inscritos / evento.cupo) * 100),
              100
            );
            return (
              <div className="bar-row" key={evento.id}>
                <span title={evento.titulo}>{evento.titulo}</span>
                <div className="bar">
                  <i style={{ width: `${ocupacionEvento}%` }} />
                </div>
                <span className="muted small" style={{ textAlign: 'right' }}>
                  {ocupacionEvento}%
                </span>
              </div>
            );
          })}
        </div>

        <div className="panel">
          <div className="panel-head">
            <h2>Inscritos por tipo</h2>
          </div>

          {Object.entries(porTipo).map(([tipo, cantidad]) => {
            const maximo = Math.max(...Object.values(porTipo));
            return (
              <div className="bar-row" key={tipo} style={{ gridTemplateColumns: '110px 1fr 46px' }}>
                <span>{etiquetaTipo(tipo)}</span>
                <div className="bar">
                  <i style={{ width: `${Math.round((cantidad / maximo) * 100)}%` }} />
                </div>
                <span className="muted small" style={{ textAlign: 'right' }}>
                  {cantidad}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="panel mt-3">
        <div className="panel-head">
          <h2>Todos los eventos</h2>
          <span className="badge badge-muted">{eventos.length} registros</span>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Evento</th>
                <th>Tipo</th>
                <th>Fecha</th>
                <th>Inscritos</th>
                <th>Cupo</th>
                <th>Ocupación</th>
              </tr>
            </thead>
            <tbody>
              {eventos.map((evento) => {
                const porcentaje = Math.min(Math.round((evento.inscritos / evento.cupo) * 100), 100);
                return (
                  <tr key={evento.id}>
                    <td>
                      <strong>{evento.titulo}</strong>
                    </td>
                    <td>{etiquetaTipo(evento.tipo)}</td>
                    <td>{fechaCorta(evento.fecha)}</td>
                    <td>{evento.inscritos}</td>
                    <td>{evento.cupo}</td>
                    <td>
                      <span className={`badge ${porcentaje === 100 ? 'badge-warn' : 'badge-ok'}`}>
                        {porcentaje}%
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {aviso && <div className="toast">{aviso}</div>}
    </div>
  );
}
