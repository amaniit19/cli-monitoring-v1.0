import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { db } from '@/lib/db';

const VALID_TYPES = ['LP', 'ALP', 'CLI'];

// POST - Add a single staff member
export async function POST(request: NextRequest) {
  try {
    const token = request.headers.get('Authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const body = await request.json();
    const { type, name, employeeId, phone, lobby } = body;

    // Validate required fields
    if (!type || !employeeId) {
      return NextResponse.json({ error: 'Type and employeeId are required' }, { status: 400 });
    }

    // Validate type
    if (!VALID_TYPES.includes(type.toUpperCase())) {
      return NextResponse.json({ error: 'Type must be one of: LP, ALP, CLI' }, { status: 400 });
    }

    const normalizedType = type.toUpperCase().trim();
    const trimmedEmployeeId = employeeId.trim();

    if (!trimmedEmployeeId) {
      return NextResponse.json({ error: 'Employee ID cannot be empty' }, { status: 400 });
    }

    // Check for duplicate (unique constraint: userId + type + employeeId)
    const existing = await db.staffMember.findUnique({
      where: {
        userId_type_employeeId: {
          userId: payload.userId,
          type: normalizedType,
          employeeId: trimmedEmployeeId,
        },
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: `A ${normalizedType} staff member with Employee ID "${trimmedEmployeeId}" already exists` },
        { status: 409 }
      );
    }

    const staffMember = await db.staffMember.create({
      data: {
        userId: payload.userId,
        type: normalizedType,
        name: name?.trim() || null,
        employeeId: trimmedEmployeeId,
        phone: phone?.trim() || null,
        lobby: lobby?.trim() || null,
      },
    });

    return NextResponse.json({ staffMember }, { status: 201 });
  } catch (error) {
    console.error('Add staff member error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// GET - List staff members with optional filters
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
    const type = searchParams.get('type');
    const search = searchParams.get('search');
    const userIdParam = searchParams.get('userId');

    // Admin can view any user's staff; others can only view their own
    let targetUserId = payload.userId;
    if (userIdParam) {
      if (payload.role !== 'ADMIN') {
        return NextResponse.json({ error: 'Only admins can view other users\' staff members' }, { status: 403 });
      }
      targetUserId = userIdParam;
    }

    // Build where clause
    const conditions: Record<string, unknown>[] = [{ userId: targetUserId }];

    if (type && type.trim()) {
      const normalizedType = type.toUpperCase().trim();
      if (VALID_TYPES.includes(normalizedType)) {
        conditions.push({ type: normalizedType });
      } else {
        return NextResponse.json({ error: 'Invalid type filter. Use LP, ALP, or CLI.' }, { status: 400 });
      }
    }

    if (search && search.trim()) {
      const q = search.trim();
      conditions.push({
        OR: [
          { name: { contains: q } },
          { employeeId: { contains: q } },
          { phone: { contains: q } },
          { lobby: { contains: q } },
        ],
      });
    }

    const where = conditions.length > 1 ? { AND: conditions } : conditions[0];

    const staffMembers = await db.staffMember.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ staffMembers });
  } catch (error) {
    console.error('Get staff members error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
