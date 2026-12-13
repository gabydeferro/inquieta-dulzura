import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse, create } from 'axios';
import { Ingrediente } from '../types/Ingrediente';
import { RecetaDTO, CreateRecetaDTO, UpdateRecetaDTO } from '../types/Receta';
import { VentaResponse, VentaCreateInput, VentaHistorial } from '../types/Venta';
import { Producto, ProductoReceta, RecetaProducto } from '../types/Producto';
import { CreatePagoDTO, PagoResponse } from '../types/Pago';
import { Cliente, ClienteForm } from '../types/Cliente';
import { PedidoPublicoInput, PedidoPublicoResponse } from '../types/PedidoPublico';

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

class ApiService {
  private api: AxiosInstance;
  private refreshing: boolean = false;
  private refreshSubscribers: Array<(token: string) => void> = [];

  constructor() {
    this.api = create({
      baseURL: API_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Interceptor para agregar token a las peticiones
    this.api.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('accessToken');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error),
    );

    // Interceptor para manejar errores y refresh de tokens
    this.api.interceptors.response.use(
      (response) => response,
      async (error) => {
        // Normalize server error format: { success: false, error: string } → add message for component handlers
        if (error.response?.data?.success === false && error.response?.data?.error) {
          error.response.data.message = error.response.data.error;
        }

        const originalRequest = error.config;

        // Si el error es 403 (token expirado) y no hemos intentado refrescar
        if (error.response?.status === 403 && !originalRequest._retry) {
          if (this.refreshing) {
            // Si ya estamos refrescando, esperar
            return new Promise((resolve) => {
              this.refreshSubscribers.push((token: string) => {
                originalRequest.headers.Authorization = `Bearer ${token}`;
                resolve(this.api(originalRequest));
              });
            });
          }

          originalRequest._retry = true;
          this.refreshing = true;

          try {
            const refreshToken = localStorage.getItem('refreshToken');
            if (!refreshToken) {
              throw new Error('No refresh token');
            }

            const response = await axios.post(`${API_URL}/auth/refresh`, {
              refreshToken,
            });

            const { accessToken } = response.data;
            localStorage.setItem('accessToken', accessToken);

            // Notificar a las peticiones en espera
            this.refreshSubscribers.forEach((callback) => callback(accessToken));
            this.refreshSubscribers = [];

            // Reintentar la petición original
            originalRequest.headers.Authorization = `Bearer ${accessToken}`;
            return this.api(originalRequest);
          } catch (refreshError) {
            // Si falla el refresh, limpiar tokens y redirigir a login
            localStorage.removeItem('accessToken');
            localStorage.removeItem('refreshToken');
            window.location.href = '/login';
            return Promise.reject(refreshError);
          } finally {
            this.refreshing = false;
          }
        }

        return Promise.reject(error);
      },
    );
  }

