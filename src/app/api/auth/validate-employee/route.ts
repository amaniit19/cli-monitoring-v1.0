import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const { employeeId } = await request.json();

    if (!employeeId || !employeeId.trim()) {
      return NextResponse.json({ valid: false, message: 'Employee ID is required' }, { status: 400 });
    }

    const user = await db.user.findUnique({
      where: { employeeId: employeeId.trim() },
      select: {
        id: true,
        name: true,
        employeeId: true,
        phone: true,
        hq: true,
        role: true,
        isActive: true,
        isCreatedByAdmin: true,
        mustChangePassword: true,
        password: true,
      },
    });

    // User not found
    if (!user) {
      return NextResponse.json({
        valid: false,
        message: 'Employee ID not found. Please contact your administrator to get your ID registered.',
      }, { status: 404 });
    }

    // Admin accounts cannot register through this flow
    if (user.role === 'ADMIN') {
      return NextResponse.json({
        valid: false,
        message: 'Admin accounts do not register here. Please return to the Sign In page and log in directly.',
      }, { status: 403 });
    }

    // Account deactivated
    if (!user.isActive) {
      return NextResponse.json({
        valid: false,
        message: 'Your account has been deactivated. Please contact your administrator.',
        code: 'DEACTIVATED',
      }, { status: 403 });
    }

    // Not created by admin — CLI must be pre-mapped by admin
    if (!user.isCreatedByAdmin) {
      return NextResponse.json({
        valid: false,
        message: 'Your Employee ID has not been approved by admin. Please contact your administrator.',
        code: 'NOT_APPROVED',
      }, { status: 403 });
    }

    // Check if already registered (CLI has already created their permanent password)
    if (user.mustChangePassword === false && user.password && user.password.length > 10) {
      return NextResponse.json({
        valid: false,
        alreadyRegistered: true,
        message: 'This account is already set up. Please login directly.',
        user: {
          name: user.name,
          employeeId: user.employeeId,
        },
      });
    }

    // Valid — CLI can proceed with registration
    return NextResponse.json({
      valid: true,
      message: 'Employee ID verified! Please set your password to complete registration.',
      user: {
        name: user.name,
        employeeId: user.employeeId,
        phone: user.phone || undefined,
        hq: user.hq || undefined,
      },
    });
  } catch (error) {
    console.error('Validate employee error:', error);
    return NextResponse.json({ valid: false, message: 'Validation failed. Please try again.' }, { status: 500 });
  }
}
