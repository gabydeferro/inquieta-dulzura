import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { InstagramIcon, WhatsAppIcon } from './SocialIcons';

const NAV_LINKS = [
  { href: '/#inicio', label: 'Inicio' },
  { href: '/catalogo', label: 'Catálogo' },
  { href: '/#nosotros', label: 'Nosotros' },
  { href: '/#contacto', label: 'Contacto' },
];

/**
 * Official brand rosette (client/public/logo.svg).
 * The artwork is a 400x400 viewBox where the rosette sits between y=85 and y=235
 * and the embedded wordmark starts at y=280. We crop to the rosette so it reads
 * cleanly at small sizes, then pair it with the typographic wordmark.
 */
export const LogoMark = ({ size = 40 }: { size?: number }) => (
  <span
    aria-hidden="true"
    className="relative inline-block shrink-0 overflow-hidden"
    style={{ width: size, height: size }}
  >
    <img
      src="/logo.svg"
      alt=""
      className="absolute max-w-none"
      style={{
        width: size * 2,
        height: size * 2,
        left: -size * 0.5,
        top: -size * 0.3,
      }}
    />
  </span>
);

const PublicLayout = ({ children }: { children: ReactNode }) => {
  const { itemCount } = useCart();

  return (
    <div className="font-body flex min-h-screen flex-col bg-cream text-ink">
      <header className="sticky top-0 z-50 border-b border-line/60 bg-cream/95 shadow-[0_1px_2px_rgba(58,39,74,0.06)] backdrop-blur">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6 md:px-8">
          <Link to="/" className="flex items-center gap-3 no-underline">
            <LogoMark size={40} />
            <span className="font-display text-xl tracking-tight text-lavender-deep md:text-2xl">
              Inquieta Dulzura
            </span>
          </Link>

          <nav aria-label="Navegación principal" className="hidden items-center gap-8 md:flex">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                to={link.href}
                className="text-sm font-medium text-ink-soft no-underline transition-colors hover:text-lavender-deep"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <Link
            to="/carrito"
            aria-label="Ver carrito"
            className="group relative rounded-xl p-2.5 text-ink-soft no-underline transition-colors hover:bg-cream-deep hover:text-lavender-deep active:scale-95"
          >
            <ShoppingCart className="size-5" />
            {itemCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex size-4 items-center justify-center rounded-full bg-lavender-deep text-[10px] font-semibold text-cream">
                {itemCount > 9 ? '9+' : itemCount}
              </span>
            )}
            <span
              role="tooltip"
              aria-hidden="true"
              className="pointer-events-none absolute right-0 top-full z-50 mt-2 whitespace-nowrap rounded-lg bg-plum px-2.5 py-1.5 text-xs font-medium text-cream opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
            >
              Ver carrito
            </span>
          </Link>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer id="contacto" className="scroll-mt-20 border-t border-line bg-cream-deep">
        <div className="mx-auto max-w-7xl px-6 py-12 md:px-8">
          <div className="grid grid-cols-1 gap-8 pb-10 md:grid-cols-3">
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <LogoMark size={36} />
                <span className="font-display text-xl text-lavender-deep">Inquieta Dulzura</span>
              </div>
              <p className="max-w-xs text-sm leading-relaxed text-ink-soft">
                Pastelería artesanal boutique. Sabores honestos, técnica clásica y sensibilidad
                contemporánea.
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <h3 className="mb-1 text-sm font-semibold text-ink">Contacto</h3>
              <span className="flex items-center gap-2 text-sm text-ink-soft">
                <InstagramIcon size={16} className="shrink-0" />
                @inquietadulzura
              </span>
              <span className="flex items-center gap-2 text-sm text-ink-soft">
                <WhatsAppIcon size={16} className="shrink-0" />
                WhatsApp
              </span>
              <a
                href="mailto:info@inquietadulzura.com"
                className="text-sm text-ink-soft no-underline transition-colors hover:text-lavender-deep"
              >
                info@inquietadulzura.com
              </a>
            </div>

            <div className="flex flex-col gap-2">
              <h3 className="mb-1 text-sm font-semibold text-ink">Navegación</h3>
              <Link
                to="/catalogo"
                className="text-sm text-ink-soft no-underline transition-colors hover:text-lavender-deep"
              >
                Catálogo
              </Link>
              <Link
                to="/login"
                className="text-sm text-ink-soft no-underline transition-colors hover:text-lavender-deep"
              >
                Iniciar sesión
              </Link>
            </div>
          </div>

          <div className="border-t border-line pt-6">
            <p className="text-center text-xs text-ink-soft/80">
              © {new Date().getFullYear()} Inquieta Dulzura. Todos los derechos reservados.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default PublicLayout;
