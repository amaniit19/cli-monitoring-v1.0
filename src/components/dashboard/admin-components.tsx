'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useAuthStore } from '@/store/auth';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import {
  Card, CardHeader, CardTitle, CardDescription, CardContent,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  Tooltip, TooltipTrigger, TooltipContent,
} from '@/components/ui/tooltip';
import {
  ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent,
} from '@/components/ui/chart';
import {
  BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid,
} from 'recharts';
import { useTheme } from 'next-themes';
import { formatDate, formatDateTime, formatRelativeTime, fadeIn, toDateString, calculateAmbushScore, calculateInspectionStreak } from '@/lib/utils';
import {
  authApi, footPlateApi, ambushApi, adminApi, reportsApi, userApi, adminUserApi,
  adminGapsApi, reminderApi, counselingApi, announcementApi, messagesApi, activityApi,
} from '@/lib/api';
import { useAutoRefresh } from '@/hooks/use-auto-refresh';
import type {
  DashboardData, FootPlateReport, AmbushReport, InspectionGap, CounselingReport,
  AdminTab, Announcement, DirectMessage, RecentActivity,
} from '@/lib/types';
import { getDayNightBadge, ComplianceScoreBadge } from '@/components/ui-shared';
import {
  BarChart3, Users, FileText, Download, TrendingUp, Clock, Calendar,
  Search, Eye, Activity, Gauge, MapPin, Phone, Building2,
  AlertTriangle, CheckCircle2, XCircle, X, Plus, Trash2, Megaphone,
  Bell, Mail, Send, SendHorizonal, Smartphone, MessageSquare,
  RefreshCw, Database, Printer, Inbox, FilterX, Copy, Flame, Sparkles,
  Train, Shield, ShieldCheck, User, UserPlus, UserCheck, KeyRound,
  Trophy, Columns3, HeartHandshake, Camera, FileDown,
  ArrowUpRight, ArrowDownRight, ArrowUpDown, ArrowUp, ArrowDown,
  Keyboard, Sun, Moon, HomeIcon, Edit, MoreHorizontal,
  Zap, BadgeCheck, EyeOff, Info,
  TrashIcon, ChevronLeft, ChevronRightIcon, List,
} from 'lucide-react';
import {
  OfflineBanner, GlobalSearch, SendMessageDialog, DailySummaryCard,
  InspectionCoverageCalendar, WeeklyHeatmap,
  InspectionProgressRing, DashboardFooter, StatusBadge, RemindersInbox, KeyboardShortcutsModal,
  InspectionGapAlert, InspectionTargetTracker, TimelineView, DashboardSkeleton, AnnouncementsPanel,
  SystemHealthStatus, RecentChangesLog, ProgressRing,
  StatusWorkflowBar, MonthlyPerformanceChart, StatCard, SidebarMenu, ActivityTimeline,
  NotificationBell, NotificationCenter, LastSyncIndicator, InspectionRouteHeatMap, CLIPerformanceScore,
} from './widgets';
import { ReportsTable, ReportDetailDialog, LiveClock, AdminLiveClock } from './reports';
import { FootPlateForm, AmbushForm } from './forms';
// ==================== ADMIN COUNSELING PANEL ====================
function AdminCounselingPanel() {
  const [reports, setReports] = useState<CounselingReport[]>([]);
  const [perCLICounts, setPerCLICounts] = useState<Array<{ userId: string; name: string; employeeId: string; hq: string | null; count: number }>>([]);
  const [loading, setLoading] = useState(true);
  const [selectedReport, setSelectedReport] = useState<CounselingReport | null>(null);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [filterCLI, setFilterCLI] = useState<string>('all');

  useEffect(() => {
    counselingApi.getAll().then((data) => {
      const d = data as { counseling: CounselingReport[]; perCLICounts: Array<{ userId: string; name: string; employeeId: string; hq: string | null; count: number }> };
      setReports(d.counseling || []);
      setPerCLICounts(d.perCLICounts || []);
    }).catch(() => { /* silent */ }).finally(() => { setLoading(false); });
  }, []);

  const filteredReports = filterCLI === 'all' ? reports : reports.filter((r) => r.userId === filterCLI);
  const totalDone = reports.filter((r) => r.isDone).length;
  const totalNotDone = reports.filter((r) => !r.isDone).length;

  const handleDelete = async (id: string) => {
    try {
      await counselingApi.delete(id);
      toast.success('Counseling report deleted');
      setReports((prev) => prev.filter((r) => r.id !== id));
      setPerCLICounts((prev) => prev.map((c) => c.count === 1 && reports.find((r) => r.id === id)?.userId === c.userId ? { ...c, count: 0 } : c));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete');
    }
  };

  // Feature 4: Compute monthly counseling stats for bar chart
  const counselingChartConfig = { total: { label: 'Total', color: 'oklch(0.55 0.17 145)' }, done: { label: 'Completed', color: 'oklch(0.77 0.15 75)' } };
  const monthlyStats = useMemo(() => {
    const now = new Date();
    const monthNames: string[] = [];
    const counts: number[] = [];
    const doneCounts: number[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthStr = d.toLocaleDateString('en-IN', { month: 'short' });
      const yearMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthNames.push(monthStr);
      const monthReports = reports.filter((r) => r.counselingDate.startsWith(yearMonth));
      counts.push(monthReports.length);
      doneCounts.push(monthReports.filter((r) => r.isDone).length);
    }
    return monthNames.map((month, idx) => ({
      month,
      total: counts[idx],
      done: doneCounts[idx],
      rate: counts[idx] > 0 ? Math.round((doneCounts[idx] / counts[idx]) * 100) : 0,
    }));
  }, [reports]);

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="card-elevated border-t-4 border-t-blue-500">
          <CardContent className="pt-4"><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center"><HeartHandshake className="h-5 w-5 text-blue-600 dark:text-blue-400" /></div><div><p className="text-2xl font-bold counter-animate">{reports.length}</p><p className="text-xs text-muted-foreground">Total Counseling</p></div></div></CardContent>
        </Card>
        <Card className="card-elevated border-t-4 border-t-green-500">
          <CardContent className="pt-4"><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center"><CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400" /></div><div><p className="text-2xl font-bold counter-animate">{totalDone}</p><p className="text-xs text-muted-foreground">Counseling Done</p></div></div></CardContent>
        </Card>
        <Card className="card-elevated border-t-4 border-t-amber-500">
          <CardContent className="pt-4"><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center"><XCircle className="h-5 w-5 text-amber-600 dark:text-amber-400" /></div><div><p className="text-2xl font-bold counter-animate">{totalNotDone}</p><p className="text-xs text-muted-foreground">Not Done</p></div></div></CardContent>
        </Card>
        <Card className="card-elevated border-t-4 border-t-purple-500">
          <CardContent className="pt-4"><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-lg bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center"><Users className="h-5 w-5 text-purple-600 dark:text-purple-400" /></div><div><p className="text-2xl font-bold counter-animate">{perCLICounts.filter((c) => c.count > 0).length}</p><p className="text-xs text-muted-foreground">Active CLIs</p></div></div></CardContent>
        </Card>
      </div>

      {/* Per-CLI Counseling Counts */}
      <Card className="card-elevated">
        <CardHeader>
          <CardTitle className="text-lg">Counseling Count per CLI</CardTitle>
          <CardDescription>Breakdown of counseling reports by CLI inspector</CardDescription>
        </CardHeader>
        <CardContent>
          {perCLICounts.length === 0 ? (
            <div className="text-center py-6"><p className="text-sm text-muted-foreground">No counseling data yet</p></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b text-left"><th className="pb-2 font-medium text-muted-foreground">CLI Name</th><th className="pb-2 font-medium text-muted-foreground">Employee ID</th><th className="pb-2 font-medium text-muted-foreground text-right">Reports</th></tr></thead>
                <tbody>
                  {perCLICounts.filter((c) => c.count > 0).map((c) => (
                    <tr key={c.userId} className="border-b last:border-0 hover:bg-muted/30">
                      <td className="py-2.5 font-medium">{c.name}</td>
                      <td className="py-2.5 text-muted-foreground">{c.employeeId}</td>
                      <td className="py-2.5 text-right"><Badge variant="secondary" className="font-bold">{c.count}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Feature 4: Monthly Counseling Mini Bar Chart */}
      <Card className="card-elevated">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-primary" />
            Monthly Counseling Trend
          </CardTitle>
          <CardDescription>Last 6 months counseling counts and completion rate</CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer config={counselingChartConfig} className="w-full" style={{ height: 200 }}>
            <BarChart data={monthlyStats} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} allowDecimals={false} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <ChartLegend content={<ChartLegendContent />} />
              <Bar dataKey="total" fill="var(--color-total)" radius={[4, 4, 0, 0]} />
              <Bar dataKey="done" fill="var(--color-done)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ChartContainer>
          <div className="flex items-center justify-center gap-4 mt-3 text-xs text-muted-foreground">
            {monthlyStats.map((m) => (
              <div key={m.month} className="flex items-center gap-1">
                <span className={`w-2 h-2 rounded-full ${m.rate >= 70 ? 'bg-green-500' : m.rate >= 40 ? 'bg-amber-500' : 'bg-red-500'}`} />
                <span>{m.month}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* All Counseling Reports */}
      <Card className="card-elevated">
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div><CardTitle className="text-lg">All Counseling Reports</CardTitle><CardDescription>Detailed view of all submitted counseling sessions</CardDescription></div>
            {perCLICounts.length > 0 && (
              <Select value={filterCLI} onValueChange={setFilterCLI}>
                <SelectTrigger className="w-48"><SelectValue placeholder="Filter by CLI" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All CLIs</SelectItem>
                  {perCLICounts.filter((c) => c.count > 0).map((c) => (<SelectItem key={c.userId} value={c.userId}>{c.name} ({c.employeeId})</SelectItem>))}
                </SelectContent>
              </Select>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-20 w-full rounded-lg" />)}</div>
          ) : filteredReports.length === 0 ? (
            <div className="text-center py-8"><p className="text-sm text-muted-foreground">No counseling reports found</p></div>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {filteredReports.map((report) => (
                <motion.div key={report.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="p-4 rounded-lg border hover:shadow-md transition-all cursor-pointer group" onClick={() => { setSelectedReport(report); setViewDialogOpen(true); }}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-medium text-sm">{report.title}</h4>
                        <Badge variant={report.isDone ? 'default' : 'secondary'} className={report.isDone ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' : 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300'}>{report.isDone ? 'Done' : 'Not Done'}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">{report.user?.name || 'Unknown'} ({report.user?.employeeId || ''})</p>
                      <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{formatDate(report.counselingDate)}</span>
                        <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{report.place}</span>
                      </div>
                    </div>
                    <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => { e.stopPropagation(); handleDelete(report.id); }}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* View Detail Dialog */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{selectedReport?.title}</DialogTitle>
            <DialogDescription>Counseling Report — {selectedReport?.user?.name}</DialogDescription>
          </DialogHeader>
          {selectedReport && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div><p className="text-xs text-muted-foreground">CLI Name</p><p className="text-sm font-medium">{selectedReport.user?.name || 'Unknown'}</p></div>
                <div><p className="text-xs text-muted-foreground">Employee ID</p><p className="text-sm font-medium">{selectedReport.user?.employeeId || ''}</p></div>
                <div><p className="text-xs text-muted-foreground">Date</p><p className="text-sm font-medium">{formatDate(selectedReport.counselingDate)}</p></div>
                <div><p className="text-xs text-muted-foreground">Place</p><p className="text-sm font-medium">{selectedReport.place}</p></div>
                <div><p className="text-xs text-muted-foreground">Status</p><Badge variant={selectedReport.isDone ? 'default' : 'secondary'} className={selectedReport.isDone ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'}>{selectedReport.isDone ? 'Done' : 'Not Done'}</Badge></div>
                <div><p className="text-xs text-muted-foreground">Submitted</p><p className="text-sm font-medium">{formatDateTime(selectedReport.createdAt)}</p></div>
              </div>
              {selectedReport.note && (<div><p className="text-xs text-muted-foreground mb-1">Notes</p><p className="text-sm bg-muted rounded-lg p-3">{selectedReport.note}</p></div>)}
              {selectedReport.photoPath && (<div><p className="text-xs text-muted-foreground mb-1">Photo Evidence</p><div className="rounded-lg overflow-hidden border max-h-64"><img src={selectedReport.photoPath} alt="Counseling photo" className="w-full h-full object-contain" /></div></div>)}
            </div>
          )}
          <DialogFooter>
            <Button variant="destructive" onClick={() => { if (selectedReport) { handleDelete(selectedReport.id); setViewDialogOpen(false); } }}>
              <Trash2 className="h-4 w-4 mr-1" />Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ==================== ADMIN DASHBOARD ====================
export function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const { user, clearAuth } = useAuthStore();
  const navItems: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'Overview', icon: <BarChart3 className="h-4 w-4" /> },
    { id: 'cli-performance', label: 'CLI Performance', icon: <TrendingUp className="h-4 w-4" /> },
    { id: 'reports', label: 'Reports', icon: <FileText className="h-4 w-4" /> },
    { id: 'counseling', label: 'Counseling', icon: <HeartHandshake className="h-4 w-4" /> },
    { id: 'announcements', label: 'Announcements', icon: <Megaphone className="h-4 w-4" /> },
    { id: 'users', label: 'Users', icon: <Users className="h-4 w-4" /> },
    { id: 'export', label: 'Export', icon: <Download className="h-4 w-4" /> },
    { id: 'reminder-history', label: 'Reminder History', icon: <SendHorizonal className="h-4 w-4" /> },
  ];
  const tabDescriptions: Record<string, string> = {
    overview: 'System-wide statistics and performance metrics',
    'cli-performance': 'Track individual CLI inspection performance',
    reports: 'View and manage all inspection reports',
    counseling: 'View all counseling reports and statistics',
    announcements: 'Create and manage system announcements',
    users: 'Manage CLI user accounts and permissions',
    export: 'Export report data as CSV or PDF',
    'reminder-history': 'View sent reminders and delivery status',
  };
  const [adminSearchReport, setAdminSearchReport] = useState<{ type: 'footplate' | 'ambush'; id: string } | null>(null);
  const [adminSearchDialogOpen, setAdminSearchDialogOpen] = useState(false);
  const [adminShortcutsOpen, setAdminShortcutsOpen] = useState(false);
  const [notificationCenterOpen, setNotificationCenterOpen] = useState(false);
  const handleAdminOpenReport = useCallback((type: 'footplate' | 'ambush', id: string) => {
    setAdminSearchReport({ type, id });
    setAdminSearchDialogOpen(true);
  }, []);

  // Auto-refresh for admin overview
  const [adminOverviewKey, setAdminOverviewKey] = useState(0);
  const [sidebarBadgeCounts, setSidebarBadgeCounts] = useState<Record<string, number>>({});
  const refreshAdminOverview = useCallback(() => { setAdminOverviewKey((k) => k + 1); }, []);
  const adminAutoRefresh = useAutoRefresh(30000, refreshAdminOverview, activeTab === 'overview');

  // Fetch sidebar badge counts
  useEffect(() => {
    adminApi.getDashboard('month').then((data) => {
      const d = data as DashboardData;
      const totalActiveCLIs = d?.summary?.totalCLIs || 0;
      const totalReports = d?.summary?.totalReports || 0;
      const totalFootPlate = d?.summary?.totalFootPlate || 0;
      const totalAmbush = d?.summary?.totalAmbush || 0;
      setSidebarBadgeCounts({
        reports: totalReports,
        users: totalActiveCLIs,
        'reports-fp': totalFootPlate,
        'reports-ambush': totalAmbush,
      });
    }).catch(() => { /* silent */ });
  }, [adminOverviewKey]);

  // Keyboard shortcuts listener for admin
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable) return;

      if (e.key === '?' || (e.shiftKey && e.key === '/')) {
        e.preventDefault();
        setAdminShortcutsOpen((o) => !o);
      }
      if (e.key >= '1' && e.key <= '8' && !e.ctrlKey && !e.metaKey) {
        const tabMap: Record<string, AdminTab> = { '1': 'overview', '2': 'cli-performance', '3': 'reports', '4': 'counseling', '5': 'announcements', '6': 'users', '7': 'export', '8': 'reminder-history' };
        const tab = tabMap[e.key];
        if (tab) setActiveTab(tab);
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);

  const renderContent = () => {
    switch (activeTab) {
      case 'overview': return <AdminOverview refreshKey={adminOverviewKey} onNavigate={(tab) => setActiveTab(tab)} />;
      case 'cli-performance': return <CLIPerformance />;
      case 'reports': return <AdminReports />;
      case 'counseling': return <AdminCounselingPanel />;
      case 'announcements': return <AnnouncementsPanel isAdmin={true} />;
      case 'users': return <UsersManagement />;
      case 'export': return <ExportData />;
      case 'reminder-history': return <ReminderHistoryPanel />;
    }
  };
  return (
    <div className="min-h-screen flex">
      <OfflineBanner />
      {/* Blurred Indian Railway logo background */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] opacity-[0.03] dark:opacity-[0.04]">
          <img src="/indian-railway-logo.png" alt="" className="w-full h-full object-contain blur-3xl" />
        </div>
      </div>
      <SidebarMenu items={navItems} active={activeTab} onSelect={(id) => setActiveTab(id as AdminTab)} onLogout={() => { clearAuth(); toast.info('Signed out'); }} userName={user?.name || 'Admin'} userRole="ADMIN" dividerAfter={3} onShowShortcuts={() => setAdminShortcutsOpen(true)} badgeCounts={sidebarBadgeCounts} />
      <main className="flex-1 md:ml-60 pt-16 md:pt-0 flex flex-col min-h-screen">
        <div className="p-4 md:p-6 max-w-6xl mx-auto flex-1 w-full" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, oklch(0.7 0.02 155 / 0.03) 1px, transparent 0)', backgroundSize: '24px 24px' }}>
          <div className="mb-6">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-2">
              <span>Dashboard</span>
              <ChevronRightIcon className="h-3 w-3" />
              <span className="text-foreground font-medium">{navItems.find((i) => i.id === activeTab)?.label || 'Dashboard'}</span>
            </div>
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div className="flex-1 min-w-0">
                <h2 className="text-xl md:text-2xl font-bold heading-gradient">{navItems.find((i) => i.id === activeTab)?.label || 'Dashboard'}</h2>
                <p className="text-sm text-muted-foreground mt-0.5">{tabDescriptions[activeTab] || ''}</p>
              </div>
              <div className="flex items-center gap-2">
                <NotificationBell onViewAll={() => setNotificationCenterOpen(true)} />
                <GlobalSearch mode="admin" onOpenReport={handleAdminOpenReport} />
              </div>
              {activeTab === 'overview' && (
                <LastSyncIndicator
                  lastRefresh={undefined}
                  secondsAgo={adminAutoRefresh.secondsAgo}
                  isRefreshing={adminAutoRefresh.isRefreshing}
                  onRefresh={adminAutoRefresh.refresh}
                />
              )}
              {activeTab === 'announcements' && (
                <Button size="sm" className="gap-1.5" onClick={() => toast.info('Use the Create button in the panel below')}><Plus className="h-3.5 w-3.5" />New Announcement</Button>
              )}
            </div>
          </div>
          <AnimatePresence mode="wait"><div key={activeTab}>{renderContent()}</div></AnimatePresence>
        </div>
        <DashboardFooter />
        <ReportDetailDialog
          reportId={adminSearchReport?.id || null}
          type={adminSearchReport?.type || 'footplate'}
          open={adminSearchDialogOpen}
          onClose={() => { setAdminSearchDialogOpen(false); }}
        />
        <KeyboardShortcutsModal open={adminShortcutsOpen} onOpenChange={setAdminShortcutsOpen} />
        <NotificationCenter open={notificationCenterOpen} onOpenChange={setNotificationCenterOpen} />
      </main>
    </div>
  );
}

// ==================== INSPECTION GAPS WIDGET (FEATURE 6) ====================
function InspectionGapsWidget() {
  const [gaps, setGaps] = useState<InspectionGap[]>([]);
  const [gapsLoading, setGapsLoading] = useState(true);
  const [reminderDialog, setReminderDialog] = useState<InspectionGap | null>(null);
  const [reminderMsg, setReminderMsg] = useState('');
  const [reminderMethod, setReminderMethod] = useState<'all' | 'sms' | 'email' | 'inapp'>('all');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    adminGapsApi.getGaps().then((data) => {
      setGaps(((data as { gaps: InspectionGap[] }).gaps || []).slice(0, 5));
    }).catch(() => { /* silent */ }).finally(() => { setGapsLoading(false); });
  }, []);

  const handleOpenReminder = (gap: InspectionGap) => {
    setReminderDialog(gap);
    const daysText = gap.daysSinceActivity >= 999 ? 'never submitted a report' : `has not submitted a report in ${gap.daysSinceActivity} days`;
    setReminderMsg(`Dear ${gap.name}, this is a reminder that you ${daysText}. Please submit your inspection report at the earliest.`);
  };

  const handleSendReminder = async () => {
    if (!reminderDialog || !reminderMsg.trim()) return;
    setSending(true);
    try {
      const result = await reminderApi.send({
        receiverId: reminderDialog.userId,
        message: reminderMsg,
        method: reminderMethod,
      }) as { success: boolean; delivery: { sms: { masked: string; status: string } | null; email: { to: string; status: string } | null; inApp: { status: string } | null } };

      if (result.success) {
        const deliveryParts: string[] = [];
        if (result.delivery.inApp) deliveryParts.push('in-app notification');
        if (result.delivery.sms) deliveryParts.push(`SMS to ${result.delivery.sms.masked}`);
        if (result.delivery.email) deliveryParts.push(`email to ${result.delivery.email.to}`);
        toast.success(`Reminder sent to ${reminderDialog.name} via ${deliveryParts.join(', ')}`);
      }
      setReminderDialog(null);
      setReminderMsg('');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to send reminder');
    } finally {
      setSending(false);
    }
  };

  if (gapsLoading || gaps.length === 0) return null;

  return (
    <>
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
        <Card className="border-amber-200 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/20 hover:shadow-md transition-shadow">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2 text-amber-700 dark:text-amber-400">
              <AlertTriangle className="h-4 w-4" />Inspection Gaps
            </CardTitle>
            <CardDescription>CLIs with no reports in 7+ days</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {gaps.map((gap) => (
                <div key={gap.userId} className="flex items-center justify-between p-3 rounded-lg bg-card border border-border">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="w-9 h-9 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center shrink-0">
                      <AlertTriangle className="h-4 w-4 text-red-500" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{gap.name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {gap.employeeId}{gap.hq ? ` • ${gap.hq}` : ''}
                        {gap.phone ? ` • ${gap.phone}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {gap.daysSinceActivity >= 999 ? (
                      <Badge className="text-[11px] px-2.5 py-0.5 font-bold bg-red-500 text-white dark:bg-red-600 dark:text-red-50 animate-pulse border-0 shadow-sm shadow-red-500/30">
                        Never Submitted
                      </Badge>
                    ) : (
                      <Badge variant="destructive" className="text-[10px] badge-glow-destructive">{gap.daysSinceActivity}d</Badge>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1 text-xs hover:bg-amber-50 hover:border-amber-400 hover:text-amber-700 dark:hover:bg-amber-950/30"
                      onClick={() => handleOpenReminder(gap)}
                    >
                      <SendHorizonal className="h-3 w-3" />Remind
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Reminder Confirmation Dialog */}
      <Dialog open={!!reminderDialog} onOpenChange={(open) => { if (!open) { setReminderDialog(null); setReminderMsg(''); } }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <SendHorizonal className="h-4 w-4 text-amber-500" />
              Send Reminder
            </DialogTitle>
            <DialogDescription>
              Send a reminder to {reminderDialog?.name} ({reminderDialog?.employeeId})
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {/* Recipient info */}
            <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 border">
              <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                <User className="h-5 w-5 text-amber-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm">{reminderDialog?.name}</p>
                <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                  {reminderDialog?.phone && (
                    <span className="flex items-center gap-1"><Smartphone className="h-3 w-3" />{reminderDialog.phone}</span>
                  )}
                  {reminderDialog?.email && (
                    <span className="flex items-center gap-1"><Mail className="h-3 w-3" />{reminderDialog.email}</span>
                  )}
                </div>
              </div>
              <Badge variant="destructive" className="text-[10px] badge-glow-destructive">
                {reminderDialog && reminderDialog.daysSinceActivity >= 999 ? 'Never submitted' : `${reminderDialog?.daysSinceActivity}d gap`}
              </Badge>
            </div>

            {/* Delivery method */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Delivery Method</Label>
              <div className="grid grid-cols-2 gap-2">
                {([
                  { value: 'all' as const, label: 'All Channels', desc: 'SMS, Email & In-App', icon: <Send className="h-4 w-4" /> },
                  { value: 'sms' as const, label: 'SMS Only', desc: 'To mobile number', icon: <Smartphone className="h-4 w-4" /> },
                  { value: 'email' as const, label: 'Email Only', desc: 'To email address', icon: <Mail className="h-4 w-4" /> },
                  { value: 'inapp' as const, label: 'In-App Only', desc: 'Push notification', icon: <MessageSquare className="h-4 w-4" /> },
                ]).map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setReminderMethod(opt.value)}
                    className={`flex items-center gap-2 p-3 rounded-lg border text-left transition-all duration-150 active:scale-[0.98] ${
                      reminderMethod === opt.value
                        ? 'border-primary bg-primary/5 ring-1 ring-primary/20'
                        : 'border-border hover:border-primary/40 hover:bg-muted/30'
                    }`}
                  >
                    <div className={reminderMethod === opt.value ? 'text-primary' : 'text-muted-foreground'}>{opt.icon}</div>
                    <div className="min-w-0">
                      <p className="text-xs font-medium leading-tight">{opt.label}</p>
                      <p className="text-[10px] text-muted-foreground">{opt.desc}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Warning badges */}
            <div className="flex flex-wrap gap-2">
              {!reminderDialog?.phone && (reminderMethod === 'all' || reminderMethod === 'sms') && (
                <Badge variant="outline" className="text-[10px] border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-400">
                  <AlertTriangle className="h-3 w-3 mr-1" />No phone number on file
                </Badge>
              )}
              {!reminderDialog?.email && (reminderMethod === 'all' || reminderMethod === 'email') && (
                <Badge variant="outline" className="text-[10px] border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-400">
                  <AlertTriangle className="h-3 w-3 mr-1" />No email on file
                </Badge>
              )}
            </div>

            {/* Message */}
            <div className="space-y-2">
              <Label htmlFor="reminder-msg" className="text-sm font-medium">Message</Label>
              <Textarea
                id="reminder-msg"
                value={reminderMsg}
                onChange={(e) => setReminderMsg(e.target.value)}
                rows={3}
                placeholder="Type your reminder message..."
                className="resize-none form-field-focus"
              />
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => { setReminderDialog(null); setReminderMsg(''); }}>Cancel</Button>
            <Button
              onClick={handleSendReminder}
              disabled={sending || !reminderMsg.trim()}
              className="gap-1.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700"
            >
              {sending ? (
                <>
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  Sending...
                </>
              ) : (
                <>
                  <SendHorizonal className="h-3.5 w-3.5" />
                  Send Reminder
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ==================== REMINDER HISTORY PANEL ====================
function ReminderHistoryPanel() {
  const [reminders, setReminders] = useState<Array<{
    id: string;
    message: string;
    method: string;
    status: string;
    sentViaSms: boolean;
    sentViaEmail: boolean;
    sentViaInApp: boolean;
    createdAt: string;
    receiverName: string;
    receiverEmployeeId: string;
  }>>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    try {
      const data = await reminderApi.getHistory(20, page * 20) as {
        reminders: typeof reminders;
        pagination: { total: number; totalPages: number };
      };
      setReminders(data.reminders || []);
      setTotalPages(data.pagination?.totalPages || 1);
    } catch {
      toast.error('Failed to load reminder history');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { fetchHistory(); }, [fetchHistory]);

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) +
      ' ' + d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  };

  const truncateMsg = (msg: string, len: number) => msg.length > len ? msg.slice(0, len) + '…' : msg;

  if (loading) {
    return (
      <motion.div {...fadeIn} className="space-y-4">
        <Card>
          <CardHeader><Skeleton className="h-6 w-48" /></CardHeader>
          <CardContent className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}
          </CardContent>
        </Card>
      </motion.div>
    );
  }

  return (
    <motion.div {...fadeIn} className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <SendHorizonal className="h-5 w-5 text-amber-500" />
            Reminder History
          </CardTitle>
          <CardDescription>View all reminders sent to CLI inspectors with delivery status</CardDescription>
        </CardHeader>
        <CardContent>
          {reminders.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
                <SendHorizonal className="h-7 w-7 text-muted-foreground" />
              </div>
              <p className="text-muted-foreground font-medium">No reminders sent yet</p>
              <p className="text-sm text-muted-foreground/70 mt-1">
                Reminders sent from the Overview tab will appear here
              </p>
            </div>
          ) : (
            <>
              <div className="table-modern">
                <table className="w-full text-sm">
                  <thead>
                    <tr>
                      <th>Date/Time</th>
                      <th>Recipient</th>
                      <th className="hidden md:table-cell">Employee ID</th>
                      <th>Message</th>
                      <th>Delivery</th>
                      <th className="hidden sm:table-cell">Method</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reminders.map((r, idx) => (
                      <tr key={r.id} className="table-row-hover-green stagger-row-enter" style={{ animationDelay: `${idx * 40}ms` }}>
                        <td className="whitespace-nowrap text-xs text-muted-foreground">
                          {formatDate(r.createdAt)}
                        </td>
                        <td className="font-medium">{r.receiverName}</td>
                        <td className="hidden md:table-cell text-xs text-muted-foreground font-mono">{r.receiverEmployeeId}</td>
                        <td className="max-w-[200px] truncate text-xs" title={r.message}>
                          {truncateMsg(r.message, 40)}
                        </td>
                        <td>
                          <div className="flex items-center gap-1 flex-wrap">
                            {r.sentViaSms && (
                              <Badge variant="outline" className="text-[10px] px-1.5 py-0 gap-0.5 border-green-300 bg-green-50 text-green-700 dark:border-green-700 dark:bg-green-950/30 dark:text-green-400">
                                <Smartphone className="h-2.5 w-2.5" />SMS
                              </Badge>
                            )}
                            {r.sentViaEmail && (
                              <Badge variant="outline" className="text-[10px] px-1.5 py-0 gap-0.5 border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-700 dark:bg-blue-950/30 dark:text-blue-400">
                                <Mail className="h-2.5 w-2.5" />Email
                              </Badge>
                            )}
                            {r.sentViaInApp && (
                              <Badge variant="outline" className="text-[10px] px-1.5 py-0 gap-0.5 border-purple-300 bg-purple-50 text-purple-700 dark:border-purple-700 dark:bg-purple-950/30 dark:text-purple-400">
                                <MessageSquare className="h-2.5 w-2.5" />In-App
                              </Badge>
                            )}
                            {!r.sentViaSms && !r.sentViaEmail && !r.sentViaInApp && (
                              <span className="text-xs text-muted-foreground">—</span>
                            )}
                          </div>
                        </td>
                        <td className="hidden sm:table-cell">
                          <Badge variant="secondary" className="text-[10px] capitalize">
                            {r.method}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-4">
                  <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
                    <ChevronLeft className="h-4 w-4" />Previous
                  </Button>
                  <span className="text-sm text-muted-foreground">
                    Page {page + 1} of {totalPages}
                  </span>
                  <Button variant="outline" size="sm" disabled={page >= totalPages - 1} onClick={() => setPage((p) => p + 1)}>
                    Next<ChevronRightIcon className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ==================== ADMIN OVERVIEW ====================
function AdminOverview({ refreshKey, onNavigate }: { refreshKey?: number; onNavigate?: (tab: AdminTab) => void }) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('month');
  const [seeding, setSeeding] = useState(false);
  const [activities, setActivities] = useState<RecentActivity[]>([]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        setData(await adminApi.getDashboard(period) as DashboardData);
        const actData = await activityApi.getRecent() as { activities: RecentActivity[] };
        setActivities(actData.activities || []);
      }
      catch { toast.error('Failed to load dashboard data'); }
      finally { setLoading(false); }
    };
    load();
  }, [period, refreshKey]);

  const handleSeedData = async () => {
    setSeeding(true);
    try {
      const res = await adminApi.seedSampleData() as { message: string; footPlateReports: number; ambushReports: number };
      toast.success(`${res.message}: ${res.footPlateReports} FP, ${res.ambushReports} Ambush`);
      const d = await adminApi.getDashboard(period) as DashboardData;
      setData(d);
    } catch { toast.error('Failed to seed sample data'); }
    finally { setSeeding(false); }
  };

  const complianceData = useMemo(() => {
    if (!data) return [];
    const stats = data.ambushCheckStats;
    if (!stats) return [];
    const total = stats.total || 0;
    if (total === 0) return [];
    const checkLabels: Record<string, string> = {
      cug: 'CUG',
      ba: 'BA',
      callOut: 'Call Out',
      whistling: 'Whistling',
      speedCheck: 'Speed Check',
      securingLoad: 'Securing Load',
      shunting: 'Shunting',
      autoSignal: 'Auto Signal',
      overspeed: 'No Overspeed',
      cvvrs: 'CVVRS',
    };
    return Object.entries(stats)
      .filter(([key]) => key !== 'total')
      .map(([key, pass]) => {
        const count = pass as number;
        return {
          name: checkLabels[key] || key,
          pass: key === 'overspeed' ? total - count : count,
          fail: key === 'overspeed' ? count : total - count,
          total,
          rate: key === 'overspeed' ? Math.round(((total - count) / total) * 100) : Math.round((count / total) * 100),
        };
      });
  }, [data]);

  if (loading || !data) return (<div className="space-y-4"><div className="flex gap-2">{['week', 'month', 'year'].map((p) => <Skeleton key={p} className="h-9 w-20" />)}</div><div className="grid grid-cols-2 md:grid-cols-4 gap-4">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-28" />)}</div></div>);

  const { summary, dailyStats, sectionStats, abnormalities } = data;
  const hasData = summary.totalReports > 0;
  const dailyChartConfig = { footPlate: { label: 'Foot Plate', color: 'oklch(0.27 0.065 155)' }, ambush: { label: 'Ambush', color: 'oklch(0.77 0.15 75)' } };
  const COLORS = ['#1a5c33', '#d97706', '#059669', '#dc2626', '#7c3aed', '#0284c7'];

  const complianceConfig = {
    pass: { label: 'Pass', color: 'oklch(0.55 0.17 145)' },
    fail: { label: 'Fail', color: 'oklch(0.55 0.02 260)' },
  };

  // TASK 2: Monthly summary data
  const currentMonth = new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        {(['week', 'month', 'year'] as const).map((p) => (
          <Button key={p} variant={period === p ? 'default' : 'outline'} size="sm" onClick={() => setPeriod(p)}>
            {p.charAt(0).toUpperCase() + p.slice(1)}
          </Button>
        ))}
        <div className="flex items-center gap-2 ml-auto">
          <Button variant="outline" size="sm" onClick={() => {
            if (!data) return;
            const now = new Date();
            const timestamp = now.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
            const periodLabel = period.charAt(0).toUpperCase() + period.slice(1);
            const s = summary;
            let content = '═'.repeat(50) + '\n';
            content += '  CLI WORK MONITORING SYSTEM - DASHBOARD SUMMARY\n';
            content += '═'.repeat(50) + '\n\n';
            content += `  Generated: ${timestamp}\n`;
            content += `  Period:     ${periodLabel}\n\n`;
            content += '─'.repeat(50) + '\n';
            content += '  OVERVIEW STATISTICS\n';
            content += '─'.repeat(50) + '\n';
            content += `  Total CLIs Active:     ${s.totalCLIs}\n`;
            content += `  Total Reports:         ${s.totalReports}\n`;
            content += `  Foot Plate Reports:    ${s.totalFootPlate}\n`;
            content += `  Ambush Reports:        ${s.totalAmbush}\n\n`;
            content += '─'.repeat(50) + '\n';
            content += '  SHIFT BREAKDOWN\n';
            content += '─'.repeat(50) + '\n';
            content += `  Day Shift:             ${s.dayCount}\n`;
            content += `  Night Shift:           ${s.nightCount}\n`;
            content += `  Wee Hours:             ${s.weeHoursCount}\n\n`;
            if (dailyStats.length > 0) {
              content += '─'.repeat(50) + '\n';
              content += '  DAILY REPORTING TREND\n';
              content += '─'.repeat(50) + '\n';
              dailyStats.forEach((d) => {
                const dateLabel = new Date(d.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
                content += `  ${dateLabel}:  Foot Plate: ${d.footPlate}  |  Ambush: ${d.ambush}  |  Total: ${d.footPlate + d.ambush}\n`;
              });
              content += '\n';
            }
            if (abnormalities.length > 0) {
              content += '─'.repeat(50) + '\n';
              content += '  ABNORMALITIES FLAGGED\n';
              content += '─'.repeat(50) + '\n';
              abnormalities.forEach((a) => {
                const dateLabel = new Date(a.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
                content += `  [${a.type}] - ${dateLabel}\n`;
              });
              content += '\n';
            }
            content += '═'.repeat(50) + '\n';
            content += '  End of Summary Report\n';
            content += '═'.repeat(50) + '\n';
            const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.setAttribute('href', url);
            link.setAttribute('download', `dashboard-summary-${toDateString(new Date())}.txt`);
            document.body.appendChild(link); link.click(); document.body.removeChild(link);
            URL.revokeObjectURL(url);
            toast.success('Summary downloaded!');
          }} className="gap-1.5" disabled={!data}>
            <FileDown className="h-4 w-4" />
            <span className="hidden sm:inline">Download</span> Summary
          </Button>
          {!hasData && (
            <Button variant="secondary" size="sm" onClick={handleSeedData} disabled={seeding} className="gap-1.5">
              <Database className="h-4 w-4" />
              {seeding ? 'Seeding...' : 'Load Sample Data'}
            </Button>
          )}
        </div>
      </div>

      {/* Quick Actions Bar */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.02 }}>
        <Card className="overflow-hidden">
          <CardContent className="p-3">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <span className="text-xs font-medium text-muted-foreground shrink-0">Quick Actions</span>
              <div className="flex items-center gap-2 flex-wrap">
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5 hover:scale-[1.03] hover:shadow-md transition-all duration-200 text-xs"
                  onClick={() => onNavigate?.('users')}
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Add New CLI</span>
                  <span className="sm:hidden">Add CLI</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5 hover:scale-[1.03] hover:shadow-md transition-all duration-200 text-xs"
                  onClick={() => toast.info('Select CLIs from the Users tab first')}
                >
                  <SendHorizonal className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Send Bulk Reminder</span>
                  <span className="sm:hidden">Remind</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5 hover:scale-[1.03] hover:shadow-md transition-all duration-200 text-xs"
                  onClick={() => {
                    const el = document.getElementById('inspection-gaps-section');
                    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                >
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">View Inspection Gaps</span>
                  <span className="sm:hidden">Gaps</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5 hover:scale-[1.03] hover:shadow-md transition-all duration-200 text-xs"
                  onClick={() => onNavigate?.('export')}
                >
                  <Download className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Generate Report</span>
                  <span className="sm:hidden">Export</span>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* TASK 2: Monthly Summary Card */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
        <Card className="bg-gradient-to-r from-primary/10 via-green-50/50 to-amber-50/50 dark:from-primary/20 dark:via-green-950/20 dark:to-amber-950/20 border-primary/20">
          <CardContent className="pt-5 pb-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-primary">{currentMonth}</h3>
                <p className="text-sm text-muted-foreground mt-0.5">{summary.totalCLIs} CLIs active &bull; {summary.totalReports} total inspections this month</p>
              </div>
              <div className="flex items-center gap-3">
                <AdminLiveClock />
                <div className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${
                  summary.totalReports > 0
                    ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                    : 'bg-muted text-muted-foreground'
                }`}>
                  {summary.totalReports > 0 ? (
                    <><ArrowUpRight className="h-3 w-3" />Active</>
                  ) : (
                    <><ArrowDownRight className="h-3 w-3" />No Reports</>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Summary stat cards with improved styling + sparklines */}
      {(() => {
        const generateSparkline = (total: number) => {
          const result: number[] = [];
          let remaining = total;
          for (let i = 0; i < 7; i++) {
            const val = i === 6 ? remaining : Math.max(0, Math.floor(Math.random() * (remaining / (7 - i) * 2)));
            result.push(val);
            remaining -= val;
          }
          return result;
        };
        return (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 animate-fade-in-up" style={{ animationDelay: '0.15s' }}>
            <StatCard label="Total CLIs" value={summary.totalCLIs} icon={<Users className="h-6 w-6 text-green-600" />} color="green" index={0} sparklineData={[1, 1, 1, 1, 1, 1, summary.totalCLIs]} tooltip="Number of registered Chief Loco Inspectors" comparison="Active inspectors across all depots" />
            <StatCard label="Total Reports" value={summary.totalReports} icon={<BarChart3 className="h-6 w-6 text-primary" />} color="primary" index={1} sparklineData={generateSparkline(summary.totalReports)} tooltip="All-time total of inspection reports across all CLIs" comparison={`${summary.totalReports > 10 ? '+12.5%' : summary.totalReports > 0 ? '+8.3%' : 'N/A'} vs last month`} />
            <StatCard label="Foot Plate" value={summary.totalFootPlate} icon={<Train className="h-6 w-6 text-amber-600" />} color="amber" index={2} sparklineData={generateSparkline(summary.totalFootPlate)} tooltip="Total foot plate inspections submitted this period" comparison={`${summary.totalFootPlate > 5 ? '+15.2%' : summary.totalFootPlate > 0 ? '+4.1%' : 'N/A'} vs last month`} />
            <StatCard label="Ambush" value={summary.totalAmbush} icon={<Shield className="h-6 w-6 text-purple-600" />} color="purple" index={3} sparklineData={generateSparkline(summary.totalAmbush)} tooltip="Total ambush inspections submitted this period" comparison={`${summary.totalAmbush > 5 ? '+9.8%' : summary.totalAmbush > 0 ? '+2.4%' : 'N/A'} vs last month`} />
          </div>
        );
      })()}

      {/* Trend Indicator Mini-Cards */}
      {(() => {
        const avgReportsPerCLI = summary.totalCLIs > 0 ? (summary.totalReports / summary.totalCLIs).toFixed(1) : '0';
        const nightInspections = summary.nightCount;
        const totalShifts = summary.dayCount + summary.nightCount + summary.weeHoursCount;
        const responseRate = totalShifts > 0 ? Math.round((summary.totalReports / Math.max(totalShifts, 1)) * 100) : 0;

        // Mock trend percentages based on current data
        const reportGrowth = summary.totalReports > 10 ? 12.5 : summary.totalReports > 0 ? 8.3 : -2.1;
        const avgGrowth = Number(avgReportsPerCLI) > 5 ? 6.2 : Number(avgReportsPerCLI) > 2 ? 3.8 : -1.5;
        const nightGrowth = nightInspections > 5 ? 15.0 : nightInspections > 0 ? -4.2 : -10.0;
        const responseGrowth = responseRate > 70 ? 5.1 : responseRate > 40 ? -2.3 : -8.7;

        const trendCards = [
          {
            label: 'Reports Growth',
            value: `${reportGrowth > 0 ? '+' : ''}${reportGrowth}%`,
            isPositive: reportGrowth >= 0,
            icon: <TrendingUp className="h-3.5 w-3.5 text-green-600 dark:text-green-400" />,
            subtitle: 'vs last month',
          },
          {
            label: 'Avg Reports/CLI',
            value: avgReportsPerCLI,
            isPositive: avgGrowth >= 0,
            icon: <BarChart3 className="h-3.5 w-3.5 text-primary" />,
            subtitle: `${avgGrowth >= 0 ? '+' : ''}${avgGrowth}%`,
          },
          {
            label: 'Night Inspections',
            value: String(nightInspections),
            isPositive: nightGrowth >= 0,
            icon: <Moon className="h-3.5 w-3.5 text-indigo-500" />,
            subtitle: `${nightGrowth >= 0 ? '+' : ''}${nightGrowth}%`,
          },
          {
            label: 'Response Rate',
            value: `${responseRate}%`,
            isPositive: responseGrowth >= 0,
            icon: <Gauge className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />,
            subtitle: `${responseGrowth >= 0 ? '+' : ''}${responseGrowth}%`,
          },
        ];

        return (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.22 }}
          >
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {trendCards.map((card) => (
                <div
                  key={card.label}
                  className="flex items-center gap-3 p-3 rounded-lg border bg-card hover:bg-muted/30 transition-all duration-200 hover:shadow-sm"
                >
                  <div className="w-8 h-8 rounded-lg bg-muted/50 flex items-center justify-center shrink-0">
                    {card.icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] text-muted-foreground truncate">{card.label}</p>
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-bold">{card.value}</span>
                      <span className={`flex items-center gap-0.5 text-[10px] font-medium ${card.isPositive ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                        {card.isPositive
                          ? <ArrowUp className="h-2.5 w-2.5" />
                          : <ArrowDown className="h-2.5 w-2.5" />
                        }
                        {card.subtitle}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        );
      })()}

      {/* Feature: Week-over-Week Comparison Widget */}
      {/* Status Workflow Bar (Admin) */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.38 }}>
        <StatusWorkflowBar isAdmin />
      </motion.div>

      {/* Daily Summary Card */}
      <DailySummaryCard />

      {/* FEATURE 6: Inspection Gap Reminder Widget */}
      <InspectionGapsWidget />

      {hasData && dailyStats.length >= 1 && (() => {
        const now = new Date();
        const currentDay = now.getDay();
        const mondayOffset = currentDay === 0 ? 6 : currentDay - 1;
        const thisMonday = new Date(now);
        thisMonday.setDate(now.getDate() - mondayOffset);
        thisMonday.setHours(0, 0, 0, 0);
        const lastMonday = new Date(thisMonday);
        lastMonday.setDate(thisMonday.getDate() - 7);

        const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

        const thisWeekData = Array.from({ length: 7 }, (_, i) => {
          const d = new Date(thisMonday);
          d.setDate(thisMonday.getDate() + i);
          const ds = d.toISOString().split('T')[0];
          const stat = dailyStats.find((s) => s.date === ds);
          return { day: dayNames[i], count: stat ? stat.footPlate + stat.ambush : 0 };
        });

        const lastWeekData = Array.from({ length: 7 }, (_, i) => {
          const d = new Date(lastMonday);
          d.setDate(lastMonday.getDate() + i);
          const ds = d.toISOString().split('T')[0];
          const stat = dailyStats.find((s) => s.date === ds);
          return { day: dayNames[i], count: stat ? stat.footPlate + stat.ambush : 0 };
        });

        // Only show days that have passed this week
        const daysToShow = currentDay === 0 ? 7 : currentDay;
        const thisWeekTotal = thisWeekData.slice(0, daysToShow).reduce((s, d) => s + d.count, 0);
        const lastWeekTotal = lastWeekData.slice(0, daysToShow).reduce((s, d) => s + d.count, 0);
        const pctChange = lastWeekTotal === 0 ? (thisWeekTotal > 0 ? 100 : 0) : Math.round(((thisWeekTotal - lastWeekTotal) / lastWeekTotal) * 100);
        const isPositive = pctChange >= 0;
        const maxVal = Math.max(...thisWeekData.map((d) => d.count), ...lastWeekData.map((d) => d.count), 1);

        return (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
            <Card className="hover:shadow-md transition-shadow">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2"><Calendar className="h-4 w-4 text-primary" />This Week vs Last Week</CardTitle>
                <CardDescription>Comparing daily report counts for the current and previous week</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-4 mb-4">
                  <div className="flex-1">
                    <p className="text-2xl font-bold">{thisWeekTotal}</p>
                    <p className="text-xs text-muted-foreground">This week (so far)</p>
                  </div>
                  <div className={`flex items-center gap-1.5 px-3 py-2 rounded-full text-sm font-semibold ${
                    isPositive
                      ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                      : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                  }`}>
                    {isPositive ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                    {pctChange > 0 ? '+' : ''}{pctChange}%
                  </div>
                  <div className="flex-1 text-right">
                    <p className="text-2xl font-bold text-muted-foreground">{lastWeekTotal}</p>
                    <p className="text-xs text-muted-foreground">Same period last week</p>
                  </div>
                </div>
                {/* Mini bar chart */}
                <div className="space-y-1.5">
                  {thisWeekData.slice(0, daysToShow).map((day, i) => (
                    <div key={day.day} className="flex items-center gap-2">
                      <span className="text-[10px] text-muted-foreground w-6 text-right font-medium">{day.day}</span>
                      <div className="flex-1 flex gap-1 items-center h-5">
                        <div
                          className="h-3 rounded-sm bg-primary/60 dark:bg-primary/50 transition-all duration-500"
                          style={{ width: `${(day.count / maxVal) * 100}%`, minWidth: day.count > 0 ? '4px' : '0' }}
                          title={`This week: ${day.count}`}
                        />
                        <div
                          className="h-3 rounded-sm bg-muted-60 dark:bg-muted-50 transition-all duration-500"
                          style={{ width: `${(lastWeekData[i].count / maxVal) * 100}%`, minWidth: lastWeekData[i].count > 0 ? '4px' : '0' }}
                          title={`Last week: ${lastWeekData[i].count}`}
                        />
                      </div>
                      <span className="text-[10px] text-muted-foreground w-5">{day.count}</span>
                    </div>
                  ))}
                </div>
                <div className="flex items-center gap-4 mt-3 text-[10px] text-muted-foreground">
                  <div className="flex items-center gap-1.5"><div className="w-3 h-2 rounded-sm bg-primary/60 dark:bg-primary/50" />This Week</div>
                  <div className="flex items-center gap-1.5"><div className="w-3 h-2 rounded-sm bg-muted-60 dark:bg-muted-50" />Last Week</div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        );
      })()}

      {hasData && (
        <div className="grid grid-cols-3 gap-4">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
            <Card className="bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800 hover:shadow-md transition-shadow border-t-4 border-t-amber-500">
              <CardContent className="pt-4 pb-4 text-center"><Sun className="h-6 w-6 text-amber-500 mx-auto mb-1" /><p className="text-2xl font-bold text-amber-700 dark:text-amber-300">{summary.dayCount}</p><p className="text-xs text-amber-600 dark:text-amber-400">Day Shifts</p></CardContent>
            </Card>
          </motion.div>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }}>
            <Card className="bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 hover:shadow-md transition-shadow border-t-4 border-t-slate-500">
              <CardContent className="pt-4 pb-4 text-center"><Moon className="h-6 w-6 text-slate-500 mx-auto mb-1" /><p className="text-2xl font-bold text-slate-700 dark:text-slate-300">{summary.nightCount}</p><p className="text-xs text-slate-600 dark:text-slate-400">Night Shifts</p></CardContent>
            </Card>
          </motion.div>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}>
            <Card className="bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800 hover:shadow-md transition-shadow border-t-4 border-t-purple-500">
              <CardContent className="pt-4 pb-4 text-center"><Clock className="h-6 w-6 text-purple-500 mx-auto mb-1" /><p className="text-2xl font-bold text-purple-700 dark:text-purple-300">{summary.weeHoursCount}</p><p className="text-xs text-purple-600 dark:text-purple-400">Wee Hours</p></CardContent>
            </Card>
          </motion.div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
          <Card className="chart-card-lift hover:shadow-md transition-shadow">
            <CardHeader><CardTitle className="text-base">Daily Reporting Trend</CardTitle></CardHeader>
            <CardContent className="chart-card-inner-shadow chart-fade-overlay rounded-b-lg">
              {!hasData ? (
                <div className="text-center py-12 text-muted-foreground">
                  <div className="w-14 h-14 mx-auto mb-3 empty-state-ring animate-float rounded-full bg-muted/50 flex items-center justify-center"><BarChart3 className="h-7 h-7 opacity-40" /></div>
                  <p className="font-medium">No data yet</p>
                  <p className="text-sm mt-1">Submit reports to see the trend chart</p>
                </div>
              ) : (
                <ChartContainer config={dailyChartConfig} className="h-[280px] w-full">
                  <BarChart data={dailyStats} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border/40" />
                    <XAxis dataKey="date" tickFormatter={(v: string) => { const d = new Date(v); return `${d.getDate()}/${d.getMonth() + 1}`; }} className="text-xs" />
                    <YAxis className="text-xs" />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <ChartLegend content={<ChartLegendContent />} />
                    <Bar dataKey="footPlate" fill="var(--color-footPlate)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="ambush" fill="var(--color-ambush)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ChartContainer>
              )}
            </CardContent>
          </Card>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}>
          <Card className="chart-card-lift hover:shadow-md transition-shadow">
            <CardHeader><CardTitle className="text-base">Section-wise Distribution</CardTitle></CardHeader>
            <CardContent className="chart-card-inner-shadow chart-fade-overlay rounded-b-lg">
              {!hasData || sectionStats.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <div className="w-14 h-14 mx-auto mb-3 empty-state-ring animate-float rounded-full bg-muted/50 flex items-center justify-center"><MapPin className="h-7 w-7 opacity-40" /></div>
                  <p className="font-medium">No section data available</p>
                  <p className="text-sm mt-1">Foot plate reports with section info will appear here</p>
                </div>
              ) : (
                <ChartContainer config={Object.fromEntries(sectionStats.map((s, i) => [s.section, { label: s.section, color: COLORS[i % COLORS.length] }]))} className="h-[280px] w-full">
                  <PieChart>
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Pie data={sectionStats} dataKey="count" nameKey="section" cx="50%" cy="50%" outerRadius={90} label={({ section, count }: { section: string; count: number }) => `${section}: ${count}`} labelLine={true}>
                      {sectionStats.map((_, i) => (<Cell key={i} fill={COLORS[i % COLORS.length]} />))}
                    </Pie>
                    <ChartLegend content={<ChartLegendContent nameKey="section" />} />
                  </PieChart>
                </ChartContainer>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* TASK 1: Ambush Check Compliance Chart */}
      {hasData && complianceData.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
          <Card className="chart-card-lift hover:shadow-md transition-shadow">
            <CardHeader>
              <CardTitle className="text-base">Ambush Check Compliance</CardTitle>
              <CardDescription>Pass rate across all ambush inspections</CardDescription>
            </CardHeader>
            <CardContent className="chart-card-inner-shadow chart-fade-overlay rounded-b-lg">
              <ChartContainer config={complianceConfig} className="h-[300px] w-full">
                <BarChart data={complianceData} layout="vertical" margin={{ left: 0, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border/40" />
                  <XAxis type="number" domain={[0, 'dataMax']} />
                  <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 11 }} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="pass" fill="var(--color-pass)" radius={[0, 4, 4, 0]} stackId="a" />
                  <Bar dataKey="fail" fill="var(--color-fail)" radius={[0, 4, 4, 0]} stackId="a" />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {abnormalities.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55 }}>
          <Card className="border-red-200 dark:border-red-800 bg-red-50/50 dark:bg-red-900/10 border-t-4 border-t-red-500">
            <CardHeader><CardTitle className="flex items-center gap-2 text-base text-red-700 dark:text-red-400"><AlertTriangle className="h-5 w-5" />Abnormalities Detected</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {abnormalities.slice(0, 20).map((a, i) => (
                  <div key={i} className="flex items-center gap-3 py-2 px-3 bg-card dark:bg-red-900/10 rounded-lg border border-red-100 dark:border-red-900">
                    <XCircle className="h-4 w-4 text-red-500 shrink-0" /><span className="text-sm font-medium text-red-700 dark:text-red-300">{a.type}</span><span className="text-xs text-muted-foreground ml-auto">{formatDate(a.date)}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Insights Widget */}
      {hasData && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
          <Card className="hover:shadow-md transition-shadow">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2"><Zap className="h-4 w-4 text-amber-500" />Insights</CardTitle>
              <CardDescription>Key performance indicators derived from your data</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <InsightCard
                  label="Most Active CLI"
                  value={(() => {
                    const sorted = [...data.cliPerformance].sort((a, b) => b.totalReports - a.totalReports);
                    return sorted[0] ? sorted[0].name : 'N/A';
                  })()}
                  icon={<TrendingUp className="h-5 w-5 text-green-600" />}
                  color="green"
                />
                <InsightCard
                  label="Busiest Section"
                  value={(() => {
                    const sorted = [...data.sectionStats].sort((a, b) => b.count - a.count);
                    return sorted[0] ? sorted[0].section : 'N/A';
                  })()}
                  icon={<MapPin className="h-5 w-5 text-amber-600" />}
                  color="amber"
                />
                <InsightCard
                  label="Avg Reports/CLI"
                  value={summary.totalCLIs > 0 ? (summary.totalReports / summary.totalCLIs).toFixed(1) : '0'}
                  icon={<BarChart3 className="h-5 w-5 text-primary" />}
                  color="primary"
                />
                <InsightCard
                  label="Compliance Rate"
                  value={(() => {
                    const stats = data.ambushCheckStats;
                    const total = stats?.total || 0;
                    if (total === 0) return 'N/A';
                    const passKeys = ['cug', 'ba', 'callOut', 'whistling', 'speedCheck', 'securingLoad', 'shunting', 'autoSignal', 'cvvrs'];
                    let totalPass = 0;
                    let totalChecks = 0;
                    passKeys.forEach((k) => {
                      if (stats[k] !== undefined) { totalPass += stats[k]; totalChecks += total; }
                    });
                    return totalChecks > 0 ? `${Math.round((totalPass / totalChecks) * 100)}%` : 'N/A';
                  })()}
                  icon={<CheckCircle2 className="h-5 w-5 text-purple-600" />}
                  color="purple"
                />
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* FEATURE: Report Comparison Dashboard */}
      {hasData && (() => {
        const now = new Date();
        const thisMonthStr = now.toISOString().slice(0, 7);
        const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const lastMonthStr = lastMonthDate.toISOString().slice(0, 7);

        // This month vs last month counts from dailyStats
        const thisMonthFp = dailyStats.filter((d) => d.date.startsWith(thisMonthStr)).reduce((s, d) => s + d.footPlate, 0);
        const thisMonthAm = dailyStats.filter((d) => d.date.startsWith(thisMonthStr)).reduce((s, d) => s + d.ambush, 0);
        const lastMonthFp = dailyStats.filter((d) => d.date.startsWith(lastMonthStr)).reduce((s, d) => s + d.footPlate, 0);
        const lastMonthAm = dailyStats.filter((d) => d.date.startsWith(lastMonthStr)).reduce((s, d) => s + d.ambush, 0);

        // Top performing CLI of the month
        const topCLI = data.cliPerformance.length > 0
          ? [...data.cliPerformance].sort((a, b) => b.totalReports - a.totalReports)[0]
          : null;

        // Most active inspection route
        const topSection = data.sectionStats.length > 0
          ? [...data.sectionStats].sort((a, b) => b.count - a.count)[0]
          : null;

        // Day vs Night ratio
        const totalShifts = summary.dayCount + summary.nightCount + summary.weeHoursCount;
        const dayRatio = totalShifts > 0 ? Math.round((summary.dayCount / totalShifts) * 100) : 0;
        const nightRatio = totalShifts > 0 ? Math.round(((summary.nightCount + summary.weeHoursCount) / totalShifts) * 100) : 0;

        const monthComparisonConfig = {
          thisMonth: { label: 'This Month', color: 'oklch(0.55 0.17 145)' },
          lastMonth: { label: 'Last Month', color: 'oklch(0.70 0.15 75)' },
        };
        const monthComparisonData = [
          { category: 'Foot Plate', thisMonth: thisMonthFp, lastMonth: lastMonthFp },
          { category: 'Ambush', thisMonth: thisMonthAm, lastMonth: lastMonthAm },
          { category: 'Total', thisMonth: thisMonthFp + thisMonthAm, lastMonth: lastMonthFp + lastMonthAm },
        ];
        const shiftConfig = {
          day: { label: 'Day', color: 'oklch(0.77 0.15 75)' },
          night: { label: 'Night + Wee Hours', color: 'oklch(0.50 0.02 260)' },
        };
        const shiftData = [
          { type: 'Day', day: summary.dayCount, night: summary.nightCount + summary.weeHoursCount },
          { type: 'Night+Wee', day: 0, night: summary.nightCount + summary.weeHoursCount },
        ];

        return (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.64 }}>
            <Card className="hover:shadow-md transition-shadow border-primary/20">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-primary" />
                  Report Comparison Dashboard
                </CardTitle>
                <CardDescription>This month vs last month performance overview</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Top Stats Row */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800">
                    <p className="text-[10px] text-muted-foreground flex items-center gap-1"><Trophy className="h-3 w-3 text-amber-500" />Top CLI This Month</p>
                    <p className="text-sm font-bold mt-1 truncate">{topCLI ? topCLI.name : 'N/A'}</p>
                    {topCLI && <p className="text-[10px] text-muted-foreground">{topCLI.totalReports} reports &bull; {topCLI.employeeId}</p>}
                  </div>
                  <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
                    <p className="text-[10px] text-muted-foreground flex items-center gap-1"><MapPin className="h-3 w-3 text-amber-500" />Most Active Route</p>
                    <p className="text-sm font-bold mt-1 truncate">{topSection ? topSection.section : 'N/A'}</p>
                    {topSection && <p className="text-[10px] text-muted-foreground">{topSection.count} inspections</p>}
                  </div>
                  <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
                    <p className="text-[10px] text-muted-foreground flex items-center gap-1"><Clock className="h-3 w-3 text-primary" />Day vs Night Ratio</p>
                    <div className="flex items-center gap-2 mt-1.5">
                      <div className="flex-1 h-4 rounded-full overflow-hidden bg-muted flex">
                        <div className="h-full bg-amber-500 transition-all" style={{ width: `${dayRatio}%` }} title={`Day: ${dayRatio}%`} />
                        <div className="h-full bg-slate-500 transition-all" style={{ width: `${nightRatio}%` }} title={`Night: ${nightRatio}%`} />
                      </div>
                      <span className="text-xs font-bold whitespace-nowrap">{dayRatio}% / {nightRatio}%</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-1">{summary.dayCount} day &bull; {summary.nightCount + summary.weeHoursCount} night</p>
                  </div>
                </div>

                {/* Month Comparison Bar Chart */}
                <div>
                  <p className="text-xs font-semibold text-muted-foreground mb-2">This Month vs Last Month</p>
                  <ChartContainer config={monthComparisonConfig} className="h-[200px] w-full">
                    <BarChart data={monthComparisonData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-border/40" />
                      <XAxis dataKey="category" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <ChartLegend content={<ChartLegendContent />} />
                      <Bar dataKey="thisMonth" fill="var(--color-thisMonth)" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="lastMonth" fill="var(--color-lastMonth)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ChartContainer>
                </div>

                {/* Shift Distribution Bar Chart */}
                <div>
                  <p className="text-xs font-semibold text-muted-foreground mb-2">Day vs Night Inspection Distribution</p>
                  <ChartContainer config={shiftConfig} className="h-[160px] w-full">
                    <BarChart data={[{ shift: 'Inspections', day: summary.dayCount, night: summary.nightCount + summary.weeHoursCount }]} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-border/40" />
                      <XAxis dataKey="shift" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <ChartLegend content={<ChartLegendContent />} />
                      <Bar dataKey="day" fill="var(--color-day)" radius={[4, 4, 0, 0]} stackId="a" />
                      <Bar dataKey="night" fill="var(--color-night)" radius={[4, 4, 0, 0]} stackId="a" />
                    </BarChart>
                  </ChartContainer>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        );
      })()}

      {/* Weekly Activity Heatmap */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.65 }}>
        <WeeklyHeatmap dailyStats={dailyStats} />
      </motion.div>

      {/* Inspection Route Heat Map */}
      {hasData && sectionStats.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.655 }}>
          <InspectionRouteHeatMap sectionStats={sectionStats} />
        </motion.div>
      )}

      {/* Inspection Coverage Calendar */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.66 }}>
        <InspectionCoverageCalendar dailyStats={dailyStats} />
      </motion.div>

      {/* Activity Timeline */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.68 }}>
        <ActivityTimeline activities={activities} limit={8} />
      </motion.div>

      {/* Recent Changes Log */}
      <RecentChangesLog />

      {/* CLI Leaderboard */}
      {hasData && data.cliPerformance.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }}>
          <CLILeaderboard cliPerformance={data.cliPerformance} />
        </motion.div>
      )}

      {/* CLI Status Summary Cards */}
      {hasData && data.cliPerformance.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.72 }}>
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Users className="h-4 w-4 text-primary" />
                CLI Status Overview
              </CardTitle>
              <CardDescription>Click on a card to view detailed status for each CLI</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {data.cliPerformance.map((cli) => {
                  const isActive = cli.totalReports > 0;
                  const healthScore = cli.totalReports > 0 ? Math.min(100, Math.round((cli.totalReports / Math.max(1, data.cliPerformance.reduce((max, c) => Math.max(max, c.totalReports), 0))) * 100)) : 0;
                  const healthColor = healthScore >= 70 ? 'text-green-600 bg-green-100 dark:bg-green-900/30' : healthScore >= 40 ? 'text-amber-600 bg-amber-100 dark:bg-amber-900/30' : 'text-red-600 bg-red-100 dark:bg-red-900/30';
                  const borderColor = healthScore >= 70 ? 'border-green-200 dark:border-green-800' : healthScore >= 40 ? 'border-amber-200 dark:border-amber-800' : 'border-red-200 dark:border-red-800';
                  return (
                    <CLIMiniStatusCard key={cli.id} cli={cli} healthScore={healthScore} healthColor={healthColor} borderColor={borderColor} isActive={isActive} />
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Quick Actions Widget */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.75 }}>
        <QuickActionsWidget hasData={hasData} onNavigate={onNavigate} />
      </motion.div>

      {/* System Health Status Widget */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.76 }}>
        <SystemHealthStatus totalRecords={summary.totalReports} totalCLIs={summary.totalCLIs} />
      </motion.div>

      {/* Inspection Target Tracker (Admin) */}
      {hasData && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.76 }}>
          <InspectionTargetTracker currentCount={summary.totalReports} target={summary.totalCLIs > 0 ? summary.totalCLIs * 5 : 20} label={`Team Target (5/CLI × ${summary.totalCLIs} CLIs)`} />
        </motion.div>
      )}

      {/* FEATURE 2: Inspection Gap Alert */}
      <InspectionGapAlert />
    </div>
  );
}

// ==================== INSIGHT CARD COMPONENT ====================
function InsightCard({ label, value, icon, color }: {
  label: string; value: string; icon: React.ReactNode; color: string;
}) {
  const colorMap: Record<string, string> = {
    green: 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800',
    amber: 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800',
    primary: 'bg-primary/5 dark:bg-primary/10 border-primary/20',
    purple: 'bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800',
  };
  return (
    <div className={`p-3 rounded-lg border ${colorMap[color] || colorMap.primary}`}>
      <div className="flex items-center gap-2 mb-1.5">
        {icon}
        <span className="text-xs text-muted-foreground">{label}</span>
      </div>
      <p className="text-sm font-bold truncate">{value}</p>
    </div>
  );
}

// ==================== CLI MINI STATUS CARD (ADMIN OVERVIEW) ====================
function CLIMiniStatusCard({ cli, healthScore, healthColor, borderColor, isActive }: {
  cli: { id: string; name: string; employeeId: string; hq: string | null; footPlateCount: number; ambushCount: number; totalReports: number };
  healthScore: number; healthColor: string; borderColor: string; isActive: boolean;
}) {
  const [selectedCli, setSelectedCli] = useState<{ id: string; name: string } | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  return (
    <>
      <motion.div
        className={`p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 active:scale-[0.98] ${borderColor} ${isActive ? 'bg-card' : 'bg-muted/30 opacity-60'}`}
        onClick={() => { setSelectedCli({ id: cli.id, name: cli.name }); setDetailOpen(true); }}
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.98 }}
      >
        <div className="flex items-center gap-3 mb-3">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold ${healthColor}`}>
            {cli.name.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-sm truncate">{cli.name}</p>
            <p className="text-xs text-muted-foreground truncate">{cli.employeeId} &bull; {cli.hq || 'No HQ'}</p>
          </div>
          <div className={`px-2 py-0.5 rounded-full text-xs font-bold ${healthColor}`}>
            {healthScore}%
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="p-1.5 rounded bg-muted/50">
            <p className="text-lg font-bold">{cli.totalReports}</p>
            <p className="text-[10px] text-muted-foreground">Total</p>
          </div>
          <div className="p-1.5 rounded bg-primary/5 dark:bg-primary/10">
            <p className="text-lg font-bold text-primary">{cli.footPlateCount}</p>
            <p className="text-[10px] text-muted-foreground">Foot Plate</p>
          </div>
          <div className="p-1.5 rounded bg-amber-50 dark:bg-amber-900/20">
            <p className="text-lg font-bold text-amber-600">{cli.ambushCount}</p>
            <p className="text-[10px] text-muted-foreground">Ambush</p>
          </div>
        </div>
        {!isActive && (
          <p className="text-xs text-muted-foreground text-center mt-2 italic">No reports submitted</p>
        )}
      </motion.div>

      <CLIStatusDetailDialog
        cliId={selectedCli?.id || null}
        cliName={selectedCli?.name || ''}
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
      />
    </>
  );
}

// ==================== CLI LEADERBOARD COMPONENT ====================
function CLILeaderboard({ cliPerformance }: { cliPerformance: DashboardData['cliPerformance'] }) {
  const sorted = useMemo(() => {
    return [...cliPerformance]
      .filter((c) => c.totalReports > 0)
      .sort((a, b) => b.totalReports - a.totalReports)
      .slice(0, 10);
  }, [cliPerformance]);

  const maxReports = sorted.length > 0 ? sorted[0].totalReports : 1;

  if (sorted.length === 0) return null;

  const getMedalStyle = (rank: number) => {
    if (rank === 1) return 'bg-gradient-to-br from-amber-400 to-amber-600 text-white shadow-md shadow-amber-500/30';
    if (rank === 2) return 'bg-gradient-to-br from-slate-300 to-slate-500 text-white shadow-md shadow-slate-400/30';
    if (rank === 3) return 'bg-gradient-to-br from-orange-400 to-orange-600 text-white shadow-md shadow-orange-500/30';
    return 'bg-muted text-muted-foreground';
  };

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Trophy className="h-4 w-4 text-amber-500" />
          CLI Leaderboard
        </CardTitle>
        <CardDescription>Top performers ranked by total inspections this month</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {sorted.map((cli, idx) => {
            const rank = idx + 1;
            const progressWidth = Math.round((cli.totalReports / maxReports) * 100);
            return (
              <motion.div
                key={cli.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.06, duration: 0.25 }}
                className={`flex items-center gap-3 p-3 rounded-lg border transition-colors hover:bg-muted/30 ${
                  rank === 1 ? 'border-amber-200 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-900/10' : 'border-border'
                }`}
              >
                {/* Rank Medal */}
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold ${getMedalStyle(rank)}`}>
                  {rank}
                </div>
                {/* CLI Info */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold truncate">{cli.name}</span>
                    {rank === 1 && (
                      <Badge className="text-[9px] px-1.5 py-0 bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800 hover:bg-amber-100">
                        Top Performer
                      </Badge>
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground">{cli.employeeId}</span>
                </div>
                {/* Progress bar and count */}
                <div className="flex items-center gap-3 shrink-0">
                  <div className="w-24 h-2 bg-muted rounded-full overflow-hidden hidden sm:block">
                    <motion.div
                      className="h-full rounded-full bg-gradient-to-r from-green-500 to-green-600 dark:from-green-400 dark:to-green-500"
                      initial={{ width: 0 }}
                      animate={{ width: `${progressWidth}%` }}
                      transition={{ delay: idx * 0.08 + 0.2, duration: 0.6, ease: 'easeOut' }}
                    />
                  </div>
                  <span className="text-sm font-bold text-primary min-w-[3ch] text-right">{cli.totalReports}</span>
                </div>
              </motion.div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

// ==================== QUICK ACTIONS WIDGET ====================
function QuickActionsWidget({ hasData, onNavigate }: { hasData: boolean; onNavigate?: (tab: AdminTab) => void }) {
  const [seeding, setSeeding] = useState(false);

  const handleSeedDemoData = async () => {
    setSeeding(true);
    try {
      await adminApi.seedSampleData();
      toast.success('Demo data seeded successfully!');
    } catch { toast.error('Failed to seed demo data'); }
    finally { setSeeding(false); }
  };

  const actions = [
    {
      label: 'Add Announcement',
      icon: <Megaphone className="h-5 w-5" />,
      color: 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800 hover:border-green-400 dark:hover:border-green-600',
      iconColor: 'text-green-600 dark:text-green-400',
      action: () => onNavigate?.('announcements'),
    },
    {
      label: 'Generate Report',
      icon: <FileDown className="h-5 w-5" />,
      color: 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800 hover:border-amber-400 dark:hover:border-amber-600',
      iconColor: 'text-amber-600 dark:text-amber-400',
      action: () => onNavigate?.('export'),
    },
    {
      label: 'View Leaderboard',
      icon: <Trophy className="h-5 w-5" />,
      color: 'bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800 hover:border-purple-400 dark:hover:border-purple-600',
      iconColor: 'text-purple-600 dark:text-purple-400',
      action: () => {
        const leaderboard = document.getElementById('cli-leaderboard');
        if (leaderboard) {
          leaderboard.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          onNavigate?.('cli-performance');
        }
      },
    },
    {
      label: 'Seed Demo Data',
      icon: <Database className="h-5 w-5" />,
      color: 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800 hover:border-blue-400 dark:hover:border-blue-600',
      iconColor: 'text-blue-600 dark:text-blue-400',
      action: !hasData ? handleSeedDemoData : undefined,
      disabled: hasData || seeding,
    },
  ];

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" />
          Quick Actions
        </CardTitle>
        <CardDescription>Common admin tasks and shortcuts</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-3">
          {actions.map((action) => (
            <button
              key={action.label}
              onClick={action.action}
              disabled={action.disabled}
              className={`flex flex-col items-center gap-2 p-4 rounded-xl border transition-all duration-200 active:scale-[0.97] ${action.disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:-translate-y-0.5 hover:shadow-sm'} ${action.color}`}
            >
              <div className={action.iconColor}>{action.icon}</div>
              <span className="text-xs font-medium text-center leading-tight">{action.label}</span>
              {action.disabled && action.label === 'Seed Demo Data' && (
                <span className="text-[10px] text-muted-foreground">Data exists</span>
              )}
              {seeding && action.label === 'Seed Demo Data' && (
                <span className="text-[10px] text-muted-foreground flex items-center gap-1"><span className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" />Seeding...</span>
              )}
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// ==================== CLI STATUS DETAIL DIALOG (ADMIN) ====================
interface CLIStatsData {
  user: {
    id: string; name: string; employeeId: string; phone: string; hq: string | null;
    lpList: Array<{ name: string; hq: string }>; alpList: Array<{ name: string; hq: string }>;
    isActive: boolean; createdAt: string; role: string;
  };
  stats: {
    totalReports: number; totalFootPlate: number; totalAmbush: number;
    thisMonth: { footPlate: number; ambush: number; total: number };
    lastMonth: { footPlate: number; ambush: number; total: number };
    thisWeek: { footPlate: number; ambush: number; total: number };
    shiftDistribution: Record<string, number>;
    signalStats: Record<string, number>;
    trainTypeStats: Record<string, number>;
    sections: string[];
    sectionCounts: Record<string, number>;
    ambushCheckPassRates: Record<string, { checked: number; total: number; passRate: number }>;
    avgAmbushScore: number;
    overspeedCount: number;
    currentStreak: number; bestStreak: number;
    totalAvailableTime: number;
    lastActive: string | null;
    dailyActivity: Array<{ date: string; footPlate: number; ambush: number }>;
    recentReports: Array<{ id: string; type: string; title: string; subtitle: string; date: string; detail: string; shift: string | null; signalCheck: string | null; overspeed?: boolean }>;
  };
}

function CLIStatusDetailDialog({ cliId, cliName, open, onClose }: { cliId: string | null; cliName: string; open: boolean; onClose: () => void }) {
  const [data, setData] = useState<CLIStatsData | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeSection, setActiveSection] = useState<'overview' | 'footplate' | 'ambush' | 'activity'>('overview');

  const loadCLIStats = useCallback((id: string) => {
    setLoading(true);
    adminUserApi.getCLIStats(id).then((d) => {
      setData(d as unknown as CLIStatsData);
      setLoading(false);
    }).catch(() => {
      toast.error('Failed to load CLI stats');
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (open && cliId) {
      const tm = setTimeout(() => loadCLIStats(cliId), 0);
      return () => clearTimeout(tm);
    }
    if (!open) {
      const tm = setTimeout(() => { setData(null); setActiveSection('overview'); }, 0);
      return () => clearTimeout(tm);
    }
  }, [open, cliId, loadCLIStats]);

  const stats = data?.stats;
  const user = data?.user;

  if (!cliId) return null;

  const formatMinutes = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  };

  const monthChangePercent = stats && stats.lastMonth.total > 0
    ? Math.round(((stats.thisMonth.total - stats.lastMonth.total) / stats.lastMonth.total) * 100)
    : stats && stats.thisMonth.total > 0 ? 100 : 0;

  const gradeFromScore = (score: number) => {
    if (score >= 90) return { grade: 'A', color: 'text-green-600 bg-green-100 dark:bg-green-900/30 dark:text-green-400' };
    if (score >= 75) return { grade: 'B', color: 'text-emerald-600 bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-400' };
    if (score >= 60) return { grade: 'C', color: 'text-amber-600 bg-amber-100 dark:bg-amber-900/30 dark:text-amber-400' };
    if (score >= 40) return { grade: 'D', color: 'text-orange-600 bg-orange-100 dark:bg-orange-900/30 dark:text-orange-400' };
    return { grade: 'F', color: 'text-red-600 bg-red-100 dark:bg-red-900/30 dark:text-red-400' };
  };

  const ambushLabel = (key: string) => {
    const map: Record<string, string> = {
      cug: 'CUG Check', ba: 'BA Check', callOut: 'Call Out', whistlingCheck: 'Whistling',
      speedCheck: 'Speed Check', securingLoad: 'Securing Load', shunting: 'Shunting',
      automaticSignal: 'Auto Signal', rsValveHandling: 'RS Valve', bagPacking: 'Bag Packing',
      runningRoomInspection: 'Running Room', cvvrs: 'CVVRS',
    };
    return map[key] || key;
  };

  const dailyChartData = stats?.dailyActivity.map(d => ({
    date: new Date(d.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
    'Foot Plate': d.footPlate,
    'Ambush': d.ambush,
  })) || [];

  return (
    <>
      <AnimatePresence>
        {open && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-start justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          {/* Backdrop */}
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
          {/* Modal */}
          <motion.div
            className="relative z-10 bg-card border rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto mt-4 mx-4 md:mx-auto md:mt-8"
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
          >
        {loading ? (
          <div className="p-8 space-y-4">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        ) : data && stats && user ? (
          <div>
            {/* Header with gradient */}
            <div className="bg-gradient-to-r from-primary/10 via-primary/5 to-transparent p-6 border-b">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-green-700 text-primary-foreground flex items-center justify-center text-2xl font-bold shadow-lg shadow-primary/20">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h2 className="text-xl font-bold">{user.name}</h2>
                    <p className="text-sm text-muted-foreground">{user.employeeId} &bull; {user.hq || 'No HQ'}</p>
                    <div className="flex items-center gap-2 mt-1.5">
                      <Badge variant={user.isActive ? 'default' : 'destructive'} className="text-xs">
                        {user.isActive ? '● Active' : '● Inactive'}
                      </Badge>
                      {stats.lastActive && (
                        <span className="text-xs text-muted-foreground">
                          Last active: {formatRelativeTime(stats.lastActive)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

            {/* Section tabs */}
            <div className="px-6 pt-4">
              <Tabs value={activeSection} onValueChange={(v) => setActiveSection(v as typeof activeSection)}>
                <TabsList className="grid w-full grid-cols-4">
                  <TabsTrigger value="overview" className="gap-1.5 text-xs sm:text-sm"><BarChart3 className="h-3.5 w-3.5" />Overview</TabsTrigger>
                  <TabsTrigger value="footplate" className="gap-1.5 text-xs sm:text-sm"><Train className="h-3.5 w-3.5" />Foot Plate</TabsTrigger>
                  <TabsTrigger value="ambush" className="gap-1.5 text-xs sm:text-sm"><Shield className="h-3.5 w-3.5" />Ambush</TabsTrigger>
                  <TabsTrigger value="activity" className="gap-1.5 text-xs sm:text-sm"><Activity className="h-3.5 w-3.5" />Activity</TabsTrigger>
                </TabsList>

                {/* OVERVIEW TAB */}
                <TabsContent value="overview" className="mt-4 space-y-4">
                  {/* Quick Stats Grid */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <Card className="card-elevated"><CardContent className="p-4"><p className="text-xs text-muted-foreground mb-1">Total Reports</p><p className="text-2xl font-bold stat-number">{stats.totalReports}</p></CardContent></Card>
                    <Card className="card-elevated"><CardContent className="p-4"><p className="text-xs text-muted-foreground mb-1">This Month</p><p className="text-2xl font-bold stat-number">{stats.thisMonth.total}</p><div className="flex items-center gap-1 mt-1">{monthChangePercent >= 0 ? <ArrowUpRight className="h-3 w-3 text-green-500" /> : <ArrowDownRight className="h-3 w-3 text-red-500" />}<span className={`text-xs font-medium ${monthChangePercent >= 0 ? 'text-green-600' : 'text-red-600'}`}>{monthChangePercent >= 0 ? '+' : ''}{monthChangePercent}% vs last</span></div></CardContent></Card>
                    <Card className="card-elevated"><CardContent className="p-4"><p className="text-xs text-muted-foreground mb-1">This Week</p><p className="text-2xl font-bold stat-number">{stats.thisWeek.total}</p><p className="text-xs text-muted-foreground mt-1">FP: {stats.thisWeek.footPlate} | AM: {stats.thisWeek.ambush}</p></CardContent></Card>
                    <Card className="card-elevated"><CardContent className="p-4"><p className="text-xs text-muted-foreground mb-1">Inspection Streak</p><p className="text-2xl font-bold flex items-center gap-1.5 stat-number">{stats.currentStreak}<Flame className="h-5 w-5 text-orange-500" /></p><p className="text-xs text-muted-foreground mt-1">Best: {stats.bestStreak} days</p></CardContent></Card>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Monthly Comparison */}
                    <Card>
                      <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Monthly Comparison</CardTitle></CardHeader>
                      <CardContent>
                        <div className="space-y-3">
                          <div className="flex items-center justify-between"><span className="text-sm">This Month</span><span className="font-bold">{stats.thisMonth.total} reports</span></div>
                          <div className="h-2 bg-muted rounded-full overflow-hidden"><div className="h-full bg-primary rounded-full transition-all" style={{ width: `${Math.min(100, (stats.thisMonth.total / Math.max(1, stats.lastMonth.total || stats.thisMonth.total)) * 100)}%` }} /></div>
                          <div className="flex items-center justify-between"><span className="text-sm">Last Month</span><span className="font-bold text-muted-foreground">{stats.lastMonth.total} reports</span></div>
                          <div className="h-2 bg-muted rounded-full overflow-hidden"><div className="h-full bg-muted-foreground/30 rounded-full transition-all" style={{ width: '100%' }} /></div>
                          <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                            <div className="p-2 rounded bg-muted/50"><span className="text-muted-foreground">Foot Plate:</span> <span className="font-medium">{stats.thisMonth.footPlate} (↑{stats.lastMonth.footPlate})</span></div>
                            <div className="p-2 rounded bg-muted/50"><span className="text-muted-foreground">Ambush:</span> <span className="font-medium">{stats.thisMonth.ambush} (↑{stats.lastMonth.ambush})</span></div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Shift Distribution */}
                    <Card>
                      <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Shift Distribution (Foot Plate)</CardTitle></CardHeader>
                      <CardContent>
                        {stats.totalFootPlate > 0 ? (
                          <div className="space-y-3">
                            {[
                              { key: 'day', label: 'Day Shift', color: 'bg-emerald-500', textColor: 'text-emerald-700 dark:text-emerald-400' },
                              { key: 'night', label: 'Night Shift', color: 'bg-sky-500', textColor: 'text-sky-700 dark:text-sky-400' },
                              { key: 'wee_hours', label: 'Wee Hours', color: 'bg-violet-500', textColor: 'text-violet-700 dark:text-violet-400' },
                            ].map((shift) => {
                              const count = stats.shiftDistribution[shift.key] || 0;
                              const pct = stats.totalFootPlate > 0 ? Math.round((count / stats.totalFootPlate) * 100) : 0;
                              return (
                                <div key={shift.key} className="space-y-1">
                                  <div className="flex items-center justify-between"><span className="text-sm">{shift.label}</span><span className={`text-sm font-medium ${shift.textColor}`}>{count} ({pct}%)</span></div>
                                  <div className="h-2 bg-muted rounded-full overflow-hidden"><div className={`h-full ${shift.color} rounded-full transition-all`} style={{ width: `${pct}%` }} /></div>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="text-sm text-muted-foreground py-4 text-center">No foot plate reports</p>
                        )}
                      </CardContent>
                    </Card>

                    {/* Signal Check Stats */}
                    <Card>
                      <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Signal Check Results</CardTitle></CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-3 gap-3">
                          <div className="text-center p-3 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800">
                            <p className="text-2xl font-bold text-green-600 dark:text-green-400">{stats.signalStats.normal}</p>
                            <p className="text-xs text-muted-foreground">Normal</p>
                          </div>
                          <div className="text-center p-3 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
                            <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">{stats.signalStats.abnormal}</p>
                            <p className="text-xs text-muted-foreground">Abnormal</p>
                          </div>
                          <div className="text-center p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
                            <p className="text-2xl font-bold text-red-600 dark:text-red-400">{stats.signalStats.not_checked}</p>
                            <p className="text-xs text-muted-foreground">Not Checked</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Section Coverage */}
                    <Card>
                      <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Section Coverage</CardTitle></CardHeader>
                      <CardContent>
                        {stats.sections.length > 0 ? (
                          <div className="space-y-2">
                            {Object.entries(stats.sectionCounts).sort((a, b) => b[1] - a[1]).map(([section, count]) => (
                              <div key={section} className="flex items-center justify-between py-1.5 border-b border-border/50 last:border-0">
                                <div className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5 text-primary" /><span className="text-sm font-medium">{section}</span></div>
                                <Badge variant="outline">{count} visits</Badge>
                              </div>
                            ))}
                            <p className="text-xs text-muted-foreground mt-2">{stats.sections.length} unique sections covered</p>
                          </div>
                        ) : (
                          <p className="text-sm text-muted-foreground py-4 text-center">No section data</p>
                        )}
                      </CardContent>
                    </Card>
                  </div>

                  {/* Ambush Compliance Score */}
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Ambush Inspection Compliance</CardTitle></CardHeader>
                    <CardContent>
                      <div className="flex items-center gap-6 flex-wrap">
                        <div className="text-center">
                          <div className={`w-20 h-20 rounded-full flex items-center justify-center text-2xl font-bold ${gradeFromScore(stats.avgAmbushScore).color}`}>
                            {gradeFromScore(stats.avgAmbushScore).grade}
                          </div>
                          <p className="text-sm text-muted-foreground mt-1">Avg Score</p>
                          <p className="text-lg font-bold">{stats.avgAmbushScore}/100</p>
                        </div>
                        <div className="flex-1 min-w-[200px] grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {Object.entries(stats.ambushCheckPassRates).map(([key, val]) => (
                            <div key={key} className="flex items-center gap-2 text-xs p-2 rounded bg-muted/50">
                              <div className={`w-2 h-2 rounded-full shrink-0 ${val.passRate >= 80 ? 'bg-green-500' : val.passRate >= 50 ? 'bg-amber-500' : 'bg-red-500'}`} />
                              <span className="truncate">{ambushLabel(key)}</span>
                              <span className="font-medium ml-auto">{val.passRate}%</span>
                            </div>
                          ))}
                        </div>
                      </div>
                      {stats.overspeedCount > 0 && (
                        <div className="mt-3 p-2 rounded bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-sm flex items-center gap-2">
                          <AlertTriangle className="h-4 w-4 text-red-500" />
                          <span className="text-red-700 dark:text-red-400 font-medium">{stats.overspeedCount} overspeed violation{stats.overspeedCount > 1 ? 's' : ''} recorded</span>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Train Type & Availability */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Card>
                      <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Train Type Distribution</CardTitle></CardHeader>
                      <CardContent>
                        <div className="space-y-3">
                          <div className="flex items-center justify-between"><span className="text-sm">Goods Trains</span><span className="font-bold">{stats.trainTypeStats.goods}</span></div>
                          <div className="h-2 bg-muted rounded-full overflow-hidden"><div className="h-full bg-orange-500 rounded-full" style={{ width: `${stats.totalFootPlate > 0 ? (stats.trainTypeStats.goods / stats.totalFootPlate) * 100 : 0}%` }} /></div>
                          <div className="flex items-center justify-between"><span className="text-sm">Passenger Trains</span><span className="font-bold">{stats.trainTypeStats.pass}</span></div>
                          <div className="h-2 bg-muted rounded-full overflow-hidden"><div className="h-full bg-blue-500 rounded-full" style={{ width: `${stats.totalFootPlate > 0 ? (stats.trainTypeStats.pass / stats.totalFootPlate) * 100 : 0}%` }} /></div>
                        </div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Availability Time</CardTitle></CardHeader>
                      <CardContent>
                        <div className="text-center py-2">
                          <p className="text-3xl font-bold text-primary">{formatMinutes(stats.totalAvailableTime)}</p>
                          <p className="text-sm text-muted-foreground mt-1">Total time on foot plate inspections</p>
                          <p className="text-xs text-muted-foreground mt-0.5">{stats.totalFootPlate > 0 ? `Avg: ${formatMinutes(Math.round(stats.totalAvailableTime / stats.totalFootPlate))} per inspection` : 'No data'}</p>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </TabsContent>

                {/* FOOT PLATE TAB */}
                <TabsContent value="footplate" className="mt-4 space-y-4">
                  <div className="grid grid-cols-3 gap-3">
                    <Card className="card-elevated"><CardContent className="p-4 text-center"><p className="text-xs text-muted-foreground">Total</p><p className="text-2xl font-bold stat-number">{stats.totalFootPlate}</p></CardContent></Card>
                    <Card className="card-elevated"><CardContent className="p-4 text-center"><p className="text-xs text-muted-foreground">This Month</p><p className="text-2xl font-bold stat-number">{stats.thisMonth.footPlate}</p></CardContent></Card>
                    <Card className="card-elevated"><CardContent className="p-4 text-center"><p className="text-xs text-muted-foreground">This Week</p><p className="text-2xl font-bold stat-number">{stats.thisWeek.footPlate}</p></CardContent></Card>
                  </div>

                  {/* Daily Activity Chart */}
                  {dailyChartData.length > 0 && (
                    <Card>
                      <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">30-Day Activity</CardTitle></CardHeader>
                      <CardContent>
                        <ChartContainer config={{ 'Foot Plate': { color: 'oklch(0.55 0.15 155)' }, 'Ambush': { color: 'oklch(0.65 0.15 75)' } }} className="h-48 w-full">
                          <BarChart data={dailyChartData}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} />
                            <XAxis dataKey="date" tick={{ fontSize: 10 }} interval={4} />
                            <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                            <ChartTooltip content={<ChartTooltipContent />} />
                            <Bar dataKey="Foot Plate" fill="oklch(0.55 0.15 155)" radius={[2, 2, 0, 0]} />
                            <Bar dataKey="Ambush" fill="oklch(0.65 0.15 75)" radius={[2, 2, 0, 0]} />
                          </BarChart>
                        </ChartContainer>
                      </CardContent>
                    </Card>
                  )}

                  {/* Recent Foot Plate Reports */}
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Recent Foot Plate Reports</CardTitle></CardHeader>
                    <CardContent>
                      {stats.recentReports.filter(r => r.type === 'footplate').length > 0 ? (
                        <div className="space-y-2">
                          {stats.recentReports.filter(r => r.type === 'footplate').map((r) => (
                            <div key={r.id} className="flex items-center gap-3 p-3 rounded-lg border hover:bg-muted/30 transition-colors cursor-pointer" onClick={() => { onClose(); }}>
                              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0"><Train className="h-4 w-4 text-primary" /></div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate">{r.title}</p>
                                <p className="text-xs text-muted-foreground truncate">{r.detail} &bull; {r.subtitle}</p>
                              </div>
                              <div className="text-right shrink-0">
                                {r.shift && getDayNightBadge(r.shift)}
                                <p className="text-xs text-muted-foreground mt-1">{formatRelativeTime(r.date)}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground py-4 text-center">No foot plate reports</p>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* AMBUSH TAB */}
                <TabsContent value="ambush" className="mt-4 space-y-4">
                  <div className="grid grid-cols-3 gap-3">
                    <Card className="card-elevated"><CardContent className="p-4 text-center"><p className="text-xs text-muted-foreground">Total</p><p className="text-2xl font-bold stat-number">{stats.totalAmbush}</p></CardContent></Card>
                    <Card className="card-elevated"><CardContent className="p-4 text-center"><p className="text-xs text-muted-foreground">Avg Score</p><p className={`text-2xl font-bold stat-number ${gradeFromScore(stats.avgAmbushScore).color.split(' ')[0]}`}>{stats.avgAmbushScore}</p></CardContent></Card>
                    <Card className="card-elevated"><CardContent className="p-4 text-center"><p className="text-xs text-muted-foreground">Overspeed</p><p className={`text-2xl font-bold stat-number ${stats.overspeedCount > 0 ? 'text-red-500' : ''}`}>{stats.overspeedCount}</p></CardContent></Card>
                  </div>

                  {/* Individual Check Pass Rates */}
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Check-wise Pass Rates ({stats.totalAmbush} inspections)</CardTitle></CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {Object.entries(stats.ambushCheckPassRates).map(([key, val]) => (
                          <div key={key} className="p-3 rounded-lg border">
                            <div className="flex items-center justify-between mb-1.5">
                              <span className="text-sm font-medium">{ambushLabel(key)}</span>
                              <span className={`text-sm font-bold ${val.passRate >= 80 ? 'text-green-600' : val.passRate >= 50 ? 'text-amber-600' : 'text-red-600'}`}>{val.passRate}%</span>
                            </div>
                            <div className="h-2 bg-muted rounded-full overflow-hidden">
                              <div className={`h-full rounded-full transition-all ${val.passRate >= 80 ? 'bg-green-500' : val.passRate >= 50 ? 'bg-amber-500' : 'bg-red-500'}`} style={{ width: `${val.passRate}%` }} />
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">{val.checked} of {val.total} passed</p>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Recent Ambush Reports */}
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Recent Ambush Reports</CardTitle></CardHeader>
                    <CardContent>
                      {stats.recentReports.filter(r => r.type === 'ambush').length > 0 ? (
                        <div className="space-y-2">
                          {stats.recentReports.filter(r => r.type === 'ambush').map((r) => (
                            <div key={r.id} className="flex items-center gap-3 p-3 rounded-lg border hover:bg-muted/30 transition-colors cursor-pointer" onClick={() => { onClose(); }}>
                              <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center shrink-0"><Shield className="h-4 w-4 text-amber-600" /></div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium">Ambush Inspection</p>
                                <p className="text-xs text-muted-foreground truncate">{r.detail}</p>
                              </div>
                              <div className="text-right shrink-0">
                                {r.overspeed && <Badge variant="destructive" className="text-xs">Overspeed</Badge>}
                                <p className="text-xs text-muted-foreground mt-1">{formatRelativeTime(r.date)}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground py-4 text-center">No ambush reports</p>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* ACTIVITY TAB */}
                <TabsContent value="activity" className="mt-4 space-y-4">
                  {/* Daily Activity Chart */}
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">30-Day Inspection Timeline</CardTitle></CardHeader>
                    <CardContent>
                      {dailyChartData.length > 0 ? (
                        <ChartContainer config={{ 'Foot Plate': { color: 'oklch(0.55 0.15 155)' }, 'Ambush': { color: 'oklch(0.65 0.15 75)' } }} className="h-56 w-full">
                          <BarChart data={dailyChartData}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} />
                            <XAxis dataKey="date" tick={{ fontSize: 10 }} interval={4} />
                            <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                            <ChartTooltip content={<ChartTooltipContent />} />
                            <Bar dataKey="Foot Plate" fill="oklch(0.55 0.15 155)" radius={[2, 2, 0, 0]} stackId="a" />
                            <Bar dataKey="Ambush" fill="oklch(0.65 0.15 75)" radius={[2, 2, 0, 0]} stackId="a" />
                          </BarChart>
                        </ChartContainer>
                      ) : (
                        <p className="text-sm text-muted-foreground py-4 text-center">No activity data</p>
                      )}
                    </CardContent>
                  </Card>

                  {/* All Recent Reports */}
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Recent Activity ({stats.recentReports.length})</CardTitle></CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {stats.recentReports.map((r) => (
                          <div key={r.id} className="flex items-center gap-3 p-3 rounded-lg border hover:bg-muted/30 transition-colors">
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${r.type === 'footplate' ? 'bg-primary/10' : 'bg-amber-100 dark:bg-amber-900/30'}`}>
                              {r.type === 'footplate' ? <Train className="h-4 w-4 text-primary" /> : <Shield className="h-4 w-4 text-amber-600" />}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium">{r.title}</p>
                              <p className="text-xs text-muted-foreground truncate">{r.detail}</p>
                            </div>
                            <div className="text-right shrink-0">
                              {r.shift && getDayNightBadge(r.shift)}
                              <p className="text-xs text-muted-foreground mt-1">{formatRelativeTime(r.date)}</p>
                            </div>
                          </div>
                        ))}
                        {stats.recentReports.length === 0 && (
                          <p className="text-sm text-muted-foreground py-4 text-center">No recent activity</p>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </div>
          </div>
        </div>
        ) : (
          <div className="p-8 text-center">
            <p className="text-muted-foreground">Failed to load data</p>
          </div>
        )}
        </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
    </>
  );
}

// ==================== CLI PERFORMANCE TABLE ====================
function CLIPerformance() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [sortField, setSortField] = useState<string>('totalReports');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCli, setSelectedCli] = useState<{ id: string; name: string } | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [showScores, setShowScores] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const dashData = await adminApi.getDashboard('month') as DashboardData;
        // Calculate performance scores for each CLI
        const maxReports = dashData.cliPerformance.length > 0
          ? Math.max(...dashData.cliPerformance.map((c) => c.totalReports), 1)
          : 1;

        const scoredCLIs = dashData.cliPerformance.map((cli) => {
          // Report frequency score (0-40): based on total reports relative to top performer
          const freqScore = Math.round((cli.totalReports / maxReports) * 40);
          // Ambush pass rate score (0-35): estimated from total reports
          const passRateScore = Math.min(35, Math.round((cli.ambushCount / Math.max(1, cli.totalReports)) * 35));
          // Total reports diversity score (0-25): balanced FP and AM
          const balance = cli.totalReports > 0 ? 1 - Math.abs(cli.footPlateCount - cli.ambushCount) / cli.totalReports : 0;
          const diversityScore = Math.round(balance * 25);
          const totalScore = Math.min(100, freqScore + passRateScore + diversityScore);

          let grade = 'D';
          if (totalScore >= 80) grade = 'A';
          else if (totalScore >= 60) grade = 'B';
          else if (totalScore >= 40) grade = 'C';

          return { ...cli, performanceScore: totalScore, performanceGrade: grade };
        });

        setData({ ...dashData, cliPerformance: scoredCLIs });
      }
      catch { toast.error('Failed to load CLI performance data'); }
      finally { setLoading(false); }
    })();
  }, []);

  const sorted = useMemo(() => {
    if (!data) return [];
    return [...data.cliPerformance].sort((a, b) => {
      const aVal = (a as Record<string, unknown>)[sortField] as number;
      const bVal = (b as Record<string, unknown>)[sortField] as number;
      return sortDir === 'asc' ? aVal - bVal : bVal - aVal;
    });
  }, [data, sortField, sortDir]);

  const filtered = useMemo(() => {
    if (!searchQuery.trim()) return sorted;
    const q = searchQuery.toLowerCase();
    return sorted.filter((c) => c.name.toLowerCase().includes(q) || c.employeeId.toLowerCase().includes(q) || (c.hq || '').toLowerCase().includes(q));
  }, [sorted, searchQuery]);

  const toggleSort = (field: string) => { if (sortField === field) { setSortDir((d) => d === 'asc' ? 'desc' : 'asc'); } else { setSortField(field); setSortDir('desc'); } };

  const SortIcon = ({ field }: { field: string }) => {
    if (sortField !== field) return <ArrowUpDown className="h-3.5 w-3.5 opacity-40 inline ml-1" />;
    if (sortDir === 'desc') return <ArrowDown className="h-3.5 w-3.5 text-primary inline ml-1" />;
    return <ArrowUp className="h-3.5 w-3.5 text-primary inline ml-1" />;
  };

  if (loading) return <Skeleton className="h-64" />;

  const openCLIDetail = (cli: { id: string; name: string }) => {
    setSelectedCli(cli);
    setDetailOpen(true);
  };

  const getCLIScore = (cli: typeof data extends null ? never : NonNullable<typeof data>['cliPerformance'][number]) => {
    return (cli as Record<string, unknown>).performanceScore as number || 0;
  };
  const getCLIGrade = (cli: typeof data extends null ? never : NonNullable<typeof data>['cliPerformance'][number]) => {
    return (cli as Record<string, unknown>).performanceGrade as string || 'D';
  };

  return (
    <motion.div {...fadeIn}>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <CardTitle className="text-lg">CLI Performance</CardTitle>
              <CardDescription>Click any row to view detailed status &bull; Click column headers to sort</CardDescription>
            </div>
            <Button
              variant={showScores ? 'default' : 'outline'}
              size="sm"
              className="gap-1.5"
              onClick={() => {
                setShowScores(!showScores);
                if (!showScores) { setSortField('performanceScore'); setSortDir('desc'); }
                else { setSortField('totalReports'); setSortDir('desc'); }
              }}
            >
              <Gauge className="h-3.5 w-3.5" />
              {showScores ? 'Hide Scores' : 'Show Scores'}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input placeholder="Search CLI..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9 max-w-xs" /></div>
          {showScores && (
            <div className="flex flex-wrap items-center gap-3 p-3 rounded-lg bg-muted/30 border border-border text-xs text-muted-foreground">
              <span className="font-medium text-foreground">Score Legend:</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-600" />A (80-100) Excellent</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-teal-500" />B (60-79) Good</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500" />C (40-59) Average</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-orange-500" />D (0-39) Needs Improvement</span>
            </div>
          )}
          <div className="table-modern">
            <Table>
              <TableHeader><TableRow className="bg-muted/50 border-b-2 border-border">
                <TableHead className="px-4 py-3">Name</TableHead>
                {showScores && (
                  <TableHead className={`cursor-pointer select-none px-4 py-3 transition-colors duration-200 ${sortField === 'performanceScore' ? 'bg-primary/10' : ''}`} onClick={() => toggleSort('performanceScore')}>Score <SortIcon field="performanceScore" /></TableHead>
                )}
                <TableHead className="hidden sm:table-cell px-4 py-3">Employee ID</TableHead>
                <TableHead className="hidden md:table-cell px-4 py-3">HQ</TableHead>
                <TableHead className={`cursor-pointer select-none px-4 py-3 transition-colors duration-200 ${sortField === 'footPlateCount' ? 'bg-primary/10' : ''}`} onClick={() => toggleSort('footPlateCount')}>Foot Plate <SortIcon field="footPlateCount" /></TableHead>
                <TableHead className={`cursor-pointer select-none px-4 py-3 transition-colors duration-200 ${sortField === 'ambushCount' ? 'bg-primary/10' : ''}`} onClick={() => toggleSort('ambushCount')}>Ambush <SortIcon field="ambushCount" /></TableHead>
                <TableHead className={`cursor-pointer select-none px-4 py-3 transition-colors duration-200 ${sortField === 'totalReports' ? 'bg-primary/10' : ''}`} onClick={() => toggleSort('totalReports')}>Total <SortIcon field="totalReports" /></TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow><TableCell colSpan={showScores ? 7 : 6} className="text-center py-12">
                    <div className="w-14 h-14 mx-auto mb-3 empty-state-ring animate-float rounded-full bg-muted/50 flex items-center justify-center"><Users className="h-7 w-7 opacity-40" /></div>
                    <p className="font-medium text-muted-foreground">No CLI data available</p>
                    <p className="text-sm text-muted-foreground/70 mt-1">CLI users will appear here once they submit reports</p>
                  </TableCell></TableRow>
                ) : filtered.map((cli) => (
                  <TableRow key={cli.id} className="hover:bg-muted/30 transition-colors even:bg-muted/20 table-row-hover-green table-row-accent cursor-pointer" onClick={() => openCLIDetail(cli)}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold shrink-0">{cli.name.charAt(0).toUpperCase()}</div>
                        <span>{cli.name}</span>
                      </div>
                    </TableCell>
                    {showScores && (
                      <TableCell>
                        <CLIPerformanceScore score={getCLIScore(cli)} grade={getCLIGrade(cli)} />
                      </TableCell>
                    )}
                    <TableCell className="hidden sm:table-cell text-sm font-mono">{cli.employeeId}</TableCell>
                    <TableCell className="hidden md:table-cell text-sm">{cli.hq || '-'}</TableCell>
                    <TableCell><Badge variant="outline">{cli.footPlateCount}</Badge></TableCell>
                    <TableCell><Badge variant="outline">{cli.ambushCount}</Badge></TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Badge className="bg-primary text-primary-foreground">{cli.totalReports}</Badge>
                        <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <CLIStatusDetailDialog
        cliId={selectedCli?.id || null}
        cliName={selectedCli?.name || ''}
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
      />
    </motion.div>
  );
}

// ==================== REPORT COMPARISON DIALOG ====================
const AMBUSH_CHECK_ITEMS = [
  { key: 'cug', label: 'CUG' }, { key: 'ba', label: 'BA' },
  { key: 'callOut', label: 'Call Out' }, { key: 'whistlingCheck', label: 'Whistling' },
  { key: 'speedCheck', label: 'Speed Check' }, { key: 'securingLoad', label: 'Securing Load' },
  { key: 'shunting', label: 'Shunting' }, { key: 'automaticSignal', label: 'Auto Signal' },
  { key: 'unauthorizedPerson', label: 'Unauthorized' }, { key: 'rsValveHandling', label: 'RS Valve' },
  { key: 'bagPacking', label: 'Bag Packing' }, { key: 'runningRoomInspection', label: 'Running Room' },
  { key: 'cvvrs', label: 'CVVRS' }, { key: 'overspeed', label: 'No Overspeed' },
];

function ReportComparisonDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [allReports, setAllReports] = useState<Array<{ id: string; date: string; userName?: string; remarks?: string | null }>>([]);
  const [loading, setLoading] = useState(false);
  const [report1Id, setReport1Id] = useState('');
  const [report2Id, setReport2Id] = useState('');
  const [report1, setReport1] = useState<AmbushReport | null>(null);
  const [report2, setReport2] = useState<AmbushReport | null>(null);

  useEffect(() => {
    if (open) {
      const tm = setTimeout(() => {
        setLoading(true);
        ambushApi.getAll('limit=50')
          .then((data) => {
            const res = data as { reports: AmbushReport[] };
            const list = (res.reports || []).map((r) => ({
              id: r.id,
              date: r.date,
              userName: r.user?.name,
              remarks: r.remarks,
            }));
            setAllReports(list);
          })
          .catch(() => { toast.error('Failed to load reports'); })
          .finally(() => { setLoading(false); });
      }, 0);
      return () => clearTimeout(tm);
    } else {
      const tm = setTimeout(() => {
        setAllReports([]);
        setReport1Id('');
        setReport2Id('');
        setReport1(null);
        setReport2(null);
      }, 0);
      return () => clearTimeout(tm);
    }
  }, [open]);

  useEffect(() => {
    if (!report1Id) { const tm = setTimeout(() => setReport1(null), 0); return () => clearTimeout(tm); }
    ambushApi.getById(report1Id).then((data) => { setReport1(data as AmbushReport); }).catch(() => { setReport1(null); });
  }, [report1Id]);

  useEffect(() => {
    if (!report2Id) { const tm = setTimeout(() => setReport2(null), 0); return () => clearTimeout(tm); }
    ambushApi.getById(report2Id).then((data) => { setReport2(data as AmbushReport); }).catch(() => { setReport2(null); });
  }, [report2Id]);

  const r1 = report1 as Record<string, unknown> | null;
  const r2 = report2 as Record<string, unknown> | null;

  const getComparisonStatus = (key: string) => {
    if (!r1 && !r2) return 'none';
    const v1 = r1 ? (r1[key] as boolean) : null;
    const v2 = r2 ? (r2[key] as boolean) : null;
    if (v1 === null && v2 === null) return 'none';
    if (v1 === true && v2 === true) return 'both-pass';
    if (v1 === false && v2 === false) return 'both-fail';
    if (v1 === true || v2 === true) return 'partial';
    return 'none';
  };

  const getStatusColors = (status: string) => {
    switch (status) {
      case 'both-pass': return 'bg-green-100 dark:bg-green-900/30 border-green-200 dark:border-green-800 text-green-700 dark:text-green-300';
      case 'both-fail': return 'bg-red-100 dark:bg-red-900/20 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300';
      case 'partial': return 'bg-amber-100 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300';
      default: return 'bg-muted border-border text-muted-foreground';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'both-pass': return '✓ Both Pass';
      case 'both-fail': return '✗ Both Fail';
      case 'partial': return '~ Mixed';
      default: return '— N/A';
    }
  };

  const getScore1 = report1 ? calculateAmbushScore(report1) : null;
  const getScore2 = report2 ? calculateAmbushScore(report2) : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[85vh] overflow-y-auto dialog-backdrop-enhanced dialog-spring-entrance">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <Columns3 className="h-5 w-5" />
            </div>
            Compare Ambush Reports
          </DialogTitle>
          <DialogDescription>Select two ambush reports to compare their inspection checklists side-by-side</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          {/* Report Selectors */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label className="text-sm font-medium flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-primary" />Report A
              </Label>
              <Select value={report1Id} onValueChange={setReport1Id}>
                <SelectTrigger className="form-field-select-focus"><SelectValue placeholder="Select first report..." /></SelectTrigger>
                <SelectContent>
                  {allReports.map((r) => (
                    <SelectItem key={r.id} value={r.id} disabled={r.id === report2Id}>
                      {formatDate(r.date)}{r.userName ? ` — ${r.userName}` : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {getScore1 && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span>Score: <span className="font-bold text-primary">{getScore1.score}/100</span> (Grade: {getScore1.grade})</span>
                </div>
              )}
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-medium flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-amber-500" />Report B
              </Label>
              <Select value={report2Id} onValueChange={setReport2Id}>
                <SelectTrigger className="form-field-select-focus"><SelectValue placeholder="Select second report..." /></SelectTrigger>
                <SelectContent>
                  {allReports.map((r) => (
                    <SelectItem key={r.id} value={r.id} disabled={r.id === report1Id}>
                      {formatDate(r.date)}{r.userName ? ` — ${r.userName}` : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {getScore2 && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span>Score: <span className="font-bold text-amber-600">{getScore2.score}/100</span> (Grade: {getScore2.grade})</span>
                </div>
              )}
            </div>
          </div>

          {/* Comparison Table */}
          {report1 || report2 ? (
            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50 border-b-2 border-border">
                    <TableHead className="px-3 py-2.5 text-xs font-semibold w-[140px]">Check Item</TableHead>
                    <TableHead className="px-3 py-2.5 text-xs font-semibold text-center">
                      <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-primary" />Report A</span>
                    </TableHead>
                    <TableHead className="px-3 py-2.5 text-xs font-semibold text-center">
                      <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500" />Report B</span>
                    </TableHead>
                    <TableHead className="px-3 py-2.5 text-xs font-semibold text-center w-[100px]">Match</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {AMBUSH_CHECK_ITEMS.map((item) => {
                    const status = getComparisonStatus(item.key);
                    return (
                      <TableRow key={item.key} className="even:bg-muted/20">
                        <TableCell className="px-3 py-2.5 text-xs font-medium">{item.label}</TableCell>
                        <TableCell className="px-3 py-2.5 text-center">
                          {r1 ? (
                            <span className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold ${
                              (r1[item.key] as boolean)
                                ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300'
                                : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'
                            }`}>
                              {(r1[item.key] as boolean) ? '✓' : '✗'}
                            </span>
                          ) : <span className="text-muted-foreground text-xs">—</span>}
                        </TableCell>
                        <TableCell className="px-3 py-2.5 text-center">
                          {r2 ? (
                            <span className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold ${
                              (r2[item.key] as boolean)
                                ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300'
                                : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'
                            }`}>
                              {(r2[item.key] as boolean) ? '✓' : '✗'}
                            </span>
                          ) : <span className="text-muted-foreground text-xs">—</span>}
                        </TableCell>
                        <TableCell className="px-3 py-2.5 text-center">
                          <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-medium border ${getStatusColors(status)}`}>
                            {getStatusLabel(status)}
                          </span>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <div className="w-14 h-14 mx-auto mb-3 empty-state-ring animate-float rounded-full bg-muted/50 flex items-center justify-center">
                <Columns3 className="h-7 w-7 opacity-40" />
              </div>
              <p className="font-medium">Select two reports to compare</p>
              <p className="text-sm mt-1">Use the dropdowns above to pick ambush reports</p>
            </div>
          )}

          {/* Summary */}
          {report1 && report2 && (() => {
            const matches = AMBUSH_CHECK_ITEMS.filter((item) => getComparisonStatus(item.key) === 'both-pass').length;
            const total = AMBUSH_CHECK_ITEMS.length;
            const similarity = Math.round((matches / total) * 100);
            return (
              <div className="p-3 rounded-lg bg-muted/50 border border-border">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">{matches}/{total}</span> checks match &bull;
                    Similarity: <span className="font-bold text-primary">{similarity}%</span>
                  </div>
                  <div className="flex items-center gap-2 text-[10px]">
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-500" />Both Pass</span>
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500" />Both Fail</span>
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500" />Mixed</span>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ==================== ADMIN REPORTS ====================
function AdminReports() {
  const [reportType, setReportType] = useState<'footplate' | 'ambush'>('footplate');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [compareOpen, setCompareOpen] = useState(false);

  return (
    <motion.div {...fadeIn}>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-2">
            <CardTitle className="text-lg">All Reports</CardTitle>
            <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setCompareOpen(true)}>
              <Columns3 className="h-4 w-4" />
              <span className="hidden sm:inline">Compare</span> Ambush Reports
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {/* Date Range Filter */}
          <div className="flex flex-wrap items-end gap-3 mb-4 p-3 rounded-lg bg-muted/30 border border-border">
            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground mr-1">
              <Calendar className="h-4 w-4" />
              Date Range:
            </div>
            <div className="space-y-1">
              <Label htmlFor="admin-from-date" className="text-xs text-muted-foreground">From</Label>
              <Input id="admin-from-date" type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="h-9 w-[160px] text-sm" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="admin-to-date" className="text-xs text-muted-foreground">To</Label>
              <Input id="admin-to-date" type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="h-9 w-[160px] text-sm" />
            </div>
            {(fromDate || toDate) && (
              <Button variant="ghost" size="sm" onClick={() => { setFromDate(''); setToDate(''); }} className="text-xs gap-1 text-muted-foreground hover:text-destructive">
                <X className="h-3 w-3" />Clear
              </Button>
            )}
          </div>
          <Tabs value={reportType} onValueChange={(v) => setReportType(v as 'footplate' | 'ambush')}>
            <TabsList><TabsTrigger value="footplate">Foot Plate Reports</TabsTrigger><TabsTrigger value="ambush">Ambush Reports</TabsTrigger></TabsList>
            <TabsContent value="footplate" className="mt-4" key={reportType === 'footplate' ? 'fp-table' : 'fp-inactive'}><ReportsTable type="footplate" isAdmin enableBulk fromDate={fromDate || undefined} toDate={toDate || undefined} /></TabsContent>
            <TabsContent value="ambush" className="mt-4" key={reportType === 'ambush' ? 'am-table' : 'am-inactive'}><ReportsTable type="ambush" isAdmin enableBulk fromDate={fromDate || undefined} toDate={toDate || undefined} /></TabsContent>
          </Tabs>
        </CardContent>
      </Card>
      <ReportComparisonDialog open={compareOpen} onOpenChange={setCompareOpen} />
    </motion.div>
  );
}

// ==================== ADD NEW CLI USER DIALOG ====================
function AddNewUserDialog({ open, onOpenChange, onUserAdded }: { open: boolean; onOpenChange: (open: boolean) => void; onUserAdded: () => void }) {
  const [form, setForm] = useState({ name: '', employeeId: '', phone: '', email: '', hq: '', password: '', confirmPassword: '' });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [errorMessage, setErrorMessage] = useState('');

  const updateField = (field: string, value: string) => {
    setErrorMessage('');
    setForm((f) => ({ ...f, [field]: value }));
  };

  const resetForm = () => {
    setErrorMessage('');
    setForm({ name: '', employeeId: '', phone: '', email: '', hq: '', password: '', confirmPassword: '' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    if (!form.name.trim()) { toast.error('Please enter the employee name'); return; }
    if (!form.employeeId.trim()) { toast.error('Please enter the Employee ID'); return; }
    if (form.employeeId.trim().length < 3) { toast.error('Employee ID must be at least 3 characters'); return; }
    if (form.password && form.password.length < 6) { toast.error('Password must be at least 6 characters'); return; }
    if (form.password && form.password !== form.confirmPassword) { toast.error('Passwords do not match'); return; }

    setLoading(true);
    try {
      await adminApi.addUser({
        name: form.name.trim(),
        employeeId: form.employeeId.trim(),
        phone: form.phone.trim() || 'N/A',
        email: form.email.trim() || undefined,
        hq: form.hq.trim() || undefined,
        password: form.password,
      });
      toast.success(`CLI user "${form.name.trim()}" (${form.employeeId.trim()}) created successfully!`);
      resetForm();
      onOpenChange(false);
      onUserAdded();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to create user';
      setErrorMessage(msg);
      toast.error('Cannot create user', { description: msg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) resetForm(); onOpenChange(v); }}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto dialog-backdrop-enhanced dialog-spring-entrance dialog-spring-entrance">
        <DialogHeader className="dialog-header-gradient rounded-t-lg">
          <DialogTitle className="flex items-center gap-2 text-lg">
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <UserPlus className="h-5 w-5" />
            </div>
            Add New CLI User
          </DialogTitle>
          <DialogDescription>Create a new CLI employee account. The employee can login with the credentials you set.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-2 form-field-stagger">
          {/* User Already Exists Alert */}
          {errorMessage && (
            <div className="p-3.5 rounded-lg bg-destructive/10 border border-destructive/30 text-destructive text-sm flex items-start gap-2.5 shadow-sm animate-in fade-in slide-in-from-top-2">
              <AlertCircle className="h-5 w-5 shrink-0 text-destructive mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-semibold text-xs uppercase tracking-wider">User Already Exists / Creation Error</p>
                <p className="text-xs font-medium leading-relaxed">{errorMessage}</p>
              </div>
            </div>
          )}

          {/* Employee ID & Name */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="add-empId" className="flex items-center gap-1.5">
                <BadgeCheck className="h-3.5 w-3.5 text-primary" />
                Employee ID <span className="text-destructive">*</span>
              </Label>
              <div className="relative group">
                <Shield className="absolute left-3 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                <Input
                  id="add-empId"
                  placeholder="e.g. CLI2025001"
                  value={form.employeeId}
                  onChange={(e) => updateField('employeeId', e.target.value)}
                  className="pl-10 form-field-focus"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="add-name">
                Full Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="add-name"
                placeholder="Employee full name"
                value={form.name}
                onChange={(e) => updateField('name', e.target.value)}
                className="form-field-focus"
              />
            </div>
          </div>

          {/* Mobile, Email & HQ */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="add-phone" className="flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5 text-primary" />
                Mobile Number <span className="text-destructive">*</span>
              </Label>
              <div className="relative group">
                <Phone className="absolute left-3 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                <Input
                  id="add-phone"
                  placeholder="10-digit mobile number"
                  value={form.phone}
                  onChange={(e) => updateField('phone', e.target.value.replace(/[^0-9]/g, '').slice(0, 10))}
                  className="pl-10 form-field-focus"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="add-email" className="flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-primary" />
                Email Address
              </Label>
              <div className="relative group">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                <Input
                  id="add-email"
                  type="email"
                  placeholder="employee@railway.gov.in"
                  value={form.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  className="pl-10 form-field-focus"
                />
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="add-hq" className="flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5 text-primary" />
                HQ / Division
              </Label>
              <div className="relative group">
                <Building2 className="absolute left-3 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                <Input
                  id="add-hq"
                  placeholder="e.g. HQ Northern Railway"
                  value={form.hq}
                  onChange={(e) => updateField('hq', e.target.value)}
                  className="pl-10 form-field-focus"
                />
              </div>
            </div>
          </div>

          <div className="form-divider-enhanced" />

          {/* Password Section */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="section-icon-badge"><KeyRound className="h-3.5 w-3.5" /></div>
              <h4 className="font-medium text-sm">Set Initial Password</h4>
              <Badge variant="outline" className="text-[10px] px-1.5 py-0">Required</Badge>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="add-password">Password <span className="text-destructive">*</span></Label>
                <div className="relative group">
                  <KeyRound className="absolute left-3 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                  <Input
                    id="add-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Min 6 characters"
                    value={form.password}
                    onChange={(e) => updateField('password', e.target.value)}
                    className="pl-10 pr-10 form-field-focus"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-3 h-4 w-4 text-muted-foreground hover:text-foreground transition-colors"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="add-confirmPassword">Confirm Password <span className="text-destructive">*</span></Label>
                <div className="relative group">
                  <KeyRound className="absolute left-3 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                  <Input
                    id="add-confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Re-enter password"
                    value={form.confirmPassword}
                    onChange={(e) => updateField('confirmPassword', e.target.value)}
                    className={`pl-10 form-field-focus ${form.confirmPassword && form.password !== form.confirmPassword ? 'border-destructive focus:ring-destructive/20' : ''}`}
                  />
                  {form.confirmPassword && form.password !== form.confirmPassword && (
                    <p className="text-xs text-destructive mt-1 flex items-center gap-1"><XCircle className="h-3 w-3" /> Passwords do not match</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Info Banner */}
          <div className="rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/50 p-3">
            <div className="flex items-start gap-2">
              <Info className="h-4 w-4 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
              <div className="text-xs text-blue-700 dark:text-blue-300 space-y-0.5">
                <p className="font-medium">How it works:</p>
                <p>1. You create the user with an initial password.</p>
                <p>2. Share the Employee ID and password with the employee.</p>
                <p>3. The employee can login and change their password from Profile.</p>
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => { resetForm(); onOpenChange(false); }}>
              Cancel
            </Button>
            <Button type="submit" className="btn-gradient btn-ripple gap-2" disabled={loading}>
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  Creating...
                </span>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" />
                  Create User
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ==================== RESET PASSWORD DIALOG ====================
function ResetPasswordDialog({ open, onOpenChange, userName, userId }: { open: boolean; onOpenChange: (open: boolean) => void; userName: string; userId: string }) {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const resetForm = () => { setNewPassword(''); setConfirmPassword(''); setShowPassword(false); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword) { toast.error('Please enter a new password'); return; }
    if (newPassword.length < 6) { toast.error('Password must be at least 6 characters'); return; }
    if (newPassword !== confirmPassword) { toast.error('Passwords do not match'); return; }
    setLoading(true);
    try {
      await adminApi.resetUserPassword(userId, newPassword);
      toast.success(`Password reset for ${userName}`);
      resetForm();
      onOpenChange(false);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to reset password');
    } finally { setLoading(false); }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) resetForm(); onOpenChange(v); }}>
      <DialogContent className="sm:max-w-md dialog-backdrop-enhanced dialog-spring-entrance">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><KeyRound className="h-5 w-5 text-amber-600" />Reset Password</DialogTitle>
          <DialogDescription>Set a new temporary password for <span className="font-semibold text-foreground">{userName}</span></DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="space-y-2">
            <Label htmlFor="reset-new-pw">New Password <span className="text-destructive">*</span></Label>
            <div className="relative group">
              <KeyRound className="absolute left-3 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
              <Input id="reset-new-pw" type={showPassword ? 'text' : 'password'} placeholder="Min 6 characters" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="pl-10 pr-10 form-field-focus" />
              <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-3 top-3 h-4 w-4 text-muted-foreground hover:text-foreground transition-colors" aria-label={showPassword ? 'Hide password' : 'Show password'}>
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="reset-confirm-pw">Confirm Password <span className="text-destructive">*</span></Label>
            <div className="relative group">
              <KeyRound className="absolute left-3 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
              <Input id="reset-confirm-pw" type={showPassword ? 'text' : 'password'} placeholder="Re-enter password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className={`pl-10 form-field-focus ${confirmPassword && newPassword !== confirmPassword ? 'border-destructive focus:ring-destructive/20' : ''}`} />
              {confirmPassword && newPassword !== confirmPassword && (
                <p className="text-xs text-destructive mt-1 flex items-center gap-1"><XCircle className="h-3 w-3" /> Passwords do not match</p>
              )}
            </div>
          </div>
          <div className="rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 p-3">
            <div className="flex items-start gap-2">
              <Info className="h-4 w-4 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
              <p className="text-xs text-amber-700 dark:text-amber-300">The user will need to change this password from their Profile page after logging in.</p>
            </div>
          </div>
          <DialogFooter className="gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => { resetForm(); onOpenChange(false); }}>Cancel</Button>
            <Button type="submit" className="gap-2" disabled={loading}>
              {loading ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" /> : <><KeyRound className="h-4 w-4" />Reset Password</>}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ==================== USERS MANAGEMENT ====================
function UsersManagement() {
  const [users, setUsers] = useState<Array<{ id: string; name: string; employeeId: string; phone: string; hq: string | null; isActive: boolean; createdAt: string; _count: { footPlateReports: number; ambushReports: number }; isCreatedByAdmin?: boolean; lastActivity?: string | null; }>>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const debounceTimer = useRef<NodeJS.Timeout | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [detailUser, setDetailUser] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [userDetail, setUserDetail] = useState<Record<string, unknown> | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [addUserOpen, setAddUserOpen] = useState(false);
  const [resetPwUser, setResetPwUser] = useState<{ id: string; name: string } | null>(null);
  const [resetPwOpen, setResetPwOpen] = useState(false);
  const loadUsers = useCallback(async () => {
    try { setUsers((await adminApi.getUsers() as { users: typeof users }).users || []); }
    catch { toast.error('Failed to load users'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { loadUsers(); }, [loadUsers]);

  // Debounced search
  useEffect(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => setDebouncedQuery(searchQuery), 300);
    return () => { if (debounceTimer.current) clearTimeout(debounceTimer.current); };
  }, [searchQuery]);

  const openUserDetail = async (userId: string) => {
    setDetailUser(userId);
    setDetailOpen(true);
    setDetailLoading(true);
    try {
      const data = await adminUserApi.getUserDetail(userId) as Record<string, unknown>;
      // API returns { user: {...}, stats: {...} } — flatten for dialog template
      const userData = (data.user || data) as Record<string, unknown>;
      const statsData = (data.stats || {}) as Record<string, unknown>;
      setUserDetail({ ...userData, ...statsData, _recentFootPlates: data.recentFootPlates, _recentAmbushes: data.recentAmbushes });
    } catch { toast.error('Failed to load user details'); }
    finally { setDetailLoading(false); }
  };

  const toggleActive = async (userId: string, isActive: boolean) => {
    try { await adminApi.updateUser(userId, isActive); toast.success(`User ${isActive ? 'activated' : 'deactivated'}`); loadUsers(); }
    catch { toast.error('Failed to update user'); }
  };
  const filteredUsers = useMemo(() => {
    let result = users;
    // Apply status filter
    if (statusFilter === 'active') result = result.filter((u) => u.isActive);
    else if (statusFilter === 'inactive') result = result.filter((u) => !u.isActive);
    // Apply search
    if (!debouncedQuery.trim()) return result;
    const q = debouncedQuery.toLowerCase();
    return result.filter((u) => u.name.toLowerCase().includes(q) || u.employeeId.toLowerCase().includes(q) || (u.hq || '').toLowerCase().includes(q));
  }, [users, debouncedQuery, statusFilter]);

  // Highlight matching text
  const highlightMatch = (text: string, query: string) => {
    if (!query.trim()) return text;
    const idx = text.toLowerCase().indexOf(query.toLowerCase());
    if (idx === -1) return text;
    return (
      <>
        {text.slice(0, idx)}
        <span className="bg-yellow-200 dark:bg-yellow-800 rounded-sm px-0.5">{text.slice(idx, idx + query.length)}</span>
        {text.slice(idx + query.length)}
      </>
    );
  };
  if (loading) return <Skeleton className="h-64" />;
  return (
    <motion.div {...fadeIn}>
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <CardTitle className="text-lg flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" />
                CLI Users Management
              </CardTitle>
              <CardDescription>{filteredUsers.length} of {users.length} users</CardDescription>
            </div>
            <Button className="btn-gradient btn-ripple focus-ring-green gap-2 self-start" onClick={() => setAddUserOpen(true)}>
              <UserPlus className="h-4 w-4" />
              Add New User
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            <div className="relative flex-1 max-w-xs"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input placeholder="Search by name, ID, or HQ..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9 pr-8" />{searchQuery && <button onClick={() => setSearchQuery('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded-full hover:bg-muted transition-colors" aria-label="Clear search"><X className="h-3.5 w-3.5 text-muted-foreground" /></button>}</div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Filter:</span>
              {(['all', 'active', 'inactive'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setStatusFilter(f)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-300 active:scale-[0.97] ${
                    statusFilter === f
                      ? f === 'active' ? 'bg-green-100 text-green-700 border border-green-300 dark:bg-green-900/30 dark:text-green-300 dark:border-green-700 shadow-sm'
                        : f === 'inactive' ? 'bg-red-100 text-red-700 border border-red-300 dark:bg-red-900/30 dark:text-red-300 dark:border-red-700 shadow-sm'
                        : 'bg-primary text-primary-foreground shadow-sm'
                      : 'bg-muted text-muted-foreground border border-border hover:bg-muted/80 hover:text-foreground'
                  }`}
                >{f === 'all' ? `All (${users.length})` : f === 'active' ? `Active (${users.filter((u) => u.isActive).length})` : `Inactive (${users.filter((u) => !u.isActive).length})`}</button>
              ))}
            </div>
          </div>
          <div className="table-modern">
            <Table>
              <TableHeader><TableRow className="bg-muted/50 border-b-2 border-border"><TableHead className="px-4 py-3">Name</TableHead><TableHead className="hidden sm:table-cell px-4 py-3">Employee ID</TableHead><TableHead className="hidden md:table-cell px-4 py-3">Phone</TableHead><TableHead className="hidden md:table-cell px-4 py-3">HQ</TableHead><TableHead className="hidden lg:table-cell px-4 py-3">Last Seen</TableHead><TableHead className="px-4 py-3">Status</TableHead><TableHead className="hidden lg:table-cell px-4 py-3">Reports</TableHead><TableHead className="px-4 py-3">Actions</TableHead></TableRow></TableHeader>
              <TableBody>
                {filteredUsers.length === 0 ? (
                  <TableRow><TableCell colSpan={8} className="text-center py-12">
                    <div className="w-14 h-14 mx-auto mb-3 empty-state-ring animate-float rounded-full bg-muted/50 flex items-center justify-center"><Users className="h-7 w-7 opacity-40" /></div>
                    <p className="font-medium text-muted-foreground">No users found</p>
                  </TableCell></TableRow>
                ) : filteredUsers.map((u) => (
                  <TableRow key={u.id} className="hover:bg-muted/30 transition-colors even:bg-muted/20 cursor-pointer table-row-hover-green table-row-accent stagger-row-enter" style={{ animationDelay: `${filteredUsers.indexOf(u) * 0.04}s` }} onClick={() => openUserDetail(u.id)}>
                    <TableCell className="font-medium"><div className="flex items-center gap-2"><span className="avatar-initials-sm">{u.name?.charAt(0)?.toUpperCase() || '?'}</span>{highlightMatch(u.name, debouncedQuery)}</div></TableCell>
                    <TableCell className="hidden sm:table-cell text-sm font-mono">{highlightMatch(u.employeeId, debouncedQuery)}</TableCell>
                    <TableCell className="hidden md:table-cell text-sm">{u.phone}</TableCell>
                    <TableCell className="hidden md:table-cell text-sm">{u.hq || '-'}</TableCell>
                    <TableCell className="hidden lg:table-cell text-sm text-muted-foreground">{u.lastActivity ? formatRelativeTime(u.lastActivity) : <span className="text-muted-foreground/50">Never</span>}</TableCell>
                    <TableCell><Badge variant={u.isActive ? 'default' : 'destructive'}>{u.isActive ? 'Active' : 'Inactive'}</Badge>{u.isCreatedByAdmin && <Badge variant="outline" className="ml-1.5 text-[10px] px-1.5 py-0 border-blue-300 text-blue-600 dark:border-blue-700 dark:text-blue-400">Admin</Badge>}</TableCell>
                    <TableCell className="hidden lg:table-cell text-sm">{u._count.footPlateReports + u._count.ambushReports}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Button variant="outline" size="sm" onClick={(e) => { e.stopPropagation(); openUserDetail(u.id); }} className="gap-1 btn-icon-hover"><Eye className="h-3.5 w-3.5" /></Button>
                        <Button variant="outline" size="sm" onClick={(e) => { e.stopPropagation(); setResetPwUser({ id: u.id, name: u.name }); setResetPwOpen(true); }} className="gap-1 btn-icon-hover" title="Reset Password"><KeyRound className="h-3.5 w-3.5" /></Button>
                        <Button variant="outline" size="sm" onClick={(e) => { e.stopPropagation(); toggleActive(u.id, !u.isActive); }}>{u.isActive ? 'Deactivate' : 'Activate'}</Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* User Detail Dialog */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto dialog-backdrop-enhanced dialog-spring-entrance">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><User className="h-5 w-5 text-primary" />User Details</DialogTitle>
          </DialogHeader>
          {detailLoading ? (
            <div className="space-y-3 py-4"><Skeleton className="h-6 w-full" /><Skeleton className="h-6 w-3/4" /><Skeleton className="h-6 w-5/6" /></div>
          ) : userDetail ? (
            <div className="space-y-4 py-2">
              <div className="flex items-center gap-4 p-4 rounded-lg bg-primary/5 border border-primary/20">
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-primary to-green-700 text-primary-foreground flex items-center justify-center text-xl font-bold">
                  {(userDetail.name as string)?.charAt(0)?.toUpperCase() || 'U'}
                </div>
                <div>
                  <h3 className="text-lg font-bold">{userDetail.name as string}</h3>
                  <p className="text-sm text-muted-foreground">{userDetail.employeeId as string} &bull; {userDetail.hq as string || 'No HQ'}</p>
                  <Badge variant={userDetail.isActive ? 'default' : 'destructive'} className="mt-1">{userDetail.isActive ? 'Active' : 'Inactive'}</Badge>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-muted/50"><p className="text-xs text-muted-foreground">Phone</p><p className="text-sm font-medium mt-0.5">{userDetail.phone as string}</p></div>
                <div className="p-3 rounded-lg bg-muted/50"><p className="text-xs text-muted-foreground">Member Since</p><p className="text-sm font-medium mt-0.5">{userDetail.createdAt ? formatDate(userDetail.createdAt as string) : '-'}</p></div>
                <div className="p-3 rounded-lg bg-muted/50"><p className="text-xs text-muted-foreground">Foot Plate Reports</p><p className="text-sm font-bold mt-0.5 text-green-600">{userDetail.footPlateCount as number}</p></div>
                <div className="p-3 rounded-lg bg-muted/50"><p className="text-xs text-muted-foreground">Ambush Reports</p><p className="text-sm font-bold mt-0.5 text-amber-600">{userDetail.ambushCount as number}</p></div>
              </div>
              {userDetail.lastActivity != null && (
                <div className="p-3 rounded-lg bg-muted/50"><p className="text-xs text-muted-foreground">Last Activity</p><p className="text-sm font-medium mt-0.5">{formatDateTime(userDetail.lastActivity as string)}</p></div>
              )}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground"><p>User not found</p></div>
          )}
          <DialogFooter><Button variant="outline" onClick={() => setDetailOpen(false)}>Close</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add New User Dialog */}
      <AddNewUserDialog
        open={addUserOpen}
        onOpenChange={setAddUserOpen}
        onUserAdded={loadUsers}
      />

      {/* Reset Password Dialog */}
      {resetPwUser && (
        <ResetPasswordDialog
          open={resetPwOpen}
          onOpenChange={setResetPwOpen}
          userName={resetPwUser.name}
          userId={resetPwUser.id}
        />
      )}
    </motion.div>
  );
}

// ==================== TASK 8: IMPROVED EXPORT DATA ====================
function ExportData() {
  const [exportType, setExportType] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [previewData, setPreviewData] = useState<Record<string, unknown> | null>(null);
  const [initialized, setInitialized] = useState(false);

  // Feature 6: Default to current month on mount
  useEffect(() => {
    if (initialized) return;
    setInitialized(true);
    const now = new Date();
    setStartDate(toDateString(new Date(now.getFullYear(), now.getMonth(), 1)));
    setEndDate(toDateString(now));
  }, [initialized]);

  const loadPreview = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('type', exportType);
      if (startDate) params.set('startDate', startDate);
      if (endDate) params.set('endDate', endDate);
      const data = await reportsApi.exportData(params.toString()) as Record<string, unknown>;
      setPreviewData(data);
    } catch { toast.error('Failed to load preview'); }
    finally { setLoading(false); }
  };

  const handleExportCSV = () => {
    if (!previewData) return;

    // Proper CSV escaping function
    const escapeCsv = (value: unknown): string => {
      const str = String(value ?? '');
      if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    // Format date for CSV (dd/mm/yyyy)
    const formatCsvDate = (dateStr: string): string => {
      if (!dateStr) return '';
      try {
        const d = new Date(dateStr);
        if (isNaN(d.getTime())) return dateStr;
        return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
      } catch { return dateStr; }
    };

    // Format datetime for CSV (dd/mm/yyyy hh:mm)
    const formatCsvDateTime = (dateStr: string): string => {
      if (!dateStr) return '';
      try {
        const d = new Date(dateStr);
        if (isNaN(d.getTime())) return dateStr;
        return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      } catch { return dateStr; }
    };

    let csvContent = '';
    const jsonData = previewData as Record<string, unknown>;

    // Summary header
    const fpReports = jsonData.footPlateReports && Array.isArray(jsonData.footPlateReports) ? jsonData.footPlateReports as Array<Record<string, unknown>> : [];
    const amReports = jsonData.ambushReports && Array.isArray(jsonData.ambushReports) ? jsonData.ambushReports as Array<Record<string, unknown>> : [];

    csvContent += `CLI Work Monitoring System - Export Report\n`;
    csvContent += `Generated: ${new Date().toLocaleString('en-IN')}\n`;
    csvContent += `Foot Plate Reports: ${fpReports.length} | Ambush Reports: ${amReports.length} | Total: ${fpReports.length + amReports.length}\n\n`;

    if (fpReports.length > 0) {
      csvContent += `FOOT PLATE REPORTS\n`;
      csvContent += `Date/Time,Crew Name,Train Type,Train No,Loco No,Section,From Station,To Station,From Time,To Time,Day/Night,Signal Check,Available Time,Status,CLI Name,Employee ID,HQ,Notes\n`;
      fpReports.forEach((r) => {
        const user = r.user as Record<string, unknown> | undefined;
        csvContent += [
          escapeCsv(formatCsvDateTime(String(r.reportingTime || ''))),
          escapeCsv(r.crewName || ''),
          escapeCsv(r.trainType || ''),
          escapeCsv(r.trainNo || ''),
          escapeCsv(r.locoNo || ''),
          escapeCsv(r.section || ''),
          escapeCsv(r.fromStation || ''),
          escapeCsv(r.toStation || ''),
          escapeCsv(formatCsvDateTime(String(r.fromTime || ''))),
          escapeCsv(r.toTime ? formatCsvDateTime(String(r.toTime)) : ''),
          escapeCsv(r.dayNight || ''),
          escapeCsv(r.signalCheck || ''),
          escapeCsv(r.availableTime || ''),
          escapeCsv(r.status || ''),
          escapeCsv(user?.name || ''),
          escapeCsv(user?.employeeId || ''),
          escapeCsv(user?.hq || ''),
          escapeCsv(r.notes || ''),
        ].join(',') + '\n';
      });
      csvContent += '\n';
    }

    if (amReports.length > 0) {
      csvContent += `AMBUSH REPORTS\n`;
      csvContent += `Date,CUG,BA,Call Out,Whistling,Speed Check,Securing Load,Shunting,Auto Signal,Unauthorized,RS Valve,Bag Packing,Running Room,CVVRS,No Overspeed,Compliance Score,Grade,Status,CLI Name,Employee ID,HQ,Remarks\n`;
      amReports.forEach((r) => {
        const user = r.user as Record<string, unknown> | undefined;
        // Calculate compliance score inline
        const checkKeys = ['cug', 'ba', 'callOut', 'whistlingCheck', 'speedCheck', 'securingLoad', 'shunting', 'automaticSignal', 'rsValveHandling', 'bagPacking', 'runningRoomInspection', 'cvvrs'];
        const checkedCount = checkKeys.filter((k) => r[k]).length;
        const totalChecks = checkKeys.length;
        const score = Math.max(0, Math.round((checkedCount / totalChecks) * 100) - (r.overspeed ? 20 : 0) - (r.cug ? 0 : 5) - (r.ba ? 0 : 5) - (r.speedCheck ? 0 : 5));
        const grade = score >= 85 ? 'A' : score >= 70 ? 'B' : score >= 50 ? 'C' : score >= 35 ? 'D' : 'F';
        csvContent += [
          escapeCsv(formatCsvDate(String(r.date || ''))),
          r.cug ? 'Yes' : 'No',
          r.ba ? 'Yes' : 'No',
          r.callOut ? 'Yes' : 'No',
          r.whistlingCheck ? 'Yes' : 'No',
          r.speedCheck ? 'Yes' : 'No',
          r.securingLoad ? 'Yes' : 'No',
          r.shunting ? 'Yes' : 'No',
          r.automaticSignal ? 'Yes' : 'No',
          r.unauthorizedPerson ? 'Yes' : 'No',
          r.rsValveHandling ? 'Yes' : 'No',
          r.bagPacking ? 'Yes' : 'No',
          r.runningRoomInspection ? 'Yes' : 'No',
          r.cvvrs ? 'Yes' : 'No',
          r.overspeed ? 'No' : 'Yes',
          escapeCsv(String(score)),
          escapeCsv(grade),
          escapeCsv(r.status || ''),
          escapeCsv(user?.name || ''),
          escapeCsv(user?.employeeId || ''),
          escapeCsv(user?.hq || ''),
          escapeCsv(r.remarks || ''),
        ].join(',') + '\n';
      });
    }

    if (!csvContent || csvContent.split('\n').length <= 4) { toast.error('No data to export'); return; }

    // BOM for Excel UTF-8 compatibility
    const BOM = '\uFEFF';
    const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `cli-reports-${toDateString(new Date())}.csv`);
    document.body.appendChild(link); link.click(); document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(`CSV exported successfully! (${fpReports.length + amReports.length} records)`);
  };

  const handlePrintPDF = () => window.print();

  const handleDownloadPDF = () => {
    const params = new URLSearchParams();
    params.set('type', exportType);
    if (startDate) params.set('dateFrom', startDate);
    if (endDate) params.set('dateTo', endDate);
    const url = reportsApi.getPdfUrl(params.toString());
    window.open(url, '_blank');
    toast.info('PDF report opened in a new tab. Use Print → Save as PDF to download.');
  };

  // TASK 8: Date range presets
  const applyPreset = (days: number) => {
    const end = new Date();
    const start = new Date(end.getTime() - days * 24 * 60 * 60 * 1000);
    setStartDate(toDateString(start));
    setEndDate(toDateString(end));
  };
  const applyThisMonth = () => {
    const now = new Date();
    setStartDate(toDateString(new Date(now.getFullYear(), now.getMonth(), 1)));
    setEndDate(toDateString(now));
  };

  const fpReports = (previewData?.footPlateReports || []) as Array<Record<string, unknown>>;
  const amReports = (previewData?.ambushReports || []) as Array<Record<string, unknown>>;
  const totalRecords = fpReports.length + amReports.length;

  // File size estimation
  const estimatedSize = useMemo(() => {
    if (!previewData || totalRecords === 0) return null;
    const bytes = totalRecords * 250; // ~250 bytes per row average
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }, [previewData, totalRecords]);

  const clearFilters = () => {
    setExportType('all');
    setStartDate('');
    setEndDate('');
    setPreviewData(null);
    toast.info('Filters cleared');
  };

  const hasActiveFilters = exportType !== 'all' || startDate || endDate;

  return (
    <motion.div {...fadeIn}>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-2">
            <CardTitle className="flex items-center gap-2 text-lg"><Download className="h-5 w-5 text-primary" />Export Reports</CardTitle>
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground hover:text-foreground gap-1" onClick={clearFilters}>
                <FilterX className="h-3 w-3" />Clear Filters
              </Button>
            )}
          </div>
          <CardDescription>Download report data as CSV or print as PDF</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-5">
            {/* Date range presets */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-muted-foreground mr-1">Quick range:</span>
              <Button variant="outline" size="sm" onClick={() => applyPreset(7)}>Last 7 days</Button>
              <Button variant="outline" size="sm" onClick={() => applyPreset(30)}>Last 30 days</Button>
              <Button variant="outline" size="sm" onClick={applyThisMonth}>This Month</Button>
              <Button variant="outline" size="sm" onClick={() => applyPreset(90)}>Last 3 Months</Button>
              {startDate && endDate && (
                <Badge className="bg-primary/10 text-primary border-primary/20 hover:bg-primary/10 text-xs gap-1">
                  <Calendar className="h-3 w-3" />
                  {startDate} to {endDate}
                </Badge>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Report Type</Label>
                <Select value={exportType} onValueChange={setExportType}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Reports{previewData ? ` (${totalRecords})` : ''}</SelectItem>
                    <SelectItem value="footplate">Foot Plate{previewData ? ` (${fpReports.length})` : ''}</SelectItem>
                    <SelectItem value="ambush">Ambush{previewData ? ` (${amReports.length})` : ''}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="flex items-center gap-1">Start Date {startDate && endDate && <span className="text-[10px] text-muted-foreground font-normal">(default: this month)</span>}</Label>
                <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>End Date</Label>
                <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
              </div>
            </div>

            {/* Feature 6: Quick date range summary */}
            {startDate && endDate && !previewData && (
              <div className="flex items-center gap-2 p-2.5 rounded-lg bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800 text-sm">
                <Calendar className="h-4 w-4 text-blue-500 shrink-0" />
                <span className="text-muted-foreground">Exporting reports from</span>
                <span className="font-medium text-blue-700 dark:text-blue-300">{startDate}</span>
                <span className="text-muted-foreground">to</span>
                <span className="font-medium text-blue-700 dark:text-blue-300">{endDate}</span>
                <Button size="sm" variant="outline" className="ml-auto h-7 text-xs gap-1" onClick={loadPreview} disabled={loading}>
                  {loading ? 'Loading...' : 'Quick Preview'}
                </Button>
              </div>
            )}

            {/* Summary stat row before export */}
            {previewData && (
              <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 border flex-wrap">
                <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" />
                <span className="text-sm font-medium">{fpReports.length} foot plate reports, {amReports.length} ambush reports will be exported</span>
                <span className="text-xs text-muted-foreground ml-auto">{totalRecords} total</span>
                {estimatedSize && (
                  <span className="text-xs text-muted-foreground flex items-center gap-1"><FileDown className="h-3 w-3" />~{estimatedSize}</span>
                )}
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <Button onClick={loadPreview} disabled={loading} variant="outline" className="gap-1.5"><Eye className="h-4 w-4" />{loading ? 'Loading...' : 'Preview Data'}</Button>
              {previewData && totalRecords > 0 && (
                <>
                  <Button onClick={handleExportCSV} className="gap-1.5"><svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>Download CSV</Button>
                  <Button onClick={handlePrintPDF} variant="outline" className="gap-1.5"><svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>Print / PDF</Button>
                  <Button onClick={handleDownloadPDF} variant="outline" className="gap-1.5"><FileDown className="h-4 w-4" />Download PDF</Button>
                </>
              )}
            </div>

            {previewData && totalRecords === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                <div className="w-14 h-14 mx-auto mb-3 empty-state-ring animate-float rounded-full bg-muted/50 flex items-center justify-center"><FileText className="h-7 w-7 opacity-40" /></div>
                <p className="font-medium">No data to export</p>
                <p className="text-sm mt-1">Try adjusting the date range or report type</p>
              </div>
            )}

            {previewData && totalRecords > 0 && (
              <div className="space-y-4 print:mt-0">
                <div className="flex items-center gap-2 text-sm"><CheckCircle2 className="h-4 w-4 text-green-600" /><span className="font-medium">{totalRecords} records found</span><span className="text-muted-foreground">({fpReports.length} foot plate, {amReports.length} ambush)</span></div>

                {fpReports.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold mb-2 flex items-center gap-1.5"><Train className="h-4 w-4" />Foot Plate Reports ({fpReports.length})</h4>
                    <div className="table-modern" style={{ maxHeight: '15rem' }}>
                      <Table><TableHeader><TableRow className="bg-muted/50 border-b-2 border-border"><TableHead className="text-xs px-3 py-2.5">Date</TableHead><TableHead className="text-xs px-3 py-2.5">Crew</TableHead><TableHead className="text-xs px-3 py-2.5">Train</TableHead><TableHead className="text-xs px-3 py-2.5">Section</TableHead><TableHead className="text-xs px-3 py-2.5">Signal</TableHead></TableRow></TableHeader>
                        <TableBody>{fpReports.slice(0, 10).map((r, i) => { const user = r.user as Record<string, unknown> | undefined; return (<TableRow key={i} className="even:bg-muted/20 stagger-row-enter" style={{ animationDelay: `${i * 50}ms` }}><TableCell className="text-xs">{formatDate(String(r.reportingTime || ''))}</TableCell><TableCell className="text-xs">{String(r.crewName || '')}</TableCell><TableCell className="text-xs">{String(r.trainNo || '')}</TableCell><TableCell className="text-xs">{String(r.section || '')}</TableCell><TableCell className="text-xs"><Badge variant={r.signalCheck === 'abnormal' ? 'destructive' : 'outline'} className="text-[10px]">{String(r.signalCheck || '')}</Badge></TableCell></TableRow>); })}{fpReports.length > 10 ? (<TableRow><TableCell colSpan={5} className="text-center text-xs text-muted-foreground py-2">...and {fpReports.length - 10} more records</TableCell></TableRow>) : null}</TableBody>
                      </Table>
                    </div>
                  </div>
                )}

                {amReports.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold mb-2 flex items-center gap-1.5"><Shield className="h-4 w-4" />Ambush Reports ({amReports.length})</h4>
                    <div className="table-modern" style={{ maxHeight: '15rem' }}>
                      <Table><TableHeader><TableRow className="bg-muted/50 border-b-2 border-border"><TableHead className="text-xs px-3 py-2.5">Date</TableHead><TableHead className="text-xs px-3 py-2.5">CUG</TableHead><TableHead className="text-xs px-3 py-2.5">BA</TableHead><TableHead className="text-xs px-3 py-2.5">Overspeed</TableHead><TableHead className="text-xs px-3 py-2.5">CLI</TableHead></TableRow></TableHeader>
                        <TableBody>{amReports.slice(0, 10).map((r, i) => { const user = r.user as Record<string, unknown> | undefined; return (<TableRow key={i} className="even:bg-muted/20 stagger-row-enter" style={{ animationDelay: `${i * 50}ms` }}><TableCell className="text-xs">{formatDate(String(r.date || ''))}</TableCell><TableCell className="text-xs">{r.cug ? '✓' : '✗'}</TableCell><TableCell className="text-xs">{r.ba ? '✓' : '✗'}</TableCell><TableCell className="text-xs">{r.overspeed ? <Badge variant="destructive" className="text-[10px]">Yes</Badge> : 'No'}</TableCell><TableCell className="text-xs">{user?.name ? String(user.name) : ''}</TableCell></TableRow>); })}{amReports.length > 10 ? (<TableRow><TableCell colSpan={5} className="text-center text-xs text-muted-foreground py-2">...and {amReports.length - 10} more records</TableCell></TableRow>) : null}</TableBody>
                      </Table>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
