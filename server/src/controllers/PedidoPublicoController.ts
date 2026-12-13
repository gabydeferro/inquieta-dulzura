import { Request, Response } from 'express';
import { PedidoPublicoService } from '../services/PedidoPublicoService';
import { PedidoPublicoInput } from '../schemas/pedido-publico.schema';
import { InsufficientStockError } from '../errors/InsufficientStockError';
import { PedidoInvalidoError } from '../errors/PedidoInvalidoError';

const pedidoPublicoService = new PedidoPublicoService();

export const createPedidoPublico = async (req: Request, res: Response): Promise<void> => {
  try {
    const pedido = await pedidoPublicoService.create(req.body as PedidoPublicoInput);
    res.status(201).json({ success: true, data: pedido });
  } catch (error) {
    if (error instanceof InsufficientStockError) {
      res.status(409).json({ success: false, error: error.message });
      return;
    }

    if (error instanceof PedidoInvalidoError) {
      res.status(400).json({ success: false, error: error.message });
      return;
    }

    console.error('Error creating public pedido:', error);
    res.status(500).json({ success: false, error: 'No se pudo registrar el pedido' });
  }
};
