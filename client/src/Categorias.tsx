import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import api from './services/api';
import { useNotification } from './contexts/NotificationContext';
import { useConfirm } from './contexts/ConfirmContext';
import { useReducedMotion } from './lib/animations';
import { categoriaSchema, categoriaUpdateSchema } from './schemas/categoria.schema';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Tags, Plus, Pencil, Trash2, FolderOpen } from 'lucide-react';

interface Categoria {
  id: number;
  nombre: string;
  descripcion?: string;
  created_at: string;
}

const panelClass =
  'rounded-xl border border-line/70 bg-white shadow-[0_10px_30px_rgba(58,39,74,0.06)]';

const Categorias: React.FC = () => {
  const { showNotification } = useNotification();
  const confirm = useConfirm();
  const { fadeUp, fadeIn, staggerContainer } = useReducedMotion();
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingCategoria, setEditingCategoria] = useState<Categoria | null>(null);
  const [formData, setFormData] = useState({
    nombre: '',
    descripcion: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const cargarCategorias = async () => {
    setLoading(true);
    try {
      const response = await api.get<Categoria[]>('/categorias');
      setCategorias(response.data);
    } catch (error) {
      console.error('Error al cargar categorías:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarCategorias();
  }, []);

  const validateForm = (): boolean => {
    const schema = editingCategoria ? categoriaUpdateSchema : categoriaSchema;
    const data = editingCategoria
      ? { nombre: formData.nombre, descripcion: formData.descripcion }
      : formData;
    const result = schema.safeParse(data);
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    try {
      if (editingCategoria) {
        await api.put(`/categorias/${editingCategoria.id}`, formData);
      } else {
        await api.post('/categorias', formData);
      }
      setShowModal(false);
      resetForm();
      cargarCategorias();
      showNotification(
        editingCategoria ? 'Categoría actualizada!' : 'Categoría creada con éxito!',
        'success',
      );
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      const errorMsg = err.response?.data?.message || 'Hubo un error al guardar la categoría.';
      showNotification(errorMsg, 'error');
    }
  };

  const handleEdit = (categoria: Categoria) => {
    setEditingCategoria(categoria);
    setFormData({
      nombre: categoria.nombre,
      descripcion: categoria.descripcion || '',
    });
    setShowModal(true);
  };

  const handleDelete = async (id: number) => {
    const isConfirmed = await confirm({
      title: 'Eliminar Categoría',
      message:
        '¿Estás seguro de eliminar esta categoría? Esto podría afectar a los productos asociados.',
      confirmText: 'Sí, eliminar',
      cancelText: 'Cancelar',
      type: 'danger',
    });

    if (!isConfirmed) return;

    try {
      await api.delete(`/categorias/${id}`);
      cargarCategorias();
      showNotification('Categoría eliminada', 'info');
    } catch (error) {
      console.error('Error al eliminar categoría:', error);
      showNotification('No se pudo eliminar la categoría.', 'error');
    }
  };

  const resetForm = () => {
    setFormData({
      nombre: '',
      descripcion: '',
    });
    setEditingCategoria(null);
  };

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-ink-soft">
        Cargando categorías...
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
              <Tags className="size-5" aria-hidden="true" />
            </span>
            Gestión de Categorías
          </h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-ink-soft">
            Organiza tus productos por tipo
            <span className="inline-block rounded-full bg-cream-deep px-2.5 py-0.5 text-xs font-medium text-lavender-deep">
              {categorias.length} categorías
            </span>
          </p>
        </div>
        <Button
          className="bg-plum text-cream hover:bg-plum/90"
          onClick={() => {
            resetForm();
            setShowModal(true);
            setErrors({});
          }}
        >
          <Plus className="size-4" /> Nueva Categoría
        </Button>
      </motion.header>

      {categorias.length === 0 ? (
        <motion.div
          className={`${panelClass} flex min-h-[30vh] flex-col items-center justify-center gap-4 px-6 py-16 text-ink-soft`}
          variants={fadeIn}
          initial="hidden"
          animate="visible"
        >
          <FolderOpen className="size-12 opacity-30" aria-hidden="true" />
          <p className="text-lg">No hay categorías disponibles</p>
          <Button
            className="bg-plum text-cream hover:bg-plum/90"
            onClick={() => {
              resetForm();
              setShowModal(true);
              setErrors({});
            }}
          >
            <Plus className="size-4" />
            Crear primera categoría
          </Button>
        </motion.div>
      ) : (
        <motion.div
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3"
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
        >
          {categorias.map((categoria) => (
            <motion.article
              key={categoria.id}
              variants={fadeUp}
              layout
              className={`${panelClass} flex flex-col overflow-hidden transition-transform duration-300 hover:-translate-y-1`}
            >
              <div className="h-1.5 bg-gradient-to-r from-lilac via-lavender to-mint" />
              <div className="flex items-start gap-3 px-5 pt-5">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-cream-deep text-lavender-deep">
                  <Tags className="size-4" aria-hidden="true" />
                </span>
                <h2 className="font-display text-lg font-medium text-ink">{categoria.nombre}</h2>
              </div>
              <p className="px-5 pt-3 pb-4 text-sm text-ink-soft">
                {categoria.descripcion || 'Sin descripción'}
              </p>
              <div className="mt-auto flex justify-end gap-1 border-t border-line/70 px-3 py-2">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => handleEdit(categoria)}
                  title="Editar"
                  className="text-ink-soft hover:bg-cream-deep hover:text-plum"
                >
                  <Pencil className="size-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => handleDelete(categoria.id)}
                  title="Eliminar"
                  className="text-destructive hover:bg-red-50 hover:text-destructive"
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </motion.article>
          ))}
        </motion.div>
      )}

      <Dialog
        open={showModal}
        onOpenChange={(open) => {
          if (!open) {
            setShowModal(false);
            setErrors({});
          }
        }}
      >
        <DialogContent className="sm:max-w-[450px]">
          <form onSubmit={handleSubmit} noValidate>
            <DialogHeader>
              <DialogTitle className="font-display flex items-center gap-2 text-xl font-medium text-ink">
                <span className="flex size-8 items-center justify-center rounded-lg bg-lilac/30 text-lavender-deep">
                  <Tags className="size-4" aria-hidden="true" />
                </span>
                {editingCategoria ? 'Editar Categoría' : 'Nueva Categoría'}
              </DialogTitle>
            </DialogHeader>

            <motion.div
              className="grid gap-4 py-4"
              variants={fadeUp}
              initial="hidden"
              animate="visible"
            >
              <div className="grid gap-2">
                <Label htmlFor="nombre" className="text-ink">
                  Nombre *
                </Label>
                <Input
                  id="nombre"
                  value={formData.nombre}
                  onChange={(e) => {
                    setFormData({ ...formData, nombre: e.target.value });
                    if (errors.nombre) setErrors({ ...errors, nombre: '' });
                  }}
                  className={errors.nombre ? 'border-destructive' : ''}
                  placeholder="Ej: Tortas, Panes, Cookies..."
                  required
                />
                {errors.nombre && <p className="text-xs text-destructive">{errors.nombre}</p>}
              </div>

              <div className="grid gap-2">
                <Label htmlFor="descripcion" className="text-ink">
                  Descripción
                </Label>
                <textarea
                  id="descripcion"
                  value={formData.descripcion}
                  onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                  rows={3}
                  placeholder="Breve descripción de la categoría..."
                  className="h-20 w-full rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-base transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm dark:bg-input/30"
                />
              </div>
            </motion.div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                className="border-line"
                onClick={() => {
                  setShowModal(false);
                  setErrors({});
                }}
              >
                Cancelar
              </Button>
              <Button type="submit" className="bg-plum text-cream hover:bg-plum/90">
                {editingCategoria ? 'Actualizar' : 'Crear'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Categorias;
