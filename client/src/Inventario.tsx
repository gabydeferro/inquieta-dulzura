import { ReactNode, FormEvent, useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import api from './services/api';
import { useNotification } from './contexts/NotificationContext';
import { useConfirm } from './contexts/ConfirmContext';
import { useReducedMotion } from './lib/animations';
import { inventarioCreateSchema, inventarioUpdateSchema } from './schemas/inventario.schema';
import { ProductoReceta } from './types/Producto';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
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
  Package,
  Plus,
  Pencil,
  Trash2,
  AlertTriangle,
  Link,
  X,
  Boxes,
  Tag,
  Truck,
} from 'lucide-react';

interface Producto {
  id: number;
  categoria_id: number;
  nombre: string;
  descripcion?: string;
  precio: number;
  costo?: number;
  sku?: string;
  activo: boolean;
  created_at: string;
}

interface Stock {
  id: number;
  producto_id: number;
  cantidad_disponible: number;
  cantidad_minima: number;
  unidad_medida: string;
}

interface ProductoConStock extends Producto {
  stock?: Stock;
}

const panelClass =
  'rounded-xl border border-line/70 bg-white shadow-[0_10px_30px_rgba(58,39,74,0.06)]';

const fieldClass =
  'h-9 w-full rounded-lg border border-line bg-white px-2.5 py-1.5 text-base text-ink transition-colors outline-none placeholder:text-ink-soft/60 focus-visible:border-lavender focus-visible:ring-3 focus-visible:ring-lavender/25 md:text-sm';

