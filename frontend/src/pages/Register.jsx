import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { useAuth } from '../lib/session.jsx';

const esquema = z
  .object({
    nombre: z
      .string()
      .trim()
      .min(3, 'Escribe tu nombre completo.')
      .max(80, 'El nombre es demasiado largo.'),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[^\s@]+@[^\s@]+\.edu(\.[a-z]{2,})?$/i, 'Usa un correo institucional terminado en .edu.'),
    password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres.'),
    confirmacion: z.string(),
  })
  .refine((datos) => datos.password === datos.confirmacion, {
    message: 'Las contraseñas no coinciden.',
    path: ['confirmacion'],
  });

export default function Register() {
  const { registrarse } = useAuth();
  const navegar = useNavigate();

  const [form, setForm] = useState({
    nombre: '',
    email: '',
    password: '',
    confirmacion: '',
  });
  const [errores, setErrores] = useState({});
  const [error, setError] = useState('');

  function cambiar(campo) {
    return (evento) => setForm((actual) => ({ ...actual, [campo]: evento.target.value }));
  }

  function enviar(evento) {
    evento.preventDefault();
    setErrores({});
    setError('');

    const resultado = esquema.safeParse(form);
    if (!resultado.success) {
      const nuevos = {};
      for (const problema of resultado.error.issues) {
        const campo = problema.path[0] ?? 'form';
        if (!nuevos[campo]) nuevos[campo] = problema.message;
      }
      setErrores(nuevos);
      return;
    }

    try {
      registrarse(resultado.data);
      navegar('/', { replace: true });
    } catch (fallo) {
      setError(fallo.message);
    }
  }

  return (
    <div className="auth-wrap">
      <aside className="auth-aside">
        <Link className="brand" to="/" style={{ color: '#fff' }}>
          <span className="brand-mark">UE</span>
          UniEvents
        </Link>
        <h2>Tu cuenta, tu historial de participación.</h2>
        <p>
          Con tu cuenta puedes inscribirte a eventos, cancelar tu inscripción y consultar tu
          historial completo.
        </p>
        <ul className="auth-points">
          <li>
            <i>✓</i> El registro crea siempre el rol alumno.
          </li>
          <li>
            <i>✓</i> Solo un administrador puede cambiar roles.
          </li>
          <li>
            <i>✓</i> Tu contraseña se guarda cifrada.
          </li>
        </ul>
      </aside>

      <div className="auth-main">
        <div className="auth-card">
          <h1>Crear cuenta</h1>
          <p>Usa tu correo institucional para registrarte.</p>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={enviar} noValidate>
            <div className="field">
              <label htmlFor="nombre">Nombre completo</label>
              <input id="nombre" value={form.nombre} onChange={cambiar('nombre')} />
              {errores.nombre && <div className="hint" style={{ color: '#c0392b' }}>{errores.nombre}</div>}
            </div>

            <div className="field">
              <label htmlFor="email">Correo institucional</label>
              <input
                id="email"
                type="email"
                placeholder="nombre.apellido@correo.edu"
                value={form.email}
                onChange={cambiar('email')}
              />
              {errores.email && <div className="hint" style={{ color: '#c0392b' }}>{errores.email}</div>}
            </div>

            <div className="field">
              <label htmlFor="password">Contraseña</label>
              <input
                id="password"
                type="password"
                value={form.password}
                onChange={cambiar('password')}
              />
              <div className="hint">Mínimo 8 caracteres.</div>
              {errores.password && <div className="hint" style={{ color: '#c0392b' }}>{errores.password}</div>}
            </div>

            <div className="field">
              <label htmlFor="confirmacion">Repite la contraseña</label>
              <input
                id="confirmacion"
                type="password"
                value={form.confirmacion}
                onChange={cambiar('confirmacion')}
              />
              {errores.confirmacion && (
                <div className="hint" style={{ color: '#c0392b' }}>{errores.confirmacion}</div>
              )}
            </div>

            <button type="submit" className="btn btn-primary btn-block">
              Crear cuenta
            </button>
          </form>

          <p className="small muted mt-2">
            ¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link>.
          </p>
        </div>
      </div>
    </div>
  );
}
