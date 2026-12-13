import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Cake, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useReducedMotion } from './lib/animations';
import { useCart } from './contexts/CartContext';
import PublicLayout from './components/PublicLayout';

const formatPrice = (value: number): string =>
  new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(value);

const Carrito = (): ReactNode => {
  const { items, total, dispatch } = useCart();
  const { fadeUp, fadeIn } = useReducedMotion();

  const cambiarCantidad = (productoId: number, cantidad: number) => {
    const item = items.find((i) => i.producto_id === productoId);
    if (!item) return;

    const maximo = Math.max(1, item.stock_disponible);
    const siguiente = Math.min(Math.max(1, cantidad), maximo);
    dispatch({
      type: 'UPDATE_QUANTITY',
      payload: { producto_id: productoId, cantidad: siguiente },
    });
  };

  return (
    <PublicLayout>
      <motion.section
        className="mx-auto max-w-7xl px-6 pt-14 md:px-8 lg:pt-20"
        variants={fadeUp}
        initial="hidden"
        animate="visible"
      >
        <span className="text-xs font-medium uppercase tracking-[0.2em] text-lavender-deep">
          Carrito
        </span>
        <h1 className="font-display mt-3 text-4xl leading-[1.05] tracking-tight text-ink sm:text-5xl">
          Tu pedido
        </h1>
        {items.length > 0 && (
          <p className="mt-4 max-w-xl text-lg leading-relaxed text-ink-soft">
            Revisá las cantidades antes de continuar. Coordinamos el pago y la entrega al confirmar.
          </p>
        )}
      </motion.section>

      {items.length === 0 ? (
        <motion.section
          className="mx-auto flex max-w-7xl flex-col items-center gap-5 px-6 py-24 text-center md:px-8"
          variants={fadeIn}
          initial="hidden"
          animate="visible"
        >
          <span className="flex size-20 items-center justify-center rounded-full bg-cream-deep">
            <ShoppingBag className="size-9 text-lavender/70" />
          </span>
          <h2 className="font-display text-2xl text-ink sm:text-3xl">
            Todavía no hay nada en tu carrito
          </h2>
          <p className="max-w-md text-ink-soft">
            Elegí tus favoritos del catálogo y armá el pedido en un par de pasos.
          </p>
          <Link
            to="/catalogo"
            className="mt-2 inline-flex items-center gap-2 rounded-xl bg-plum px-6 py-3.5 text-sm font-medium text-cream no-underline transition-colors hover:bg-plum/90 active:scale-95"
          >
            Ver catálogo
            <ArrowRight className="size-4" />
          </Link>
        </motion.section>
      ) : (
        <section className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-6 py-12 md:px-8 lg:grid-cols-[1fr_360px] lg:gap-14">
          <motion.div
            className="flex flex-col gap-4"
            variants={fadeUp}
            initial="hidden"
            animate="visible"
          >
            {items.map((item) => (
              <article
                key={item.producto_id}
                className="flex gap-4 rounded-xl bg-white p-4 shadow-[0_8px_24px_rgba(58,39,74,0.06)] sm:gap-5 sm:p-5"
              >
                <div className="relative size-24 shrink-0 overflow-hidden rounded-lg bg-cream-deep sm:size-28">
                  {item.imagen ? (
                    <img
                      src={item.imagen}
                      alt={item.nombre}
                      loading="lazy"
                      className="size-full object-cover"
                    />
                  ) : (
                    <div className="flex size-full items-center justify-center">
                      <Cake className="size-10 text-lavender/50" />
                    </div>
                  )}
                </div>

                <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="font-display truncate text-lg text-ink">{item.nombre}</h2>
                      <p className="mt-0.5 text-sm text-ink-soft">{formatPrice(item.precio)} c/u</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        dispatch({
                          type: 'REMOVE_ITEM',
                          payload: { producto_id: item.producto_id },
                        })
                      }
                      aria-label={`Quitar ${item.nombre}`}
                      className="rounded-lg p-2 text-ink-soft transition-colors hover:bg-cream-deep hover:text-ink active:scale-95"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="inline-flex items-center rounded-xl border border-line">
                      <button
                        type="button"
                        onClick={() => cambiarCantidad(item.producto_id, item.cantidad - 1)}
                        disabled={item.cantidad <= 1}
                        aria-label={`Restar una unidad de ${item.nombre}`}
                        className="p-2.5 text-ink-soft transition-colors hover:text-lavender-deep disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Minus className="size-4" />
                      </button>
                      <span
                        aria-live="polite"
                        className="min-w-10 text-center text-sm font-medium text-ink"
                      >
                        {item.cantidad}
                      </span>
                      <button
                        type="button"
                        onClick={() => cambiarCantidad(item.producto_id, item.cantidad + 1)}
                        disabled={item.cantidad >= item.stock_disponible}
                        aria-label={`Sumar una unidad de ${item.nombre}`}
                        className="p-2.5 text-ink-soft transition-colors hover:text-lavender-deep disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Plus className="size-4" />
                      </button>
                    </div>

                    <span className="text-base font-semibold text-ink">
                      {formatPrice(item.precio * item.cantidad)}
                    </span>
                  </div>
                </div>
              </article>
            ))}

            <Link
              to="/catalogo"
              className="mt-2 inline-flex items-center gap-2 self-start text-sm font-medium text-lavender-deep no-underline transition-colors hover:text-plum"
            >
              Seguir comprando
            </Link>
          </motion.div>

          <motion.aside
            className="h-fit rounded-xl bg-white p-6 shadow-[0_8px_24px_rgba(58,39,74,0.08)] lg:sticky lg:top-28"
            variants={fadeUp}
            initial="hidden"
            animate="visible"
          >
            <h2 className="font-display text-xl text-ink">Resumen</h2>

            <dl className="mt-5 flex flex-col gap-3 text-sm">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-ink-soft">Subtotal</dt>
                <dd className="font-medium text-ink">{formatPrice(total)}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-ink-soft">Envío</dt>
                <dd className="text-ink-soft">A coordinar</dd>
              </div>
              <div className="mt-2 flex items-center justify-between gap-4 border-t border-line pt-4">
                <dt className="text-base font-semibold text-ink">Total</dt>
                <dd className="text-base font-semibold text-ink">{formatPrice(total)}</dd>
              </div>
            </dl>

            <p className="mt-4 text-xs leading-relaxed text-ink-soft">
              El pago se coordina al confirmar el pedido. No se cobra en línea.
            </p>

            <Link
              to="/checkout"
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-plum px-6 py-3.5 text-sm font-medium text-cream no-underline transition-colors hover:bg-plum/90 active:scale-95"
            >
              Continuar con el pedido
              <ArrowRight className="size-4" />
            </Link>
          </motion.aside>
        </section>
      )}
    </PublicLayout>
  );
};

export default Carrito;
