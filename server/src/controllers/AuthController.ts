import { Response } from 'express';
import { AuthRequest } from '../types/express';
import { AuthService } from '../services/AuthService';

const authService = new AuthService();

export class AuthController {
  /**
   * POST /api/auth/login
   * Iniciar sesión
   */
  async login(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { email, password } = req.body as {
        email: string;
        password: string;
      };

      if (!email || !password) {
        res.status(400).json({
          success: false,
          message: 'Email y contraseña son requeridos',
        });
        return;
      }

      const resultado = await authService.login({ email, password });

      res.status(resultado.success ? 200 : 401).json(resultado);
    } catch (error) {
      console.error('Error en login:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
      });
    }
  }

  /**
   * POST /api/auth/refresh
   * Refrescar access token
   */
  async refresh(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { refreshToken } = req.body as { refreshToken: string };

      if (!refreshToken) {
        res.status(400).json({
          success: false,
          message: 'Refresh token es requerido',
        });
        return;
      }

      const resultado = await authService.refreshAccessToken(refreshToken);

      res.status(resultado.success ? 200 : 401).json(resultado);
    } catch (error) {
      console.error('Error en refresh:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
      });
    }
  }

  /**
   * POST /api/auth/logout
   * Cerrar sesión
   */
  async logout(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { refreshToken } = req.body as { refreshToken: string };

      if (!refreshToken) {
        res.status(400).json({
          success: false,
          message: 'Refresh token es requerido',
        });
        return;
      }

      const resultado = await authService.logout(refreshToken);

      res.status(resultado.success ? 200 : 400).json(resultado);
    } catch (error) {
      console.error('Error en logout:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
      });
    }
  }

  /**
   * GET /api/auth/me
   * Obtener usuario actual
   */
  async me(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          message: 'No autenticado',
        });
        return;
      }

      const usuario = await authService.getUserById(req.user.userId);

      if (!usuario) {
        res.status(404).json({
          success: false,
          message: 'Usuario no encontrado',
        });
        return;
      }

      res.json({
        success: true,
        usuario,
      });
    } catch (error) {
      console.error('Error en me:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
      });
    }
  }
}

export default new AuthController();
