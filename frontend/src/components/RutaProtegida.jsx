import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../lib/session.jsx';

export default function RutaProtegida({ roles, children }) {
  const { usuario } = useAuth();
  const ubicacion = useLocation();

  if (!usuario) {
    return <Navigate to="/login" replace state={{ desde: ubicacion.pathname }} />;
  }

  if (roles && !roles.includes(usuario.rol)) {
    return (
      <div className="container">
        <div className="empty">
          <h3>Esta sección es para {roles.join(' y ')}</h3>
          <p>Tu rol actual es {usuario.rol}. Pide permiso a un administrador si lo necesitas.</p>
          <Link className="btn btn-primary mt-2" to="/">
            Volver al catálogo
          </Link>
        </div>
      </div>
    );
  }

  return children;
}
