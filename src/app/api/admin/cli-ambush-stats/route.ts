import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { db } from '@/lib/db';

// Monthly targets per checklist item
const MONTHLY_TARGETS = {
  baCheck: { label: 'BA Check', target: 50 },
  cugCheck: { label: 'CUG Check', target: 100 },
  whitelistingCurvature: { label: 'Whitelisting Check at Curvature', target: 10 },
  whitelistingLCGate: { label: 'Whitelisting Check at L/C Gate', target: 10 },
  automaticSection: { label: 'Automatic Section', target: 3 },
  rsValveDemonstration: { label: 'RS Valve Demonstration', target: 20 },
  speedGunCheck: { label: 'Speed Check by Speed Gun', target: 80 },
  shuntingMonitoring: { label: 'Shunting Monitoring', target: 15 },
  securingLoad: { label: 'Securing of Load', target: 10 },
  spmAnalysis: { label: 'SPM Analysis', target: 30 },
  cvvrs: { label: 'CVVRS', target: 2 },
  unauthorizedPersonCam: { label: 'Unauthorised Person in Cam', target: 30 },
  bagPacking: { label: 'Bag Packing', target: 30 },
  lobbyInspection: { label: 'Lobby Inspection', target: 2 },
  runningRoomInspection: { label: 'Running/Room Inspection', target: 2 },
} as const;

type ChecklistKey = keyof typeof MONTHLY_TARGETS;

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

    // Get current month start
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    // Get all active CLI users
    const users = await db.user.findMany({
      where: { role: 'CLI', isActive: true },
      orderBy: { name: 'asc' },
    });

    // Get all ambush reports for this month
    const ambushReports = await db.ambushReport.findMany({
      where: { date: { gte: monthStart } },
      include: { user: { select: { id: true, name: true, employeeId: true } } },
    });

    // Build per-CLI stats
    const cliAmbushStats = await Promise.all(
      users.map(async (u) => {
        const userReports = ambushReports.filter((r) => r.userId === u.id);

        // Count each checklist item for this CLI
        const checklistCounts: Record<string, { achieved: number; target: number; label: string }> = {};
        const checklistKeys = Object.keys(MONTHLY_TARGETS) as ChecklistKey[];

        for (const key of checklistKeys) {
          const achieved = userReports.filter((r) => r[key] === true).length;
          checklistCounts[key] = {
            achieved,
            target: MONTHLY_TARGETS[key].target,
            label: MONTHLY_TARGETS[key].label,
          };
        }

        // Calculate total achieved and total target
        const totalAchieved = Object.values(checklistCounts).reduce((sum, c) => sum + c.achieved, 0);
        const totalTarget = Object.values(checklistCounts).reduce((sum, c) => sum + c.target, 0);
        const overallPercentage = totalTarget > 0 ? Math.round((totalAchieved / totalTarget) * 100) : 0;

        return {
          userId: u.id,
          name: u.name,
          employeeId: u.employeeId,
          hq: u.hq,
          totalReports: userReports.length,
          totalChecklistAchieved: totalAchieved,
          totalChecklistTarget: totalTarget,
          overallPercentage,
          checklistCounts,
        };
      })
    );

    return NextResponse.json({
      cliAmbushStats,
      monthlyTargets: MONTHLY_TARGETS,
      month: now.toLocaleString('default', { month: 'long', year: 'numeric' }),
    });
  } catch (error) {
    console.error('CLI ambush stats error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
