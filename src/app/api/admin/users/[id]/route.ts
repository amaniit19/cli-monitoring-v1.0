import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { db } from '@/lib/db';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const token = request.headers.get('Authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload || payload.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const { id } = await params;

    const user = await db.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        employeeId: true,
        phone: true,
        role: true,
        hq: true,
        lpList: true,
        alpList: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Get report counts and recent reports in parallel
    const [footPlateCount, ambushCount, recentFootPlates, recentAmbushes] = await Promise.all([
      db.footPlateReport.count({ where: { userId: id } }),
      db.ambushReport.count({ where: { userId: id } }),
      db.footPlateReport.findMany({
        where: { userId: id },
        orderBy: { createdAt: 'desc' },
        take: 10,
        select: {
          id: true,
          reportingTime: true,
          crewName: true,
          lpName: true,
          alpName: true,
          trainType: true,
          trainNo: true,
          locoNo: true,
          section: true,
          fromStation: true,
          toStation: true,
          dayNight: true,
          signalCheck: true,
          availableTime: true,
          createdAt: true,
        },
      }),
      db.ambushReport.findMany({
        where: { userId: id },
        orderBy: { createdAt: 'desc' },
        take: 10,
        select: {
          id: true,
          date: true,
          cug: true,
          ba: true,
          callOut: true,
          whistlingCheck: true,
          speedCheck: true,
          securingLoad: true,
          shunting: true,
          automaticSignal: true,
          unauthorizedPerson: true,
          overspeed: true,
          remarks: true,
          createdAt: true,
        },
      }),
    ]);

    // Determine last activity date from the most recent report
    const allDates = [
      ...recentFootPlates.map((r) => new Date(r.createdAt).getTime()),
      ...recentAmbushes.map((r) => new Date(r.createdAt).getTime()),
    ];
    const lastActivity = allDates.length > 0 ? new Date(Math.max(...allDates)) : null;

    return NextResponse.json({
      user,
      stats: {
        footPlateCount,
        ambushCount,
        lastActivity,
      },
      recentFootPlates,
      recentAmbushes,
    });
  } catch (error) {
    console.error('Get admin user detail error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
