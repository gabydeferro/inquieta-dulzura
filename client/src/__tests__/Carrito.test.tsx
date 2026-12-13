import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import Carrito from '../Carrito';
import { CartProvider } from '../contexts/CartContext';
import { CartItem } from '../types/Cart';

const CART_KEY = 'inquieta-dulzura-cart';

const seedCart = (items: CartItem[]) => {
  localStorage.setItem(CART_KEY, JSON.stringify({ items }));
};

const renderCarrito = () =>
  render(
    <MemoryRouter initialEntries={['/carrito']}>
      <CartProvider>
        <Carrito />
      </CartProvider>
    </MemoryRouter>,
  );

const torta: CartItem = {
  producto_id: 1,
  nombre: 'Torta de Chocolate',
  precio: 2500,
  cantidad: 2,
  stock_disponible: 5,
};

const pan: CartItem = {
  producto_id: 2,
  nombre: 'Pan Artesanal',
  precio: 800,
  cantidad: 1,
  stock_disponible: 3,
};

describe('Carrito', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('shows an empty state with a link back to the catalog', () => {
    renderCarrito();

    expect(screen.getByRole('heading', { name: 'Tu pedido' })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Todavía no hay nada en tu carrito' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver catálogo' })).toHaveAttribute('href', '/catalogo');
  });

  it('renders the items with unit prices and the subtotal', () => {
    seedCart([torta, pan]);
    renderCarrito();

    expect(screen.getByText('Torta de Chocolate')).toBeInTheDocument();
    expect(screen.getByText('Pan Artesanal')).toBeInTheDocument();
    expect(screen.getAllByText(/\$ 2\.500/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/\$ 5\.000/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/\$ 5\.800/).length).toBeGreaterThanOrEqual(1);
  });

  it('increments the quantity up to the available stock', async () => {
    seedCart([{ ...torta, cantidad: 4 }]);
    const user = userEvent.setup();
    renderCarrito();

    const sumar = screen.getByRole('button', { name: 'Sumar una unidad de Torta de Chocolate' });
    expect(sumar).toBeEnabled();
    await user.click(sumar);

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'Sumar una unidad de Torta de Chocolate' }),
      ).toBeDisabled();
    });
    expect(screen.getAllByText(/\$ 12\.500/).length).toBeGreaterThanOrEqual(1);
  });

  it('does not allow decrementing below one unit', () => {
    seedCart([pan]);
    renderCarrito();

    expect(
      screen.getByRole('button', { name: 'Restar una unidad de Pan Artesanal' }),
    ).toBeDisabled();
  });

  it('removes an item from the cart', async () => {
    seedCart([torta]);
    const user = userEvent.setup();
    renderCarrito();

    await user.click(screen.getByRole('button', { name: 'Quitar Torta de Chocolate' }));

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Todavía no hay nada en tu carrito' }),
      ).toBeInTheDocument();
    });
  });

  it('links the checkout CTA to /checkout', () => {
    seedCart([torta]);
    renderCarrito();

    expect(screen.getByRole('link', { name: /Continuar con el pedido/ })).toHaveAttribute(
      'href',
      '/checkout',
    );
  });

  it('renders a cart badge link in the public header', () => {
    seedCart([torta, pan]);
    renderCarrito();

    expect(screen.getByRole('link', { name: 'Ver carrito' })).toHaveAttribute('href', '/carrito');
  });
});
