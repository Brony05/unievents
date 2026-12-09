import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/session.jsx';
import { iniciales } from '../lib/format.js';
import { ROLES } from '../data/mockData.js';

const enlaces = [
  { a: '/', texto: 'Eventos' },
  { a: '/mis-inscripciones', texto: 'Mis inscripciones', conSesion: true },
  { a: '/eventos/nuevo', texto: 'Crear evento', roles: ['organizador', 'administrador'] },
  { a: '/asistencia', texto: 'Asistencia', roles: ['organizador', 'administrador'] },
  { a: '/reportes', texto: 'Mis reportes', conSesion: true },
  { a: '/reportes/global', texto: 'Reportes globales', roles: ['administrador'] },
];

export default function Layout() {
  const { usuario, cerrarSesion } = useAuth();
  const navegar = useNavigate();

  function salir() {
    cerrarSesion();
    navegar('/');
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <Link className="brand" to="/">
            <span className="brand-mark">UE</span>
            UniEvents
          </Link>

          <nav className="nav">
            {enlaces
              .filter((enlace) => {
                if (enlace.conSesion && !usuario) return false;
                if (enlace.roles && !enlace.roles.includes(usuario?.rol)) return false;
                return true;
              })
              .map((enlace) => (
                <NavLink key={enlace.a} to={enlace.a} end>
                  {enlace.texto}
                </NavLink>
              ))}
          </nav>

          {usuario ? (
            <div className="user-area">
              <div className="user-chip">
                <span className="avatar">{iniciales(usuario.nombre)}</span>
                <span className="user-meta">
                  <strong>{usuario.nombre}</strong>
                  <span>{ROLES[usuario.rol]}</span>
                </span>
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={salir}>
                Salir
              </button>
            </div>
          ) : (
            <div className="user-area">
              <Link className="btn btn-outline btn-sm" to="/registro">
                Registrarme
              </Link>
              <Link className="btn btn-primary btn-sm" to="/login">
                Iniciar sesión
              </Link>
            </div>
          )}
        </div>
      </header>

      <main style={{ flex: 1 }}>
        <Outlet />
      </main>

      <footer className="footer">
        <div className="footer-inner">
          <span>UniEvents · Gestión de eventos institucionales</span>
          <span>Prototipo de interfaz con datos de ejemplo</span>
        </div>
      </footer>
    </div>
  );
}
