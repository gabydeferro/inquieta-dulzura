import { ReactNode, useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useReducedMotion } from './lib/animations';
import { useCart } from './contexts/CartContext';
import PublicLayout from './components/PublicLayout';
import { Cake, PackageOpen, Sparkles } from 'lucide-react';
import apiService from './services/api';

// Interfaces que coinciden con los DTOs del backend
interface CategoriaDTO {
  id: number;
  nombre: string;
  descripcion?: string;
  activo: boolean;
}

interface ProductoDTO {
  id: number;
  categoria_id: number;
  nombre: string;
  descripcion?: string;
  precio: number;
  stock?: number;
  activo?: boolean;
  imagen_url?: string;
  categoriaNombre?: string;
}

const formatPrice = (value: number): string =>
  new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(value);

const capitalize = (value: string): string => value.charAt(0).toUpperCase() + value.slice(1);

const Catalogo = (): ReactNode => {
  const { fadeUp, fadeIn, staggerContainer } = useReducedMotion();
  const { dispatch } = useCart();
  const [productos, setProductos] = useState<ProductoDTO[]>([]);
  const [categorias, setCategorias] = useState<CategoriaDTO[]>([]);
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState<number | 'todas'>('todas');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const mapearCategorias = (lista: ProductoDTO[], cats: CategoriaDTO[]): ProductoDTO[] => {
    const categoriasMap = new Map(cats.map((c) => [c.id, c.nombre]));
    return lista.map((p) => ({
      ...p,
      categoriaNombre: categoriasMap.get(p.categoria_id) || 'Sin categoría',
    }));
  };

  useEffect(() => {
    const cargarDatosIniciales = async () => {
      try {
        setLoading(true);
        setError(null);

        const [categoriasRes, productosRes] = await Promise.all([
          apiService.getCategorias<CategoriaDTO[]>(),
          apiService.getProductos<ProductoDTO[]>(),
        ]);

        setCategorias(categoriasRes.data);
        setProductos(mapearCategorias(productosRes.data, categoriasRes.data));
      } catch (err) {
        console.error('Error al cargar datos iniciales:', err);
        setError('No se pudieron cargar los productos. Intentalo de nuevo más tarde.');
      } finally {
        setLoading(false);
      }
    };

    cargarDatosIniciales();
  }, []);

  const handleFiltroClick = async (id: number | 'todas') => {
    setCategoriaSeleccionada(id);
    setLoading(true);
    setError(null);
    try {
      const productosRes =
        id === 'todas'
          ? await apiService.getProductos<ProductoDTO[]>()
          : await apiService.getProductosByCategoria<ProductoDTO[]>(id);

      setProductos(mapearCategorias(productosRes.data, categorias));
    } catch (err) {
      console.error(`Error al filtrar por categoría ${id}:`, err);
      setError('Error al filtrar los productos.');
    } finally {
      setLoading(false);
    }
  };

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

  const categoriasFiltro: { id: number | 'todas'; nombre: string }[] = [
    { id: 'todas', nombre: 'Todas' },
    ...categorias.map((c) => ({ id: c.id, nombre: c.nombre })),
  ];

  return (
    <PublicLayout>
      {/* Page header */}
      <motion.section
        className="mx-auto max-w-7xl px-6 pb-10 pt-14 md:px-8 lg:pt-20"
        variants={fadeUp}
        initial="hidden"
        animate="visible"
      >
        <span className="text-xs font-medium uppercase tracking-[0.2em] text-lavender-deep">
          Catálogo
        </span>
        <h1 className="font-display mt-3 max-w-2xl text-4xl leading-[1.05] tracking-tight text-ink sm:text-5xl">
          Nuestro catálogo
        </h1>
        <p className="mt-4 max-w-xl text-lg leading-relaxed text-ink-soft">
          Tortas, tartas y laminados elaborados en pequeños lotes diarios. Elegí tus favoritos y
          armá el pedido.
        </p>
      </motion.section>

      {/* Category filters */}
      <section className="sticky top-20 z-40 border-y border-line/70 bg-cream/95 backdrop-blur">
        <div className="mx-auto max-w-7xl px-6 py-4 md:px-8">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por categoría">
            {categoriasFiltro.map((cat) => {
              const activa = categoriaSeleccionada === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleFiltroClick(cat.id)}
                  aria-pressed={activa}
                  className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors active:scale-95 ${
                    activa
                      ? 'border-transparent bg-plum text-cream'
                      : 'border-line text-ink-soft hover:border-lavender-deep hover:text-lavender-deep'
                  }`}
                >
                  {capitalize(cat.nombre)}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Product grid */}
      <section className="mx-auto max-w-7xl px-6 py-12 md:px-8">
        {loading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="animate-pulse overflow-hidden rounded-xl bg-white shadow-[0_8px_24px_rgba(58,39,74,0.06)]"
              >
                <div className="aspect-square bg-cream-deep" />
                <div className="space-y-3 p-6">
                  <div className="h-3 w-1/3 rounded bg-cream-deep" />
                  <div className="h-4 w-2/3 rounded bg-cream-deep" />
                  <div className="h-3 w-full rounded bg-cream-deep" />
                  <div className="h-9 w-1/3 rounded bg-cream-deep" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="flex flex-col items-center gap-4 py-16 text-center">
            <p className="text-ink-soft">{error}</p>
            <button
              type="button"
              onClick={() => handleFiltroClick(categoriaSeleccionada)}
              className="rounded-xl border border-lavender-deep px-5 py-2.5 text-sm font-medium text-lavender-deep transition-colors hover:bg-cream-deep active:scale-95"
            >
              Reintentar
            </button>
          </div>
        ) : productos.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-16 text-center text-ink-soft">
            <PackageOpen className="size-12 text-lavender/50" />
            <p className="text-lg">No hay productos en esta categoría</p>
          </div>
        ) : (
          <motion.div
            className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
          >
            {productos.map((producto) => {
              const sinStock = producto.stock === 0;
              return (
                <motion.article
                  key={producto.id}
                  variants={fadeUp}
                  layout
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
                      <span className="text-[11px] font-medium uppercase tracking-[0.15em] text-lavender-deep">
                        {producto.categoriaNombre}
                      </span>
                      <h2 className="font-display mb-1 mt-1 text-xl text-ink">{producto.nombre}</h2>
                      {producto.descripcion && (
                        <p className="line-clamp-2 text-sm leading-relaxed text-ink-soft">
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
                        disabled={sinStock}
                        className="rounded-xl border border-lavender-deep px-4 py-2 text-sm font-medium text-lavender-deep transition-colors hover:bg-cream-deep active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {sinStock ? 'Sin stock' : 'Agregar'}
                      </button>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </motion.div>
        )}
      </section>

      {/* Closing CTA */}
      <motion.section
        className="my-12 bg-plum px-6 py-16 text-cream md:px-8 lg:py-20"
        variants={fadeIn}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true }}
      >
        <div className="mx-auto flex max-w-7xl flex-col items-start gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-3">
            <Sparkles className="size-8 text-mint" />
            <h2 className="font-display max-w-xl text-3xl leading-tight tracking-tight sm:text-4xl">
              ¿Tenés un evento especial?
            </h2>
            <p className="max-w-xl text-lg leading-relaxed text-cream/90">
              Contanos tu idea y preparamos algo único: tortas de autor, mesas dulces y cajas de
              regalo.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <a
              href="mailto:info@inquietadulzura.com"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-cream px-6 py-3.5 text-sm font-medium text-plum no-underline transition-colors hover:bg-white active:scale-95"
            >
              Pedir presupuesto
            </a>
            <span className="text-sm text-cream/80">
              También nos encontrás por WhatsApp e Instagram.
            </span>
          </div>
        </div>
      </motion.section>
    </PublicLayout>
  );
};

export default Catalogo;
