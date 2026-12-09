import assert from 'node:assert/strict';
import test from 'node:test';
import { crearEvento, crearEventoSchema } from '../src/lib/eventsApi.js';

const VALIDO = {
  titulo: 'Taller de prueba',
  descripcion: 'Descripción de prueba con más de diez caracteres.',
  tipo: 'ACADEMICO',
  fecha: '2033-05-01',
  horaInicio: '09:00',
  horaFin: '11:00',
  lugar: 'Sala de pruebas',
  cupo: '25',
  estado: 'PUBLICADO',
};

function respuestaFalsa(status, cuerpo) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => cuerpo,
  };
}

test('el formulario válido pasa la validación y convierte el cupo a número', () => {
  const resultado = crearEventoSchema.safeParse(VALIDO);

  assert.equal(resultado.success, true);
  assert.equal(resultado.data.cupo, 25);
  assert.equal(resultado.data.tipo, 'ACADEMICO');
});

test('rechaza títulos cortos, descripción corta y cupo inválido', () => {
  const resultado = crearEventoSchema.safeParse({
    ...VALIDO,
    titulo: 'ab',
    descripcion: 'corta',
    cupo: '0',
  });

  assert.equal(resultado.success, false);
  const campos = resultado.error.issues.map((problema) => problema.path[0]);
  assert.ok(campos.includes('titulo'));
  assert.ok(campos.includes('descripcion'));
  assert.ok(campos.includes('cupo'));
});

test('rechaza una hora de fin anterior a la de inicio', () => {
  const resultado = crearEventoSchema.safeParse({ ...VALIDO, horaInicio: '12:00', horaFin: '10:00' });

  assert.equal(resultado.success, false);
  assert.equal(resultado.error.issues[0].path[0], 'horaFin');
});

test('rechaza tipos de evento desconocidos', () => {
  const resultado = crearEventoSchema.safeParse({ ...VALIDO, tipo: 'FIESTA' });

  assert.equal(resultado.success, false);
});

test('crearEvento manda un POST con JSON y cookies al backend', async () => {
  let recibido = null;
  const fetchFalso = async (url, opciones) => {
    recibido = { url, opciones };
    return respuestaFalsa(201, { evento: { id: 'evt-nuevo', titulo: VALIDO.titulo, estado: 'PUBLICADO' } });
  };

  const datos = crearEventoSchema.parse(VALIDO);
  const evento = await crearEvento(datos, { fetchImpl: fetchFalso });

  assert.equal(recibido.url, '/api/events');
  assert.equal(recibido.opciones.method, 'POST');
  assert.equal(recibido.opciones.credentials, 'include');
  assert.equal(recibido.opciones.headers['Content-Type'], 'application/json');
  assert.deepEqual(JSON.parse(recibido.opciones.body), datos);
  assert.equal(evento.id, 'evt-nuevo');
});

test('un error 400 del backend conserva el mensaje y los detalles por campo', async () => {
  const fetchFalso = async () =>
    respuestaFalsa(400, {
      error: { mensaje: 'Datos invalidos.', detalles: { titulo: 'El titulo es obligatorio.' } },
    });

  await assert.rejects(crearEvento(crearEventoSchema.parse(VALIDO), { fetchImpl: fetchFalso }), (fallo) => {
    assert.equal(fallo.status, 400);
    assert.equal(fallo.message, 'Datos invalidos.');
    assert.equal(fallo.detalles.titulo, 'El titulo es obligatorio.');
    return true;
  });
});

test('un error 403 del backend muestra el mensaje del servidor', async () => {
  const fetchFalso = async () =>
    respuestaFalsa(403, { error: { mensaje: 'No tienes permiso para esta accion.' } });

  await assert.rejects(crearEvento(crearEventoSchema.parse(VALIDO), { fetchImpl: fetchFalso }), {
    message: 'No tienes permiso para esta accion.',
  });
});

test('un 401 avisa que no hay sesión en la API', async () => {
  const fetchFalso = async () => respuestaFalsa(401, { error: { mensaje: 'Debes iniciar sesion.' } });

  await assert.rejects(crearEvento(crearEventoSchema.parse(VALIDO), { fetchImpl: fetchFalso }), (fallo) => {
    assert.equal(fallo.status, 401);
    assert.match(fallo.message, /no hay sesión activa en el servidor/);
    return true;
  });
});
