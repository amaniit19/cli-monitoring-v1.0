import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { db } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    let token = request.headers.get('Authorization')?.replace('Bearer ', '') || searchParams.get('token') || '';
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const type = searchParams.get('type') || 'all';
    const dateFrom = searchParams.get('dateFrom');
    const dateTo = searchParams.get('dateTo');

    // Build where clauses
    const fpWhere: Record<string, unknown> = {};
    const amWhere: Record<string, unknown> = {};
    const csWhere: Record<string, unknown> = {};
    const spWhere: Record<string, unknown> = {};

    if (payload.role !== 'ADMIN') {
      fpWhere.userId = payload.userId;
      amWhere.userId = payload.userId;
      csWhere.userId = payload.userId;
      spWhere.userId = payload.userId;
    }

    if (dateFrom || dateTo) {
      const from = dateFrom ? new Date(dateFrom) : undefined;
      const to = dateTo ? new Date(dateTo + 'T23:59:59') : undefined;

      if (from || to) {
        const dateFilter: Record<string, unknown> = {};
        if (from) dateFilter.gte = from;
        if (to) dateFilter.lte = to;
        fpWhere.reportingTime = { ...dateFilter };
        amWhere.date = { ...dateFilter };
        csWhere.date = { ...dateFilter };
        spWhere.date = { ...dateFilter };
      }
    }

    const [fpReports, amReports, counselingReports, speedometerReports] = await Promise.all([
      type === 'all' || type === 'footplate'
        ? db.footPlateReport.findMany({
            where: fpWhere,
            include: { user: { select: { name: true, employeeId: true, hq: true } } },
            orderBy: { reportingTime: 'desc' },
          })
        : [],
      type === 'all' || type === 'ambush'
        ? db.ambushReport.findMany({
            where: amWhere,
            include: { user: { select: { name: true, employeeId: true, hq: true } } },
            orderBy: { date: 'desc' },
          })
        : [],
      type === 'all' || type === 'counseling'
        ? db.counselingReport.findMany({
            where: csWhere,
            include: { user: { select: { name: true, employeeId: true, hq: true } } },
            orderBy: { date: 'desc' },
          })
        : [],
      type === 'all' || type === 'speedometer'
        ? db.speedometerCheck.findMany({
            where: spWhere,
            include: { user: { select: { name: true, employeeId: true, hq: true } } },
            orderBy: { date: 'desc' },
          })
        : [],
    ]);

    // Generate HTML for PDF
    const html = generatePDFHTML(fpReports, amReports, counselingReports, speedometerReports, type, dateFrom, dateTo, payload.role === 'ADMIN');

    return new NextResponse(html, {
      headers: {
        'Content-Type': 'text/html',
        'Content-Disposition': `inline; filename="cli-reports-${new Date().toISOString().split('T')[0]}.pdf"`,
      },
    });
  } catch (error) {
    console.error('PDF export error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

function formatDateStr(date: Date): string {
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function generatePDFHTML(
  fpReports: Array<{
    reportingTime: Date; crewName: string; lpName: string; alpName: string; trainType: string; trainNo: string; locoNo: string;
    section: string; fromStation: string; toStation: string; signalCheck: string | null;
    availableTime: string | null; dayNight: string | null; user?: { name: string; employeeId: string; hq: string | null };
  }>,
  amReports: Array<{
    date: Date; crewName: string; lpName: string; alpName: string; cug: boolean; ba: boolean; callOut: boolean; whistlingCheck: boolean;
    speedCheck: boolean; securingLoad: boolean; shunting: boolean; automaticSignal: boolean;
    unauthorizedPerson: boolean; rsValveHandling: boolean; bagPacking: boolean;
    runningRoomInspection: boolean; cvvrs: boolean; overspeed: boolean; remarks: string | null;
    user?: { name: string; employeeId: string; hq: string | null };
  }>,
  counselingReports: Array<{
    date: Date; title: string; place: string | null; photoUrl: string | null; description: string; status: string;
    user?: { name: string; employeeId: string; hq: string | null };
  }>,
  speedometerReports: Array<{
    date: Date; section: string; count: number; note: string | null; status: string;
    user?: { name: string; employeeId: string; hq: string | null };
  }>,
  type: string,
  dateFrom: string | null,
  dateTo: string | null,
  isAdmin: boolean,
): string {
  const now = new Date();
  const dateRange = dateFrom && dateTo ? `${formatDateStr(new Date(dateFrom))} to ${formatDateStr(new Date(dateTo))}` : dateFrom ? `From ${formatDateStr(new Date(dateFrom))}` : dateTo ? `Until ${formatDateStr(new Date(dateTo))}` : 'All time';

  const typeLabels: Record<string, string> = {
    all: 'All Reports',
    footplate: 'Foot Plate Reports',
    ambush: 'Ambush Reports',
    counseling: 'Counseling Reports',
    speedometer: 'Speedometer Reports',
  };
  const reportType = typeLabels[type] || 'Reports';
  const totalReports = fpReports.length + amReports.length + counselingReports.length + speedometerReports.length;

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>CLI Work Monitoring - Report Export</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: Arial, Helvetica, sans-serif; font-size: 11pt; color: #1a1a1a; padding: 40px; }
    .header { text-align: center; border-bottom: 3px solid #1a5c33; padding-bottom: 16px; margin-bottom: 24px; }
    .header h1 { font-size: 20pt; color: #1a5c33; margin-bottom: 4px; }
    .header .subtitle { font-size: 10pt; color: #666; }
    .meta { display: flex; justify-content: space-between; margin-bottom: 20px; font-size: 9pt; color: #666; flex-wrap: wrap; gap: 8px; }
    .section { margin-bottom: 28px; page-break-inside: avoid; }
    .section h2 { font-size: 13pt; color: #1a5c33; border-bottom: 1px solid #ddd; padding-bottom: 6px; margin-bottom: 10px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 16px; font-size: 9pt; }
    th { background: #1a5c33; color: white; padding: 8px 10px; text-align: left; font-weight: 600; }
    td { padding: 6px 10px; border-bottom: 1px solid #eee; vertical-align: top; }
    tr:nth-child(even) { background: #f8f8f8; }
    .badge-pass { background: #d4edda; color: #155724; padding: 2px 6px; border-radius: 3px; font-size: 8pt; font-weight: 600; }
    .badge-fail { background: #f8d7da; color: #721c24; padding: 2px 6px; border-radius: 3px; font-size: 8pt; font-weight: 600; }
    .badge-warn { background: #fff3cd; color: #856404; padding: 2px 6px; border-radius: 3px; font-size: 8pt; font-weight: 600; }
    .badge-info { background: #d1ecf1; color: #0c5460; padding: 2px 6px; border-radius: 3px; font-size: 8pt; font-weight: 600; }
    .summary { background: #f0f7f0; border: 1px solid #1a5c33; border-radius: 6px; padding: 12px 16px; margin-bottom: 24px; }
    .summary p { margin: 4px 0; font-size: 10pt; }
    .summary-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 24px; }
    .summary-card { background: #f0f7f0; border: 1px solid #c3ddd0; border-radius: 6px; padding: 10px 14px; text-align: center; }
    .summary-card .count { font-size: 18pt; font-weight: 700; color: #1a5c33; }
    .summary-card .label { font-size: 8pt; color: #666; margin-top: 2px; }
    .counseling-card { border: 1px solid #e0e0e0; border-radius: 6px; padding: 12px 16px; margin-bottom: 12px; page-break-inside: avoid; }
    .counseling-card h3 { font-size: 11pt; color: #1a5c33; margin-bottom: 4px; }
    .counseling-card .meta-row { font-size: 9pt; color: #666; margin-bottom: 6px; }
    .counseling-card .desc { font-size: 9pt; line-height: 1.5; color: #333; }
    .counseling-card img { max-width: 300px; max-height: 200px; border: 1px solid #ddd; border-radius: 4px; margin-top: 8px; }
    .footer { margin-top: 40px; text-align: center; font-size: 8pt; color: #999; border-top: 1px solid #eee; padding-top: 12px; }
    @media print {
      body { padding: 20px; }
      .no-print { display: none; }
      .section { page-break-inside: avoid; }
      .counseling-card { page-break-inside: avoid; }
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>🚂 CLI Work Monitoring System</h1>
    <div class="subtitle">Indian Railways — Chief Loco Inspector Reports</div>
  </div>

  <div class="meta">
    <span>Report Type: <strong>${reportType}</strong></span>
    <span>Date Range: <strong>${dateRange}</strong></span>
    <span>Generated: <strong>${formatDateStr(now)} at ${now.toLocaleTimeString('en-IN')}</strong></span>
    <span>Scope: <strong>${isAdmin ? 'All CLIs' : 'Own Reports'}</strong></span>
  </div>

  <div class="summary-grid">
    <div class="summary-card">
      <div class="count">${fpReports.length}</div>
      <div class="label">Foot Plate</div>
    </div>
    <div class="summary-card">
      <div class="count">${amReports.length}</div>
      <div class="label">Ambush</div>
    </div>
    <div class="summary-card">
      <div class="count">${counselingReports.length}</div>
      <div class="label">Counseling</div>
    </div>
    <div class="summary-card">
      <div class="count">${speedometerReports.length}</div>
      <div class="label">Speedometer</div>
    </div>
  </div>

  ${fpReports.length > 0 ? `
  <div class="section">
    <h2>Foot Plate Inspection Reports (${fpReports.length})</h2>
    <table>
      <thead>
        <tr>
          <th>Date/Time</th>
          <th>CLI Name</th>
          <th>LP Name</th>
          <th>ALP Name</th>
          <th>Train</th>
          <th>Loco</th>
          <th>Section</th>
          <th>From</th>
          <th>To</th>
          <th>Shift</th>
          <th>Signal</th>
          <th>Available</th>
        </tr>
      </thead>
      <tbody>
        ${fpReports.map((r) => `
          <tr>
            <td>${formatDateStr(new Date(r.reportingTime))}</td>
            <td>${r.user?.name || '-'}</td>
            <td>${r.lpName || r.crewName}</td>
            <td>${r.alpName || '-'}</td>
            <td>${r.trainNo} (${r.trainType})</td>
            <td>${r.locoNo}</td>
            <td>${r.section}</td>
            <td>${r.fromStation}</td>
            <td>${r.toStation}</td>
            <td>${r.dayNight || '-'}</td>
            <td><span class="${r.signalCheck === 'abnormal' ? 'badge-fail' : r.signalCheck === 'normal' ? 'badge-pass' : 'badge-warn'}">${r.signalCheck || '-'}</span></td>
            <td>${r.availableTime || '-'}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  </div>
  ` : ''}

  ${amReports.length > 0 ? `
  <div class="section">
    <h2>Ambush Inspection Reports (${amReports.length})</h2>
    <table>
      <thead>
        <tr>
          <th>Date</th>
          <th>CLI Name</th>
          <th>LP Name</th>
          <th>ALP Name</th>
          <th>CUG</th>
          <th>BA</th>
          <th>Call Out</th>
          <th>Whistling</th>
          <th>Speed</th>
          <th>Load</th>
          <th>Shunting</th>
          <th>Signal</th>
          <th>Unauth.</th>
          <th>RS Valve</th>
          <th>Bag</th>
          <th>Room</th>
          <th>CVVRS</th>
          <th>Overspeed</th>
          <th>Remarks</th>
        </tr>
      </thead>
      <tbody>
        ${amReports.map((r) => `
          <tr>
            <td>${formatDateStr(new Date(r.date))}</td>
            <td>${r.user?.name || '-'}</td>
            <td>${r.lpName || r.crewName || '-'}</td>
            <td>${r.alpName || '-'}</td>
            <td><span class="${r.cug ? 'badge-pass' : 'badge-fail'}">${r.cug ? '✓' : '✗'}</span></td>
            <td><span class="${r.ba ? 'badge-pass' : 'badge-fail'}">${r.ba ? '✓' : '✗'}</span></td>
            <td><span class="${r.callOut ? 'badge-pass' : 'badge-fail'}">${r.callOut ? '✓' : '✗'}</span></td>
            <td><span class="${r.whistlingCheck ? 'badge-pass' : 'badge-fail'}">${r.whistlingCheck ? '✓' : '✗'}</span></td>
            <td><span class="${r.speedCheck ? 'badge-pass' : 'badge-fail'}">${r.speedCheck ? '✓' : '✗'}</span></td>
            <td><span class="${r.securingLoad ? 'badge-pass' : 'badge-fail'}">${r.securingLoad ? '✓' : '✗'}</span></td>
            <td><span class="${r.shunting ? 'badge-pass' : 'badge-fail'}">${r.shunting ? '✓' : '✗'}</span></td>
            <td><span class="${r.automaticSignal ? 'badge-pass' : 'badge-fail'}">${r.automaticSignal ? '✓' : '✗'}</span></td>
            <td><span class="${!r.unauthorizedPerson ? 'badge-pass' : 'badge-warn'}">${r.unauthorizedPerson ? '⚠' : '✓'}</span></td>
            <td><span class="${r.rsValveHandling ? 'badge-pass' : 'badge-fail'}">${r.rsValveHandling ? '✓' : '✗'}</span></td>
            <td><span class="${r.bagPacking ? 'badge-pass' : 'badge-fail'}">${r.bagPacking ? '✓' : '✗'}</span></td>
            <td><span class="${r.runningRoomInspection ? 'badge-pass' : 'badge-fail'}">${r.runningRoomInspection ? '✓' : '✗'}</span></td>
            <td><span class="${r.cvvrs ? 'badge-pass' : 'badge-fail'}">${r.cvvrs ? '✓' : '✗'}</span></td>
            <td><span class="${!r.overspeed ? 'badge-pass' : 'badge-fail'}">${r.overspeed ? '⚠ Yes' : 'No'}</span></td>
            <td>${r.remarks || '-'}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  </div>
  ` : ''}

  ${counselingReports.length > 0 ? `
  <div class="section">
    <h2>Counseling Reports (${counselingReports.length})</h2>
    ${counselingReports.map((r) => `
    <div class="counseling-card">
      <div style="display: flex; justify-content: space-between; align-items: start;">
        <h3>${r.title}</h3>
        <span class="${r.status === 'flagged' ? 'badge-fail' : r.status === 'reviewed' ? 'badge-pass' : 'badge-info'}">${r.status.charAt(0).toUpperCase() + r.status.slice(1)}</span>
      </div>
      <div class="meta-row">
        <strong>Date:</strong> ${formatDateStr(new Date(r.date))}
        ${r.place ? `&nbsp;&nbsp;|&nbsp;&nbsp;<strong>Place:</strong> ${r.place}` : ''}
        &nbsp;&nbsp;|&nbsp;&nbsp;<strong>CLI:</strong> ${r.user?.name || '-'} ${r.user?.employeeId ? '(' + r.user.employeeId + ')' : ''}
      </div>
      <div class="desc">${r.description}</div>
      ${r.photoUrl ? `<img src="${r.photoUrl}" alt="Counseling Photo" onerror="this.style.display='none'" />` : ''}
    </div>
    `).join('')}
  </div>
  ` : ''}

  ${speedometerReports.length > 0 ? `
  <div class="section">
    <h2>Speedometer Checks (${speedometerReports.length})</h2>
    <table>
      <thead>
        <tr>
          <th>Date</th>
          <th>CLI Name</th>
          <th>Employee ID</th>
          <th>Section</th>
          <th>Count</th>
          <th>Note</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        ${speedometerReports.map((r) => `
          <tr>
            <td>${formatDateStr(new Date(r.date))}</td>
            <td>${r.user?.name || '-'}</td>
            <td>${r.user?.employeeId || '-'}</td>
            <td>${r.section}</td>
            <td><strong>${r.count}</strong></td>
            <td>${r.note || '-'}</td>
            <td><span class="${r.status === 'flagged' ? 'badge-fail' : r.status === 'reviewed' ? 'badge-pass' : 'badge-info'}">${r.status.charAt(0).toUpperCase() + r.status.slice(1)}</span></td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  </div>
  ` : ''}

  ${totalReports === 0 ? `
  <div style="text-align: center; padding: 40px; color: #999;">
    <p style="font-size: 14pt;">No reports found for the selected criteria.</p>
    <p>Try adjusting the date range or report type.</p>
  </div>
  ` : ''}

  <div class="footer">
    <p>CLI Work Monitoring System — Indian Railways</p>
    <p>This is a system-generated report. Generated on ${formatDateStr(now)}.</p>
  </div>

  <div class="no-print" style="text-align: center; margin-top: 20px; padding-top: 20px; border-top: 2px dashed #ccc;">
    <p style="color: #666; font-size: 10pt;">Use your browser's <strong>Print → Save as PDF</strong> to download this report as a PDF file.</p>
    <button onclick="window.print()" style="margin-top: 12px; padding: 10px 24px; background: #1a5c33; color: white; border: none; border-radius: 6px; cursor: pointer; font-size: 12pt; font-weight: 600;">
      🖨️ Print / Save as PDF
    </button>
  </div>
</body>
</html>`;
}
