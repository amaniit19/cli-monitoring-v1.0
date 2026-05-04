import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { db } from '@/lib/db';

// GET: Export full database as JSON backup
export async function GET(request: NextRequest) {
  try {
    const token = request.headers.get('Authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload || payload.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    // Fetch all data from all tables
    const [users, footPlateReports, ambushReports, counselingReports, speedometerChecks, directMessages, reminders, crewMembers, staffMembers] = await Promise.all([
      db.user.findMany({ orderBy: { createdAt: 'asc' } }),
      db.footPlateReport.findMany({ orderBy: { createdAt: 'asc' } }),
      db.ambushReport.findMany({ orderBy: { createdAt: 'asc' } }),
      db.counselingReport.findMany({ orderBy: { createdAt: 'asc' } }),
      db.speedometerCheck.findMany({ orderBy: { createdAt: 'asc' } }),
      db.directMessage.findMany({ orderBy: { createdAt: 'asc' } }),
      db.reminder.findMany({ orderBy: { createdAt: 'asc' } }),
      db.crewMember.findMany({ orderBy: { createdAt: 'asc' } }),
      db.staffMember.findMany({ orderBy: { createdAt: 'asc' } }),
    ]);

    const backup = {
      metadata: {
        exportedAt: new Date().toISOString(),
        version: '1.0',
        tableCounts: {
          users: users.length,
          footPlateReports: footPlateReports.length,
          ambushReports: ambushReports.length,
          counselingReports: counselingReports.length,
          speedometerChecks: speedometerChecks.length,
          directMessages: directMessages.length,
          reminders: reminders.length,
          crewMembers: crewMembers.length,
          staffMembers: staffMembers.length,
        },
      },
      data: {
        users,
        footPlateReports,
        ambushReports,
        counselingReports,
        speedometerChecks,
        directMessages,
        reminders,
        crewMembers,
        staffMembers,
      },
    };

    return NextResponse.json(backup);
  } catch (error) {
    console.error('Backup export error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST: Import database from JSON backup
export async function POST(request: NextRequest) {
  try {
    const token = request.headers.get('Authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload || payload.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const body = await request.json();

    // Validate JSON structure
    if (!body.metadata || !body.data) {
      return NextResponse.json({ error: 'Invalid backup format. Must include metadata and data fields.' }, { status: 400 });
    }

    if (!body.metadata.version || !body.metadata.exportedAt) {
      return NextResponse.json({ error: 'Invalid backup metadata. Must include version and exportedAt.' }, { status: 400 });
    }

    const data = body.data as Record<string, unknown[]>;

    // Validate that data object contains known tables
    const knownTables = ['users', 'footPlateReports', 'ambushReports', 'counselingReports', 'speedometerChecks', 'directMessages', 'reminders', 'crewMembers', 'staffMembers'];
    const providedTables = Object.keys(data);
    const invalidTables = providedTables.filter(t => !knownTables.includes(t));

    if (invalidTables.length > 0) {
      return NextResponse.json({ error: `Unknown tables in backup: ${invalidTables.join(', ')}` }, { status: 400 });
    }

    // Use transaction for atomic restore
    const importedCounts: Record<string, number> = {};

    await db.$transaction(async (tx) => {
      // Clear existing data in reverse dependency order, then restore

      // Clear reminders
      if (data.reminders && Array.isArray(data.reminders)) {
        await tx.reminder.deleteMany();
      }

      // Clear direct messages
      if (data.directMessages && Array.isArray(data.directMessages)) {
        await tx.directMessage.deleteMany();
      }

      // Clear crew members
      if (data.crewMembers && Array.isArray(data.crewMembers)) {
        await tx.crewMember.deleteMany();
      }

      // Clear staff members
      if (data.staffMembers && Array.isArray(data.staffMembers)) {
        await tx.staffMember.deleteMany();
      }

      // Clear speedometer checks
      if (data.speedometerChecks && Array.isArray(data.speedometerChecks)) {
        await tx.speedometerCheck.deleteMany();
      }

      // Clear counseling reports
      if (data.counselingReports && Array.isArray(data.counselingReports)) {
        await tx.counselingReport.deleteMany();
      }

      // Clear ambush reports
      if (data.ambushReports && Array.isArray(data.ambushReports)) {
        await tx.ambushReport.deleteMany();
      }

      // Clear foot plate reports
      if (data.footPlateReports && Array.isArray(data.footPlateReports)) {
        await tx.footPlateReport.deleteMany();
      }

      // Restore users (must come first due to foreign keys)
      if (data.users && Array.isArray(data.users) && data.users.length > 0) {
        // Clear users last
        await tx.user.deleteMany();

        // Insert users without auto-generated fields
        const userCount = await tx.user.createMany({
          data: data.users.map((u: Record<string, unknown>) => ({
            id: u.id as string,
            name: u.name as string,
            employeeId: u.employeeId as string,
            phone: u.phone as string,
            email: (u.email as string) || null,
            password: u.password as string,
            role: (u.role as string) || 'CLI',
            hq: (u.hq as string) || null,
            lpList: (u.lpList as string) || null,
            alpList: (u.alpList as string) || null,
            isActive: (u.isActive as boolean) ?? true,
            isCreatedByAdmin: (u.isCreatedByAdmin as boolean) ?? false,
            createdAt: u.createdAt ? new Date(u.createdAt as string) : new Date(),
            updatedAt: u.updatedAt ? new Date(u.updatedAt as string) : new Date(),
          })),
          skipDuplicates: true,
        });
        importedCounts.users = userCount.count;
      }

      // Restore foot plate reports
      if (data.footPlateReports && Array.isArray(data.footPlateReports) && data.footPlateReports.length > 0) {
        const fpCount = await tx.footPlateReport.createMany({
          data: data.footPlateReports.map((fp: Record<string, unknown>) => ({
            id: fp.id as string,
            userId: fp.userId as string,
            reportingTime: new Date(fp.reportingTime as string),
            crewName: (fp.crewName as string) || '',
            lpName: (fp.lpName as string) || '',
            alpName: (fp.alpName as string) || '',
            nominatedType: (fp.nominatedType as string) || 'nominated',
            gradation: (fp.gradation as string) || null,
            trainType: (fp.trainType as string) || 'goods',
            trainNo: fp.trainNo as string,
            locoNo: fp.locoNo as string,
            section: fp.section as string,
            fromStation: fp.fromStation as string,
            toStation: fp.toStation as string,
            fromTime: new Date(fp.fromTime as string),
            toTime: fp.toTime ? new Date(fp.toTime as string) : null,
            signalCheck: (fp.signalCheck as string) || 'normal',
            availableTime: (fp.availableTime as string) || null,
            dayNight: (fp.dayNight as string) || 'day',
            notes: (fp.notes as string) || null,
            status: (fp.status as string) || 'submitted',
            createdAt: fp.createdAt ? new Date(fp.createdAt as string) : new Date(),
            updatedAt: fp.updatedAt ? new Date(fp.updatedAt as string) : new Date(),
          })),
          skipDuplicates: true,
        });
        importedCounts.footPlateReports = fpCount.count;
      }

      // Restore ambush reports
      if (data.ambushReports && Array.isArray(data.ambushReports) && data.ambushReports.length > 0) {
        const amCount = await tx.ambushReport.createMany({
          data: data.ambushReports.map((am: Record<string, unknown>) => ({
            id: am.id as string,
            userId: am.userId as string,
            date: new Date(am.date as string),
            crewName: (am.crewName as string) || '',
            lpName: (am.lpName as string) || '',
            alpName: (am.alpName as string) || '',
            cug: (am.cug as boolean) ?? false,
            ba: (am.ba as boolean) ?? false,
            callOut: (am.callOut as boolean) ?? false,
            whistlingCheck: (am.whistlingCheck as boolean) ?? false,
            speedCheck: (am.speedCheck as boolean) ?? false,
            securingLoad: (am.securingLoad as boolean) ?? false,
            shunting: (am.shunting as boolean) ?? false,
            automaticSignal: (am.automaticSignal as boolean) ?? false,
            unauthorizedPerson: (am.unauthorizedPerson as boolean) ?? false,
            rsValveHandling: (am.rsValveHandling as boolean) ?? false,
            bagPacking: (am.bagPacking as boolean) ?? false,
            runningRoomInspection: (am.runningRoomInspection as boolean) ?? false,
            cvvrs: (am.cvvrs as boolean) ?? false,
            whitelistingCurvature: (am.whitelistingCurvature as boolean) ?? false,
            whitelistingLCGate: (am.whitelistingLCGate as boolean) ?? false,
            spmAnalysis: (am.spmAnalysis as boolean) ?? false,
            lobbyInspection: (am.lobbyInspection as boolean) ?? false,
            overspeed: (am.overspeed as boolean) ?? false,
            remarks: (am.remarks as string) || null,
            notes: (am.notes as string) || null,
            status: (am.status as string) || 'submitted',
            createdAt: am.createdAt ? new Date(am.createdAt as string) : new Date(),
            updatedAt: am.updatedAt ? new Date(am.updatedAt as string) : new Date(),
          })),
          skipDuplicates: true,
        });
        importedCounts.ambushReports = amCount.count;
      }

      // Restore counseling reports
      if (data.counselingReports && Array.isArray(data.counselingReports) && data.counselingReports.length > 0) {
        const cCount = await tx.counselingReport.createMany({
          data: data.counselingReports.map((c: Record<string, unknown>) => ({
            id: c.id as string,
            userId: c.userId as string,
            date: new Date(c.date as string),
            title: c.title as string,
            place: (c.place as string) || null,
            photoUrl: (c.photoUrl as string) || null,
            description: c.description as string,
            status: (c.status as string) || 'submitted',
            createdAt: c.createdAt ? new Date(c.createdAt as string) : new Date(),
            updatedAt: c.updatedAt ? new Date(c.updatedAt as string) : new Date(),
          })),
          skipDuplicates: true,
        });
        importedCounts.counselingReports = cCount.count;
      }

      // Restore speedometer checks
      if (data.speedometerChecks && Array.isArray(data.speedometerChecks) && data.speedometerChecks.length > 0) {
        const sCount = await tx.speedometerCheck.createMany({
          data: data.speedometerChecks.map((s: Record<string, unknown>) => ({
            id: s.id as string,
            userId: s.userId as string,
            date: new Date(s.date as string),
            section: s.section as string,
            count: s.count as number,
            note: (s.note as string) || null,
            status: (s.status as string) || 'submitted',
            createdAt: s.createdAt ? new Date(s.createdAt as string) : new Date(),
            updatedAt: s.updatedAt ? new Date(s.updatedAt as string) : new Date(),
          })),
          skipDuplicates: true,
        });
        importedCounts.speedometerChecks = sCount.count;
      }

      // Restore direct messages
      if (data.directMessages && Array.isArray(data.directMessages) && data.directMessages.length > 0) {
        const dmCount = await tx.directMessage.createMany({
          data: data.directMessages.map((dm: Record<string, unknown>) => ({
            id: dm.id as string,
            senderId: dm.senderId as string,
            receiverId: dm.receiverId as string,
            message: dm.message as string,
            isRead: (dm.isRead as boolean) ?? false,
            createdAt: dm.createdAt ? new Date(dm.createdAt as string) : new Date(),
          })),
          skipDuplicates: true,
        });
        importedCounts.directMessages = dmCount.count;
      }

      // Restore reminders
      if (data.reminders && Array.isArray(data.reminders) && data.reminders.length > 0) {
        const rCount = await tx.reminder.createMany({
          data: data.reminders.map((r: Record<string, unknown>) => ({
            id: r.id as string,
            senderId: r.senderId as string,
            recipientUserId: (r.recipientUserId || r.receiverId) as string,
            title: (r.title as string) || 'Inspection Reminder',
            message: r.message as string,
            reportType: (r.reportType as string) || null,
            dueDate: r.dueDate ? new Date(r.dueDate as string) : null,
            priority: (r.priority as string) || 'medium',
            status: (r.status as string) || 'pending',
            smsEnabled: ((r.smsEnabled ?? r.sentViaSms) as boolean) ?? false,
            emailEnabled: ((r.emailEnabled ?? r.sentViaEmail) as boolean) ?? false,
            appNotificationEnabled: ((r.appNotificationEnabled ?? r.sentViaInApp) as boolean) ?? true,
            createdAt: r.createdAt ? new Date(r.createdAt as string) : new Date(),
          })),
          skipDuplicates: true,
        });
        importedCounts.reminders = rCount.count;
      }

      // Restore crew members
      if (data.crewMembers && Array.isArray(data.crewMembers) && data.crewMembers.length > 0) {
        const cmCount = await tx.crewMember.createMany({
          data: data.crewMembers.map((cm: Record<string, unknown>) => ({
            id: cm.id as string,
            userId: cm.userId as string,
            name: cm.name as string,
            phone: (cm.phone as string) || null,
            crewId: cm.crewId as string,
            createdAt: cm.createdAt ? new Date(cm.createdAt as string) : new Date(),
            updatedAt: cm.updatedAt ? new Date(cm.updatedAt as string) : new Date(),
          })),
          skipDuplicates: true,
        });
        importedCounts.crewMembers = cmCount.count;
      }

      // Restore staff members
      if (data.staffMembers && Array.isArray(data.staffMembers) && data.staffMembers.length > 0) {
        const smCount = await tx.staffMember.createMany({
          data: data.staffMembers.map((sm: Record<string, unknown>) => ({
            id: sm.id as string,
            userId: sm.userId as string,
            type: sm.type as string,
            name: (sm.name as string) || null,
            employeeId: sm.employeeId as string,
            phone: (sm.phone as string) || null,
            lobby: (sm.lobby as string) || null,
            createdAt: sm.createdAt ? new Date(sm.createdAt as string) : new Date(),
            updatedAt: sm.updatedAt ? new Date(sm.updatedAt as string) : new Date(),
          })),
          skipDuplicates: true,
        });
        importedCounts.staffMembers = smCount.count;
      }
    });

    const totalImported = Object.values(importedCounts).reduce((sum, count) => sum + count, 0);

    return NextResponse.json({
      success: true,
      message: 'Database restored successfully',
      imported: importedCounts,
      totalRecords: totalImported,
      backupVersion: body.metadata.version,
      backupExportedAt: body.metadata.exportedAt,
    });
  } catch (error) {
    console.error('Backup import error:', error);
    return NextResponse.json({ error: 'Internal server error during restore. Transaction was rolled back.' }, { status: 500 });
  }
}
