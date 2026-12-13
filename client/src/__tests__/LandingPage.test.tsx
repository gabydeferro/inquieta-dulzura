import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import LandingPage from '../LandingPage';
import { CartProvider } from '../contexts/CartContext';

const mockProductos = vi.hoisted(() => [
  {
    id: 1,
    categoria_id: 1,
    nombre: 'Torta de Chocolate',
    descripcion: 'Bizcocho húmedo con ganache.',
    precio: 18500,
    stock: 5,
    activo: true,
  },
  {
    id: 2,
    categoria_id: 2,
    nombre: 'Tarta de Limón',
    descripcion: 'Curd cítrico y merengue suizo.',
    precio: 14200,
    stock: 3,
    activo: true,
  },
  {
    id: 3,
    categoria_id: 3,
    nombre: 'Caja de Macarons',
    descripcion: 'Selección de seis sabores.',
    precio: 12800,
    stock: 0,
    activo: true,
  },
]);

vi.mock('../services/api', () => ({
  default: {
    getProductos: vi.fn().mockResolvedValue({ data: mockProductos }),
  },
}));

const renderLandingPage = () => {
  return render(
    <BrowserRouter>
      <CartProvider>
        <LandingPage />
      </CartProvider>
    </BrowserRouter>,
  );
};

describe('LandingPage Component', () => {
  it('renders the brand name in the header and footer', () => {
    renderLandingPage();
    const brandElements = screen.getAllByText('Inquieta Dulzura');
    expect(brandElements.length).toBeGreaterThanOrEqual(2);
  });

  it('keeps the official logo in the header and footer', () => {
    const { container } = renderLandingPage();
    const logos = container.querySelectorAll('img[src="/logo.svg"]');
    expect(logos).toHaveLength(2);
  });

  it('renders the hero eyebrow and headline', () => {
    renderLandingPage();
    expect(screen.getByText('Pastelería artesanal')).toBeInTheDocument();
    expect(screen.getByText('Dulzura hecha a mano, todos los días')).toBeInTheDocument();
  });

  it('links the hero and closing CTAs to the catalog', () => {
    renderLandingPage();
    const ctaLinks = screen.getAllByText('Ver catálogo');
    expect(ctaLinks.length).toBeGreaterThanOrEqual(2);
    for (const link of ctaLinks) {
      expect(link.closest('a')).toHaveAttribute('href', '/catalogo');
    }
  });

  it('renders the featured products coming from the API', async () => {
    renderLandingPage();
    await waitFor(() => {
      expect(screen.getByText('Favoritos de la semana')).toBeInTheDocument();
      expect(screen.getByText('Torta de Chocolate')).toBeInTheDocument();
      expect(screen.getByText('Tarta de Limón')).toBeInTheDocument();
      expect(screen.getByText('Caja de Macarons')).toBeInTheDocument();
    });
  });

  it('formats product prices in ARS', async () => {
    renderLandingPage();
    await waitFor(() => {
      expect(screen.getByText(/18\.500/)).toBeInTheDocument();
    });
  });

  it('disables "Agregar" for products without stock', async () => {
    renderLandingPage();
    await waitFor(() => {
      const cards = screen.getAllByRole('article');
      const macaronsCard = cards.find((card) => card.textContent?.includes('Caja de Macarons'));
      const addButton = macaronsCard?.querySelector('button');
      expect(addButton).toBeDisabled();
    });
  });

  it('renders the three brand pillars', () => {
    renderLandingPage();
    expect(screen.getByText('Ingredientes frescos')).toBeInTheDocument();
    expect(screen.getByText('Elaboración artesanal')).toBeInTheDocument();
    expect(screen.getByText('Ocasiones especiales')).toBeInTheDocument();
  });

  it('renders the about strip quote', () => {
    renderLandingPage();
    expect(
      screen.getByText(
        '“Hornear es transformar ingredientes simples en pequeños momentos de calma.”',
      ),
    ).toBeInTheDocument();
  });

  it('renders footer contact information without register CTA', () => {
    renderLandingPage();
    expect(screen.getByText(/info@inquietadulzura/)).toBeInTheDocument();
    expect(screen.getByText('@inquietadulzura')).toBeInTheDocument();
    expect(screen.getByText('WhatsApp')).toBeInTheDocument();
    expect(screen.getByText('Iniciar sesión')).toBeInTheDocument();
    expect(screen.queryByText('Registrarse')).not.toBeInTheDocument();
  });
});
