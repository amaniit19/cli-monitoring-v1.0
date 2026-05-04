import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { db } from '@/lib/db';

// POST - Add crew member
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
    const { name, phone, crewId } = body;

    if (!name || !crewId) {
      return NextResponse.json({ error: 'Name and crewId are required' }, { status: 400 });
    }

    // Check uniqueness: no duplicate crewId for same userId
    const existing = await db.crewMember.findFirst({
      where: { userId: payload.userId, crewId: crewId.trim() },
    });

    if (existing) {
      return NextResponse.json({ error: 'A crew member with this Crew ID already exists' }, { status: 409 });
    }

    const crewMember = await db.crewMember.create({
      data: {
        userId: payload.userId,
        name: name.trim(),
        phone: phone?.trim() || null,
        crewId: crewId.trim(),
      },
    });

    return NextResponse.json({ crewMember }, { status: 201 });
  } catch (error) {
    console.error('Add crew member error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// GET - List crew members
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
    const userIdParam = searchParams.get('userId');

    // If no userId param, use authenticated user's userId
    // Admin can pass userId to view specific user's crew
    const targetUserId = userIdParam || payload.userId;

    const where: Record<string, unknown> = { userId: targetUserId };

    if (search && search.trim()) {
      const q = search.trim();
      (where as Record<string, unknown>).AND = [
        { userId: targetUserId },
        {
          OR: [
            { name: { contains: q } },
            { crewId: { contains: q } },
          ],
        },
      ];
      delete (where as Record<string, unknown>).userId;
    }

    const crewMembers = await db.crewMember.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ crewMembers });
  } catch (error) {
    console.error('Get crew members error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PATCH - Update crew member
export async function PATCH(request: NextRequest) {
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
    const { id, name, phone, crewId } = body;

    if (!id) {
      return NextResponse.json({ error: 'Crew member id is required' }, { status: 400 });
    }

    // Find existing crew member
    const existing = await db.crewMember.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Crew member not found' }, { status: 404 });
    }

    // Verify owner or ADMIN role
    if (existing.userId !== payload.userId && payload.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // If crewId is being updated, check uniqueness for same user
    if (crewId && crewId.trim() !== existing.crewId) {
      const duplicate = await db.crewMember.findFirst({
        where: { userId: existing.userId, crewId: crewId.trim(), id: { not: id } },
      });
      if (duplicate) {
        return NextResponse.json({ error: 'A crew member with this Crew ID already exists' }, { status: 409 });
      }
    }

    const updateData: Record<string, unknown> = {};
    if (name !== undefined) updateData.name = name.trim();
    if (phone !== undefined) updateData.phone = phone?.trim() || null;
    if (crewId !== undefined) updateData.crewId = crewId.trim();

    const crewMember = await db.crewMember.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({ crewMember });
  } catch (error) {
    console.error('Update crew member error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE - Delete crew member
export async function DELETE(request: NextRequest) {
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
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Crew member id is required' }, { status: 400 });
    }

    // Find existing crew member
    const existing = await db.crewMember.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Crew member not found' }, { status: 404 });
    }

    // Verify owner or ADMIN role
    if (existing.userId !== payload.userId && payload.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await db.crewMember.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete crew member error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
