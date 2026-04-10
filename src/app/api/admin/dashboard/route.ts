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
    if (!payload || payload.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const period = searchParams.get('period') || 'month';

    const now = new Date();
    let startDate: Date;
    if (period === 'week') {
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (period === 'month') {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    } else {
      startDate = new Date(now.getFullYear(), 0, 1);
    }

    // Simple count queries instead of complex include with _count + where
    const users = await db.user.findMany({
      where: { role: 'CLI', isActive: true },
      orderBy: { name: 'asc' },
    });

    const cliPerformance = await Promise.all(
      users.map(async (u) => {
        const [footPlateCount, ambushCount] = await Promise.all([
          db.footPlateReport.count({ where: { userId: u.id, reportingTime: { gte: startDate } } }),
          db.ambushReport.count({ where: { userId: u.id, date: { gte: startDate } } }),
        ]);
        return {
          id: u.id,
          name: u.name,
          employeeId: u.employeeId,
          hq: u.hq,
          phone: u.phone,
          footPlateCount,
          ambushCount,
          totalReports: footPlateCount + ambushCount,
        };
      })
    );

    const [totalFootPlate, totalAmbush, footPlateReports, ambushReports] = await Promise.all([
      db.footPlateReport.count({ where: { reportingTime: { gte: startDate } } }),
      db.ambushReport.count({ where: { date: { gte: startDate } } }),
      db.footPlateReport.findMany({
        where: { reportingTime: { gte: startDate } },
        select: { reportingTime: true, dayNight: true },
      }),
      db.ambushReport.findMany({
        where: { date: { gte: startDate } },
      }),
    ]);

    const dayCount = footPlateReports.filter((r) => r.dayNight === 'day').length;
    const nightCount = footPlateReports.filter((r) => r.dayNight === 'night').length;
    const weeHoursCount = footPlateReports.filter((r) => r.dayNight === 'wee_hours').length;

    const sectionStats = await db.footPlateReport.groupBy({
      by: ['section'],
      where: { reportingTime: { gte: startDate } },
      _count: { id: true },
    });

    const ambushCheckStats = {
      total: ambushReports.length,
      cug: ambushReports.filter((r) => r.cug).length,
      ba: ambushReports.filter((r) => r.ba).length,
      callOut: ambushReports.filter((r) => r.callOut).length,
      whistling: ambushReports.filter((r) => r.whistlingCheck).length,
      speedCheck: ambushReports.filter((r) => r.speedCheck).length,
      securingLoad: ambushReports.filter((r) => r.securingLoad).length,
      shunting: ambushReports.filter((r) => r.shunting).length,
      autoSignal: ambushReports.filter((r) => r.automaticSignal).length,
      overspeed: ambushReports.filter((r) => r.overspeed).length,
      cvvrs: ambushReports.filter((r) => r.cvvrs).length,
    };

    const dailyStatsMap = new Map<string, { date: string; footPlate: number; ambush: number }>();
    footPlateReports.forEach((r) => {
      const dateStr = new Date(r.reportingTime).toISOString().split('T')[0];
      const existing = dailyStatsMap.get(dateStr) || { date: dateStr, footPlate: 0, ambush: 0 };
      existing.footPlate++;
      dailyStatsMap.set(dateStr, existing);
    });
    ambushReports.forEach((r) => {
      const dateStr = new Date(r.date).toISOString().split('T')[0];
      const existing = dailyStatsMap.get(dateStr) || { date: dateStr, footPlate: 0, ambush: 0 };
      existing.ambush++;
      dailyStatsMap.set(dateStr, existing);
    });
    const dailyStats = Array.from(dailyStatsMap.values()).sort((a, b) => a.date.localeCompare(b.date));

    const abnormalities = [
      ...ambushReports.filter((r) => r.overspeed).map((r) => ({ type: 'Overspeed', date: r.date })),
      ...ambushReports.filter((r) => r.unauthorizedPerson).map((r) => ({ type: 'Unauthorized Person', date: r.date })),
    ];

    return NextResponse.json({
      summary: {
        totalCLIs: users.length,
        totalFootPlate,
        totalAmbush,
        totalReports: totalFootPlate + totalAmbush,
        dayCount, nightCount, weeHoursCount,
      },
      cliPerformance,
      dailyStats,
      sectionStats: sectionStats.map((s) => ({ section: s.section, count: s._count.id })),
      ambushCheckStats,
      abnormalities,
    });
  } catch (error) {
    console.error('Admin dashboard error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
