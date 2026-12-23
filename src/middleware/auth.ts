import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from '../lib/firebase-admin.ts';
import { getOrCreateUser } from '../db/users.ts';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  dbUserId?: number;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Please sign in to access this resource.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Missing authentication token.' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;
    const dbUser = await getOrCreateUser(
      decoded.uid,
      decoded.email ?? '',
      decoded.name ?? null,
      decoded.picture ?? null,
    );
    req.dbUserId = dbUser.id;
    next();
  } catch (error) {
    console.error('Authentication check failed:', error);
    const msg = error instanceof Error && error.message.includes('user profile')
      ? 'Database service unavailable. Please try again shortly.'
      : 'Session expired or invalid. Please sign in again.';
    const status = error instanceof Error && error.message.includes('user profile') ? 500 : 401;
    res.status(status).json({ error: msg });
  }
};
