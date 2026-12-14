import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import api from './services/api';
import { Ingrediente } from './types/Ingrediente';
import { RecetaDTO, CreateRecetaDTO, UpdateRecetaDTO } from './types/Receta';
import { useNotification } from './contexts/NotificationContext';
import { useConfirm } from './contexts/ConfirmContext';
import { useReducedMotion } from './lib/animations';
import { recetaSchema } from './schemas/receta.schema';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  BookOpen,
  Plus,
  Clock,
  Cake,
  Eye,
  Printer,
  Trash2,
  ChefHat,
  CookingPot,
  X,
  Pencil,
  Package,
} from 'lucide-react';

interface FormIngrediente {
  ingrediente_id: number;
  nombre: string;
  cantidad: number;
  unidad_medida: string;
}

const panelClass =
  'rounded-xl border border-line/70 bg-white shadow-[0_10px_30px_rgba(58,39,74,0.06)]';

const fieldClass =
  'h-20 w-full rounded-lg border border-line bg-white px-2.5 py-1.5 text-base text-ink transition-colors outline-none placeholder:text-ink-soft/60 focus-visible:border-lavender focus-visible:ring-3 focus-visible:ring-lavender/25 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 box-border md:text-sm';

const Recetas: React.FC = () => {
  const confirm = useConfirm();
  const { showNotification } = useNotification();
  const { fadeUp, fadeIn, fadeInFromLeft, staggerContainer } = useReducedMotion();
  const [recetas, setRecetas] = useState<RecetaDTO[]>([]);
  const [selectedReceta, setSelectedReceta] = useState<RecetaDTO | null>(null);
  const [editingReceta, setEditingReceta] = useState<RecetaDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Form state
  const [ingredientesDisponibles, setIngredientesDisponibles] = useState<Ingrediente[]>([]);
  const [formData, setFormData] = useState<{
    nombre: string;
    descripcion: string;
    instrucciones: string;
    tiempo_preparacion: number;
    porciones: number;
    ingredientes: FormIngrediente[];
  }>({
    nombre: '',
    descripcion: '',
    instrucciones: '',
    tiempo_preparacion: 0,
    porciones: 0,
    ingredientes: [],
  });
  const [selectedIngredienteId, setSelectedIngredienteId] = useState<number | ''>('');
  const [cantidad, setCantidad] = useState<number>(1);

  const cargarIngredientes = async () => {
    try {
      const response = await api.getIngredientes();
      setIngredientesDisponibles(response.data);
    } catch {
      showNotification('Error al cargar ingredientes', 'error');
    }
  };

  useEffect(() => {
    if (showModal) {
      void cargarIngredientes();
    }
  }, [showModal]);

  const cargarRecetas = async () => {
    setLoading(true);
    try {
      const response = await api.getRecetas();
      setRecetas(response.data);
    } catch {
      showNotification('Error al cargar recetas', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void cargarRecetas();
  }, []);

  const validateForm = (): boolean => {
    const result = recetaSchema.safeParse({
      ...formData,
      tiempo_preparacion: formData.tiempo_preparacion || 0,
      porciones: formData.porciones || 0,
    });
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

  const handleViewDetail = (receta: RecetaDTO) => {
    setSelectedReceta(receta);
    setShowDetailModal(true);
  };

  const handlePrint = (receta: RecetaDTO) => {
    console.log('Imprimir receta:', receta.nombre);
  };

  const resetForm = () => {
    setFormData({
      nombre: '',
      descripcion: '',
      instrucciones: '',
      tiempo_preparacion: 0,
      porciones: 0,
      ingredientes: [],
    });
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingReceta(null);
    setErrors({});
    setSelectedIngredienteId('');
    setCantidad(1);
    resetForm();
  };

  const handleEdit = (receta: RecetaDTO) => {
    setEditingReceta(receta);
    setFormData({
      nombre: receta.nombre,
      descripcion: receta.descripcion || '',
      instrucciones: receta.instrucciones || '',
      tiempo_preparacion: receta.tiempo_preparacion || 0,
      porciones: receta.porciones || 0,
      ingredientes: (receta.ingredientes || []).map((ing) => ({
        ingrediente_id: ing.ingrediente_id,
        nombre: ing.ingrediente?.nombre || `ID: ${ing.ingrediente_id}`,
        cantidad: ing.cantidad,
        unidad_medida: ing.unidad_medida,
      })),
    });
    setShowModal(true);
  };

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'tiempo_preparacion' || name === 'porciones' ? parseInt(value) || 0 : value,
    }));
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const handleAgregarIngrediente = () => {
    if (!selectedIngredienteId) {
      showNotification('Seleccioná un ingrediente del listado', 'error');
      return;
    }
    if (cantidad <= 0) {
      showNotification('Ingresá una cantidad mayor a 0', 'error');
      return;
    }

    const ingrediente = ingredientesDisponibles.find((i) => i.id === selectedIngredienteId);
    if (!ingrediente) {
      showNotification('Ingrediente no encontrado', 'error');
      return;
    }

    const nuevoIngrediente: FormIngrediente = {
      ingrediente_id: ingrediente.id as number,
      nombre: ingrediente.nombre,
      cantidad: cantidad,
      unidad_medida: ingrediente.unidad_medida,
    };

    setFormData((prev) => ({
      ...prev,
      ingredientes: [...prev.ingredientes, nuevoIngrediente],
    }));

    setSelectedIngredienteId('');
    setCantidad(0);
  };

  const handleEliminarIngrediente = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      ingredientes: prev.ingredientes.filter((_, i) => i !== index),
    }));
  };

  const handleGuardarReceta = async () => {
    if (!validateForm()) return;

    const apiIngredientes = formData.ingredientes.map((i) => ({
      ingrediente_id: i.ingrediente_id,
      cantidad: i.cantidad,
      unidad_medida: i.unidad_medida as 'kg' | 'litros' | 'unidades' | 'gramos' | 'ml',
    }));

    try {
      if (editingReceta) {
        const payload: UpdateRecetaDTO = {
          nombre: formData.nombre,
          descripcion: formData.descripcion,
          instrucciones: formData.instrucciones,
          tiempo_preparacion: formData.tiempo_preparacion,
          porciones: formData.porciones,
          ingredientes: apiIngredientes.length > 0 ? apiIngredientes : undefined,
        };
        await api.updateReceta(editingReceta.id, payload);
        showNotification('Receta actualizada con éxito', 'success');
      } else {
        const payload: CreateRecetaDTO = {
          nombre: formData.nombre,
          descripcion: formData.descripcion,
          instrucciones: formData.instrucciones,
          tiempo_preparacion: formData.tiempo_preparacion,
          porciones: formData.porciones,
          ingredientes: apiIngredientes.length > 0 ? apiIngredientes : undefined,
        };
        await api.createReceta(payload);
        showNotification('Receta creada con éxito', 'success');
      }
      handleCloseModal();
      void cargarRecetas();
    } catch {
      showNotification('Error al guardar receta', 'error');
    }
  };

  const handleEliminarReceta = async (id: number) => {
    const confirmed = await confirm({ message: '¿Estás seguro de eliminar esta receta?' });
    if (!confirmed) return;

    try {
      await api.deleteReceta(id);
      showNotification('Receta eliminada con éxito', 'success');
      void cargarRecetas();
    } catch {
      showNotification('Error al eliminar receta', 'error');
    }
  };

  const getIngredientName = (ing: NonNullable<RecetaDTO['ingredientes']>[number]): string => {
    return ing.ingrediente?.nombre || `ID: ${ing.ingrediente_id}`;
  };

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-ink-soft">
        Cargando recetas...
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
              <BookOpen className="size-5" aria-hidden="true" />
            </span>
            Recetas
          </h1>
          <p className="mt-2 text-ink-soft">Recetas de productos de la pastelería</p>
        </div>
        <Button
          className="bg-plum text-cream hover:bg-plum/90"
          onClick={() => {
            setEditingReceta(null);
            resetForm();
            setErrors({});
            setShowModal(true);
          }}
        >
          <Plus className="size-4" />
          Nueva Receta
        </Button>
      </motion.header>

      {recetas.length === 0 ? (
        <motion.div
          className={`${panelClass} flex min-h-[30vh] flex-col items-center justify-center gap-4 px-6 py-16`}
          variants={fadeIn}
          initial="hidden"
          animate="visible"
        >
          <BookOpen className="size-12 text-lilac" aria-hidden="true" />
          <p className="text-lg text-ink-soft">No hay recetas disponibles</p>
          <Button
            className="bg-plum text-cream hover:bg-plum/90"
            onClick={() => {
              setEditingReceta(null);
              resetForm();
              setErrors({});
              setShowModal(true);
            }}
          >
            <Plus className="size-4" />
            Crear primera receta
          </Button>
        </motion.div>
      ) : (
        <motion.div
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3"
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
        >
          {recetas.map((receta) => (
            <motion.div key={receta.id} variants={fadeUp} layout>
              <article
                className={`${panelClass} flex h-full flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_16px_36px_rgba(58,39,74,0.12)]`}
              >
                <div
                  className="h-1.5 bg-gradient-to-r from-lilac via-lavender to-mint"
                  aria-hidden="true"
                />

                <div className="flex flex-1 flex-col gap-4 p-5">
                  <div>
                    <h2 className="font-display text-lg leading-snug text-ink">{receta.nombre}</h2>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {receta.tiempo_preparacion && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-cream-deep px-2.5 py-1 text-xs text-ink-soft">
                          <Clock className="size-3" aria-hidden="true" />
                          {receta.tiempo_preparacion} min
                        </span>
                      )}
                      {receta.porciones && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-cream-deep px-2.5 py-1 text-xs text-ink-soft">
                          <Cake className="size-3" aria-hidden="true" />
                          {receta.porciones} porciones
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-sm leading-relaxed text-ink-soft">{receta.descripcion}</p>

                  <div className="rounded-lg bg-cream-deep/70 p-3">
                    <h3 className="mb-2 flex items-center gap-1 text-[11px] font-medium tracking-wider text-lavender-deep uppercase">
                      <ChefHat className="size-3" aria-hidden="true" />
                      Ingredientes ({receta.ingredientes?.length || 0})
                    </h3>
                    <ul className="space-y-1">
                      {receta.ingredientes?.slice(0, 3).map((ing) => (
                        <li key={ing.ingrediente_id} className="text-xs text-ink-soft">
                          {getIngredientName(ing)} — {ing.cantidad} {ing.unidad_medida}
                        </li>
                      ))}
                      {(receta.ingredientes?.length || 0) > 3 && (
                        <li className="text-xs text-ink-soft/70 italic">
                          + {(receta.ingredientes?.length || 0) - 3} más...
                        </li>
                      )}
                    </ul>
                  </div>

                  <div className="mt-auto flex items-center gap-1.5">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 border-plum/25 text-plum hover:bg-cream-deep hover:text-plum"
                      onClick={() => handleViewDetail(receta)}
                    >
                      <Eye className="size-3.5" />
                      Ver Detalle
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="text-ink-soft hover:bg-cream-deep hover:text-plum"
                      onClick={() => handleEdit(receta)}
                      title="Editar"
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="text-ink-soft hover:bg-cream-deep hover:text-plum"
                      onClick={() => handlePrint(receta)}
                      title="Imprimir"
                    >
                      <Printer className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="text-red-700/80 hover:bg-red-50 hover:text-red-700"
                      onClick={() => handleEliminarReceta(receta.id)}
                      title="Eliminar"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
              </article>
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* Detail Dialog */}
      <Dialog open={showDetailModal} onOpenChange={setShowDetailModal}>
        <DialogContent className="border-line bg-white sm:max-w-[700px]">
          <DialogHeader>
            <DialogTitle className="font-display flex items-center gap-2 text-xl text-ink">
              <BookOpen className="size-5 text-lavender-deep" aria-hidden="true" />
              {selectedReceta?.nombre}
            </DialogTitle>
          </DialogHeader>

          {selectedReceta && (
            <motion.div
              className="max-h-[65vh] space-y-6 overflow-y-auto pr-1"
              variants={staggerContainer}
              initial="hidden"
              animate="visible"
            >
              {/* Description */}
              <motion.div variants={fadeUp}>
                <h3 className="mb-2 flex items-center gap-1.5 text-sm font-medium text-ink">
                  <BookOpen className="size-4 text-lavender-deep" aria-hidden="true" />
                  Descripción
                </h3>
                <p className="text-sm leading-relaxed text-ink-soft">
                  {selectedReceta.descripcion}
                </p>
              </motion.div>

              {/* Meta cards */}
              <motion.div className="grid grid-cols-1 gap-4 sm:grid-cols-2" variants={fadeUp}>
                <div className="flex items-center gap-3 rounded-lg bg-cream-deep/70 p-4">
                  <Clock className="size-7 text-lavender" aria-hidden="true" />
                  <div>
                    <p className="text-[0.65rem] font-medium tracking-wider text-ink-soft uppercase">
                      Tiempo
                    </p>
                    <p className="font-display text-lg text-ink">
                      {selectedReceta.tiempo_preparacion} min
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-lg bg-cream-deep/70 p-4">
                  <Cake className="size-7 text-lavender" aria-hidden="true" />
                  <div>
                    <p className="text-[0.65rem] font-medium tracking-wider text-ink-soft uppercase">
                      Porciones
                    </p>
                    <p className="font-display text-lg text-ink">{selectedReceta.porciones}</p>
                  </div>
                </div>
              </motion.div>

              {/* Ingredients */}
              <motion.div variants={fadeUp}>
                <h3 className="mb-2 flex items-center gap-1.5 text-sm font-medium text-ink">
                  <CookingPot className="size-4 text-lavender-deep" aria-hidden="true" />
                  Ingredientes
                </h3>
                <div className="space-y-1 rounded-lg bg-cream-deep/70 p-4">
                  {selectedReceta.ingredientes?.map((ing) => (
                    <div
                      key={ing.ingrediente_id}
                      className="flex items-center justify-between gap-3 border-b border-line py-2 last:border-0"
                    >
                      <span className="font-medium text-ink">{getIngredientName(ing)}</span>
                      <span className="shrink-0 font-semibold tabular-nums text-plum">
                        {ing.cantidad} {ing.unidad_medida}
                      </span>
                    </div>
                  ))}
                </div>
              </motion.div>

              {/* Instructions */}
              <motion.div variants={fadeInFromLeft}>
                <h3 className="mb-2 flex items-center gap-1.5 text-sm font-medium text-ink">
                  <ChefHat className="size-4 text-lavender-deep" aria-hidden="true" />
                  Instrucciones
                </h3>
                <div className="space-y-2 rounded-lg bg-mint/20 p-4">
                  {selectedReceta.instrucciones?.split('\n').map((paso, index) => (
                    <div
                      key={index}
                      className="flex gap-3 border-b border-mint/50 py-3 last:border-0"
                    >
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-plum text-sm font-semibold text-cream">
                        {index + 1}
                      </span>
                      <span className="flex-1 pt-1 text-sm leading-relaxed text-ink">{paso}</span>
                    </div>
                  ))}
                </div>
              </motion.div>

              {/* Productos que usan esta receta */}
              <motion.div variants={fadeUp}>
                <h3 className="mb-2 flex items-center gap-1.5 text-sm font-medium text-ink">
                  <Package className="size-4 text-lavender-deep" aria-hidden="true" />
                  Productos que usan esta receta
                </h3>
                <div className="rounded-lg bg-lilac/20 p-4">
                  {selectedReceta.productos && selectedReceta.productos.length > 0 ? (
                    <div className="space-y-1">
                      {selectedReceta.productos.map((prod) => (
                        <div
                          key={prod.producto_id}
                          className="flex items-center justify-between gap-3 border-b border-lilac/50 py-2 last:border-0"
                        >
                          <span className="font-medium text-ink">{prod.nombre}</span>
                          <span className="shrink-0 font-semibold tabular-nums text-plum">
                            Cant: {prod.cantidad_receta}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-ink-soft">
                      No hay productos vinculados a esta receta
                    </p>
                  )}
                </div>
              </motion.div>

              <DialogFooter className="mx-0 mb-0 !mt-6">
                <Button
                  variant="outline"
                  className="border-plum/25 text-plum hover:bg-cream-deep hover:text-plum"
                  onClick={() => handlePrint(selectedReceta)}
                >
                  <Printer className="size-4" />
                  Imprimir Receta
                </Button>
                <Button
                  className="bg-plum text-cream hover:bg-plum/90"
                  onClick={() => setShowDetailModal(false)}
                >
                  Cerrar
                </Button>
              </DialogFooter>
            </motion.div>
          )}
        </DialogContent>
      </Dialog>

      {/* Create/Edit Dialog */}
      <Dialog
        open={showModal}
        onOpenChange={(open) => {
          if (!open) handleCloseModal();
        }}
      >
        <DialogContent className="border-line bg-white sm:max-w-[700px]">
          <DialogHeader className="px-1">
            <DialogTitle className="font-display flex items-center gap-2 text-xl text-ink">
              <BookOpen className="size-5 text-lavender-deep" aria-hidden="true" />
              {editingReceta ? 'Editar Receta' : 'Nueva Receta'}
            </DialogTitle>
          </DialogHeader>

          <motion.div
            className="max-h-[65vh] space-y-4 overflow-y-auto px-1 py-4"
            variants={fadeIn}
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="nombre">Nombre *</Label>
                <Input
                  id="nombre"
                  name="nombre"
                  value={formData.nombre}
                  onChange={handleFormChange}
                  required
                  className={errors.nombre ? 'border-destructive' : ''}
                />
                {errors.nombre && <p className="text-xs text-destructive">{errors.nombre}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="tiempo_preparacion">Tiempo de Preparación (min)</Label>
                <Input
                  id="tiempo_preparacion"
                  type="number"
                  name="tiempo_preparacion"
                  value={formData.tiempo_preparacion || ''}
                  onChange={handleFormChange}
                  className={errors.tiempo_preparacion ? 'border-destructive' : ''}
                />
                {errors.tiempo_preparacion && (
                  <p className="text-xs text-destructive">{errors.tiempo_preparacion}</p>
                )}
              </div>
              <div className="grid gap-2">
                <Label htmlFor="porciones">Porciones</Label>
                <Input
                  id="porciones"
                  type="number"
                  name="porciones"
                  value={formData.porciones || ''}
                  onChange={handleFormChange}
                  className={errors.porciones ? 'border-destructive' : ''}
                />
                {errors.porciones && <p className="text-xs text-destructive">{errors.porciones}</p>}
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="descripcion">Descripción *</Label>
              <textarea
                id="descripcion"
                name="descripcion"
                value={formData.descripcion}
                onChange={handleFormChange}
                rows={3}
                className={`${fieldClass} ${errors.descripcion ? 'border-destructive' : ''}`}
              />
              {errors.descripcion && (
                <p className="text-xs text-destructive">{errors.descripcion}</p>
              )}
            </div>

            <div className="grid gap-2">
              <Label>Ingredientes</Label>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                <div className="grid flex-1 gap-2">
                  <Select
                    value={selectedIngredienteId.toString()}
                    onValueChange={(value) =>
                      setSelectedIngredienteId(value ? parseInt(value) : '')
                    }
                  >
                    <SelectTrigger className="w-full border-line bg-white">
                      <SelectValue placeholder="Seleccionar ingrediente..." />
                    </SelectTrigger>
                    <SelectContent>
                      {ingredientesDisponibles.map((ing) => (
                        <SelectItem key={ing.id} value={String(ing.id)}>
                          {ing.nombre} ({ing.unidad_medida})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Input
                  type="number"
                  placeholder="Cantidad"
                  value={cantidad}
                  onChange={(e) => setCantidad(parseFloat(e.target.value) || 0)}
                  className="w-full border-line bg-white sm:w-28"
                  min="1"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleAgregarIngrediente}
                  className="w-full border-plum/25 text-plum hover:bg-cream-deep hover:text-plum sm:w-auto"
                >
                  <Plus className="size-4" />
                  Agregar
                </Button>
              </div>

              <div className="mt-2 space-y-1 rounded-lg bg-cream-deep/70 p-3">
                {formData.ingredientes.length === 0 && (
                  <p className="text-xs text-ink-soft">No hay ingredientes agregados</p>
                )}
                {formData.ingredientes.map((ing, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between border-b border-line py-1.5 last:border-0"
                  >
                    <span className="text-sm font-medium text-ink">{ing.nombre}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold tabular-nums text-plum">
                        {ing.cantidad} {ing.unidad_medida}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => handleEliminarIngrediente(index)}
                        className="text-red-700/80 hover:bg-red-50 hover:text-red-700"
                      >
                        <X className="size-3" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="instrucciones">Instrucciones</Label>
              <textarea
                id="instrucciones"
                name="instrucciones"
                value={formData.instrucciones}
                onChange={handleFormChange}
                rows={6}
                placeholder="Escribe las instrucciones paso a paso..."
                className={`${fieldClass} h-32`}
              />
            </div>
          </motion.div>

          <DialogFooter className="mx-0 mb-0">
            <Button
              type="button"
              variant="outline"
              className="border-line text-ink-soft hover:bg-cream-deep hover:text-ink"
              onClick={handleCloseModal}
            >
              Cancelar
            </Button>
            <Button className="bg-plum text-cream hover:bg-plum/90" onClick={handleGuardarReceta}>
              <BookOpen className="size-4" />
              Guardar Receta
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Recetas;
