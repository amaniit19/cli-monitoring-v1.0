import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { db } from '@/lib/db';
import { logAudit, AuditActions } from '@/lib/audit-log';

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
      date, lpName, alpName, cug, ba, callOut, whistlingCheck, speedCheck,
      securingLoad, shunting, automaticSignal, unauthorizedPerson,
      rsValveHandling, bagPacking, runningRoomInspection, cvvrs,
      whitelistingCurvature, whitelistingLCGate, spmAnalysis, lobbyInspection,
      overspeed, remarks,
    } = body;

    if (!date) {
      return NextResponse.json({ error: 'Date is required' }, { status: 400 });
    }
    if (!lpName || !lpName.trim() || !alpName || !alpName.trim()) {
      return NextResponse.json({ error: 'LP Name and ALP Name are required' }, { status: 400 });
    }

    const crewName = `${lpName.trim()} / ${alpName.trim()}`;

    const report = await db.ambushReport.create({
      data: {
        userId: payload.userId,
        date: new Date(date),
        crewName,
        lpName: lpName.trim(),
        alpName: alpName.trim(),
        cug: cug || false,
        ba: ba || false,
        callOut: callOut || false,
        whistlingCheck: whistlingCheck || false,
        speedCheck: speedCheck || false,
        securingLoad: securingLoad || false,
        shunting: shunting || false,
        automaticSignal: automaticSignal || false,
        unauthorizedPerson: unauthorizedPerson || false,
        rsValveHandling: rsValveHandling || false,
        bagPacking: bagPacking || false,
        runningRoomInspection: runningRoomInspection || false,
        cvvrs: cvvrs || false,
        whitelistingCurvature: whitelistingCurvature || false,
        whitelistingLCGate: whitelistingLCGate || false,
        spmAnalysis: spmAnalysis || false,
        lobbyInspection: lobbyInspection || false,
        overspeed: overspeed || false,
        remarks: remarks || '',
      },
    });

    logAudit({ userId: payload.userId, action: AuditActions.CREATE_AMBUSH, resource: 'AmbushReport', resourceId: report.id });

    // Check for abnormalities
    const abnormalities: string[] = [];
    if (overspeed) abnormalities.push('Overspeed detected');
    if (!cug) abnormalities.push('CUG not operational');
    if (!ba) abnormalities.push('BA not available');
    if (unauthorizedPerson) abnormalities.push('Unauthorized person found');
    if (!automaticSignal) abnormalities.push('Automatic signal issue');

    return NextResponse.json({
      report,
      abnormalities: abnormalities.length > 0 ? abnormalities : ['No abnormalities detected'],
    }, { status: 201 });
  } catch (error) {
    console.error('Ambush report error:', error);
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
      where.date = {};
      if (startDate) (where.date as Record<string, unknown>).gte = new Date(startDate);
      if (endDate) (where.date as Record<string, unknown>).lte = new Date(endDate);
    }
    if (search && search.trim()) {
      const q = search.trim();
      where.OR = [
        { remarks: { contains: q, mode: 'insensitive' } },
        { lpName: { contains: q, mode: 'insensitive' } },
        { alpName: { contains: q, mode: 'insensitive' } },
        { crewName: { contains: q, mode: 'insensitive' } },
      ];
    }

    const [reports, total] = await Promise.all([
      db.ambushReport.findMany({
        where,
        include: { user: { select: { name: true, employeeId: true, hq: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.ambushReport.count({ where }),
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
    console.error('Get ambush reports error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
