import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { db } from '@/lib/db';

function toReminderResponse(reminder: {
  id: string;
  recipientUserId: string;
  title: string;
  message: string;
  reportType: string | null;
  dueDate: Date | null;
  priority: string;
  status: string;
  emailEnabled: boolean;
  smsEnabled: boolean;
  appNotificationEnabled: boolean;
  createdAt: Date;
  sender: { name: string; employeeId: string };
}) {
  return {
    id: reminder.id,
    recipientUserId: reminder.recipientUserId,
    title: reminder.title,
    message: reminder.message,
    reportType: reminder.reportType,
    dueDate: reminder.dueDate,
    priority: reminder.priority,
    status: reminder.status,
    emailEnabled: reminder.emailEnabled,
    smsEnabled: reminder.smsEnabled,
    appNotificationEnabled: reminder.appNotificationEnabled,
    createdAt: reminder.createdAt,
    senderName: reminder.sender.name,
    senderEmployeeId: reminder.sender.employeeId,
  };
}

export async function GET(request: NextRequest) {
  try {
    const token = request.headers.get('Authorization')?.replace('Bearer ', '');
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload) return NextResponse.json({ error: 'Invalid token' }, { status: 401 });

    const reminders = await db.reminder.findMany({
      where: {
        recipientUserId: payload.userId,
        status: { in: ['pending', 'acknowledged'] },
      },
      include: {
        sender: {
          select: { name: true, employeeId: true },
        },
      },
      orderBy: [{ status: 'desc' }, { createdAt: 'desc' }],
      take: 50,
    });

    return NextResponse.json({
      reminders: reminders.map(toReminderResponse),
    });
  } catch (error) {
    console.error('Get received reminders error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const token = request.headers.get('Authorization')?.replace('Bearer ', '');
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload) return NextResponse.json({ error: 'Invalid token' }, { status: 401 });

    const { reminderId, status = 'acknowledged' } = await request.json();
    if (!reminderId) {
      return NextResponse.json({ error: 'reminderId is required' }, { status: 400 });
    }

    if (!['acknowledged', 'completed'].includes(status)) {
      return NextResponse.json({ error: 'status must be acknowledged or completed' }, { status: 400 });
    }

    const existing = await db.reminder.findFirst({
      where: { id: reminderId, recipientUserId: payload.userId },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Reminder not found' }, { status: 404 });
    }

    const reminder = await db.reminder.update({
      where: { id: reminderId },
      data: { status },
      include: {
        sender: {
          select: { name: true, employeeId: true },
        },
      },
    });

    return NextResponse.json({
      success: true,
      reminder: toReminderResponse(reminder),
    });
  } catch (error) {
    console.error('Update received reminder error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
