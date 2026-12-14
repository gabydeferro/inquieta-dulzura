import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import api, { PaginatedResponse } from './services/api';
import { Cliente, ClienteForm } from './types/Cliente';
import { useNotification } from './contexts/NotificationContext';
import { useConfirm } from './contexts/ConfirmContext';
import { useReducedMotion } from './lib/animations';
import { clienteCreateSchema, clienteUpdateSchema } from './schemas/cliente.schema';
import { Table, TableHead, TableHeader, TableCell, TableRow } from '@/components/ui/table';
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
  Users,
  Plus,
  Pencil,
  Trash2,
  Search,
  ChevronLeft,
  ChevronRight,
  Phone,
  Mail,
  MapPin,
} from 'lucide-react';

const emptyForm: ClienteForm = {
  nombre: '',
  telefono: '',
  email: '',
  direccion: '',
  notas: '',
};

const PAGE_SIZE = 20;

const panelClass =
  'rounded-xl border border-line/70 bg-white shadow-[0_10px_30px_rgba(58,39,74,0.06)]';

const fieldClass =
  'h-20 w-full rounded-lg border border-line bg-white px-2.5 py-1.5 text-base text-ink transition-colors outline-none placeholder:text-ink-soft/60 focus-visible:border-lavender focus-visible:ring-3 focus-visible:ring-lavender/25 md:text-sm';

const initials = (nombre: string): string =>
  nombre
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

