import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { db } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const token = request.headers.get('Authorization')?.replace('Bearer ', '');
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const userId = payload.userId;

    // Total counts
    const [totalFootPlate, totalAmbush] = await Promise.all([
      db.footPlateReport.count({ where: { userId } }),
      db.ambushReport.count({ where: { userId } }),
    ]);

    // This month counts
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);

    const [thisMonthFootPlate, thisMonthAmbush] = await Promise.all([
      db.footPlateReport.count({
        where: {
          userId,
          reportingTime: { gte: monthStart, lt: monthEnd },
        },
      }),
      db.ambushReport.count({
        where: {
          userId,
          date: { gte: monthStart, lt: monthEnd },
        },
      }),
    ]);

    // This week counts (Monday to Sunday)
    const dayOfWeek = now.getDay();
    const mondayOffset = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - mondayOffset);
    weekStart.setHours(0, 0, 0, 0);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 7);

    const [thisWeekFootPlate, thisWeekAmbush] = await Promise.all([
      db.footPlateReport.count({
        where: {
          userId,
          reportingTime: { gte: weekStart, lt: weekEnd },
        },
      }),
      db.ambushReport.count({
        where: {
          userId,
          date: { gte: weekStart, lt: weekEnd },
        },
      }),
    ]);

    // Daily trend for last 30 days
    const trendStart = new Date(now);
    trendStart.setDate(now.getDate() - 29);
    trendStart.setHours(0, 0, 0, 0);
    trendStart.setDate(trendStart.getDate() + 1);

    const dailyTrend: Array<{ date: string; footPlate: number; ambush: number }> = [];

    for (let i = 0; i < 30; i++) {
      const dayStart = new Date(trendStart);
      dayStart.setDate(trendStart.getDate() + i);
      dayStart.setHours(0, 0, 0, 0);

      const dayEnd = new Date(dayStart);
      dayEnd.setDate(dayStart.getDate() + 1);

      const [dayFootPlate, dayAmbush] = await Promise.all([
        db.footPlateReport.count({
          where: {
            userId,
            reportingTime: { gte: dayStart, lt: dayEnd },
          },
        }),
        db.ambushReport.count({
          where: {
            userId,
            date: { gte: dayStart, lt: dayEnd },
          },
        }),
      ]);

      dailyTrend.push({
        date: dayStart.toISOString().split('T')[0],
        footPlate: dayFootPlate,
        ambush: dayAmbush,
      });
    }

    return NextResponse.json({
      totalFootPlate,
      totalAmbush,
      thisMonthFootPlate,
      thisMonthAmbush,
      thisWeekFootPlate,
      thisWeekAmbush,
      dailyTrend,
    });
  } catch (error) {
    console.error('User stats error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
