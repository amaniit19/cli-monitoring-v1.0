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

    // Get all foot plate reports grouped by section
    const reports = await db.footPlateReport.findMany({
      select: {
        section: true,
        userId: true,
        signalCheck: true,
        createdAt: true,
      },
    });

    // Group by section
    const sectionMap = new Map<string, {
      section: string;
      totalReports: number;
      userIds: Set<string>;
      lastReportDate: string;
    }>();

    for (const r of reports) {
      const sec = r.section || 'Unknown';
      if (!sectionMap.has(sec)) {
        sectionMap.set(sec, {
          section: sec,
          totalReports: 0,
          userIds: new Set(),
          lastReportDate: r.createdAt.toISOString(),
        });
      }
      const entry = sectionMap.get(sec)!;
      entry.totalReports++;
      entry.userIds.add(r.userId);
      if (new Date(r.createdAt) > new Date(entry.lastReportDate)) {
        entry.lastReportDate = r.createdAt.toISOString();
      }
    }

    // Calculate average compliance score per section using ambush reports per user
    const sections = await Promise.all(
      Array.from(sectionMap.values()).map(async (entry) => {
        // Get all users who reported in this section
        const userIds = Array.from(entry.userIds);
        
        // Get ambush reports for those users to calculate compliance
        const ambushReports = await db.ambushReport.findMany({
          where: { userId: { in: userIds } },
        });

        let avgCompliance = 0;
        if (ambushReports.length > 0) {
          const totalScore = ambushReports.reduce((sum, r) => {
            const checks = [
              r.cug, r.ba, r.callOut, r.whistlingCheck, r.speedCheck,
              r.securingLoad, r.shunting, r.automaticSignal, r.unauthorizedPerson,
              r.rsValveHandling, r.bagPacking, r.runningRoomInspection, r.cvvrs,
            ];
            const checkedCount = checks.filter(Boolean).length;
            const totalChecks = checks.length;
            let score = totalChecks > 0 ? Math.round((checkedCount / totalChecks) * 100) : 0;
            if (!r.cug) score -= 5;
            if (!r.ba) score -= 5;
            if (!r.speedCheck) score -= 5;
            if (r.overspeed) score -= 20;
            return sum + Math.max(0, score);
          }, 0);
          avgCompliance = Math.round(totalScore / ambushReports.length);
        }

        return {
          section: entry.section,
          totalReports: entry.totalReports,
          activeCLIs: userIds.length,
          avgCompliance,
          lastReportDate: entry.lastReportDate,
        };
      })
    );

    // Sort by total reports descending
    sections.sort((a, b) => b.totalReports - a.totalReports);

    return NextResponse.json(sections);
  } catch (error) {
    console.error('Section summary error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
