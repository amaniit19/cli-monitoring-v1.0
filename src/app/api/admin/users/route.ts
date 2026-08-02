import { NextRequest, NextResponse } from 'next/server';
import { verifyToken, hashPassword } from '@/lib/auth';
import { db } from '@/lib/db';
import { logAudit, AuditActions } from '@/lib/audit-log';

export async function POST(request: NextRequest) {
  try {
    const token = request.headers.get('Authorization')?.replace('Bearer ', '');
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload || payload.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const body = await request.json();
    const { name, employeeId, phone, email, hq, password } = body;

    if (!name || !employeeId) {
      return NextResponse.json({ error: 'Name and Employee ID are required' }, { status: 400 });
    }

    if (employeeId.trim().length < 3) {
      return NextResponse.json({ error: 'Employee ID must be at least 3 characters' }, { status: 400 });
    }

    if (password && password.length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 });
    }

    // Check if Employee ID already exists
    const existingUser = await db.user.findUnique({ where: { employeeId: employeeId.trim() } });
    if (existingUser) {
      return NextResponse.json({ error: `Employee ID "${employeeId.trim()}" already exists. Please use a unique Employee ID.` }, { status: 409 });
    }

    // Check if phone already exists (only if provided and not N/A)
    const phoneVal = phone?.trim() || '';
    if (phoneVal && phoneVal !== 'N/A') {
      const existingPhone = await db.user.findFirst({ where: { phone: phoneVal } });
      if (existingPhone) {
        return NextResponse.json({ error: 'Mobile number already registered to another user' }, { status: 409 });
      }
    }

    const hashedPassword = password ? await hashPassword(password) : null;

    const user = await db.user.create({
      data: {
        name: name.trim(),
        employeeId: employeeId.trim(),
        phone: phoneVal || 'N/A',
        email: email?.trim() || null,
        password: hashedPassword || '',
        role: 'CLI',
        hq: hq?.trim() || null,
        isCreatedByAdmin: true,
        mustChangePassword: true,
        isActive: true,
      },
    });

    // Auto-create CLI staff member entry in staff directory
    try {
      await db.staffMember.create({
        data: {
          userId: payload.userId, // linked to admin who created
          type: 'CLI',
          name: user.name,
          employeeId: user.employeeId,
          phone: user.phone,
          lobby: user.hq,
        },
      });
    } catch (staffErr) {
      console.error('Auto staff creation failed (non-blocking):', staffErr);
    }

    logAudit({ userId: payload.userId, action: AuditActions.CREATE_USER, resource: 'User', resourceId: user.id, details: { name: user.name, employeeId: user.employeeId } });

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        employeeId: user.employeeId,
        phone: user.phone,
        email: user.email,
        hq: user.hq,
        isActive: user.isActive,
        isCreatedByAdmin: user.isCreatedByAdmin,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    console.error('Add user error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const token = request.headers.get('Authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload || payload.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const users = await db.user.findMany({
      where: { role: 'CLI' },
      select: {
        id: true, name: true, employeeId: true, phone: true, email: true,
        hq: true, isActive: true, createdAt: true, isCreatedByAdmin: true,
        _count: { select: { footPlateReports: true, ambushReports: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Fetch last activity for each user (most recent report OR login from audit logs)
    const userIds = users.map((u) => u.id);

    // Batch-query all LOGIN audit logs for these users
    const loginLogs = await db.auditLog.findMany({
      where: {
        userId: { in: userIds },
        action: 'LOGIN',
      },
      select: { userId: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    });
    // Build map: userId → most recent login timestamp
    const loginMap = new Map<string, number>();
    for (const log of loginLogs) {
      const existing = loginMap.get(log.userId);
      if (!existing || log.createdAt.getTime() > existing) {
        loginMap.set(log.userId, log.createdAt.getTime());
      }
    }

    const usersWithActivity = await Promise.all(
      users.map(async (u) => {
        const [lastFp, lastAm] = await Promise.all([
          db.footPlateReport.findFirst({
            where: { userId: u.id },
            orderBy: { createdAt: 'desc' },
            select: { createdAt: true },
          }),
          db.ambushReport.findFirst({
            where: { userId: u.id },
            orderBy: { createdAt: 'desc' },
            select: { createdAt: true },
          }),
        ]);
        const dates = [lastFp?.createdAt, lastAm?.createdAt].filter(Boolean).map((d) => new Date(d!).getTime());
        // Include login time from audit log
        const loginTime = loginMap.get(u.id);
        if (loginTime) dates.push(loginTime);
        const lastActivity = dates.length > 0 ? new Date(Math.max(...dates)).toISOString() : null;
        return { ...u, lastActivity };
      })
    );

    return NextResponse.json({ users: usersWithActivity });
  } catch (error) {
    console.error('Get users error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const token = request.headers.get('Authorization')?.replace('Bearer ', '');
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload || payload.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const { userId, isActive } = await request.json();
    if (!userId) return NextResponse.json({ error: 'User ID required' }, { status: 400 });

    const user = await db.user.update({
      where: { id: userId },
      data: { isActive },
    });

    logAudit({ userId: payload.userId, action: AuditActions.DEACTIVATE_USER, resource: 'User', resourceId: userId, details: { isActive } });

    return NextResponse.json({ user });
  } catch (error) {
    console.error('Update user error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
