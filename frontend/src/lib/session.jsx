import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { USUARIOS_DEMO } from '../data/mockData.js';

const CLAVE = 'unievents.sesion';
const AuthContext = createContext(null);

function nombreDesdeEmail(email) {
  return email
    .split('@')[0]
    .replace(/[._-]+/g, ' ')
    .replace(/\b\w/g, (letra) => letra.toUpperCase());
}

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(() => {
    try {
      const guardado = localStorage.getItem(CLAVE);
      return guardado ? JSON.parse(guardado) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (usuario) {
      localStorage.setItem(CLAVE, JSON.stringify(usuario));
    } else {
      localStorage.removeItem(CLAVE);
    }
  }, [usuario]);

  function iniciarSesion(email, password) {
    const correo = (email ?? '').trim().toLowerCase();
    if (!correo || !password) {
      throw new Error('Completa el correo y la contraseña.');
    }
    if (password.length < 6) {
      throw new Error('La contraseña debe tener al menos 6 caracteres.');
    }

    const demo = USUARIOS_DEMO.find((u) => u.email === correo);
    const nuevo = demo ?? {
      email: correo,
      nombre: nombreDesdeEmail(correo),
      rol: 'alumno',
    };
    setUsuario(nuevo);
    return nuevo;
  }

  function registrarse({ nombre, email, password }) {
    const correo = (email ?? '').trim().toLowerCase();
    if ((password ?? '').length < 8) {
      throw new Error('La contraseña debe tener al menos 8 caracteres.');
    }

    const nuevo = {
      email: correo,
      nombre: (nombre ?? '').trim() || nombreDesdeEmail(correo),
      rol: 'alumno',
    };
    setUsuario(nuevo);
    return nuevo;
  }

  function cerrarSesion() {
    setUsuario(null);
  }

  const valor = useMemo(
    () => ({ usuario, iniciarSesion, registrarse, cerrarSesion }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [usuario]
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const contexto = useContext(AuthContext);
  if (!contexto) {
    throw new Error('useAuth se debe usar dentro de AuthProvider');
  }
  return contexto;
}