  // Métodos HTTP
  async get<T = unknown>(url: string, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> {
    return this.api.get<T>(url, config);
  }

  async post<T = unknown>(
    url: string,
    data?: unknown,
    config?: AxiosRequestConfig,
  ): Promise<AxiosResponse<T>> {
    return this.api.post<T>(url, data, config);
  }

  async put<T = unknown>(
    url: string,
    data?: unknown,
    config?: AxiosRequestConfig,
  ): Promise<AxiosResponse<T>> {
    return this.api.put<T>(url, data, config);
  }

  async delete<T = unknown>(url: string, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> {
    return this.api.delete<T>(url, config);
  }

  // --- Métodos específicos de la API ---

  // Categorías
  async getCategorias<T = unknown>(): Promise<AxiosResponse<T>> {
    return this.get<T>('/categorias');
  }

  // Productos
  async getProductos<T = unknown>(): Promise<AxiosResponse<T>> {
    return this.get<T>('/productos');
  }

  async getProductosByCategoria<T = unknown>(categoriaId: number): Promise<AxiosResponse<T>> {
    return this.get<T>(`/productos/categoria/${categoriaId}`);
  }

  // Ingredientes
  async getIngredientes(): Promise<AxiosResponse<Ingrediente[]>> {
    return this.get<Ingrediente[]>('/ingredientes');
  }

  async getIngredienteById(id: number): Promise<AxiosResponse<Ingrediente>> {
    return this.get<Ingrediente>(`/ingredientes/${id}`);
  }

  async createIngrediente(
    ingrediente: Omit<Ingrediente, 'id'>,
  ): Promise<AxiosResponse<Ingrediente>> {
    return this.post<Ingrediente>('/ingredientes', ingrediente);
  }

  async updateIngrediente(
    id: number,
    ingrediente: Partial<Ingrediente>,
  ): Promise<AxiosResponse<Ingrediente>> {
    return this.put<Ingrediente>(`/ingredientes/${id}`, ingrediente);
  }

  async deleteIngrediente(id: number): Promise<AxiosResponse<void>> {
    return this.delete<void>(`/ingredientes/${id}`);
  }

  // Contenido Digital
  async getContenidoDigital<T = unknown>(): Promise<AxiosResponse<T>> {
    return this.get<T>('/contenido-digital');
  }

  async createContenidoDigital(data: FormData): Promise<AxiosResponse<void>> {
    return this.post<void>('/contenido-digital', data, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  }

  async deleteContenidoDigital(id: number): Promise<AxiosResponse<void>> {
    return this.delete<void>(`/contenido-digital/${id}`);
  }

  // Recetas
  async getRecetas(): Promise<AxiosResponse<RecetaDTO[]>> {
    return this.get<RecetaDTO[]>('/recetas');
  }

  async getRecetaById(id: number): Promise<AxiosResponse<RecetaDTO>> {
    return this.get<RecetaDTO>(`/recetas/${id}`);
  }

  async createReceta(data: CreateRecetaDTO): Promise<AxiosResponse<RecetaDTO>> {
    return this.post<RecetaDTO>('/recetas', data);
  }

  async updateReceta(id: number, data: UpdateRecetaDTO): Promise<AxiosResponse<RecetaDTO>> {
    return this.put<RecetaDTO>(`/recetas/${id}`, data);
  }

  async deleteReceta(id: number): Promise<AxiosResponse<void>> {
    return this.delete<void>(`/recetas/${id}`);
  }

  // --- Producto-Receta Vinculación ---
  async getRecetasByProducto(productoId: number): Promise<AxiosResponse<ProductoReceta[]>> {
    return this.get<ProductoReceta[]>(`/productos/${productoId}/recetas`);
  }

  async vincularProductoReceta(
    productoId: number,
    data: { receta_id: number; cantidad_receta: number },
  ): Promise<AxiosResponse<ProductoReceta>> {
    return this.post<ProductoReceta>(`/productos/${productoId}/recetas`, data);
  }

  async desvincularProductoReceta(
    productoId: number,
    recetaId: number,
  ): Promise<AxiosResponse<void>> {
    return this.delete<void>(`/productos/${productoId}/recetas/${recetaId}`);
  }

  async getProductosByReceta(recetaId: number): Promise<AxiosResponse<RecetaProducto[]>> {
    return this.get<RecetaProducto[]>(`/recetas/${recetaId}/productos`);
  }

  // Ventas
  async getVentas(): Promise<AxiosResponse<VentaResponse[]>> {
    return this.get<VentaResponse[]>('/ventas');
  }

  async createVenta(data: VentaCreateInput): Promise<AxiosResponse<VentaResponse>> {
    return this.post<VentaResponse>('/ventas', data);
  }

  // --- Pedidos públicos (catálogo web) ---
  async crearPedidoPublico(
    data: PedidoPublicoInput,
  ): Promise<AxiosResponse<{ success: boolean; data: PedidoPublicoResponse }>> {
    return this.post('/ventas/publica', data);
  }

  // --- Mercado Pago ---
  async createMPPreference(
    ventaId: number,
    items: Array<{ title: string; quantity: number; unit_price: number }>,
  ): Promise<AxiosResponse<{ success: boolean; data: { url: string; preference_id: string } }>> {
    return this.post('/mercado-pago/preferencia', { ventaId, items });
  }

  // --- Ventas Historial ---
  async getHistorialVentas(params: {
    fecha_desde?: string;
    fecha_hasta?: string;
    metodo_pago?: string;
    cliente_id?: number;
    page?: number;
    limit?: number;
  }): Promise<AxiosResponse<PaginatedResponse<VentaHistorial>>> {
    const query: Record<string, string | number> = {};
    if (params.fecha_desde) query.fecha_desde = params.fecha_desde;
    if (params.fecha_hasta) query.fecha_hasta = params.fecha_hasta;
    if (params.metodo_pago) query.metodo_pago = params.metodo_pago;
    if (params.cliente_id) query.cliente_id = params.cliente_id;
    if (params.page) query.page = params.page;
    if (params.limit) query.limit = params.limit;
    return this.get<PaginatedResponse<VentaHistorial>>('/ventas/historial', { params: query });
  }

  // Productos search
  async searchProductos(query: string): Promise<AxiosResponse<Producto[]>> {
    return this.get<Producto[]>('/productos/search', { params: { q: query } });
  }

  // Pagos
  async createPago(ventaId: number, data: CreatePagoDTO): Promise<AxiosResponse<PagoResponse>> {
    return this.post<PagoResponse>(`/ventas/${ventaId}/pagos`, data);
  }

  // --- Instagram Integration ---
  async instagramUploadMedia(
    productId: number,
    imageUrl: string,
    caption: string,
  ): Promise<AxiosResponse<{ containerId: string }>> {
    return this.post('/instagram/upload-media', { productId, imageUrl, caption });
  }

  async instagramPublish(
    productId: number,
    containerId: string,
    caption: string,
  ): Promise<AxiosResponse<{ postId: string; status: string }>> {
    return this.post('/instagram/publish', { productId, containerId, caption });
  }

  async instagramGetPostStatus(productId: number): Promise<AxiosResponse> {
    return this.get(`/instagram/products/${productId}/post`);
  }

  async instagramGetMetrics(productId: number, period: string = '30d'): Promise<AxiosResponse> {
    return this.get(`/instagram/products/${productId}/metrics?period=${period}`);
  }

  async instagramGetComments(postId: string): Promise<AxiosResponse> {
    return this.get(`/instagram/posts/${postId}/comments`);
  }

  async instagramReplyToComment(commentId: string, text: string): Promise<AxiosResponse> {
    return this.post(`/instagram/comments/${commentId}/reply`, { text });
  }

  async instagramHideComment(commentId: string): Promise<AxiosResponse> {
    return this.post(`/instagram/comments/${commentId}/hide`);
  }

  async instagramUnhideComment(commentId: string): Promise<AxiosResponse> {
    return this.post(`/instagram/comments/${commentId}/unhide`);
  }

  async instagramRefreshToken(): Promise<AxiosResponse> {
    return this.post('/instagram/auth/refresh');
  }

  // --- Clientes ---
  async getClientes(
    q?: string,
    page?: number,
    limit?: number,
  ): Promise<AxiosResponse<PaginatedResponse<Cliente>>> {
    const params: Record<string, string | number> = {};
    if (q) params.q = q;
    if (page) params.page = page;
    if (limit) params.limit = limit;
    return this.get<PaginatedResponse<Cliente>>('/clientes', { params });
  }

  async getClienteById(id: number): Promise<AxiosResponse<Cliente>> {
    return this.get<Cliente>(`/clientes/${id}`);
  }

  async createCliente(data: ClienteForm): Promise<AxiosResponse<Cliente>> {
    return this.post<Cliente>('/clientes', data);
  }

  async updateCliente(id: number, data: Partial<ClienteForm>): Promise<AxiosResponse<Cliente>> {
    return this.put<Cliente>(`/clientes/${id}`, data);
  }

  async deleteCliente(id: number): Promise<AxiosResponse<void>> {
    return this.delete<void>(`/clientes/${id}`);
  }

  // Dashboard
  async getDashboardStats<T = unknown>(): Promise<AxiosResponse<T>> {
    return this.get<T>('/dashboard/stats');
  }

  // Método especial para subir archivos
  async uploadFile<T = unknown>(url: string, formData: FormData): Promise<AxiosResponse<T>> {
    return this.api.post<T>(url, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  }
}

export default new ApiService();
