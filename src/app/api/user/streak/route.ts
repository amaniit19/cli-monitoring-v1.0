import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyToken } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const token = authHeader.replace('Bearer ', '');
    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const userId = payload.userId;

    // Fetch all reports for this user
    const footPlateReports = await db.footPlateReport.findMany({
      where: { userId },
      select: { reportingTime: true, dayNight: true },
    });

    const ambushReports = await db.ambushReport.findMany({
      where: { userId },
      select: { date: true },
    });

    // Collect all unique dates with reports
    const dateSet = new Set<string>();

    for (const r of footPlateReports) {
      const d = new Date(r.reportingTime);
      dateSet.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
    }
    for (const r of ambushReports) {
      const d = new Date(r.date);
      dateSet.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
    }

    const sortedDates = Array.from(dateSet).sort();
    const totalDays = sortedDates.length;

    // Calculate current streak
    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

    let currentStreak = 0;
    let checkDate = new Date(today);

    // If no report today, check if yesterday has one (streak might still be alive)
    if (!dateSet.has(todayStr)) {
      checkDate.setDate(checkDate.getDate() - 1);
      const yesterdayStr = `${checkDate.getFullYear()}-${String(checkDate.getMonth() + 1).padStart(2, '0')}-${String(checkDate.getDate()).padStart(2, '0')}`;
      if (!dateSet.has(yesterdayStr)) {
        // No report today or yesterday, streak is 0
      } else {
        // Start counting from yesterday
        currentStreak = 1;
        checkDate.setDate(checkDate.getDate() - 1);
      }
    } else {
      currentStreak = 1;
      checkDate.setDate(checkDate.getDate() - 1);
    }

    // Count consecutive days going backwards
    while (currentStreak > 0 || (dateSet.has(todayStr) && currentStreak === 1)) {
      const dStr = `${checkDate.getFullYear()}-${String(checkDate.getMonth() + 1).padStart(2, '0')}-${String(checkDate.getDate()).padStart(2, '0')}`;
      if (dateSet.has(dStr)) {
        if (currentStreak === 0 && !dateSet.has(todayStr)) {
          // We already handled this case above
          break;
        }
        currentStreak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }

    // Calculate longest streak
    let longestStreak = 0;
    if (sortedDates.length > 0) {
      let streak = 1;
      for (let i = 1; i < sortedDates.length; i++) {
        const prev = new Date(sortedDates[i - 1] + 'T00:00:00');
        const curr = new Date(sortedDates[i] + 'T00:00:00');
        const diffDays = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
        if (diffDays === 1) {
          streak++;
        } else {
          longestStreak = Math.max(longestStreak, streak);
          streak = 1;
        }
      }
      longestStreak = Math.max(longestStreak, streak);
    }

    // Calculate performance grade based on this month's reports
    const now = new Date();
    const thisMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    const monthFootPlate = footPlateReports.filter((r) => {
      const d = new Date(r.reportingTime);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` === thisMonthStr;
    }).length;

    const monthAmbush = ambushReports.filter((r) => {
      const d = new Date(r.date);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` === thisMonthStr;
    }).length;

    const monthTotal = monthFootPlate + monthAmbush;

    // Check for night/wee_hours reports
    const hasNightReport = footPlateReports.some((r) => r.dayNight === 'night' || r.dayNight === 'wee_hours');

    // Count unique days this month
    const monthDateSet = new Set<string>();
    for (const r of footPlateReports) {
      const d = new Date(r.reportingTime);
      if (`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` === thisMonthStr) {
        monthDateSet.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
      }
    }
    for (const r of ambushReports) {
      const d = new Date(r.date);
      if (`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` === thisMonthStr) {
        monthDateSet.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
      }
    }
    const monthUniqueDays = monthDateSet.size;

    // Grade: based on total reports vs 5/month target
    let grade: string;
    if (monthTotal >= 8) grade = 'A+';
    else if (monthTotal >= 6) grade = 'A';
    else if (monthTotal >= 4) grade = 'B';
    else if (monthTotal >= 3) grade = 'C';
    else if (monthTotal >= 1) grade = 'D';
    else grade = 'F';

    // Achievements
    const achievements: Array<{ id: string; name: string; description: string; unlocked: boolean; icon: string }> = [
      {
        id: 'first_report',
        name: 'First Report',
        description: 'Submitted at least 1 report',
        unlocked: totalDays >= 1,
        icon: 'file-text',
      },
      {
        id: 'night_owl',
        name: 'Night Owl',
        description: 'Submitted a night or wee hours report',
        unlocked: hasNightReport,
        icon: 'moon',
      },
      {
        id: 'consistent',
        name: 'Consistent',
        description: 'Submitted reports for 5+ different days',
        unlocked: totalDays >= 5,
        icon: 'calendar-check',
      },
      {
        id: 'high_scorer',
        name: 'High Scorer',
        description: 'Total reports exceed 15',
        unlocked: totalDays > 15,
        icon: 'trophy',
      },
    ];

    return NextResponse.json({
      currentStreak,
      longestStreak,
      totalDays,
      grade,
      achievements,
      monthTotal,
      monthUniqueDays,
    });
  } catch (error) {
    console.error('Streak API error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
