// Error con codigo HTTP, para que los controladores no armen respuestas a mano.
export class HttpError extends Error {
  constructor(status, mensaje, detalles = undefined) {
    super(mensaje);
    this.name = 'HttpError';
    this.status = status;
    this.detalles = detalles;
  }
}
