import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { db } from '@/lib/db';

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
    const {
      date, staffName, staffDesignation, staffDepartment,
      category, topic, description, actionTaken,
      followUp, followUpDate, counselingType, location, witnesses,
      outcome, remarks,
    } = body;

    if (!date || !staffName || !staffDesignation || !topic || !description) {
      return NextResponse.json({ error: 'Date, staff name, designation, topic, and description are required' }, { status: 400 });
    }

    const report = await db.counselingReport.create({
      data: {
        userId: payload.userId,
        date: new Date(date),
        staffName: staffName.trim(),
        staffDesignation: staffDesignation.trim(),
        staffDepartment: staffDepartment?.trim() || null,
        category: category || 'safety',
        topic: topic.trim(),
        description: description.trim(),
        actionTaken: actionTaken?.trim() || null,
        followUp: followUp || false,
        followUpDate: followUpDate ? new Date(followUpDate) : null,
        counselingType: counselingType || 'individual',
        location: location?.trim() || null,
        witnesses: witnesses || null,
        outcome: outcome || 'in_progress',
        remarks: remarks?.trim() || null,
      },
    });

    return NextResponse.json({ report }, { status: 201 });
  } catch (error) {
    console.error('Counseling report error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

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
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const userId = searchParams.get('userId');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const search = searchParams.get('search');
    const category = searchParams.get('category');
    const outcome = searchParams.get('outcome');

    const where: Record<string, unknown> = {};
    if (userId) where.userId = userId;
    if (startDate || endDate) {
      where.date = {};
      if (startDate) (where.date as Record<string, unknown>).gte = new Date(startDate);
      if (endDate) (where.date as Record<string, unknown>).lte = new Date(endDate);
    }
    if (category) where.category = category;
    if (outcome) where.outcome = outcome;
    if (search && search.trim()) {
      const q = search.trim();
      where.OR = [
        { staffName: { contains: q, mode: 'insensitive' } },
        { staffDesignation: { contains: q, mode: 'insensitive' } },
        { topic: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { remarks: { contains: q, mode: 'insensitive' } },
      ];
    }

    const [reports, total] = await Promise.all([
      db.counselingReport.findMany({
        where,
        include: { user: { select: { name: true, employeeId: true, hq: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.counselingReport.count({ where }),
    ]);

    return NextResponse.json({
      reports,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Get counseling reports error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
