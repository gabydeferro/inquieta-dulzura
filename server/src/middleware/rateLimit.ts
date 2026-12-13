import { Request, Response, NextFunction } from 'express';

interface RateLimitOptions {
  windowMs: number;
  max: number;
  message?: string;
}

interface Bucket {
  count: number;
  resetAt: number;
}

const PRUNE_THRESHOLD = 1000;

/**
 * Minimal in-memory fixed-window rate limiter.
 *
 * Intended for low-traffic, public endpoints that mutate data. It is not a
 * replacement for a shared store (Redis) in multi-instance deployments, but it
 * keeps a single process from accepting unbounded anonymous writes.
 */
export const rateLimit = ({ windowMs, max, message }: RateLimitOptions) => {
  const buckets = new Map<string, Bucket>();

  const prune = (now: number) => {
    if (buckets.size <= PRUNE_THRESHOLD) return;
    for (const [key, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(key);
    }
  };

  return (req: Request, res: Response, next: NextFunction): void => {
    const now = Date.now();
    const key = req.ip ?? req.socket.remoteAddress ?? 'unknown';
    prune(now);

    const bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }

    if (bucket.count >= max) {
      const retryAfterSeconds = Math.ceil((bucket.resetAt - now) / 1000);
      res.setHeader('Retry-After', String(retryAfterSeconds));
      res.status(429).json({
        success: false,
        error: message ?? 'Demasiados intentos. Probá de nuevo en unos minutos.',
      });
      return;
    }

    bucket.count += 1;
    next();
  };
};
