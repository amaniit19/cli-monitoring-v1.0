import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { db } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get('token');
    const userId = searchParams.get('userId');

    if (!token) {
      return new NextResponse('Missing token', { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload) {
      return new NextResponse('Invalid token', { status: 401 });
    }

    if (!userId) {
      return new NextResponse('Missing userId', { status: 400 });
    }

    // Only admin can view summaries, or the user themselves
    if (payload.role !== 'ADMIN' && payload.userId !== userId) {
      return new NextResponse('Forbidden', { status: 403 });
    }

    // Fetch user info
    const user = await db.user.findUnique({
      where: { id: userId },
      select: { name: true, employeeId: true, hq: true, createdAt: true },
    });

    if (!user) {
      return new NextResponse('User not found', { status: 404 });
    }

    // Get period stats
    const now = new Date();
    const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);

    const [fpReports, amReports, thisMonthFp, thisMonthAm, lastMonthFp, lastMonthAm] = await Promise.all([
      db.footPlateReport.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 20,
        select: {
          reportingTime: true, crewName: true, lpName: true, alpName: true, trainNo: true, section: true,
          fromStation: true, toStation: true, signalCheck: true, dayNight: true,
          createdAt: true, status: true,
        },
      }),
      db.ambushReport.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 20,
        select: {
          date: true, cug: true, ba: true, speedCheck: true, overspeed: true,
          whistlingCheck: true, callOut: true, remarks: true, status: true,
          createdAt: true,
        },
      }),
      db.footPlateReport.count({ where: { userId, createdAt: { gte: thisMonthStart } } }),
      db.ambushReport.count({ where: { userId, createdAt: { gte: thisMonthStart } } }),
      db.footPlateReport.count({ where: { userId, createdAt: { gte: lastMonthStart, lt: thisMonthStart } } }),
      db.ambushReport.count({ where: { userId, createdAt: { gte: lastMonthStart, lt: thisMonthStart } } }),
    ]);

    const totalFp = await db.footPlateReport.count({ where: { userId } });
    const totalAm = await db.ambushReport.count({ where: { userId } });

    // Combine recent reports
    const recentReports = [
      ...fpReports.map((r) => ({ type: 'footplate' as const, ...r })),
      ...amReports.map((r) => ({ type: 'ambush' as const, ...r })),
    ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 15);

    const generatedAt = new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
    const period = `${now.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}`;

    // Generate HTML
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>CLI Inspection Summary - ${user.name}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Segoe UI', system-ui, sans-serif; padding: 2rem; color: #1a1a1a; background: #fff; }
    @media print { body { padding: 1rem; } .no-print { display: none; } }
    .header { border-bottom: 3px solid #1a5c33; padding-bottom: 1rem; margin-bottom: 1.5rem; }
    .header h1 { font-size: 1.5rem; color: #1a5c33; margin-bottom: 0.25rem; }
    .header p { color: #666; font-size: 0.9rem; }
    .meta { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1rem; margin-bottom: 1.5rem; }
    .meta-item { background: #f8f9fa; border-radius: 8px; padding: 0.75rem 1rem; border-left: 4px solid #1a5c33; }
    .meta-item .label { font-size: 0.75rem; color: #888; text-transform: uppercase; letter-spacing: 0.05em; }
    .meta-item .value { font-size: 1.25rem; font-weight: 700; margin-top: 0.25rem; }
    .meta-item .sub { font-size: 0.75rem; color: #888; margin-top: 0.125rem; }
    table { width: 100%; border-collapse: collapse; margin-top: 1rem; font-size: 0.85rem; }
    th { background: #1a5c33; color: #fff; padding: 0.5rem 0.75rem; text-align: left; font-weight: 600; font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.03em; }
    td { padding: 0.5rem 0.75rem; border-bottom: 1px solid #eee; }
    tr:nth-child(even) { background: #f8f9fa; }
    .badge { display: inline-block; padding: 0.125rem 0.5rem; border-radius: 999px; font-size: 0.7rem; font-weight: 600; }
    .badge-submitted { background: #dbeafe; color: #1d4ed8; }
    .badge-reviewed { background: #dcfce7; color: #15803d; }
    .badge-flagged { background: #fee2e2; color: #dc2626; }
    .badge-day { background: #d1fae5; color: #065f46; }
    .badge-night { background: #e0f2fe; color: #075985; }
    .footer { margin-top: 2rem; padding-top: 1rem; border-top: 1px solid #ddd; display: flex; justify-content: space-between; font-size: 0.75rem; color: #999; }
    .section-title { font-size: 1rem; font-weight: 700; margin: 1.5rem 0 0.5rem; color: #333; }
  </style>
</head>
<body>
  <div class="header">
    <h1>CLI Inspection Summary Report</h1>
    <p>Chief Loco Inspector Performance Report &bull; Indian Railways</p>
  </div>

  <div class="meta">
    <div class="meta-item">
      <div class="label">Inspector Name</div>
      <div class="value">${user.name}</div>
    </div>
    <div class="meta-item">
      <div class="label">Employee ID</div>
      <div class="value">${user.employeeId}</div>
    </div>
    <div class="meta-item">
      <div class="label">Headquarters</div>
      <div class="value">${user.hq || 'N/A'}</div>
    </div>
    <div class="meta-item">
      <div class="label">Period</div>
      <div class="value">${period}</div>
      <div class="sub">Generated: ${generatedAt}</div>
    </div>
  </div>

  <div class="meta">
    <div class="meta-item">
      <div class="label">Total Foot Plate</div>
      <div class="value">${totalFp}</div>
      <div class="sub">All time</div>
    </div>
    <div class="meta-item">
      <div class="label">Total Ambush</div>
      <div class="value">${totalAm}</div>
      <div class="sub">All time</div>
    </div>
    <div class="meta-item">
      <div class="label">This Month FP</div>
      <div class="value">${thisMonthFp}</div>
      <div class="sub">vs ${lastMonthFp} last month</div>
    </div>
    <div class="meta-item">
      <div class="label">This Month Ambush</div>
      <div class="value">${thisMonthAm}</div>
      <div class="sub">vs ${lastMonthAm} last month</div>
    </div>
  </div>

  <div class="section-title">Recent Inspection Reports (Last 15)</div>
  <table>
    <thead>
      <tr>
        <th>Date</th>
        <th>Type</th>
        <th>Details</th>
        <th>Status</th>
      </tr>
    </thead>
    <tbody>
      ${recentReports.map((r) => {
        if (r.type === 'footplate') {
          return `<tr>
            <td>${new Date(r.reportingTime).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
            <td><span class="badge badge-day">Foot Plate</span></td>
            <td>${r.lpName || r.crewName} (LP) / ${r.alpName || '-'} (ALP) | Train ${r.trainNo} | ${r.section} | ${r.fromStation}→${r.toStation} | ${r.signalCheck || 'normal'}</td>
            <td><span class="badge badge-${r.status || 'submitted'}">${(r.status || 'submitted').charAt(0).toUpperCase() + (r.status || 'submitted').slice(1)}</span></td>
          </tr>`;
        }
        const checks = [];
        if (r.cug) checks.push('CUG');
        if (r.ba) checks.push('BA');
        if (r.speedCheck) checks.push('Speed');
        if (r.overspeed) checks.push('⚠ Overspeed');
        return `<tr>
          <td>${new Date(r.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
          <td><span class="badge badge-night">Ambush</span></td>
          <td>${checks.length > 0 ? checks.join(', ') : 'No checks'}${r.overspeed ? ' <strong style="color:#dc2626">OVERSPEED</strong>' : ''}${r.remarks ? ' | ' + r.remarks : ''}</td>
          <td><span class="badge badge-${r.status || 'submitted'}">${(r.status || 'submitted').charAt(0).toUpperCase() + (r.status || 'submitted').slice(1)}</span></td>
        </tr>`;
      }).join('')}
      ${recentReports.length === 0 ? '<tr><td colspan="4" style="text-align:center;color:#999;padding:2rem;">No reports found</td></tr>' : ''}
    </tbody>
  </table>

  <div class="footer">
    <span>CLI Work Monitoring System &bull; Railway Inspection Report</span>
    <span>Member since: ${new Date(user.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}</span>
  </div>

  <div class="no-print" style="margin-top:1.5rem;text-align:center;">
    <button onclick="window.print()" style="padding:0.5rem 1.5rem;background:#1a5c33;color:#fff;border:none;border-radius:6px;cursor:pointer;font-size:0.9rem;">Print / Save as PDF</button>
  </div>
</body>
</html>`;

    return new NextResponse(html, {
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  } catch (error) {
    console.error('CLI summary error:', error);
    return new NextResponse('Internal server error', { status: 500 });
  }
}
