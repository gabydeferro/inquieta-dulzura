import { describe, it, expect, beforeEach, vi } from 'vitest';
import { pool } from '../config/database';
import { pedidoPublicoSchema, PedidoPublicoInput } from '../schemas/pedido-publico.schema';
import { PedidoPublicoService } from '../services/PedidoPublicoService';
import { InsufficientStockError } from '../errors/InsufficientStockError';
import { PedidoInvalidoError } from '../errors/PedidoInvalidoError';

vi.mock('../config/database', () => ({
  pool: {
    getConnection: vi.fn(),
  },
}));

const buildValidInput = (overrides: Partial<PedidoPublicoInput> = {}): PedidoPublicoInput =>
  pedidoPublicoSchema.parse({
    cliente: {
      nombre: 'Ana Pérez',
      telefono: '1145678901',
      email: 'ana@example.com',
      direccion: '',
    },
    entrega: 'retiro',
    metodo_pago: 'transferencia',
    notas: 'Sin nueces',
    items: [
      { producto_id: 1, cantidad: 2 },
      { producto_id: 2, cantidad: 1 },
    ],
    ...overrides,
  });

const createMockConn = () => ({
  beginTransaction: vi.fn().mockResolvedValue(undefined),
  commit: vi.fn().mockResolvedValue(undefined),
  rollback: vi.fn().mockResolvedValue(undefined),
  release: vi.fn(),
  query: vi.fn(),
});

