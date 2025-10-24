import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || 'secret';

export interface AuthRequest extends Request {
  user?: any;
}

export function requireAuth(roles: string[] = []) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const token = req.cookies?.[process.env.COOKIE_NAME || 'sid'];
      if (!token) return res.status(401).json({ error: 'Not authenticated' });
      const payload = jwt.verify(token, JWT_SECRET) as any;
      if (roles.length && !roles.includes(payload.role)) {
        return res.status(403).json({ error: 'Forbidden' });
      }
      req.user = payload;
      next();
    } catch (err) {
      return res.status(401).json({ error: 'Invalid token' });
    }
  };
}