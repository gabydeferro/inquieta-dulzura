import { ReactNode, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';
import { useReducedMotion } from '@/lib/animations';
import { cn } from '@/lib/utils';
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  ChevronRight,
  DollarSign,
  Image,
  Package,
  ShoppingBag,
  Tags,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

interface DashboardStats {
  ventasHoy: { cantidad: number; total: number };
  ventasSemana: { cantidad: number; total: number };
  ventasMes: { cantidad: number; total: number };
  ingresosMes: number;
  totalIngresos: number;
  totalVentas: number;
  totalClientes: number;
  productosActivos: number;
  categoriasCount: number;
  ingredientesCount: number;
  recetasCount: number;
  ventasPorDia: Array<{ fecha: string; cantidad: number; total: number }>;
  metodosPago: Array<{ metodo: string; cantidad: number; total: number }>;
  topProductos: Array<{
    producto_id: number;
    nombre: string;
    cantidad: number;
    total: number;
  }>;
  stockBajo: Array<{
    producto_id: number;
    nombre: string;
    cantidad_disponible: number;
    unidad_medida: string;
  }>;
  stockBajoCount: number;
  partial_failures: string[];
}

const CHART_COLORS = ['#a981c2', '#a8e6cf', '#3a274a', '#d1b2e0', '#7c5daf'];

const money = (value: number): string => `$${value.toLocaleString('es-AR')}`;

const compactMoney = (value: number): string =>
  value >= 1000 ? `$${Math.round(value / 1000)}k` : `$${value}`;

const pluralize = (count: number, singular: string, plural: string): string =>
  `${count} ${count === 1 ? singular : plural}`;

interface PanelProps {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}

const Panel = ({ title, action, children, className }: PanelProps): ReactNode => (
  <section
    className={cn(
      'rounded-xl border border-line/70 bg-white p-6 shadow-[0_10px_30px_rgba(58,39,74,0.06)]',
      className,
    )}
  >
    <div className="flex items-center justify-between gap-3">
      <h2 className="font-display text-lg text-ink">{title}</h2>
      {action}
    </div>
    <div className="mt-5">{children}</div>
  </section>
);

const QuickAction = ({
  to,
  label,
  description,
  icon: Icon,
}: {
  to: string;
  label: string;
  description: string;
  icon: typeof Package;
}): ReactNode => (
  <Link
    to={to}
    className="group flex items-start gap-3 rounded-xl border border-line/70 bg-white p-4 no-underline transition-all hover:-translate-y-0.5 hover:border-lavender/40 hover:shadow-[0_12px_24px_rgba(58,39,74,0.08)]"
  >
    <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-lilac/25 text-lavender-deep">
      <Icon className="size-5" aria-hidden="true" />
    </span>
    <span className="min-w-0">
      <span className="block text-sm font-medium text-ink">{label}</span>
      <span className="mt-0.5 block text-xs text-ink-soft">{description}</span>
    </span>
    <ChevronRight
      className="ml-auto size-4 shrink-0 translate-x-0 text-ink-soft/50 transition-transform group-hover:translate-x-0.5"
      aria-hidden="true"
    />
  </Link>
);

export const Dashboard = (): ReactNode => {
  const { user } = useAuth();
  const { fadeUp, staggerContainer } = useReducedMotion();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStats = async (): Promise<void> => {
    try {
      const response = await api.getDashboardStats<DashboardStats>();
      setStats(response.data);
    } catch (err) {
      console.error('Error al cargar estadísticas:', err);
      setError('Error al cargar datos del dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-ink-soft">
        Cargando dashboard...
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-red-700">
        {error || 'Error al cargar datos'}
      </div>
    );
  }

  const statCards: Array<{
    label: string;
    amount?: number;
    count?: number;
    secondary?: string;
    icon: typeof Package;
  }> = [
    {
      label: 'Ventas Hoy',
      amount: stats.ventasHoy.total,
      secondary: pluralize(stats.ventasHoy.cantidad, 'venta', 'ventas'),
      icon: DollarSign,
    },
    {
      label: 'Ventas Semana',
      amount: stats.ventasSemana.total,
      secondary: pluralize(stats.ventasSemana.cantidad, 'venta', 'ventas'),
      icon: Calendar,
    },
    {
      label: 'Ventas Mes',
      amount: stats.ingresosMes,
      secondary: pluralize(stats.ventasMes.cantidad, 'venta', 'ventas'),
      icon: TrendingUp,
    },
    {
      label: 'Ingresos Totales',
      amount: stats.totalIngresos,
      secondary: pluralize(stats.totalVentas, 'venta', 'ventas'),
      icon: ShoppingBag,
    },
    { label: 'Clientes', count: stats.totalClientes, icon: Users },
    { label: 'Productos Activos', count: stats.productosActivos, icon: Package },
  ];

  const metodosTotal = stats.metodosPago.reduce((acc, item) => acc + item.total, 0);
  const hasPaymentSplit = stats.metodosPago.length > 1;

  return (
    <div className="font-body text-ink">
      <header className="mb-8">
        <h1 className="font-display text-3xl font-medium tracking-tight text-ink sm:text-4xl">
          Bienvenido, {user?.nombre}!
        </h1>
        <p className="mt-2 text-ink-soft">Panel de control de Inquieta Dulzura</p>
      </header>

      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
      >
        {statCards.map((card) => (
          <motion.div key={card.label} variants={fadeUp}>
            <div className="flex h-full flex-col rounded-xl border border-line/70 bg-white p-5 shadow-[0_10px_30px_rgba(58,39,74,0.06)] transition-transform hover:-translate-y-0.5">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium tracking-wide text-ink-soft uppercase">
                  {card.label}
                </span>
                <span className="flex size-9 items-center justify-center rounded-lg bg-lilac/25 text-lavender-deep">
                  <card.icon className="size-4" aria-hidden="true" />
                </span>
              </div>
              <p className="font-display mt-3 text-2xl leading-none text-ink">
                {card.amount !== undefined ? money(card.amount) : card.count}
              </p>
              {card.secondary ? (
                <p className="mt-2 text-xs text-ink-soft">{card.secondary}</p>
              ) : (
                <p className="mt-2 text-xs text-ink-soft">
                  {card.label === 'Clientes' ? 'registrados' : 'en catálogo'}
                </p>
              )}
            </div>
          </motion.div>
        ))}
      </motion.div>

      {stats.stockBajoCount > 0 && (
        <div className="mt-6 flex flex-wrap items-center gap-3 rounded-xl border border-mint/70 bg-mint/25 px-4 py-3">
          <AlertTriangle className="size-4 shrink-0 text-mint-ink" aria-hidden="true" />
          <p className="text-sm text-mint-ink">
            {pluralize(stats.stockBajoCount, 'producto con stock bajo', 'productos con stock bajo')}
          </p>
          <Link
            to="/inventario"
            className="ml-auto text-sm font-medium text-mint-ink underline underline-offset-4"
          >
            Ver inventario
          </Link>
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Panel title="Ventas por día">
          {stats.ventasPorDia.length === 0 ? (
            <div className="flex min-h-64 flex-col items-center justify-center gap-3 text-ink-soft">
              <TrendingUp className="size-10 opacity-40" aria-hidden="true" />
              <p>No hay datos de ventas para mostrar</p>
            </div>
          ) : (
            <>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={stats.ventasPorDia}
                    margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="ventasGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#a981c2" stopOpacity={0.45} />
                        <stop offset="100%" stopColor="#a981c2" stopOpacity={0.03} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e6ddd3" vertical={false} />
                    <XAxis
                      dataKey="fecha"
                      tick={{ fill: '#5c5560', fontSize: 11 }}
                      tickLine={false}
                      axisLine={{ stroke: '#e6ddd3' }}
                    />
                    <YAxis
                      yAxisId="money"
                      tickFormatter={compactMoney}
                      tick={{ fill: '#5c5560', fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                      width={64}
                    />
                    <YAxis
                      yAxisId="count"
                      orientation="right"
                      allowDecimals={false}
                      tick={{ fill: '#703081', fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                      width={32}
                    />
                    <Tooltip
                      formatter={(value, name) =>
                        name === 'cantidad' ? [value, 'Cantidad'] : [money(Number(value)), 'Ventas']
                      }
                      contentStyle={{
                        backgroundColor: '#fff8f0',
                        border: '1px solid #e6ddd3',
                        borderRadius: '12px',
                        color: '#2d2a32',
                        fontSize: '12px',
                      }}
                    />
                    <Area
                      yAxisId="money"
                      type="monotone"
                      dataKey="total"
                      name="total"
                      stroke="#703081"
                      strokeWidth={2}
                      fill="url(#ventasGradient)"
                    />
                    <Line
                      yAxisId="count"
                      type="monotone"
                      dataKey="cantidad"
                      name="cantidad"
                      stroke="#703081"
                      strokeDasharray="4 3"
                      strokeWidth={2}
                      dot={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.7rem] text-ink-soft">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-4 rounded-full bg-lavender" aria-hidden="true" />
                  Facturación
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-0.5 w-4 rounded-full bg-lavender-deep" aria-hidden="true" />
                  Cantidad de ventas (eje derecho)
                </span>
              </p>
            </>
          )}
        </Panel>

        <Panel title="Métodos de Pago">
          {metodosTotal === 0 ? (
            <p className="py-10 text-center text-sm text-ink-soft">
              Sin ventas registradas todavía
            </p>
          ) : hasPaymentSplit ? (
            <div className="flex flex-col gap-4">
              <div className="relative h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={stats.metodosPago}
                      dataKey="total"
                      nameKey="metodo"
                      innerRadius={52}
                      outerRadius={80}
                      paddingAngle={3}
                      stroke="#fff8f0"
                      strokeWidth={2}
                    >
                      {stats.metodosPago.map((entry, index) => (
                        <Cell key={entry.metodo} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: number) => money(value)}
                      contentStyle={{
                        backgroundColor: '#fff8f0',
                        border: '1px solid #e6ddd3',
                        borderRadius: '12px',
                        color: '#2d2a32',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="space-y-2">
                {stats.metodosPago.map((entry, index) => (
                  <li key={entry.metodo} className="flex items-center gap-2 text-sm">
                    <span
                      aria-hidden="true"
                      className="size-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }}
                    />
                    <span className="capitalize text-ink">{entry.metodo.replace(/_/g, ' ')}</span>
                    <span className="ml-auto text-xs tabular-nums text-ink-soft">
                      {Math.round((entry.total / metodosTotal) * 100)}%
                    </span>
                    <span className="w-20 text-right tabular-nums text-ink">
                      {money(entry.total)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 py-8">
              <span className="size-3 rounded-full bg-lavender" aria-hidden="true" />
              <p className="text-sm capitalize text-ink">
                {stats.metodosPago[0].metodo.replace(/_/g, ' ')}
              </p>
              <p className="font-display text-2xl text-ink">{money(stats.metodosPago[0].total)}</p>
              <p className="text-xs text-ink-soft">
                {pluralize(stats.metodosPago[0].cantidad, 'venta', 'ventas')} · 100%
              </p>
            </div>
          )}
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel
          title="Top 5 Productos (30 días)"
          action={
            <Link to="/historial-ventas" className="text-sm text-lavender-deep no-underline">
              Ver historial
            </Link>
          }
        >
          {stats.topProductos.length === 0 ? (
            <p className="py-10 text-center text-sm text-ink-soft">
              Sin ventas registradas todavía
            </p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-[11px] tracking-wide text-ink-soft uppercase">
                  <th className="pb-3 font-medium">Producto</th>
                  <th className="pb-3 text-right font-medium">Cantidad</th>
                  <th className="pb-3 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                {stats.topProductos.map((producto) => (
                  <tr key={producto.producto_id}>
                    <td className="py-3 pr-4 font-medium text-ink">{producto.nombre}</td>
                    <td className="py-3 text-right tabular-nums text-ink-soft">
                      {producto.cantidad}
                    </td>
                    <td className="py-3 text-right tabular-nums text-ink">
                      {money(producto.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>

        <Panel
          title="Alertas de Stock Bajo"
          action={
            <Link to="/inventario" className="text-sm text-lavender-deep no-underline">
              Ver todo
            </Link>
          }
        >
          {stats.stockBajo.length === 0 ? (
            <p className="py-10 text-center text-sm text-ink-soft">
              No hay productos con stock bajo
            </p>
          ) : (
            <ul className="space-y-2">
              {stats.stockBajo.map((item) => (
                <li
                  key={item.producto_id}
                  className="flex items-center gap-3 rounded-lg border border-mint/60 bg-mint/15 px-3 py-2.5"
                >
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">
                    {item.nombre}
                  </span>
                  <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-xs tabular-nums text-mint-ink ring-1 ring-mint/60">
                    <span>{item.cantidad_disponible}</span> <span>{item.unidad_medida}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <motion.section
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="mt-6"
      >
        <h2 className="font-display mb-3 text-lg text-ink">Accesos Rápidos</h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {[
            {
              to: '/inventario',
              label: 'Gestionar Inventario',
              description: 'Stock disponible',
              icon: Package,
            },
            {
              to: '/recetas',
              label: 'Ver Recetas',
              description: 'Gestionar el recetario',
              icon: BookOpen,
            },
            {
              to: '/ventas',
              label: 'Registrar Venta',
              description: 'Cargar una venta',
              icon: ShoppingBag,
            },
            {
              to: '/contenido-digital',
              label: 'Contenido Digital',
              description: 'Textos e imágenes del sitio',
              icon: Image,
            },
            {
              to: '/categorias',
              label: 'Categorías',
              description: 'Organizar el catálogo',
              icon: Tags,
            },
          ].map((action) => (
            <motion.div key={action.to} variants={fadeUp}>
              <QuickAction {...action} />
            </motion.div>
          ))}
        </div>
      </motion.section>
    </div>
  );
};

export default Dashboard;
