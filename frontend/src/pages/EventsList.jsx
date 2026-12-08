import { useMemo, useState } from 'react';
import EventCard from '../components/EventCard.jsx';
import { useData } from '../lib/store.jsx';
import { esFuturo } from '../lib/format.js';
import { TIPOS } from '../data/mockData.js';

export default function EventsList() {
  const { eventos } = useData();
  const [texto, setTexto] = useState('');
  const [tipo, setTipo] = useState('todos');
  const [momento, setMomento] = useState('proximos');

  const filtrados = useMemo(() => {
    const busqueda = texto.trim().toLowerCase();

    return eventos.filter((evento) => {
      if (tipo !== 'todos' && evento.tipo !== tipo) return false;

      const futuro = esFuturo(evento.fecha);
      if (momento === 'proximos' && !futuro) return false;
      if (momento === 'pasados' && futuro) return false;

      if (!busqueda) return true;
      return [evento.titulo, evento.lugar, evento.organizador]
        .join(' ')
        .toLowerCase()
        .includes(busqueda);
    });
  }, [eventos, texto, tipo, momento]);

  const totalInscritos = eventos.reduce((suma, evento) => suma + evento.inscritos, 0);

  return (
    <div className="container">
      <section className="hero">
        <h1>Descubre los eventos de tu institución</h1>
        <p>
          Inscríbete en un par de clics. Los cupos se actualizan al instante y puedes cancelar
          cuando lo necesites.
        </p>
        <div className="hero-stats">
          <div>
            <strong>{eventos.length}</strong>
            <span>Eventos activos</span>
          </div>
          <div>
            <strong>{totalInscritos}</strong>
            <span>Inscripciones</span>
          </div>
          <div>
            <strong>5</strong>
            <span>Módulos de gestión</span>
          </div>
        </div>
      </section>

      <div className="filters">
        <div className="search">
          <span>🔍</span>
          <input
            type="search"
            placeholder="Buscar por nombre, lugar u organizador"
            value={texto}
            onChange={(evento) => setTexto(evento.target.value)}
            aria-label="Buscar eventos"
          />
        </div>

        <select
          className="select"
          value={tipo}
          onChange={(evento) => setTipo(evento.target.value)}
          aria-label="Filtrar por tipo"
        >
          <option value="todos">Todos los tipos</option>
          {TIPOS.map((opcion) => (
            <option key={opcion.id} value={opcion.id}>
              {opcion.etiqueta}
            </option>
          ))}
        </select>

        <select
          className="select"
          value={momento}
          onChange={(evento) => setMomento(evento.target.value)}
          aria-label="Filtrar por fecha"
        >
          <option value="proximos">Próximos</option>
          <option value="pasados">Ya realizados</option>
          <option value="todos">Todas las fechas</option>
        </select>
      </div>

      <div className="chips">
        <button
          type="button"
          className={`chip ${tipo === 'todos' ? 'active' : ''}`}
          onClick={() => setTipo('todos')}
        >
          Todos
        </button>
        {TIPOS.map((opcion) => (
          <button
            key={opcion.id}
            type="button"
            className={`chip ${tipo === opcion.id ? 'active' : ''}`}
            onClick={() => setTipo(opcion.id)}
          >
            {opcion.etiqueta}
          </button>
        ))}
      </div>

      <div className="page-head">
        <div>
          <h1 style={{ fontSize: '1.25rem' }}>Catálogo de eventos</h1>
          <p>
            {filtrados.length} {filtrados.length === 1 ? 'resultado' : 'resultados'}
          </p>
        </div>
      </div>

      {filtrados.length === 0 ? (
        <div className="empty">
          <h3>No hay eventos con esos filtros</h3>
          <p>Prueba con otro tipo de evento o cambia las fechas.</p>
        </div>
      ) : (
        <div className="grid-cards">
          {filtrados.map((evento) => (
            <EventCard key={evento.id} evento={evento} />
          ))}
        </div>
      )}
    </div>
  );
}
