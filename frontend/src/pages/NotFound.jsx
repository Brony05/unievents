import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="container">
      <div className="empty">
        <h3>Página no encontrada</h3>
        <p>La dirección que abriste no existe en UniEvents.</p>
        <Link className="btn btn-primary mt-2" to="/">
          Ir al catálogo
        </Link>
      </div>
    </div>
  );
}