const Inventario = (): ReactNode => {
  const { showNotification } = useNotification();
  const confirm = useConfirm();
  const { fadeUp, fadeIn, staggerContainer } = useReducedMotion();
  const [productos, setProductos] = useState<ProductoConStock[]>([]);
  const [categorias, setCategorias] = useState<{ id: number; nombre: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductoConStock | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formData, setFormData] = useState({
    nombre: '',
    descripcion: '',
    precio: '',
    costo: '',
    sku: '',
    categoria_id: '',
    cantidad_disponible: '',
    cantidad_minima: '',
    unidad_medida: 'unidades',
  });

  // Vinculación state
  const [recetasVinculadas, setRecetasVinculadas] = useState<ProductoReceta[]>([]);
  const [todasLasRecetas, setTodasLasRecetas] = useState<{ id: number; nombre: string }[]>([]);
  const [selectedRecetaId, setSelectedRecetaId] = useState<number | ''>('');
  const [cantidadReceta, setCantidadReceta] = useState<number>(1);

  const cargarCategorias = async () => {
    try {
      const response = await api.get<{ id: number; nombre: string }[]>('/categorias');
      setCategorias(response.data);
      if (response.data.length > 0 && !formData.categoria_id) {
        setFormData((prev) => ({ ...prev, categoria_id: response.data[0].id.toString() }));
      }
    } catch (error) {
      console.error('Error al cargar categorías:', error);
    }
  };

  const cargarProductos = async () => {
    try {
      const response = await api.get<ProductoConStock[]>('/productos');
      setProductos(response.data);
    } catch (error) {
      console.error('Error al cargar productos:', error);
      // Fallback a datos mock si falla o no hay datos
      if (productos.length === 0) {
        setProductos([
          {
            id: 1,
            categoria_id: 1,
            nombre: 'Ejemplo de Producto',
            descripcion: 'Carga tus propios productos',
            precio: 0,
            costo: 0,
            sku: '001',
            activo: true,
            created_at: new Date().toISOString(),
            stock: {
              id: 1,
              producto_id: 1,
              cantidad_disponible: 0,
              cantidad_minima: 0,
              unidad_medida: 'unidades',
            },
          },
        ]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void Promise.all([cargarProductos(), cargarCategorias()]);
  }, []);

  const validateForm = (): boolean => {
    const schema = editingProduct ? inventarioUpdateSchema : inventarioCreateSchema;
    const result = schema.safeParse(formData);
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

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validateForm()) return;

    // Convertir strings a números antes de enviar al backend
    const payload = {
      ...formData,
      categoria_id: Number(formData.categoria_id),
      precio: Number(formData.precio),
      costo: formData.costo ? Number(formData.costo) : undefined,
      cantidad_disponible: Number(formData.cantidad_disponible),
      cantidad_minima: Number(formData.cantidad_minima),
    };

    try {
      if (editingProduct) {
        await api.put(`/productos/${editingProduct.id}`, payload);
        showNotification('Producto actualizado con éxito!', 'success');
      } else {
        await api.post('/productos', payload);
        showNotification('Producto creado correctamente! 🍰', 'success');
      }
      setShowModal(false);
      resetForm();
      cargarProductos();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      const errorMsg = err.response?.data?.message || 'Error al guardar el producto.';
      showNotification(errorMsg, 'error');
    }
  };

  const handleEdit = async (producto: ProductoConStock) => {
    setErrors({});
    setEditingProduct(producto);
    setFormData({
      nombre: producto.nombre,
      descripcion: producto.descripcion || '',
      precio: producto.precio.toString(),
      costo: producto.costo?.toString() || '',
      sku: producto.sku || '',
      categoria_id: producto.categoria_id.toString(),
      cantidad_disponible: producto.stock?.cantidad_disponible.toString() || '',
      cantidad_minima: producto.stock?.cantidad_minima.toString() || '',
      unidad_medida: producto.stock?.unidad_medida || 'unidades',
    });
    setShowModal(true);

    // Load vinculación data and available recetas
    try {
      const [recetasResp, todasResp] = await Promise.all([
        api.getRecetasByProducto(producto.id),
        api.getRecetas(),
      ]);
      setRecetasVinculadas(recetasResp.data);
      setTodasLasRecetas(todasResp.data);
    } catch {
      setRecetasVinculadas([]);
      setTodasLasRecetas([]);
    }
  };

  const handleDelete = async (id: number) => {
    const isConfirmed = await confirm({
      title: 'Eliminar Producto',
      message: '¿Estás seguro de eliminar este producto?',
      confirmText: 'Eliminar',
      cancelText: 'Cancelar',
      type: 'danger',
    });

    if (!isConfirmed) return;

    try {
      await api.delete(`/productos/${id}`);
      showNotification('Producto eliminado', 'info');
      cargarProductos();
    } catch (error: unknown) {
      console.error('Error al eliminar producto:', error);
      showNotification('Error al eliminar el producto', 'error');
    }
  };

  const handleVincularReceta = async () => {
    if (!editingProduct || !selectedRecetaId) return;
    try {
      await api.vincularProductoReceta(editingProduct.id, {
        receta_id: selectedRecetaId as number,
        cantidad_receta: cantidadReceta,
      });
      const resp = await api.getRecetasByProducto(editingProduct.id);
      setRecetasVinculadas(resp.data);
      setSelectedRecetaId('');
      setCantidadReceta(1);
      showNotification('Receta vinculada con éxito', 'success');
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      const errorMsg = err.response?.data?.message || 'Error al vincular receta';
      showNotification(errorMsg, 'error');
    }
  };

  const handleDesvincularReceta = async (recetaId: number) => {
    if (!editingProduct) return;
    const isConfirmed = await confirm({
      title: 'Desvincular Receta',
      message: '¿Estás seguro de desvincular esta receta del producto?',
      confirmText: 'Desvincular',
      cancelText: 'Cancelar',
      type: 'danger',
    });
    if (!isConfirmed) return;
    try {
      await api.desvincularProductoReceta(editingProduct.id, recetaId);
      setRecetasVinculadas((prev) => prev.filter((r) => r.receta_id !== recetaId));
      showNotification('Receta desvinculada', 'info');
    } catch {
      showNotification('Error al desvincular receta', 'error');
    }
  };

  const resetForm = () => {
    setFormData({
      nombre: '',
      descripcion: '',
      precio: '',
      costo: '',
      sku: '',
      categoria_id: '1',
      cantidad_disponible: '',
      cantidad_minima: '',
      unidad_medida: 'unidades',
    });
    setEditingProduct(null);
    setRecetasVinculadas([]);
    setTodasLasRecetas([]);
    setSelectedRecetaId('');
    setCantidadReceta(1);
  };

  const getStockStatus = (producto: ProductoConStock) => {
    if (!producto.stock) return 'sin-stock';
    if (producto.stock.cantidad_disponible <= producto.stock.cantidad_minima) return 'stock-bajo';
    return 'stock-ok';
  };

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-ink-soft">
        Cargando inventario...
      </div>
    );
  }

  const criticos = productos.filter((p) => getStockStatus(p) !== 'stock-ok').length;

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
              <Package className="size-5" aria-hidden="true" />
            </span>
            Inventario de Productos
          </h1>
          <p className="mt-2 text-ink-soft">Gestión de productos y stock</p>
        </div>
        <Button
          className="bg-plum text-cream hover:bg-plum/90"
          onClick={() => {
            resetForm();
            setShowModal(true);
            setErrors({});
          }}
        >
          <Plus className="size-4" />
          Nuevo Producto
        </Button>
      </motion.header>

      {productos.length > 0 && (
        <motion.div
          className={`${panelClass} mb-6 flex flex-wrap items-center gap-x-8 gap-y-3 px-5 py-4`}
          variants={fadeIn}
          initial="hidden"
          animate="visible"
        >
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-lg bg-cream-deep text-lavender-deep">
              <Boxes className="size-4" aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-xl leading-none text-ink">{productos.length}</p>
              <p className="mt-1 text-[0.65rem] tracking-wider text-ink-soft uppercase">
                productos
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span
              className={`flex size-9 items-center justify-center rounded-lg ${
                criticos > 0 ? 'bg-amber-100 text-amber-700' : 'bg-mint/30 text-mint-ink'
              }`}
            >
              <AlertTriangle className="size-4" aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-xl leading-none text-ink">{criticos}</p>
              <p className="mt-1 text-[0.65rem] tracking-wider text-ink-soft uppercase">
                requieren reposición
              </p>
            </div>
          </div>
        </motion.div>
      )}

      {productos.length === 0 ? (
        <motion.div
          className={`${panelClass} flex min-h-[30vh] flex-col items-center justify-center gap-4 px-6 py-16 text-ink-soft`}
          variants={fadeIn}
          initial="hidden"
          animate="visible"
        >
          <Package className="size-12 text-lilac" aria-hidden="true" />
          <p className="text-lg">No hay productos disponibles</p>
          <Button
            className="bg-plum text-cream hover:bg-plum/90"
            onClick={() => {
              resetForm();
              setShowModal(true);
              setErrors({});
            }}
          >
            <Plus className="size-4" />
            Crear primer producto
          </Button>
        </motion.div>
      ) : (
        <motion.div
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3"
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
        >
          {productos.map((producto) => {
            const status = getStockStatus(producto);

            return (
              <motion.div key={producto.id} variants={fadeUp} layout>
                <article
                  className={`${panelClass} flex h-full flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_16px_36px_rgba(58,39,74,0.12)] ${
                    status === 'stock-bajo'
                      ? 'border-l-4 border-l-amber-500'
                      : status === 'sin-stock'
                        ? 'border-l-4 border-l-red-400'
                        : ''
                  }`}
                >
                  <div className="flex flex-1 flex-col gap-4 p-5">
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="font-display text-lg leading-snug text-ink">
                        {producto.nombre}
                      </h2>
                      {producto.sku && (
                        <Badge
                          variant="outline"
                          className="shrink-0 border-line bg-cream-deep/70 font-mono text-[0.7rem] text-ink-soft"
                        >
                          {producto.sku}
                        </Badge>
                      )}
                    </div>

                    {producto.descripcion && (
                      <p className="text-sm leading-relaxed text-ink-soft">
                        {producto.descripcion}
                      </p>
                    )}

                    <div className="flex gap-6 rounded-lg bg-cream-deep/70 p-3">
                      <div>
                        <p className="text-[0.65rem] tracking-wider text-ink-soft uppercase">
                          Precio
                        </p>
                        <p className="font-display text-lg tabular-nums text-ink">
                          ${Number(producto.precio).toFixed(2)}
                        </p>
                      </div>
                      {producto.costo ? (
                        <div>
                          <p className="text-[0.65rem] tracking-wider text-ink-soft uppercase">
                            Costo
                          </p>
                          <p className="font-display text-lg tabular-nums text-ink-soft">
                            ${Number(producto.costo).toFixed(2)}
                          </p>
                        </div>
                      ) : null}
                    </div>

                    {producto.stock && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between rounded-lg border border-line/70 px-3 py-2">
                          <span className="flex items-center gap-1.5 font-semibold tabular-nums text-ink">
                            <Truck className="size-3.5 text-lavender-deep" aria-hidden="true" />
                            {producto.stock.cantidad_disponible} {producto.stock.unidad_medida}
                          </span>
                          <span className="text-xs text-ink-soft">
                            Mín: {producto.stock.cantidad_minima}
                          </span>
                        </div>
                        {status !== 'stock-ok' && (
                          <Badge className="w-full justify-center gap-1 bg-amber-100 py-1 text-amber-800">
                            <AlertTriangle className="size-3" aria-hidden="true" />
                            Stock bajo
                          </Badge>
                        )}
                      </div>
                    )}

                    <div className="mt-auto flex items-center justify-between border-t border-line/70 pt-3">
                      <span className="flex items-center gap-1 text-[0.65rem] tracking-wider text-ink-soft/70 uppercase">
                        <Tag className="size-3" aria-hidden="true" />
                        {producto.categoria_id
                          ? `Cat. ${
                              categorias.find((cat) => cat.id === producto.categoria_id)?.nombre ??
                              producto.categoria_id
                            }`
                          : 'Sin categoría'}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="text-ink-soft hover:bg-cream-deep hover:text-plum"
                          onClick={() => handleEdit(producto)}
                          title="Editar"
                        >
                          <Pencil className="size-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="text-red-700/80 hover:bg-red-50 hover:text-red-700"
                          onClick={() => handleDelete(producto.id)}
                          title="Eliminar"
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </article>
              </motion.div>
            );
          })}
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
        <DialogContent className="border-line bg-white sm:max-w-[560px]">
          <form onSubmit={handleSubmit} noValidate>
            <DialogHeader>
              <DialogTitle className="font-display flex items-center gap-2 text-xl text-ink">
                <Package className="size-5 text-lavender-deep" aria-hidden="true" />
                {editingProduct ? 'Editar Producto' : 'Nuevo Producto'}
              </DialogTitle>
            </DialogHeader>

            <motion.div
              className="grid max-h-[65vh] gap-4 overflow-y-auto py-4 pr-1"
              variants={fadeUp}
              initial="hidden"
              animate="visible"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="nombre">Nombre *</Label>
                  <Input
                    id="nombre"
                    value={formData.nombre}
                    onChange={(e) => {
                      setFormData({ ...formData, nombre: e.target.value });
                      if (errors.nombre) setErrors({ ...errors, nombre: '' });
                    }}
                    className={errors.nombre ? 'border-destructive' : ''}
                    required
                  />
                  {errors.nombre && <p className="text-xs text-destructive">{errors.nombre}</p>}
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="sku">SKU</Label>
                  <Input
                    id="sku"
                    value={formData.sku}
                    onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="categoria_id">Categoría *</Label>
                <Select
                  value={formData.categoria_id}
                  onValueChange={(value) => {
                    setFormData({ ...formData, categoria_id: value });
                    if (errors.categoria_id) setErrors({ ...errors, categoria_id: '' });
                  }}
                >
                  <SelectTrigger
                    className={`w-full border-line bg-white ${errors.categoria_id ? 'border-destructive' : ''}`}
                  >
                    <SelectValue placeholder="Seleccionar..." />
                  </SelectTrigger>
                  <SelectContent>
                    {categorias.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id.toString()}>
                        {cat.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.categoria_id && (
                  <p className="text-xs text-destructive">{errors.categoria_id}</p>
                )}
              </div>

              <div className="grid gap-2">
                <Label htmlFor="descripcion">Descripción</Label>
                <textarea
                  id="descripcion"
                  value={formData.descripcion}
                  onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                  rows={3}
                  className={`${fieldClass} h-20`}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="precio">Precio *</Label>
                  <Input
                    id="precio"
                    type="number"
                    step="0.01"
                    value={formData.precio}
                    onChange={(e) => {
                      setFormData({ ...formData, precio: e.target.value });
                      if (errors.precio) setErrors({ ...errors, precio: '' });
                    }}
                    className={errors.precio ? 'border-destructive' : ''}
                    required
                  />
                  {errors.precio && <p className="text-xs text-destructive">{errors.precio}</p>}
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="costo">Costo</Label>
                  <Input
                    id="costo"
                    type="number"
                    step="0.01"
                    value={formData.costo}
                    onChange={(e) => setFormData({ ...formData, costo: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="grid gap-2">
                  <Label htmlFor="cantidad_disponible">Cantidad Disponible *</Label>
                  <Input
                    id="cantidad_disponible"
                    type="number"
                    value={formData.cantidad_disponible}
                    onChange={(e) => {
                      setFormData({ ...formData, cantidad_disponible: e.target.value });
                      if (errors.cantidad_disponible)
                        setErrors({ ...errors, cantidad_disponible: '' });
                    }}
                    className={errors.cantidad_disponible ? 'border-destructive' : ''}
                    required
                  />
                  {errors.cantidad_disponible && (
                    <p className="text-xs text-destructive">{errors.cantidad_disponible}</p>
                  )}
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="cantidad_minima">Cantidad Mínima *</Label>
                  <Input
                    id="cantidad_minima"
                    type="number"
                    value={formData.cantidad_minima}
                    onChange={(e) => {
                      setFormData({ ...formData, cantidad_minima: e.target.value });
                      if (errors.cantidad_minima) setErrors({ ...errors, cantidad_minima: '' });
                    }}
                    className={errors.cantidad_minima ? 'border-destructive' : ''}
                    required
                  />
                  {errors.cantidad_minima && (
                    <p className="text-xs text-destructive">{errors.cantidad_minima}</p>
                  )}
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="unidad_medida">Unidad</Label>
                  <Select
                    value={formData.unidad_medida}
                    onValueChange={(value) => setFormData({ ...formData, unidad_medida: value })}
                  >
                    <SelectTrigger className="w-full border-line bg-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="unidades">Unidades</SelectItem>
                      <SelectItem value="kg">Kilogramos</SelectItem>
                      <SelectItem value="litros">Litros</SelectItem>
                      <SelectItem value="docenas">Docenas</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </motion.div>

            {/* Recetas vinculadas section */}
            {editingProduct && (
              <div className="border-t border-line/70 pt-4">
                <h4 className="mb-3 flex items-center gap-1.5 text-sm font-medium text-ink">
                  <Link className="size-4 text-lavender-deep" aria-hidden="true" />
                  Recetas vinculadas
                </h4>

                {/* Add receta form */}
                <div className="mb-3 flex flex-wrap items-end gap-2">
                  <div className="min-w-[180px] flex-1">
                    <Label className="text-xs text-ink-soft">Receta</Label>
                    <Select
                      value={selectedRecetaId.toString()}
                      onValueChange={(v) => setSelectedRecetaId(v ? parseInt(v) : '')}
                    >
                      <SelectTrigger className="w-full border-line bg-white">
                        <SelectValue placeholder="Seleccionar receta..." />
                      </SelectTrigger>
                      <SelectContent>
                        {todasLasRecetas
                          .filter((r) => !recetasVinculadas.some((v) => v.receta_id === r.id))
                          .map((r) => (
                            <SelectItem key={r.id} value={r.id.toString()}>
                              {r.nombre}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="w-24">
                    <Label className="text-xs text-ink-soft">Cantidad</Label>
                    <Input
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={cantidadReceta}
                      onChange={(e) => setCantidadReceta(parseFloat(e.target.value) || 1)}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    className="border-plum/25 text-plum hover:bg-cream-deep hover:text-plum"
                    onClick={handleVincularReceta}
                    disabled={!selectedRecetaId}
                  >
                    <Plus className="size-4" />
                    Vincular
                  </Button>
                </div>

                {/* Linked recetas list */}
                <div className="space-y-1 rounded-lg bg-cream-deep/70 p-3">
                  {recetasVinculadas.length === 0 && (
                    <p className="text-xs text-ink-soft">No hay recetas vinculadas</p>
                  )}
                  {recetasVinculadas.map((receta) => (
                    <div
                      key={receta.receta_id}
                      className="flex items-center justify-between border-b border-line/70 py-1.5 last:border-0"
                    >
                      <span className="text-sm font-medium text-ink">{receta.nombre}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs tabular-nums text-ink-soft">
                          Cant: {receta.cantidad_receta}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          className="text-red-700/80 hover:bg-red-50 hover:text-red-700"
                          onClick={() => handleDesvincularReceta(receta.receta_id)}
                        >
                          <X className="size-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <DialogFooter className="mx-0 mb-0 border-t border-line/70 pt-4">
              <Button
                type="button"
                variant="outline"
                className="border-line text-ink-soft hover:bg-cream-deep hover:text-ink"
                onClick={() => {
                  setShowModal(false);
                  setErrors({});
                }}
              >
                Cancelar
              </Button>
              <Button type="submit" className="bg-plum text-cream hover:bg-plum/90">
                {editingProduct ? 'Actualizar' : 'Crear'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Inventario;
