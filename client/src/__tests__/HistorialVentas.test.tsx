import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import HistorialVentas from '../HistorialVentas';
import api from '../services/api';
import type { PaginatedResponse } from '../services/api';
import type { VentaHistorial } from '../types/Venta';
import type { Cliente } from '../types/Cliente';
import type { AxiosResponse } from 'axios';

vi.mock('../services/api', () => ({
  default: {
    getHistorialVentas: vi.fn(),
    getClientes: vi.fn(),
  },
}));

const mockShowNotification = vi.fn();
vi.mock('../contexts/NotificationContext', () => ({
  useNotification: () => ({ showNotification: mockShowNotification }),
  NotificationProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const mockVentas: VentaHistorial[] = [
  {
    id: 7,
    fecha_venta: '2024-03-15T10:30:00.000Z',
    cliente_id: 1,
    cliente_nombre: 'Ana Gomez',
    productos: '2x Torta de chocolate',
    total: 1500,
    metodo_pago: 'mercado_pago',
  },
  {
    id: 8,
    fecha_venta: '2024-03-16T12:00:00.000Z',
    cliente_id: null,
    cliente_nombre: null,
    productos: '1x Alfajor',
    total: 350.5,
    metodo_pago: 'efectivo',
  },
];

const mockClientes = [
  {
    id: 1,
    nombre: 'Ana Gomez',
    telefono: '11-5555-1234',
    email: 'ana@email.com',
    direccion: 'Av. Siempre Viva 742',
    activo: true,
    created_at: '2024-01-10',
    updated_at: '2024-01-10',
  },
];

const paginated = (items: VentaHistorial[], total = items.length) =>
  ({
    data: {
      data: items,
      total,
      page: 1,
      limit: 20,
      totalPages: Math.max(1, Math.ceil(total / 20)),
    },
  }) as unknown as AxiosResponse<PaginatedResponse<VentaHistorial>>;

const paginatedClientes = (items: typeof mockClientes, total = items.length) =>
  ({
    data: {
      data: items,
      total,
      page: 1,
      limit: 200,
      totalPages: 1,
    },
  }) as unknown as AxiosResponse<PaginatedResponse<Cliente>>;

describe('HistorialVentas Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.getHistorialVentas).mockResolvedValue(paginated(mockVentas));
    vi.mocked(api.getClientes).mockResolvedValue(paginatedClientes(mockClientes));
  });

  afterEach(() => {
    cleanup();
  });

  const renderHistorial = () =>
    render(
      <BrowserRouter>
        <HistorialVentas />
      </BrowserRouter>,
    );

  it('shows the loading state initially', () => {
    vi.mocked(api.getHistorialVentas).mockReturnValue(new Promise(() => {}));
    renderHistorial();
    expect(screen.getByText('Cargando historial...')).toBeInTheDocument();
  });

  it('shows the header and subtitle', async () => {
    renderHistorial();
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Historial de Ventas/ })).toBeInTheDocument();
      expect(
        screen.getByText('Consulta y filtra el historial de ventas realizadas'),
      ).toBeInTheDocument();
    });
  });

  it('requests the first page with the page size', async () => {
    renderHistorial();
    await waitFor(() => {
      expect(api.getHistorialVentas).toHaveBeenCalledWith({ page: 1, limit: 20 });
    });
  });

  it('renders the sales rows with their data', async () => {
    renderHistorial();
    await waitFor(() => {
      expect(screen.getByText('Ana Gomez')).toBeInTheDocument();
      expect(screen.getByText('2x Torta de chocolate')).toBeInTheDocument();
      expect(screen.getByText(/1\.500,00/)).toBeInTheDocument();
      expect(screen.getByText('mercado pago')).toBeInTheDocument();
    });
  });

  it('shows the date, products and payment headers', async () => {
    renderHistorial();
    await waitFor(() => {
      expect(screen.getByText('Fecha', { selector: 'th' })).toBeInTheDocument();
      expect(screen.getByText('Cliente', { selector: 'th' })).toBeInTheDocument();
      expect(screen.getByText('Productos', { selector: 'th' })).toBeInTheDocument();
      expect(screen.getByText('Total', { selector: 'th' })).toBeInTheDocument();
      expect(screen.getByText('Metodo Pago', { selector: 'th' })).toBeInTheDocument();
    });
  });

  it('shows a placeholder when the sale has no client', async () => {
    renderHistorial();
    await waitFor(() => {
      expect(screen.getByText('Sin cliente')).toBeInTheDocument();
    });
  });

  it('shows the empty state without filters', async () => {
    vi.mocked(api.getHistorialVentas).mockResolvedValue(paginated([], 0));
    renderHistorial();
    await waitFor(() => {
      expect(screen.getByText('No hay ventas registradas')).toBeInTheDocument();
    });
  });

  it('shows the filtered empty state when filters return nothing', async () => {
    renderHistorial();
    await waitFor(() => expect(screen.getByText('Ana Gomez')).toBeInTheDocument());

    vi.mocked(api.getHistorialVentas).mockResolvedValueOnce(paginated([] as VentaHistorial[], 0));
    fireEvent.change(screen.getByLabelText('Fecha desde'), { target: { value: '2024-03-01' } });

    await waitFor(() => {
      expect(
        screen.getByText('No se encontraron ventas con los filtros aplicados'),
      ).toBeInTheDocument();
    });
  });

  it('resets to page 1 and sends the date filter to the API', async () => {
    renderHistorial();
    await waitFor(() => expect(screen.getByText('Ana Gomez')).toBeInTheDocument());

    fireEvent.change(screen.getByLabelText('Fecha desde'), { target: { value: '2024-03-01' } });

    await waitFor(() => {
      expect(api.getHistorialVentas).toHaveBeenLastCalledWith({
        page: 1,
        limit: 20,
        fecha_desde: '2024-03-01',
      });
    });
  });

  it('clears the applied filters', async () => {
    const user = userEvent.setup();
    renderHistorial();
    await waitFor(() => expect(screen.getByText('Ana Gomez')).toBeInTheDocument());

    fireEvent.change(screen.getByLabelText('Fecha hasta'), { target: { value: '2024-03-31' } });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Limpiar filtros/ })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Limpiar filtros/ }));

    await waitFor(() => {
      expect(api.getHistorialVentas).toHaveBeenLastCalledWith({ page: 1, limit: 20 });
      expect(screen.queryByRole('button', { name: /Limpiar filtros/ })).not.toBeInTheDocument();
    });
  });

  it('loads the client list for the client filter', async () => {
    renderHistorial();
    await waitFor(() => {
      expect(api.getClientes).toHaveBeenCalledWith(undefined, 1, 200);
    });
  });

  it('shows pagination when the total exceeds one page and moves to the next page', async () => {
    const user = userEvent.setup();
    vi.mocked(api.getHistorialVentas).mockResolvedValue(paginated(mockVentas, 45));
    renderHistorial();

    await waitFor(() => {
      expect(screen.getByText(/Pagina 1 de 3 \(45 ventas\)/)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Siguiente/ }));

    await waitFor(() => {
      expect(api.getHistorialVentas).toHaveBeenLastCalledWith({ page: 2, limit: 20 });
    });
  });

  it('notifies when the history fails to load', async () => {
    vi.mocked(api.getHistorialVentas).mockRejectedValueOnce(new Error('Network error'));
    renderHistorial();

    await waitFor(() => {
      expect(mockShowNotification).toHaveBeenCalledWith(
        'Error al cargar historial de ventas',
        'error',
      );
    });
  });
});
