import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { db } from '@/lib/db';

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
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();
    const { status, notes, outcome } = body;

    const updateData: Record<string, unknown> = {};
    if (status && ['submitted', 'reviewed', 'flagged'].includes(status)) {
      updateData.status = status;
    }
    if (outcome && ['satisfactory', 'unsatisfactory', 'in_progress', 'escalated'].includes(outcome)) {
      updateData.outcome = outcome;
    }
    if (notes !== undefined) {
      updateData.notes = notes;
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: 'No valid fields to update' }, { status: 400 });
    }

    const report = await db.counselingReport.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({ report });
  } catch (error) {
    console.error('Update counseling report status error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
