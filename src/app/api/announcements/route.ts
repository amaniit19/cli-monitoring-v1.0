import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';

const announcements = [
  { id: '1', title: 'Safety Awareness Week', message: 'All CLIs are reminded to follow safety protocols during inspections. Special focus on speed compliance this week.', priority: 'high', createdAt: new Date(Date.now() - 2 * 86400000).toISOString() },
  { id: '2', title: 'Monthly Report Deadline', message: 'Please ensure all pending foot plate and ambush reports are submitted by the 25th of this month.', priority: 'medium', createdAt: new Date(Date.now() - 5 * 86400000).toISOString() },
  { id: '3', title: 'New Inspection Guidelines', message: 'Updated ambush inspection checklist now includes CVVRS verification. All CLIs must follow the new checklist effective immediately.', priority: 'low', createdAt: new Date(Date.now() - 8 * 86400000).toISOString() },
];

export async function GET() {
  return NextResponse.json({ announcements });
}

export async function POST(request: NextRequest) {
  try {
    const token = request.headers.get('Authorization')?.replace('Bearer ', '');
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload || payload.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const body = await request.json();
    const { title, message, priority } = body;

    if (!title || !message) {
      return NextResponse.json({ error: 'Title and message are required' }, { status: 400 });
    }

    const newAnnouncement = {
      id: String(Date.now()),
      title,
      message,
      priority: priority || 'medium',
      createdAt: new Date().toISOString(),
    };

    announcements.push(newAnnouncement);

    return NextResponse.json({ announcement: newAnnouncement }, { status: 201 });
  } catch (error) {
    console.error('Announcement create error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
