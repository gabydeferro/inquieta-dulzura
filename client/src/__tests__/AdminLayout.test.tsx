import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AdminLayout } from '../components/admin/AdminLayout';

const mockLogout = vi.fn();
vi.mock('../contexts/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 1, email: 'a@b.c', nombre: 'Gabriela', rol: 'admin' },
    logout: mockLogout,
    isAuthenticated: true,
    loading: false,
  }),
}));

const renderLayout = (path = '/dashboard') =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <AdminLayout>
        <div data-testid="page">contenido</div>
      </AdminLayout>
    </MemoryRouter>,
  );

const getAdminNav = () => screen.getByRole('navigation', { name: /navegación de administración/i });

describe('AdminLayout', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders the brand and the admin navigation items', () => {
    renderLayout();
    const nav = getAdminNav();
    expect(within(nav).getByText('Ventas')).toBeInTheDocument();
    expect(within(nav).getByText('Recetas')).toBeInTheDocument();
    expect(within(nav).getByText('Ingredientes')).toBeInTheDocument();
    expect(within(nav).getByText('Inventario')).toBeInTheDocument();
    expect(within(nav).getByText('Historial')).toBeInTheDocument();
    expect(within(nav).getByText('Clientes')).toBeInTheDocument();
  });

  it('marks the current route as the active nav item', () => {
    renderLayout('/inventario');
    const nav = getAdminNav();
    expect(within(nav).getByRole('link', { name: /inventario/i })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(within(nav).getByRole('link', { name: /ventas/i })).not.toHaveAttribute('aria-current');
  });

  it('renders the page content and the signed-in user', () => {
    renderLayout();
    expect(screen.getByTestId('page')).toBeInTheDocument();
    expect(screen.getAllByText(/Gabriela/).length).toBeGreaterThan(0);
  });

  it('shows a mobile menu trigger', () => {
    renderLayout();
    expect(screen.getByRole('button', { name: /abrir menú/i })).toBeInTheDocument();
  });

  it('offers a logout control and a link back to the public site', () => {
    renderLayout();
    const nav = getAdminNav();
    expect(within(nav).getByText('Cerrar sesión')).toBeInTheDocument();
    const verSitio = screen.getAllByRole('link', { name: /ver sitio/i })[0];
    expect(verSitio).toHaveAttribute('href', '/');
  });
});
