import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { db } from '@/lib/db';
import { logAudit, AuditActions } from '@/lib/audit-log';

export async function GET(request: NextRequest) {
  try {
    const token = request.headers.get('Authorization')?.replace('Bearer ', '');
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload) return NextResponse.json({ error: 'Invalid token' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') || 'all'; // 'footplate', 'ambush', 'all'
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const userId = searchParams.get('userId');

    const whereFP: Record<string, unknown> = {};
    const whereAm: Record<string, unknown> = {};

    if (payload.role === 'CLI') {
      whereFP.userId = payload.userId;
      whereAm.userId = payload.userId;
    }
    if (userId) {
      whereFP.userId = userId;
      whereAm.userId = userId;
    }
    if (startDate || endDate) {
      const dateFilterFP: Record<string, unknown> = {};
      const dateFilterAm: Record<string, unknown> = {};
      if (startDate) {
        dateFilterFP.gte = new Date(startDate);
        dateFilterAm.gte = new Date(startDate);
      }
      if (endDate) {
        dateFilterFP.lte = new Date(endDate);
        dateFilterAm.lte = new Date(endDate);
      }
      whereFP.reportingTime = dateFilterFP;
      whereAm.date = dateFilterAm;
    }

    const result: Record<string, unknown> = { generatedAt: new Date().toISOString(), period: { startDate, endDate } };

    if (type === 'footplate' || type === 'all') {
      result.footPlateReports = await db.footPlateReport.findMany({
        where: whereFP,
        include: { user: { select: { name: true, employeeId: true, hq: true } } },
        orderBy: { reportingTime: 'desc' },
      });
    }

    if (type === 'ambush' || type === 'all') {
      result.ambushReports = await db.ambushReport.findMany({
        where: whereAm,
        include: { user: { select: { name: true, employeeId: true, hq: true } } },
        orderBy: { date: 'desc' },
      });
    }

    logAudit({ userId: payload.userId, action: AuditActions.EXPORT_DATA, resource: 'Report', details: { format: 'csv', filters: { reportType: type, dateFrom: startDate, dateTo: endDate } } });

    return NextResponse.json(result);
  } catch (error) {
    console.error('Export error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
