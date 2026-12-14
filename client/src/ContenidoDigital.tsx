import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import api from './services/api';
import { useReducedMotion } from './lib/animations';
import { contenidoDigitalCreateSchema } from './schemas/contenido-digital.schema';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Images, Search, Trash2 } from 'lucide-react';

interface Imagen {
  id: number;
  productoId: number;
  url: string;
  titulo: string;
  descripcion?: string;
  etiquetas: string[];
  fechaSubida: Date;
  tipo: 'imagen' | 'video';
}

const panelClass =
  'rounded-xl border border-line/70 bg-white shadow-[0_10px_30px_rgba(58,39,74,0.06)]';

export const ContenidoDigital: React.FC = () => {
  const [imagenes, setImagenes] = useState<Imagen[]>([]);
  const [filtroEtiqueta, setFiltroEtiqueta] = useState('');
  const [loading, setLoading] = useState(true);
  const [, setErrors] = useState<Record<string, string>>({});
  const { fadeUp, fadeIn, staggerContainer } = useReducedMotion();

  const cargarImagenes = async () => {
    try {
      const response = await api.getContenidoDigital<Imagen[]>();
      setImagenes(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error('Error al cargar imágenes:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void cargarImagenes();
  }, []);

  const imagenesFiltradas = filtroEtiqueta
    ? imagenes.filter((img) =>
        img.etiquetas.some((e) => e.toLowerCase().includes(filtroEtiqueta.toLowerCase())),
      )
    : imagenes;

  const handleEliminar = async (id: number) => {
    if (!confirm('¿Estás seguro de eliminar esta imagen?')) return;

    try {
      await api.deleteContenidoDigital(id);
      setImagenes(imagenes.filter((img) => img.id !== id));
    } catch (error) {
      console.error('Error al eliminar imagen:', error);
    }
  };

  const validateForm = (data: Record<string, unknown>): boolean => {
    const result = contenidoDigitalCreateSchema.safeParse(data);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of result.error.issues) {
        const field = issue.path.join('.');
        if (!fieldErrors[field]) {
          fieldErrors[field] = issue.message;
        }
      }
      setErrors(fieldErrors);
      return false;
    }
    setErrors({});
    return true;
  };
  void validateForm;

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-ink-soft">
        Cargando contenido digital...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1400px]">
      <motion.header
        className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"
        variants={fadeUp}
        initial="hidden"
        animate="visible"
      >
        <div>
          <h1 className="font-display flex items-center gap-3 text-3xl font-medium tracking-tight text-ink sm:text-4xl">
            <span className="flex size-11 items-center justify-center rounded-xl bg-lilac/30 text-lavender-deep">
              <Images className="size-5" aria-hidden="true" />
            </span>
            Contenido Digital
          </h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-ink-soft">
            Gestión de fotos y videos de productos
            <span className="inline-block rounded-full bg-cream-deep px-2.5 py-0.5 text-xs font-medium text-lavender-deep">
              {imagenes.length} archivos
            </span>
          </p>
        </div>
      </motion.header>

      <motion.div
        className={`${panelClass} mb-6 flex items-center gap-3 px-4 py-3`}
        variants={fadeUp}
        initial="hidden"
        animate="visible"
      >
        <Search className="size-4 shrink-0 text-ink-soft" aria-hidden="true" />
        <Input
          type="text"
          placeholder="Filtrar por etiqueta..."
          value={filtroEtiqueta}
          onChange={(e) => setFiltroEtiqueta(e.target.value)}
          className="border-0 bg-transparent shadow-none focus-visible:ring-0"
        />
      </motion.div>

      {imagenesFiltradas.length === 0 ? (
        <motion.div
          className={`${panelClass} flex min-h-[30vh] flex-col items-center justify-center gap-4 px-6 py-16 text-ink-soft`}
          variants={fadeIn}
          initial="hidden"
          animate="visible"
        >
          <Images className="size-12 opacity-30" aria-hidden="true" />
          <p className="text-lg">No hay imágenes disponibles</p>
        </motion.div>
      ) : (
        <motion.div
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3"
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
        >
          {imagenesFiltradas.map((imagen) => (
            <motion.article
              key={imagen.id}
              variants={fadeUp}
              layout
              className={`${panelClass} flex flex-col overflow-hidden transition-transform duration-300 hover:-translate-y-1`}
            >
              <div className="h-1.5 bg-gradient-to-r from-lilac via-lavender to-mint" />
              <div className="aspect-[4/3] overflow-hidden bg-cream-deep">
                {imagen.tipo === 'imagen' ? (
                  <img
                    src={imagen.url}
                    alt={imagen.titulo}
                    className="size-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <video src={imagen.url} controls className="size-full object-cover" />
                )}
              </div>
              <div className="flex flex-1 flex-col px-5 pt-4 pb-4">
                <h3 className="font-display text-lg font-medium text-ink">{imagen.titulo}</h3>
                {imagen.descripcion && (
                  <p className="pt-1 text-sm text-ink-soft">{imagen.descripcion}</p>
                )}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {imagen.etiquetas.map((etiqueta, idx) => (
                    <span
                      key={`${etiqueta}-${idx}`}
                      className="rounded-full bg-lilac/25 px-2.5 py-0.5 text-xs font-medium text-lavender-deep"
                    >
                      {etiqueta}
                    </span>
                  ))}
                </div>
                <div className="mt-auto flex justify-end gap-1 border-t border-line/70 pt-3">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleEliminar(imagen.id)}
                    title="Eliminar"
                    className="text-destructive hover:bg-red-50 hover:text-destructive"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                    Eliminar
                  </Button>
                </div>
              </div>
            </motion.article>
          ))}
        </motion.div>
      )}
    </div>
  );
};

export default ContenidoDigital;
