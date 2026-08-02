import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { hashPassword, generateToken } from '@/lib/auth';
import { logAudit, AuditActions } from '@/lib/audit-log';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, employeeId, phone, password, hq, lpList, alpList } = body;

    if (!name || !employeeId || !phone || !password) {
      return NextResponse.json({ error: 'Name, Employee ID, Phone, and Password are required' }, { status: 400 });
    }

    // Validate Employee ID exists and was created by Admin
    const existingUser = await db.user.findUnique({
      where: { employeeId },
      select: { id: true, isCreatedByAdmin: true, mustChangePassword: true, role: true, isActive: true, password: true },
    });

    if (!existingUser || existingUser.role === 'ADMIN') {
      return NextResponse.json({ error: 'Your Employee ID is not registered. Please contact your administrator to get access.', code: 'NOT_REGISTERED' }, { status: 403 });
    }

    if (!existingUser.isActive) {
      return NextResponse.json({ error: 'Your account has been deactivated. Contact admin.', code: 'DEACTIVATED' }, { status: 403 });
    }

    if (!existingUser.isCreatedByAdmin) {
      return NextResponse.json({ error: 'Your Employee ID was not approved by admin. Please contact your administrator.', code: 'NOT_APPROVED' }, { status: 403 });
    }

    // Check if user already has a permanent password
    if (existingUser.mustChangePassword === false && existingUser.password && existingUser.password.length > 10) {
      return NextResponse.json({ error: 'Your account is already set up. Please login directly with your Employee ID and password.', code: 'ALREADY_REGISTERED' }, { status: 409 });
    }

    // Employee ID was pre-created by Admin, now update with password and other details
    const hashedPassword = await hashPassword(password);

    const user = await db.user.update({
      where: { employeeId },
      data: {
        phone: phone.trim(),
        password: hashedPassword,
        mustChangePassword: false,
        name: name.trim(),
        hq: hq || undefined,
        lpList: lpList ? JSON.stringify(lpList) : undefined,
        alpList: alpList ? JSON.stringify(alpList) : undefined,
      },
    });

    const token = generateToken({ userId: user.id, role: user.role, employeeId: user.employeeId });

    logAudit({ userId: user.id, action: AuditActions.SIGNUP, resource: 'User', resourceId: user.id });

    return NextResponse.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        employeeId: user.employeeId,
        phone: user.phone,
        role: user.role,
        hq: user.hq,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    console.error('Signup error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
