import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/session.jsx';
import { ROLES, USUARIOS_DEMO } from '../data/mockData.js';

export default function Login() {
  const { iniciarSesion } = useAuth();
  const navegar = useNavigate();
  const ubicacion = useLocation();
  const destino = ubicacion.state?.desde ?? '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  function entrar(evento) {
    evento.preventDefault();
    try {
      iniciarSesion(email, password);
      navegar(destino, { replace: true });
    } catch (fallo) {
      setError(fallo.message);
    }
  }

  function entrarComoDemo(correo) {
    setError('');
    setEmail(correo);
    setPassword('demo1234');
    iniciarSesion(correo, 'demo1234');
    navegar(destino, { replace: true });
  }

  return (
    <div className="auth-wrap">
      <aside className="auth-aside">
        <Link className="brand" to="/" style={{ color: '#fff' }}>
          <span className="brand-mark">UE</span>
          UniEvents
        </Link>
        <h2>Todo lo que pasa en el campus, en un solo lugar.</h2>
        <p>Publica, inscríbete y controla la asistencia a los eventos institucionales.</p>
        <ul className="auth-points">
          <li>
            <i>✓</i> Catálogo con filtros por tipo, fecha y lugar.
          </li>
          <li>
            <i>✓</i> Inscripción con control de cupos en tiempo real.
          </li>
          <li>
            <i>✓</i> Asistencia y reportes para organizadores y administradores.
          </li>
        </ul>
      </aside>

      <div className="auth-main">
        <div className="auth-card">
          <h1>Iniciar sesión</h1>
          <p>Ingresa con tu correo institucional.</p>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={entrar} noValidate>
            <div className="field">
              <label htmlFor="email">Correo institucional</label>
              <input
                id="email"
                type="email"
                placeholder="nombre.apellido@correo.edu"
                value={email}
                onChange={(evento) => setEmail(evento.target.value)}
                autoComplete="email"
              />
            </div>

            <div className="field">
              <label htmlFor="password">Contraseña</label>
              <input
                id="password"
                type="password"
                placeholder="Mínimo 6 caracteres"
                value={password}
                onChange={(evento) => setPassword(evento.target.value)}
                autoComplete="current-password"
              />
            </div>

            <button type="submit" className="btn btn-primary btn-block">
              Entrar
            </button>
          </form>

          <div className="divider">Cuentas de ejemplo</div>

          <div className="demo-users">
            {USUARIOS_DEMO.map((usuario) => (
              <button
                key={usuario.email}
                type="button"
                onClick={() => entrarComoDemo(usuario.email)}
              >
                <span>
                  <strong>{usuario.nombre}</strong> <small>{ROLES[usuario.rol]}</small>
                </span>
                <small>Entrar</small>
              </button>
            ))}
          </div>

          <p className="small muted mt-2">
            ¿No tienes cuenta? <Link to="/registro">Regístrate</Link>. El registro crea siempre un
            usuario alumno.
          </p>
        </div>
      </div>
    </div>
  );
}
