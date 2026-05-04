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

    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    const todayISO = new Date(today.getFullYear(), today.getMonth(), today.getDate()).toISOString();

    // Get today's reports
    const [newFootPlate, reviewedFootPlate, flaggedFootPlate] = await Promise.all([
      db.footPlateReport.count({
        where: { reportingTime: { gte: `${todayStr}T00:00:00.000Z` } },
      }),
      db.footPlateReport.count({
        where: {
          reportingTime: { gte: `${todayStr}T00:00:00.000Z` },
          status: 'reviewed',
        },
      }),
      db.footPlateReport.count({
        where: {
          reportingTime: { gte: `${todayStr}T00:00:00.000Z` },
          status: 'flagged',
        },
      }),
    ]);

    const [newAmbush, reviewedAmbush, flaggedAmbush] = await Promise.all([
      db.ambushReport.count({
        where: { date: { gte: todayISO } },
      }),
      db.ambushReport.count({
        where: { date: { gte: todayISO }, status: 'reviewed' },
      }),
      db.ambushReport.count({
        where: { date: { gte: todayISO }, status: 'flagged' },
      }),
    ]);

    const newReports = newFootPlate + newAmbush;
    const reviewedReports = reviewedFootPlate + reviewedAmbush;
    const flaggedReports = flaggedFootPlate + flaggedAmbush;

    // Total all-time reports
    const [totalFP, totalAM] = await Promise.all([
      db.footPlateReport.count(),
      db.ambushReport.count(),
    ]);
    const totalReports = totalFP + totalAM;

    // Top performers today
    const todayFPReports = await db.footPlateReport.findMany({
      where: { reportingTime: { gte: `${todayStr}T00:00:00.000Z` } },
      select: { userId: true },
    });

    const todayAMReports = await db.ambushReport.findMany({
      where: { date: { gte: todayISO } },
      select: { userId: true },
    });

    const userCounts: Record<string, number> = {};
    [...todayFPReports, ...todayAMReports].forEach((r) => {
      userCounts[r.userId] = (userCounts[r.userId] || 0) + 1;
    });

    const topUserIds = Object.entries(userCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 3)
      .map(([id]) => id);

    const topPerformers = await Promise.all(
      topUserIds.map(async (id) => {
        const user = await db.user.findUnique({
          where: { id },
          select: { name: true, employeeId: true },
        });
        return user
          ? { name: user.name, employeeId: user.employeeId, count: userCounts[id] }
          : null;
      })
    ).then((results) => results.filter(Boolean));

    // Gaps (users with no reports in last 7 days)
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const activeUsers = await db.user.findMany({
      where: { role: 'CLI', isActive: true },
      select: { id: true },
    });

    let gaps = 0;
    await Promise.all(
      activeUsers.map(async (u) => {
        const [fpCount, amCount] = await Promise.all([
          db.footPlateReport.count({
            where: { userId: u.id, reportingTime: { gte: sevenDaysAgo.toISOString() } },
          }),
          db.ambushReport.count({
            where: { userId: u.id, date: { gte: sevenDaysAgo.toISOString() } },
          }),
        ]);
        if (fpCount === 0 && amCount === 0) gaps++;
      })
    );

    // Generate text summary
    const dateLabel = today.toLocaleDateString('en-IN', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    const topNames = topPerformers.map((p) => p?.name).filter(Boolean).join(', ') || 'None';

    const summary = `Daily Summary for ${dateLabel}: ${newReports} new inspection reports submitted today (${newFootPlate} foot plate, ${newAmbush} ambush). ${reviewedReports} reports reviewed and ${flaggedReports} flagged for follow-up. Total system reports: ${totalReports}. Top performers today: ${topNames}. ${gaps > 0 ? `${gaps} CLI user${gaps > 1 ? 's' : ''} with no reports in the last 7 days — consider sending reminders.` : 'All CLI users have submitted reports in the past week.'}`;

    return NextResponse.json({
      date: todayStr,
      totalReports,
      newReports,
      reviewedReports,
      flaggedReports,
      topPerformers: topPerformers.filter(Boolean),
      gaps,
      summary,
    });
  } catch (error) {
    console.error('Daily summary error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
