import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import api, { PaginatedResponse } from './services/api';
import { VentaHistorial } from './types/Venta';
import { Cliente } from './types/Cliente';
import { useNotification } from './contexts/NotificationContext';
import { useReducedMotion } from './lib/animations';
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableCell,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { History, ChevronLeft, ChevronRight, X, Filter } from 'lucide-react';

const PAGE_SIZE = 20;

const METODOS_PAGO = [
  { value: 'efectivo', label: 'Efectivo' },
  { value: 'tarjeta', label: 'Tarjeta' },
  { value: 'transferencia', label: 'Transferencia' },
  { value: 'mercado_pago', label: 'Mercado Pago' },
  { value: 'cuenta_dni', label: 'Cuenta DNI' },
  { value: 'modo', label: 'Modo' },
  { value: 'otro', label: 'Otro' },
];

interface Filters {
  fecha_desde: string;
  fecha_hasta: string;
  metodo_pago: string;
  cliente_id: string;
}

const emptyFilters: Filters = {
  fecha_desde: '',
  fecha_hasta: '',
  metodo_pago: '',
  cliente_id: '',
};

const panelClass =
  'rounded-xl border border-line/70 bg-white shadow-[0_10px_30px_rgba(58,39,74,0.06)]';

const filterLabelClass = 'text-[0.65rem] tracking-wider text-ink-soft uppercase';

