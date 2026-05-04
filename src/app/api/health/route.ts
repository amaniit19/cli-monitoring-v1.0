import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import packageJson from '@/../package.json';

const startTime = Date.now();

export async function GET() {
  try {
    // Check database connectivity
    let databaseStatus = 'connected';
    try {
      await db.$queryRaw`SELECT 1`;
    } catch {
      databaseStatus = 'disconnected';
    }

    // Process memory usage
    const memoryUsage = process.memoryUsage();
    const formatBytes = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(2)} MB`;

    // Determine overall status
    const status = databaseStatus === 'connected' ? 'ok' : 'degraded';

    return NextResponse.json({
      status,
      uptime: Math.floor((Date.now() - startTime) / 1000),
      timestamp: new Date().toISOString(),
      version: packageJson.version,
      database: databaseStatus,
      memory: {
        rss: formatBytes(memoryUsage.rss),
        heapUsed: formatBytes(memoryUsage.heapUsed),
        heapTotal: formatBytes(memoryUsage.heapTotal),
        external: formatBytes(memoryUsage.external),
      },
      cache: {
        initialized: true,
        description: 'In-memory cache with TTL (api: 5min, dashboard: 2min, user: 10min)',
      },
    });
  } catch (error) {
    console.error('Health check failed:', error);
    return NextResponse.json(
      {
        status: 'degraded',
        uptime: Math.floor((Date.now() - startTime) / 1000),
        timestamp: new Date().toISOString(),
        version: packageJson.version,
        error: 'Health check encountered an error',
      },
      { status: 503 }
    );
  }
}
