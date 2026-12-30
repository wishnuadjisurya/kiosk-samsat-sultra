import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { AdminRole } from '@samsat-sultra/shared';
import { config } from '../config';

export interface AuthAdminPayload {
  id: string;
  username: string;
  fullName: string;
  role: AdminRole;
  uptdName?: string;
}

declare global {
  namespace Express {
    interface Request {
      admin?: AuthAdminPayload;
    }
  }
}

export function requireKioskKey(req: Request, res: Response, next: NextFunction): void {
  const key = req.header('x-kiosk-api-key');
  // Izinkan dev/mock mode tanpa header hanya jika tidak produksi, atau cocok dengan key
  if (key === config.kioskApiKey || config.nodeEnv !== 'production') {
    next();
    return;
  }
  res.status(401).json({ error: 'Kunci autentikasi perangkat KIOSK tidak valid.' });
}

export function requireAdminAuth(allowedRoles?: AdminRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const authHeader = req.header('authorization') || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';

    if (!token) {
      res.status(401).json({ error: 'Token autentikasi diperlukan.' });
      return;
    }

    try {
      const payload = jwt.verify(token, config.jwtSecret) as AuthAdminPayload;
      if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(payload.role)) {
        res.status(403).json({ error: 'Anda tidak memiliki hak akses untuk fitur ini.' });
        return;
      }
      req.admin = payload;
      next();
    } catch {
      res.status(401).json({ error: 'Sesi login telah berakhir atau token tidak valid.' });
    }
  };
}
