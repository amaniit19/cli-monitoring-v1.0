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

    if (payload.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden. Admin access required.' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const limit = Math.min(Math.max(parseInt(searchParams.get('limit') || '20'), 1), 100);
    const offset = Math.max(parseInt(searchParams.get('offset') || '0'), 0);

    const reminders = await db.reminder.findMany({
      where: { senderId: payload.userId },
      include: {
        receiver: {
          select: { name: true, employeeId: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
    });

    const total = await db.reminder.count({
      where: { senderId: payload.userId },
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
        receiverName: r.receiver.name,
        receiverEmployeeId: r.receiver.employeeId,
      })),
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
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    if (payload.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden. Admin access required.' }, { status: 403 });
    }

    const body = await request.json();
    const { receiverId, message, method = 'all' } = body;

    if (!receiverId || !message) {
      return NextResponse.json({ error: 'receiverId and message are required' }, { status: 400 });
    }

    // Verify receiver exists and is a CLI user
    const receiver = await db.user.findUnique({
      where: { id: receiverId },
      select: { id: true, name: true, employeeId: true, phone: true, email: true, role: true },
    });

    if (!receiver || receiver.role !== 'CLI') {
      return NextResponse.json({ error: 'CLI user not found' }, { status: 404 });
    }

    const validMethods = ['all', 'sms', 'email', 'inapp'];
    const selectedMethod = validMethods.includes(method) ? method : 'all';

    // Determine delivery channels
    const sendSms = selectedMethod === 'all' || selectedMethod === 'sms';
    const sendEmail = selectedMethod === 'all' || selectedMethod === 'email';
    const sendInApp = selectedMethod === 'all' || selectedMethod === 'inapp';

    // Create the reminder record in the database
    const reminder = await db.reminder.create({
      data: {
        senderId: payload.userId,
        receiverId,
        message,
        method: selectedMethod,
        status: 'sent',
        sentViaSms: sendSms && !!receiver.phone,
        sentViaEmail: sendEmail && !!receiver.email,
        sentViaInApp: sendInApp,
      },
    });

    // Also create a DirectMessage for in-app notification
    if (sendInApp) {
      await db.directMessage.create({
        data: {
          senderId: payload.userId,
          receiverId,
          message: `[Reminder] ${message}`,
          isRead: false,
        },
      });
    }

    // SMS delivery simulation - in production, integrate with Twilio/MSG91
    let smsResult = null;
    if (sendSms && receiver.phone) {
      // In production: await twilioClient.messages.create({...})
      // For now, we log and mark as sent
      console.log(`[SMS SENT] To: ${receiver.phone}, Message: ${message}`);
      smsResult = {
        to: receiver.phone,
        masked: receiver.phone.length > 4
          ? `*******${receiver.phone.slice(-4)}`
          : receiver.phone,
        status: 'sent',
        provider: 'simulated',
      };
    }

    // Email delivery simulation - in production, integrate with Resend/SendGrid
    let emailResult = null;
    if (sendEmail && receiver.email) {
      // In production: await resend.emails.send({...})
      // For now, we log and mark as sent
      console.log(`[EMAIL SENT] To: ${receiver.email}, Message: ${message}`);
      emailResult = {
        to: receiver.email,
        status: 'sent',
        provider: 'simulated',
      };
    }

    return NextResponse.json({
      success: true,
      reminder: {
        id: reminder.id,
        receiverName: receiver.name,
        receiverEmployeeId: receiver.employeeId,
        message,
        method: selectedMethod,
        createdAt: reminder.createdAt,
      },
      delivery: {
        sms: smsResult,
        email: emailResult,
        inApp: sendInApp ? { status: 'sent' } : null,
      },
    });
  } catch (error) {
    console.error('Send reminder error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
