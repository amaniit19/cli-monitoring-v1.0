import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET is required in production');
  }
  console.warn('JWT_SECRET is not set. Using a development-only fallback secret.');
}

const resolvedJwtSecret = JWT_SECRET || 'cli-monitoring-local-dev-secret-change-before-production';

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
  return bcrypt.compare(password, hashedPassword);
}

export function generateToken(payload: { id?: string; userId?: string; role: string; employeeId: string }): string {
  return jwt.sign(payload, resolvedJwtSecret, { expiresIn: '7d' });
}

export function verifyToken(token: string): { id?: string; userId: string; role: string; employeeId: string } | null {
  try {
    const payload = jwt.verify(token, resolvedJwtSecret) as { id?: string; userId?: string; role: string; employeeId: string };
    const userId = payload.userId || payload.id;
    if (!userId) return null;
    return { ...payload, userId };
  } catch {
    return null;
  }
}

export { resolvedJwtSecret as JWT_SECRET };
