import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import Catalogo from '../Catalogo';
import { CartProvider } from '../contexts/CartContext';

const mockProductos = vi.hoisted(() => [
  {
    id: 1,
    categoria_id: 1,
    nombre: 'Torta de Chocolate',
    descripcion: 'Deliciosa torta',
    precio: 2500,
    stock: 4,
    activo: true,
    categoriaNombre: 'Tortas',
  },
  {
    id: 2,
    categoria_id: 2,
    nombre: 'Pan Artesanal',
    descripcion: 'Pan de masa madre',
    precio: 800,
    stock: 0,
    activo: true,
    categoriaNombre: 'Panes',
  },
]);

const mockCategorias = vi.hoisted(() => [
  { id: 1, nombre: 'Tortas', descripcion: '', activo: true },
  { id: 2, nombre: 'Panes', descripcion: '', activo: true },
]);

vi.mock('../services/api', () => ({
  default: {
    getCategorias: vi.fn().mockResolvedValue({ data: mockCategorias }),
    getProductos: vi.fn().mockResolvedValue({ data: mockProductos }),
    getProductosByCategoria: vi.fn().mockResolvedValue({ data: [mockProductos[0]] }),
  },
}));

const renderCatalogo = () => {
  return render(
    <BrowserRouter>
      <CartProvider>
        <Catalogo />
      </CartProvider>
    </BrowserRouter>,
  );
};

describe('Catalogo Component', () => {
  it('renders page title', () => {
    renderCatalogo();
    expect(screen.getByRole('heading', { level: 1, name: 'Nuestro catálogo' })).toBeInTheDocument();
  });

  it('shares the public header with a link back home', () => {
    renderCatalogo();
    const brandLinks = screen.getAllByText('Inquieta Dulzura').map((node) => node.closest('a'));
    expect(brandLinks.some((link) => link?.getAttribute('href') === '/')).toBe(true);
  });

  it('renders category filter pills including "Todas"', async () => {
    renderCatalogo();
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Todas' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Tortas' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Panes' })).toBeInTheDocument();
    });
  });

  it('renders product names after loading', async () => {
    renderCatalogo();
    await waitFor(() => {
      expect(screen.getByText('Torta de Chocolate')).toBeInTheDocument();
      expect(screen.getByText('Pan Artesanal')).toBeInTheDocument();
    });
  });

  it('renders prices in Argentine format', async () => {
    renderCatalogo();
    await waitFor(() => {
      expect(screen.getByText(/2\.500/)).toBeInTheDocument();
      expect(screen.getByText(/\b800\b/)).toBeInTheDocument();
    });
  });

  it('renders product descriptions', async () => {
    renderCatalogo();
    await waitFor(() => {
      expect(screen.getByText('Deliciosa torta')).toBeInTheDocument();
      expect(screen.getByText('Pan de masa madre')).toBeInTheDocument();
    });
  });

  it('renders the category label on product cards', async () => {
    renderCatalogo();
    await waitFor(() => {
      expect(screen.getByText('Torta de Chocolate')).toBeInTheDocument();
      const labels = screen.getAllByText('Tortas');
      expect(labels.length).toBeGreaterThanOrEqual(1);
    });
  });

  it('renders an "Agregar" button per available product', async () => {
    renderCatalogo();
    await waitFor(() => {
      expect(screen.getByText('Agregar')).toBeInTheDocument();
      expect(screen.getByText('Sin stock')).toBeInTheDocument();
    });
  });

  it('adds a product to the cart', async () => {
    const user = userEvent.setup();
    renderCatalogo();
    const agregar = await screen.findByText('Agregar');
    await user.click(agregar);
    await waitFor(() => {
      expect(screen.getByText('1')).toBeInTheDocument();
    });
  });

  it('renders bottom event CTA section with title', () => {
    renderCatalogo();
    expect(screen.getByText('¿Tenés un evento especial?')).toBeInTheDocument();
  });

  it('renders the quote request CTA as a mailto link', () => {
    renderCatalogo();
    const cta = screen.getByText('Pedir presupuesto').closest('a');
    expect(cta).toHaveAttribute('href', 'mailto:info@inquietadulzura.com');
  });
});
