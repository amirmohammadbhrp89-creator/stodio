import { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';

export interface AuthenticatedRequest extends Request {
  user?: {
    uid: string;
    email?: string;
    emailVerified?: boolean;
  };
}

let cachedFirebaseApiKey: string | null = null;

function getFirebaseWebApiKey(): string | null {
  if (cachedFirebaseApiKey) return cachedFirebaseApiKey;
  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(configPath)) {
      const raw = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
      if (typeof raw?.apiKey === 'string' && raw.apiKey.length > 0) {
        cachedFirebaseApiKey = raw.apiKey;
        return cachedFirebaseApiKey;
      }
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Verifies Firebase Auth ID tokens via Firebase Identity Toolkit accounts:lookup
 * without requiring privileged GCP IAM service accounts.
 */
export async function requireFirebaseAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'UNAUTHORIZED',
      messageFa: 'برای استفاده از این بخش باید وارد حساب کاربری خود شوید.',
    });
    return;
  }

  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken || idToken.length > 4096) {
    res.status(401).json({
      error: 'INVALID_TOKEN',
      messageFa: 'توکن احراز هویت نامعتبر است.',
    });
    return;
  }

  const apiKey = getFirebaseWebApiKey();
  if (!apiKey) {
    res.status(503).json({
      error: 'AUTH_NOT_CONFIGURED',
      messageFa: 'پیکربندی احراز هویت Firebase یافت نشد.',
    });
    return;
  }

  try {
    const verifyRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );

    if (!verifyRes.ok) {
      res.status(401).json({
        error: 'TOKEN_VERIFICATION_FAILED',
        messageFa: 'نشست کاربری معتبر نیست یا منقضی شده است. لطفاً دوباره وارد شوید.',
      });
      return;
    }

    const data = (await verifyRes.json()) as {
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
    };
    const user = data.users?.[0];
    if (!user?.localId) {
      res.status(401).json({
        error: 'USER_NOT_FOUND',
        messageFa: 'حساب کاربری یافت نشد.',
      });
      return;
    }

    req.user = {
      uid: user.localId,
      email: user.email,
      emailVerified: Boolean(user.emailVerified),
    };
    next();
  } catch {
    res.status(503).json({
      error: 'AUTH_UPSTREAM_ERROR',
      messageFa: 'خطا در برقراری ارتباط با سرویس احراز هویت.',
    });
  }
}
