import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { db } from '@/lib/db';
import packageJson from '@/../package.json';

const startTime = Date.now();

interface CheckResult {
  endpoint: string;
  status: number;
  responseTime: number;
  note?: string;
}

async function testEndpoint(url: string, expectedOk = false): Promise<CheckResult> {
  const start = Date.now();
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    const responseTime = Date.now() - start;
    const status = res.status;
    let note: string | undefined;
    if (status === 401 && !expectedOk) note = 'Expected unauthorized without token';
    else if (status === 401 && expectedOk) note = 'Unexpected unauthorized';
    return { endpoint: url.replace('http://localhost:3000', ''), status, responseTime, note };
  } catch {
    return { endpoint: url.replace('http://localhost:3000', ''), status: 0, responseTime: Date.now() - start, note: 'Connection failed' };
  }
}

async function countRecords(model: string): Promise<number> {
  try {
    return await (db as any)[model].count();
  } catch {
    return 0;
  }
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

    const BASE = 'http://localhost:3000';

    // 1. Database check
    let dbStatus = 'healthy';
    let dbResponseTime = 0;
    try {
      const dbStart = Date.now();
      await db.$queryRaw`SELECT 1`;
      dbResponseTime = Date.now() - dbStart;
    } catch {
      dbStatus = 'critical';
    }

    // 2. Memory check
    const mem = process.memoryUsage();
    const heapUtil = (mem.heapUsed / mem.heapTotal) * 100;
    let memStatus = 'healthy';
    if (heapUtil > 90) memStatus = 'critical';
    else if (heapUtil > 70) memStatus = 'warning';

    const formatMB = (b: number) => `${(b / 1024 / 1024).toFixed(1)} MB`;

    // 3. Uptime
    const uptimeSec = Math.floor((Date.now() - startTime) / 1000);
    const uptimeD = Math.floor(uptimeSec / 86400);
    const uptimeH = Math.floor((uptimeSec % 86400) / 3600);
    const uptimeM = Math.floor((uptimeSec % 3600) / 60);

    // 4. API endpoint health checks (parallel)
    const endpoints = await Promise.all([
      testEndpoint(`${BASE}/api/health`, true),
      testEndpoint(`${BASE}/api/auth/me`),
      testEndpoint(`${BASE}/api/auth/login`),
      testEndpoint(`${BASE}/api/announcements`, true),
      testEndpoint(`${BASE}/api/admin/dashboard`),
      testEndpoint(`${BASE}/api/dev/master-data`),
    ]);

    const failedEndpoints = endpoints.filter(e => e.status >= 500 || e.status === 0);
    const apiStatus = failedEndpoints.length === 0 ? 'healthy' : 'degraded';

    // 5. Data integrity - count all tables
    const tableNames = [
      { name: 'User', model: 'user' },
      { name: 'FootPlateReport', model: 'footPlateReport' },
      { name: 'AmbushReport', model: 'ambushReport' },
      { name: 'CounselingReport', model: 'counselingReport' },
      { name: 'SpeedometerCheck', model: 'speedometerCheck' },
      { name: 'CrewMember', model: 'crewMember' },
      { name: 'StaffMember', model: 'staffMember' },
      { name: 'DirectMessage', model: 'directMessage' },
      { name: 'Reminder', model: 'reminder' },
      { name: 'AuditLog', model: 'auditLog' },
    ];
    const tableCounts = await Promise.all(tableNames.map(async t => ({
      name: t.name,
      count: await countRecords(t.model),
    })));
    const totalRecords = tableCounts.reduce((s, t) => s + t.count, 0);

    // 6. Version info
    let nextVersion = 'unknown';
    let prismaVersion = 'unknown';
    try {
      const pkg = await import('next/package.json', { with: { type: 'json' } });
      nextVersion = pkg.default?.version || 'unknown';
    } catch { /* ignore */ }
    try {
      const { Prisma } = await import('@prisma/client');
      prismaVersion = Prisma.prismaVersion?.client || 'unknown';
    } catch { /* ignore */ }

    const overallStatus = dbStatus === 'critical' || apiStatus === 'critical' || memStatus === 'critical'
      ? 'critical'
      : dbStatus === 'warning' || apiStatus === 'degraded' || memStatus === 'warning'
        ? 'degraded'
        : 'healthy';

    const healthyCount = [dbStatus, memStatus, apiStatus, 'healthy', 'healthy', 'healthy'].filter(s => s === 'healthy').length;

    return NextResponse.json({
      timestamp: new Date().toISOString(),
      overall: overallStatus,
      checks: {
        database: {
          status: dbStatus,
          responseTime: dbResponseTime,
          details: { provider: 'SQLite', tables: tableNames.length, totalRecords },
        },
        memory: {
          status: memStatus,
          details: {
            rss: formatMB(mem.rss),
            heapUsed: formatMB(mem.heapUsed),
            heapTotal: formatMB(mem.heapTotal),
            heapUtilization: Math.round(heapUtil * 10) / 10,
            external: formatMB(mem.external),
          },
        },
        uptime: {
          status: 'healthy',
          details: { seconds: uptimeSec, formatted: `${uptimeD}d ${uptimeH}h ${uptimeM}m` },
        },
        apiEndpoints: {
          status: apiStatus,
          testedEndpoints: endpoints.length,
          passedEndpoints: endpoints.filter(e => e.status < 500 && e.status !== 0).length,
          failedEndpoints: failedEndpoints.map(e => e.endpoint),
          details: endpoints,
        },
        dataIntegrity: {
          status: totalRecords > 0 ? 'healthy' : 'warning',
          details: { tables: tableCounts, totalRecords },
        },
        version: {
          status: 'healthy',
          details: { app: packageJson.version, next: nextVersion, prisma: prismaVersion, node: process.version },
        },
      },
      summary: { total: 6, healthy: healthyCount, warning: 6 - healthyCount - (overallStatus === 'critical' ? 1 : 0), critical: overallStatus === 'critical' ? 1 : 0 },
    });
  } catch (error) {
    console.error('Health check error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
