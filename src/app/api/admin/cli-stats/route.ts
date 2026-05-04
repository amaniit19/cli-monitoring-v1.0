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

    // Get all CLI users
    const users = await db.user.findMany({
      where: { role: 'CLI' },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        employeeId: true,
        hq: true,
        phone: true,
        isActive: true,
      },
    });

    const now = new Date();
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Fetch all reports for these users in parallel
    const allFootPlateReports = await db.footPlateReport.findMany({
      select: {
        userId: true,
        dayNight: true,
        signalCheck: true,
        createdAt: true,
      },
    });

    const allAmbushReports = await db.ambushReport.findMany({
      select: {
        userId: true,
        cug: true,
        ba: true,
        callOut: true,
        whistlingCheck: true,
        speedCheck: true,
        securingLoad: true,
        shunting: true,
        automaticSignal: true,
        unauthorizedPerson: true,
        rsValveHandling: true,
        bagPacking: true,
        runningRoomInspection: true,
        cvvrs: true,
        overspeed: true,
        createdAt: true,
      },
    });

    const cliStats = await Promise.all(
      users.map(async (u) => {
        // Foot plate reports for this user
        const fpReports = allFootPlateReports.filter((r) => r.userId === u.id);
        const footPlateCount = fpReports.length;
        const dayShiftCount = fpReports.filter((r) => r.dayNight === 'day').length;
        const nightShiftCount = fpReports.filter((r) => r.dayNight === 'night').length;
        const weeHoursCount = fpReports.filter((r) => r.dayNight === 'wee_hours').length;

        // Ambush reports for this user
        const amReports = allAmbushReports.filter((r) => r.userId === u.id);
        const ambushCount = amReports.length;

        // Total reports
        const totalReports = footPlateCount + ambushCount;

        // Average compliance score (for ambush reports)
        let averageComplianceScore = 0;
        if (amReports.length > 0) {
          const totalScore = amReports.reduce((sum, r) => {
            const checks = [
              r.cug, r.ba, r.callOut, r.whistlingCheck, r.speedCheck,
              r.securingLoad, r.shunting, r.automaticSignal, r.unauthorizedPerson,
              r.rsValveHandling, r.bagPacking, r.runningRoomInspection, r.cvvrs,
            ];
            const checkedCount = checks.filter(Boolean).length;
            const totalChecks = checks.length;
            let score = totalChecks > 0 ? Math.round((checkedCount / totalChecks) * 100) : 0;
            // Penalties: -5 for each unchecked critical item (CUG, BA, Speed Check), -20 for overspeed
            if (!r.cug) score -= 5;
            if (!r.ba) score -= 5;
            if (!r.speedCheck) score -= 5;
            if (r.overspeed) score -= 20;
            return sum + Math.max(0, score);
          }, 0);
          averageComplianceScore = Math.round(totalScore / amReports.length);
        }

        // Last report date (most recent of all reports)
        const allDates = [
          ...fpReports.map((r) => new Date(r.createdAt).getTime()),
          ...amReports.map((r) => new Date(r.createdAt).getTime()),
        ];
        const lastReportDate = allDates.length > 0 ? new Date(Math.max(...allDates)).toISOString() : null;

        // This month count (reports created in current calendar month)
        const thisMonthCount = [
          ...fpReports.filter((r) => new Date(r.createdAt) >= currentMonthStart),
          ...amReports.filter((r) => new Date(r.createdAt) >= currentMonthStart),
        ].length;

        // Abnormal count: signalCheck='abnormal' in footplate OR overspeed=true in ambush
        const abnormalCount = [
          ...fpReports.filter((r) => r.signalCheck === 'abnormal'),
          ...amReports.filter((r) => r.overspeed),
        ].length;

        return {
          userId: u.id,
          name: u.name,
          employeeId: u.employeeId,
          hq: u.hq,
          phone: u.phone,
          isActive: u.isActive,
          footPlateCount,
          ambushCount,
          totalReports,
          dayShiftCount,
          nightShiftCount,
          weeHoursCount,
          averageComplianceScore,
          lastReportDate,
          thisMonthCount,
          abnormalCount,
        };
      })
    );

    return NextResponse.json(cliStats);
  } catch (error) {
    console.error('CLI stats error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
