import { ReactNode, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useReducedMotion } from './lib/animations';
import { useCart } from './contexts/CartContext';
import apiService from './services/api';
import PublicLayout from './components/PublicLayout';
import { Cake, Cookie, Croissant, Gift, Sprout } from 'lucide-react';

interface ProductoDTO {
  id: number;
  categoria_id: number;
  nombre: string;
  descripcion?: string;
  precio: number;
  stock?: number;
  activo?: boolean;
  imagen_url?: string;
}

const formatPrice = (value: number): string =>
  new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(value);

const PILLARS = [
  {
    icon: Sprout,
    title: 'Ingredientes frescos',
    description:
      'Manteca de primera calidad, huevos de campo y frutas de estación elegidas a mano.',
  },
  {
    icon: Croissant,
    title: 'Elaboración artesanal',
    description: 'Horneamos en pequeños lotes diarios, sin apuros y sin atajos.',
  },
  {
    icon: Gift,
    title: 'Ocasiones especiales',
    description: 'Tortas y cajas de regalo personalizadas para cumpleaños y eventos.',
  },
];

const LandingPage = (): ReactNode => {
  const { fadeUp, fadeIn, staggerContainer } = useReducedMotion();
  const { dispatch } = useCart();
  const [productos, setProductos] = useState<ProductoDTO[]>([]);
  const [loadingProductos, setLoadingProductos] = useState(true);

  useEffect(() => {
    let cancelado = false;

    const cargarProductos = async () => {
      try {
        const res = await apiService.getProductos<ProductoDTO[]>();
        if (!cancelado) {
          setProductos(res.data.filter((p) => p.activo !== false).slice(0, 3));
        }
      } catch (error) {
        // La sección de favoritos se oculta si la API no responde.
        console.error('Error al cargar productos destacados:', error);
      } finally {
        if (!cancelado) setLoadingProductos(false);
      }
    };

    cargarProductos();
    return () => {
      cancelado = true;
    };
  }, []);

  const handleAgregar = (producto: ProductoDTO) => {
    dispatch({
      type: 'ADD_ITEM',
      payload: {
        producto_id: producto.id,
        nombre: producto.nombre,
        precio: producto.precio,
        stock_disponible: producto.stock ?? 999,
        imagen: producto.imagen_url,
      },
    });
  };

  return (
    <PublicLayout>
      {/* Hero */}
      <section id="inicio" className="mx-auto max-w-7xl scroll-mt-24 px-6 py-12 md:px-8 lg:py-16">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <motion.div
            className="flex flex-col items-start gap-6 lg:col-span-6 lg:pr-8"
            variants={fadeUp}
            initial="hidden"
            animate="visible"
          >
            <span className="text-xs font-medium uppercase tracking-[0.2em] text-lavender-deep">
              Pastelería artesanal
            </span>
            <h1 className="font-display text-4xl leading-[1.05] tracking-tight text-ink sm:text-5xl lg:text-6xl">
              Dulzura hecha a mano, todos los días
            </h1>
            <p className="max-w-xl text-lg leading-relaxed text-ink-soft">
              Elaboramos tortas de autor, tartas de estación y laminados en pequeños lotes diarios,
              combinando técnicas clásicas con ingredientes nobles de nuestra tierra.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/catalogo"
                className="rounded-xl bg-lavender-deep px-6 py-3.5 text-sm font-medium text-cream no-underline transition-colors hover:bg-plum active:scale-95"
              >
                Ver catálogo
              </Link>
              <a
                href="#nosotros"
                className="rounded-xl border border-lavender-deep px-6 py-3.5 text-sm font-medium text-lavender-deep no-underline transition-colors hover:bg-cream-deep active:scale-95"
              >
                Conocenos
              </a>
            </div>
          </motion.div>

          <motion.div
            className="lg:col-span-6"
            variants={fadeUp}
            initial="hidden"
            animate="visible"
          >
            <div className="aspect-[4/3] overflow-hidden rounded-xl bg-cream-deep shadow-[0_8px_24px_rgba(58,39,74,0.10)] lg:aspect-[5/4]">
              <img
                src="/hero_pastel_cake.png"
                alt="Torta artesanal de Inquieta Dulzura"
                className="size-full object-cover"
              />
            </div>
          </motion.div>
        </div>
      </section>

      {/* Featured products */}
      {(loadingProductos || productos.length > 0) && (
        <section id="favoritos" className="mx-auto max-w-7xl scroll-mt-24 px-6 py-12 md:px-8">
          <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <h2 className="font-display text-3xl tracking-tight text-ink sm:text-4xl">
              Favoritos de la semana
            </h2>
            <Link
              to="/catalogo"
              className="text-sm font-medium text-lavender-deep no-underline underline-offset-4 hover:underline"
            >
              Explorar todo el menú
            </Link>
          </div>

          <motion.div
            className="grid grid-cols-1 gap-6 md:grid-cols-3"
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-80px' }}
          >
            {loadingProductos
              ? [0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="animate-pulse overflow-hidden rounded-xl bg-white shadow-[0_8px_24px_rgba(58,39,74,0.06)]"
                  >
                    <div className="aspect-square bg-cream-deep" />
                    <div className="space-y-3 p-6">
                      <div className="h-4 w-2/3 rounded bg-cream-deep" />
                      <div className="h-3 w-full rounded bg-cream-deep" />
                      <div className="h-9 w-1/3 rounded bg-cream-deep" />
                    </div>
                  </div>
                ))
              : productos.map((producto) => (
                  <motion.article
                    key={producto.id}
                    variants={fadeUp}
                    className="flex flex-col overflow-hidden rounded-xl bg-white shadow-[0_8px_24px_rgba(58,39,74,0.06)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_12px_32px_rgba(58,39,74,0.10)]"
                  >
                    <div className="relative aspect-square overflow-hidden bg-cream-deep">
                      {producto.imagen_url ? (
                        <img
                          src={producto.imagen_url}
                          alt={producto.nombre}
                          loading="lazy"
                          className="size-full object-cover"
                        />
                      ) : (
                        <div className="flex size-full items-center justify-center">
                          <Cake className="size-16 text-lavender/50" />
                        </div>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col justify-between gap-4 p-6">
                      <div>
                        <h3 className="font-display mb-1 text-xl text-ink">{producto.nombre}</h3>
                        {producto.descripcion && (
                          <p className="text-sm leading-relaxed text-ink-soft">
                            {producto.descripcion}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-3 pt-1">
                        <span className="text-base font-semibold text-ink">
                          {formatPrice(producto.precio)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleAgregar(producto)}
                          disabled={producto.stock === 0}
                          className="rounded-xl border border-lavender-deep px-4 py-2 text-sm font-medium text-lavender-deep transition-colors hover:bg-cream-deep active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Agregar
                        </button>
                      </div>
                    </div>
                  </motion.article>
                ))}
          </motion.div>
        </section>
      )}

      {/* About strip */}
      <motion.section
        id="nosotros"
        className="my-12 scroll-mt-24 bg-plum text-cream"
        variants={fadeIn}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: '-100px' }}
      >
        <div className="mx-auto max-w-7xl px-6 py-16 md:px-8 lg:py-20">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-5">
              <div className="aspect-[4/3] overflow-hidden rounded-xl bg-plum/40 lg:aspect-square">
                <img
                  src="/editorial-cake.jpg"
                  alt="Torta artesanal terminada en el obrador"
                  loading="lazy"
                  className="size-full object-cover"
                />
              </div>
            </div>

            <div className="flex flex-col gap-5 lg:col-span-7">
              <span className="text-xs font-medium uppercase tracking-[0.2em] text-mint">
                Nuestro obrador
              </span>
              <p className="max-w-2xl text-lg leading-relaxed text-cream/90">
                Creemos en la pastelería sin apuros. Cada pieza sale de nuestro obrador con manteca
                de primera calidad, huevos de campo y frutas de estación seleccionadas a mano.
              </p>
              <blockquote className="font-display text-2xl italic leading-snug text-mint">
                “Hornear es transformar ingredientes simples en pequeños momentos de calma.”
              </blockquote>
              <div className="pt-2">
                <Link
                  to="/catalogo"
                  className="inline-flex rounded-xl border border-cream/70 px-6 py-3.5 text-sm font-medium text-cream no-underline transition-colors hover:bg-cream hover:text-plum active:scale-95"
                >
                  Ver el catálogo
                </Link>
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Editorial photo band */}
      <motion.section
        className="mx-auto max-w-7xl px-6 pt-16 md:px-8"
        variants={fadeIn}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: '-80px' }}
      >
        <div className="mb-8 flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <h2 className="font-display text-3xl tracking-tight text-ink sm:text-4xl">
            Recién salido del horno
          </h2>
          <p className="max-w-sm text-sm leading-relaxed text-ink-soft">
            Un vistazo a lo que preparamos cada mañana en el obrador.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
          <figure className="sm:col-span-6">
            <div className="aspect-[16/9] overflow-hidden rounded-xl bg-cream-deep">
              <img
                src="/editorial-platter.jpg"
                alt="Variedad de piezas recién horneadas"
                loading="lazy"
                className="size-full object-cover transition-transform duration-500 hover:scale-[1.02]"
              />
            </div>
            <figcaption className="mt-3 text-xs uppercase tracking-[0.15em] text-ink-soft">
              Laminados del día
            </figcaption>
          </figure>

          <figure className="sm:col-span-3">
            <div className="aspect-square overflow-hidden rounded-xl bg-cream-deep">
              <img
                src="/editorial-tart.jpg"
                alt="Tarta de estación"
                loading="lazy"
                className="size-full object-cover transition-transform duration-500 hover:scale-[1.02]"
              />
            </div>
            <figcaption className="mt-3 text-xs uppercase tracking-[0.15em] text-ink-soft">
              Tartas de estación
            </figcaption>
          </figure>

          <figure className="sm:col-span-3">
            <div className="aspect-square overflow-hidden rounded-xl bg-cream-deep">
              <img
                src="/editorial-macarons.jpg"
                alt="Caja de macarons de regalo"
                loading="lazy"
                className="size-full object-cover transition-transform duration-500 hover:scale-[1.02]"
              />
            </div>
            <figcaption className="mt-3 text-xs uppercase tracking-[0.15em] text-ink-soft">
              Cajas de regalo
            </figcaption>
          </figure>
        </div>
      </motion.section>

      {/* Pillars */}
      <section className="mx-auto max-w-7xl px-6 py-12 md:px-8">
        <motion.div
          className="grid grid-cols-1 gap-6 md:grid-cols-3"
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
        >
          {PILLARS.map((pillar) => (
            <motion.article
              key={pillar.title}
              variants={fadeUp}
              className="flex flex-col gap-4 rounded-xl bg-white p-8 shadow-[0_8px_24px_rgba(58,39,74,0.06)]"
            >
              <span className="flex size-12 items-center justify-center rounded-full bg-mint/40">
                <pillar.icon className="size-6 text-mint-ink" />
              </span>
              <h3 className="font-display text-xl text-ink">{pillar.title}</h3>
              <p className="text-sm leading-relaxed text-ink-soft">{pillar.description}</p>
            </motion.article>
          ))}
        </motion.div>
      </section>

      {/* Closing CTA */}
      <motion.section
        className="mx-auto max-w-7xl px-6 py-20 text-center md:px-8 lg:py-28"
        variants={fadeIn}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: '-100px' }}
      >
        <h2 className="font-display mx-auto mb-6 max-w-2xl text-3xl leading-tight tracking-tight text-ink sm:text-4xl lg:text-5xl">
          ¿Listo para endulzar tu día?
        </h2>
        <p className="mx-auto mb-10 max-w-xl text-lg leading-relaxed text-ink-soft">
          Mirá el catálogo completo y armá tu pedido en pocos minutos.
        </p>
        <Link
          to="/catalogo"
          className="inline-flex items-center gap-2 rounded-xl bg-lavender-deep px-8 py-4 text-sm font-medium text-cream no-underline transition-colors hover:bg-plum active:scale-95"
        >
          <Cookie className="size-4" />
          Ver catálogo
        </Link>
      </motion.section>
    </PublicLayout>
  );
};

export default LandingPage;
