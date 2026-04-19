import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { db } from '@/lib/db';
import { hash } from 'bcryptjs';

export async function POST(request: NextRequest) {
  try {
    const token = request.headers.get('Authorization')?.replace('Bearer ', '');
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload || payload.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const cliUsers = [
      { name: 'Suresh Yadav', employeeId: 'CLI2024001', phone: '9876543209', password: 'password123', hq: 'New Delhi' },
      { name: 'Rajesh Kumar', employeeId: 'CLI2024002', phone: '9876543210', password: 'password123', hq: 'New Delhi' },
      { name: 'Amit Sharma', employeeId: 'CLI2024003', phone: '9876543211', password: 'password123', hq: 'Mumbai Central' },
      { name: 'Priya Singh', employeeId: 'CLI2024004', phone: '9876543212', password: 'password123', hq: 'Howrah Junction' },
    ];

    const sections = ['NDLS-CNB', 'CNB-LKO', 'BPL-NGP', 'HWH-PKA', 'MAS-SBC', 'ADI-BRC', 'JP-JU', 'CSTM-PUNE'];
    const lpNames = ['R. Mehta', 'A. Verma', 'P. Gupta', 'V. Joshi', 'S. Reddy', 'K. Sharma', 'D. Mishra', 'R. Patel'];
    const alpNames = ['S. Yadav', 'K. Singh', 'D. Kumar', 'M. Patel', 'N. Rao', 'A. Tiwari', 'J. Pillai', 'B. Desai'];
    const crewNames = lpNames.map((lp, i) => `${lp} / ${alpNames[i]}`);
    const gradations = ['A', 'A', 'B', 'B', 'C'];
    const stations: Record<string, [string, string]> = {
      'NDLS-CNB': ['New Delhi', 'Kanpur Central'],
      'CNB-LKO': ['Kanpur Central', 'Lucknow'],
      'BPL-NGP': ['Bhopal Junction', 'Nagpur'],
      'HWH-PKA': ['Howrah Junction', 'Punjab Kosi'],
      'MAS-SBC': ['Chennai Central', 'Bangalore City'],
      'ADI-BRC': ['Ahmedabad Junction', 'Vadodara Junction'],
      'JP-JU': ['Jaipur Junction', 'Jodhpur Junction'],
      'CSTM-PUNE': ['Mumbai CSTM', 'Pune Junction'],
    };

    const createdUsers: string[] = [];
    const userIds: string[] = [];

    for (const cli of cliUsers) {
      const existing = await db.user.findUnique({ where: { employeeId: cli.employeeId } });
      if (!existing) {
        const hashedPassword = await hash(cli.password, 10);
        const user = await db.user.create({
          data: {
            name: cli.name,
            employeeId: cli.employeeId,
            phone: cli.phone,
            password: hashedPassword,
            role: 'CLI',
            hq: cli.hq,
            isActive: true,
            isCreatedByAdmin: true,
          },
        });
        userIds.push(user.id);
        createdUsers.push(cli.employeeId);
      } else {
        // Update existing user to mark as admin-created
        await db.user.update({ where: { employeeId: cli.employeeId }, data: { isCreatedByAdmin: true } });
        userIds.push(existing.id);
      }
    }

    const now = new Date();
    const dayMs = 24 * 60 * 60 * 1000;
    let fpCreated = 0;
    let amCreated = 0;

    // Create 15-20 foot plate reports spread across last 30 days
    for (let i = 0; i < 18; i++) {
      const userIdx = userIds[i % userIds.length];
      const sectionIdx = i % sections.length;
      const section = sections[sectionIdx];
      const daysAgo = Math.floor(Math.random() * 30);
      const reportDate = new Date(now.getTime() - daysAgo * dayMs);

      const hour = Math.random() < 0.5 ? 6 + Math.floor(Math.random() * 12) : (Math.random() < 0.5 ? 22 + Math.floor(Math.random() * 3) : 1 + Math.floor(Math.random() * 4));
      reportDate.setHours(hour, Math.floor(Math.random() * 60), 0, 0);

      const endHour = reportDate.getHours() + 3 + Math.floor(Math.random() * 5);
      const endDate = new Date(reportDate.getTime());
      endDate.setHours(endHour, Math.floor(Math.random() * 60), 0, 0);

      const trainType = Math.random() < 0.6 ? 'goods' : 'pass';
      const trainNum = trainType === 'goods'
        ? `${50000 + Math.floor(Math.random() * 5000)}`
        : `${10000 + Math.floor(Math.random() * 9000)}`;
      const locoPrefixes = ['WAG-9', 'WAG-12', 'WAP-7', 'WAP-5', 'WDM-3A'];
      const locoNum = `${locoPrefixes[Math.floor(Math.random() * locoPrefixes.length)]}-${Math.floor(Math.random() * 90000 + 10000)}`;

      const signalCheck = Math.random() < 0.1 ? 'abnormal' : (Math.random() < 0.05 ? 'not_checked' : 'normal');

      const stns = stations[section] || ['Station A', 'Station B'];

      const crewIdx = Math.floor(Math.random() * lpNames.length);
      const selectedCrew = crewNames[crewIdx];

      await db.footPlateReport.create({
        data: {
          userId: userIdx,
          reportingTime: reportDate,
          crewName: selectedCrew,
          lpName: lpNames[crewIdx],
          alpName: alpNames[crewIdx],
          nominatedType: Math.random() < 0.7 ? 'nominated' : 'other',
          gradation: gradations[Math.floor(Math.random() * gradations.length)],
          trainType,
          trainNo: trainNum,
          locoNo: locoNum,
          section,
          fromStation: stns[0],
          toStation: stns[1],
          fromTime: reportDate,
          toTime: endDate,
          signalCheck,
          availableTime: `${(endHour - reportDate.getHours())}h ${Math.floor(Math.random() * 60)}m`,
          dayNight: hour >= 6 && hour < 18 ? 'day' : (hour >= 18 && hour < 22 ? 'night' : 'wee_hours'),
        },
      });
      fpCreated++;
    }

    // Create 10-15 ambush reports spread across last 30 days
    for (let i = 0; i < 12; i++) {
      const userIdx = userIds[i % userIds.length];
      const daysAgo = Math.floor(Math.random() * 30);
      const reportDate = new Date(now.getTime() - daysAgo * dayMs);
      reportDate.setHours(6 + Math.floor(Math.random() * 14), Math.floor(Math.random() * 60), 0, 0);

      const amCrewIdx = Math.floor(Math.random() * lpNames.length);

      await db.ambushReport.create({
        data: {
          userId: userIdx,
          date: reportDate,
          crewName: crewNames[amCrewIdx],
          lpName: lpNames[amCrewIdx],
          alpName: alpNames[amCrewIdx],
          cug: Math.random() < 0.75,
          ba: Math.random() < 0.80,
          callOut: Math.random() < 0.70,
          whistlingCheck: Math.random() < 0.85,
          speedCheck: Math.random() < 0.80,
          securingLoad: Math.random() < 0.65,
          shunting: Math.random() < 0.60,
          automaticSignal: Math.random() < 0.70,
          unauthorizedPerson: Math.random() < 0.15,
          rsValveHandling: Math.random() < 0.55,
          bagPacking: Math.random() < 0.50,
          runningRoomInspection: Math.random() < 0.40,
          cvvrs: Math.random() < 0.60,
          overspeed: Math.random() < 0.12,
          remarks: Math.random() < 0.3 ? 'Routine inspection completed. No major issues found.' : null,
        },
      });
      amCreated++;
    }

    return NextResponse.json({
      message: 'Sample data seeded successfully',
      createdUsers,
      footPlateReports: fpCreated,
      ambushReports: amCreated,
    });
  } catch (error) {
    console.error('Seed data error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