const HistorialVentas: React.FC = () => {
  const { showNotification } = useNotification();
  const { fadeUp, fadeIn } = useReducedMotion();

  const [data, setData] = useState<PaginatedResponse<VentaHistorial> | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [clientes, setClientes] = useState<Cliente[]>([]);

  // Fetch clientes for dropdown
  useEffect(() => {
    void (async () => {
      try {
        const res = await api.getClientes(undefined, 1, 200);
        setClientes(res.data.data);
      } catch {
        // Silently fail — client filter just won't have options
      }
    })();
  }, []);

  const fetchHistorial = useCallback(
    async (currentPage: number, currentFilters: Filters) => {
      setLoading(true);
      try {
        const params: Record<string, string | number> = {
          page: currentPage,
          limit: PAGE_SIZE,
        };
        if (currentFilters.fecha_desde) params.fecha_desde = currentFilters.fecha_desde;
        if (currentFilters.fecha_hasta) params.fecha_hasta = currentFilters.fecha_hasta;
        if (currentFilters.metodo_pago) params.metodo_pago = currentFilters.metodo_pago;
        if (currentFilters.cliente_id) params.cliente_id = Number(currentFilters.cliente_id);

        const response = await api.getHistorialVentas(params);
        setData(response.data);
      } catch {
        showNotification('Error al cargar historial de ventas', 'error');
      } finally {
        setLoading(false);
      }
    },
    [showNotification],
  );

  useEffect(() => {
    void fetchHistorial(page, filters);
  }, [page, fetchHistorial]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleFilterChange = (key: keyof Filters, value: string) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    setPage(1);
    void fetchHistorial(1, newFilters);
  };

  const clearFilters = () => {
    setFilters(emptyFilters);
    setPage(1);
    void fetchHistorial(1, emptyFilters);
  };

  const hasActiveFilters = Object.values(filters).some(Boolean);
  const totalPages = data?.totalPages ?? 1;

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(amount);

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  return (
    <div className="mx-auto max-w-[1400px]">
      {/* Header */}
      <motion.header className="mb-6" variants={fadeUp} initial="hidden" animate="visible">
        <h1 className="font-display flex items-center gap-3 text-3xl font-medium tracking-tight text-ink sm:text-4xl">
          <span className="flex size-11 items-center justify-center rounded-xl bg-lilac/30 text-lavender-deep">
            <History className="size-5" aria-hidden="true" />
          </span>
          Historial de Ventas
        </h1>
        <p className="mt-2 text-ink-soft">Consulta y filtra el historial de ventas realizadas</p>
      </motion.header>

      {/* Filters */}
      <motion.div
        className={`${panelClass} mb-4 p-5`}
        variants={fadeIn}
        initial="hidden"
        animate="visible"
      >
        <p className="mb-4 flex items-center gap-2 text-sm font-medium text-ink">
          <Filter className="size-4 text-lavender-deep" aria-hidden="true" />
          Filtros
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="grid gap-1.5">
            <label htmlFor="fecha-desde" className={filterLabelClass}>
              Fecha desde
            </label>
            <Input
              id="fecha-desde"
              type="date"
              value={filters.fecha_desde}
              onChange={(e) => handleFilterChange('fecha_desde', e.target.value)}
            />
          </div>

          <div className="grid gap-1.5">
            <label htmlFor="fecha-hasta" className={filterLabelClass}>
              Fecha hasta
            </label>
            <Input
              id="fecha-hasta"
              type="date"
              value={filters.fecha_hasta}
              onChange={(e) => handleFilterChange('fecha_hasta', e.target.value)}
            />
          </div>

          <div className="grid gap-1.5">
            <label htmlFor="metodo-pago-filter" className={filterLabelClass}>
              Metodo de pago
            </label>
            <Select
              value={filters.metodo_pago || 'all'}
              onValueChange={(v) => handleFilterChange('metodo_pago', v === 'all' ? '' : v)}
            >
              <SelectTrigger id="metodo-pago-filter">
                <SelectValue placeholder="Todos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                {METODOS_PAGO.map((m) => (
                  <SelectItem key={m.value} value={m.value}>
                    {m.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-1.5">
            <label htmlFor="cliente-filter" className={filterLabelClass}>
              Cliente
            </label>
            <Select
              value={filters.cliente_id || 'all'}
              onValueChange={(v) => handleFilterChange('cliente_id', v === 'all' ? '' : v)}
            >
              <SelectTrigger id="cliente-filter">
                <SelectValue placeholder="Todos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                {clientes.map((c) => (
                  <SelectItem key={c.id} value={String(c.id)}>
                    {c.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {hasActiveFilters && (
          <div className="mt-4 flex justify-end">
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="text-ink-soft hover:bg-cream-deep hover:text-plum"
            >
              <X className="size-4" />
              Limpiar filtros
            </Button>
          </div>
        )}
      </motion.div>

      {/* Pagination Controls (top) */}
      {data && data.total > PAGE_SIZE && (
        <motion.div
          className="mb-3 flex items-center justify-end gap-2 text-sm text-ink-soft"
          variants={fadeUp}
          initial="hidden"
          animate="visible"
        >
          <span>
            Pagina {page} de {totalPages} ({data.total} ventas)
          </span>
          <Button
            variant="outline"
            size="sm"
            className="border-line text-ink-soft hover:bg-cream-deep hover:text-plum"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            <ChevronLeft className="size-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="border-line text-ink-soft hover:bg-cream-deep hover:text-plum"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            <ChevronRight className="size-4" />
          </Button>
        </motion.div>
      )}

      {/* Table */}
      {loading ? (
        <div className="flex min-h-[30vh] items-center justify-center text-ink-soft">
          Cargando historial...
        </div>
      ) : !data || data.data.length === 0 ? (
        <motion.div
          className={`${panelClass} flex min-h-[30vh] flex-col items-center justify-center gap-3 px-6 py-16 text-ink-soft`}
          variants={fadeIn}
          initial="hidden"
          animate="visible"
        >
          <History className="size-12 opacity-30" aria-hidden="true" />
          <p>
            {hasActiveFilters
              ? 'No se encontraron ventas con los filtros aplicados'
              : 'No hay ventas registradas'}
          </p>
        </motion.div>
      ) : (
        <motion.div
          className={`${panelClass} overflow-hidden`}
          variants={fadeUp}
          initial="hidden"
          animate="visible"
        >
          <Table>
            <TableHeader>
              <TableRow className="border-line/70 bg-cream-deep/60 hover:bg-cream-deep/60">
                <TableHead className="text-[0.7rem] tracking-wider text-ink-soft uppercase">
                  Fecha
                </TableHead>
                <TableHead className="hidden text-[0.7rem] tracking-wider text-ink-soft uppercase sm:table-cell">
                  Cliente
                </TableHead>
                <TableHead className="hidden text-[0.7rem] tracking-wider text-ink-soft uppercase md:table-cell">
                  Productos
                </TableHead>
                <TableHead className="text-right text-[0.7rem] tracking-wider text-ink-soft uppercase">
                  Total
                </TableHead>
                <TableHead className="hidden text-[0.7rem] tracking-wider text-ink-soft uppercase sm:table-cell">
                  Metodo Pago
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.data.map((venta) => (
                <TableRow
                  key={venta.id}
                  className="border-line/50 transition-colors hover:bg-cream-deep/40"
                >
                  <TableCell className="font-medium whitespace-nowrap text-ink">
                    {formatDate(venta.fecha_venta)}
                  </TableCell>
                  <TableCell className="hidden text-ink-soft sm:table-cell">
                    {venta.cliente_nombre || (
                      <span className="text-ink-soft/60 italic">Sin cliente</span>
                    )}
                  </TableCell>
                  <TableCell className="hidden max-w-[300px] truncate text-ink-soft md:table-cell">
                    {venta.productos || <span className="text-ink-soft/60 italic">—</span>}
                  </TableCell>
                  <TableCell className="font-display text-right whitespace-nowrap tabular-nums text-ink">
                    {formatCurrency(venta.total)}
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <span className="inline-block rounded-full bg-lilac/25 px-2.5 py-0.5 text-xs font-medium text-lavender-deep capitalize">
                      {venta.metodo_pago.replace('_', ' ')}
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </motion.div>
      )}

      {/* Pagination Controls (bottom) */}
      {data && data.total > PAGE_SIZE && (
        <motion.div
          className="mt-4 flex items-center justify-center gap-2"
          variants={fadeUp}
          initial="hidden"
          animate="visible"
        >
          <Button
            variant="outline"
            size="sm"
            className="border-line text-ink-soft hover:bg-cream-deep hover:text-plum"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            <ChevronLeft className="size-4" /> Anterior
          </Button>
          <span className="text-sm text-ink-soft">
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
        </motion.div>
      )}
    </div>
  );
};

export default HistorialVentas;
