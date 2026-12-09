import { describe, it, expect, beforeEach, vi } from 'vitest';
import jwt from 'jsonwebtoken';
import { AuthService } from '../services/AuthService';
import { pool } from '../config/database';
import bcrypt from 'bcrypt';

vi.mock('../config/database', () => ({
  pool: {
    execute: vi.fn(),
  },
}));
vi.mock('bcrypt');

const JWT_SECRET = process.env.JWT_SECRET || 'secret-key-change-in-production';

describe('AuthService', () => {
  let authService: AuthService;
  const mockExecute = pool.execute as vi.Mock;

  beforeEach(() => {
    authService = new AuthService();
    vi.clearAllMocks();
  });

  describe('login', () => {
    it('debe autenticar usuario con credenciales válidas', async () => {
      const credentials = {
        email: 'login@example.com',
        password: 'password123',
      };

      // Direct seed: SELECT returns an existing, active user row (no register call)
      const mockUser = {
        id: 1,
        email: credentials.email,
        nombre: 'Login User',
        password_hash: 'hashed_pass',
        rol: 'usuario' as const,
        activo: true,
        created_at: new Date(),
        updated_at: new Date(),
      };
      // 1. SELECT user by email
      mockExecute.mockResolvedValueOnce([[mockUser], []]);
      // bcrypt.compare → true
      (bcrypt.compare as vi.Mock).mockResolvedValueOnce(true);
      // 2. UPDATE ultimo_login
      mockExecute.mockResolvedValueOnce([{ affectedRows: 1 }, []]);
      // 3. INSERT refresh_token (generateTokens)
      mockExecute.mockResolvedValueOnce([{}, []]);

      const result = await authService.login(credentials);

      expect(result.success).toBe(true);
      expect(result.usuario?.email).toBe(credentials.email);
      expect(result.usuario?.rol).toBe('usuario');
      expect(result.tokens?.accessToken).toBeDefined();
      expect(result.tokens?.refreshToken).toBeDefined();
    });

    it('debe rechazar credenciales inválidas', async () => {
      mockExecute.mockResolvedValueOnce([[], []]); // SELECT → no user found

      const result = await authService.login({
        email: 'noexiste@example.com',
        password: 'wrongpassword',
      });

      expect(result.success).toBe(false);
      expect(result.message).toContain('Credenciales inválidas');
    });
  });

  describe('verifyAccessToken', () => {
    it('debe verificar token válido', () => {
      // Direct seed: sign a JWT with the same secret the service uses (no register call)
      const token = jwt.sign(
        { userId: 1, email: 'token@example.com', rol: 'usuario' },
        JWT_SECRET,
        { expiresIn: '15m' },
      );

      const payload = authService.verifyAccessToken(token);

      expect(payload).toBeDefined();
      expect(payload?.userId).toBe(1);
      expect(payload?.email).toBe('token@example.com');
      expect(payload?.rol).toBe('usuario');
    });

    it('debe rechazar token inválido', () => {
      const payload = authService.verifyAccessToken('invalid-token');
      expect(payload).toBeNull();
    });
  });
});
