export class PedidoInvalidoError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PedidoInvalidoError';
  }
}
