import { Request, Response, NextFunction } from 'express';
import { AuthenticatedRequest } from './auth';

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

export function createRateLimiter(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const authReq = req as AuthenticatedRequest;
    const key = authReq.user?.uid ?? req.ip ?? 'anonymous';
    const now = Date.now();
    const existing = buckets.get(key);

    if (!existing || existing.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }

    if (existing.count >= maxRequests) {
      const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSeconds));
      res.status(429).json({
        error: 'RATE_LIMITED',
        retryAfterSeconds,
        messageFa: `تعداد درخواست‌ها بیش از حد مجاز است. لطفاً ${retryAfterSeconds} ثانیه دیگر تلاش کنید.`,
      });
      return;
    }

    existing.count += 1;
    next();
  };
}
