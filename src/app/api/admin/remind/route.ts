import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { db } from '@/lib/db';

const VALID_PRIORITIES = new Set(['low', 'medium', 'high', 'urgent']);
const VALID_STATUSES = new Set(['pending', 'acknowledged', 'completed']);

function normalizePriority(priority: unknown) {
  const value = typeof priority === 'string' ? priority.toLowerCase() : 'medium';
  return VALID_PRIORITIES.has(value) ? value : 'medium';
}

function normalizeStatus(status: unknown) {
  const value = typeof status === 'string' ? status.toLowerCase() : 'pending';
  return VALID_STATUSES.has(value) ? value : 'pending';
}

function parseDueDate(dueDate: unknown) {
  if (!dueDate || typeof dueDate !== 'string') return null;
  const parsed = new Date(dueDate);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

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
  receiver: { name: string; employeeId: string };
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
    receiverName: reminder.receiver.name,
    receiverEmployeeId: reminder.receiver.employeeId,
  };
}

export async function GET(request: NextRequest) {
  try {
    const token = request.headers.get('Authorization')?.replace('Bearer ', '');
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload) return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    if (payload.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden. Admin access required.' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const limit = Math.min(Math.max(parseInt(searchParams.get('limit') || '20'), 1), 100);
    const offset = Math.max(parseInt(searchParams.get('offset') || '0'), 0);

    const [reminders, total] = await Promise.all([
      db.reminder.findMany({
        where: { senderId: payload.userId },
        include: { receiver: { select: { name: true, employeeId: true } } },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
      }),
      db.reminder.count({ where: { senderId: payload.userId } }),
    ]);

    return NextResponse.json({
      reminders: reminders.map(toReminderResponse),
      pagination: {
        total,
        limit,
        offset,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Get reminder history error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const token = request.headers.get('Authorization')?.replace('Bearer ', '');
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload) return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    if (payload.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden. Admin access required.' }, { status: 403 });
    }

    const body = await request.json();
    const recipientUserId = body.recipientUserId || body.receiverId;
    const sendToAll = body.all === true || recipientUserId === 'all';
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const title = typeof body.title === 'string' && body.title.trim() ? body.title.trim() : 'Inspection Reminder';

    if (!message) {
      return NextResponse.json({ error: 'message is required' }, { status: 400 });
    }

    const emailEnabled = Boolean(body.emailEnabled);
    const smsEnabled = Boolean(body.smsEnabled);
    const appNotificationEnabled = body.appNotificationEnabled !== false;

    const recipients = sendToAll
      ? await db.user.findMany({
          where: { role: 'CLI', isActive: true },
          select: { id: true, name: true, employeeId: true, phone: true, email: true },
        })
      : await db.user.findMany({
          where: { id: recipientUserId, role: 'CLI', isActive: true },
          select: { id: true, name: true, employeeId: true, phone: true, email: true },
        });

    if (recipients.length === 0) {
      return NextResponse.json({ error: 'No active CLI recipients found' }, { status: 404 });
    }

    const reminderData = recipients.map((recipient) => ({
      senderId: payload.userId,
      recipientUserId: recipient.id,
      title,
      message,
      reportType: typeof body.reportType === 'string' && body.reportType.trim() ? body.reportType.trim() : null,
      dueDate: parseDueDate(body.dueDate),
      priority: normalizePriority(body.priority),
      status: normalizeStatus(body.status),
      emailEnabled,
      smsEnabled,
      appNotificationEnabled,
    }));

    await db.reminder.createMany({ data: reminderData });

    // Trigger SMS and Email dispatchers asynchronously
    const { sendEmailNotification, sendSMSNotification } = await import('@/lib/notifications');
    recipients.forEach((recipient) => {
      if (emailEnabled && recipient.email) {
        sendEmailNotification({
          to: recipient.email,
          subject: title,
          text: `Dear ${recipient.name},\n\n${message}\n\nRegards,\nRailway CLI Monitoring System`,
        }).catch((err) => console.error('Email dispatch error:', err));
      }
      if (smsEnabled && recipient.phone) {
        sendSMSNotification({
          to: recipient.phone,
          message: `[CLI Monitoring] ${title}: ${message}`,
        }).catch((err) => console.error('SMS dispatch error:', err));
      }
    });

    const createdReminders = await db.reminder.findMany({
      where: {
        senderId: payload.userId,
        recipientUserId: { in: recipients.map((recipient) => recipient.id) },
        message,
      },
      include: { receiver: { select: { name: true, employeeId: true } } },
      orderBy: { createdAt: 'desc' },
      take: recipients.length,
    });

    return NextResponse.json({
      success: true,
      count: createdReminders.length,
      reminders: createdReminders.map(toReminderResponse),
    });
  } catch (error) {
    console.error('Create in-app reminder error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
