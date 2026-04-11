import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { db } from '@/lib/db';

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

    const body = await request.json();
    const { receiverId, message } = body;

    if (!receiverId || !message || !message.trim()) {
      return NextResponse.json({ error: 'Receiver ID and message are required' }, { status: 400 });
    }

    // Verify receiver exists
    const receiver = await db.user.findUnique({
      where: { id: receiverId },
      select: { id: true, role: true },
    });

    if (!receiver) {
      return NextResponse.json({ error: 'Receiver not found' }, { status: 404 });
    }

    // Only admin can send to CLI, or CLI can send to admin
    if (payload.role === 'CLI' && receiver.role !== 'ADMIN') {
      return NextResponse.json({ error: 'CLI users can only message admin' }, { status: 403 });
    }
    if (payload.role === 'ADMIN' && receiver.role === 'ADMIN') {
      return NextResponse.json({ error: 'Cannot message another admin' }, { status: 403 });
    }

    const directMessage = await db.directMessage.create({
      data: {
        senderId: payload.userId,
        receiverId,
        message: message.trim(),
      },
      include: {
        sender: { select: { name: true } },
        receiver: { select: { name: true } },
      },
    });

    return NextResponse.json({ message: directMessage }, { status: 201 });
  } catch (error) {
    console.error('Send message error:', error);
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
    if (!payload) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const unread = searchParams.get('unread');
    const userId = searchParams.get('userId');

    // Unread count
    if (unread === 'true') {
      const count = await db.directMessage.count({
        where: { receiverId: payload.userId, isRead: false },
      });
      return NextResponse.json({ count });
    }

    // Conversation with specific user
    if (userId) {
      let otherUserId = userId;

      // For CLI users, "admin" means they want messages from any admin user
      if (userId === 'admin' && payload.role === 'CLI') {
        // Get all admin users
        const admins = await db.user.findMany({
          where: { role: 'ADMIN' },
          select: { id: true },
        });
        const adminIds = admins.map((a) => a.id);

        const messages = await db.directMessage.findMany({
          where: {
            OR: [
              { senderId: { in: adminIds }, receiverId: payload.userId },
              { senderId: payload.userId, receiverId: { in: adminIds } },
            ],
          },
          include: {
            sender: { select: { name: true } },
          },
          orderBy: { createdAt: 'asc' },
          take: 100,
        });

        return NextResponse.json({ messages });
      }

      const messages = await db.directMessage.findMany({
        where: {
          OR: [
            { senderId: otherUserId, receiverId: payload.userId },
            { senderId: payload.userId, receiverId: otherUserId },
          ],
        },
        include: {
          sender: { select: { name: true } },
        },
        orderBy: { createdAt: 'asc' },
        take: 100,
      });

      return NextResponse.json({ messages });
    }

    return NextResponse.json({ error: 'Missing userId or unread parameter' }, { status: 400 });
  } catch (error) {
    console.error('Get messages error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const token = request.headers.get('Authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const body = await request.json();
    const { userId } = body;

    if (!userId) {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 });
    }

    // Mark all messages from this user as read
    if (userId === 'admin' && payload.role === 'CLI') {
      const admins = await db.user.findMany({
        where: { role: 'ADMIN' },
        select: { id: true },
      });
      const adminIds = admins.map((a) => a.id);

      await db.directMessage.updateMany({
        where: { senderId: { in: adminIds }, receiverId: payload.userId, isRead: false },
        data: { isRead: true },
      });
    } else {
      await db.directMessage.updateMany({
        where: { senderId: userId, receiverId: payload.userId, isRead: false },
        data: { isRead: true },
      });
    }

    return NextResponse.json({ message: 'Messages marked as read' });
  } catch (error) {
    console.error('Mark messages as read error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
