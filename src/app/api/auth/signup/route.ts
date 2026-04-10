import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { hashPassword, generateToken } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, employeeId, phone, password, hq, lpList, alpList } = body;

    if (!name || !employeeId || !phone || !password) {
      return NextResponse.json({ error: 'Name, Employee ID, Phone, and Password are required' }, { status: 400 });
    }

    const existingUser = await db.user.findUnique({ where: { employeeId } });
    if (existingUser) {
      return NextResponse.json({ error: 'Employee ID already registered' }, { status: 409 });
    }

    const existingPhone = await db.user.findFirst({ where: { phone } });
    if (existingPhone) {
      return NextResponse.json({ error: 'Phone number already registered' }, { status: 409 });
    }

    const hashedPassword = await hashPassword(password);

    const user = await db.user.create({
      data: {
        name,
        employeeId,
        phone,
        password: hashedPassword,
        role: 'CLI',
        hq: hq || '',
        lpList: lpList ? JSON.stringify(lpList) : null,
        alpList: alpList ? JSON.stringify(alpList) : null,
      },
    });

    const token = generateToken({ userId: user.id, role: user.role, employeeId: user.employeeId });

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
