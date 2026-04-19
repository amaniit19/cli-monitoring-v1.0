import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';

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

    const mappings = [
      {
        formName: 'Foot Plate Inspection',
        tableName: 'FootPlateReport',
        apiEndpoint: 'POST /api/foot-plate',
        crudEndpoints: ['POST /api/foot-plate', 'GET /api/foot-plate', 'GET /api/foot-plate/:id', 'DELETE /api/foot-plate/:id', 'PATCH /api/foot-plate/:id/status'],
        fields: [
          { formField: 'Reporting Time', apiParam: 'reportingTime', dbColumn: 'reportingTime', type: 'DateTime', required: true, validation: 'ISO datetime string', defaultValue: null },
          { formField: 'Crew Name', apiParam: 'crewName', dbColumn: 'crewName', type: 'String', required: true, validation: 'Non-empty string', defaultValue: null },
          { formField: 'Nominated Type', apiParam: 'nominatedType', dbColumn: 'nominatedType', type: 'String', required: false, validation: '"nominated" | "other"', defaultValue: 'nominated' },
          { formField: 'Gradation', apiParam: 'gradation', dbColumn: 'gradation', type: 'String', required: false, validation: 'Optional string', defaultValue: null },
          { formField: 'Train Type', apiParam: 'trainType', dbColumn: 'trainType', type: 'String', required: false, validation: '"goods" | "pass"', defaultValue: 'goods' },
          { formField: 'Train No', apiParam: 'trainNo', dbColumn: 'trainNo', type: 'String', required: true, validation: 'Non-empty string', defaultValue: null },
          { formField: 'Loco No', apiParam: 'locoNo', dbColumn: 'locoNo', type: 'String', required: true, validation: 'Non-empty string', defaultValue: null },
          { formField: 'Section', apiParam: 'section', dbColumn: 'section', type: 'String', required: true, validation: 'Non-empty string', defaultValue: null },
          { formField: 'From Station', apiParam: 'fromStation', dbColumn: 'fromStation', type: 'String', required: true, validation: 'Non-empty string', defaultValue: null },
          { formField: 'To Station', apiParam: 'toStation', dbColumn: 'toStation', type: 'String', required: true, validation: 'Non-empty string', defaultValue: null },
          { formField: 'From Time', apiParam: 'fromTime', dbColumn: 'fromTime', type: 'DateTime', required: true, validation: 'ISO datetime string', defaultValue: null },
          { formField: 'To Time', apiParam: 'toTime', dbColumn: 'toTime', type: 'DateTime', required: false, validation: 'ISO datetime string (auto-calculated)', defaultValue: null },
          { formField: 'Signal Check', apiParam: 'signalCheck', dbColumn: 'signalCheck', type: 'String', required: false, validation: '"normal" | "abnormal" | "not_checked"', defaultValue: 'normal' },
          { formField: 'Available Time', apiParam: 'availableTime', dbColumn: 'availableTime', type: 'String', required: false, validation: 'Auto-calculated from fromTime/toTime', defaultValue: null },
          { formField: 'Day/Night', apiParam: 'dayNight', dbColumn: 'dayNight', type: 'String', required: false, validation: '"day" | "night" | "wee_hours" (auto-calculated)', defaultValue: 'day' },
          { formField: 'Notes', apiParam: 'notes', dbColumn: 'notes', type: 'String', required: false, validation: 'Optional text', defaultValue: null },
        ],
      },
      {
        formName: 'Ambush Inspection',
        tableName: 'AmbushReport',
        apiEndpoint: 'POST /api/ambush',
        crudEndpoints: ['POST /api/ambush', 'GET /api/ambush', 'GET /api/ambush/:id', 'DELETE /api/ambush/:id', 'PATCH /api/ambush/:id/status'],
        fields: [
          { formField: 'Date', apiParam: 'date', dbColumn: 'date', type: 'DateTime', required: true, validation: 'ISO date string', defaultValue: null },
          { formField: 'Crew Name', apiParam: 'crewName', dbColumn: 'crewName', type: 'String', required: true, validation: 'Non-empty string', defaultValue: null },
          { formField: 'CUG Check', apiParam: 'cug', dbColumn: 'cug', type: 'Boolean', required: false, validation: 'true/false', defaultValue: 'false' },
          { formField: 'BA Machine', apiParam: 'ba', dbColumn: 'ba', type: 'Boolean', required: false, validation: 'true/false', defaultValue: 'false' },
          { formField: 'Call Out', apiParam: 'callOut', dbColumn: 'callOut', type: 'Boolean', required: false, validation: 'true/false', defaultValue: 'false' },
          { formField: 'Whistling Check', apiParam: 'whistlingCheck', dbColumn: 'whistlingCheck', type: 'Boolean', required: false, validation: 'true/false', defaultValue: 'false' },
          { formField: 'Speed Check', apiParam: 'speedCheck', dbColumn: 'speedCheck', type: 'Boolean', required: false, validation: 'true/false', defaultValue: 'false' },
          { formField: 'Securing Load', apiParam: 'securingLoad', dbColumn: 'securingLoad', type: 'Boolean', required: false, validation: 'true/false', defaultValue: 'false' },
          { formField: 'Shunting', apiParam: 'shunting', dbColumn: 'shunting', type: 'Boolean', required: false, validation: 'true/false', defaultValue: 'false' },
          { formField: 'Automatic Signal', apiParam: 'automaticSignal', dbColumn: 'automaticSignal', type: 'Boolean', required: false, validation: 'true/false', defaultValue: 'false' },
          { formField: 'Unauthorized Person', apiParam: 'unauthorizedPerson', dbColumn: 'unauthorizedPerson', type: 'Boolean', required: false, validation: 'true/false', defaultValue: 'false' },
          { formField: 'RS Valve Handling', apiParam: 'rsValveHandling', dbColumn: 'rsValveHandling', type: 'Boolean', required: false, validation: 'true/false', defaultValue: 'false' },
          { formField: 'Bag Packing', apiParam: 'bagPacking', dbColumn: 'bagPacking', type: 'Boolean', required: false, validation: 'true/false', defaultValue: 'false' },
          { formField: 'Running Room Inspection', apiParam: 'runningRoomInspection', dbColumn: 'runningRoomInspection', type: 'Boolean', required: false, validation: 'true/false', defaultValue: 'false' },
          { formField: 'CVVRS', apiParam: 'cvvrs', dbColumn: 'cvvrs', type: 'Boolean', required: false, validation: 'true/false', defaultValue: 'false' },
          { formField: 'Whitelisting Curvature', apiParam: 'whitelistingCurvature', dbColumn: 'whitelistingCurvature', type: 'Boolean', required: false, validation: 'true/false', defaultValue: 'false' },
          { formField: 'Whitelisting LC Gate', apiParam: 'whitelistingLCGate', dbColumn: 'whitelistingLCGate', type: 'Boolean', required: false, validation: 'true/false', defaultValue: 'false' },
          { formField: 'SPM Analysis', apiParam: 'spmAnalysis', dbColumn: 'spmAnalysis', type: 'Boolean', required: false, validation: 'true/false', defaultValue: 'false' },
          { formField: 'Lobby Inspection', apiParam: 'lobbyInspection', dbColumn: 'lobbyInspection', type: 'Boolean', required: false, validation: 'true/false', defaultValue: 'false' },
          { formField: 'Overspeed', apiParam: 'overspeed', dbColumn: 'overspeed', type: 'Boolean', required: false, validation: 'true/false', defaultValue: 'false' },
          { formField: 'Remarks', apiParam: 'remarks', dbColumn: 'remarks', type: 'String', required: false, validation: 'Optional text', defaultValue: null },
          { formField: 'Notes', apiParam: 'notes', dbColumn: 'notes', type: 'String', required: false, validation: 'Optional text', defaultValue: null },
        ],
      },
      {
        formName: 'Counseling Report',
        tableName: 'CounselingReport',
        apiEndpoint: 'POST /api/counseling',
        crudEndpoints: ['POST /api/counseling', 'GET /api/counseling', 'GET /api/counseling/:id', 'DELETE /api/counseling/:id', 'PATCH /api/counseling/:id/status'],
        fields: [
          { formField: 'Session Date', apiParam: 'date', dbColumn: 'date', type: 'DateTime', required: true, validation: 'ISO date string', defaultValue: null },
          { formField: 'Title', apiParam: 'title', dbColumn: 'title', type: 'String', required: true, validation: 'Non-empty string', defaultValue: null },
          { formField: 'Place', apiParam: 'place', dbColumn: 'place', type: 'String', required: false, validation: 'Optional string', defaultValue: null },
          { formField: 'Photo', apiParam: 'photoUrl', dbColumn: 'photoUrl', type: 'String', required: false, validation: 'URL string (uploaded via /api/upload)', defaultValue: null },
          { formField: 'Description', apiParam: 'description', dbColumn: 'description', type: 'String', required: true, validation: 'Non-empty string', defaultValue: null },
        ],
      },
      {
        formName: 'Speedometer Check',
        tableName: 'SpeedometerCheck',
        apiEndpoint: 'POST /api/speedometer',
        crudEndpoints: ['POST /api/speedometer', 'GET /api/speedometer', 'GET /api/speedometer/:id', 'DELETE /api/speedometer/:id', 'PATCH /api/speedometer/:id/status'],
        fields: [
          { formField: 'Date', apiParam: 'date', dbColumn: 'date', type: 'DateTime', required: true, validation: 'ISO date string', defaultValue: null },
          { formField: 'Section', apiParam: 'section', dbColumn: 'section', type: 'String', required: true, validation: 'Non-empty string', defaultValue: null },
          { formField: 'Count', apiParam: 'count', dbColumn: 'count', type: 'Int', required: true, validation: 'Positive integer', defaultValue: null },
          { formField: 'Note', apiParam: 'note', dbColumn: 'note', type: 'String', required: false, validation: 'Optional text', defaultValue: null },
        ],
      },
      {
        formName: 'User Profile (Edit)',
        tableName: 'User',
        apiEndpoint: 'PATCH /api/user/profile',
        crudEndpoints: ['GET /api/auth/me', 'PATCH /api/user/profile', 'PATCH /api/user/password'],
        fields: [
          { formField: 'Name', apiParam: 'name', dbColumn: 'name', type: 'String', required: false, validation: 'Non-empty string', defaultValue: null },
          { formField: 'Phone', apiParam: 'phone', dbColumn: 'phone', type: 'String', required: false, validation: 'Phone number format', defaultValue: null },
          { formField: 'Email', apiParam: 'email', dbColumn: 'email', type: 'String', required: false, validation: 'Email format', defaultValue: null },
          { formField: 'HQ', apiParam: 'hq', dbColumn: 'hq', type: 'String', required: false, validation: 'Optional string', defaultValue: null },
        ],
      },
      {
        formName: 'Crew Member',
        tableName: 'CrewMember',
        apiEndpoint: 'POST /api/crew',
        crudEndpoints: ['POST /api/crew', 'GET /api/crew', 'PATCH /api/crew', 'DELETE /api/crew'],
        fields: [
          { formField: 'Name', apiParam: 'name', dbColumn: 'name', type: 'String', required: true, validation: 'Non-empty string', defaultValue: null },
          { formField: 'Phone', apiParam: 'phone', dbColumn: 'phone', type: 'String', required: false, validation: 'Phone number format', defaultValue: null },
          { formField: 'Crew ID', apiParam: 'crewId', dbColumn: 'crewId', type: 'String', required: true, validation: 'Non-empty string', defaultValue: null },
        ],
      },
      {
        formName: 'Staff Member',
        tableName: 'StaffMember',
        apiEndpoint: 'POST /api/staff',
        crudEndpoints: ['POST /api/staff', 'GET /api/staff', 'PATCH /api/staff/:id', 'DELETE /api/staff/:id', 'POST /api/staff/import'],
        fields: [
          { formField: 'Type', apiParam: 'type', dbColumn: 'type', type: 'String', required: true, validation: '"LP" | "ALP" | "CLI"', defaultValue: null },
          { formField: 'Name', apiParam: 'name', dbColumn: 'name', type: 'String', required: false, validation: 'Optional string', defaultValue: null },
          { formField: 'Employee ID', apiParam: 'employeeId', dbColumn: 'employeeId', type: 'String', required: true, validation: 'Non-empty string', defaultValue: null },
          { formField: 'Phone', apiParam: 'phone', dbColumn: 'phone', type: 'String', required: false, validation: 'Phone number format', defaultValue: null },
          { formField: 'Lobby/Depot', apiParam: 'lobby', dbColumn: 'lobby', type: 'String', required: false, validation: 'Optional string', defaultValue: null },
        ],
      },
      {
        formName: 'Announcement',
        tableName: 'N/A (In-memory)',
        apiEndpoint: 'POST /api/announcements',
        crudEndpoints: ['GET /api/announcements', 'POST /api/announcements', 'DELETE /api/announcements/:id'],
        fields: [
          { formField: 'Title', apiParam: 'title', dbColumn: 'N/A (memory)', type: 'String', required: true, validation: 'Non-empty string', defaultValue: null },
          { formField: 'Message', apiParam: 'message', dbColumn: 'N/A (memory)', type: 'String', required: true, validation: 'Non-empty string', defaultValue: null },
          { formField: 'Priority', apiParam: 'priority', dbColumn: 'N/A (memory)', type: 'String', required: false, validation: '"high" | "medium" | "low"', defaultValue: 'medium' },
        ],
      },
    ];

    return NextResponse.json({ mappings, totalForms: mappings.length });
  } catch (error) {
    console.error('Fields mapping error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
