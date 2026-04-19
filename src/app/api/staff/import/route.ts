import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { db } from '@/lib/db';
import * as XLSX from 'xlsx';

const VALID_TYPES = ['LP', 'ALP', 'CLI'];

// Expected column mappings (case-insensitive header matching)
const COLUMN_MAP: Record<string, string> = {
  'type': 'Type',
  'name': 'Name',
  'employee id': 'Employee ID',
  'employeeid': 'Employee ID',
  'employee_id': 'Employee ID',
  'employee': 'Employee ID',
  'emp id': 'Employee ID',
  'phone': 'Phone',
  'phone number': 'Phone',
  'ph': 'Phone',
  'mobile': 'Phone',
  'lobby': 'Lobby',
  'hq': 'Lobby',
  'depot': 'Lobby',
  'headquarters': 'Lobby',
};

function normalizeHeader(header: string): string {
  return COLUMN_MAP[header.toLowerCase().trim()] || header.trim();
}

// POST - Import staff members from Excel/CSV file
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

    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file provided. Please upload an Excel or CSV file.' }, { status: 400 });
    }

    // Validate file type
    const allowedExtensions = ['.xlsx', '.xls', '.csv'];
    const fileName = file.name.toLowerCase();
    const hasValidExtension = allowedExtensions.some((ext) => fileName.endsWith(ext));

    const allowedMimeTypes = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
      'text/csv',
      'application/csv',
    ];

    if (!hasValidExtension && !allowedMimeTypes.includes(file.type)) {
      return NextResponse.json(
        { error: 'Invalid file type. Please upload .xlsx, .xls, or .csv files only.' },
        { status: 400 }
      );
    }

    // Check file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: 'File is too large. Maximum file size is 5MB.' }, { status: 400 });
    }

    // Read file buffer
    const buffer = Buffer.from(await file.arrayBuffer());

    // Parse the file
    let workbook: XLSX.WorkBook;
    try {
      workbook = XLSX.read(buffer, { type: 'buffer' });
    } catch {
      return NextResponse.json(
        { error: 'Failed to parse the file. Please ensure it is a valid Excel or CSV file.' },
        { status: 400 }
      );
    }

    // Get the first sheet
    const sheetName = workbook.SheetNames[0];
    if (!sheetName) {
      return NextResponse.json({ error: 'The file contains no sheets.' }, { status: 400 });
    }

    const worksheet = workbook.Sheets[sheetName];
    const rawData = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, { defval: '' });

    if (!rawData || rawData.length === 0) {
      return NextResponse.json({ error: 'The file is empty or contains no data rows.' }, { status: 400 });
    }

    // Normalize headers
    const normalizedData = rawData.map((row) => {
      const newRow: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(row)) {
        const normalizedKey = normalizeHeader(key);
        newRow[normalizedKey] = value;
      }
      return newRow;
    });

    // Validate that required columns exist
    const firstRow = normalizedData[0];
    const hasType = 'Type' in firstRow;
    const hasEmployeeId = 'Employee ID' in firstRow;

    if (!hasType || !hasEmployeeId) {
      const missing: string[] = [];
      if (!hasType) missing.push('Type');
      if (!hasEmployeeId) missing.push('Employee ID');
      return NextResponse.json(
        {
          error: `Missing required column(s): ${missing.join(', ')}. Expected columns: Type, Employee ID, Name (optional), Phone (optional), Lobby (optional).`,
        },
        { status: 400 }
      );
    }

    // Process rows
    let imported = 0;
    let skipped = 0;
    const errors: { row: number; message: string } = [];

    // Fetch existing staff for this user to do in-memory duplicate checking
    const existingStaff = await db.staffMember.findMany({
      where: { userId: payload.userId },
      select: { type: true, employeeId: true },
    });
    const existingKeys = new Set(existingStaff.map((s) => `${s.type}:${s.employeeId}`));

    const recordsToCreate: {
      type: string;
      name: string | null;
      employeeId: string;
      phone: string | null;
      lobby: string | null;
    }[] = [];

    for (let i = 0; i < normalizedData.length; i++) {
      const row = normalizedData[i];
      const rowNum = i + 2; // Excel row numbers start at 2 (1 is header)

      // Skip completely empty rows
      const allEmpty = Object.values(row).every(
        (val) => val === '' || val === null || val === undefined
      );
      if (allEmpty) {
        continue;
      }

      const rawType = String(row['Type'] ?? '').trim();
      const rawName = String(row['Name'] ?? '').trim();
      const rawEmployeeId = String(row['Employee ID'] ?? '').trim();
      const rawPhone = String(row['Phone'] ?? '').trim();
      const rawLobby = String(row['Lobby'] ?? '').trim();

      // Validate type
      if (!rawType) {
        errors.push({ row: rowNum, message: 'Missing Type' });
        continue;
      }

      const normalizedType = rawType.toUpperCase();
      if (!VALID_TYPES.includes(normalizedType)) {
        errors.push({
          row: rowNum,
          message: `Invalid Type "${rawType}". Must be LP, ALP, or CLI.`,
        });
        continue;
      }

      // Validate employee ID
      if (!rawEmployeeId) {
        errors.push({ row: rowNum, message: 'Missing Employee ID' });
        continue;
      }

      // Check for duplicates (both existing DB records and within the same import)
      const key = `${normalizedType}:${rawEmployeeId}`;
      if (existingKeys.has(key)) {
        skipped++;
        continue;
      }

      // Track duplicates within the current batch
      const alreadyInBatch = recordsToCreate.some(
        (r) => r.type === normalizedType && r.employeeId === rawEmployeeId
      );
      if (alreadyInBatch) {
        skipped++;
        continue;
      }

      recordsToCreate.push({
        type: normalizedType,
        name: rawName || null,
        employeeId: rawEmployeeId,
        phone: rawPhone || null,
        lobby: rawLobby || null,
      });

      // Add to existingKeys to catch further duplicates within the file
      existingKeys.add(key);
    }

    // Insert all valid records
    if (recordsToCreate.length > 0) {
      await db.staffMember.createMany({
        data: recordsToCreate.map((record) => ({
          userId: payload.userId,
          ...record,
        })),
      });
      imported = recordsToCreate.length;
    }

    return NextResponse.json({
      success: true,
      imported,
      skipped,
      errors: errors.length > 0 ? errors : undefined,
      total: rawData.length,
    });
  } catch (error) {
    console.error('Staff import error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
