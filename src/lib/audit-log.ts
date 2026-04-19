import { db } from '@/lib/db';
import { headers } from 'next/headers';

interface AuditLogEntry {
  userId?: string;
  action: string;
  resource?: string;
  resourceId?: string;
  details?: Record<string, unknown>;
}

export async function logAudit(entry: AuditLogEntry): Promise<void> {
  try {
    let ipAddress = 'unknown';
    let userAgent = 'unknown';
    
    try {
      const headersList = await headers();
      ipAddress = headersList.get('x-forwarded-for') || 
                   headersList.get('x-real-ip') || 
                   'unknown';
      userAgent = headersList.get('user-agent') || 'unknown';
    } catch {
      // headers() might not be available in all contexts
    }

    await db.auditLog.create({
      data: {
        userId: entry.userId || null,
        action: entry.action,
        resource: entry.resource || null,
        resourceId: entry.resourceId || null,
        details: entry.details ? JSON.stringify(entry.details) : null,
        ipAddress,
        userAgent: userAgent.substring(0, 500), // Truncate long user agents
      },
    });
  } catch (error) {
    // Never let audit logging fail the main operation
    console.error('Audit log failed:', error);
  }
}

// Pre-defined action types for type safety
export const AuditActions = {
  // Auth
  LOGIN: 'LOGIN',
  LOGIN_FAILED: 'LOGIN_FAILED',
  LOGOUT: 'LOGOUT',
  SIGNUP: 'SIGNUP',
  
  // Reports
  CREATE_FOOT_PLATE: 'CREATE_FOOT_PLATE',
  UPDATE_FOOT_PLATE_STATUS: 'UPDATE_FOOT_PLATE_STATUS',
  DELETE_FOOT_PLATE: 'DELETE_FOOT_PLATE',
  CREATE_AMBUSH: 'CREATE_AMBUSH',
  UPDATE_AMBUSH_STATUS: 'UPDATE_AMBUSH_STATUS',
  DELETE_AMBUSH: 'DELETE_AMBUSH',
  CREATE_COUNSELING: 'CREATE_COUNSELING',
  UPDATE_COUNSELING_STATUS: 'UPDATE_COUNSELING_STATUS',
  DELETE_COUNSELING: 'DELETE_COUNSELING',
  CREATE_SPEEDOMETER: 'CREATE_SPEEDOMETER',
  UPDATE_SPEEDOMETER_STATUS: 'UPDATE_SPEEDOMETER_STATUS',
  DELETE_SPEEDOMETER: 'DELETE_SPEEDOMETER',
  
  // Admin
  CREATE_USER: 'CREATE_USER',
  UPDATE_USER: 'UPDATE_USER',
  DEACTIVATE_USER: 'DEACTIVATE_USER',
  RESET_PASSWORD: 'RESET_PASSWORD',
  EXPORT_DATA: 'EXPORT_DATA',
  SEED_DATA: 'SEED_DATA',
  
  // System
  BACKUP_CREATED: 'BACKUP_CREATED',
  BACKUP_RESTORED: 'BACKUP_RESTORED',
} as const;
