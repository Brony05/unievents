import { createContext, useContext, useMemo, useState } from 'react';
import {
  ASISTENCIAS_INICIALES,
  EVENTOS,
  INSCRIPCIONES_INICIALES,
} from '../data/mockData.js';

const DataContext = createContext(null);

export function DataProvider({ children }) {
  const [eventos, setEventos] = useState(EVENTOS);
  const [inscripciones, setInscripciones] = useState(INSCRIPCIONES_INICIALES);
  const [asistencias, setAsistencias] = useState(ASISTENCIAS_INICIALES);

  function obtenerEvento(id) {
    return eventos.find((evento) => evento.id === id) ?? null;
  }

  function estaInscrito(eventoId, email) {
    return inscripciones.some(
      (inscripcion) => inscripcion.eventoId === eventoId && inscripcion.email === email
    );
  }

  function cuposDisponibles(evento) {
    return Math.max(evento.cupo - evento.inscritos, 0);
  }

  function inscribirse(eventoId, email) {
    const evento = obtenerEvento(eventoId);
    if (!evento) {
      throw new Error('El evento no existe.');
    }
    if (estaInscrito(eventoId, email)) {
      throw new Error('Ya estás inscrito en este evento.');
    }
    if (cuposDisponibles(evento) <= 0) {
      throw new Error('No hay cupos disponibles para este evento.');
    }

    setInscripciones((actuales) => [
      ...actuales,
      { id: `insc-${Date.now()}`, eventoId, email },
    ]);
    setEventos((actuales) =>
      actuales.map((item) =>
        item.id === eventoId ? { ...item, inscritos: item.inscritos + 1 } : item
      )
    );
  }

  function cancelarInscripcion(eventoId, email) {
    const existe = estaInscrito(eventoId, email);
    if (!existe) {
      throw new Error('No tienes una inscripción en este evento.');
    }

    setInscripciones((actuales) =>
      actuales.filter(
        (inscripcion) => !(inscripcion.eventoId === eventoId && inscripcion.email === email)
      )
    );
    setEventos((actuales) =>
      actuales.map((item) =>
        item.id === eventoId
          ? { ...item, inscritos: Math.max(item.inscritos - 1, 0) }
          : item
      )
    );
  }

  function misInscripciones(email) {
    return inscripciones
      .filter((inscripcion) => inscripcion.email === email)
      .map((inscripcion) => ({
        ...inscripcion,
        evento: obtenerEvento(inscripcion.eventoId),
        asistencia: asistencias[inscripcion.eventoId]?.[inscripcion.email] ?? 'pendiente',
      }))
      .filter((inscripcion) => inscripcion.evento);
  }

  function estadoAsistencia(eventoId, email) {
    return asistencias[eventoId]?.[email] ?? 'pendiente';
  }

  function marcarAsistencia(eventoId, email, estado) {
    setAsistencias((actuales) => ({
      ...actuales,
      [eventoId]: {
        ...(actuales[eventoId] ?? {}),
        [email]: estado,
      },
    }));
  }

  const valor = useMemo(
    () => ({
      eventos,
      inscripciones,
      obtenerEvento,
      estaInscrito,
      cuposDisponibles,
      inscribirse,
      cancelarInscripcion,
      misInscripciones,
      estadoAsistencia,
      marcarAsistencia,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [eventos, inscripciones, asistencias]
  );

  return <DataContext.Provider value={valor}>{children}</DataContext.Provider>;
}

export function useData() {
  const contexto = useContext(DataContext);
  if (!contexto) {
    throw new Error('useData se debe usar dentro de DataProvider');
  }
  return contexto;
}
