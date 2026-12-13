import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Checkout from '../Checkout';
import { CartProvider } from '../contexts/CartContext';
import { CartItem } from '../types/Cart';
import apiService from '../services/api';

vi.mock('../services/api', () => ({
  default: {
    crearPedidoPublico: vi.fn(),
  },
}));

const mockCrearPedido = vi.mocked(apiService.crearPedidoPublico);

const CART_KEY = 'inquieta-dulzura-cart';

const torta: CartItem = {
  producto_id: 1,
  nombre: 'Torta de Chocolate',
  precio: 2500,
  cantidad: 2,
  stock_disponible: 5,
};

const seedCart = (items: CartItem[] = [torta]) => {
  localStorage.setItem(CART_KEY, JSON.stringify({ items }));
};

const renderCheckout = () =>
  render(
    <MemoryRouter initialEntries={['/checkout']}>
      <CartProvider>
        <Routes>
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/carrito" element={<div>pantalla carrito</div>} />
        </Routes>
      </CartProvider>
    </MemoryRouter>,
  );

const completarDatosObligatorios = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.type(screen.getByLabelText(/Nombre/), 'Ana Pérez');
  await user.type(screen.getByLabelText(/Teléfono/), '1145678901');
};

describe('Checkout', () => {
  beforeEach(() => {
    localStorage.clear();
    mockCrearPedido.mockReset();
  });

  it('redirects to the cart when it is empty', () => {
    renderCheckout();

    expect(screen.getByText('pantalla carrito')).toBeInTheDocument();
  });

  it('renders the order summary from the cart', () => {
    seedCart();
    renderCheckout();

    expect(screen.getByRole('heading', { name: /Tu pedido/ })).toBeInTheDocument();
    expect(screen.getByText(/Torta de Chocolate/)).toBeInTheDocument();
    expect(screen.getAllByText(/\$ 5\.000/).length).toBeGreaterThanOrEqual(1);
  });

  it('validates required contact fields before calling the API', async () => {
    seedCart();
    const user = userEvent.setup();
    renderCheckout();

    await user.click(screen.getByRole('button', { name: 'Confirmar pedido' }));

    expect(await screen.findByText('Contanos tu nombre')).toBeInTheDocument();
    expect(screen.getByText('Ingresá un teléfono válido')).toBeInTheDocument();
    expect(mockCrearPedido).not.toHaveBeenCalled();
  });

  it('requires an address when delivery is selected', async () => {
    seedCart();
    const user = userEvent.setup();
    renderCheckout();

    await completarDatosObligatorios(user);
    await user.click(screen.getByRole('button', { name: /Envío a domicilio/ }));
    await user.click(screen.getByRole('button', { name: 'Confirmar pedido' }));

    expect(await screen.findByText('Ingresá la dirección de entrega')).toBeInTheDocument();
    expect(mockCrearPedido).not.toHaveBeenCalled();
  });

  it('submits the order and shows the confirmation screen', async () => {
    seedCart();
    mockCrearPedido.mockResolvedValue({
      data: { success: true, data: { id: 123, total: 5000, estado: 'pendiente' } },
    } as Awaited<ReturnType<typeof apiService.crearPedidoPublico>>);

    const user = userEvent.setup();
    renderCheckout();

    await completarDatosObligatorios(user);
    await user.click(screen.getByRole('button', { name: 'Confirmar pedido' }));

    expect(await screen.findByRole('heading', { name: '¡Pedido recibido!' })).toBeInTheDocument();
    expect(screen.getByText('#123')).toBeInTheDocument();
    expect(mockCrearPedido).toHaveBeenCalledWith({
      cliente: {
        nombre: 'Ana Pérez',
        telefono: '1145678901',
        email: undefined,
        direccion: undefined,
      },
      entrega: 'retiro',
      metodo_pago: 'transferencia',
      notas: undefined,
      items: [{ producto_id: 1, cantidad: 2 }],
    });

    await waitFor(() => {
      expect(JSON.parse(localStorage.getItem(CART_KEY) ?? '{}').items).toEqual([]);
    });
  });

  it('shows a stock error returned by the API', async () => {
    seedCart();
    mockCrearPedido.mockRejectedValue({
      response: {
        status: 409,
        data: { success: false, error: 'Stock insuficiente para Torta de Chocolate' },
      },
    });

    const user = userEvent.setup();
    renderCheckout();

    await completarDatosObligatorios(user);
    await user.click(screen.getByRole('button', { name: 'Confirmar pedido' }));

    expect(
      await screen.findByText('Stock insuficiente para Torta de Chocolate'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Confirmar pedido' })).toBeEnabled();
  });
});