const Clientes: React.FC = () => {
  const { showNotification } = useNotification();
  const confirm = useConfirm();
  const { fadeUp, fadeIn, staggerContainer } = useReducedMotion();

  const [data, setData] = useState<PaginatedResponse<Cliente> | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [editingCliente, setEditingCliente] = useState<Cliente | null>(null);
  const [formData, setFormData] = useState<ClienteForm>(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const fetchClientes = useCallback(
    async (currentPage: number, query: string) => {
      setLoading(true);
      try {
        const response = await api.getClientes(query || undefined, currentPage, PAGE_SIZE);
        setData(response.data);
      } catch {
        showNotification('Error al cargar clientes', 'error');
      } finally {
        setLoading(false);
      }
    },
    [showNotification],
  );

  useEffect(() => {
    void fetchClientes(page, search);
  }, [page, fetchClientes]);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setPage(1);
      void fetchClientes(1, value);
    }, 300);
  };

  const validateForm = (): boolean => {
    const schema = editingCliente ? clienteUpdateSchema : clienteCreateSchema;
    const result = schema.safeParse(formData);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of result.error.issues) {
        const field = issue.path.join('.');
        if (!fieldErrors[field]) fieldErrors[field] = issue.message;
      }
      setErrors(fieldErrors);
      return false;
    }
    setErrors({});
    return true;
  };

  const resetForm = () => {
    setFormData(emptyForm);
    setEditingCliente(null);
    setErrors({});
  };

  const openCreate = () => {
    resetForm();
    setShowModal(true);
  };

  const openEdit = (cliente: Cliente) => {
    setEditingCliente(cliente);
    setFormData({
      nombre: cliente.nombre,
      telefono: cliente.telefono || '',
      email: cliente.email || '',
      direccion: cliente.direccion || '',
      notas: cliente.notas || '',
    });
    setErrors({});
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    // Clean up empty optional strings to undefined before sending
    const payload: ClienteForm = {
      nombre: formData.nombre,
      telefono: formData.telefono || undefined,
      email: formData.email || undefined,
      direccion: formData.direccion || undefined,
      notas: formData.notas || undefined,
    };

    try {
      if (editingCliente) {
        await api.updateCliente(editingCliente.id, payload);
        showNotification('Cliente actualizado con exito', 'success');
      } else {
        await api.createCliente(payload);
        showNotification('Cliente creado correctamente', 'success');
      }
      setShowModal(false);
      resetForm();
      void fetchClientes(page, search);
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      showNotification(err.response?.data?.message || 'Error al guardar el cliente', 'error');
    }
  };

  const handleDelete = async (cliente: Cliente) => {
    const isConfirmed = await confirm({
      title: 'Eliminar Cliente',
      message: `Desea eliminar a "${cliente.nombre}"? Esta accion es reversible.`,
      confirmText: 'Eliminar',
      cancelText: 'Cancelar',
      type: 'danger',
    });

    if (!isConfirmed) return;

    try {
      await api.deleteCliente(cliente.id);
      showNotification('Cliente eliminado', 'info');
      void fetchClientes(page, search);
    } catch {
      showNotification('Error al eliminar el cliente', 'error');
    }
  };

  const totalPages = data?.totalPages ?? 1;

  return (
    <div className="mx-auto max-w-[1400px]">
      {/* Header */}
      <motion.header
        className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"
        variants={fadeUp}
        initial="hidden"
        animate="visible"
      >
        <div>
          <h1 className="font-display flex items-center gap-3 text-3xl font-medium tracking-tight text-ink sm:text-4xl">
            <span className="flex size-11 items-center justify-center rounded-xl bg-lilac/30 text-lavender-deep">
              <Users className="size-5" aria-hidden="true" />
            </span>
            Clientes
          </h1>
          <p className="mt-2 text-ink-soft">Gestion de clientes registrados</p>
        </div>
        <Button className="bg-plum text-cream hover:bg-plum/90" onClick={openCreate}>
          <Plus className="size-4" />
          Nuevo Cliente
        </Button>
      </motion.header>

      {/* Search + Pagination Controls */}
      <motion.div
        className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
        variants={fadeUp}
        initial="hidden"
        animate="visible"
      >
        <div className="relative w-full max-w-sm flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-soft/70"
            aria-hidden="true"
          />
          <Input
            placeholder="Buscar por nombre, email o telefono..."
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="h-10 border-line bg-white pl-9 text-ink placeholder:text-ink-soft/60"
          />
        </div>

        {data && data.total > PAGE_SIZE && (
          <div className="flex items-center gap-2 text-sm text-ink-soft">
            <span className="tabular-nums">
              Pagina {page} de {totalPages} ({data.total} clientes)
            </span>
            <Button
              variant="outline"
              size="icon-sm"
              className="border-line text-ink-soft hover:bg-cream-deep hover:text-plum"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="size-4" />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              className="border-line text-ink-soft hover:bg-cream-deep hover:text-plum"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        )}
      </motion.div>

      {/* Table */}
      {loading ? (
        <div className="flex min-h-[30vh] items-center justify-center text-ink-soft">
          Cargando clientes...
        </div>
      ) : !data || data.data.length === 0 ? (
        <motion.div
          className={`${panelClass} flex min-h-[30vh] flex-col items-center justify-center gap-3 px-6 py-16 text-ink-soft`}
          variants={fadeIn}
          initial="hidden"
          animate="visible"
        >
          <Users className="size-12 text-lilac" aria-hidden="true" />
          <p>
            {search ? 'No se encontraron clientes con esa busqueda' : 'No hay clientes registrados'}
          </p>
        </motion.div>
      ) : (
        <motion.div className={`${panelClass} overflow-hidden`} variants={fadeIn}>
          <Table>
            <TableHeader>
              <TableRow className="border-line/70 bg-cream-deep/60 hover:bg-cream-deep/60">
                <TableHead className="text-[0.7rem] tracking-wider text-ink-soft uppercase">
                  Nombre
                </TableHead>
                <TableHead className="hidden text-[0.7rem] tracking-wider text-ink-soft uppercase sm:table-cell">
                  Telefono
                </TableHead>
                <TableHead className="hidden text-[0.7rem] tracking-wider text-ink-soft uppercase md:table-cell">
                  Email
                </TableHead>
                <TableHead className="hidden text-[0.7rem] tracking-wider text-ink-soft uppercase lg:table-cell">
                  Direccion
                </TableHead>
                <TableHead className="text-right text-[0.7rem] tracking-wider text-ink-soft uppercase">
                  Acciones
                </TableHead>
              </TableRow>
            </TableHeader>
            <motion.tbody variants={staggerContainer} initial="hidden" animate="visible">
              {data.data.map((cliente) => (
                <motion.tr
                  key={cliente.id}
                  variants={fadeUp}
                  className="border-line/70 transition-colors hover:bg-cream/60"
                >
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-plum/10 text-xs font-semibold text-plum">
                        {initials(cliente.nombre)}
                      </span>
                      <span className="font-medium text-ink">{cliente.nombre}</span>
                    </div>
                  </TableCell>
                  <TableCell className="hidden text-ink-soft sm:table-cell">
                    {cliente.telefono ? (
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <Phone className="size-3 text-lavender-deep/70" aria-hidden="true" />
                        {cliente.telefono}
                      </span>
                    ) : (
                      <span className="text-ink-soft/40 italic">—</span>
                    )}
                  </TableCell>
                  <TableCell className="hidden text-ink-soft md:table-cell">
                    {cliente.email ? (
                      <span className="inline-flex items-center gap-1.5">
                        <Mail className="size-3 text-lavender-deep/70" aria-hidden="true" />
                        {cliente.email}
                      </span>
                    ) : (
                      <span className="text-ink-soft/40 italic">—</span>
                    )}
                  </TableCell>
                  <TableCell className="hidden text-ink-soft lg:table-cell">
                    {cliente.direccion ? (
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="size-3 text-lavender-deep/70" aria-hidden="true" />
                        {cliente.direccion}
                      </span>
                    ) : (
                      <span className="text-ink-soft/40 italic">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1.5">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="text-ink-soft hover:bg-cream-deep hover:text-plum"
                        onClick={() => openEdit(cliente)}
                        title="Editar"
                      >
                        <Pencil className="size-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="text-red-700/80 hover:bg-red-50 hover:text-red-700"
                        onClick={() => void handleDelete(cliente)}
                        title="Eliminar"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </TableCell>
                </motion.tr>
              ))}
            </motion.tbody>
          </Table>
        </motion.div>
      )}

      {/* Bottom Pagination */}
      {data && data.total > PAGE_SIZE && (
        <div className="mt-4 flex items-center justify-center gap-3">
          <Button
            variant="outline"
            size="sm"
            className="border-line text-ink-soft hover:bg-cream-deep hover:text-plum"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            <ChevronLeft className="size-4" /> Anterior
          </Button>
          <span className="text-sm tabular-nums text-ink-soft">
            Pagina {page} de {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            className="border-line text-ink-soft hover:bg-cream-deep hover:text-plum"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Siguiente <ChevronRight className="size-4" />
          </Button>
        </div>
      )}

      {/* Create / Edit Dialog */}
      <Dialog
        open={showModal}
        onOpenChange={(open) => {
          if (!open) {
            setShowModal(false);
            setErrors({});
          }
        }}
      >
        <DialogContent className="border-line bg-white sm:max-w-[520px]">
          <form onSubmit={(e) => void handleSubmit(e)} noValidate>
            <DialogHeader>
              <DialogTitle className="font-display flex items-center gap-2 text-xl text-ink">
                <Users className="size-5 text-lavender-deep" aria-hidden="true" />
                {editingCliente ? 'Editar Cliente' : 'Nuevo Cliente'}
              </DialogTitle>
            </DialogHeader>

            <motion.div className="grid gap-4 py-4" variants={fadeIn}>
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
                  placeholder="Nombre completo"
                  required
                />
                {errors.nombre && <p className="text-xs text-destructive">{errors.nombre}</p>}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="telefono">Telefono</Label>
                  <Input
                    id="telefono"
                    value={formData.telefono}
                    onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
                    placeholder="11-1234-5678"
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => {
                      setFormData({ ...formData, email: e.target.value });
                      if (errors.email) setErrors({ ...errors, email: '' });
                    }}
                    className={errors.email ? 'border-destructive' : ''}
                    placeholder="cliente@email.com"
                  />
                  {errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="direccion">Direccion</Label>
                <Input
                  id="direccion"
                  value={formData.direccion}
                  onChange={(e) => setFormData({ ...formData, direccion: e.target.value })}
                  placeholder="Calle, numero, localidad"
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="notas">Notas</Label>
                <textarea
                  id="notas"
                  value={formData.notas}
                  onChange={(e) => setFormData({ ...formData, notas: e.target.value })}
                  rows={3}
                  className={fieldClass}
                  placeholder="Notas adicionales sobre el cliente..."
                />
              </div>
            </motion.div>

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
                {editingCliente ? 'Actualizar' : 'Crear'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Clientes;
