import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyPassword, generateToken } from '@/lib/auth';
import { logAudit, AuditActions } from '@/lib/audit-log';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { employeeId, password } = body;

    if (!employeeId || !password) {
      return NextResponse.json({ error: 'Employee ID and Password are required' }, { status: 400 });
    }

    const user = await db.user.findUnique({
      where: { employeeId },
      select: {
        id: true,
        name: true,
        employeeId: true,
        phone: true,
        password: true,
        role: true,
        hq: true,
        isActive: true,
        mustChangePassword: true,
        createdAt: true,
      },
    });
    if (!user) {
      logAudit({ action: AuditActions.LOGIN_FAILED, resource: 'User', details: { employeeId: body.employeeId, reason: 'user_not_found' } });
      return NextResponse.json({ error: 'Employee ID not found', code: 'USER_NOT_FOUND' }, { status: 401 });
    }

    if (!user.isActive) {
      return NextResponse.json({ error: 'Account is deactivated. Contact admin.', code: 'DEACTIVATED' }, { status: 403 });
    }

    // Check if user has not set a password yet (needs registration)
    if (!user.password || user.password.length < 10) {
      return NextResponse.json({ error: 'Your account is not set up yet. Please use the Sign Up page to create your password.', code: 'NOT_REGISTERED' }, { status: 403 });
    }

    const isValid = await verifyPassword(password, user.password);
    if (!isValid) {
      logAudit({ action: AuditActions.LOGIN_FAILED, resource: 'User', details: { employeeId: body.employeeId, reason: 'wrong_password' } });
      return NextResponse.json({ error: 'Incorrect password', code: 'WRONG_PASSWORD' }, { status: 401 });
    }

    console.log('Login role from DB:', { employeeId: user.employeeId, role: user.role, mustChangePassword: user.mustChangePassword });

    const token = generateToken({ id: user.id, userId: user.id, role: user.role, employeeId: user.employeeId });

    logAudit({ userId: user.id, action: AuditActions.LOGIN, resource: 'User', resourceId: user.id });

    return NextResponse.json({
      token,
      mustChangePassword: user.role === 'CLI' ? Boolean(user.mustChangePassword) : false,
      user: {
        id: user.id,
        name: user.name,
        employeeId: user.employeeId,
        phone: user.phone,
        role: user.role,
        hq: user.hq,
        mustChangePassword: user.role === 'CLI' ? Boolean(user.mustChangePassword) : false,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
