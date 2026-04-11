import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { employeeId } = body;

    if (!employeeId || !employeeId.trim()) {
      return NextResponse.json({ error: 'Employee ID is required' }, { status: 400 });
    }

    const user = await db.user.findUnique({
      where: { employeeId: employeeId.trim() },
      select: {
        id: true,
        name: true,
        employeeId: true,
        role: true,
        isCreatedByAdmin: true,
        isActive: true,
      },
    });

    if (!user) {
      return NextResponse.json({
        valid: false,
        message: 'Your Employee ID is not registered in the system. Please contact your administrator to get access.',
      });
    }

    if (!user.isActive) {
      return NextResponse.json({
        valid: false,
        message: 'Your account has been deactivated. Please contact your administrator.',
      });
    }

    if (!user.isCreatedByAdmin && user.role === 'CLI') {
      return NextResponse.json({
        valid: false,
        message: 'Your Employee ID was not approved by admin. Please contact your administrator to validate your account.',
      });
    }

    if (user.role === 'ADMIN') {
      return NextResponse.json({
        valid: false,
        message: 'Admin accounts cannot register through this page. Please use the admin login.',
      });
    }

    // Valid admin-created CLI user
    return NextResponse.json({
      valid: true,
      user: {
        name: user.name,
        employeeId: user.employeeId,
      },
      message: 'Employee ID verified successfully. Please set your password to complete registration.',
    });
  } catch (error) {
    console.error('Validate employee error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
