import { useState } from 'react';
import { Link } from 'react-router-dom';
import { TIPOS_EVENTO, crearEvento, crearEventoSchema } from '../lib/eventsApi.js';

const FORMULARIO = {
  titulo: '',
  descripcion: '',
  tipo: 'ACADEMICO',
  fecha: '',
  horaInicio: '',
  horaFin: '',
  lugar: '',
  cupo: '',
  estado: 'PUBLICADO',
};

function fechaDeHoy() {
  return new Date().toISOString().slice(0, 10);
}

export default function CreateEvent() {
  const [form, setForm] = useState(FORMULARIO);
  const [errores, setErrores] = useState({});
  const [error, setError] = useState('');
  const [creado, setCreado] = useState(null);
  const [enviando, setEnviando] = useState(false);

  function cambiar(campo) {
    return (evento) => setForm((actual) => ({ ...actual, [campo]: evento.target.value }));
  }

  async function enviar(evento) {
    evento.preventDefault();
    setErrores({});
    setError('');

    const resultado = crearEventoSchema.safeParse(form);
    if (!resultado.success) {
      const nuevos = {};
      for (const problema of resultado.error.issues) {
        const campo = problema.path[0] ?? 'form';
        if (!nuevos[campo]) nuevos[campo] = problema.message;
      }
      setErrores(nuevos);
      return;
    }

    setEnviando(true);
    try {
      const nuevo = await crearEvento(resultado.data);
      setCreado(nuevo);
      setForm(FORMULARIO);
    } catch (fallo) {
      setError(fallo.message);
      if (fallo.detalles) {
        setErrores(fallo.detalles);
      }
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="container">
      <div className="crumbs">
        <Link to="/">Eventos</Link> / Crear evento
      </div>

      <div className="page-head">
        <div>
          <h1 style={{ fontSize: '1.25rem' }}>Crear evento</h1>
          <p>Solo organizadores y administradores pueden publicar eventos.</p>
        </div>
      </div>

      {creado && (
        <div className="alert alert-ok">
          Evento «{creado.titulo}» creado (id {creado.id}). Estado: {creado.estado}.
          <div className="small mt-1">
            El catálogo todavía usa datos de ejemplo, así que el evento se verá ahí cuando se
            conecte la API.
          </div>
        </div>
      )}

      {error && <div className="alert alert-error">{error}</div>}

      <form className="panel" onSubmit={enviar} noValidate style={{ maxWidth: 760 }}>
        <div className="field">
          <label htmlFor="titulo">Título</label>
          <input
            id="titulo"
            value={form.titulo}
            onChange={cambiar('titulo')}
            maxLength={150}
            placeholder="Nombre del evento"
          />
          {errores.titulo && <div className="hint" style={{ color: '#c0392b' }}>{errores.titulo}</div>}
        </div>

        <div className="field">
          <label htmlFor="descripcion">Descripción</label>
          <textarea
            id="descripcion"
            rows={4}
            value={form.descripcion}
            onChange={cambiar('descripcion')}
            maxLength={2000}
            placeholder="Describe la actividad (mínimo 10 caracteres)"
          />
          {errores.descripcion && (
            <div className="hint" style={{ color: '#c0392b' }}>{errores.descripcion}</div>
          )}
        </div>

        <div style={{ display: 'grid', gap: '0.9rem', gridTemplateColumns: '1fr 1fr' }}>
          <div className="field">
            <label htmlFor="tipo">Tipo</label>
            <select id="tipo" className="select" value={form.tipo} onChange={cambiar('tipo')}>
              {TIPOS_EVENTO.map((opcion) => (
                <option key={opcion.id} value={opcion.id}>
                  {opcion.etiqueta}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="lugar">Lugar</label>
            <input
              id="lugar"
              value={form.lugar}
              onChange={cambiar('lugar')}
              maxLength={100}
              placeholder="Auditorio, sala o espacio"
            />
            {errores.lugar && (
              <div className="hint" style={{ color: '#c0392b' }}>{errores.lugar}</div>
            )}
          </div>

          <div className="field">
            <label htmlFor="fecha">Fecha</label>
            <input
              id="fecha"
              type="date"
              min={fechaDeHoy()}
              value={form.fecha}
              onChange={cambiar('fecha')}
            />
            {errores.fecha && (
              <div className="hint" style={{ color: '#c0392b' }}>{errores.fecha}</div>
            )}
          </div>

          <div className="field">
            <label htmlFor="cupo">Cupo máximo</label>
            <input
              id="cupo"
              type="number"
              min={1}
              max={10000}
              value={form.cupo}
              onChange={cambiar('cupo')}
              placeholder="Ej. 40"
            />
            {errores.cupo && (
              <div className="hint" style={{ color: '#c0392b' }}>{errores.cupo}</div>
            )}
          </div>

          <div className="field">
            <label htmlFor="horaInicio">Hora de inicio</label>
            <input
              id="horaInicio"
              type="time"
              value={form.horaInicio}
              onChange={cambiar('horaInicio')}
            />
            {errores.horaInicio && (
              <div className="hint" style={{ color: '#c0392b' }}>{errores.horaInicio}</div>
            )}
          </div>

          <div className="field">
            <label htmlFor="horaFin">Hora de fin</label>
            <input id="horaFin" type="time" value={form.horaFin} onChange={cambiar('horaFin')} />
            {errores.horaFin && (
              <div className="hint" style={{ color: '#c0392b' }}>{errores.horaFin}</div>
            )}
          </div>
        </div>

        <div className="field">
          <label htmlFor="estado">Estado inicial</label>
          <select id="estado" className="select" value={form.estado} onChange={cambiar('estado')}>
            <option value="PUBLICADO">Publicado (visible en el catálogo)</option>
            <option value="BORRADOR">Borrador (solo lo ves tú)</option>
          </select>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
          <button type="submit" className="btn btn-primary" disabled={enviando}>
            {enviando ? 'Guardando…' : 'Crear evento'}
          </button>
          <Link className="btn btn-outline" to="/">
            Cancelar
          </Link>
        </div>

        <p className="small muted mt-2">
          El evento se guarda en el servidor con POST /events. El organizador queda asignado a tu
          cuenta.
        </p>
      </form>
    </div>
  );
}
