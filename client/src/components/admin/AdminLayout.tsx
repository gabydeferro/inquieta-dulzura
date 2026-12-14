import { ReactNode, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import {
  BookOpen,
  History,
  Image,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  ShoppingCart,
  Tags,
  Users,
  Wheat,
} from 'lucide-react';

interface AdminLayoutProps {
  children: ReactNode;
}

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/ventas', label: 'Ventas', icon: ShoppingCart },
  { to: '/historial-ventas', label: 'Historial', icon: History },
  { to: '/recetas', label: 'Recetas', icon: BookOpen },
  { to: '/ingredientes', label: 'Ingredientes', icon: Wheat },
  { to: '/inventario', label: 'Inventario', icon: Package },
  { to: '/categorias', label: 'Categorías', icon: Tags },
  { to: '/clientes', label: 'Clientes', icon: Users },
  { to: '/contenido-digital', label: 'Contenido', icon: Image },
];

const isActivePath = (pathname: string, to: string): boolean =>
  pathname === to || pathname.startsWith(`${to}/`);

const formatToday = (): string => {
  const formatted = new Date().toLocaleDateString('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
};

export const AdminLayout = ({ children }: AdminLayoutProps): ReactNode => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const currentTitle = NAV_ITEMS.find((item) => isActivePath(pathname, item.to))?.label ?? 'Admin';

  const handleLogout = async (): Promise<void> => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Error al cerrar sesión:', error);
    }
  };

  const navContent = (
    <nav
      aria-label="Navegación de administración"
      className="flex h-full flex-col gap-6 overflow-y-auto p-4"
    >
      <Link to="/" className="inline-flex items-center gap-2.5 no-underline">
        <img src="/logo.svg" alt="" className="size-9 rounded-full" />
        <span className="font-display text-base leading-tight text-lavender-deep">
          Inquieta Dulzura
        </span>
      </Link>

      <ul className="flex flex-col gap-0.5">
        {NAV_ITEMS.map((item) => {
          const active = isActivePath(pathname, item.to);
          return (
            <li key={item.to}>
              <Link
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-3 rounded-xl px-3 py-2 text-sm no-underline transition-colors',
                  active
                    ? 'bg-lilac/30 font-medium text-plum'
                    : 'text-ink-soft hover:bg-cream-deep hover:text-plum',
                )}
              >
                <item.icon className="size-4 shrink-0" aria-hidden="true" />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="mt-auto flex flex-col gap-1 border-t border-line pt-3">
        <Link
          to="/"
          className="rounded-xl px-3 py-2 text-sm text-ink-soft no-underline transition-colors hover:bg-cream-deep hover:text-plum"
        >
          Ver sitio
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex items-center gap-3 rounded-xl px-3 py-2 text-left text-sm text-ink-soft transition-colors hover:bg-cream-deep hover:text-plum"
        >
          <LogOut className="size-4 shrink-0" aria-hidden="true" />
          Cerrar sesión
        </button>
      </div>
    </nav>
  );

  return (
    <div className="font-body flex min-h-screen bg-cream text-ink">
      <aside className="hidden shrink-0 border-r border-line bg-cream-deep/40 lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:flex-col">
        {navContent}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line/70 bg-cream/95 px-4 py-3 backdrop-blur md:px-8">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Abrir menú"
                className="text-ink-soft hover:bg-cream-deep lg:hidden"
              >
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 border-line bg-cream p-0">
              <SheetHeader className="border-b border-line px-4 py-3">
                <SheetTitle className="font-display text-left text-base text-lavender-deep">
                  Inquieta Dulzura
                </SheetTitle>
              </SheetHeader>
              <div className="h-[calc(100%-4rem)]" onClick={() => setMobileOpen(false)}>
                {navContent}
              </div>
            </SheetContent>
          </Sheet>

          <div className="min-w-0">
            <h1 className="font-display truncate text-lg leading-tight text-ink sm:text-xl">
              {currentTitle}
            </h1>
            <p className="truncate text-xs text-ink-soft">{formatToday()}</p>
          </div>

          <div className="ml-auto flex shrink-0 items-center gap-2.5">
            <span className="hidden text-sm text-ink-soft sm:inline">{user?.nombre}</span>
            <span
              aria-hidden="true"
              className="flex size-9 items-center justify-center rounded-full bg-lilac/40 text-sm font-medium text-plum"
            >
              {user?.nombre?.charAt(0).toUpperCase() ?? '?'}
            </span>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 md:px-8 md:py-8">{children}</main>
      </div>
    </div>
  );
};

export default AdminLayout;
