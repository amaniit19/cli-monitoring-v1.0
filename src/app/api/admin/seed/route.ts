import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { db } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const token = request.headers.get('Authorization')?.replace('Bearer ', '');
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload || payload.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const { employeeId, password } = await request.json();
    if (!employeeId || !password) {
      return NextResponse.json({ error: 'Employee ID and Password required' }, { status: 400 });
    }

    const { hashPassword } = await import('@/lib/auth');
    const hashed = await hashPassword(password);

    const admin = await db.user.create({
      data: {
        name: 'System Admin',
        employeeId,
        password: hashed,
        phone: '0000000000',
        role: 'ADMIN',
        hq: 'HQ Office',
      },
    });

    return NextResponse.json({ success: true, adminId: admin.id });
  } catch (error: unknown) {
    const err = error as { code?: string };
    if (err.code === 'P2002') {
      return NextResponse.json({ error: 'Admin already exists' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
