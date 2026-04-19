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

    const pages = [
      {
        id: 'login',
        path: '/ (page state: login)',
        label: 'Login',
        access: ['PUBLIC'],
        components: ['LoginPage'],
        description: 'Employee ID + password authentication',
      },
      {
        id: 'signup',
        path: '/ (page state: signup)',
        label: 'Registration',
        access: ['PUBLIC'],
        components: ['SignupPage'],
        description: 'CLI registration with employee verification',
      },
      {
        id: 'cli-dashboard',
        path: '/ (page state: cli-dashboard)',
        label: 'CLI Dashboard',
        access: ['CLI'],
        tabs: [
          { id: 'overview', label: 'Overview', description: 'Summary stats, charts, recent inspections', shortcut: '1' },
          { id: 'foot-plate', label: 'Foot Plate', description: 'Submit foot plate inspection reports', shortcut: '2' },
          { id: 'ambush', label: 'Ambush', description: 'Submit ambush inspection checklists', shortcut: '3' },
          { id: 'counseling', label: 'Counseling', description: 'Submit counseling session reports', shortcut: '4' },
          { id: 'speedometer', label: 'Speedometer', description: 'Submit speedometer check records', shortcut: '5' },
          { id: 'timeline', label: 'Activity Timeline', description: 'View personal activity timeline', shortcut: '6' },
          { id: 'announcements', label: 'Announcements', description: 'View system announcements', shortcut: '7' },
          { id: 'my-reports', label: 'My Reports', description: 'View and manage submitted reports', shortcut: '8' },
          { id: 'crew-mapping', label: 'Crew Mapping', description: 'View crew inspection mapping', shortcut: '9' },
          { id: 'profile', label: 'Profile', description: 'View and edit profile settings', shortcut: '0' },
          { id: 'reminders', label: 'Reminders', description: 'View received reminders', shortcut: null },
        ],
      },
      {
        id: 'admin-dashboard',
        path: '/ (page state: admin-dashboard)',
        label: 'Admin Dashboard',
        access: ['ADMIN', 'DIVISION_ADMIN', 'HQ_ADMIN'],
        tabs: [
          { id: 'overview', label: 'Overview', description: 'System-wide statistics and charts', shortcut: '1' },
          { id: 'cli-performance', label: 'CLI Performance', description: 'Track individual CLI inspection performance', shortcut: '2' },
          { id: 'reports', label: 'Reports & Counseling', description: 'View and manage all inspection reports', shortcut: '3' },
          { id: 'announcements', label: 'Announcements', description: 'Create and manage system announcements', shortcut: '4' },
          { id: 'users', label: 'Users', description: 'Manage CLI user accounts', shortcut: '5' },
          { id: 'staff', label: 'Staff (LP/ALP/CLI)', description: 'Manage LP, ALP, and CLI staff members', shortcut: '6' },
          { id: 'export', label: 'Export', description: 'Export report data as CSV or PDF', shortcut: '7' },
          { id: 'reminder-history', label: 'Reminder History', description: 'View sent reminders and delivery status', shortcut: '8' },
        ],
      },
      {
        id: 'dev-dashboard',
        path: '/ (page state: dev-dashboard)',
        label: 'Developer Dashboard',
        access: ['ADMIN'],
        tabs: [
          { id: 'health', label: 'App Health', description: 'Full application health checks and diagnostics', shortcut: null },
          { id: 'master-data', label: 'Master Data Mapping', description: 'Database tables, schemas, relationships', shortcut: null },
          { id: 'menu-map', label: 'Menu Mapping', description: 'Application navigation structure and access control', shortcut: null },
          { id: 'fields-map', label: 'Fields Mapping', description: 'Form fields, API endpoints, database columns', shortcut: null },
        ],
      },
    ];

    const apiRoutes = [
      { method: 'POST', path: '/api/auth/login', auth: false, description: 'User authentication' },
      { method: 'POST', path: '/api/auth/signup', auth: false, description: 'User registration' },
      { method: 'POST', path: '/api/auth/validate-employee', auth: false, description: 'Validate employee ID' },
      { method: 'GET', path: '/api/auth/me', auth: true, description: 'Get current user' },
      { method: 'POST', path: '/api/foot-plate', auth: true, description: 'Submit foot plate report' },
      { method: 'GET', path: '/api/foot-plate', auth: true, description: 'Get all foot plate reports' },
      { method: 'GET', path: '/api/foot-plate/:id', auth: true, description: 'Get foot plate report by ID' },
      { method: 'DELETE', path: '/api/foot-plate/:id', auth: true, description: 'Delete foot plate report' },
      { method: 'PATCH', path: '/api/foot-plate/:id/status', auth: true, description: 'Update foot plate status' },
      { method: 'POST', path: '/api/ambush', auth: true, description: 'Submit ambush report' },
      { method: 'GET', path: '/api/ambush', auth: true, description: 'Get all ambush reports' },
      { method: 'GET', path: '/api/ambush/:id', auth: true, description: 'Get ambush report by ID' },
      { method: 'DELETE', path: '/api/ambush/:id', auth: true, description: 'Delete ambush report' },
      { method: 'PATCH', path: '/api/ambush/:id/status', auth: true, description: 'Update ambush status' },
      { method: 'POST', path: '/api/counseling', auth: true, description: 'Submit counseling report' },
      { method: 'GET', path: '/api/counseling', auth: true, description: 'Get all counseling reports' },
      { method: 'GET', path: '/api/counseling/:id', auth: true, description: 'Get counseling by ID' },
      { method: 'DELETE', path: '/api/counseling/:id', auth: true, description: 'Delete counseling' },
      { method: 'PATCH', path: '/api/counseling/:id/status', auth: true, description: 'Update counseling status' },
      { method: 'POST', path: '/api/speedometer', auth: true, description: 'Submit speedometer check' },
      { method: 'GET', path: '/api/speedometer', auth: true, description: 'Get all speedometer checks' },
      { method: 'GET', path: '/api/speedometer/:id', auth: true, description: 'Get speedometer by ID' },
      { method: 'DELETE', path: '/api/speedometer/:id', auth: true, description: 'Delete speedometer' },
      { method: 'PATCH', path: '/api/speedometer/:id/status', auth: true, description: 'Update speedometer status' },
      { method: 'GET', path: '/api/admin/dashboard', auth: true, description: 'Admin dashboard data' },
      { method: 'GET', path: '/api/admin/users', auth: true, description: 'List all users' },
      { method: 'POST', path: '/api/admin/users', auth: true, description: 'Create user' },
      { method: 'PATCH', path: '/api/admin/users', auth: true, description: 'Toggle user active status' },
      { method: 'GET', path: '/api/admin/users/:id', auth: true, description: 'Get user details' },
      { method: 'PATCH', path: '/api/admin/users/:id/password', auth: true, description: 'Reset user password' },
      { method: 'GET', path: '/api/admin/cli/:id/stats', auth: true, description: 'Get CLI stats' },
      { method: 'POST', path: '/api/admin/seed', auth: true, description: 'Seed admin user' },
      { method: 'POST', path: '/api/admin/seed-data', auth: true, description: 'Seed sample data' },
      { method: 'GET', path: '/api/admin/audit-logs', auth: true, description: 'Get audit logs' },
      { method: 'GET', path: '/api/admin/backup', auth: true, description: 'Export database backup' },
      { method: 'POST', path: '/api/admin/backup', auth: true, description: 'Import database backup' },
      { method: 'GET', path: '/api/admin/gaps', auth: true, description: 'Get inspection gaps' },
      { method: 'POST', path: '/api/admin/remind', auth: true, description: 'Send reminder' },
      { method: 'GET', path: '/api/admin/remind', auth: true, description: 'Get reminder history' },
      { method: 'GET', path: '/api/admin/daily-summary', auth: true, description: 'Get daily summary' },
      { method: 'GET', path: '/api/health', auth: false, description: 'System health check' },
      { method: 'GET', path: '/api/reports/status-stats', auth: true, description: 'Report status statistics' },
      { method: 'GET', path: '/api/reports/export', auth: true, description: 'Export reports as CSV' },
      { method: 'GET', path: '/api/reports/pdf', auth: true, description: 'Export reports as PDF' },
      { method: 'GET', path: '/api/reports/cli-summary', auth: true, description: 'CLI summary export' },
      { method: 'PATCH', path: '/api/reports/:id/notes', auth: true, description: 'Update report notes' },
      { method: 'POST', path: '/api/upload', auth: true, description: 'Upload file' },
      { method: 'PATCH', path: '/api/user/profile', auth: true, description: 'Update profile' },
      { method: 'PATCH', path: '/api/user/password', auth: true, description: 'Change password' },
      { method: 'GET', path: '/api/user/stats', auth: true, description: 'User statistics' },
      { method: 'GET', path: '/api/user/monthly-chart', auth: true, description: 'User monthly chart data' },
      { method: 'GET', path: '/api/announcements', auth: false, description: 'Get announcements' },
      { method: 'POST', path: '/api/announcements', auth: true, description: 'Create announcement' },
      { method: 'DELETE', path: '/api/announcements/:id', auth: true, description: 'Delete announcement' },
      { method: 'GET', path: '/api/messages', auth: true, description: 'Get messages' },
      { method: 'POST', path: '/api/messages', auth: true, description: 'Send message' },
      { method: 'PATCH', path: '/api/messages', auth: true, description: 'Mark messages as read' },
      { method: 'GET', path: '/api/reminders/received', auth: true, description: 'Get received reminders' },
      { method: 'POST', path: '/api/crew', auth: true, description: 'Add crew member' },
      { method: 'GET', path: '/api/crew', auth: true, description: 'Get crew members' },
      { method: 'PATCH', path: '/api/crew', auth: true, description: 'Update crew member' },
      { method: 'DELETE', path: '/api/crew', auth: true, description: 'Delete crew member' },
      { method: 'POST', path: '/api/staff', auth: true, description: 'Add staff member' },
      { method: 'GET', path: '/api/staff', auth: true, description: 'Get staff members' },
      { method: 'PATCH', path: '/api/staff/:id', auth: true, description: 'Update staff member' },
      { method: 'DELETE', path: '/api/staff/:id', auth: true, description: 'Delete staff member' },
      { method: 'POST', path: '/api/staff/import', auth: true, description: 'Import staff from Excel' },
      { method: 'GET', path: '/api/recent-activity', auth: true, description: 'Get recent activity feed' },
      { method: 'GET', path: '/api/dev/master-data', auth: true, description: 'Developer: master data schema' },
      { method: 'GET', path: '/api/dev/menu-mapping', auth: true, description: 'Developer: menu/navigation mapping' },
      { method: 'GET', path: '/api/dev/fields-mapping', auth: true, description: 'Developer: field mappings' },
      { method: 'GET', path: '/api/dev/health-check', auth: true, description: 'Developer: comprehensive health check' },
    ];

    return NextResponse.json({ pages, apiRoutes, totalPages: pages.length, totalRoutes: apiRoutes.length });
  } catch (error) {
    console.error('Menu mapping error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
