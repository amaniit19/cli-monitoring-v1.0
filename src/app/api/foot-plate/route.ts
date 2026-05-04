import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { db } from '@/lib/db';
import { logAudit, AuditActions } from '@/lib/audit-log';

function calculateDayNight(date: Date): string {
  const hour = date.getHours();
  if (hour >= 6 && hour < 18) return 'day';
  if (hour >= 18 && hour < 22) return 'night';
  return 'wee_hours';
}

function calculateAvailableTime(fromTime: Date, toTime: Date): string {
  const diffMs = new Date(toTime).getTime() - new Date(fromTime).getTime();
  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
  return `${hours}h ${minutes}m`;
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

    const body = await request.json();
    const {
      reportingTime, lpName, alpName, nominatedType, gradation,
      trainType, trainNo, locoNo, section, fromStation, toStation,
      fromTime, toTime, signalCheck,
    } = body;

    if (!reportingTime || !lpName || !alpName || !trainNo || !locoNo || !section || !fromStation || !toStation || !fromTime) {
      return NextResponse.json({ error: 'All required fields must be provided' }, { status: 400 });
    }

    const crewName = `${lpName.trim()} / ${alpName.trim()}`;

    const reportingDate = new Date(reportingTime);
    const fromDate = new Date(fromTime);
    const toDate = toTime ? new Date(toTime) : null;

    const availableTime = toDate ? calculateAvailableTime(fromDate, toDate) : null;
    const dayNight = calculateDayNight(reportingDate);

    const report = await db.footPlateReport.create({
      data: {
        userId: payload.userId,
        reportingTime: reportingDate,
        crewName,
        lpName: lpName.trim(),
        alpName: alpName.trim(),
        nominatedType: nominatedType || 'nominated',
        gradation: gradation || '',
        trainType: trainType || 'goods',
        trainNo,
        locoNo,
        section,
        fromStation,
        toStation,
        fromTime: fromDate,
        toTime: toDate,
        signalCheck: signalCheck || 'normal',
        availableTime,
        dayNight,
      },
    });

    logAudit({ userId: payload.userId, action: AuditActions.CREATE_FOOT_PLATE, resource: 'FootPlateReport', resourceId: report.id });

    return NextResponse.json({ report }, { status: 201 });
  } catch (error) {
    console.error('Foot plate report error:', error);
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
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const userId = searchParams.get('userId');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const search = searchParams.get('search');

    const where: Record<string, unknown> = {};
    if (userId) where.userId = userId;
    if (startDate || endDate) {
      where.reportingTime = {};
      if (startDate) (where.reportingTime as Record<string, unknown>).gte = new Date(startDate);
      if (endDate) (where.reportingTime as Record<string, unknown>).lte = new Date(endDate);
    }
    if (search && search.trim()) {
      const q = search.trim();
      where.OR = [
        { lpName: { contains: q, mode: 'insensitive' } },
        { alpName: { contains: q, mode: 'insensitive' } },
        { crewName: { contains: q, mode: 'insensitive' }},
        { trainNo: { contains: q, mode: 'insensitive' } },
        { section: { contains: q, mode: 'insensitive' } },
        { locoNo: { contains: q, mode: 'insensitive' } },
        { fromStation: { contains: q, mode: 'insensitive' } },
        { toStation: { contains: q, mode: 'insensitive' } },
      ];
    }

    const [reports, total] = await Promise.all([
      db.footPlateReport.findMany({
        where,
        include: { user: { select: { name: true, employeeId: true, hq: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.footPlateReport.count({ where }),
    ]);

    return NextResponse.json({
      reports,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Get foot plate reports error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
