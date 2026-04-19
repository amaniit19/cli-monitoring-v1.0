import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { db } from '@/lib/db';

// PATCH - Update a staff member
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const token = request.headers.get('Authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const { id } = await params;

    const body = await request.json();
    const { name, phone, lobby } = body;

    // At least one field must be provided
    if (name === undefined && phone === undefined && lobby === undefined) {
      return NextResponse.json(
        { error: 'At least one field (name, phone, lobby) must be provided' },
        { status: 400 }
      );
    }

    // Find existing staff member
    const existing = await db.staffMember.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Staff member not found' }, { status: 404 });
    }

    // Verify ownership or ADMIN role
    if (existing.userId !== payload.userId && payload.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Build update data
    const updateData: Record<string, unknown> = {};
    if (name !== undefined) updateData.name = typeof name === 'string' ? name.trim() || null : null;
    if (phone !== undefined) updateData.phone = typeof phone === 'string' ? phone.trim() || null : null;
    if (lobby !== undefined) updateData.lobby = typeof lobby === 'string' ? lobby.trim() || null : null;

    const staffMember = await db.staffMember.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({ staffMember });
  } catch (error) {
    console.error('Update staff member error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE - Remove a staff member
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const token = request.headers.get('Authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const { id } = await params;

    // Find existing staff member
    const existing = await db.staffMember.findUnique({
      where: { id },
      select: { userId: true },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Staff member not found' }, { status: 404 });
    }

    // Verify ownership or ADMIN role
    if (existing.userId !== payload.userId && payload.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await db.staffMember.delete({
      where: { id },
    });

    return NextResponse.json({ success: true, message: 'Staff member deleted successfully' });
  } catch (error) {
    console.error('Delete staff member error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
