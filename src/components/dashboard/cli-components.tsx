'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuthStore } from '@/store/auth';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';
import {
  Card, CardHeader, CardTitle, CardDescription, CardContent,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Tooltip, TooltipTrigger, TooltipContent,
} from '@/components/ui/tooltip';
import { Separator } from '@/components/ui/separator';
import {
  ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent,
} from '@/components/ui/chart';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from 'recharts';
import { formatDate, formatDateTime, formatRelativeTime, fadeIn, toLocalDateTimeString, toDateString, calculateInspectionStreak } from '@/lib/utils';
import { footPlateApi, ambushApi, activityApi, userApi, counselingApi, reminderApi, announcementApi, messagesApi, reportsApi } from '@/lib/api';
import { useAutoRefresh } from '@/hooks/use-auto-refresh';
import type {
  FootPlateReport, AmbushReport, RecentActivity, CounselingReport, Announcement,
  CLITab, PageState,
} from '@/lib/types';
import { getDayNightBadge, ComplianceScoreBadge } from '@/components/ui-shared';
import {
  Train, Shield, ClipboardList, Clock, FileText, User, HomeIcon,
  Megaphone, Bell, Plus, HeartHandshake, Eye, TrendingUp,
  MapPin, Calendar, Building2, Activity, Gauge, Flame, Trophy,
  CheckCircle2, XCircle, X, Edit, Phone, Train as TrainIcon,
  Send, Keyboard, List, Mail, BarChart3, Timer, Camera, Trash2,
  RefreshCw, ChevronRightIcon, Copy, ArrowUpRight, ArrowDownRight,
  Download, Sparkles, Star, Sun, Moon,
} from 'lucide-react';
import { OfflineBanner, SidebarMenu, CLIMessageInbox, DashboardFooter, KeyboardShortcutsModal, StatCard, InspectionTargetTracker, InspectionGapAlert, RemindersInbox, SuccessAnimation, GlobalSearch, InspectionProgressRing, StatusWorkflowBar, MonthlyPerformanceChart, TimelineView, DashboardSkeleton, AnnouncementsPanel, NotificationBell, NotificationCenter, LastSyncIndicator, DailyActivityHeatmap } from './widgets';
import { FootPlateForm, AmbushForm } from './forms';
import { ReportsTable, ReportDetailDialog, LiveClock } from './reports';

