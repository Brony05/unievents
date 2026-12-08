import { TIPOS } from '../data/mockData.js';

export function fechaLarga(fecha) {
  const valor = new Date(`${fecha}T00:00:00`);
  return valor.toLocaleDateString('es-CO', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function fechaCorta(fecha) {
  const valor = new Date(`${fecha}T00:00:00`);
  return valor.toLocaleDateString('es-CO', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function etiquetaTipo(tipo) {
  return TIPOS.find((item) => item.id === tipo)?.etiqueta ?? tipo;
}

export function esFuturo(fecha) {
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  return new Date(`${fecha}T00:00:00`) >= hoy;
}

export function iniciales(nombre = '') {
  return nombre
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0]?.toUpperCase() ?? '')
    .join('');
}
