import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { db } from '@/lib/db';

interface FieldDef {
  name: string;
  type: string;
  isId: boolean;
  isUnique: boolean;
  isIndexed: boolean;
  isRequired: boolean;
  default: string | null;
}

interface RelationDef {
  name: string;
  type: string;
  target: string;
  field: string;
}

interface TableDef {
  name: string;
  tableName: string;
  fields: FieldDef[];
  relations: RelationDef[];
  indexes: string[];
  recordCount: number;
  uniques: string[];
}

async function countRecords(model: string): Promise<number> {
  try {
    return await (db as any)[model].count();
  } catch {
    return 0;
  }
}

function buildFieldDef(
  name: string,
  type: string,
  isId: boolean,
  isUnique: boolean,
  isIndexed: boolean,
  isRequired: boolean,
  defaultVal: string | null,
): FieldDef {
  return { name, type, isId, isUnique, isIndexed, isRequired, default: defaultVal };
}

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

    // Count records for all models in parallel
    const [userCount, staffCount, reminderCount, footPlateCount, ambushCount, directMessageCount, counselingCount, crewCount, speedometerCount, auditLogCount] = await Promise.all([
      countRecords('user'),
      countRecords('staffMember'),
      countRecords('reminder'),
      countRecords('footPlateReport'),
      countRecords('ambushReport'),
      countRecords('directMessage'),
      countRecords('counselingReport'),
      countRecords('crewMember'),
      countRecords('speedometerCheck'),
      countRecords('auditLog'),
    ]);

    const tables: TableDef[] = [
      {
        name: 'User',
        tableName: 'User',
        fields: [
          buildFieldDef('id', 'String', true, true, false, true, 'cuid()'),
          buildFieldDef('name', 'String', false, false, false, true, null),
          buildFieldDef('employeeId', 'String', false, true, true, true, null),
          buildFieldDef('phone', 'String', false, false, false, true, null),
          buildFieldDef('email', 'String', false, false, false, false, null),
          buildFieldDef('password', 'String', false, false, false, true, null),
          buildFieldDef('role', 'String', false, false, true, true, '"CLI"'),
          buildFieldDef('hq', 'String', false, false, true, false, null),
          buildFieldDef('lpList', 'String', false, false, false, false, null),
          buildFieldDef('alpList', 'String', false, false, false, false, null),
          buildFieldDef('isActive', 'Boolean', false, false, true, true, 'true'),
          buildFieldDef('isCreatedByAdmin', 'Boolean', false, false, false, true, 'false'),
          buildFieldDef('createdAt', 'DateTime', false, false, false, true, 'now()'),
          buildFieldDef('updatedAt', 'DateTime', false, false, false, true, 'updatedAt'),
        ],
        relations: [
          { name: 'footPlateReports', type: 'one-to-many', target: 'FootPlateReport', field: 'userId' },
          { name: 'ambushReports', type: 'one-to-many', target: 'AmbushReport', field: 'userId' },
          { name: 'counselingReports', type: 'one-to-many', target: 'CounselingReport', field: 'userId' },
          { name: 'speedometerChecks', type: 'one-to-many', target: 'SpeedometerCheck', field: 'userId' },
          { name: 'crewMembers', type: 'one-to-many', target: 'CrewMember', field: 'userId' },
          { name: 'sentMessages', type: 'one-to-many', target: 'DirectMessage', field: 'senderId' },
          { name: 'receivedMessages', type: 'one-to-many', target: 'DirectMessage', field: 'receiverId' },
          { name: 'sentReminders', type: 'one-to-many', target: 'Reminder', field: 'senderId' },
          { name: 'receivedReminders', type: 'one-to-many', target: 'Reminder', field: 'receiverId' },
          { name: 'staffMembers', type: 'one-to-many', target: 'StaffMember', field: 'userId' },
          { name: 'auditLogs', type: 'one-to-many', target: 'AuditLog', field: 'userId' },
        ],
        indexes: ['role', 'hq', 'isActive', 'employeeId'],
        recordCount: userCount,
        uniques: ['employeeId'],
      },
      {
        name: 'StaffMember',
        tableName: 'StaffMember',
        fields: [
          buildFieldDef('id', 'String', true, true, false, true, 'cuid()'),
          buildFieldDef('userId', 'String', false, false, true, true, null),
          buildFieldDef('type', 'String', false, false, true, true, null),
          buildFieldDef('name', 'String', false, false, false, false, null),
          buildFieldDef('employeeId', 'String', false, false, false, true, null),
          buildFieldDef('phone', 'String', false, false, false, false, null),
          buildFieldDef('lobby', 'String', false, false, false, false, null),
          buildFieldDef('createdAt', 'DateTime', false, false, false, true, 'now()'),
          buildFieldDef('updatedAt', 'DateTime', false, false, false, true, 'updatedAt'),
        ],
        relations: [
          { name: 'user', type: 'many-to-one', target: 'User', field: 'userId' },
        ],
        indexes: ['userId', 'type'],
        recordCount: staffCount,
        uniques: ['[userId, type, employeeId]'],
      },
      {
        name: 'Reminder',
        tableName: 'Reminder',
        fields: [
          buildFieldDef('id', 'String', true, true, false, true, 'cuid()'),
          buildFieldDef('senderId', 'String', false, false, true, true, null),
          buildFieldDef('receiverId', 'String', false, false, true, true, null),
          buildFieldDef('message', 'String', false, false, false, true, null),
          buildFieldDef('method', 'String', false, false, false, true, '"all"'),
          buildFieldDef('status', 'String', false, false, false, true, '"sent"'),
          buildFieldDef('sentViaSms', 'Boolean', false, false, false, true, 'false'),
          buildFieldDef('sentViaEmail', 'Boolean', false, false, false, true, 'false'),
          buildFieldDef('sentViaInApp', 'Boolean', false, false, false, true, 'true'),
          buildFieldDef('createdAt', 'DateTime', false, false, true, true, 'now()'),
        ],
        relations: [
          { name: 'sender', type: 'many-to-one', target: 'User', field: 'senderId' },
          { name: 'receiver', type: 'many-to-one', target: 'User', field: 'receiverId' },
        ],
        indexes: ['senderId', 'receiverId', 'createdAt'],
        recordCount: reminderCount,
        uniques: [],
      },
      {
        name: 'FootPlateReport',
        tableName: 'FootPlateReport',
        fields: [
          buildFieldDef('id', 'String', true, true, false, true, 'cuid()'),
          buildFieldDef('userId', 'String', false, false, true, true, null),
          buildFieldDef('reportingTime', 'DateTime', false, false, false, true, null),
          buildFieldDef('crewName', 'String', false, false, false, true, null),
          buildFieldDef('nominatedType', 'String', false, false, false, true, '"nominated"'),
          buildFieldDef('gradation', 'String', false, false, false, false, null),
          buildFieldDef('trainType', 'String', false, false, false, true, '"goods"'),
          buildFieldDef('trainNo', 'String', false, false, false, true, null),
          buildFieldDef('locoNo', 'String', false, false, false, true, null),
          buildFieldDef('section', 'String', false, false, false, true, null),
          buildFieldDef('fromStation', 'String', false, false, false, true, null),
          buildFieldDef('toStation', 'String', false, false, false, true, null),
          buildFieldDef('fromTime', 'DateTime', false, false, false, true, null),
          buildFieldDef('toTime', 'DateTime', false, false, false, false, null),
          buildFieldDef('signalCheck', 'String', false, false, false, false, '"normal"'),
          buildFieldDef('availableTime', 'String', false, false, false, false, null),
          buildFieldDef('dayNight', 'String', false, false, false, false, '"day"'),
          buildFieldDef('notes', 'String', false, false, false, false, null),
          buildFieldDef('status', 'String', false, false, true, true, '"submitted"'),
          buildFieldDef('createdAt', 'DateTime', false, false, true, true, 'now()'),
          buildFieldDef('updatedAt', 'DateTime', false, false, false, true, 'updatedAt'),
        ],
        relations: [
          { name: 'user', type: 'many-to-one', target: 'User', field: 'userId' },
        ],
        indexes: ['userId', 'createdAt', 'status', '[userId, createdAt]'],
        recordCount: footPlateCount,
        uniques: [],
      },
      {
        name: 'AmbushReport',
        tableName: 'AmbushReport',
        fields: [
          buildFieldDef('id', 'String', true, true, false, true, 'cuid()'),
          buildFieldDef('userId', 'String', false, false, true, true, null),
          buildFieldDef('date', 'DateTime', false, false, false, true, null),
          buildFieldDef('crewName', 'String', false, false, false, true, '""'),
          buildFieldDef('cug', 'Boolean', false, false, false, true, 'false'),
          buildFieldDef('ba', 'Boolean', false, false, false, true, 'false'),
          buildFieldDef('callOut', 'Boolean', false, false, false, true, 'false'),
          buildFieldDef('whistlingCheck', 'Boolean', false, false, false, true, 'false'),
          buildFieldDef('speedCheck', 'Boolean', false, false, false, true, 'false'),
          buildFieldDef('securingLoad', 'Boolean', false, false, false, true, 'false'),
          buildFieldDef('shunting', 'Boolean', false, false, false, true, 'false'),
          buildFieldDef('automaticSignal', 'Boolean', false, false, false, true, 'false'),
          buildFieldDef('unauthorizedPerson', 'Boolean', false, false, false, true, 'false'),
          buildFieldDef('rsValveHandling', 'Boolean', false, false, false, true, 'false'),
          buildFieldDef('bagPacking', 'Boolean', false, false, false, true, 'false'),
          buildFieldDef('runningRoomInspection', 'Boolean', false, false, false, true, 'false'),
          buildFieldDef('cvvrs', 'Boolean', false, false, false, true, 'false'),
          buildFieldDef('whitelistingCurvature', 'Boolean', false, false, false, true, 'false'),
          buildFieldDef('whitelistingLCGate', 'Boolean', false, false, false, true, 'false'),
          buildFieldDef('spmAnalysis', 'Boolean', false, false, false, true, 'false'),
          buildFieldDef('lobbyInspection', 'Boolean', false, false, false, true, 'false'),
          buildFieldDef('overspeed', 'Boolean', false, false, false, true, 'false'),
          buildFieldDef('remarks', 'String', false, false, false, false, null),
          buildFieldDef('notes', 'String', false, false, false, false, null),
          buildFieldDef('status', 'String', false, false, true, true, '"submitted"'),
          buildFieldDef('createdAt', 'DateTime', false, false, true, true, 'now()'),
          buildFieldDef('updatedAt', 'DateTime', false, false, false, true, 'updatedAt'),
        ],
        relations: [
          { name: 'user', type: 'many-to-one', target: 'User', field: 'userId' },
        ],
        indexes: ['userId', 'createdAt', 'status', '[userId, createdAt]'],
        recordCount: ambushCount,
        uniques: [],
      },
      {
        name: 'DirectMessage',
        tableName: 'DirectMessage',
        fields: [
          buildFieldDef('id', 'String', true, true, false, true, 'cuid()'),
          buildFieldDef('senderId', 'String', false, false, true, true, null),
          buildFieldDef('receiverId', 'String', false, false, true, true, null),
          buildFieldDef('message', 'String', false, false, false, true, null),
          buildFieldDef('isRead', 'Boolean', false, false, false, true, 'false'),
          buildFieldDef('createdAt', 'DateTime', false, false, true, true, 'now()'),
        ],
        relations: [
          { name: 'sender', type: 'many-to-one', target: 'User', field: 'senderId' },
          { name: 'receiver', type: 'many-to-one', target: 'User', field: 'receiverId' },
        ],
        indexes: ['senderId', 'receiverId', 'createdAt'],
        recordCount: directMessageCount,
        uniques: [],
      },
      {
        name: 'CounselingReport',
        tableName: 'CounselingReport',
        fields: [
          buildFieldDef('id', 'String', true, true, false, true, 'cuid()'),
          buildFieldDef('userId', 'String', false, false, true, true, null),
          buildFieldDef('date', 'DateTime', false, false, false, true, null),
          buildFieldDef('title', 'String', false, false, false, true, null),
          buildFieldDef('place', 'String', false, false, false, false, null),
          buildFieldDef('photoUrl', 'String', false, false, false, false, null),
          buildFieldDef('description', 'String', false, false, false, true, null),
          buildFieldDef('status', 'String', false, false, true, true, '"submitted"'),
          buildFieldDef('createdAt', 'DateTime', false, false, true, true, 'now()'),
          buildFieldDef('updatedAt', 'DateTime', false, false, false, true, 'updatedAt'),
        ],
        relations: [
          { name: 'user', type: 'many-to-one', target: 'User', field: 'userId' },
        ],
        indexes: ['userId', 'createdAt', 'status'],
        recordCount: counselingCount,
        uniques: [],
      },
      {
        name: 'CrewMember',
        tableName: 'CrewMember',
        fields: [
          buildFieldDef('id', 'String', true, true, false, true, 'cuid()'),
          buildFieldDef('userId', 'String', false, false, true, true, null),
          buildFieldDef('name', 'String', false, false, false, true, null),
          buildFieldDef('phone', 'String', false, false, false, false, null),
          buildFieldDef('crewId', 'String', false, false, false, true, null),
          buildFieldDef('createdAt', 'DateTime', false, false, true, true, 'now()'),
          buildFieldDef('updatedAt', 'DateTime', false, false, false, true, 'updatedAt'),
        ],
        relations: [
          { name: 'user', type: 'many-to-one', target: 'User', field: 'userId' },
        ],
        indexes: ['userId', 'createdAt'],
        recordCount: crewCount,
        uniques: [],
      },
      {
        name: 'SpeedometerCheck',
        tableName: 'SpeedometerCheck',
        fields: [
          buildFieldDef('id', 'String', true, true, false, true, 'cuid()'),
          buildFieldDef('userId', 'String', false, false, true, true, null),
          buildFieldDef('date', 'DateTime', false, false, false, true, null),
          buildFieldDef('section', 'String', false, false, false, true, null),
          buildFieldDef('count', 'Int', false, false, false, true, null),
          buildFieldDef('note', 'String', false, false, false, false, null),
          buildFieldDef('status', 'String', false, false, true, true, '"submitted"'),
          buildFieldDef('createdAt', 'DateTime', false, false, true, true, 'now()'),
          buildFieldDef('updatedAt', 'DateTime', false, false, false, true, 'updatedAt'),
        ],
        relations: [
          { name: 'user', type: 'many-to-one', target: 'User', field: 'userId' },
        ],
        indexes: ['userId', 'createdAt', 'status'],
        recordCount: speedometerCount,
        uniques: [],
      },
      {
        name: 'AuditLog',
        tableName: 'AuditLog',
        fields: [
          buildFieldDef('id', 'String', true, true, false, true, 'cuid()'),
          buildFieldDef('userId', 'String', false, false, true, false, null),
          buildFieldDef('action', 'String', false, false, true, true, null),
          buildFieldDef('resource', 'String', false, false, true, false, null),
          buildFieldDef('resourceId', 'String', false, false, false, false, null),
          buildFieldDef('details', 'String', false, false, false, false, null),
          buildFieldDef('ipAddress', 'String', false, false, false, false, null),
          buildFieldDef('userAgent', 'String', false, false, false, false, null),
          buildFieldDef('createdAt', 'DateTime', false, false, true, true, 'now()'),
        ],
        relations: [
          { name: 'user', type: 'many-to-one', target: 'User', field: 'userId' },
        ],
        indexes: ['userId', 'action', 'resource', 'createdAt'],
        recordCount: auditLogCount,
        uniques: [],
      },
    ];

    const totalRecords = tables.reduce((sum, t) => sum + t.recordCount, 0);

    return NextResponse.json({
      tables,
      totalTables: tables.length,
      totalRecords,
    });
  } catch (error) {
    console.error('Master data error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
