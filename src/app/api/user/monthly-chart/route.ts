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

    const now = new Date();
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const result: Array<{ month: string; footPlate: number; ambush: number }> = [];

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const year = d.getFullYear();
      const month = d.getMonth();
      const startDate = new Date(year, month, 1).toISOString();
      const endDate = new Date(year, month + 1, 0, 23, 59, 59, 999).toISOString();

      const [fpCount, amCount] = await Promise.all([
        db.footPlateReport.count({
          where: {
            userId: payload.userId,
            reportingTime: { gte: startDate, lte: endDate },
          },
        }),
        db.ambushReport.count({
          where: {
            userId: payload.userId,
            date: { gte: new Date(year, month, 1).toISOString().split('T')[0], lte: new Date(year, month + 1, 0).toISOString().split('T')[0] },
          },
        }),
      ]);

      result.push({
        month: monthNames[month],
        footPlate: fpCount,
        ambush: amCount,
      });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error('Monthly chart error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
