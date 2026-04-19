import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { verifyToken } from '@/lib/auth';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: cliId } = await params;
    const token = request.headers.get('authorization')?.replace('Bearer ', '');
    if (!token) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload || payload.role !== 'ADMIN') {
      return Response.json({ error: 'Admin access required' }, { status: 403 });
    }

    // Fetch user info
    const user = await db.user.findUnique({
      where: { id: cliId },
      select: {
        id: true, name: true, employeeId: true, phone: true, hq: true,
        lpList: true, alpList: true, isActive: true, createdAt: true,
        role: true,
      },
    });

    if (!user || user.role === 'ADMIN') {
      return Response.json({ error: 'CLI user not found' }, { status: 404 });
    }

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    startOfWeek.setHours(0, 0, 0, 0);

    // Fetch all foot plate reports
    const fpReports = await db.footPlateReport.findMany({
      where: { userId: cliId },
      orderBy: { reportingTime: 'desc' },
    });

    // Fetch all ambush reports
    const amReports = await db.ambushReport.findMany({
      where: { userId: cliId },
      orderBy: { date: 'desc' },
    });

    // Monthly counts (this month vs last month)
    const fpThisMonth = fpReports.filter(r => r.reportingTime >= startOfMonth).length;
    const fpLastMonth = fpReports.filter(r => r.reportingTime >= startOfLastMonth && r.reportingTime < startOfMonth).length;
    const amThisMonth = amReports.filter(r => r.date >= startOfMonth).length;
    const amLastMonth = amReports.filter(r => r.date >= startOfLastMonth && r.date < startOfMonth).length;

    // This week counts
    const fpThisWeek = fpReports.filter(r => r.reportingTime >= startOfWeek).length;
    const amThisWeek = amReports.filter(r => r.date >= startOfWeek).length;

    // Shift distribution for foot plate reports
    const shiftDistribution = { day: 0, night: 0, wee_hours: 0 };
    fpReports.forEach(r => {
      const shift = r.dayNight || 'day';
      if (shift in shiftDistribution) shiftDistribution[shift]++;
    });

    // Signal check distribution
    const signalStats = { normal: 0, abnormal: 0, not_checked: 0 };
    fpReports.forEach(r => {
      const s = r.signalCheck || 'normal';
      if (s in signalStats) signalStats[s]++;
    });

    // Train type distribution
    const trainTypeStats = { goods: 0, pass: 0 };
    fpReports.forEach(r => {
      const t = r.trainType || 'goods';
      if (t in trainTypeStats) trainTypeStats[t]++;
    });

    // Section coverage (unique sections visited)
    const sections = [...new Set(fpReports.map(r => r.section).filter(Boolean))];
    const sectionCounts: Record<string, number> = {};
    fpReports.forEach(r => {
      if (r.section) sectionCounts[r.section] = (sectionCounts[r.section] || 0) + 1;
    });

    // Ambush compliance average score
    const ambushCheckNames = ['cug', 'ba', 'callOut', 'whistlingCheck', 'speedCheck', 'securingLoad', 'shunting', 'automaticSignal', 'rsValveHandling', 'bagPacking', 'runningRoomInspection', 'cvvrs'] as const;
    
    const ambushCheckPassRates: Record<string, { checked: number; total: number; passRate: number }> = {};
    ambushCheckNames.forEach(name => {
      const checked = amReports.filter(r => (r as Record<string, unknown>)[name] === true).length;
      ambushCheckPassRates[name] = {
        checked,
        total: amReports.length,
        passRate: amReports.length > 0 ? Math.round((checked / amReports.length) * 100) : 0,
      };
    });

    const overspeedCount = amReports.filter(r => r.overspeed).length;

    // Calculate average compliance score for ambush reports
    let totalAmbushScore = 0;
    amReports.forEach(r => {
      let checkedCount = 0;
      let penalty = 0;
      ambushCheckNames.forEach(key => {
        if ((r as Record<string, unknown>)[key]) checkedCount++;
      });
      ['cug', 'ba', 'speedCheck'].forEach(key => {
        if (!(r as Record<string, unknown>)[key]) penalty += 5;
      });
      if (r.overspeed) penalty += 20;
      let score = Math.round((checkedCount / ambushCheckNames.length) * 100) - penalty;
      score = Math.max(0, Math.min(100, score));
      totalAmbushScore += score;
    });
    const avgAmbushScore = amReports.length > 0 ? Math.round(totalAmbushScore / amReports.length) : 0;

    // Daily activity for last 30 days (for chart)
    const dailyActivity: Array<{ date: string; footPlate: number; ambush: number }> = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      dailyActivity.push({
        date: dateStr,
        footPlate: fpReports.filter(r => r.reportingTime.toISOString().split('T')[0] === dateStr).length,
        ambush: amReports.filter(r => r.date.toISOString().split('T')[0] === dateStr).length,
      });
    }

    // Calculate inspection streak
    const allDates = new Set<string>();
    fpReports.forEach(r => allDates.add(r.reportingTime.toISOString().split('T')[0]));
    amReports.forEach(r => allDates.add(r.date.toISOString().split('T')[0]));
    const sortedDates = Array.from(allDates).sort();

    let currentStreak = 0;
    const todayStr = now.toISOString().split('T')[0];
    if (allDates.has(todayStr)) {
      currentStreak = 1;
      const checkDate = new Date(now);
      checkDate.setDate(checkDate.getDate() - 1);
      while (allDates.has(checkDate.toISOString().split('T')[0])) {
        currentStreak++;
        checkDate.setDate(checkDate.getDate() - 1);
      }
    } else {
      const checkDate = new Date(now);
      checkDate.setDate(checkDate.getDate() - 1);
      while (allDates.has(checkDate.toISOString().split('T')[0])) {
        currentStreak++;
        checkDate.setDate(checkDate.getDate() - 1);
      }
    }

    let bestStreak = 1;
    let streak = 1;
    for (let i = 1; i < sortedDates.length; i++) {
      const prev = new Date(sortedDates[i - 1]);
      const curr = new Date(sortedDates[i]);
      const diffDays = Math.round((curr.getTime() - prev.getTime()) / 86400000);
      if (diffDays === 1) { streak++; if (streak > bestStreak) bestStreak = streak; }
      else streak = 1;
    }
    if (sortedDates.length === 0) { currentStreak = 0; bestStreak = 0; }

    // Most recent reports (last 10 combined)
    const recentReports = [
      ...fpReports.slice(0, 5).map(r => ({
        id: r.id, type: 'footplate' as const,
        title: `Foot Plate - ${r.trainNo}`,
        subtitle: `${r.fromStation} → ${r.toStation}`,
        date: r.reportingTime.toISOString(),
        detail: `LP: ${r.lpName || '-'} | ALP: ${r.alpName || '-'}`,
        shift: r.dayNight,
        signalCheck: r.signalCheck,
      })),
      ...amReports.slice(0, 5).map(r => ({
        id: r.id, type: 'ambush' as const,
        title: 'Ambush Inspection',
        subtitle: r.remarks || 'No remarks',
        date: r.date.toISOString(),
        detail: `${ambushCheckNames.filter(n => (r as Record<string, unknown>)[n]).length}/12 checks passed`,
        shift: null,
        signalCheck: null,
        overspeed: r.overspeed,
      })),
    ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 10);

    // Total available time from foot plate reports
    const totalAvailableTime = fpReports.reduce((sum, r) => {
      if (r.availableTime) {
        const parts = r.availableTime.split(':');
        return sum + parseInt(parts[0] || '0') * 60 + parseInt(parts[1] || '0');
      }
      if (r.toTime && r.fromTime) {
        const diff = (r.toTime.getTime() - r.fromTime.getTime()) / 60000;
        return sum + diff;
      }
      return sum;
    }, 0);

    // Last active date
    const lastActive = [...fpReports.map(r => r.reportingTime), ...amReports.map(r => r.date)]
      .sort((a, b) => b.getTime() - a.getTime())[0];

    // Parse LP/ALP lists
    let lpListParsed: Array<{ name: string; hq: string }> = [];
    let alpListParsed: Array<{ name: string; hq: string }> = [];
    try { lpListParsed = user.lpList ? JSON.parse(user.lpList) : []; } catch { /* ignore */ }
    try { alpListParsed = user.alpList ? JSON.parse(user.alpList) : []; } catch { /* ignore */ }

    return Response.json({
      user: {
        ...user,
        lpList: lpListParsed,
        alpList: alpListParsed,
      },
      stats: {
        totalReports: fpReports.length + amReports.length,
        totalFootPlate: fpReports.length,
        totalAmbush: amReports.length,
        thisMonth: { footPlate: fpThisMonth, ambush: amThisMonth, total: fpThisMonth + amThisMonth },
        lastMonth: { footPlate: fpLastMonth, ambush: amLastMonth, total: fpLastMonth + amLastMonth },
        thisWeek: { footPlate: fpThisWeek, ambush: amThisWeek, total: fpThisWeek + amThisWeek },
        shiftDistribution,
        signalStats,
        trainTypeStats,
        sections,
        sectionCounts,
        ambushCheckPassRates,
        avgAmbushScore,
        overspeedCount,
        currentStreak,
        bestStreak,
        totalAvailableTime,
        lastActive: lastActive?.toISOString() || null,
        dailyActivity,
        recentReports,
      },
    });
  } catch (error) {
    console.error('CLI stats error:', error);
    return Response.json({ error: 'Failed to load CLI stats' }, { status: 500 });
  }
}
