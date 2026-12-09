import { describe, it, expect, vi } from 'vitest';
import express from 'express';
import request from 'supertest';
import { pool } from '../config/database';
import authRoutes from '../routes/auth';

vi.mock('../config/database', () => ({
  pool: {
    execute: vi.fn().mockRejectedValue(new Error('DB must not be touched')),
    getConnection: vi.fn(),
  },
}));

// Mirrors index.ts: mount the auth router, then the global 404 handler (index.ts L132-137).
function buildApp(): express.Express {
  const app = express();
  app.use(express.json());
  app.use('/api/auth', authRoutes);
  app.use((req: express.Request, res: express.Response) => {
    res.status(404).json({
      success: false,
      message: 'Ruta no encontrada',
    });
  });
  return app;
}

describe('POST /api/auth/register (removed endpoint)', () => {
  it('returns 404 and never touches the usuarios table', async () => {
    const app = buildApp();

    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'nuevo@example.com', password: 'secret123', nombre: 'Nuevo Usuario' });

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ success: false, message: 'Ruta no encontrada' });
    expect(pool.execute).not.toHaveBeenCalled();
  });
});
