import { z } from 'zod';

// Common validation schemas
export const schemas = {
  login: z.object({
    employeeId: z.string().min(1, 'Employee ID is required').max(50).trim(),
    password: z.string().min(1, 'Password is required').max(100),
  }),

  signup: z.object({
    name: z.string().min(2, 'Name must be at least 2 characters').max(100).trim(),
    employeeId: z.string().min(1, 'Employee ID is required').max(50).trim(),
    phone: z.string().min(10, 'Phone must be at least 10 digits').max(15).regex(/^[0-9+]-?$/, 'Invalid phone format'),
    password: z.string().min(6, 'Password must be at least 6 characters').max(100),
    hq: z.string().max(100).optional(),
    email: z.string().email('Invalid email format').max(200).optional().or(z.literal('')),
  }),

  footPlate: z.object({
    lpName: z.string().min(1, 'LP name is required').max(200).trim(),
    alpName: z.string().min(1, 'ALP name is required').max(200).trim(),
    nominatedType: z.enum(['nominated', 'other']),
    gradation: z.string().max(50).optional(),
    trainType: z.enum(['goods', 'pass']),
    trainNo: z.string().min(1, 'Train number is required').max(20).trim(),
    locoNo: z.string().min(1, 'Loco number is required').max(20).trim(),
    section: z.string().min(1, 'Section is required').max(100).trim(),
    fromStation: z.string().min(1, 'From station is required').max(100).trim(),
    toStation: z.string().min(1, 'To station is required').max(100).trim(),
    fromTime: z.string().min(1, 'From time is required'),
    signalCheck: z.enum(['normal', 'abnormal', 'not_checked']).optional(),
    dayNight: z.enum(['day', 'night', 'wee_hours']).optional(),
    notes: z.string().max(2000).optional(),
  }),

  ambush: z.object({
    lpName: z.string().min(1, 'LP name is required').max(200).trim(),
    alpName: z.string().min(1, 'ALP name is required').max(200).trim(),
    date: z.string().min(1, 'Date is required'),
    remarks: z.string().max(2000).optional(),
    notes: z.string().max(2000).optional(),
  }),

  counseling: z.object({
    date: z.string().min(1, 'Date is required'),
    title: z.string().min(1, 'Title is required').max(200).trim(),
    place: z.string().max(200).optional(),
    description: z.string().min(1, 'Description is required').max(5000).trim(),
  }),

  speedometer: z.object({
    date: z.string().min(1, 'Date is required'),
    section: z.string().min(1, 'Section is required').max(100).trim(),
    count: z.number().int().min(1, 'Count must be at least 1').max(999),
    note: z.string().max(1000).optional(),
  }),

  reportStatus: z.object({
    status: z.enum(['submitted', 'reviewed', 'flagged']),
  }),

  userUpdate: z.object({
    name: z.string().min(2).max(100).trim().optional(),
    phone: z.string().min(10).max(15).optional(),
    email: z.string().email().max(200).optional().or(z.literal('')),
    hq: z.string().max(100).optional(),
  }),

  passwordChange: z.object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z.string().min(6, 'New password must be at least 6 characters').max(100),
  }),

  message: z.object({
    receiverId: z.string().min(1, 'Receiver ID is required'),
    message: z.string().min(1, 'Message is required').max(5000).trim(),
  }),

  reminder: z.object({
    receiverId: z.string().min(1, 'Receiver ID is required'),
    message: z.string().min(1, 'Message is required').max(5000).trim(),
    method: z.enum(['all', 'sms', 'email', 'inapp']).optional(),
  }),
};

export type SchemaName = keyof typeof schemas;

export function validateInput<T>(schemaName: SchemaName, data: unknown): { success: true; data: T } | { success: false; errors: string[] } {
  const schema = schemas[schemaName];
  const result = schema.safeParse(data);

  if (result.success) {
    return { success: true, data: result.data as T };
  }

  const errors = result.error.errors.map(e => `${e.path.join('.')}: ${e.message}`);
  return { success: false, errors };
}

// Sanitize string inputs to prevent XSS
export function sanitizeString(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
}

// Validate pagination parameters
export function parsePagination(params: URLSearchParams): { limit: number; offset: number } {
  const limit = Math.min(Math.max(parseInt(params.get('limit') || '50', 10) || 50, 1), 200);
  const offset = Math.max(parseInt(params.get('offset') || '0', 10) || 0, 0);
  return { limit, offset };
}

// Validate date range parameters
export function parseDateRange(params: URLSearchParams): { startDate?: Date; endDate?: Date } {
  const result: { startDate?: Date; endDate?: Date } = {};

  const startDate = params.get('startDate');
  const endDate = params.get('endDate');

  if (startDate) {
    const d = new Date(startDate);
    if (!isNaN(d.getTime())) result.startDate = d;
  }
  if (endDate) {
    const d = new Date(endDate);
    if (!isNaN(d.getTime())) result.endDate = new Date(d.getTime() + 86400000); // Include end date
  }

  return result;
}
