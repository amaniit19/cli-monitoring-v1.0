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
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    if (payload.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden. Admin access required.' }, { status: 403 });
    }

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    // Get all CLI users created more than 7 days ago (skip brand new CLIs)
    const cliUsers = await db.user.findMany({
      where: { role: 'CLI', isActive: true, createdAt: { lt: sevenDaysAgo } },
      select: {
        id: true,
        name: true,
        employeeId: true,
        hq: true,
        phone: true,
        email: true,
        createdAt: true,
      },
    });

    const gaps: Array<{
      userId: string;
      name: string;
      employeeId: string;
      hq: string | null;
      phone: string;
      email: string | null;
      lastActivity: string | null;
      daysSinceActivity: number;
    }> = [];

    for (const cli of cliUsers) {
      // Find the most recent report from this CLI
      const latestFootPlate = await db.footPlateReport.findFirst({
        where: { userId: cli.id },
        orderBy: { createdAt: 'desc' },
        select: { createdAt: true },
      });

      const latestAmbush = await db.ambushReport.findFirst({
        where: { userId: cli.id },
        orderBy: { createdAt: 'desc' },
        select: { createdAt: true },
      });

      const latestActivity = [latestFootPlate?.createdAt, latestAmbush?.createdAt]
        .filter(Boolean)
        .sort((a, b) => new Date(b!).getTime() - new Date(a!).getTime())[0];

      if (!latestActivity || new Date(latestActivity) < sevenDaysAgo) {
        const daysSince = latestActivity
          ? Math.floor((Date.now() - new Date(latestActivity).getTime()) / (1000 * 60 * 60 * 24))
          : 999;

        gaps.push({
          userId: cli.id,
          name: cli.name,
          employeeId: cli.employeeId,
          hq: cli.hq,
          phone: cli.phone,
          email: cli.email,
          lastActivity: latestActivity?.toISOString() || null,
          daysSinceActivity: Math.min(daysSince, 999),
        });
      }
    }

    // Sort by days since activity (most inactive first)
    gaps.sort((a, b) => b.daysSinceActivity - a.daysSinceActivity);

    return NextResponse.json({ gaps });
  } catch (error) {
    console.error('Get inspection gaps error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
