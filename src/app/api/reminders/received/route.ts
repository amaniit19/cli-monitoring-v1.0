import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { db } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const token = request.headers.get('Authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const reminders = await db.reminder.findMany({
      where: { receiverId: payload.userId },
      include: {
        sender: {
          select: { name: true, employeeId: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return NextResponse.json({
      reminders: reminders.map((r) => ({
        id: r.id,
        message: r.message,
        method: r.method,
        status: r.status,
        sentViaSms: r.sentViaSms,
        sentViaEmail: r.sentViaEmail,
        sentViaInApp: r.sentViaInApp,
        createdAt: r.createdAt,
        senderName: r.sender.name,
        senderEmployeeId: r.sender.employeeId,
      })),
    });
  } catch (error) {
    console.error('Get received reminders error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
