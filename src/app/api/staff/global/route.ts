import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { db } from '@/lib/db';

// GET - Fetch ALL staff members across all users (application-wide)
// Any authenticated user can access this for crew name suggestions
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

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search');
    const type = searchParams.get('type');

    const conditions: Record<string, unknown>[] = [];

    if (type && type.trim()) {
      const normalizedType = type.toUpperCase().trim();
      if (['LP', 'ALP', 'CLI'].includes(normalizedType)) {
        conditions.push({ type: normalizedType });
      }
    }

    if (search && search.trim()) {
      const q = search.trim();
      conditions.push({
        OR: [
          { name: { contains: q } },
          { employeeId: { contains: q } },
          { lobby: { contains: q } },
        ],
      });
    }

    const where = conditions.length > 0
      ? conditions.length === 1 ? conditions[0] : { AND: conditions }
      : {};

    // Deduplicate by employeeId+type — if same employee appears under multiple users, pick latest
    const allStaff = await db.staffMember.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    // Deduplicate: keep the most recent entry per (employeeId, type)
    const seen = new Set<string>();
    const deduped = allStaff.filter((s) => {
      const key = `${s.employeeId}__${s.type}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    // Group by type for the response
    const grouped = {
      LP: deduped.filter((s) => s.type === 'LP'),
      ALP: deduped.filter((s) => s.type === 'ALP'),
      CLI: deduped.filter((s) => s.type === 'CLI'),
    };

    return NextResponse.json({
      staffMembers: deduped,
      grouped,
      total: deduped.length,
    });
  } catch (error) {
    console.error('Get global staff error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
