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
      return NextResponse.json({ error: 'Invalid or expired token' }, { status: 401 });
    }

    const isAdmin = payload.role === 'ADMIN';

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const [footPlateReports, ambushReports] = await Promise.all([
      db.footPlateReport.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        where: {
          ...(isAdmin ? {} : { userId: payload.userId }),
          createdAt: { gte: sevenDaysAgo },
        },
        select: {
          id: true,
          createdAt: true,
          reportingTime: true,
          crewName: true,
          lpName: true,
          alpName: true,
          trainNo: true,
          section: true,
          dayNight: true,
          signalCheck: true,
          userId: true,
          user: { select: { name: true, employeeId: true } },
        },
      }),
      db.ambushReport.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        where: {
          ...(isAdmin ? {} : { userId: payload.userId }),
          createdAt: { gte: sevenDaysAgo },
        },
        select: {
          id: true,
          createdAt: true,
          date: true,
          overspeed: true,
          cug: true,
          ba: true,
          remarks: true,
          userId: true,
          user: { select: { name: true, employeeId: true } },
        },
      }),
    ]);

    const activities = [
      ...footPlateReports.map((r) => {
        // Determine severity: urgent if abnormal signal, abnormal if other issues, normal otherwise
        let severity: 'normal' | 'abnormal' | 'urgent' = 'normal';
        if (r.signalCheck === 'abnormal') {
          severity = 'urgent';
        } else if (r.signalCheck === 'not_checked') {
          severity = 'abnormal';
        }
        return {
          id: r.id,
          type: 'footplate' as const,
          title: `Foot Plate: ${r.trainNo}`,
          subtitle: `${r.section} • ${r.lpName || r.alpName || r.crewName}${r.signalCheck === 'abnormal' ? ' • ⚠ Signal Abnormal!' : ''}`,
          timestamp: r.createdAt.toISOString(),
          meta: { dayNight: r.dayNight, signalCheck: r.signalCheck },
          userName: r.user?.name,
          severity,
        };
      }),
      ...ambushReports.map((r) => {
        const passCount = [r.cug, r.ba, r.callOut, r.whistlingCheck, r.speedCheck, r.securingLoad, r.shunting, r.automaticSignal, r.rsValveHandling, r.bagPacking, r.runningRoomInspection, r.cvvrs].filter(Boolean).length;
        // Determine severity: urgent if overspeed, abnormal if low pass count, normal otherwise
        let severity: 'normal' | 'abnormal' | 'urgent' = 'normal';
        if (r.overspeed) {
          severity = 'urgent';
        } else if (passCount < 8) {
          severity = 'abnormal';
        }
        return {
          id: r.id,
          type: 'ambush' as const,
          title: `Ambush Inspection`,
          subtitle: `${passCount}/12 checks passed${r.overspeed ? ' • Overspeed!' : ''}`,
          timestamp: r.createdAt.toISOString(),
          meta: { passCount, overspeed: r.overspeed },
          userName: r.user?.name,
          severity,
        };
      }),
    ];

    activities.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    return NextResponse.json({ activities: activities.slice(0, 10) });
  } catch (error) {
    console.error('Recent activity error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
