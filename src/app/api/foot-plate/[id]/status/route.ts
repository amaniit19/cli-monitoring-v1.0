import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { db } from '@/lib/db';
import { logAudit, AuditActions } from '@/lib/audit-log';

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
    const { status } = body;

    const validStatuses = ['submitted', 'reviewed', 'flagged'];
    if (!status || !validStatuses.includes(status)) {
      return NextResponse.json({ error: 'Invalid status. Must be submitted, reviewed, or flagged.' }, { status: 400 });
    }

    const report = await db.footPlateReport.findUnique({
      where: { id },
    });

    if (!report) {
      return NextResponse.json({ error: 'Report not found' }, { status: 404 });
    }

    await db.footPlateReport.update({
      where: { id },
      data: { status },
    });

    logAudit({ userId: payload.userId, action: AuditActions.UPDATE_FOOT_PLATE_STATUS, resource: 'FootPlateReport', resourceId: id, details: { newStatus: status } });

    return NextResponse.json({ message: 'Report status updated', status });
  } catch (error) {
    console.error('Update foot plate report status error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
