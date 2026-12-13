import { PoolConnection, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { pool } from '../config/database';
import { PedidoPublicoInput } from '../schemas/pedido-publico.schema';
import { InsufficientStockError } from '../errors/InsufficientStockError';
import { PedidoInvalidoError } from '../errors/PedidoInvalidoError';

export interface PedidoPublicoResponse {
  id: number;
  total: number;
  estado: 'pendiente';
}

interface LineaPedido {
  producto_id: number;
  cantidad: number;
  precio_unitario: number;
  subtotal: number;
}

const MAX_LINEAS = 50;

export class PedidoPublicoService {
  /**
   * Creates a pending order from the public site.
   *
   * Prices are always read from the database — never from the request body — and
   * stock is validated and reserved inside the same transaction. Orders start as
   * `pendiente` so the bakery confirms them before delivery/pickup.
   */
  async create(data: PedidoPublicoInput): Promise<PedidoPublicoResponse> {
    const cantidadesPorProducto = new Map<number, number>();
    for (const item of data.items) {
      cantidadesPorProducto.set(
        item.producto_id,
        (cantidadesPorProducto.get(item.producto_id) ?? 0) + item.cantidad,
      );
    }

    if (cantidadesPorProducto.size === 0 || cantidadesPorProducto.size > MAX_LINEAS) {
      throw new PedidoInvalidoError('Pedido inválido');
    }

    if (data.entrega === 'domicilio' && !data.cliente.direccion) {
      throw new PedidoInvalidoError('La dirección es obligatoria para entrega a domicilio');
    }

    const conn = await pool.getConnection();

    try {
      await conn.beginTransaction();

      const lineas: LineaPedido[] = [];

      for (const [productoId, cantidad] of cantidadesPorProducto) {
        const [productoRows] = await conn.query<RowDataPacket[]>(
          'SELECT id, precio, activo FROM productos WHERE id = ? FOR UPDATE',
          [productoId],
        );
        const producto = productoRows[0];
        if (!producto || !Number(producto.activo)) {
          throw new PedidoInvalidoError(`El producto ${productoId} no está disponible`);
        }

        const [stockRows] = await conn.query<RowDataPacket[]>(
          'SELECT cantidad_disponible FROM stock WHERE producto_id = ? FOR UPDATE',
          [productoId],
        );
        const disponible = Number(stockRows[0]?.cantidad_disponible ?? 0);
        if (disponible < cantidad) {
          throw new InsufficientStockError(productoId);
        }

        const precio = Number(producto.precio);
        if (!Number.isFinite(precio) || precio <= 0) {
          throw new PedidoInvalidoError(`El producto ${productoId} no tiene un precio válido`);
        }

        lineas.push({
          producto_id: productoId,
          cantidad,
          precio_unitario: precio,
          subtotal: precio * cantidad,
        });
      }

      const total = lineas.reduce((sum, linea) => sum + linea.subtotal, 0);
      const clienteId = await this.findOrCreateCliente(conn, data);

      const [ventaResult] = await conn.query<ResultSetHeader>(
        `INSERT INTO ventas (cliente_id, subtotal, descuento, impuestos, total, metodo_pago, estado, notas)
         VALUES (?, ?, 0, 0, ?, ?, 'pendiente', ?)`,
        [clienteId, total, total, data.metodo_pago, this.buildNotas(data)],
      );
      const ventaId = ventaResult.insertId;

      for (const linea of lineas) {
        await conn.query(
          `INSERT INTO venta_detalle (venta_id, producto_id, cantidad, precio_unitario, subtotal, descuento, total)
           VALUES (?, ?, ?, ?, ?, 0, ?)`,
          [
            ventaId,
            linea.producto_id,
            linea.cantidad,
            linea.precio_unitario,
            linea.subtotal,
            linea.subtotal,
          ],
        );

        // Reserve stock immediately so two customers cannot order the same unit.
        await conn.query(
          'UPDATE stock SET cantidad_disponible = cantidad_disponible - ? WHERE producto_id = ?',
          [linea.cantidad, linea.producto_id],
        );
      }

      await conn.query(
        `INSERT INTO pagos (venta_id, metodo_pago, monto, estado, referencia_externa, datos_json)
         VALUES (?, ?, ?, 'pendiente', NULL, NULL)`,
        [ventaId, data.metodo_pago, total],
      );

      await conn.commit();

      return { id: ventaId, total, estado: 'pendiente' };
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }

  private async findOrCreateCliente(
    conn: PoolConnection,
    data: PedidoPublicoInput,
  ): Promise<number> {
    const { nombre, telefono, email, direccion } = data.cliente;

    if (telefono) {
      const [byTelefono] = await conn.query<RowDataPacket[]>(
        'SELECT id FROM clientes WHERE telefono = ? AND activo = TRUE LIMIT 1',
        [telefono],
      );
      if (byTelefono.length > 0) return Number(byTelefono[0].id);
    }

    if (email) {
      const [byEmail] = await conn.query<RowDataPacket[]>(
        'SELECT id FROM clientes WHERE email = ? AND activo = TRUE LIMIT 1',
        [email],
      );
      if (byEmail.length > 0) return Number(byEmail[0].id);
    }

    const [result] = await conn.query<ResultSetHeader>(
      'INSERT INTO clientes (nombre, telefono, email, direccion) VALUES (?, ?, ?, ?)',
      [nombre, telefono, email || null, direccion || null],
    );

    return result.insertId;
  }

  private buildNotas(data: PedidoPublicoInput): string {
    const partes = [
      `Pedido web — ${data.entrega === 'domicilio' ? 'entrega a domicilio' : 'retiro en el local'}`,
    ];

    if (data.entrega === 'domicilio' && data.cliente.direccion) {
      partes.push(`Dirección: ${data.cliente.direccion}`);
    }
    if (data.cliente.email) {
      partes.push(`Email: ${data.cliente.email}`);
    }
    if (data.notas) {
      partes.push(`Notas: ${data.notas}`);
    }

    return partes.join(' | ');
  }
}
