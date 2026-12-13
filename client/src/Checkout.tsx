import { ChangeEvent, FormEvent, ReactNode, useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Banknote, CheckCircle2, Landmark, Loader2, Store, Truck } from 'lucide-react';
import { useReducedMotion } from './lib/animations';
import { useCart } from './contexts/CartContext';
import PublicLayout from './components/PublicLayout';
import apiService from './services/api';
import { EntregaTipo, MetodoPagoPublico, PedidoPublicoResponse } from './types/PedidoPublico';

const formatPrice = (value: number): string =>
  new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(value);

interface FormState {
  nombre: string;
  telefono: string;
  email: string;
  entrega: EntregaTipo;
  direccion: string;
  metodo_pago: MetodoPagoPublico;
  notas: string;
}

const INITIAL_FORM: FormState = {
  nombre: '',
  telefono: '',
  email: '',
  entrega: 'retiro',
  direccion: '',
  metodo_pago: 'transferencia',
  notas: '',
};

const inputClass =
  'w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm text-ink outline-none transition-colors placeholder:text-ink-soft/60 focus:border-lavender-deep focus:ring-2 focus:ring-lilac/40 aria-invalid:border-red-400';

const labelClass = 'mb-1.5 block text-sm font-medium text-ink';

const Checkout = (): ReactNode => {
  const { items, total, dispatch } = useCart();
  const { fadeUp } = useReducedMotion();
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<PedidoPublicoResponse | null>(null);

  const itemCount = useMemo(() => items.reduce((sum, item) => sum + item.cantidad, 0), [items]);

  const cambiarCampo = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => {
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });
  };

  const cambiarEntrega = (entrega: EntregaTipo) => {
    setForm((prev) => ({ ...prev, entrega }));
    setErrors((prev) => {
      if (!prev.direccion) return prev;
      const next = { ...prev };
      delete next.direccion;
      return next;
    });
  };

  const validar = (): Record<string, string> => {
    const next: Record<string, string> = {};

    if (!form.nombre.trim()) next.nombre = 'Contanos tu nombre';
    if (form.telefono.trim().length < 6) next.telefono = 'Ingresá un teléfono válido';

    const email = form.email.trim();
    if (email && !/^\S+@\S+\.\S+$/.test(email)) {
      next.email = 'Ingresá un email válido';
    }

    if (form.entrega === 'domicilio' && !form.direccion.trim()) {
      next.direccion = 'Ingresá la dirección de entrega';
    }

    return next;
  };

  const mensajeDeError = (error: unknown): string => {
    const response = (error as { response?: { status?: number; data?: { error?: string } } })
      .response;

    if (response?.status === 409) {
      return (
        response.data?.error ??
        'Alguno de los productos ya no tiene stock suficiente. Ajustá las cantidades y volvé a intentar.'
      );
    }

    if (response?.status === 429) {
      return (
        response.data?.error ??
        'Recibimos demasiados pedidos seguidos. Esperá unos minutos y probá de nuevo.'
      );
    }

    if (response?.status === 400) {
      return response.data?.error ?? 'Revisá los datos del pedido e intentá de nuevo.';
    }

    return 'No pudimos registrar tu pedido. Probá de nuevo en un momento.';
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const validation = validar();
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    setSubmitting(true);
    setServerError(null);

    try {
      const response = await apiService.crearPedidoPublico({
        cliente: {
          nombre: form.nombre.trim(),
          telefono: form.telefono.trim(),
          email: form.email.trim() || undefined,
          direccion: form.direccion.trim() || undefined,
        },
        entrega: form.entrega,
        metodo_pago: form.metodo_pago,
        notas: form.notas.trim() || undefined,
        items: items.map((item) => ({
          producto_id: item.producto_id,
          cantidad: item.cantidad,
        })),
      });

      dispatch({ type: 'CLEAR_CART' });
      setConfirmed(response.data.data);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      setServerError(mensajeDeError(error));
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmed) {
    return (
      <PublicLayout>
        <motion.section
          className="mx-auto flex max-w-2xl flex-col items-center px-6 py-24 text-center"
          variants={fadeUp}
          initial="hidden"
          animate="visible"
        >
          <span className="flex size-20 items-center justify-center rounded-full bg-cream-deep">
            <CheckCircle2 className="size-10 text-lavender-deep" />
          </span>
          <h1 className="font-display mt-6 text-4xl leading-tight text-ink">¡Pedido recibido!</h1>
          <p className="mt-4 max-w-md leading-relaxed text-ink-soft">
            Tu pedido <span className="font-semibold text-ink">#{confirmed.id}</span> quedó
            reservado por un total de{' '}
            <span className="font-semibold text-ink">{formatPrice(confirmed.total)}</span>. Nos
            comunicamos con vos para coordinar el pago y la entrega.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/catalogo"
              className="inline-flex items-center gap-2 rounded-xl bg-plum px-6 py-3.5 text-sm font-medium text-cream no-underline transition-colors hover:bg-plum/90 active:scale-95"
            >
              Volver al catálogo
            </Link>
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-xl border border-line px-6 py-3.5 text-sm font-medium text-ink no-underline transition-colors hover:bg-cream-deep active:scale-95"
            >
              Ir al inicio
            </Link>
          </div>
        </motion.section>
      </PublicLayout>
    );
  }

  if (items.length === 0) {
    return <Navigate to="/carrito" replace />;
  }

  return (
    <PublicLayout>
      <motion.section
        className="mx-auto max-w-7xl px-6 pt-14 md:px-8 lg:pt-20"
        variants={fadeUp}
        initial="hidden"
        animate="visible"
      >
        <Link
          to="/carrito"
          className="inline-flex items-center gap-2 text-sm font-medium text-lavender-deep no-underline transition-colors hover:text-plum"
        >
          <ArrowLeft className="size-4" />
          Volver al carrito
        </Link>
        <span className="mt-6 block text-xs font-medium uppercase tracking-[0.2em] text-lavender-deep">
          Checkout
        </span>
        <h1 className="font-display mt-3 text-4xl leading-[1.05] tracking-tight text-ink sm:text-5xl">
          Confirmá tu pedido
        </h1>
        <p className="mt-4 max-w-xl text-lg leading-relaxed text-ink-soft">
          Dejanos tus datos y elegí cómo preferís recibirlo. No se cobra en línea: coordinamos el
          pago por teléfono o email.
        </p>
      </motion.section>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-6 py-12 md:px-8 lg:grid-cols-[1fr_360px] lg:gap-14"
      >
        <div className="flex flex-col gap-8">
          <fieldset className="rounded-xl bg-white p-6 shadow-[0_8px_24px_rgba(58,39,74,0.06)]">
            <legend className="font-display px-1 text-xl text-ink">Tus datos</legend>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="nombre" className={labelClass}>
                  Nombre <span aria-hidden="true">*</span>
                </label>
                <input
                  id="nombre"
                  name="nombre"
                  type="text"
                  autoComplete="name"
                  value={form.nombre}
                  onChange={cambiarCampo}
                  aria-invalid={Boolean(errors.nombre)}
                  aria-describedby={errors.nombre ? 'nombre-error' : undefined}
                  className={inputClass}
                />
                {errors.nombre && (
                  <p id="nombre-error" className="mt-1 text-xs text-red-600">
                    {errors.nombre}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="telefono" className={labelClass}>
                  Teléfono <span aria-hidden="true">*</span>
                </label>
                <input
                  id="telefono"
                  name="telefono"
                  type="tel"
                  autoComplete="tel"
                  value={form.telefono}
                  onChange={cambiarCampo}
                  aria-invalid={Boolean(errors.telefono)}
                  aria-describedby={errors.telefono ? 'telefono-error' : undefined}
                  className={inputClass}
                />
                {errors.telefono && (
                  <p id="telefono-error" className="mt-1 text-xs text-red-600">
                    {errors.telefono}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="email" className={labelClass}>
                  Email <span className="font-normal text-ink-soft">(opcional)</span>
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={cambiarCampo}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? 'email-error' : undefined}
                  className={inputClass}
                />
                {errors.email && (
                  <p id="email-error" className="mt-1 text-xs text-red-600">
                    {errors.email}
                  </p>
                )}
              </div>
            </div>
          </fieldset>

          <fieldset className="rounded-xl bg-white p-6 shadow-[0_8px_24px_rgba(58,39,74,0.06)]">
            <legend className="font-display px-1 text-xl text-ink">Entrega</legend>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(
                [
                  { value: 'retiro', label: 'Retiro en el taller', icon: Store },
                  { value: 'domicilio', label: 'Envío a domicilio', icon: Truck },
                ] as const
              ).map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => cambiarEntrega(value)}
                  aria-pressed={form.entrega === value}
                  className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors ${
                    form.entrega === value
                      ? 'border-lavender-deep bg-lilac/15 text-ink'
                      : 'border-line text-ink-soft hover:bg-cream-deep'
                  }`}
                >
                  <Icon className="size-5 shrink-0" />
                  <span className="font-medium">{label}</span>
                </button>
              ))}
            </div>

            {form.entrega === 'domicilio' && (
              <div className="mt-4">
                <label htmlFor="direccion" className={labelClass}>
                  Dirección <span aria-hidden="true">*</span>
                </label>
                <input
                  id="direccion"
                  name="direccion"
                  type="text"
                  autoComplete="street-address"
                  value={form.direccion}
                  onChange={cambiarCampo}
                  aria-invalid={Boolean(errors.direccion)}
                  aria-describedby={errors.direccion ? 'direccion-error' : undefined}
                  className={inputClass}
                />
                {errors.direccion && (
                  <p id="direccion-error" className="mt-1 text-xs text-red-600">
                    {errors.direccion}
                  </p>
                )}
              </div>
            )}
          </fieldset>

          <fieldset className="rounded-xl bg-white p-6 shadow-[0_8px_24px_rgba(58,39,74,0.06)]">
            <legend className="font-display px-1 text-xl text-ink">Pago</legend>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(
                [
                  { value: 'transferencia', label: 'Transferencia', icon: Landmark },
                  { value: 'efectivo', label: 'Efectivo', icon: Banknote },
                ] as const
              ).map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, metodo_pago: value }))}
                  aria-pressed={form.metodo_pago === value}
                  className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors ${
                    form.metodo_pago === value
                      ? 'border-lavender-deep bg-lilac/15 text-ink'
                      : 'border-line text-ink-soft hover:bg-cream-deep'
                  }`}
                >
                  <Icon className="size-5 shrink-0" />
                  <span className="font-medium">{label}</span>
                </button>
              ))}
            </div>

            <p className="mt-4 text-xs leading-relaxed text-ink-soft">
              Te enviamos los datos de pago al confirmar. No se cobra en línea.
            </p>

            <div className="mt-5">
              <label htmlFor="notas" className={labelClass}>
                Notas <span className="font-normal text-ink-soft">(opcional)</span>
              </label>
              <textarea
                id="notas"
                name="notas"
                rows={3}
                value={form.notas}
                onChange={cambiarCampo}
                className={inputClass}
                placeholder="Alergias, horario de entrega, dedicatoria…"
              />
            </div>
          </fieldset>
        </div>

        <aside className="h-fit rounded-xl bg-white p-6 shadow-[0_8px_24px_rgba(58,39,74,0.08)] lg:sticky lg:top-28">
          <h2 className="font-display text-xl text-ink">
            Tu pedido <span className="text-sm font-normal text-ink-soft">({itemCount})</span>
          </h2>

          <ul className="mt-5 flex flex-col gap-3 border-b border-line pb-5 text-sm">
            {items.map((item) => (
              <li key={item.producto_id} className="flex items-start justify-between gap-4">
                <span className="min-w-0 text-ink-soft">
                  <span className="font-medium text-ink">{item.cantidad}×</span> {item.nombre}
                </span>
                <span className="whitespace-nowrap font-medium text-ink">
                  {formatPrice(item.precio * item.cantidad)}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex items-center justify-between gap-4">
            <span className="text-base font-semibold text-ink">Total</span>
            <span className="text-base font-semibold text-ink">{formatPrice(total)}</span>
          </div>

          {serverError && (
            <p role="alert" className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
              {serverError}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-plum px-6 py-3.5 text-sm font-medium text-cream transition-colors hover:bg-plum/90 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Enviando…
              </>
            ) : (
              'Confirmar pedido'
            )}
          </button>

          <p className="mt-3 text-center text-xs text-ink-soft">
            Al confirmar, reservamos el stock y te contactamos para coordinar.
          </p>
        </aside>
      </form>
    </PublicLayout>
  );
};

export default Checkout;
