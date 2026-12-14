import { ReactNode, useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import api from './services/api';
import { useCart } from './contexts/CartContext';
import { useReducedMotion } from './lib/animations';
import { MetodoPago } from './types/Cart';
import ProductSearch from './components/ProductSearch';
import CartSummary from './components/CartSummary';
import PaymentSelector from './components/PaymentSelector';
import { Producto } from './types/Producto';
import { VentaResponse } from './types/Venta';
import { ventaCreateSchema } from './schemas/venta.schema';
import { useNotification } from './contexts/NotificationContext';
import {
  DollarSign,
  BarChart3,
  TrendingUp,
  Receipt,
  Search,
  ShoppingBag,
  History,
  AlertCircle,
} from 'lucide-react';

const panelClass =
  'rounded-xl border border-line/70 bg-white shadow-[0_10px_30px_rgba(58,39,74,0.06)]';

const statLabelClass = 'text-[0.65rem] tracking-wider text-ink-soft uppercase';

const Ventas = (): ReactNode => {
  const { items, total, itemCount, dispatch } = useCart();
  const { showNotification } = useNotification();
  const { fadeUp, staggerContainer } = useReducedMotion();
  const [ventas, setVentas] = useState<VentaResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cargarVentas = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.getVentas();
      if (Array.isArray(response.data)) {
        setVentas(response.data);
      }
    } catch {
      console.warn('Error al cargar ventas desde API');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void cargarVentas();
  }, [cargarVentas]);

  // Auto-refresh ventas when user returns to tab (after MP checkout in new tab)
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void cargarVentas();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [cargarVentas]);

  // Handle MP return URL params (?pago=exito|fallo|pendiente)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const pago = params.get('pago');
    if (pago) {
      switch (pago) {
        case 'exito':
          showNotification('Pago aprobado exitosamente', 'success');
          break;
        case 'fallo':
          showNotification('El pago no pudo completarse', 'error');
          break;
        case 'pendiente':
          showNotification('Pago pendiente de confirmación', 'info');
          break;
      }
      // Clean URL without reload
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [showNotification]);

  const handleAddToCart = (product: Producto) => {
    dispatch({
      type: 'ADD_ITEM',
      payload: {
        producto_id: product.id,
        nombre: product.nombre,
        precio: product.precio,
        stock_disponible: product.stock ?? 0,
        imagen: product.imagen_url,
      },
    });
  };

  const handleUpdateQuantity = (producto_id: number, cantidad: number) => {
    dispatch({
      type: 'UPDATE_QUANTITY',
      payload: { producto_id, cantidad },
    });
  };

  const handleRemoveItem = (producto_id: number) => {
    dispatch({
      type: 'REMOVE_ITEM',
      payload: { producto_id },
    });
  };

  const handleConfirmSale = async (metodo: MetodoPago) => {
    setError(null);

    const productosPayload = items.map((item) => ({
      producto_id: item.producto_id,
      cantidad: Number(item.cantidad),
      precio_unitario: Number(item.precio),
      subtotal: Number(item.precio) * Number(item.cantidad),
    }));

    const payload = {
      metodo_pago: metodo,
      descuento: 0,
      productos: productosPayload,
    };

    const result = ventaCreateSchema.safeParse(payload);
    if (!result.success) {
      const firstError = result.error.issues[0]?.message || 'Error de validación';
      setError(firstError);
      showNotification(firstError, 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      const ventaResponse = await api.createVenta(result.data);
      dispatch({ type: 'CLEAR_CART' });

      // If MP payment, create preference and open checkout in new tab
      if (metodo === 'mercado_pago') {
        try {
          const mpItems = items.map((item) => ({
            title: item.nombre,
            quantity: Number(item.cantidad),
            unit_price: Number(item.precio),
          }));
          const prefResponse = await api.createMPPreference(ventaResponse.data.id, mpItems);
          if (prefResponse.data?.data?.url) {
            showNotification('Redirigiendo a Mercado Pago...', 'info');
            window.open(prefResponse.data.data.url, '_blank');
            cargarVentas(); // Refresh sales list in background
            return;
          }
        } catch {
          showNotification(
            'Error al crear preferencia de pago. La venta quedó pendiente.',
            'error',
          );
          cargarVentas();
          return;
        }
      }

      showNotification('Venta registrada exitosamente', 'success');
      cargarVentas();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Error al registrar la venta';
      // Handle stock conflict from backend
      if (message.includes('Stock insuficiente') || message.includes('insufficient stock')) {
        setError('Stock insuficiente para uno o más productos');
        showNotification('Stock insuficiente para uno o más productos', 'error');
      } else {
        setError(message);
        showNotification(message, 'error');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatearFecha = (fecha: string) => {
    return new Date(fecha).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-ink-soft">
        Cargando ventas...
      </div>
    );
  }

  const totalHoy = Number(ventas.reduce((sum, v) => sum + Number(v.total), 0));

  return (
    <div className="mx-auto max-w-[1400px]">
      <motion.header className="mb-6" variants={fadeUp} initial="hidden" animate="visible">
        <h1 className="font-display flex items-center gap-3 text-3xl font-medium tracking-tight text-ink sm:text-4xl">
          <span className="flex size-11 items-center justify-center rounded-xl bg-lilac/30 text-lavender-deep">
            <DollarSign className="size-5" aria-hidden="true" />
          </span>
          Ventas
        </h1>
        <p className="mt-2 text-ink-soft">Punto de venta</p>
      </motion.header>

      {/* Error banner */}
      {error && (
        <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Stats */}
      <motion.div
        className="mb-6 grid grid-cols-1 gap-5 sm:grid-cols-3"
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
      >
        <motion.div variants={fadeUp} className={`${panelClass} flex items-center gap-4 p-5`}>
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-cream-deep text-lavender-deep">
            <BarChart3 className="size-5" aria-hidden="true" />
          </span>
          <div>
            <p className={statLabelClass}>Ventas Hoy</p>
            <p className="font-display text-2xl tabular-nums text-ink">{ventas.length}</p>
          </div>
        </motion.div>
        <motion.div variants={fadeUp} className={`${panelClass} flex items-center gap-4 p-5`}>
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-mint/30 text-mint-ink">
            <DollarSign className="size-5" aria-hidden="true" />
          </span>
          <div>
            <p className={statLabelClass}>Total Hoy</p>
            <p className="font-display text-2xl tabular-nums text-ink">${totalHoy.toFixed(2)}</p>
          </div>
        </motion.div>
        <motion.div variants={fadeUp} className={`${panelClass} flex items-center gap-4 p-5`}>
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-lilac/25 text-plum">
            <TrendingUp className="size-5" aria-hidden="true" />
          </span>
          <div>
            <p className={statLabelClass}>Promedio</p>
            <p className="font-display text-2xl tabular-nums text-ink">
              ${ventas.length > 0 ? (totalHoy / ventas.length).toFixed(2) : '0.00'}
            </p>
          </div>
        </motion.div>
      </motion.div>

      {/* POS Layout: Search + Cart */}
      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Left: Product Search */}
        <div>
          <h2 className="font-display mb-3 flex items-center gap-2 text-lg text-ink">
            <Search className="size-4 text-lavender-deep" aria-hidden="true" />
            Buscar Productos
          </h2>
          <ProductSearch onAddToCart={handleAddToCart} />
        </div>

        {/* Right: Cart Summary */}
        <div>
          <h2 className="font-display mb-3 flex items-center gap-2 text-lg text-ink">
            <ShoppingBag className="size-4 text-lavender-deep" aria-hidden="true" />
            Carrito
          </h2>
          <CartSummary
            items={items}
            total={total}
            itemCount={itemCount}
            onUpdateQuantity={handleUpdateQuantity}
            onRemove={handleRemoveItem}
          />
        </div>
      </div>

      {/* Payment Selector */}
      <PaymentSelector total={total} isSubmitting={isSubmitting} onConfirm={handleConfirmSale} />

      {/* Sales History */}
      <div className="mt-8">
        <h2 className="font-display mb-4 flex items-center gap-2 text-xl text-ink">
          <History className="size-5 text-lavender-deep" aria-hidden="true" />
          Historial de Ventas
        </h2>
        <div className="space-y-4">
          {ventas.map((venta) => (
            <motion.article
              key={venta.id}
              className={`${panelClass} overflow-hidden border-l-4 border-l-mint`}
              variants={fadeUp}
              initial="hidden"
              animate="visible"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line/70 px-5 py-4">
                <div className="flex items-start gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-cream-deep text-lavender-deep">
                    <Receipt className="size-4" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="font-display text-base text-ink">Venta #{venta.id}</h3>
                    <p className="text-xs text-ink-soft">{formatearFecha(venta.fecha_venta)}</p>
                  </div>
                </div>
                <span className="font-display text-xl tabular-nums text-mint-ink">
                  ${Number(venta.total).toFixed(2)}
                </span>
              </div>

              <div className="px-5 py-4">
                <div className="mb-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {venta.cliente_nombre && (
                    <div>
                      <p className={statLabelClass}>Cliente</p>
                      <p className="text-sm text-ink">{venta.cliente_nombre}</p>
                    </div>
                  )}
                  <div>
                    <p className={statLabelClass}>Método de Pago</p>
                    <span className="inline-block rounded-full bg-mint/30 px-2.5 py-0.5 text-xs font-semibold text-mint-ink">
                      {venta.metodo_pago}
                    </span>
                  </div>
                  <div>
                    <p className={statLabelClass}>Estado</p>
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        venta.estado === 'completada'
                          ? 'bg-mint/30 text-mint-ink'
                          : venta.estado === 'pendiente'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {venta.estado}
                    </span>
                  </div>
                </div>

                <div className="rounded-lg bg-cream-deep/70 p-3">
                  <p className="mb-2 text-xs font-medium text-ink-soft">
                    Productos ({venta.productos.length})
                  </p>
                  <ul className="space-y-1">
                    {venta.productos.map((prod, idx) => (
                      <li key={idx} className="flex justify-between gap-3 text-xs text-ink-soft">
                        <span>
                          {prod.cantidad}x {prod.nombre}
                        </span>
                        <span className="shrink-0 tabular-nums">
                          ${Number(prod.subtotal).toFixed(2)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Ventas;