describe('pedidoPublicoSchema', () => {
  it('accepts a valid order and defaults optional text fields to empty strings', () => {
    const result = pedidoPublicoSchema.parse({
      cliente: { nombre: ' Ana Pérez ', telefono: ' 1145678901 ' },
      entrega: 'retiro',
      metodo_pago: 'efectivo',
      items: [{ producto_id: 1, cantidad: 1 }],
    });

    expect(result.cliente.nombre).toBe('Ana Pérez');
    expect(result.cliente.direccion).toBe('');
    expect(result.notas).toBe('');
  });

  it('rejects an empty cart', () => {
    const result = pedidoPublicoSchema.safeParse({
      cliente: { nombre: 'Ana', telefono: '1145678901' },
      entrega: 'retiro',
      metodo_pago: 'efectivo',
      items: [],
    });

    expect(result.success).toBe(false);
  });

  it('requires an address for delivery orders', () => {
    const result = pedidoPublicoSchema.safeParse({
      cliente: { nombre: 'Ana', telefono: '1145678901', direccion: '' },
      entrega: 'domicilio',
      metodo_pago: 'efectivo',
      items: [{ producto_id: 1, cantidad: 1 }],
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(
        result.error.issues.some((issue) => issue.path.join('.') === 'cliente.direccion'),
      ).toBe(true);
    }
  });

  it('rejects invalid emails', () => {
    const result = pedidoPublicoSchema.safeParse({
      cliente: { nombre: 'Ana', telefono: '1145678901', email: 'no-es-un-email' },
      entrega: 'retiro',
      metodo_pago: 'efectivo',
      items: [{ producto_id: 1, cantidad: 1 }],
    });

    expect(result.success).toBe(false);
  });

  it('rejects quantities below 1', () => {
    const result = pedidoPublicoSchema.safeParse({
      cliente: { nombre: 'Ana', telefono: '1145678901' },
      entrega: 'retiro',
      metodo_pago: 'efectivo',
      items: [{ producto_id: 1, cantidad: 0 }],
    });

    expect(result.success).toBe(false);
  });

  it('rejects payment methods that require a gateway', () => {
    const result = pedidoPublicoSchema.safeParse({
      cliente: { nombre: 'Ana', telefono: '1145678901' },
      entrega: 'retiro',
      metodo_pago: 'mercado_pago',
      items: [{ producto_id: 1, cantidad: 1 }],
    });

    expect(result.success).toBe(false);
  });
});

describe('PedidoPublicoService', () => {
  const mockGetConnection = pool.getConnection as vi.Mock;
  let service: PedidoPublicoService;

  beforeEach(() => {
    service = new PedidoPublicoService();
    mockGetConnection.mockReset();
  });

  it('creates a pending sale using database prices and reserves stock', async () => {
    const conn = createMockConn();
    mockGetConnection.mockResolvedValue(conn);

    conn.query.mockImplementation(async (sql: string, params: unknown[]) => {
      if (sql.includes('FROM productos')) {
        const precios: Record<number, number> = { 1: 100, 2: 50 };
        return [[{ id: params[0], precio: precios[Number(params[0])] ?? 0, activo: 1 }]];
      }
      if (sql.includes('FROM stock')) return [[{ cantidad_disponible: 10 }]];
      if (sql.includes('FROM clientes')) return [[]];
      if (sql.includes('INSERT INTO clientes')) return [{ insertId: 7 }];
      if (sql.includes('INSERT INTO ventas')) return [{ insertId: 42 }];
      if (sql.includes('INSERT INTO venta_detalle')) return [{ affectedRows: 1 }];
      if (sql.startsWith('UPDATE stock')) return [{ affectedRows: 1 }];
      if (sql.includes('INSERT INTO pagos')) return [{ insertId: 1 }];
      return [{}];
    });

    const result = await service.create(buildValidInput());

    expect(result).toEqual({ id: 42, total: 250, estado: 'pendiente' });
    expect(conn.beginTransaction).toHaveBeenCalledOnce();
    expect(conn.commit).toHaveBeenCalledOnce();
    expect(conn.rollback).not.toHaveBeenCalled();
    expect(conn.release).toHaveBeenCalledOnce();

    const ventaInsert = conn.query.mock.calls.find((call) =>
      String(call[0]).includes('INSERT INTO ventas'),
    );
    expect(ventaInsert?.[1]).toEqual([
      7,
      250,
      250,
      'transferencia',
      expect.stringContaining('Pedido web — retiro en el local'),
    ]);

    const stockUpdates = conn.query.mock.calls.filter((call) =>
      String(call[0]).startsWith('UPDATE stock'),
    );
    expect(stockUpdates).toHaveLength(2);
    expect(stockUpdates[0][1]).toEqual([2, 1]);
    expect(stockUpdates[1][1]).toEqual([1, 2]);

    const pagoInsert = conn.query.mock.calls.find((call) =>
      String(call[0]).includes('INSERT INTO pagos'),
    );
    expect(pagoInsert?.[1]).toEqual([42, 'transferencia', 250]);
  });

  it('reuses an existing client found by phone', async () => {
    const conn = createMockConn();
    mockGetConnection.mockResolvedValue(conn);

    conn.query.mockImplementation(async (sql: string) => {
      if (sql.includes('FROM productos')) return [[{ id: 1, precio: 100, activo: 1 }]];
      if (sql.includes('FROM stock')) return [[{ cantidad_disponible: 5 }]];
      if (sql.includes('FROM clientes')) return [[{ id: 99 }]];
      if (sql.includes('INSERT INTO ventas')) return [{ insertId: 10 }];
      return [{}];
    });

    await service.create(buildValidInput({ items: [{ producto_id: 1, cantidad: 1 }] }));

    const clienteInsert = conn.query.mock.calls.find((call) =>
      String(call[0]).includes('INSERT INTO clientes'),
    );
    expect(clienteInsert).toBeUndefined();

    const ventaInsert = conn.query.mock.calls.find((call) =>
      String(call[0]).includes('INSERT INTO ventas'),
    );
    expect(ventaInsert?.[1][0]).toBe(99);
  });

  it('creates a client when no match exists', async () => {
    const conn = createMockConn();
    mockGetConnection.mockResolvedValue(conn);

    conn.query.mockImplementation(async (sql: string) => {
      if (sql.includes('FROM productos')) return [[{ id: 1, precio: 100, activo: 1 }]];
      if (sql.includes('FROM stock')) return [[{ cantidad_disponible: 5 }]];
      if (sql.includes('FROM clientes')) return [[]];
      if (sql.includes('INSERT INTO clientes')) return [{ insertId: 55 }];
      if (sql.includes('INSERT INTO ventas')) return [{ insertId: 11 }];
      return [{}];
    });

    await service.create(
      buildValidInput({
        entrega: 'domicilio',
        cliente: {
          nombre: 'Ana Pérez',
          telefono: '1145678901',
          email: 'ana@example.com',
          direccion: 'Av. Siempre Viva 123',
        },
        items: [{ producto_id: 1, cantidad: 1 }],
      }),
    );

    const clienteInsert = conn.query.mock.calls.find((call) =>
      String(call[0]).includes('INSERT INTO clientes'),
    );
    expect(clienteInsert?.[1]).toEqual([
      'Ana Pérez',
      '1145678901',
      'ana@example.com',
      'Av. Siempre Viva 123',
    ]);

    const ventaInsert = conn.query.mock.calls.find((call) =>
      String(call[0]).includes('INSERT INTO ventas'),
    );
    expect(ventaInsert?.[1][0]).toBe(55);
    expect(ventaInsert?.[1][4]).toContain('Dirección: Av. Siempre Viva 123');
  });

  it('rejects the order when stock is insufficient and rolls back', async () => {
    const conn = createMockConn();
    mockGetConnection.mockResolvedValue(conn);

    conn.query.mockImplementation(async (sql: string) => {
      if (sql.includes('FROM productos')) return [[{ id: 1, precio: 100, activo: 1 }]];
      if (sql.includes('FROM stock')) return [[{ cantidad_disponible: 1 }]];
      return [{}];
    });

    await expect(
      service.create(buildValidInput({ items: [{ producto_id: 1, cantidad: 2 }] })),
    ).rejects.toBeInstanceOf(InsufficientStockError);

    expect(conn.rollback).toHaveBeenCalledOnce();
    expect(conn.commit).not.toHaveBeenCalled();
    expect(conn.release).toHaveBeenCalledOnce();
  });

  it('rejects inactive or missing products', async () => {
    const conn = createMockConn();
    mockGetConnection.mockResolvedValue(conn);

    conn.query.mockImplementation(async (sql: string) => {
      if (sql.includes('FROM productos')) return [[]];
      return [{}];
    });

    await expect(
      service.create(buildValidInput({ items: [{ producto_id: 999, cantidad: 1 }] })),
    ).rejects.toBeInstanceOf(PedidoInvalidoError);

    expect(conn.rollback).toHaveBeenCalledOnce();
    expect(conn.release).toHaveBeenCalledOnce();
  });

  it('rejects delivery orders without an address before touching the database', async () => {
    const invalidDelivery: PedidoPublicoInput = {
      cliente: { nombre: 'Ana', telefono: '1145678901', direccion: '' },
      entrega: 'domicilio',
      metodo_pago: 'efectivo',
      notas: '',
      items: [{ producto_id: 1, cantidad: 1 }],
    };

    await expect(service.create(invalidDelivery)).rejects.toBeInstanceOf(PedidoInvalidoError);

    expect(mockGetConnection).not.toHaveBeenCalled();
  });

  it('merges duplicate lines for the same product', async () => {
    const conn = createMockConn();
    mockGetConnection.mockResolvedValue(conn);

    conn.query.mockImplementation(async (sql: string, params: unknown[]) => {
      if (sql.includes('FROM productos')) return [[{ id: params[0], precio: 100, activo: 1 }]];
      if (sql.includes('FROM stock')) return [[{ cantidad_disponible: 10 }]];
      if (sql.includes('FROM clientes')) return [[{ id: 1 }]];
      if (sql.includes('INSERT INTO ventas')) return [{ insertId: 12 }];
      return [{}];
    });

    const result = await service.create(
      buildValidInput({
        items: [
          { producto_id: 1, cantidad: 1 },
          { producto_id: 1, cantidad: 3 },
        ],
      }),
    );

    expect(result.total).toBe(400);

    const stockUpdate = conn.query.mock.calls.find((call) =>
      String(call[0]).startsWith('UPDATE stock'),
    );
    expect(stockUpdate?.[1]).toEqual([4, 1]);
  });
});
