export type EntregaTipo = 'retiro' | 'domicilio';
export type MetodoPagoPublico = 'efectivo' | 'transferencia';

export interface PedidoPublicoItem {
  producto_id: number;
  cantidad: number;
}

export interface PedidoPublicoInput {
  cliente: {
    nombre: string;
    telefono: string;
    email?: string;
    direccion?: string;
  };
  entrega: EntregaTipo;
  metodo_pago: MetodoPagoPublico;
  notas?: string;
  items: PedidoPublicoItem[];
}

export interface PedidoPublicoResponse {
  id: number;
  total: number;
  estado: 'pendiente';
}
