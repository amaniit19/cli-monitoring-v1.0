import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { db } from '@/lib/db';

// Admin notes endpoint for reports

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const { id } = await params;
    const body = await request.json();
    const { notes, reportType } = body;

    if (typeof notes !== 'string') {
      return NextResponse.json({ error: 'Notes must be a string' }, { status: 400 });
    }

    const tableName = reportType === 'ambush' ? 'AmbushReport' : 'FootPlateReport';
    const notesValue = notes.trim() || null;

    // Check report exists using raw query
    const report = await db.$queryRawUnsafe(`SELECT id FROM "${tableName}" WHERE id = ?`, id) as Array<{ id: string }>;
    if (!report || report.length === 0) {
      return NextResponse.json({ error: 'Report not found' }, { status: 404 });
    }

    // Update notes using raw query
    await db.$executeRawUnsafe(`UPDATE "${tableName}" SET "notes" = ?, "updatedAt" = datetime('now') WHERE id = ?`, notesValue, id);

    return NextResponse.json({ message: 'Notes updated successfully' });
  } catch (error) {
    console.error('Update report notes error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
