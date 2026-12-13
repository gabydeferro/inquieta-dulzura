import { Router } from 'express';
import {
  getVentas,
  createVenta,
  getVentaById,
  getHistorial,
  updateVentaStatus,
} from '../controllers/VentasController';
import { authenticateToken, requireAdmin } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { rateLimit } from '../middleware/rateLimit';
import { ventaCreateSchema } from '../schemas/venta.schema';
import { pedidoPublicoSchema } from '../schemas/pedido-publico.schema';
import { createPedidoPublico } from '../controllers/PedidoPublicoController';

const router = Router();

const publicOrderLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 10,
  message: 'Demasiados pedidos en poco tiempo. Esperá unos minutos o escribinos por email.',
});

router.get('/', authenticateToken, requireAdmin, getVentas);
router.get('/historial', authenticateToken, requireAdmin, getHistorial);
router.get('/:id', authenticateToken, getVentaById);
router.post('/', authenticateToken, validate(ventaCreateSchema, 'body'), createVenta);
router.post(
  '/publica',
  publicOrderLimiter,
  validate(pedidoPublicoSchema, 'body'),
  createPedidoPublico,
);
router.patch('/:id/status', authenticateToken, requireAdmin, updateVentaStatus);

export default router;
