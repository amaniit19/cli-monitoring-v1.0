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

    // If admin, return stats for all users; otherwise for the logged-in user only
    const whereClause = payload.role === 'ADMIN' ? {} : { userId: payload.userId };

    const [footPlateSubmitted, footPlateReviewed, footPlateFlagged] = await Promise.all([
      db.footPlateReport.count({ where: { ...whereClause, status: 'submitted' } }),
      db.footPlateReport.count({ where: { ...whereClause, status: 'reviewed' } }),
      db.footPlateReport.count({ where: { ...whereClause, status: 'flagged' } }),
    ]);

    const [ambushSubmitted, ambushReviewed, ambushFlagged] = await Promise.all([
      db.ambushReport.count({ where: { ...whereClause, status: 'submitted' } }),
      db.ambushReport.count({ where: { ...whereClause, status: 'reviewed' } }),
      db.ambushReport.count({ where: { ...whereClause, status: 'flagged' } }),
    ]);

    return NextResponse.json({
      submitted: footPlateSubmitted + ambushSubmitted,
      reviewed: footPlateReviewed + ambushReviewed,
      flagged: footPlateFlagged + ambushFlagged,
    });
  } catch (error) {
    console.error('Status stats error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
