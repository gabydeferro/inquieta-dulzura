import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import Clientes from '../Clientes';
import api from '../services/api';
import type { PaginatedResponse } from '../services/api';
import type { Cliente } from '../types/Cliente';
import type { AxiosResponse } from 'axios';

vi.mock('../services/api', () => ({
  default: {
    getClientes: vi.fn(),
    createCliente: vi.fn(),
    updateCliente: vi.fn(),
    deleteCliente: vi.fn(),
  },
}));

const mockShowNotification = vi.fn();
vi.mock('../contexts/NotificationContext', () => ({
  useNotification: () => ({ showNotification: mockShowNotification }),
  NotificationProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const mockConfirm = vi.fn();
vi.mock('../contexts/ConfirmContext', () => ({
  useConfirm: () => mockConfirm,
  ConfirmProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const mockClientes = [
  {
    id: 1,
    nombre: 'Ana Gomez',
    telefono: '11-5555-1234',
    email: 'ana@email.com',
    direccion: 'Av. Siempre Viva 742',
    notas: 'Prefiere retirar por el local',
    activo: true,
    created_at: '2024-01-10',
    updated_at: '2024-01-10',
  },
  {
    id: 2,
    nombre: 'Bruno Diaz',
    telefono: '11-4444-9876',
    email: 'bruno@email.com',
    direccion: 'Calle Falsa 123',
    activo: true,
    created_at: '2024-01-11',
    updated_at: '2024-01-11',
  },
];

const paginated = (items: typeof mockClientes, total = items.length) =>
  ({
    data: {
      data: items,
      total,
      page: 1,
      limit: 20,
      totalPages: Math.max(1, Math.ceil(total / 20)),
    },
  }) as unknown as AxiosResponse<PaginatedResponse<Cliente>>;

describe('Clientes Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.getClientes).mockResolvedValue(paginated(mockClientes));
    mockConfirm.mockResolvedValue(true);
    vi.mocked(api.createCliente).mockResolvedValue({ data: {} } as unknown as AxiosResponse);
    vi.mocked(api.updateCliente).mockResolvedValue({ data: {} } as unknown as AxiosResponse);
    vi.mocked(api.deleteCliente).mockResolvedValue({ data: {} } as unknown as AxiosResponse);
  });

  afterEach(() => {
    cleanup();
  });

  const renderClientes = () =>
    render(
      <BrowserRouter>
        <Clientes />
      </BrowserRouter>,
    );

  it('shows the loading state initially', () => {
    vi.mocked(api.getClientes).mockReturnValue(new Promise(() => {}));
    renderClientes();
    expect(screen.getByText('Cargando clientes...')).toBeInTheDocument();
  });

  it('shows the header and subtitle', async () => {
    renderClientes();
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Clientes/ })).toBeInTheDocument();
      expect(screen.getByText('Gestion de clientes registrados')).toBeInTheDocument();
    });
  });

  it('renders each client with its contact data', async () => {
    renderClientes();
    await waitFor(() => {
      expect(screen.getByText('Ana Gomez')).toBeInTheDocument();
      expect(screen.getByText('Bruno Diaz')).toBeInTheDocument();
      expect(screen.getByText('11-5555-1234')).toBeInTheDocument();
      expect(screen.getByText('ana@email.com')).toBeInTheDocument();
      expect(screen.getByText('Av. Siempre Viva 742')).toBeInTheDocument();
    });
  });

  it('shows the empty state when there are no clients', async () => {
    vi.mocked(api.getClientes).mockResolvedValue(
      paginated([] as unknown as typeof mockClientes, 0),
    );
    renderClientes();
    await waitFor(() => {
      expect(screen.getByText('No hay clientes registrados')).toBeInTheDocument();
    });
  });

  it('queries the API with the search term after the debounce', async () => {
    const user = userEvent.setup();
    renderClientes();
    await waitFor(() => expect(screen.getByText('Ana Gomez')).toBeInTheDocument());

    await user.type(screen.getByPlaceholderText('Buscar por nombre, email o telefono...'), 'ana');

    await waitFor(() => {
      expect(api.getClientes).toHaveBeenLastCalledWith('ana', 1, 20);
    });
  });

  it('opens the create dialog', async () => {
    const user = userEvent.setup();
    renderClientes();
    await waitFor(() => expect(screen.getByText('Ana Gomez')).toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: /Nuevo Cliente/ }));

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.getByText('Nuevo Cliente', { selector: 'h2' })).toBeInTheDocument();
    });
  });

  it('opens the edit dialog prefilled with the selected client', async () => {
    const user = userEvent.setup();
    renderClientes();
    await waitFor(() => expect(screen.getByText('Ana Gomez')).toBeInTheDocument());

    await user.click(screen.getAllByTitle('Editar')[0]);

    await waitFor(() => {
      expect(screen.getByText('Editar Cliente', { selector: 'h2' })).toBeInTheDocument();
      expect(screen.getByLabelText(/Nombre/)).toHaveValue('Ana Gomez');
      expect(screen.getByLabelText('Telefono')).toHaveValue('11-5555-1234');
    });
  });

  it('creates a client through the API', async () => {
    const user = userEvent.setup();
    renderClientes();
    await waitFor(() => expect(screen.getByText('Ana Gomez')).toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: /Nuevo Cliente/ }));
    await user.type(screen.getByLabelText(/Nombre/), 'Carla Ruiz');
    await user.click(screen.getByRole('button', { name: 'Crear' }));

    await waitFor(() => {
      expect(api.createCliente).toHaveBeenCalledWith(
        expect.objectContaining({ nombre: 'Carla Ruiz' }),
      );
      expect(mockShowNotification).toHaveBeenCalledWith('Cliente creado correctamente', 'success');
    });
  });

  it('does not submit an empty form', async () => {
    const user = userEvent.setup();
    renderClientes();
    await waitFor(() => expect(screen.getByText('Ana Gomez')).toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: /Nuevo Cliente/ }));
    await user.click(screen.getByRole('button', { name: 'Crear' }));

    await waitFor(() => {
      expect(api.createCliente).not.toHaveBeenCalled();
    });
  });

  it('deletes a client after confirming', async () => {
    const user = userEvent.setup();
    renderClientes();
    await waitFor(() => expect(screen.getByText('Ana Gomez')).toBeInTheDocument());

    await user.click(screen.getAllByTitle('Eliminar')[0]);

    await waitFor(() => {
      expect(mockConfirm).toHaveBeenCalled();
      expect(api.deleteCliente).toHaveBeenCalledWith(1);
    });
  });

  it('shows pagination controls when the total exceeds one page', async () => {
    vi.mocked(api.getClientes).mockResolvedValue(paginated(mockClientes, 45));
    renderClientes();
    await waitFor(() => {
      expect(screen.getAllByText(/Pagina 1 de 3/).length).toBeGreaterThan(0);
      expect(screen.getByText(/45 clientes/)).toBeInTheDocument();
    });
  });
});