// ==================== COUNSELING FORM PAGE (CLI) ====================
function CounselingFormPage() {
  const { user } = useAuthStore();
  const [form, setForm] = useState({
    title: '', isDone: false, counselingDate: toDateString(new Date()), place: '', note: '',
  });
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [myReports, setMyReports] = useState<CounselingReport[]>([]);
  const [loadingReports, setLoadingReports] = useState(true);
  const [selectedReport, setSelectedReport] = useState<CounselingReport | null>(null);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);

  const fetchReports = useCallback(() => {
    setLoadingReports(true);
    counselingApi.getAll().then((data) => {
      setMyReports((data as { counseling: CounselingReport[] }).counseling || []);
    }).catch(() => { /* silent */ }).finally(() => { setLoadingReports(false); });
  }, []);

  useEffect(() => { fetchReports(); }, [fetchReports]);

  const updateForm = (field: string, value: string | boolean) => setForm((f) => ({ ...f, [field]: value }));

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) { toast.error('Photo must be less than 5MB'); return; }
      setPhotoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setPhotoPreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) { toast.error('Please enter counseling title'); return; }
    if (!form.counselingDate) { toast.error('Please select date'); return; }
    if (!form.place.trim()) { toast.error('Please enter place'); return; }
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('title', form.title);
      formData.append('isDone', String(form.isDone));
      formData.append('counselingDate', form.counselingDate);
      formData.append('place', form.place);
      if (form.note) formData.append('note', form.note);
      if (photoFile) formData.append('photo', photoFile);
      await counselingApi.create(formData);
      toast.success('Counseling report submitted successfully!');
      setForm({ title: '', isDone: false, counselingDate: toDateString(new Date()), place: '', note: '' });
      setPhotoFile(null);
      setPhotoPreview(null);
      fetchReports();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to submit counseling report');
    } finally { setLoading(false); }
  };

  const handleDelete = async (id: string) => {
    try {
      await counselingApi.delete(id);
      toast.success('Counseling report deleted');
      fetchReports();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete');
    }
  };

  return (
    <div className="space-y-6">
      {/* Counseling Form */}
      <Card className="card-elevated">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <HeartHandshake className="h-5 w-5 text-primary" />
            New Counseling Report
          </CardTitle>
          <CardDescription>Record a crew counseling session</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="counseling-title">Counseling Title <span className="text-destructive">*</span></Label>
                <Input id="counseling-title" placeholder="e.g. Safety violation counseling" value={form.title} onChange={(e) => updateForm('title', e.target.value)} className="form-field-focus" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="counseling-date">Date <span className="text-destructive">*</span></Label>
                <Input id="counseling-date" type="date" value={form.counselingDate} onChange={(e) => updateForm('counselingDate', e.target.value)} className="form-field-focus" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="counseling-place">Place <span className="text-destructive">*</span></Label>
                <Input id="counseling-place" placeholder="e.g. Crew Lobby, Office" value={form.place} onChange={(e) => updateForm('place', e.target.value)} className="form-field-focus" />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="counseling-done">Counseling Done</Label>
                  <Switch id="counseling-done" checked={form.isDone} onCheckedChange={(checked) => updateForm('isDone', checked)} />
                </div>
                <p className="text-xs text-muted-foreground">Toggle ON if counseling was completed successfully</p>
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="counseling-note">Notes</Label>
                <Textarea id="counseling-note" placeholder="Additional notes about the counseling session..." value={form.note} onChange={(e) => updateForm('note', e.target.value)} rows={3} className="form-field-focus" />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="counseling-photo">Photo Evidence</Label>
                <div className="flex items-center gap-4">
                  <Input id="counseling-photo" type="file" accept="image/*" onChange={handlePhotoChange} className="form-field-focus flex-1" />
                  {photoPreview && (
                    <div className="relative w-16 h-16 rounded-lg overflow-hidden border shrink-0">
                      <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
                      <button type="button" onClick={() => { setPhotoFile(null); setPhotoPreview(null); }} className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-red-500 text-white flex items-center justify-center hover:bg-red-600"><X className="h-3 w-3" /></button>
                    </div>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">Max 5MB, JPEG/PNG/GIF/WebP</p>
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <Button type="submit" className="btn-gradient flex-1" disabled={loading}>
                {loading ? <span className="flex items-center gap-2"><span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />Submitting...</span> : <><Send className="h-4 w-4 mr-1" />Submit Report</>}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* My Counseling Reports */}
      <Card className="card-elevated">
        <CardHeader>
          <CardTitle className="text-lg">My Counseling Reports ({myReports.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {loadingReports ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => <Skeleton key={i} className="h-20 w-full rounded-lg" />)}
            </div>
          ) : myReports.length === 0 ? (
            <div className="text-center py-8">
              <div className="empty-state-illustration mx-auto mb-3">
                <div className="empty-state-circle"><HeartHandshake className="h-8 w-8 text-muted-foreground" /></div>
              </div>
              <p className="text-sm font-medium text-muted-foreground">No counseling reports yet</p>
              <p className="text-xs text-muted-foreground/60 mt-1 mb-3">Submit your first counseling report above</p>
              <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-primary/10 text-primary hover:bg-primary/20 transition-colors">
                <Plus className="h-3.5 w-3.5" />Get Started
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {myReports.map((report) => (
                <motion.div
                  key={report.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-4 rounded-lg border hover:shadow-md transition-all cursor-pointer group"
                  onClick={() => { setSelectedReport(report); setViewDialogOpen(true); }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-medium text-sm truncate">{report.title}</h4>
                        <Badge variant={report.isDone ? 'default' : 'secondary'} className={report.isDone ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' : 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300'}>
                          {report.isDone ? 'Done' : 'Not Done'}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-3 mt-1.5 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{formatDate(report.counselingDate)}</span>
                        <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{report.place}</span>
                      </div>
                      {report.note && <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2">{report.note}</p>}
                    </div>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      {report.photoPath && <Badge variant="outline" className="text-[10px]"><Camera className="h-3 w-3 mr-1" />Photo</Badge>}
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive hover:text-destructive" onClick={(e) => { e.stopPropagation(); handleDelete(report.id); }}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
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
            <DialogDescription>Counseling Report Detail</DialogDescription>
          </DialogHeader>
          {selectedReport && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div><p className="text-xs text-muted-foreground">Date</p><p className="text-sm font-medium">{formatDate(selectedReport.counselingDate)}</p></div>
                <div><p className="text-xs text-muted-foreground">Place</p><p className="text-sm font-medium">{selectedReport.place}</p></div>
                <div><p className="text-xs text-muted-foreground">Status</p><Badge variant={selectedReport.isDone ? 'default' : 'secondary'} className={selectedReport.isDone ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'}>{selectedReport.isDone ? 'Done' : 'Not Done'}</Badge></div>
                <div><p className="text-xs text-muted-foreground">Submitted</p><p className="text-sm font-medium">{formatDateTime(selectedReport.createdAt)}</p></div>
              </div>
              {selectedReport.note && (
                <div><p className="text-xs text-muted-foreground mb-1">Notes</p><p className="text-sm bg-muted rounded-lg p-3">{selectedReport.note}</p></div>
              )}
              {selectedReport.photoPath && (
                <div><p className="text-xs text-muted-foreground mb-1">Photo Evidence</p><div className="rounded-lg overflow-hidden border max-h-64"><img src={selectedReport.photoPath} alt="Counseling photo" className="w-full h-full object-contain" /></div></div>
              )}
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

// ==================== CLI DASHBOARD ====================
export function CLIDashboard() {
  const [activeTab, setActiveTab] = useState<CLITab>('overview');
  const { user, clearAuth } = useAuthStore();
  const [refreshKey, setRefreshKey] = useState(0);
  const inboxSlot = useMemo(() => <CLIMessageInbox />, []);
  const navItems: Array<{ id: CLITab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'Overview', icon: <HomeIcon className="h-4 w-4" /> },
    { id: 'foot-plate', label: 'Foot Plate Report', icon: <ClipboardList className="h-4 w-4" /> },
    { id: 'ambush', label: 'Ambush Report', icon: <Shield className="h-4 w-4" /> },
    { id: 'timeline', label: 'Timeline', icon: <Clock className="h-4 w-4" /> },
    { id: 'counseling', label: 'Counseling', icon: <HeartHandshake className="h-4 w-4" /> },
    { id: 'announcements', label: 'Announcements', icon: <Megaphone className="h-4 w-4" /> },
    { id: 'my-reports', label: 'My Reports', icon: <FileText className="h-4 w-4" /> },
    { id: 'reminders', label: 'Reminders', icon: <Bell className="h-4 w-4" /> },
    { id: 'profile', label: 'Profile', icon: <User className="h-4 w-4" /> },
  ];
  const tabDescriptions: Record<string, string> = {
    overview: 'View your inspection summary and recent activity',
    'foot-plate': 'Submit a new foot plate inspection report',
    ambush: 'Fill out the ambush inspection checklist',
    timeline: 'Visual chronological view of all your inspections',
    counseling: 'Record and track crew counseling sessions',
    announcements: 'Stay updated with the latest bulletins and notices',
    'my-reports': 'View and manage all your submitted reports',
    reminders: 'View reminders received from admin',
    profile: 'Manage your profile information and settings',
  };
  const handleSuccess = () => { setRefreshKey((k) => k + 1); setActiveTab('my-reports'); };
  const [successAnim, setSuccessAnim] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [prefilledFP, setPrefilledFP] = useState<Record<string, unknown> | undefined>(undefined);
  const [prefilledAm, setPrefilledAm] = useState<Record<string, unknown> | undefined>(undefined);
  const [searchReport, setSearchReport] = useState<{ type: 'footplate' | 'ambush'; id: string } | null>(null);
  const [searchDialogOpen, setSearchDialogOpen] = useState(false);
  const handleOpenReport = useCallback((type: 'footplate' | 'ambush', id: string) => {
    setSearchReport({ type, id });
    setSearchDialogOpen(true);
  }, []);
  const handleDuplicate = useCallback((reportType: 'footplate' | 'ambush', report: FootPlateReport | AmbushReport) => {
    if (reportType === 'footplate') {
      const fp = report as FootPlateReport;
      setPrefilledFP({
        reportingTime: toLocalDateTimeString(new Date()),
        crewName: fp.crewName, nominatedType: fp.nominatedType, gradation: fp.gradation || '',
        trainType: fp.trainType, trainNo: fp.trainNo, locoNo: fp.locoNo, section: fp.section,
        fromStation: fp.fromStation, toStation: fp.toStation,
        fromTime: toLocalDateTimeString(new Date()), toTime: '', signalCheck: fp.signalCheck || 'normal',
      });
      setPrefilledAm(undefined);
      setActiveTab('foot-plate');
    } else {
      const am = report as AmbushReport;
      setPrefilledAm({
        date: toDateString(new Date()),
        cug: am.cug, ba: am.ba, callOut: am.callOut, whistlingCheck: am.whistlingCheck,
        speedCheck: am.speedCheck, securingLoad: am.securingLoad, shunting: am.shunting,
        automaticSignal: am.automaticSignal, unauthorizedPerson: am.unauthorizedPerson,
        rsValveHandling: am.rsValveHandling, bagPacking: am.bagPacking,
        runningRoomInspection: am.runningRoomInspection, cvvrs: am.cvvrs,
        overspeed: am.overspeed, remarks: am.remarks || '',
      });
      setPrefilledFP(undefined);
      setActiveTab('ambush');
    }
    toast.success('Report duplicated! Edit the details and submit.');
  }, []);

  const showSuccessThenRedirect = (msg: string) => {
    setSuccessMsg(msg);
    setSuccessAnim(true);
    setTimeout(() => {
      setSuccessAnim(false);
      setRefreshKey((k) => k + 1);
      setActiveTab('my-reports');
      setPrefilledFP(undefined);
      setPrefilledAm(undefined);
    }, 1500);
  };

  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [notificationCenterOpen, setNotificationCenterOpen] = useState(false);

  // Auto-refresh hook for overview tab
  const [overviewRefreshKey, setOverviewRefreshKey] = useState(0);
  const refreshOverview = useCallback(() => { setOverviewRefreshKey((k) => k + 1); }, []);
  const { isRefreshing, refresh: manualRefresh, secondsAgo } = useAutoRefresh(30000, refreshOverview, activeTab === 'overview');

  // Keyboard shortcuts listener
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Don't trigger when typing in inputs
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable) return;

      if (e.key === '?' || (e.shiftKey && e.key === '/')) {
        e.preventDefault();
        setShortcutsOpen((o) => !o);
      }
      // Tab switching with 1-8
      if (e.key >= '1' && e.key <= '9' && !e.ctrlKey && !e.metaKey) {
        const tabMap: Record<string, CLITab> = { '1': 'overview', '2': 'foot-plate', '3': 'ambush', '4': 'timeline', '5': 'counseling', '6': 'announcements', '7': 'my-reports', '8': 'reminders', '9': 'profile' };
        const tab = tabMap[e.key];
        if (tab) setActiveTab(tab);
      }
      // Quick action shortcuts: N, R, P
      if (e.key === 'n' || e.key === 'N') setActiveTab('foot-plate');
      if (e.key === 'r' || e.key === 'R') setActiveTab('my-reports');
      if (e.key === 'p' || e.key === 'P') setActiveTab('profile');
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);

  const renderContent = () => {
    switch (activeTab) {
      case 'overview': return <CLIOverview userId={user?.id || ''} refreshKey={overviewRefreshKey} onNavigate={(tab) => setActiveTab(tab)} />;
      case 'foot-plate': return <FootPlateForm onSuccess={() => showSuccessThenRedirect('Foot Plate Report submitted!')} prefilledData={prefilledFP} />;
      case 'ambush': return <AmbushForm onSuccess={() => showSuccessThenRedirect('Ambush Report submitted!')} prefilledData={prefilledAm} />;
      case 'timeline': return <TimelineView userId={user?.id || ''} />;
      case 'counseling': return <CounselingFormPage />;
      case 'announcements': return <AnnouncementsPanel isAdmin={false} />;
      case 'my-reports': return (<div className="space-y-4"><Card><CardHeader><CardTitle className="text-lg">My Reports</CardTitle></CardHeader><CardContent><Tabs defaultValue="footplate" className="w-full"><TabsList><TabsTrigger value="footplate">Foot Plate</TabsTrigger><TabsTrigger value="ambush">Ambush</TabsTrigger></TabsList><TabsContent value="footplate" className="mt-4"><ReportsTable type="footplate" userId={user?.id} onDuplicate={handleDuplicate} bookmarkable /></TabsContent><TabsContent value="ambush" className="mt-4" key="cli-ambush"><ReportsTable type="ambush" userId={user?.id} onDuplicate={handleDuplicate} bookmarkable /></TabsContent></Tabs></CardContent></Card></div>);
      case 'reminders': return <RemindersInbox />;
      case 'profile': return <ProfilePage />;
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
      <SidebarMenu items={navItems} active={activeTab} onSelect={(id) => setActiveTab(id as CLITab)} onLogout={() => { clearAuth(); toast.info('Signed out'); }} userName={user?.name || 'User'} userRole={user?.role || 'CLI'} dividerAfter={1} onShowShortcuts={() => setShortcutsOpen(true)} inboxSlot={inboxSlot} />
      <main className="flex-1 md:ml-60 pt-16 md:pt-0 flex flex-col min-h-screen">
        <div className="p-4 md:p-6 max-w-5xl mx-auto flex-1 w-full" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, oklch(0.7 0.02 155 / 0.03) 1px, transparent 0)', backgroundSize: '24px 24px' }}>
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
                <GlobalSearch mode="cli" onOpenReport={handleOpenReport} />
              </div>
              {activeTab === 'overview' && (
                <LastSyncIndicator
                  lastRefresh={undefined}
                  secondsAgo={secondsAgo}
                  isRefreshing={isRefreshing}
                  onRefresh={manualRefresh}
                />
              )}
            </div>
            {activeTab === 'my-reports' && (
              <Button size="sm" className="gap-1.5 mt-2" onClick={() => setActiveTab('foot-plate')}><Plus className="h-3.5 w-3.5" />New Report</Button>
            )}
          </div>
          <AnimatePresence mode="wait"><div key={refreshKey + activeTab}>{renderContent()}</div></AnimatePresence>
        </div>
        <DashboardFooter />
        <ReportDetailDialog
          reportId={searchReport?.id || null}
          type={searchReport?.type || 'footplate'}
          open={searchDialogOpen}
          onClose={() => { setSearchDialogOpen(false); setRefreshKey((k) => k + 1); }}
          onDuplicate={handleDuplicate}
        />
        <SuccessAnimation show={successAnim} message={successMsg} />
        <KeyboardShortcutsModal open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
        <NotificationCenter open={notificationCenterOpen} onOpenChange={setNotificationCenterOpen} />
        {/* Quick Action Bar at bottom */}
        <CLIQuickActionBar activeTab={activeTab} onNavigate={(tab) => setActiveTab(tab)} />
      </main>
    </div>
  );
}

// ==================== QUICK ACTION BAR + KEYBOARD HINT ====================
function CLIQuickActionBar({ activeTab, onNavigate }: { activeTab: CLITab; onNavigate: (tab: CLITab) => void }) {
  const [showHint, setShowHint] = useState(false);

  useEffect(() => {
    // Show floating hint on first visit
    const hasSeenHint = localStorage.getItem('cli-shortcut-hint-seen');
    if (!hasSeenHint) {
      const timer = setTimeout(() => {
        setShowHint(true);
        setTimeout(() => {
          setShowHint(false);
          localStorage.setItem('cli-shortcut-hint-seen', 'true');
        }, 4000);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, []);

  const shortcuts: Array<{ key: string; label: string; tab: CLITab }> = [
    { key: 'N', label: 'New Report', tab: 'foot-plate' },
    { key: 'R', label: 'My Reports', tab: 'my-reports' },
    { key: 'P', label: 'Profile', tab: 'profile' },
    { key: '1', label: 'Overview', tab: 'overview' },
    { key: '2', label: 'Foot Plate', tab: 'foot-plate' },
    { key: '3', label: 'Ambush', tab: 'ambush' },
    { key: '?', label: 'All Shortcuts', tab: 'overview' },
  ];

  return (
    <>
      {/* Floating hint that fades away */}
      <AnimatePresence>
        {showHint && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.3 }}
            className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground shadow-lg flex items-center gap-2"
          >
            <Keyboard className="h-4 w-4" />
            <span className="text-xs font-medium">Press <kbd className="px-1.5 py-0.5 rounded bg-primary-foreground/20 font-mono text-[10px]">?</kbd> for keyboard shortcuts</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom quick action bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 md:left-60">
        <div className="bg-background/80 backdrop-blur-md border-t border-border px-3 py-1.5">
          <div className="flex items-center justify-between gap-2 max-w-5xl mx-auto">
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
              {shortcuts.map((s) => (
                <button
                  key={s.key}
                  onClick={() => {
                    if (s.key === '?') return; // handled by keyboard listener
                    onNavigate(s.tab);
                  }}
                  className={`flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-medium transition-colors whitespace-nowrap ${
                    activeTab === s.tab
                      ? 'bg-primary/10 text-primary'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                >
                  <kbd className="px-1 py-0.5 rounded bg-muted text-[9px] font-mono">{s.key}</kbd>
                  <span className="hidden sm:inline">{s.label}</span>
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <span className="text-[9px] text-muted-foreground hidden md:inline">
                <kbd className="px-1 py-0.5 rounded bg-muted text-[9px] font-mono">?</kbd> shortcuts
              </span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

// ==================== DAILY INSPECTION TARGET ====================
function DailyInspectionTarget({ todayFp, todayAm }: { todayFp: number; todayAm: number }) {
  const dailyTarget = 2;
  const todayCount = todayFp + todayAm;
  const percentage = Math.min(100, Math.round((todayCount / dailyTarget) * 100));
  const isTargetMet = todayCount >= dailyTarget;

  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  const ringColor = isTargetMet ? 'oklch(0.55 0.17 145)' : percentage >= 50 ? 'oklch(0.77 0.15 75)' : 'oklch(0.60 0.22 25)';

  return (
    <Card className={`hover:shadow-md transition-shadow ${isTargetMet ? 'border-green-300 dark:border-green-700 bg-green-50/30 dark:bg-green-950/10' : 'border-primary/20'}`}>
      <CardContent className="pt-5 pb-5">
        <div className="flex items-center gap-5">
          <div className="relative shrink-0">
            <svg width="100" height="100" viewBox="0 0 100 100" className="transform -rotate-90">
              <circle
                cx="50" cy="50" r={radius}
                fill="none"
                stroke="oklch(0.90 0.02 155)"
                strokeWidth="8"
                className="dark:stroke-[oklch(0.25,0.04,155)]"
              />
              <motion.circle
                cx="50" cy="50" r={radius}
                fill="none"
                stroke={ringColor}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset }}
                transition={{ duration: 1, ease: 'easeOut', delay: 0.3 }}
                style={{ filter: 'drop-shadow(0 0 3px rgba(0,0,0,0.1))' }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <motion.span
                key={percentage}
                className="text-xl font-bold"
                initial={{ scale: 1.2, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 300 }}
              >
                {todayCount}
              </motion.span>
              <span className="text-[10px] text-muted-foreground">of {dailyTarget}</span>
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h4 className="text-sm font-semibold">Daily Target</h4>
              {isTargetMet && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 400 }}
                  className="text-sm"
                >
                  🎯
                </motion.span>
              )}
            </div>
            <p className="text-xs text-muted-foreground mb-2">
              {isTargetMet
                ? 'Great job! Target achieved! 🎯'
                : `${dailyTarget - todayCount} more inspection${dailyTarget - todayCount !== 1 ? 's' : ''} needed today`
              }
            </p>
            <div className="flex items-center gap-3 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-green-500" />
                <span className="text-muted-foreground">FP: {todayFp}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                <span className="text-muted-foreground">Ambush: {todayAm}</span>
              </div>
            </div>
            {isTargetMet && (
              <motion.div
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                className="mt-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 text-xs font-medium"
              >
                <CheckCircle2 className="h-3 w-3" />
                Target Met!
              </motion.div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ==================== CLI OVERVIEW ====================
function CLIOverview({ userId, refreshKey, onNavigate }: { userId: string; refreshKey?: number; onNavigate?: (tab: CLITab) => void }) {
  const [fpReports, setFpReports] = useState<FootPlateReport[]>([]);
  const [ambushReports, setAmbushReports] = useState<AmbushReport[]>([]);
  const [allFp, setAllFp] = useState<FootPlateReport[]>([]);
  const [allAm, setAllAm] = useState<AmbushReport[]>([]);
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuthStore();

  useEffect(() => {
    const load = async () => {
      try {
        const [fp, am] = await Promise.all([footPlateApi.getAll(`userId=${userId}&limit=5`), ambushApi.getAll(`userId=${userId}&limit=5`)]);
        setFpReports((fp as { reports: FootPlateReport[] }).reports || []);
        setAmbushReports((am as { reports: AmbushReport[] }).reports || []);
        const [fpAll, amAll] = await Promise.all([footPlateApi.getAll(`userId=${userId}&limit=100`), ambushApi.getAll(`userId=${userId}&limit=100`)]);
        setAllFp((fpAll as { reports: FootPlateReport[] }).reports || []);
        setAllAm((amAll as { reports: AmbushReport[] }).reports || []);
        const actData = await activityApi.getRecent() as { activities: RecentActivity[] };
        setRecentActivity(actData.activities || []);
      } catch { /* silent */ }
      finally { setLoading(false); }
    };
    load();
  }, [userId, refreshKey]);

  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good Morning';
    if (h < 17) return 'Good Afternoon';
    return 'Good Evening';
  }, []);

  const bannerGradient = useMemo(() => {
    const h = new Date().getHours();
    if (h >= 6 && h < 12) return 'from-green-600 via-green-500 to-amber-500 dark:from-green-800 dark:via-green-700 dark:to-amber-600';
    if (h >= 12 && h < 17) return 'from-green-600 via-green-500 to-cyan-500 dark:from-green-800 dark:via-green-700 dark:to-cyan-600';
    if (h >= 17 && h < 21) return 'from-green-600 via-green-500 to-amber-600 dark:from-green-800 dark:via-green-700 dark:to-amber-700';
    return 'from-green-700 via-green-600 to-purple-600 dark:from-green-900 dark:via-green-800 dark:to-purple-800';
  }, []);

  if (loading) return <DashboardSkeleton />;

  const today = new Date().toISOString().split('T')[0];
  const todayFp = fpReports.filter((r) => r.reportingTime.startsWith(today)).length;
  const todayAm = ambushReports.filter((r) => r.date.startsWith(today)).length;

  const thisMonth = new Date().toISOString().slice(0, 7);
  const monthFp = allFp.filter((r) => r.reportingTime.startsWith(thisMonth)).length;
  const monthAm = allAm.filter((r) => r.date.startsWith(thisMonth)).length;

  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const weekFp = allFp.filter((r) => r.reportingTime >= sevenDaysAgo).length;
  const weekAm = allAm.filter((r) => r.date >= sevenDaysAgo).length;
  const hasReports = monthFp > 0 || monthAm > 0;

  // TASK 7: Recent Inspections - combine all reports sorted by date
  const allRecentReports: Array<{ id: string; type: 'footplate' | 'ambush'; date: string; detail: string; meta?: string }> = [
    ...fpReports.map((r) => ({ id: r.id, type: 'footplate' as const, date: r.reportingTime, detail: r.crewName, meta: r.dayNight })),
    ...ambushReports.map((r) => {
      const passCount = [r.cug, r.ba, r.callOut, r.whistlingCheck, r.speedCheck, r.securingLoad, r.shunting, r.automaticSignal, r.rsValveHandling, r.bagPacking, r.runningRoomInspection, r.cvvrs].filter(Boolean).length;
      return { id: r.id, type: 'ambush' as const, date: r.date, detail: `${passCount}/12 checks`, meta: r.overspeed ? 'Overspeed!' : undefined };
    }),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 5);

  const initials = user?.name?.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2) || 'C';

  return (
    <div className="space-y-6">
      {/* Welcome Banner with gradient, pattern overlay, greeting */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <Card className={`bg-gradient-to-r ${bannerGradient} text-primary-foreground border-0 relative overflow-hidden glass-card`}>
          <div className="absolute inset-0 opacity-10"
            style={{
              backgroundImage: `repeating-linear-gradient(45deg, transparent, transparent 10px, rgba(255,255,255,0.1) 10px, rgba(255,255,255,0.1) 20px)`,
            }}
          />
          <CardContent className="pt-6 pb-6 relative">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <motion.div
                className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-2xl font-bold shadow-lg"
                initial={{ scale: 0.8, rotate: -5 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
              >
                {initials}
              </motion.div>
              <div className="flex-1">
                <p className="text-sm opacity-80">{greeting} &#x1F44B;</p>
                <h3 className="text-xl font-bold">Welcome, {user?.name || 'Inspector'}!</h3>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-sm opacity-80">
                  <span className="flex items-center gap-1"><Building2 className="h-3.5 w-3.5" />{user?.employeeId}</span>
                  {user?.hq && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{user.hq}</span>}
                </div>
              </div>
              <div className="hidden sm:block text-right">
                <LiveClock />
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Quick Actions Panel */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.15 }}>
          <Card className="cursor-pointer hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 group border-2 border-dashed border-green-300 dark:border-green-700 hover:border-primary dark:hover:border-primary bg-gradient-to-br from-green-50/50 to-transparent dark:from-green-950/20 dark:to-transparent" onClick={() => onNavigate?.('foot-plate')}>
            <CardContent className="pt-6 pb-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-green-100 dark:bg-green-900/30 flex items-center justify-center group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                  <ClipboardList className="h-6 w-6 text-green-600 dark:text-green-400 group-hover:text-primary-foreground" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-sm">New Foot Plate Report</p>
                  <p className="text-xs text-muted-foreground">Submit a foot plate inspection</p>
                </div>
                <ChevronRightIcon className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
              </div>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.25 }}>
          <Card className="cursor-pointer hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 group border-2 border-dashed border-amber-300 dark:border-amber-700 hover:border-primary dark:hover:border-primary bg-gradient-to-br from-amber-50/50 to-transparent dark:from-amber-950/20 dark:to-transparent" onClick={() => onNavigate?.('ambush')}>
            <CardContent className="pt-6 pb-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                  <Shield className="h-6 w-6 text-amber-600 dark:text-amber-400 group-hover:text-primary-foreground" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-sm">New Ambush Report</p>
                  <p className="text-xs text-muted-foreground">Fill out ambush checklist</p>
                </div>
                <ChevronRightIcon className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {hasReports && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 }}>
          <Card className="border-primary/20 bg-primary/5 dark:bg-primary/10">
            <CardContent className="pt-5 pb-5">
              <div className="flex items-center gap-2 mb-3"><Activity className="h-4 w-4 text-primary" /><h4 className="text-sm font-semibold text-primary">Quick Stats</h4></div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 card-content-stagger">
                <div className="text-center p-2 rounded-lg bg-card">
                  <p className="text-xs text-muted-foreground">This Month</p>
                  <p className="text-lg font-bold">{monthFp} FP</p>
                </div>
                <div className="text-center p-2 rounded-lg bg-card">
                  <p className="text-xs text-muted-foreground">This Month</p>
                  <p className="text-lg font-bold">{monthAm} Ambush</p>
                </div>
                <div className="text-center p-2 rounded-lg bg-card">
                  <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">Last 7 days <TrendingUp className="h-3 w-3" /></p>
                  <p className="text-lg font-bold">{weekFp + weekAm} total</p>
                </div>
                <div className="text-center p-2 rounded-lg bg-card">
                  <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">Next Inspection <Calendar className="h-3 w-3" /></p>
                  <p className="text-lg font-bold text-amber-600">Due</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Daily Inspection Target Widget */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.09 }}>
        <DailyInspectionTarget todayFp={todayFp} todayAm={todayAm} />
      </motion.div>

      {/* Status Workflow Bar */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.08 }}>
        <StatusWorkflowBar />
      </motion.div>

      {/* Daily Activity Heatmap (GitHub-style) */}
      {(allFp.length > 0 || allAm.length > 0) && (() => {
        // Build a map of date -> report count for last 3 months
        const dateCounts: Record<string, number> = {};
        allFp.forEach((r) => {
          const d = new Date(r.reportingTime);
          const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
          dateCounts[key] = (dateCounts[key] || 0) + 1;
        });
        allAm.forEach((r) => {
          const d = new Date(r.date);
          const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
          dateCounts[key] = (dateCounts[key] || 0) + 1;
        });
        return <DailyActivityHeatmap dateCounts={dateCounts} />;
      })()}

      {/* Monthly Performance Chart */}
      <MonthlyPerformanceChart userId={userId} />

      {/* Feature: Inspection Streak Tracker */}
      {(allFp.length > 0 || allAm.length > 0) && (() => {
        const streak = calculateInspectionStreak(allFp, allAm);
        return (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.2 }}>
            <Card className="relative overflow-hidden border-0 shadow-md hover:shadow-lg transition-shadow">
              <div className="absolute inset-0 bg-gradient-to-r from-orange-500 via-amber-500 to-yellow-500 dark:from-orange-600 dark:via-amber-600 dark:to-yellow-600" />
              <CardContent className="pt-5 pb-5 relative">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <motion.div
                      className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center shadow-lg"
                      animate={{ scale: [1, 1.05, 1] }}
                      transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                    >
                      <Flame className="h-7 w-7 text-white" />
                    </motion.div>
                    <div>
                      <p className="text-sm font-medium text-white/80">Current Streak</p>
                      <div className="flex items-baseline gap-2">
                        <motion.span
                          key={streak.current}
                          className="text-3xl font-bold text-white"
                          initial={{ scale: 1.4, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{ type: 'spring', stiffness: 300 }}
                        >
                          {streak.current}
                        </motion.span>
                        <span className="text-sm text-white/80 font-medium">day{streak.current !== 1 ? 's' : ''} streak</span>
                        {streak.current > 0 && <span className="text-lg">🔥</span>}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/20 backdrop-blur-sm text-white text-sm font-medium">
                      <Trophy className="h-4 w-4" />
                      Best: {streak.best} days
                    </div>
                    {streak.current >= 7 && (
                      <motion.p
                        className="text-xs text-white/70 mt-1"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.5 }}
                      >
                        🎉 Amazing consistency!
                      </motion.p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        );
      })()}

      {/* FEATURE: Performance Grade & Achievements */}
      {(allFp.length > 0 || allAm.length > 0) && (() => {
        const totalReports = allFp.length + allAm.length;
        const thisMonth = new Date();
        const thisMonthFp = allFp.filter((r) => { const d = new Date(r.reportingTime); return d.getMonth() === thisMonth.getMonth() && d.getFullYear() === thisMonth.getFullYear(); }).length;
        const thisMonthAm = allAm.filter((r) => { const d = new Date(r.date); return d.getMonth() === thisMonth.getMonth() && d.getFullYear() === thisMonth.getFullYear(); }).length;
        const thisMonthTotal = thisMonthFp + thisMonthAm;
        const target = 5;
        let grade = 'F';
        let gradeColor = 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300';
        let gradeDescription = 'No reports this month';
        if (thisMonthTotal >= 8) { grade = 'A+'; gradeColor = 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'; gradeDescription = 'Outstanding performance!'; }
        else if (thisMonthTotal >= 6) { grade = 'A'; gradeColor = 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'; gradeDescription = 'Excellent work!'; }
        else if (thisMonthTotal >= 4) { grade = 'B'; gradeColor = 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'; gradeDescription = 'Good progress'; }
        else if (thisMonthTotal >= 3) { grade = 'C'; gradeColor = 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'; gradeDescription = 'Keep going'; }
        else if (thisMonthTotal >= 1) { grade = 'D'; gradeColor = 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300'; gradeDescription = 'Needs improvement'; }

        // Achievement badges
        const hasReports = totalReports > 0;
        const hasNightReport = allFp.some((r) => r.dayNight === 'night' || r.dayNight === 'wee_hours');
        const uniqueDays = new Set<string>();
        allFp.forEach((r) => { const d = new Date(r.reportingTime); uniqueDays.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`); });
        allAm.forEach((r) => { const d = new Date(r.date); uniqueDays.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`); });
        const uniqueDaysCount = uniqueDays.size;
        const isConsistent = uniqueDaysCount >= 5;
        const isHighScorer = totalReports > 15;
        const achievements = [
          { id: 'first-report', label: 'First Report', icon: '📋', unlocked: hasReports, description: 'Submit your first inspection report' },
          { id: 'night-owl', label: 'Night Owl', icon: '🦉', unlocked: hasNightReport, description: 'Complete a night or wee hours inspection' },
          { id: 'consistent', label: 'Consistent', icon: '📅', unlocked: isConsistent, description: 'Submit reports on 5+ different days' },
          { id: 'high-scorer', label: 'High Scorer', unlocked: isHighScorer, description: 'Submit more than 15 total reports' },
        ];
        const unlockedCount = achievements.filter((a) => a.unlocked).length;
        return (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.22 }} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Performance Grade Card */}
            <Card className="relative overflow-hidden hover:shadow-md transition-shadow">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-primary/5 to-transparent rounded-bl-full" />
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2"><Trophy className="h-4 w-4 text-amber-500" />Performance Grade</CardTitle>
                <CardDescription>This month&apos;s evaluation</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-4">
                  <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 200, delay: 0.1 }} className={`w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-black ${gradeColor} shadow-sm`}>
                    {grade}
                  </motion.div>
                  <div className="flex-1 space-y-2">
                    <p className="text-sm font-medium">{gradeDescription}</p>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">This month</span>
                        <span className="font-semibold">{thisMonthTotal} / {target} target</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
                        <motion.div initial={{ width: 0 }} animate={{ width: `${Math.min((thisMonthTotal / target) * 100, 100)}%` }} transition={{ duration: 0.8, delay: 0.3 }} className={`h-full rounded-full ${thisMonthTotal >= target ? 'bg-emerald-500' : thisMonthTotal >= target * 0.6 ? 'bg-amber-500' : 'bg-red-400'}`} />
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
            {/* Achievements Card */}
            <Card className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2"><Sparkles className="h-4 w-4 text-purple-500" />Achievements</CardTitle>
                <CardDescription>{unlockedCount} / {achievements.length} unlocked</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-2">
                  {achievements.map((achievement) => (
                    <motion.div
                      key={achievement.id}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.1 }}
                      className={`flex items-center gap-2 p-2.5 rounded-lg border transition-all ${achievement.unlocked ? 'bg-amber-50 dark:bg-amber-900/10 border-amber-200 dark:border-amber-800' : 'bg-muted/30 border-border opacity-50'}`}
                    >
                      <span className={`text-lg ${achievement.unlocked ? '' : 'grayscale'}`}>{achievement.icon}</span>
                      <div className="min-w-0">
                        <p className={`text-xs font-medium truncate ${achievement.unlocked ? '' : 'text-muted-foreground'}`}>{achievement.label}</p>
                        {achievement.unlocked && <p className="text-[10px] text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5"><CheckCircle2 className="h-2.5 w-2.5" /> Unlocked</p>}
                      </div>
                    </motion.div>
                  ))}
                </div>
                {unlockedCount === 0 && (
                  <div className="text-center py-2">
                    <p className="text-xs text-muted-foreground">Submit reports to unlock achievements</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        );
      })()}

      {/* TASK 6: Stat cards with improved styling + tooltips */}
      {/* FEATURE 4: CLI Shift Summary Widget */}
      {(allFp.length > 0 || allAm.length > 0) && (() => {
        const dayCount = allFp.filter((r) => r.dayNight === 'day').length;
        const nightCount = allFp.filter((r) => r.dayNight === 'night').length;
        const weeCount = allFp.filter((r) => r.dayNight === 'wee_hours').length;
        const total = dayCount + nightCount + weeCount;
        if (total === 0) return null;
        const dayPct = Math.round((dayCount / total) * 100);
        const nightPct = Math.round((nightCount / total) * 100);
        const weePct = 100 - dayPct - nightPct;
        const mostActive = dayCount >= nightCount && dayCount >= weeCount ? 'Day Shift' : nightCount >= weeCount ? 'Night Shift' : 'Wee Hours';
        return (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.25 }}>
            <Card className="hover:shadow-md transition-shadow">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2"><Clock className="h-4 w-4 text-primary" />Shift Distribution</CardTitle>
                <CardDescription>Breakdown of your inspections by shift time</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="w-full h-6 rounded-full overflow-hidden flex bg-muted">
                  {dayCount > 0 && <div className="bg-green-500 h-full transition-all duration-500" style={{ width: `${dayPct}%` }} title={`Day Shift: ${dayCount} (${dayPct}%)`} />}
                  {nightCount > 0 && <div className="bg-blue-500 h-full transition-all duration-500" style={{ width: `${nightPct}%` }} title={`Night Shift: ${nightCount} (${nightPct}%)`} />}
                  {weeCount > 0 && <div className="bg-purple-500 h-full transition-all duration-500" style={{ width: `${weePct}%` }} title={`Wee Hours: ${weeCount} (${weePct}%)`} />}
                </div>
                <div className="flex items-center gap-4 mt-3 text-xs">
                  <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-green-500" /><span className="text-muted-foreground">Day <span className="font-medium text-foreground">{dayCount}</span> ({dayPct}%)</span></div>
                  <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-blue-500" /><span className="text-muted-foreground">Night <span className="font-medium text-foreground">{nightCount}</span> ({nightPct}%)</span></div>
                  <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-purple-500" /><span className="text-muted-foreground">Wee Hours <span className="font-medium text-foreground">{weeCount}</span> ({weePct}%)</span></div>
                </div>
                <p className="text-xs text-muted-foreground mt-2">Most Active Shift: <span className="font-semibold text-primary">{mostActive}</span></p>
              </CardContent>
            </Card>
          </motion.div>
        );
      })()}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 animate-fade-in-up" style={{ animationDelay: '0.15s' }}>
        <StatCard label="Today's Foot Plate" value={todayFp} icon={<Train className="h-6 w-6 text-green-600" />} color="green" index={0} tooltip="Number of foot plate inspections submitted today" />
        <StatCard label="Today's Ambush" value={todayAm} icon={<Shield className="h-6 w-6 text-amber-600" />} color="amber" index={1} tooltip="Number of ambush inspections submitted today" />
        <StatCard label="Total Reports" value={allFp.length + allAm.length} icon={<FileText className="h-6 w-6 text-primary" />} color="primary" index={2} trend={weekFp + weekAm > 0 ? 'up' : null} tooltip="All-time total of your inspection reports" />
      </div>

      {/* TASK 7: Recent Inspections Section */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.35 }}>
        <Card className="hover:shadow-md transition-shadow">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><Timer className="h-4 w-4 text-primary" />Recent Inspections</CardTitle>
            <CardDescription>Your last 5 combined foot plate and ambush reports</CardDescription>
          </CardHeader>
          <CardContent>
            {allRecentReports.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground">
                <div className="empty-state-illustration mx-auto mb-4">
                  <div className="empty-state-circle"><Activity className="h-8 w-8 text-muted-foreground" /></div>
                </div>
                <p className="text-sm font-medium">No inspections yet</p>
                <p className="text-xs text-muted-foreground/60 mt-1 mb-4">Start your first inspection to see activity here.</p>
                <div className="flex items-center justify-center gap-2">
                  <button onClick={() => onNavigate?.('foot-plate')} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300 hover:bg-green-200 dark:hover:bg-green-900/50 transition-colors">
                    <ClipboardList className="h-3.5 w-3.5" />Foot Plate Report
                  </button>
                  <button onClick={() => onNavigate?.('ambush')} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300 hover:bg-amber-200 dark:hover:bg-amber-900/50 transition-colors">
                    <Shield className="h-3.5 w-3.5" />Ambush Report
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {allRecentReports.map((item) => (
                  <div key={item.id} className="flex items-center gap-3 py-2.5 px-3 rounded-lg border hover:bg-muted/30 transition-colors">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                      item.type === 'footplate'
                        ? 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400'
                        : 'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400'
                    }`}>
                      {item.type === 'footplate' ? <Train className="h-4 w-4" /> : <Shield className="h-4 w-4" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium">{item.type === 'footplate' ? 'Foot Plate' : 'Ambush'}: {item.detail}</div>
                      <div className="text-xs text-muted-foreground">{formatDateTime(item.date)}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      {item.type === 'footplate' && item.meta && getDayNightBadge(item.meta)}
                      {item.meta && item.type === 'ambush' && <Badge variant="destructive" className="text-[10px]">{item.meta}</Badge>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Feature: Monthly Performance Report Card */}
      {(allFp.length > 0 || allAm.length > 0) && (() => {
        const now = new Date();
        const thisMonthStr = now.toISOString().slice(0, 7);
        const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const lastMonthStr = lastMonthDate.toISOString().slice(0, 7);

        const thisMonthFp = allFp.filter((r) => r.reportingTime.startsWith(thisMonthStr)).length;
        const thisMonthAm = allAm.filter((r) => r.date.startsWith(thisMonthStr)).length;
        const thisMonthTotal = thisMonthFp + thisMonthAm;

        const lastMonthFp = allFp.filter((r) => r.reportingTime.startsWith(lastMonthStr)).length;
        const lastMonthAm = allAm.filter((r) => r.date.startsWith(lastMonthStr)).length;
        const lastMonthTotal = lastMonthFp + lastMonthAm;

        // Average per day: days elapsed this month
        const daysElapsed = now.getDate();
        const avgPerDay = daysElapsed > 0 ? (thisMonthTotal / daysElapsed).toFixed(1) : '0';

        // Most active day of week
        const dayCounts: Record<string, number> = {};
        const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        [...allFp.map((r) => new Date(r.reportingTime).getDay()), ...allAm.map((r) => new Date(r.date).getDay())].forEach((d) => {
          dayCounts[d] = (dayCounts[d] || 0) + 1;
        });
        const mostActiveDay = Object.entries(dayCounts).sort((a, b) => b[1] - a[1])[0];

        // Comparison vs previous month
        const monthChange = lastMonthTotal === 0 ? (thisMonthTotal > 0 ? 100 : 0) : Math.round(((thisMonthTotal - lastMonthTotal) / lastMonthTotal) * 100);

        return (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.45 }}>
            <Card className="hover:shadow-md transition-shadow border-primary/20">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2"><Calendar className="h-4 w-4 text-primary" />Monthly Performance Summary</CardTitle>
                <CardDescription>Your inspection performance for {now.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-lg bg-muted/50">
                    <p className="text-xs text-muted-foreground">Total This Month</p>
                    <p className="text-xl font-bold mt-1">{thisMonthTotal}</p>
                    <p className="text-[10px] text-muted-foreground">{thisMonthFp} FP &bull; {thisMonthAm} Ambush</p>
                  </div>
                  <div className="p-3 rounded-lg bg-muted/50">
                    <p className="text-xs text-muted-foreground">Avg Per Day</p>
                    <p className="text-xl font-bold mt-1">{avgPerDay}</p>
                    <p className="text-[10px] text-muted-foreground">{daysElapsed} days elapsed</p>
                  </div>
                  <div className="p-3 rounded-lg bg-muted/50">
                    <p className="text-xs text-muted-foreground">Most Active Day</p>
                    <p className="text-sm font-bold mt-1">{mostActiveDay ? dayNames[Number(mostActiveDay[0])] : 'N/A'}</p>
                    <p className="text-[10px] text-muted-foreground">{mostActiveDay ? `${mostActiveDay[1]} inspection${mostActiveDay[1] !== 1 ? 's' : ''}` : ''}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-muted/50">
                    <p className="text-xs text-muted-foreground">vs Last Month</p>
                    <div className="flex items-center gap-1.5 mt-1">
                      {monthChange >= 0 ? <ArrowUpRight className="h-4 w-4 text-green-500" /> : <ArrowDownRight className="h-4 w-4 text-red-500" />}
                      <span className={`text-xl font-bold ${monthChange >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {monthChange > 0 ? '+' : ''}{monthChange}%
                      </span>
                    </div>
                    <p className="text-[10px] text-muted-foreground">{lastMonthTotal} reports last month</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        );
      })()}

      {/* NEW FEATURE: Inspection Statistics Panel - This Month */}
      {(allFp.length > 0 || allAm.length > 0) && (() => {
        const now = new Date();
        const thisMonthStr = now.toISOString().slice(0, 7);
        const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);
        const lastMonthStr = lastMonthDate.toISOString().slice(0, 7);

        // This month reports
        const thisMonthReports = allFp.filter((r) => r.reportingTime.startsWith(thisMonthStr)).length
          + allAm.filter((r) => r.date.startsWith(thisMonthStr)).length;

        // Last month reports
        const lastMonthReports = allFp.filter((r) => r.reportingTime.startsWith(lastMonthStr) && r.reportingTime < lastMonthEnd.toISOString()).length
          + allAm.filter((r) => r.date.startsWith(lastMonthStr) && r.date < lastMonthEnd.toISOString()).length;

        // Average per day this month
        const daysElapsed = now.getDate();
        const avgPerDay = daysElapsed > 0 ? (thisMonthReports / daysElapsed).toFixed(1) : '0';

        // Longest streak (consecutive days with reports)
        const dateSet = new Set<string>();
        allFp.forEach((r) => { const d = r.reportingTime.split('T')[0]; dateSet.add(d); });
        allAm.forEach((r) => { const d = r.date.split('T')[0]; dateSet.add(d); });
        const sortedDates = Array.from(dateSet).sort();
        let longestStreak = 0;
        let currentStreak = 0;
        for (let i = 0; i < sortedDates.length; i++) {
          if (i === 0) { currentStreak = 1; }
          else {
            const prev = new Date(sortedDates[i - 1]);
            const curr = new Date(sortedDates[i]);
            const diffDays = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
            if (diffDays === 1) { currentStreak++; }
            else { currentStreak = 1; }
          }
          if (currentStreak > longestStreak) longestStreak = currentStreak;
        }

        // Most active day of week
        const dayCounts: Record<number, number> = {};
        allFp.filter((r) => r.reportingTime.startsWith(thisMonthStr)).forEach((r) => {
          const d = new Date(r.reportingTime).getDay();
          dayCounts[d] = (dayCounts[d] || 0) + 1;
        });
        allAm.filter((r) => r.date.startsWith(thisMonthStr)).forEach((r) => {
          const d = new Date(r.date).getDay();
          dayCounts[d] = (dayCounts[d] || 0) + 1;
        });
        const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        const dayEntries = Object.entries(dayCounts).sort((a, b) => Number(b[1]) - Number(a[1]));
        const mostActiveDay = dayEntries.length > 0 ? dayNames[Number(dayEntries[0][0])] : 'N/A';
        const mostActiveDayCount = dayEntries.length > 0 ? dayEntries[0][1] : 0;

        // Comparison with previous month
        const monthChange = lastMonthReports === 0 ? (thisMonthReports > 0 ? 100 : 0) : Math.round(((thisMonthReports - lastMonthReports) / lastMonthReports) * 100);
        const isUp = monthChange >= 0;

        return (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.46 }}>
            <Card className="hover:shadow-md transition-shadow border-primary/20">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2"><BarChart3 className="h-4 w-4 text-primary" />Inspection Statistics</CardTitle>
                <CardDescription>This month&apos;s detailed inspection analysis</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {/* Total Inspections */}
                  <div className="p-3 rounded-lg bg-muted/50 border border-border/50">
                    <div className="flex items-center gap-1.5 mb-1">
                      <div className="w-6 h-6 rounded-md bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                        <Activity className="h-3.5 w-3.5 text-green-600 dark:text-green-400" />
                      </div>
                      <p className="text-[10px] text-muted-foreground">Total Inspections</p>
                    </div>
                    <p className="text-xl font-bold">{thisMonthReports}</p>
                  </div>
                  {/* Avg Per Day */}
                  <div className="p-3 rounded-lg bg-muted/50 border border-border/50">
                    <div className="flex items-center gap-1.5 mb-1">
                      <div className="w-6 h-6 rounded-md bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                        <Timer className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                      </div>
                      <p className="text-[10px] text-muted-foreground">Avg Per Day</p>
                    </div>
                    <p className="text-xl font-bold">{avgPerDay}</p>
                    <p className="text-[10px] text-muted-foreground">{daysElapsed} days</p>
                  </div>
                  {/* Longest Streak */}
                  <div className="p-3 rounded-lg bg-muted/50 border border-border/50">
                    <div className="flex items-center gap-1.5 mb-1">
                      <div className="w-6 h-6 rounded-md bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center">
                        <Flame className="h-3.5 w-3.5 text-orange-600 dark:text-orange-400" />
                      </div>
                      <p className="text-[10px] text-muted-foreground">Longest Streak</p>
                    </div>
                    <p className="text-xl font-bold">{longestStreak} <span className="text-xs font-normal text-muted-foreground">days</span></p>
                  </div>
                  {/* Most Active Day */}
                  <div className="p-3 rounded-lg bg-muted/50 border border-border/50">
                    <div className="flex items-center gap-1.5 mb-1">
                      <div className="w-6 h-6 rounded-md bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                        <Calendar className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400" />
                      </div>
                      <p className="text-[10px] text-muted-foreground">Most Active Day</p>
                    </div>
                    <p className="text-sm font-bold mt-0.5">{mostActiveDay}</p>
                    <p className="text-[10px] text-muted-foreground">{mostActiveDayCount} inspection{mostActiveDayCount !== 1 ? 's' : ''}</p>
                  </div>
                </div>
                {/* Month-over-month comparison */}
                <div className="mt-3 p-3 rounded-lg border flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">vs Last Month</span>
                    <span className="text-xs text-muted-foreground">({lastMonthReports} reports)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {isUp ? <ArrowUpRight className="h-4 w-4 text-green-500" /> : <ArrowDownRight className="h-4 w-4 text-red-500" />}
                    <span className={`text-lg font-bold ${isUp ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                      {monthChange > 0 ? '+' : ''}{monthChange}%
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        );
      })()}

      {/* Inspection Target Tracker */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.47 }}>
        <InspectionTargetTracker currentCount={monthFp + monthAm} />
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.4 }}>
          <Card className="hover:shadow-md transition-shadow">
            <CardHeader><CardTitle className="text-base">Recent Foot Plate Reports</CardTitle></CardHeader>
            <CardContent>
              {fpReports.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <div className="empty-state-illustration mx-auto mb-3">
                    <div className="empty-state-circle"><Train className="h-8 w-8 text-muted-foreground" /></div>
                  </div>
                  <p className="text-sm font-medium">No foot plate reports yet</p>
                  <p className="text-xs text-muted-foreground/60 mt-1 mb-3">Submit your first foot plate inspection.</p>
                  <button onClick={() => onNavigate?.('foot-plate')} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300 hover:bg-green-200 dark:hover:bg-green-900/50 transition-colors">
                    <ClipboardList className="h-3.5 w-3.5" />Get Started
                  </button>
                </div>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {fpReports.slice(0, 5).map((r) => (
                    <div key={r.id} className="flex items-center justify-between py-2 border-b last:border-0 hover:bg-muted/30 px-2 rounded transition-colors">
                      <div><div className="text-sm font-medium">{r.trainNo} — {r.section}</div><div className="text-xs text-muted-foreground">{formatDate(r.reportingTime)}</div></div>
                      {getDayNightBadge(r.dayNight)}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.5 }}>
          <Card className="hover:shadow-md transition-shadow">
            <CardHeader><CardTitle className="text-base">Recent Ambush Reports</CardTitle></CardHeader>
            <CardContent>
              {ambushReports.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <div className="empty-state-illustration mx-auto mb-3">
                    <div className="empty-state-circle"><Shield className="h-8 w-8 text-muted-foreground" /></div>
                  </div>
                  <p className="text-sm font-medium">No ambush reports yet</p>
                  <p className="text-xs text-muted-foreground/60 mt-1 mb-3">Submit your first ambush inspection.</p>
                  <button onClick={() => onNavigate?.('ambush')} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300 hover:bg-amber-200 dark:hover:bg-amber-900/50 transition-colors">
                    <Shield className="h-3.5 w-3.5" />Get Started
                  </button>
                </div>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {ambushReports.slice(0, 5).map((r) => (
                    <div key={r.id} className="flex items-center justify-between py-2 border-b last:border-0 hover:bg-muted/30 px-2 rounded transition-colors">
                      <div>
                        <div className="text-sm font-medium">{formatDate(r.date)}</div>
                        <div className="text-xs text-muted-foreground">
                          {r.overspeed && <Badge variant="destructive" className="mr-1 text-[10px] px-1">Overspeed</Badge>}
                          {!r.cug && <Badge variant="outline" className="mr-1 text-[10px] px-1">No CUG</Badge>}
                          {!r.ba && <Badge variant="outline" className="text-[10px] px-1">No BA</Badge>}
                          {r.overspeed || !r.cug || !r.ba ? null : <span className="text-[10px] text-green-600">All checks OK</span>}
                        </div>
                      </div>
                      <Eye className="h-4 w-4 text-muted-foreground" />
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}

// ==================== TASK 3: IMPROVED PROFILE PAGE ====================
function ProfilePage() {
  const { user, updateUser } = useAuthStore();
  const { theme, setTheme } = useTheme();
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', phone: '', hq: '' });
  const [saving, setSaving] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [totalReports, setTotalReports] = useState(0);

  // Fetch total reports count for profile download
  useEffect(() => {
    const loadReportCount = async () => {
      try {
        const [fpData, amData] = await Promise.all([
          footPlateApi.getAll(`userId=${user?.id}&limit=100`),
          ambushApi.getAll(`userId=${user?.id}&limit=100`),
        ]);
        const fpCount = (fpData as { reports: FootPlateReport[] }).reports?.length || 0;
        const amCount = (amData as { reports: AmbushReport[] }).reports?.length || 0;
        setTotalReports(fpCount + amCount);
      } catch { /* silent */ }
    };
    loadReportCount();
  }, [user?.id]);

  const handleDownloadProfile = () => {
    if (!user) return;
    const now = new Date();
    const timestamp = now.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    let content = '═'.repeat(45) + '\n';
    content += '  CLI WORK MONITORING - PROFILE SUMMARY\n';
    content += '═'.repeat(45) + '\n\n';
    content += `  Generated: ${timestamp}\n\n`;
    content += '─'.repeat(45) + '\n';
    content += '  PERSONAL INFORMATION\n';
    content += '─'.repeat(45) + '\n';
    content += `  Name:           ${user.name}\n`;
    content += `  Employee ID:    ${user.employeeId}\n`;
    content += `  Phone:          ${user.phone || 'Not set'}\n`;
    content += `  Headquarters:   ${user.hq || 'Not set'}\n\n`;
    content += '─'.repeat(45) + '\n';
    content += '  ACTIVITY SUMMARY\n';
    content += '─'.repeat(45) + '\n';
    content += `  Total Reports:  ${totalReports}\n`;
    content += `  Role:           ${user.role}\n`;
    if (user.createdAt) {
      content += `  Member Since:   ${formatDate(user.createdAt)}\n`;
    }
    content += '\n' + '═'.repeat(45) + '\n';
    content += '  End of Profile Summary\n';
    content += '═'.repeat(45) + '\n';
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `profile-summary-${toDateString(new Date())}.txt`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success('Profile summary downloaded!');
  };

  const [changingPw, setChangingPw] = useState(false);

  // Parse LP/ALP lists from user data
  const parsedLpList = useMemo(() => {
    try { return user?.lpList ? JSON.parse(user.lpList) : []; } catch { return []; }
  }, [user?.lpList]);
  const parsedAlpList = useMemo(() => {
    try { return user?.alpList ? JSON.parse(user.alpList) : []; } catch { return []; }
  }, [user?.alpList]);

  const handleEditOpen = () => {
    setEditForm({ name: user?.name || '', phone: user?.phone || '', hq: user?.hq || '' });
    setEditOpen(true);
  };

  const handleSaveProfile = async () => {
    if (!editForm.name) { toast.error('Name is required'); return; }
    setSaving(true);
    try {
      const updated = await userApi.updateProfile(editForm) as { id: string; name: string; phone: string; hq: string };
      updateUser({ name: updated.name, phone: updated.phone, hq: updated.hq });
      toast.success('Profile updated successfully!');
      setEditOpen(false);
    } catch (err: unknown) { toast.error(err instanceof Error ? err.message : 'Failed to update profile'); }
    finally { setSaving(false); }
  };

  const handleChangePassword = async () => {
    if (!pwForm.currentPassword || !pwForm.newPassword) { toast.error('Please fill all fields'); return; }
    if (pwForm.newPassword.length < 6) { toast.error('New password must be at least 6 characters'); return; }
    if (pwForm.newPassword !== pwForm.confirmPassword) { toast.error('Passwords do not match'); return; }
    setChangingPw(true);
    try {
      await userApi.changePassword(pwForm.currentPassword, pwForm.newPassword);
      toast.success('Password changed successfully!');
      setPasswordOpen(false);
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err: unknown) { toast.error(err instanceof Error ? err.message : 'Failed to change password'); }
    finally { setChangingPw(false); }
  };

  const initials = user?.name?.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2) || 'U';

  return (
    <motion.div {...fadeIn}>
      <div className="space-y-6">
        {/* Profile header card */}
        <Card className="card-elevated overflow-hidden">
          <CardContent className="pt-8 pb-8">
            <div className="flex flex-col sm:flex-row items-center gap-6">
              {/* Larger avatar with rotating gradient border */}
              <div className="avatar-rotating-border w-24 h-24">
                <div className="w-full h-full rounded-full bg-gradient-to-br from-green-600 via-green-500 to-emerald-600 text-primary-foreground flex items-center justify-center text-3xl font-bold shadow-lg shadow-green-500/25">
                  {initials}
                </div>
              </div>
              <div className="text-center sm:text-left flex-1">
                <h3 className="text-2xl font-bold tracking-tight">{user?.name || '-'}</h3>
                <p className="text-sm text-muted-foreground mt-1">{user?.employeeId} &bull; {user?.hq || 'No HQ'}</p>
                {user?.createdAt && (
                  <p className="text-xs text-muted-foreground/60 mt-1 flex items-center justify-center sm:justify-start gap-1">
                    <Calendar className="h-3 w-3" />
                    Member since {formatDate(user.createdAt)}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-2 mt-3">
                  <Button variant="outline" size="sm" className="gap-1.5 btn-press" onClick={handleEditOpen}>
                    <Edit className="h-3.5 w-3.5" />Edit Profile
                  </Button>
                  <Button variant="outline" size="sm" className="gap-1.5 btn-press" onClick={() => setPasswordOpen(true)}>
                    <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
                    Change Password
                  </Button>
                  <Button variant="outline" size="sm" className="gap-1.5 btn-press" onClick={handleDownloadProfile}>
                    <Download className="h-3.5 w-3.5" />Download Profile Summary
                  </Button>
                </div>
              </div>
              {/* Progress Ring */}
              <InspectionProgressRing userId={user?.id || ''} />
            </div>
          </CardContent>
        </Card>

        {/* Stats Cards */}
        <div className="grid grid-cols-3 gap-4">
          <div className="profile-stat-card text-center">
            <div className="profile-stat-value counter-animate">{totalReports}</div>
            <div className="profile-stat-label">Total Reports</div>
          </div>
          <div className="profile-stat-card text-center">
            <div className="profile-stat-value counter-animate" style={{ animationDelay: '0.15s' }}>{user?.role || 'CLI'}</div>
            <div className="profile-stat-label">Role</div>
          </div>
          <div className="profile-stat-card text-center">
            <div className="profile-stat-value counter-animate" style={{ animationDelay: '0.3s' }}>{user?.createdAt ? new Date().getFullYear() - new Date(user.createdAt).getFullYear() : 0}+</div>
            <div className="profile-stat-label">Years Active</div>
          </div>
        </div>

        {/* Theme toggle card */}
        <Card className="card-elevated">
          <CardHeader><CardTitle className="text-base flex items-center gap-2"><Sun className="h-4 w-4 text-amber-500" />Appearance</CardTitle></CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Theme</p>
                <p className="text-xs text-muted-foreground">Switch between light and dark mode</p>
              </div>
              <button
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                className="relative w-14 h-7 rounded-full transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-primary/30"
                style={{ backgroundColor: theme === 'dark' ? 'oklch(0.4, 0.05, 270)' : 'oklch(0.9, 0.04, 90)' }}
                aria-label="Toggle theme"
              >
                <motion.div
                  className="absolute top-0.5 w-6 h-6 rounded-full bg-white shadow-md flex items-center justify-center"
                  animate={{ left: theme === 'dark' ? 'calc(100% - 26px)' : '2px' }}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                >
                  {theme === 'dark' ? <Moon className="h-3.5 w-3.5 text-purple-500" /> : <Sun className="h-3.5 w-3.5 text-amber-500" />}
                </motion.div>
              </button>
            </div>
            <div className="flex items-center gap-2 mt-2">
              <span className="text-[10px] text-muted-foreground">Current:</span>
              <Badge variant="outline" className="text-[10px]">{theme === 'dark' ? '🌙 Dark' : '☀️ Light'}</Badge>
            </div>
          </CardContent>
        </Card>

        {/* Info grid */}
        <Card className="card-elevated">
          <CardHeader><CardTitle className="text-base flex items-center gap-2"><User className="h-4 w-4 text-primary" />Contact Information</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted/70 transition-colors">
                <div className="w-10 h-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center"><Phone className="h-5 w-5 text-green-600 dark:text-green-400" /></div>
                <div><div className="font-medium">{user?.phone || '-'}</div><div className="text-xs text-muted-foreground">Phone</div></div>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted/70 transition-colors">
                <div className="w-10 h-10 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center"><Building2 className="h-5 w-5 text-amber-600 dark:text-amber-400" /></div>
                <div><div className="font-medium">{user?.hq || '-'}</div><div className="text-xs text-muted-foreground">Headquarters</div></div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* LP List */}
        {parsedLpList.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2"><Train className="h-4 w-4 text-primary" />LP List (Loco Pilots)</CardTitle>
              <CardDescription>{parsedLpList.length} loco pilots assigned</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {parsedLpList.map((lp: { name: string; hq: string }, idx: number) => (
                  <div key={idx} className="flex items-center justify-between py-2 px-3 rounded-lg bg-muted/50 hover:bg-muted/70 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 flex items-center justify-center text-xs font-bold">
                        {lp.name?.charAt(0)?.toUpperCase() || 'L'}
                      </div>
                      <div>
                        <div className="text-sm font-medium">{lp.name}</div>
                        <div className="text-xs text-muted-foreground">{lp.hq}</div>
                      </div>
                    </div>
                    <Badge variant="outline" className="text-[10px]">LP</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* ALP List */}
        {parsedAlpList.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2"><Shield className="h-4 w-4 text-amber-600" />ALP List (Asst. Loco Pilots)</CardTitle>
              <CardDescription>{parsedAlpList.length} assistant loco pilots assigned</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {parsedAlpList.map((alp: { name: string; hq: string }, idx: number) => (
                  <div key={idx} className="flex items-center justify-between py-2 px-3 rounded-lg bg-muted/50 hover:bg-muted/70 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 flex items-center justify-center text-xs font-bold">
                        {alp.name?.charAt(0)?.toUpperCase() || 'A'}
                      </div>
                      <div>
                        <div className="text-sm font-medium">{alp.name}</div>
                        <div className="text-xs text-muted-foreground">{alp.hq}</div>
                      </div>
                    </div>
                    <Badge variant="outline" className="text-[10px]">ALP</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Edit Profile Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="dialog-backdrop-enhanced dialog-spring-entrance">
          <DialogHeader>
            <DialogTitle>Edit Profile</DialogTitle>
            <DialogDescription>Update your profile information below</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Full Name</Label>
              <Input value={editForm.name} onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))} placeholder="Your name" />
            </div>
            <div className="space-y-2">
              <Label>Phone</Label>
              <Input value={editForm.phone} onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))} placeholder="Phone number" />
            </div>
            <div className="space-y-2">
              <Label>Headquarters</Label>
              <Input value={editForm.hq} onChange={(e) => setEditForm((f) => ({ ...f, hq: e.target.value }))} placeholder="HQ" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveProfile} disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Change Password Dialog */}
      <Dialog open={passwordOpen} onOpenChange={setPasswordOpen}>
        <DialogContent className="dialog-backdrop-enhanced dialog-spring-entrance">
          <DialogHeader>
            <DialogTitle>Change Password</DialogTitle>
            <DialogDescription>Update your account password</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Current Password</Label>
              <Input type="password" value={pwForm.currentPassword} onChange={(e) => setPwForm((f) => ({ ...f, currentPassword: e.target.value }))} placeholder="Enter current password" />
            </div>
            <div className="space-y-2">
              <Label>New Password</Label>
              <Input type="password" value={pwForm.newPassword} onChange={(e) => setPwForm((f) => ({ ...f, newPassword: e.target.value }))} placeholder="Min 6 characters" />
            </div>
            <div className="space-y-2">
              <Label>Confirm New Password</Label>
              <Input type="password" value={pwForm.confirmPassword} onChange={(e) => setPwForm((f) => ({ ...f, confirmPassword: e.target.value }))} placeholder="Re-enter new password" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPasswordOpen(false)}>Cancel</Button>
            <Button onClick={handleChangePassword} disabled={changingPw}>{changingPw ? 'Changing...' : 'Update Password'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
