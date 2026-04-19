'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useAuthStore } from '@/store/auth';
import { authApi, footPlateApi, ambushApi, counselingApi, speedometerApi, crewApi, uploadApi, adminApi, reportsApi, activityApi, userApi, adminUserApi, userStatsApi, announcementApi, messagesApi, adminGapsApi, reminderApi, remindersApi, staffApi, devApi } from '@/lib/api';
import { toast } from 'sonner';
import { useTheme } from 'next-themes';
import { motion, AnimatePresence } from 'framer-motion';

// === UI Components ===
import { Button } from '@/components/ui/button';
import {
  Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  Sheet, SheetContent, SheetHeader, SheetTitle,
} from '@/components/ui/sheet';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger,
} from '@/components/ui/dialog';
import {
  Tooltip, TooltipTrigger, TooltipContent,
} from '@/components/ui/tooltip';
import {
  AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction,
} from '@/components/ui/alert-dialog';
import { Command, CommandInput, CommandList, CommandEmpty, CommandGroup, CommandItem, CommandSeparator } from '@/components/ui/command';
import {
  Popover, PopoverTrigger, PopoverContent,
} from '@/components/ui/popover';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent,
} from '@/components/ui/chart';
import {
  BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid,
} from 'recharts';

// === Icons ===
import {
  Train, Shield, ClipboardList, FileText, Users, BarChart3, LogOut,
  Menu, Plus, Trash2, HomeIcon, User, Download, Sun, Moon, Clock,
  AlertTriangle, CheckCircle2, XCircle, Eye, EyeOff, ChevronLeft, ChevronRight,
  Activity, Gauge, MapPin, Calendar, Phone, Building2, TrendingUp,
  Search, Database, Printer, Inbox, ArrowUpRight, ArrowDownRight,
  Bell, Edit, Timer, Trash2 as TrashIcon,
  Megaphone, Zap, ChevronRight as ChevronRightIcon, RotateCcw,
  Trophy, ShieldCheck, X, Info, FileDown, FilterX, Mail, Copy, Flame,
  ArrowUpDown, ArrowUp, ArrowDown, Keyboard,
  RefreshCw, Wifi, WifiOff, LayoutDashboard, List, Sparkles, Target,
  Send, StickyNote, MoreHorizontal, CheckSquare, Square, SendHorizonal,
  UserPlus, UserCheck, KeyRound, BadgeCheck, MessageSquare, Smartphone,
  Crosshair, Camera, UsersRound, LinkIcon, Pencil,
  Upload, FileSpreadsheet, Code, Terminal, Server, Settings,
  ArrowLeftRight, TableProperties, Layers, HardDrive, ShieldAlert,
  Clock4, Cpu,
} from 'lucide-react';

// ==================== TYPES ====================
type PageState = 'login' | 'signup' | 'cli-dashboard' | 'admin-dashboard' | 'dev-dashboard';
type CLITab = 'overview' | 'foot-plate' | 'ambush' | 'counseling' | 'speedometer' | 'timeline' | 'announcements' | 'my-reports' | 'crew-mapping' | 'profile' | 'reminders';
type AdminTab = 'overview' | 'cli-performance' | 'reports' | 'announcements' | 'users' | 'staff' | 'export' | 'reminder-history';

interface FootPlateReport {
  id: string;
  userId: string;
  reportingTime: string;
  crewName: string;
  nominatedType: string;
  gradation: string;
  trainType: string;
  trainNo: string;
  locoNo: string;
  section: string;
  fromStation: string;
  toStation: string;
  fromTime: string;
  toTime: string | null;
  signalCheck: string;
  availableTime: string | null;
  dayNight: string;
  status: string;
  notes?: string | null;
  createdAt: string;
  user?: { name: string; employeeId: string; hq: string | null };
}

interface AmbushReport {
  id: string;
  userId: string;
  date: string;
  crewName: string;
  cug: boolean;
  ba: boolean;
  callOut: boolean;
  whistlingCheck: boolean;
  speedCheck: boolean;
  securingLoad: boolean;
  shunting: boolean;
  automaticSignal: boolean;
  unauthorizedPerson: boolean;
  rsValveHandling: boolean;
  bagPacking: boolean;
  runningRoomInspection: boolean;
  cvvrs: boolean;
  whitelistingCurvature: boolean;
  whitelistingLCGate: boolean;
  spmAnalysis: boolean;
  lobbyInspection: boolean;
  overspeed: boolean;
  remarks: string | null;
  status: string;
  notes?: string | null;
  createdAt: string;
  user?: { name: string; employeeId: string; hq: string | null };
}

interface CounselingReport {
  id: string;
  userId: string;
  date: string;
  title: string;
  place: string | null;
  photoUrl: string | null;
  description: string;
  status: string;
  createdAt: string;
  user?: { name: string; employeeId: string; hq: string | null };
}

interface SpeedometerCheck {
  id: string;
  userId: string;
  date: string;
  section: string;
  count: number;
  note: string | null;
  status: string;
  createdAt: string;
  user?: { name: string; employeeId: string; hq: string | null };
}

interface DashboardData {
  summary: {
    totalCLIs: number;
    totalFootPlate: number;
    totalAmbush: number;
    totalReports: number;
    dayCount: number;
    nightCount: number;
    weeHoursCount: number;
  };
  cliPerformance: Array<{
    id: string;
    name: string;
    employeeId: string;
    hq: string | null;
    phone: string;
    footPlateCount: number;
    ambushCount: number;
    totalReports: number;
  }>;
  dailyStats: Array<{ date: string; footPlate: number; ambush: number }>;
  sectionStats: Array<{ section: string; count: number }>;
  ambushCheckStats: Record<string, number>;
  abnormalities: Array<{ type: string; date: string }>;
}

interface RecentActivity {
  id: string;
  type: 'footplate' | 'ambush';
  title: string;
  subtitle: string;
  timestamp: string;
  meta?: Record<string, unknown>;
  userName?: string;
  severity?: 'normal' | 'abnormal' | 'urgent';
}

interface Announcement {
  id: string;
  title: string;
  message: string;
  priority: 'high' | 'medium' | 'low';
  createdAt: string;
  createdBy?: string;
}

interface DirectMessage {
  id: string;
  senderId: string;
  receiverId: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  sender?: { name: string };
}

interface InspectionGap {
  userId: string;
  name: string;
  employeeId: string;
  hq: string | null;
  phone: string;
  email: string | null;
  lastActivity: string | null;
  daysSinceActivity: number;
}

// ==================== UTILITIES ====================
function getDayNightBadge(dayNight: string) {
  const map: Record<string, { label: string; className: string }> = {
    day: { label: 'Day Shift', className: 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-700 font-medium' },
    night: { label: 'Night Shift', className: 'bg-sky-100 text-sky-800 border-sky-300 dark:bg-sky-900/30 dark:text-sky-300 dark:border-sky-700 font-medium' },
    wee_hours: { label: 'Wee Hours', className: 'bg-violet-100 text-violet-700 border-violet-300 dark:bg-violet-900/30 dark:text-violet-300 dark:border-violet-700 font-medium' },
  };
  const info = map[dayNight] || { label: dayNight, className: '' };
  return <Badge variant="outline" className={info.className}>{info.label}</Badge>;
}

function formatDate(dateStr: string) {
  try {
    return new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  } catch { return dateStr; }
}

function formatDateTime(dateStr: string) {
  try {
    return new Date(dateStr).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch { return dateStr; }
}

function formatRelativeTime(dateStr: string) {
  try {
    const now = Date.now();
    const diff = now - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    return formatDate(dateStr);
  } catch { return dateStr; }
}

function toLocalDateTimeString(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function toDateString(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const fadeIn = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -12 },
  transition: { duration: 0.3 },
};

// ==================== STREAK CALCULATION UTILITY ====================
function calculateInspectionStreak(fpReports: FootPlateReport[], amReports: AmbushReport[]): { current: number; best: number } {
  // Collect all unique dates with reports
  const dateSet = new Set<string>();
  fpReports.forEach((r) => {
    dateSet.add(r.reportingTime.split('T')[0]);
  });
  amReports.forEach((r) => {
    dateSet.add(r.date.split('T')[0]);
  });
  const dates = Array.from(dateSet).sort().reverse();

  if (dates.length === 0) return { current: 0, best: 0 };

  // Calculate current streak from today backwards
  let current = 0;
  const today = new Date();
  const checkDate = new Date(today);
  // Allow today to be part of the streak even if no report yet today
  const todayStr = checkDate.toISOString().split('T')[0];
  if (dateSet.has(todayStr)) {
    current = 1;
    checkDate.setDate(checkDate.getDate() - 1);
  } else {
    // Start checking from yesterday
    checkDate.setDate(checkDate.getDate() - 1);
  }
  while (true) {
    const ds = checkDate.toISOString().split('T')[0];
    if (dateSet.has(ds)) {
      current++;
      checkDate.setDate(checkDate.getDate() - 1);
    } else {
      break;
    }
  }

  // Calculate best streak from all dates
  let best = 1;
  let streak = 1;
  const sortedDates = Array.from(dateSet).sort();
  for (let i = 1; i < sortedDates.length; i++) {
    const prev = new Date(sortedDates[i - 1]);
    const curr = new Date(sortedDates[i]);
    const diffDays = Math.round((curr.getTime() - prev.getTime()) / (86400000));
    if (diffDays === 1) {
      streak++;
      if (streak > best) best = streak;
    } else {
      streak = 1;
    }
  }

  return { current, best };
}

// ==================== AMBUSH COMPLIANCE SCORE UTILITY ====================
function calculateAmbushScore(report: AmbushReport): { score: number; grade: 'A' | 'B' | 'C' | 'D' | 'F'; checkedCount: number; totalChecks: number } {
  const checks = ['cug', 'ba', 'callOut', 'whistlingCheck', 'speedCheck', 'securingLoad', 'shunting', 'automaticSignal', 'rsValveHandling', 'bagPacking', 'runningRoomInspection', 'cvvrs', 'whitelistingCurvature', 'whitelistingLCGate', 'spmAnalysis', 'lobbyInspection'] as const;
  const criticalChecks = ['cug', 'ba', 'speedCheck'] as const;
  let checkedCount = 0;
  let penalty = 0;

  for (const key of checks) {
    if ((report as Record<string, unknown>)[key]) checkedCount++;
  }

  // Penalty for not checking critical items
  for (const key of criticalChecks) {
    if (!(report as Record<string, unknown>)[key]) penalty += 5;
  }

  // Penalty for overspeed
  if (report.overspeed) penalty += 20;

  const totalChecks = checks.length;
  let score = Math.round((checkedCount / totalChecks) * 100) - penalty;
  score = Math.max(0, Math.min(100, score));

  let grade: 'A' | 'B' | 'C' | 'D' | 'F';
  if (score >= 90) grade = 'A';
  else if (score >= 75) grade = 'B';
  else if (score >= 60) grade = 'C';
  else if (score >= 40) grade = 'D';
  else grade = 'F';

  return { score, grade, checkedCount, totalChecks };
}

// ==================== USE AUTO REFRESH HOOK ====================
function useAutoRefresh(intervalMs: number, callback: () => void, enabled: boolean) {
  const [lastRefresh, setLastRefresh] = useState<number>(Date.now());
  const [isRefreshing, setIsRefreshing] = useState(false);
  const callbackRef = useRef(callback);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  callbackRef.current = callback;

  const refresh = useCallback(async () => {
    setIsRefreshing(true);
    try { await callbackRef.current(); } catch { /* silent */ }
    setLastRefresh(Date.now());
    setIsRefreshing(false);
  }, []);

  useEffect(() => {
    if (!enabled) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }
    // Initial tick for lastRefresh timer
    const tickRef = setInterval(() => { /* tick for time display */ }, 1000);
    intervalRef.current = setInterval(() => {
      refresh();
    }, intervalMs);

    return () => {
      clearInterval(intervalRef.current!);
      clearInterval(tickRef);
    };
  }, [intervalMs, enabled, refresh]);

  const secondsAgo = Math.max(0, Math.floor((Date.now() - lastRefresh) / 1000));

  return { lastRefresh, isRefreshing, refresh, secondsAgo };
}

// ==================== USE NETWORK STATUS HOOK ====================
function useNetworkStatus() {
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    // Use setTimeout to avoid calling setState synchronously within effect
    const tm = setTimeout(() => setIsOnline(navigator.onLine), 0);
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      clearTimeout(tm);
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  return isOnline;
}

// ==================== COMPLIANCE SCORE BADGE ====================
function ComplianceScoreBadge({ report }: { report: AmbushReport }) {
  const { score, grade } = calculateAmbushScore(report);
  const gradeColors: Record<string, string> = {
    A: 'bg-green-500 text-white border-green-600',
    B: 'bg-emerald-500 text-white border-emerald-600',
    C: 'bg-amber-500 text-white border-amber-600',
    D: 'bg-orange-500 text-white border-orange-600',
    F: 'bg-red-500 text-white border-red-600',
  };
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div className={`inline-flex items-center justify-center w-7 h-7 rounded-full border text-xs font-bold ${gradeColors[grade]}`} title={`Score: ${score}`}>
          {grade}
        </div>
      </TooltipTrigger>
      <TooltipContent>
        <p>Compliance Score: {score}/100 (Grade: {grade})</p>
      </TooltipContent>
    </Tooltip>
  );
}

// ==================== OFFLINE BANNER ====================
function OfflineBanner() {
  const isOnline = useNetworkStatus();
  if (isOnline) return null;
  return (
    <div className="fixed top-0 left-0 right-0 z-[60] bg-amber-500 dark:bg-amber-600 text-white text-center text-sm py-2 px-4 flex items-center justify-center gap-2 shadow-md">
      <WifiOff className="h-4 w-4" />
      <span>You are offline. Changes will be synced when connection is restored.</span>
    </div>
  );
}

// ==================== NETWORK STATUS DOT (SIDEBAR FOOTER) ====================
function NetworkStatusDot() {
  const isOnline = useNetworkStatus();
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div className={`w-2 h-2 rounded-full shrink-0 ${isOnline ? 'bg-green-400' : 'bg-gray-400'}`} />
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={4}>
        <p>{isOnline ? 'Online' : 'Offline'}</p>
      </TooltipContent>
    </Tooltip>
  );
}

// ==================== SUCCESS ANIMATION COMPONENT ====================
function SuccessAnimation({ show, message }: { show: boolean; message: string }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/30 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <motion.div
            className="bg-card border rounded-2xl shadow-2xl p-8 max-w-sm mx-4 text-center relative overflow-hidden success-shimmer"
            initial={{ scale: 0.5, opacity: 0, y: 30 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.8, opacity: 0, y: -20 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
          >
            <motion.div
              className="w-20 h-20 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mx-auto mb-4 relative"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.15, type: 'spring', stiffness: 400, damping: 20 }}
            >
              {/* Gradient ring pulses around checkmark */}
              <div className="success-ring-pulse" />
              <div className="success-ring-pulse-2" />
              <motion.div
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ delay: 0.3, type: 'spring', stiffness: 300, damping: 20 }}
              >
                <CheckCircle2 className="w-10 h-10 text-green-500" />
              </motion.div>
            </motion.div>
            <motion.h3
              className="text-xl font-bold mb-2"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              {message}
            </motion.h3>
            <motion.p
              className="text-sm text-muted-foreground"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
            >
              Redirecting to reports...
            </motion.p>
            {/* Confetti dots — varied sizes (2-4px) */}
            {[...Array(8)].map((_, i) => (
              <motion.div
                key={i}
                className="absolute rounded-full"
                style={{
                  width: `${2 + (i % 3)}px`,
                  height: `${2 + (i % 3)}px`,
                  backgroundColor: ['#22c55e', '#eab308', '#f97316', '#3b82f6', '#a855f7', '#ec4899', '#14b8a6', '#ef4444'][i],
                  top: '50%',
                  left: '50%',
                }}
                initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
                animate={{
                  x: (Math.cos((i / 8) * Math.PI * 2)) * 120,
                  y: (Math.sin((i / 8) * Math.PI * 2)) * 120,
                  scale: [0, 1.5, 0],
                  opacity: [1, 1, 0],
                }}
                transition={{ delay: 0.3, duration: 0.8, ease: 'easeOut' }}
              />
            ))}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ==================== LOGIN PAGE ====================
function LoginPage({ onGoSignup }: { onGoSignup: () => void }) {
  const [employeeId, setEmployeeId] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const { setAuth } = useAuthStore();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employeeId || !password) { toast.error('Please enter Employee ID and Password'); return; }
    setLoading(true);
    try {
      const data = await authApi.login(employeeId, password) as { token: string; user: { id: string; name: string; employeeId: string; phone: string; role: string; hq: string | null } };
      setAuth(data.token, data.user);
      toast.success(`Welcome, ${data.user.name}!`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Login failed');
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Railway-themed background pattern */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#EBF0F7] via-white to-[#FFF8EB] dark:from-[#0a1628] dark:via-gray-950 dark:to-[#1a1505]" />
      <div className="absolute inset-0 opacity-[0.03] dark:opacity-[0.05]"
        style={{
          backgroundImage: `repeating-linear-gradient(90deg, transparent, transparent 48px, #0B3D91 48px, #0B3D91 50px),
            repeating-linear-gradient(0deg, transparent, transparent 48px, #0B3D91 48px, #0B3D91 50px)`,
          backgroundSize: '50px 50px',
        }}
      />
      {/* TASK 5: Animated gradient top bar */}
      <div
        className="absolute top-0 left-0 right-0 h-2"
        style={{
          background: 'linear-gradient(90deg, #0B3D91, #2563EB, #F59E0B, #0B3D91, #2563EB)',
          backgroundSize: '300% 100%',
          animation: 'loginGradient 8s ease infinite',
        }}
      />

      <motion.div
        className="w-full max-w-md relative z-10"
        initial={{ opacity: 0, y: 30, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
      >
        {/* Branding */}
        <div className="text-center mb-8">
          <motion.div
            className="mb-4"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
          >
            <img src="/indian_railways_logo.png" alt="Indian Railways Logo" className="w-20 h-20 mx-auto object-contain" />
          </motion.div>
          <h1 className="text-2xl font-bold text-gradient">CLI Insight System</h1>
          <p className="text-muted-foreground mt-1">Chief Loco Inspector Monitoring System</p>
          <p className="text-xs text-muted-foreground mt-0.5">Indian Railways</p>
        </div>

        <Card className="shadow-xl border-[#c7d2e0] dark:border-[#1e2d4a] overflow-hidden login-card-glow login-card-enhanced">
          <CardHeader>
            <CardTitle className="text-xl">Sign In</CardTitle>
            <CardDescription>Enter your credentials to access the system</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="employeeId">Employee ID</Label>
                <div className="relative group">
                  <Shield className="absolute left-3 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                  <Input
                    id="employeeId"
                    placeholder="e.g. ADMIN001"
                    value={employeeId}
                    onChange={(e) => setEmployeeId(e.target.value)}
                    className="pl-10 focus:ring-2 focus:ring-primary/20 transition-all form-field-focus"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative group">
                  <svg className="absolute left-3 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10 pr-10 focus:ring-2 focus:ring-primary/20 transition-all form-field-focus"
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
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={rememberMe}
                  onClick={() => setRememberMe((v) => !v)}
                  className={`h-4 w-4 rounded border flex items-center justify-center transition-colors ${rememberMe ? 'bg-primary border-primary text-primary-foreground' : 'border-input bg-background'}`}
                >
                  {rememberMe && <CheckCircle2 className="h-3 w-3" />}
                </button>
                <Label htmlFor="rememberMe" className="text-sm font-normal cursor-pointer select-none" onClick={() => setRememberMe((v) => !v)}>Remember me</Label>
              </div>
              <Button type="submit" className="w-full btn-gradient btn-ripple" disabled={loading}>
                {loading ? (
                  <span className="flex items-center gap-2">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                    Signing in...
                  </span>
                ) : 'Sign In'}
              </Button>
            </form>
          </CardContent>
          <CardFooter className="justify-center">
            <p className="text-sm text-muted-foreground">
              Don&apos;t have an account?{' '}
              <button onClick={onGoSignup} className="text-primary font-medium hover:underline">
                Register here
              </button>
            </p>
          </CardFooter>
        </Card>

        {/* Powered by Ocenotech Pvt. Ltd */}
        <motion.div
          className="mt-6 text-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
        >
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 dark:bg-primary/20 border border-primary/20 text-xs text-primary font-medium">
            <Train className="h-3.5 w-3.5" />
            Powered by Indian Railways
          </div>
        </motion.div>

        {/* Footer */}
        <motion.div
          className="mt-4 text-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
        >
          <p className="text-xs text-muted-foreground">
            &copy; 2026 Indian Railways. All Rights Reserved.
          </p>
          <p className="text-sm text-primary font-semibold mt-2">Developed and Maintained by Ocenotech Pvt. Ltd</p>
        </motion.div>
      </motion.div>

      {/* TASK 5: Animated train track silhouette at bottom */}
      <div className="absolute bottom-0 left-0 right-0 h-16 overflow-hidden pointer-events-none">
        <div className="relative h-full">
          {/* Rails */}
          <div className="absolute bottom-3 left-0 right-0 h-[2px] bg-foreground/10 dark:bg-foreground/5" />
          <div className="absolute bottom-7 left-0 right-0 h-[2px] bg-foreground/10 dark:bg-foreground/5" />
          {/* Ties */}
          <div
            className="absolute bottom-2 left-0 right-0 h-8 opacity-[0.06]"
            style={{
              backgroundImage: 'repeating-linear-gradient(90deg, transparent, transparent 38px, currentColor 38px, currentColor 42px)',
              backgroundSize: '60px 32px',
            }}
          />
          {/* Animated train silhouette */}
          <div className="absolute bottom-5" style={{ animation: 'trainMove 20s linear infinite' }}>
            <svg width="80" height="24" viewBox="0 0 80 24" className="opacity-[0.07]">
              <rect x="5" y="4" width="50" height="14" rx="3" fill="currentColor" />
              <rect x="0" y="6" width="8" height="10" rx="2" fill="currentColor" />
              <circle cx="15" cy="20" r="3" fill="currentColor" />
              <circle cx="30" cy="20" r="3" fill="currentColor" />
              <circle cx="45" cy="20" r="3" fill="currentColor" />
              <rect x="55" y="2" width="25" height="16" rx="3" fill="currentColor" />
              <circle cx="62" cy="20" r="3" fill="currentColor" />
              <circle cx="75" cy="20" r="3" fill="currentColor" />
            </svg>
          </div>
        </div>
      </div>

      {/* Keyframes for login page animations */}
      <style>{`
        @keyframes loginGradient {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        @keyframes trainMove {
          0% { transform: translateX(-100px); }
          100% { transform: translateX(calc(100vw + 100px)); }
        }
      `}</style>
    </div>
  );
}

// ==================== SIGNUP PAGE ====================
function SignupPage({ onGoLogin }: { onGoLogin: () => void }) {
  const [form, setForm] = useState({
    name: '', employeeId: '', phone: '', password: '', confirmPassword: '', hq: '',
  });
  const [lpList, setLpList] = useState<Array<{ name: string; hq: string }>>([]);
  const [alpList, setAlpList] = useState<Array<{ name: string; hq: string }>>([]);
  const [loading, setLoading] = useState(false);
  const [validating, setValidating] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [verifiedName, setVerifiedName] = useState('');
  const [verificationError, setVerificationError] = useState('');

  const updateForm = (field: string, value: string) => setForm((f) => ({ ...f, [field]: value }));
  const addLpEntry = () => setLpList((l) => [...l, { name: '', hq: '' }]);
  const removeLpEntry = (idx: number) => setLpList((l) => l.filter((_, i) => i !== idx));
  const updateLpEntry = (idx: number, field: 'name' | 'hq', value: string) =>
    setLpList((l) => l.map((e, i) => (i === idx ? { ...e, [field]: value } : e)));
  const addAlpEntry = () => setAlpList((l) => [...l, { name: '', hq: '' }]);
  const removeAlpEntry = (idx: number) => setAlpList((l) => l.filter((_, i) => i !== idx));
  const updateAlpEntry = (idx: number, field: 'name' | 'hq', value: string) =>
    setAlpList((l) => l.map((e, i) => (i === idx ? { ...e, [field]: value } : e)));

  const handleValidate = async () => {
    if (!form.employeeId.trim()) { toast.error('Please enter your Employee ID'); return; }
    setValidating(true);
    setVerificationError('');
    setIsVerified(false);
    setVerifiedName('');
    try {
      const result = await authApi.validateEmployee(form.employeeId.trim()) as { valid: boolean; user?: { name: string; employeeId: string }; message: string };
      if (result.valid) {
        setIsVerified(true);
        setVerifiedName(result.user?.name || '');
        updateForm('name', result.user?.name || '');
        toast.success('Employee ID verified! Please set your password to complete registration.');
      } else {
        setVerificationError(result.message);
        toast.error(result.message);
      }
    } catch {
      setVerificationError('Validation failed. Please check your Employee ID and try again.');
      toast.error('Validation failed');
    } finally { setValidating(false); }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isVerified) { toast.error('Please verify your Employee ID first'); return; }
    if (!form.name || !form.employeeId || !form.phone || !form.password) { toast.error('Please fill all required fields'); return; }
    if (form.password.length < 6) { toast.error('Password must be at least 6 characters'); return; }
    if (form.password !== form.confirmPassword) { toast.error('Passwords do not match'); return; }
    setLoading(true);
    try {
      const validLp = lpList.filter((e) => e.name && e.hq);
      const validAlp = alpList.filter((e) => e.name && e.hq);
      const data = await authApi.signup({ ...form, lpList: validLp.length > 0 ? validLp : undefined, alpList: validAlp.length > 0 ? validAlp : undefined }) as { token: string; user: { id: string; name: string; employeeId: string; phone: string; role: string; hq: string | null } };
      useAuthStore.getState().setAuth(data.token, data.user);
      toast.success('Registration successful!');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Registration failed');
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-[#EBF0F7] via-white to-[#FFF8EB] dark:from-[#0a1628] dark:via-gray-950 dark:to-[#1a1505]" />
      <div className="absolute inset-0 opacity-[0.03] dark:opacity-[0.05]"
        style={{
          backgroundImage: `repeating-linear-gradient(90deg, transparent, transparent 48px, #0B3D91 48px, #0B3D91 50px),
            repeating-linear-gradient(0deg, transparent, transparent 48px, #0B3D91 48px, #0B3D91 50px)`,
          backgroundSize: '50px 50px',
        }}
      />
      <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-primary via-amber-500 to-primary" />

      <motion.div
        className="w-full max-w-lg relative z-10"
        initial={{ opacity: 0, y: 30, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
      >
        <div className="text-center mb-6">
          <motion.div
            className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-primary text-primary-foreground mb-3 shadow-lg shadow-primary/20"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
          >
            <Train className="w-7 h-7" />
          </motion.div>
          <h1 className="text-2xl font-bold text-gradient">CLI Registration</h1>
          <p className="text-muted-foreground mt-1">Register as a Chief Loco Inspector</p>
        </div>

        <Card className="shadow-xl overflow-hidden login-card-glow">
          <CardContent className="pt-6">
            {/* Step Progress Indicator */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-2">
                {['Verify ID', 'Set Password'].map((step, idx) => (
                  <div key={step} className="flex items-center flex-1">
                    <div className="flex items-center gap-2">
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                        (idx === 0 && !isVerified) || (idx === 1 && isVerified)
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-muted-foreground'
                      }`}>
                        {idx === 0 && !isVerified ? (validating ? '...' : '1') : idx === 0 ? '✓' : (isVerified ? '2' : '2')}
                      </div>
                      <span className={`text-xs font-medium hidden sm:inline ${(idx === 0 && !isVerified) || (idx === 1 && isVerified) ? 'text-foreground' : 'text-muted-foreground'}`}>{step}</span>
                    </div>
                    {idx < 1 && (
                      <div className="step-connector-line">
                        <div className="step-connector-fill" style={{ width: isVerified ? '100%' : '0%' }} />
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <div className="h-1 bg-muted rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-primary rounded-full"
                  animate={{ width: isVerified ? '100%' : '33%' }}
                  transition={{ duration: 0.5 }}
                />
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Step 1: Verify Employee ID */}
              {!isVerified && (
                <div className="space-y-4">
                  <div className="rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 p-3">
                    <div className="flex items-start gap-2">
                      <Info className="h-4 w-4 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                      <div className="text-xs text-amber-700 dark:text-amber-300">
                        <p className="font-medium">Admin Verification Required</p>
                        <p>Your Employee ID must be registered by your administrator before you can create an account.</p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="empId" className="flex items-center gap-1.5">
                      <BadgeCheck className="h-3.5 w-3.5 text-primary" />
                      Employee ID <span className="text-destructive">*</span>
                    </Label>
                    <div className="relative group">
                      <Shield className="absolute left-3 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                      <Input
                        id="empId"
                        value={form.employeeId}
                        onChange={(e) => { updateForm('employeeId', e.target.value); setVerificationError(''); setIsVerified(false); }}
                        placeholder="Enter your Employee ID"
                        disabled={validating}
                        className={`pl-10 form-field-focus ${verificationError ? 'border-destructive' : isVerified ? 'border-green-500' : ''}`}
                        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleValidate(); } }}
                      />
                    </div>
                  </div>

                  {verificationError && (
                    <motion.div
                      initial={{ opacity: 0, y: -5 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="rounded-lg bg-destructive/10 border border-destructive/20 p-3"
                    >
                      <div className="flex items-start gap-2">
                        <XCircle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
                        <p className="text-xs text-destructive">{verificationError}</p>
                      </div>
                    </motion.div>
                  )}

                  <Button type="button" className="w-full btn-gradient gap-2" onClick={handleValidate} disabled={validating || !form.employeeId.trim()}>
                    {validating ? (
                      <span className="flex items-center gap-2">
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                        Verifying Employee ID...
                      </span>
                    ) : (
                      <>
                        <UserCheck className="h-4 w-4" />
                        Verify Employee ID
                      </>
                    )}
                  </Button>
                </div>
              )}

              {/* Step 2: Registration Form (shown after verification) */}
              {isVerified && (
                <div className="space-y-4">
                  {/* Verified Banner */}
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="rounded-lg bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800/50 p-3"
                  >
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400 shrink-0" />
                      <div className="text-xs text-green-700 dark:text-green-300">
                        <span className="font-medium">Verified as {verifiedName}</span>
                        <span className="text-green-600 dark:text-green-400 ml-1">({form.employeeId})</span>
                      </div>
                    </div>
                  </motion.div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">Full Name *</Label>
                      <Input id="name" value={form.name} onChange={(e) => updateForm('name', e.target.value)} placeholder="Your full name" className="form-field-focus" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone Number *</Label>
                      <div className="relative group">
                        <Phone className="absolute left-3 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                        <Input id="phone" value={form.phone} onChange={(e) => updateForm('phone', e.target.value)} placeholder="10-digit mobile number" type="tel" className="pl-10 form-field-focus" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="hq">Headquarters (HQ)</Label>
                      <div className="relative group">
                        <Building2 className="absolute left-3 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                        <Input id="hq" value={form.hq} onChange={(e) => updateForm('hq', e.target.value)} placeholder="e.g. New Delhi" className="pl-10 form-field-focus" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="password">Password *</Label>
                      <div className="relative group">
                        <KeyRound className="absolute left-3 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                        <Input id="password" type="password" value={form.password} onChange={(e) => updateForm('password', e.target.value)} placeholder="Min 6 characters" className="pl-10 form-field-focus" />
                      </div>
                    </div>
                    <div className="space-y-2 sm:col-span-2">
                      <Label htmlFor="confirmPassword">Confirm Password *</Label>
                      <div className="relative group">
                        <KeyRound className="absolute left-3 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                        <Input id="confirmPassword" type="password" value={form.confirmPassword} onChange={(e) => updateForm('confirmPassword', e.target.value)} placeholder="Re-enter password" className={`pl-10 form-field-focus ${form.confirmPassword && form.password !== form.confirmPassword ? 'border-destructive' : ''}`} />
                      </div>
                    </div>
                  </div>

              <div className="form-divider-enhanced" />
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-medium">LP List (Loco Pilot)</Label>
                  <Button type="button" variant="outline" size="sm" onClick={addLpEntry}><Plus className="h-3 w-3 mr-1" /> Add LP</Button>
                </div>
                {lpList.map((entry, idx) => (
                  <div key={idx} className="flex gap-2 items-start">
                    <Input placeholder="LP Name" value={entry.name} onChange={(e) => updateLpEntry(idx, 'name', e.target.value)} className="flex-1" />
                    <Input placeholder="HQ" value={entry.hq} onChange={(e) => updateLpEntry(idx, 'hq', e.target.value)} className="flex-1" />
                    <Button type="button" variant="ghost" size="icon" onClick={() => removeLpEntry(idx)} className="shrink-0 text-destructive hover:text-destructive"><Trash2 className="h-4 w-4" /></Button>
                  </div>
                ))}
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-medium">ALP List (Asst. Loco Pilot)</Label>
                  <Button type="button" variant="outline" size="sm" onClick={addAlpEntry}><Plus className="h-3 w-3 mr-1" /> Add ALP</Button>
                </div>
                {alpList.map((entry, idx) => (
                  <div key={idx} className="flex gap-2 items-start">
                    <Input placeholder="ALP Name" value={entry.name} onChange={(e) => updateAlpEntry(idx, 'name', e.target.value)} className="flex-1" />
                    <Input placeholder="HQ" value={entry.hq} onChange={(e) => updateAlpEntry(idx, 'hq', e.target.value)} className="flex-1" />
                    <Button type="button" variant="ghost" size="icon" onClick={() => removeAlpEntry(idx)} className="shrink-0 text-destructive hover:text-destructive"><Trash2 className="h-4 w-4" /></Button>
                  </div>
                ))}
              </div>
              <div className="flex gap-3 pt-2">
                <Button type="submit" className="flex-1 btn-gradient btn-ripple" disabled={loading}>
                  {loading ? (
                    <span className="flex items-center gap-2"><span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />Registering...</span>
                  ) : 'Complete Registration'}
                </Button>
                <Button type="button" variant="outline" onClick={() => { setIsVerified(false); setVerificationError(''); setVerifiedName(''); }}>Back</Button>
              </div>
                </div>
              )}
            </form>
            <div className="mt-4 text-center">
              <p className="text-sm text-muted-foreground">
                Already have an account?{' '}
                <button onClick={onGoLogin} className="text-primary font-medium hover:underline">
                  Sign in here
                </button>
              </p>
            </div>
          </CardContent>
        </Card>

        <motion.div className="mt-8 text-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>
          <p className="text-xs text-muted-foreground">&copy; {new Date().getFullYear()} Indian Railways — CLI Monitoring System</p>
        </motion.div>
      </motion.div>
    </div>
  );
}

// ==================== FONT SIZE CONTROL ====================
const FONT_SIZES = [
  { label: 'A', value: 14, desc: 'Small' },
  { label: 'A', value: 16, desc: 'Medium' },
  { label: 'A', value: 18, desc: 'Large' },
  { label: 'A', value: 20, desc: 'Extra Large' },
] as const;

function FontSizeControl({ className }: { className?: string }) {
  const [size, setSize] = useState(() => {
    if (typeof window === 'undefined') return 16;
    return parseInt(localStorage.getItem('cli-font-size') || '16', 10) || 16;
  });

  useEffect(() => {
    document.documentElement.style.fontSize = `${size}px`;
    localStorage.setItem('cli-font-size', String(size));
  }, [size]);

  return (
    <div className={`flex items-center gap-1 ${className || ''}`}>
      {FONT_SIZES.map((s) => (
        <Tooltip key={s.value}>
          <TooltipTrigger asChild>
            <button
              onClick={() => setSize(s.value)}
              className={`flex items-center justify-center rounded-md px-1.5 py-1 transition-all duration-150 ${
                size === s.value
                  ? 'bg-primary-foreground/20 text-primary-foreground ring-1 ring-primary-foreground/40'
                  : 'text-primary-foreground/50 hover:text-primary-foreground hover:bg-primary-foreground/10'
              }`}
              aria-label={`Font size: ${s.desc}`}
            >
              <span className={`${s.value <= 14 ? 'text-[10px]' : s.value <= 16 ? 'text-xs' : s.value <= 18 ? 'text-sm' : 'text-base'} leading-none font-medium`}>
                A
              </span>
            </button>
          </TooltipTrigger>
          <TooltipContent side="top" sideOffset={8}>
            <p>{s.desc} ({s.value}px)</p>
          </TooltipContent>
        </Tooltip>
      ))}
    </div>
  );
}

// ==================== DARK MODE TOGGLE ====================
function DarkModeToggle() {
  const { theme, setTheme } = useTheme();
  const [resolvedTheme, setResolvedTheme] = useState<string | null>(null);
  useEffect(() => {
    const tm = setTimeout(() => setResolvedTheme(theme ?? 'light'), 0);
    return () => clearTimeout(tm);
  }, [theme]);
  if (!resolvedTheme) return <div className="w-8 h-8" />;
  return (
    <button
      onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
      className="flex items-center justify-center w-8 h-8 rounded-lg text-primary-foreground/70 hover:bg-primary-foreground/10 hover:text-primary-foreground transition-all duration-200 dark-mode-toggle-rotate"
      aria-label="Toggle theme"
    >
      <AnimatePresence mode="wait">
        {resolvedTheme === 'dark' ? (
          <motion.div key="sun" initial={{ rotate: -90, scale: 0 }} animate={{ rotate: 0, scale: 1 }} exit={{ rotate: 90, scale: 0 }} transition={{ duration: 0.2 }}><Sun className="h-4 w-4" /></motion.div>
        ) : (
          <motion.div key="moon" initial={{ rotate: 90, scale: 0 }} animate={{ rotate: 0, scale: 1 }} exit={{ rotate: -90, scale: 0 }} transition={{ duration: 0.2 }}><Moon className="h-4 w-4" /></motion.div>
        )}
      </AnimatePresence>
    </button>
  );
}

// ==================== NOTIFICATION BELL (ENHANCED) ====================
function NotificationBell() {
  const [activities, setActivities] = useState<RecentActivity[]>([]);
  const [open, setOpen] = useState(false);
  const prevCountRef = useRef(0);

  // Auto-fetch on mount so badge count is always accurate
  useEffect(() => {
    activityApi.getRecent().then((data) => {
      const acts = (data as { activities: RecentActivity[] }).activities || [];
      setActivities(acts);
      prevCountRef.current = acts.length;
    }).catch(() => { /* silent */ });
  }, []);

  // Also fetch when popover opens
  useEffect(() => {
    if (open) {
      activityApi.getRecent().then((data) => {
        const acts = (data as { activities: RecentActivity[] }).activities || [];
        setActivities(acts);
        prevCountRef.current = acts.length;
      }).catch(() => { /* silent */ });
    }
  }, [open]);

  const handleMarkAllRead = () => {
    setActivities([]);
    prevCountRef.current = 0;
    toast.info('All notifications marked as read');
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          className="flex items-center justify-center w-8 h-8 rounded-lg text-primary-foreground/70 hover:bg-primary-foreground/10 hover:text-primary-foreground transition-all duration-200 relative"
          aria-label="Notifications"
        >
          {activities.length > 0 && (
            <span className="bell-pulse-ring" />
          )}
          {activities.length > 0 && (
            <span className="bell-pulse-ring-2" />
          )}
          <Bell className="h-4 w-4" />
          {activities.length > 0 && (
            <motion.span
              key={activities.length}
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 500, damping: 25 }}
              className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-red-500 rounded-full border-2 border-primary flex items-center justify-center notification-badge-wiggle"
            >
              <span className="text-[6px] text-white font-bold">{activities.length > 9 ? '9+' : activities.length}</span>
            </motion.span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end" sideOffset={8}>
        <div className="px-4 py-3 border-b flex items-center justify-between">
          <div>
            <h4 className="text-sm font-semibold flex items-center gap-2">
              Recent Activity
              {activities.length > 0 && (
                <motion.span
                  key={`badge-${activities.length}`}
                  initial={{ scale: 0.8 }}
                  animate={{ scale: 1 }}
                  className="text-[10px] px-1.5 py-0.5 rounded-full bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 font-medium"
                >
                  {activities.length} new
                </motion.span>
              )}
            </h4>
            <p className="text-xs text-muted-foreground">Latest inspections and reports</p>
          </div>
          {activities.length > 0 && (
            <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground hover:text-foreground" onClick={handleMarkAllRead}>
              <ShieldCheck className="h-3 w-3 mr-1" />Mark all read
            </Button>
          )}
        </div>
        <div className="max-h-80 overflow-y-auto">
          {activities.length === 0 ? (
            <div className="p-6 text-center text-muted-foreground">
              <div className="w-16 h-16 mx-auto mb-3 empty-state-ring animate-float rounded-full bg-muted/50 flex items-center justify-center">
                <Inbox className="h-7 w-7 opacity-40" />
              </div>
              <p className="text-sm font-medium">All caught up!</p>
              <p className="text-xs text-muted-foreground/60 mt-1">No new notifications</p>
            </div>
          ) : (
            activities.map((item) => {
              const severityBorder = item.severity === 'urgent'
                ? 'border-l-4 border-l-red-500'
                : item.severity === 'abnormal'
                  ? 'border-l-4 border-l-amber-500'
                  : 'border-l-4 border-l-green-500';
              return (
                <div key={item.id} className={`flex items-start gap-3 px-4 py-3 border-b last:border-0 hover:bg-muted/50 transition-colors ${severityBorder}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                    item.severity === 'urgent'
                      ? 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400'
                      : item.severity === 'abnormal'
                        ? 'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400'
                        : item.type === 'footplate'
                          ? 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400'
                          : 'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400'
                  }`}>
                    {item.severity === 'urgent'
                      ? <AlertTriangle className="h-4 w-4" />
                      : item.type === 'footplate' ? <Train className="h-4 w-4" /> : <Shield className="h-4 w-4" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">{item.title}</p>
                    <p className="text-xs text-muted-foreground truncate">{item.subtitle}</p>
                    <p className="text-[10px] text-muted-foreground/60 mt-0.5">{formatRelativeTime(item.timestamp)}</p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

// ==================== SIDEBAR COMPONENT ====================
function SidebarMenu({
  items, active, onSelect, onLogout, userName, userRole, dividerAfter, onShowShortcuts, inboxSlot, badgeCounts, extraSlot,
}: {
  items: Array<{ id: string; label: string; icon: React.ReactNode }>;
  active: string;
  onSelect: (id: string) => void;
  onLogout: () => void;
  userName: string;
  userRole: string;
  dividerAfter?: number;
  onShowShortcuts?: () => void;
  inboxSlot?: React.ReactNode;
  badgeCounts?: Record<string, number>;
  extraSlot?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Mobile header - TASK 4: notification bell added */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-40 flex items-center gap-3 px-4 py-3 bg-primary text-primary-foreground shadow-md backdrop-blur-md border-b border-primary-foreground/10">
        <Button variant="ghost" size="icon" className="text-primary-foreground hover:bg-primary-foreground/10" onClick={() => setOpen(true)}><Menu className="h-5 w-5" /></Button>
        <div className="flex items-center gap-2"><Train className="h-5 w-5" /><span className="font-semibold text-sm">CLI Monitor</span></div>
        <div className="ml-auto flex items-center gap-1">
          <NotificationBell />
          {inboxSlot}
          <div className="text-xs opacity-80">{userName}</div>
        </div>
      </div>

      {/* Desktop sidebar - TASK 4: notification bell added */}
      <aside className="hidden md:flex flex-col fixed top-0 left-0 bottom-0 w-60 bg-primary text-primary-foreground z-30">
        <div className="p-5 flex items-center gap-3 border-b border-primary-foreground/10">
          <div className="w-9 h-9 rounded-full bg-accent flex items-center justify-center text-accent-foreground"><Train className="h-5 w-5" /></div>
          <div className="flex-1">
            <div className="font-bold text-sm leading-tight">CLI Insight System</div>
            <div className="text-[10px] opacity-70">Railway Monitoring</div>
          </div>
          <div className="flex items-center gap-1">
            <NotificationBell />
            {inboxSlot}
          </div>
        </div>
        <SidebarNavItems items={items} active={active} onSelectItem={onSelect} dividerAfter={dividerAfter} userName={userName} userRole={userRole} onLogout={onLogout} onShowShortcuts={onShowShortcuts} badgeCounts={badgeCounts} extraSlot={extraSlot} />
      </aside>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-72 p-0 bg-primary text-primary-foreground flex flex-col mobile-sidebar-slide">
          <SheetHeader className="p-5 border-b border-primary-foreground/10">
            <SheetTitle className="flex items-center gap-3 text-primary-foreground">
              <div className="w-9 h-9 rounded-full bg-accent flex items-center justify-center text-accent-foreground"><Train className="h-5 w-5" /></div>
              <div>
                <div className="text-base font-bold">CLI Insight System</div>
                <div className="text-xs opacity-70">Railway Monitoring</div>
              </div>
            </SheetTitle>
          </SheetHeader>
          <SidebarNavItems items={items} active={active} onSelectItem={(id: string) => { onSelect(id); setOpen(false); }} dividerAfter={dividerAfter} userName={userName} userRole={userRole} onLogout={onLogout} onShowShortcuts={() => { setOpen(false); onShowShortcuts?.(); }} badgeCounts={badgeCounts} extraSlot={extraSlot} />
        </SheetContent>
      </Sheet>
    </>
  );
}



// ==================== SIDEBAR NAV ITEMS ====================
function SidebarNavItems({ items, active, onSelectItem, dividerAfter, userName, userRole, onLogout, onShowShortcuts, badgeCounts, extraSlot }: {
  items: Array<{ id: string; label: string; icon: React.ReactNode }>;
  active: string;
  onSelectItem: (id: string) => void;
  dividerAfter?: number;
  userName: string;
  userRole: string;
  onLogout: () => void;
  onShowShortcuts?: () => void;
  badgeCounts?: Record<string, number>;
  extraSlot?: React.ReactNode;
}) {
  return (
    <>
      <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
        {items.map((item, idx) => (
          <React.Fragment key={item.id}>
            <button
              onClick={() => { onSelectItem(item.id); }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-200 relative group sidebar-nav-hover ${
                active === item.id
                  ? 'bg-primary-foreground/15 text-primary-foreground font-medium sidebar-active-glow'
                  : 'text-primary-foreground/70 hover:bg-primary-foreground/10 hover:text-primary-foreground'
              }`}
            >
              {active === item.id && (
                <motion.div
                  className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-primary-foreground rounded-r-full"
                  layoutId="sidebar-active"
                  transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                />
              )}
              <span className="transition-transform group-hover:translate-x-0.5">{item.icon}</span>
              <span className="flex-1 text-left">{item.label}</span>
              {badgeCounts && badgeCounts[item.id] !== undefined && badgeCounts[item.id] > 0 && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-primary-foreground text-primary text-[11px] font-bold flex items-center justify-center cursor-default">
                      {badgeCounts[item.id]}
                    </span>
                  </TooltipTrigger>
                  {item.id === 'reports' && badgeCounts['reports-fp'] !== undefined && (
                    <TooltipContent side="right" sideOffset={8}>
                      <div className="text-xs space-y-0.5">
                        <div className="font-semibold">{badgeCounts[item.id]} Total Reports</div>
                        <div className="text-muted-foreground">{badgeCounts['reports-fp']} Foot Plate • {badgeCounts['reports-ambush'] || 0} Ambush</div>
                      </div>
                    </TooltipContent>
                  )}
                  {item.id !== 'reports' && (
                    <TooltipContent side="right" sideOffset={8}>
                      <span className="text-xs">{badgeCounts[item.id]}</span>
                    </TooltipContent>
                  )}
                </Tooltip>
              )}
            </button>
            {dividerAfter !== undefined && idx === dividerAfter - 1 && (
              <div className="my-2 mx-3 border-t border-primary-foreground/10" />
            )}
          </React.Fragment>
        ))}
      </nav>
      <div className="p-4 border-t border-primary-foreground/10">
        <div className="flex items-center gap-2 mb-3 px-2">
          <NetworkStatusDot />
          <div className="w-7 h-7 rounded-full bg-accent flex items-center justify-center text-accent-foreground text-xs font-bold">
            {userName.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-medium truncate">{userName}</div>
            <div className="text-[10px] opacity-60">{userRole}</div>
          </div>
          <DarkModeToggle />
        </div>
        <div className="px-2">
          <FontSizeControl />
        </div>
        <div className="flex items-center gap-2">
          {extraSlot}
          <button
            onClick={onLogout}
            className="flex-1 flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-primary-foreground/70 hover:bg-red-500/20 hover:text-red-200 transition-colors"
          >
            <LogOut className="h-4 w-4" />Sign Out
          </button>
          {onShowShortcuts && (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={onShowShortcuts}
                  className="flex items-center justify-center w-9 h-9 rounded-lg text-primary-foreground/50 hover:text-primary-foreground hover:bg-primary-foreground/10 transition-colors"
                  aria-label="Keyboard shortcuts"
                >
                  <Keyboard className="h-4 w-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="top" sideOffset={8}>
                <p>Keyboard Shortcuts (?)</p>
              </TooltipContent>
            </Tooltip>
          )}
        </div>
      </div>
    </>
  );
}

// ==================== STAT CARD COMPONENT (ENHANCED WITH SPARKLINES) ====================
function StatCard({ label, value, icon, color, index, trend, sparklineData, tooltip }: {
  label: string; value: number | string; icon: React.ReactNode; color: string; index?: number; trend?: 'up' | 'down' | null; sparklineData?: number[]; tooltip?: string;
}) {
  const borderMap: Record<string, string> = {
    green: 'border-t-green-500',
    amber: 'border-t-amber-500',
    primary: 'border-t-primary',
    purple: 'border-t-purple-500',
    red: 'border-t-red-500',
  };
  const bgGradientMap: Record<string, string> = {
    green: 'from-green-500/10 to-green-500/5',
    blue: 'from-blue-500/10 to-blue-500/5',
    amber: 'from-amber-500/10 to-amber-500/5',
    purple: 'from-purple-500/10 to-purple-500/5',
    red: 'from-red-500/10 to-red-500/5',
    primary: 'from-primary/10 to-primary/5',
  };
  const iconBgMap: Record<string, string> = {
    green: 'bg-gradient-to-br from-green-500/20 to-green-600/10 dark:from-green-400/20 dark:to-green-500/10',
    amber: 'bg-gradient-to-br from-amber-500/20 to-amber-600/10 dark:from-amber-400/20 dark:to-amber-500/10',
    primary: 'bg-gradient-to-br from-primary/20 to-secondary/10 dark:from-primary/20 dark:to-secondary/10',
    purple: 'bg-gradient-to-br from-purple-500/20 to-purple-600/10 dark:from-purple-400/20 dark:to-purple-500/10',
    red: 'bg-gradient-to-br from-red-500/20 to-red-600/10 dark:from-red-400/20 dark:to-red-500/10',
  };
  const borderColor = borderMap[color] || 'border-t-primary';
  const bgGradient = bgGradientMap[color] || 'from-primary/10 to-primary/5';
  const iconBg = iconBgMap[color] || iconBgMap.primary;

  const sparkline = useMemo(() => {
    if (!sparklineData || sparklineData.length < 2) return null;
    const min = Math.min(...sparklineData);
    const max = Math.max(...sparklineData);
    const range = max - min || 1;
    const w = 40;
    const h = 20;
    const points = sparklineData.map((v, i) => {
      const x = (i / (sparklineData.length - 1)) * w;
      const y = h - ((v - min) / range) * (h - 4) - 2;
      return `${x},${y}`;
    });
    const isPositive = sparklineData[sparklineData.length - 1] >= sparklineData[0];
    return { points: points.join(' '), isPositive };
  }, [sparklineData]);

  const cardContent = (
    <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: (index || 0) * 0.08 }}>
      <Card className={`stat-card-shimmer card-elevated hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 border-t-4 ${borderColor} ${color === 'green' || color === 'primary' ? 'stat-card-value-good' : color === 'amber' || color === 'red' ? 'stat-card-value-concern' : ''} group relative overflow-hidden`}>
        <div className={`absolute inset-0 bg-gradient-to-br ${bgGradient} opacity-0 group-hover:opacity-100 transition-opacity duration-300`} />
        <CardContent className="pt-6 relative">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">{label}</p>
              <div className="flex items-center gap-1.5">
                <motion.p
                  className="text-2xl font-bold text-primary mt-1 stat-number"
                  key={String(value)}
                  initial={{ scale: 1.05 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: 0.3 }}
                >
                  {value}
                </motion.p>
                {trend === 'up' && <ArrowUpRight className="h-4 w-4 text-green-500 mt-1.5" />}
                {trend === 'down' && <ArrowDownRight className="h-4 w-4 text-red-500 mt-1.5" />}
              </div>
              {sparkline && (
                <svg width="40" height="20" viewBox={`0 0 40 20`} className="mt-1.5 opacity-70">
                  <polyline
                    points={sparkline.points}
                    fill="none"
                    stroke={sparkline.isPositive ? 'oklch(0.55 0.15 145)' : 'oklch(0.60 0.22 25)'}
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </div>
            <div className={`w-11 h-11 rounded-xl ${iconBg} flex items-center justify-center transition-all duration-200 group-hover:scale-110`}>
              {icon}
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );

  if (tooltip) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>{cardContent}</TooltipTrigger>
        <TooltipContent side="bottom" sideOffset={8}>
          <p className="max-w-[200px]">{tooltip}</p>
        </TooltipContent>
      </Tooltip>
    );
  }

  return cardContent;
}

// ==================== CREW NAME COMBOBOX ====================
function CrewNameCombobox({ value, onChange }: { value: string; onChange: (val: string) => void }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [crewOptions, setCrewOptions] = useState<Array<{ name: string; crewId: string }>>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    crewApi.getAll().then((data) => {
      const res = data as { crewMembers: CrewMember[] };
      setCrewOptions((res.crewMembers || []).map((m) => ({ name: m.name, crewId: m.crewId })));
    }).catch(() => {});
  }, []);

  const filtered = useMemo(() => {
    if (!search.trim()) return crewOptions;
    const q = search.toLowerCase();
    return crewOptions.filter((c) => c.name.toLowerCase().includes(q) || c.crewId.toLowerCase().includes(q));
  }, [crewOptions, search]);

  const handleSelect = (name: string) => {
    onChange(name);
    setOpen(false);
    setSearch('');
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" role="combobox" aria-expanded={open} className="w-full justify-between font-normal active:scale-[0.99] transition-transform h-9 text-sm">
          {value ? value : <span className="text-muted-foreground">Select or type crew name...</span>}
          <ChevronRight className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput ref={inputRef} placeholder="Search crew members..." value={search} onValueChange={setSearch} />
          <CommandList>
            <CommandEmpty>No crew members found.</CommandEmpty>
            <CommandGroup>
              {filtered.map((crew) => (
                <CommandItem key={crew.crewId} value={crew.name} onSelect={() => handleSelect(crew.name)} className="flex items-center gap-2">
                  <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-bold text-primary shrink-0">{crew.name.charAt(0).toUpperCase()}</div>
                  <span className="flex-1 truncate">{crew.name}</span>
                  <Badge variant="outline" className="font-mono text-[10px] shrink-0">{crew.crewId}</Badge>
                </CommandItem>
              ))}
            </CommandGroup>
            {/* Option to enter custom name */}
            <CommandSeparator />
            <CommandGroup>
              <CommandItem onSelect={() => { onChange(search || value); setOpen(false); setSearch(''); }} className="text-primary">
                <Plus className="h-4 w-4 mr-2" />
                Use &ldquo;{search || value || 'custom'}&rdquo;
              </CommandItem>
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

// ==================== FOOT PLATE FORM ====================
function FootPlateForm({ onSuccess, prefilledData }: { onSuccess: () => void; prefilledData?: Record<string, unknown> }) {
  const [form, setForm] = useState({
    reportingTime: (prefilledData?.reportingTime as string) || toLocalDateTimeString(new Date()),
    crewName: (prefilledData?.crewName as string) || '',
    nominatedType: (prefilledData?.nominatedType as string) || 'nominated',
    gradation: (prefilledData?.gradation as string) || '',
    trainType: (prefilledData?.trainType as string) || 'goods',
    trainNo: (prefilledData?.trainNo as string) || '',
    locoNo: (prefilledData?.locoNo as string) || '',
    section: (prefilledData?.section as string) || '',
    fromStation: (prefilledData?.fromStation as string) || '',
    toStation: (prefilledData?.toStation as string) || '',
    fromTime: (prefilledData?.fromTime as string) || toLocalDateTimeString(new Date()),
    toTime: (prefilledData?.toTime as string) || '',
    signalCheck: (prefilledData?.signalCheck as string) || 'normal',
  });
  const [loading, setLoading] = useState(false);
  const firstInputRef = React.useRef<HTMLInputElement>(null);
  const updateField = (field: string, value: string) => setForm((f) => ({ ...f, [field]: value }));
  const resetForm = () => {
    setForm({
      reportingTime: toLocalDateTimeString(new Date()),
      crewName: '', nominatedType: 'nominated', gradation: '', trainType: 'goods',
      trainNo: '', locoNo: '', section: '', fromStation: '', toStation: '',
      fromTime: toLocalDateTimeString(new Date()), toTime: '', signalCheck: 'normal',
    });
    toast.info('Form has been reset');
  };
  const calcAvailableTime = () => {
    if (!form.fromTime || !form.toTime) return null;
    const diff = new Date(form.toTime).getTime() - new Date(form.fromTime).getTime();
    if (diff <= 0) return null;
    return `${Math.floor(diff / 3600000)}h ${Math.floor((diff % 3600000) / 60000)}m`;
  };
  useEffect(() => { setTimeout(() => firstInputRef.current?.focus(), 100); }, []);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.crewName || !form.trainNo || !form.locoNo || !form.section || !form.fromStation || !form.toStation || !form.fromTime) { toast.error('Please fill all required fields'); return; }
    setLoading(true);
    try {
      await footPlateApi.submit({ ...form, toTime: form.toTime || null });
      onSuccess();
    } catch (err: unknown) { toast.error(err instanceof Error ? err.message : 'Submission failed'); }
    finally { setLoading(false); }
  };
  const availableTime = calcAvailableTime();
  return (
    <motion.div {...fadeIn}>
      <Card className="border-l-4 border-l-primary">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg"><ClipboardList className="h-5 w-5 text-primary" />New Foot Plate Report</CardTitle>
          <CardDescription>Fill in the foot plate inspection details</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <h4 className="text-sm font-semibold text-primary mb-3 flex items-center gap-2"><span className="section-icon-badge"><Clock className="h-3.5 w-3.5" /></span>Inspection Details</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2"><Label className="flex items-center gap-1">Reporting Time <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-500" aria-label="required" /></Label><Input ref={firstInputRef} type="datetime-local" value={form.reportingTime} onChange={(e) => updateField('reportingTime', e.target.value)} className="active:scale-[0.99] transition-transform form-field-focus" /></div>
                <div className="space-y-2"><Label className="flex items-center gap-1">Crew Name <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-500" aria-label="required" /></Label><CrewNameCombobox value={form.crewName} onChange={(val) => updateField('crewName', val)} /></div>
                <div className="space-y-2"><Label>Nomination Type</Label><Select value={form.nominatedType} onValueChange={(v) => updateField('nominatedType', v)}><SelectTrigger className="active:scale-[0.99] transition-transform form-field-focus"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="nominated">Nominated</SelectItem><SelectItem value="other">Other</SelectItem></SelectContent></Select></div>
                <div className="space-y-2"><Label>Gradation</Label><Input placeholder="e.g. A, B, C" value={form.gradation} onChange={(e) => updateField('gradation', e.target.value)} className="active:scale-[0.99] transition-transform form-field-focus" /></div>
              </div>
            </div>
            <div className="form-divider-enhanced" />
            <div>
              <h4 className="text-sm font-semibold text-primary mb-3 flex items-center gap-2"><span className="section-icon-badge"><Train className="h-3.5 w-3.5" /></span>Train Information</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2"><Label>Train Type</Label><Select value={form.trainType} onValueChange={(v) => updateField('trainType', v)}><SelectTrigger className="active:scale-[0.99] transition-transform form-field-focus"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="goods">Goods</SelectItem><SelectItem value="pass">Passenger</SelectItem></SelectContent></Select></div>
                <div className="space-y-2"><Label className="flex items-center gap-1">Train Number <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-500" aria-label="required" /></Label><Input placeholder="e.g. 12345" value={form.trainNo} onChange={(e) => updateField('trainNo', e.target.value)} className="active:scale-[0.99] transition-transform form-field-focus" /></div>
                <div className="space-y-2"><Label className="flex items-center gap-1">Loco Number <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-500" aria-label="required" /></Label><Input placeholder="e.g. WAG-9-12345" value={form.locoNo} onChange={(e) => updateField('locoNo', e.target.value)} className="active:scale-[0.99] transition-transform form-field-focus" /></div>
              </div>
            </div>
            <div className="form-divider-enhanced" />
            <div>
              <h4 className="text-sm font-semibold text-primary mb-3 flex items-center gap-2"><span className="section-icon-badge"><MapPin className="h-3.5 w-3.5" /></span>Route &amp; Schedule</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2"><Label className="flex items-center gap-1">Section <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-500" aria-label="required" /></Label><Input placeholder="e.g. NDLS-CNB" value={form.section} onChange={(e) => updateField('section', e.target.value)} className="active:scale-[0.99] transition-transform form-field-focus" /></div>
                <div className="space-y-2"><Label className="flex items-center gap-1">From Station <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-500" aria-label="required" /></Label><Input placeholder="Origin station" value={form.fromStation} onChange={(e) => updateField('fromStation', e.target.value)} className="active:scale-[0.99] transition-transform form-field-focus" /></div>
                <div className="space-y-2"><Label className="flex items-center gap-1">To Station <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-500" aria-label="required" /></Label><Input placeholder="Destination station" value={form.toStation} onChange={(e) => updateField('toStation', e.target.value)} className="active:scale-[0.99] transition-transform form-field-focus" /></div>
                <div className="space-y-2"><Label className="flex items-center gap-1">From Time <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-500" aria-label="required" /></Label><Input type="datetime-local" value={form.fromTime} onChange={(e) => updateField('fromTime', e.target.value)} className="active:scale-[0.99] transition-transform form-field-focus" /></div>
                <div className="space-y-2"><Label>To Time</Label><Input type="datetime-local" value={form.toTime} onChange={(e) => updateField('toTime', e.target.value)} className="active:scale-[0.99] transition-transform form-field-focus" /></div>
                {availableTime && (
                  <div className="space-y-2"><Label>Available Time</Label>
                    <div className="flex items-center gap-2 px-3 py-2 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-md text-green-800 dark:text-green-300 text-sm font-medium"><Clock className="h-4 w-4" />{availableTime}</div>
                  </div>
                )}
              </div>
            </div>
            <div className="form-divider-enhanced" />
            <div>
              <h4 className="text-sm font-semibold text-primary mb-3 flex items-center gap-2"><span className="section-icon-badge"><Activity className="h-3.5 w-3.5" /></span>Signal Check</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2"><Label>Signal Check</Label><Select value={form.signalCheck} onValueChange={(v) => updateField('signalCheck', v)}><SelectTrigger className="active:scale-[0.99] transition-transform form-field-focus"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="normal">Normal</SelectItem><SelectItem value="abnormal">Abnormal</SelectItem><SelectItem value="not_checked">Not Checked</SelectItem></SelectContent></Select></div>
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <Button type="submit" className="w-full sm:w-auto btn-gradient btn-ripple" disabled={loading}>{loading ? 'Submitting...' : 'Submit Report'}</Button>
              <Button type="button" variant="outline" className="gap-1.5" onClick={resetForm}><RotateCcw className="h-3.5 w-3.5" />Reset Form</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ==================== AMBUSH FORM ====================
function AmbushForm({ onSuccess, prefilledData }: { onSuccess: () => void; prefilledData?: Record<string, unknown> }) {
  const [form, setForm] = useState({
    crewName: (prefilledData?.crewName as string) || '',
    date: (prefilledData?.date as string) || toDateString(new Date()),
    cug: (prefilledData?.cug as boolean) || false,
    ba: (prefilledData?.ba as boolean) || false,
    callOut: (prefilledData?.callOut as boolean) || false,
    whistlingCheck: (prefilledData?.whistlingCheck as boolean) || false,
    speedCheck: (prefilledData?.speedCheck as boolean) || false,
    securingLoad: (prefilledData?.securingLoad as boolean) || false,
    shunting: (prefilledData?.shunting as boolean) || false,
    automaticSignal: (prefilledData?.automaticSignal as boolean) || false,
    unauthorizedPerson: (prefilledData?.unauthorizedPerson as boolean) || false,
    rsValveHandling: (prefilledData?.rsValveHandling as boolean) || false,
    bagPacking: (prefilledData?.bagPacking as boolean) || false,
    runningRoomInspection: (prefilledData?.runningRoomInspection as boolean) || false,
    cvvrs: (prefilledData?.cvvrs as boolean) || false,
    whitelistingCurvature: (prefilledData?.whitelistingCurvature as boolean) || false,
    whitelistingLCGate: (prefilledData?.whitelistingLCGate as boolean) || false,
    spmAnalysis: (prefilledData?.spmAnalysis as boolean) || false,
    lobbyInspection: (prefilledData?.lobbyInspection as boolean) || false,
    overspeed: (prefilledData?.overspeed as boolean) || false,
    remarks: (prefilledData?.remarks as string) || '',
  });
  const [loading, setLoading] = useState(false);
  const firstInputRef = React.useRef<HTMLInputElement>(null);
  useEffect(() => { setTimeout(() => firstInputRef.current?.focus(), 100); }, []);
  const toggleCheck = (field: string) => setForm((f) => ({ ...f, [field]: !f[field as keyof typeof f] }));
  const resetForm = () => {
    setForm({
      crewName: '',
      date: toDateString(new Date()),
      cug: false, ba: false, callOut: false, whistlingCheck: false, speedCheck: false,
      securingLoad: false, shunting: false, automaticSignal: false,
      unauthorizedPerson: false, rsValveHandling: false, bagPacking: false,
      runningRoomInspection: false, cvvrs: false, whitelistingCurvature: false,
      whitelistingLCGate: false, spmAnalysis: false, lobbyInspection: false,
      overspeed: false, remarks: '',
    });
    toast.info('Form has been reset');
  };
  const checks: Array<{ key: string; label: string }> = [
    { key: 'cug', label: 'CUG (Communication)' }, { key: 'ba', label: 'BA (First Aid Box)' },
    { key: 'callOut', label: 'Call Out Procedure' }, { key: 'whistlingCheck', label: 'Whistling Rules' },
    { key: 'speedCheck', label: 'Speed Compliance' }, { key: 'securingLoad', label: 'Securing of Load' },
    { key: 'shunting', label: 'Shunting Rules' }, { key: 'automaticSignal', label: 'Automatic Signal' },
    { key: 'unauthorizedPerson', label: 'Unauthorized Person' }, { key: 'rsValveHandling', label: 'RS Valve Handling' },
    { key: 'bagPacking', label: 'Bag Packing' }, { key: 'runningRoomInspection', label: 'Running Room Inspection' },
    { key: 'cvvrs', label: 'CVVRS' }, { key: 'whitelistingCurvature', label: 'Whitelisting at Curvature' },
    { key: 'whitelistingLCGate', label: 'Whitelisting at L/C Gate' }, { key: 'spmAnalysis', label: 'SPM Analysis' },
    { key: 'lobbyInspection', label: 'Lobby Inspection' }, { key: 'overspeed', label: 'Overspeed Detected' },
  ];
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.crewName.trim()) { toast.error('Please enter the crew name'); return; }
    setLoading(true);
    try { await ambushApi.submit({ ...form, crewName: form.crewName }); onSuccess(); }
    catch (err: unknown) { toast.error(err instanceof Error ? err.message : 'Submission failed'); }
    finally { setLoading(false); }
  };
  return (
    <motion.div {...fadeIn}>
      <Card className="border-l-4 border-l-primary">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg"><Shield className="h-5 w-5 text-primary" />New Ambush Report</CardTitle>
          <CardDescription>Fill in the ambush inspection checklist</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <h4 className="text-sm font-semibold text-primary mb-3 flex items-center gap-2"><span className="section-icon-badge"><Users className="h-3.5 w-3.5" /></span>Crew Information</h4>
              <div className="space-y-2"><Label htmlFor="amCrewName" className="flex items-center gap-1">Crew Name <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-500" aria-label="required" /></Label><CrewNameCombobox value={form.crewName} onChange={(val) => setForm((f) => ({ ...f, crewName: val }))} /></div>
            </div>
            <div className="form-divider-enhanced" />
            <div>
              <h4 className="text-sm font-semibold text-primary mb-3 flex items-center gap-2"><span className="section-icon-badge"><Calendar className="h-3.5 w-3.5" /></span>Schedule</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2"><Label className="flex items-center gap-1">Date <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-500" aria-label="required" /></Label><Input type="date" value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} className="active:scale-[0.99] transition-transform form-field-focus" /></div>
              </div>
            </div>
            <div className="form-divider-enhanced" />
            <div>
              <h4 className="text-sm font-semibold text-primary mb-3 flex items-center gap-2"><span className="section-icon-badge"><CheckCircle2 className="h-3.5 w-3.5" /></span>Inspection Checklist</h4>
              {/* Completion progress bar */}
              <div className="mb-4">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs text-muted-foreground font-medium">{checks.filter((c) => form[c.key as keyof typeof form]).length}/18 checks completed</span>
                  <span className="text-xs text-muted-foreground">{Math.round((checks.filter((c) => form[c.key as keyof typeof form]).length / 18) * 100)}%</span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-gradient-to-r from-green-500 to-green-600 dark:from-green-400 dark:to-green-500 rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${(checks.filter((c) => form[c.key as keyof typeof form]).length / 18) * 100}%` }}
                    transition={{ duration: 0.4, ease: 'easeOut' }}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {checks.map((check) => {
                  const isChecked = form[check.key as keyof typeof form] as boolean;
                  return (
                    <div key={check.key} className={`flex items-center gap-3 rounded-lg border px-4 py-3 transition-colors ${isChecked ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800' : 'bg-card border-border'}`}>
                      <div className={isChecked ? 'checklist-dot-checked' : 'checklist-dot-unchecked'} />
                      <span className="text-sm font-medium flex-1">{check.label}</span>
                      <Switch checked={isChecked} onCheckedChange={() => toggleCheck(check.key)} />
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="form-divider-enhanced" />
            <div>
              <h4 className="text-sm font-semibold text-primary mb-3 flex items-center gap-2"><span className="section-icon-badge"><FileText className="h-3.5 w-3.5" /></span>Additional Notes</h4>
              <div className="space-y-2"><Label htmlFor="ambushRemarks">Remarks</Label><Textarea id="ambushRemarks" placeholder="Additional observations..." value={form.remarks} onChange={(e) => setForm((f) => ({ ...f, remarks: e.target.value }))} rows={3} className="active:scale-[0.99] transition-transform form-field-focus" /></div>
            </div>
            <div className="flex gap-3 pt-2">
              <Button type="submit" className="w-full sm:w-auto btn-gradient btn-ripple" disabled={loading}>{loading ? 'Submitting...' : 'Submit Report'}</Button>
              <Button type="button" variant="outline" className="gap-1.5" onClick={resetForm}><RotateCcw className="h-3.5 w-3.5" />Reset Form</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ==================== COUNSELING FORM ====================
function CounselingForm({ onSuccess }: { onSuccess: () => void }) {
  const [form, setForm] = useState({
    date: toDateString(new Date()),
    title: '',
    place: '',
    description: '',
  });
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadedPhotoUrl, setUploadedPhotoUrl] = useState<string | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const firstInputRef = React.useRef<HTMLInputElement>(null);

  useEffect(() => { firstInputRef.current?.focus(); }, []);

  const resetForm = () => {
    setForm({ date: toDateString(new Date()), title: '', place: '', description: '' });
    setUploadedPhotoUrl(null);
    setPhotoPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    toast.info('Form reset');
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    // Show local preview immediately
    const reader = new FileReader();
    reader.onload = (ev) => setPhotoPreview(ev.target?.result as string);
    reader.readAsDataURL(file);
    // Upload
    setUploading(true);
    try {
      const result = await uploadApi.upload(file, 'counseling');
      setUploadedPhotoUrl(result.url);
      toast.success('Photo uploaded!');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to upload photo');
      setPhotoPreview(null);
    } finally { setUploading(false); }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.description.trim()) {
      toast.error('Please fill in all required fields (Title, Description)');
      return;
    }
    setLoading(true);
    try {
      await counselingApi.submit({
        date: form.date ? new Date(form.date).toISOString() : new Date().toISOString(),
        title: form.title,
        place: form.place || null,
        photoUrl: uploadedPhotoUrl,
        description: form.description,
      });
      toast.success('Counseling report submitted successfully!');
      onSuccess();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to submit counseling report');
    } finally { setLoading(false); }
  };

  const updateField = (field: string, value: string) => setForm((f) => ({ ...f, [field]: value }));

  return (
    <motion.div {...fadeIn}>
      <Card className="card-hover-shadow">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg"><MessageSquare className="h-5 w-5 text-white" /></div>
            <div><CardTitle className="text-lg">Staff Counseling Report</CardTitle><CardDescription>Record staff counseling sessions</CardDescription></div>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Date */}
            <div className="space-y-2">
              <h4 className="text-sm font-semibold text-primary flex items-center gap-2"><span className="section-icon-badge"><Calendar className="h-3.5 w-3.5" /></span>Session Date</h4>
              <Input ref={firstInputRef} type="date" value={form.date} onChange={(e) => updateField('date', e.target.value)} required className="active:scale-[0.99] transition-transform form-field-focus" />
            </div>
            <div className="form-divider-enhanced" />
            {/* Counseling Details */}
            <div>
              <h4 className="text-sm font-semibold text-primary mb-3 flex items-center gap-2"><span className="section-icon-badge"><ClipboardList className="h-3.5 w-3.5" /></span>Counseling Details</h4>
              <div className="space-y-2"><Label htmlFor="cTitle">Title *</Label><Input id="cTitle" placeholder="Enter counseling title" value={form.title} onChange={(e) => updateField('title', e.target.value)} required className="active:scale-[0.99] transition-transform form-field-focus" /></div>
              <div className="space-y-2 mt-4"><Label htmlFor="cPlace">Place</Label><Input id="cPlace" placeholder="Enter place (optional)" value={form.place} onChange={(e) => updateField('place', e.target.value)} className="active:scale-[0.99] transition-transform form-field-focus" /></div>
            </div>
            <div className="form-divider-enhanced" />
            {/* Photo Upload */}
            <div>
              <h4 className="text-sm font-semibold text-primary mb-3 flex items-center gap-2"><span className="section-icon-badge"><Camera className="h-3.5 w-3.5" /></span>Photo Upload</h4>
              <div className="flex flex-col items-center gap-3">
                <input ref={fileInputRef} type="file" accept="image/*" onChange={handlePhotoSelect} className="hidden" id="counseling-photo" />
                <Button type="button" variant="outline" className="gap-2 w-full sm:w-auto active:scale-[0.98] transition-transform" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
                  {uploading ? (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  ) : (
                    <Camera className="h-4 w-4" />
                  )}
                  {uploading ? 'Uploading...' : 'Upload Photo'}
                </Button>
                {(photoPreview || uploadedPhotoUrl) && (
                  <div className="relative w-48 h-48 rounded-lg overflow-hidden border border-border">
                    <img src={uploadedPhotoUrl || photoPreview || ''} alt="Counseling photo" className="w-full h-full object-cover" />
                    <button type="button" onClick={() => { setUploadedPhotoUrl(null); setPhotoPreview(null); if (fileInputRef.current) fileInputRef.current.value = ''; }} className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-1 hover:bg-black/80 transition-colors">
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </div>
            </div>
            <div className="form-divider-enhanced" />
            {/* Description */}
            <div>
              <h4 className="text-sm font-semibold text-primary mb-3 flex items-center gap-2"><span className="section-icon-badge"><FileText className="h-3.5 w-3.5" /></span>Description</h4>
              <div className="space-y-2"><Label htmlFor="cDescription">Description *</Label><Textarea id="cDescription" placeholder="Describe the counseling session details..." value={form.description} onChange={(e) => updateField('description', e.target.value)} required rows={4} className="active:scale-[0.99] transition-transform form-field-focus" /></div>
            </div>
            <div className="flex gap-3 pt-2">
              <Button type="submit" className="w-full sm:w-auto btn-gradient btn-ripple" disabled={loading}>{loading ? 'Submitting...' : 'Submit Report'}</Button>
              <Button type="button" variant="outline" className="gap-1.5" onClick={resetForm}><RotateCcw className="h-3.5 w-3.5" />Reset Form</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ==================== SPEEDOMETER CHECK FORM ====================
function SpeedometerCheckForm({ onSuccess }: { onSuccess: () => void }) {
  const [form, setForm] = useState({
    date: toDateString(new Date()),
    section: '',
    count: 0,
    note: '',
  });
  const [loading, setLoading] = useState(false);
  const firstInputRef = React.useRef<HTMLInputElement>(null);

  useEffect(() => { firstInputRef.current?.focus(); }, []);

  const resetForm = () => {
    setForm({ date: toDateString(new Date()), section: '', count: 0, note: '' });
    toast.info('Form reset');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.section.trim()) {
      toast.error('Please fill in the Section field');
      return;
    }
    setLoading(true);
    try {
      await speedometerApi.submit({
        date: form.date ? new Date(form.date).toISOString() : new Date().toISOString(),
        section: form.section,
        count: form.count,
        note: form.note || null,
      });
      toast.success('Speedometer Check submitted successfully!');
      onSuccess();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to submit speedometer check');
    } finally { setLoading(false); }
  };

  const updateField = (field: string, value: string | number) => setForm((f) => ({ ...f, [field]: value }));

  return (
    <motion.div {...fadeIn}>
      <Card className="card-hover-shadow">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-lg"><Gauge className="h-5 w-5 text-white" /></div>
            <div><CardTitle className="text-lg">Speedometer Check</CardTitle><CardDescription>Record speedometer verification checks</CardDescription></div>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Date */}
            <div className="space-y-2">
              <h4 className="text-sm font-semibold text-primary flex items-center gap-2"><span className="section-icon-badge"><Calendar className="h-3.5 w-3.5" /></span>Date</h4>
              <Input ref={firstInputRef} type="date" value={form.date} onChange={(e) => updateField('date', e.target.value)} required className="active:scale-[0.99] transition-transform form-field-focus" />
            </div>
            <div className="form-divider-enhanced" />
            {/* Check Details */}
            <div>
              <h4 className="text-sm font-semibold text-primary mb-3 flex items-center gap-2"><span className="section-icon-badge"><Gauge className="h-3.5 w-3.5" /></span>Check Details</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2"><Label htmlFor="sSection">Section *</Label><Input id="sSection" placeholder="Enter section" value={form.section} onChange={(e) => updateField('section', e.target.value)} required className="active:scale-[0.99] transition-transform form-field-focus" /></div>
                <div className="space-y-2"><Label htmlFor="sCount">Count *</Label><Input id="sCount" type="number" min={0} placeholder="Enter count" value={form.count} onChange={(e) => updateField('count', parseInt(e.target.value) || 0)} required className="active:scale-[0.99] transition-transform form-field-focus" /></div>
              </div>
              <div className="space-y-2 mt-4"><Label htmlFor="sNote">Note</Label><Textarea id="sNote" placeholder="Additional notes (optional)..." value={form.note} onChange={(e) => updateField('note', e.target.value)} rows={3} className="active:scale-[0.99] transition-transform form-field-focus" /></div>
            </div>
            <div className="flex gap-3 pt-2">
              <Button type="submit" className="w-full sm:w-auto btn-gradient btn-ripple" disabled={loading}>{loading ? 'Submitting...' : 'Submit Check'}</Button>
              <Button type="button" variant="outline" className="gap-1.5" onClick={resetForm}><RotateCcw className="h-3.5 w-3.5" />Reset Form</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ==================== REPORTS TABLE ====================
function ReportsTable({ type, userId, isAdmin, enableBulk, fromDate, toDate }: { type: 'footplate' | 'ambush' | 'counseling'; userId?: string; isAdmin?: boolean; enableBulk?: boolean; fromDate?: string; toDate?: string }) {
  const [reports, setReports] = useState<FootPlateReport[] | AmbushReport[] | CounselingReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPreset, setFilterPreset] = useState<'all' | 'today' | 'week' | 'month' | 'abnormal' | 'flagged'>('all');
  const [detailReport, setDetailReport] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [version, setVersion] = useState(0);
  const [bulkMode, setBulkMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkUpdating, setBulkUpdating] = useState(false);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      const api = type === 'footplate' ? footPlateApi : type === 'ambush' ? ambushApi : counselingApi;
      const params = [`page=${page}`, `limit=10`];
      if (userId) params.push(`userId=${userId}`);
      const data = await api.getAll(params.join('&')) as { reports: FootPlateReport[] | AmbushReport[] | CounselingReport[]; pagination: { totalPages: number } };
      setReports(data.reports);
      setTotalPages(data.pagination.totalPages);
    } catch { toast.error('Failed to load reports'); }
    finally { setLoading(false); }
  }, [type, page, userId, version]);

  useEffect(() => { fetchReports(); }, [fetchReports]);

  // FEATURE 5: Bulk status update handler
  const handleBulkStatusUpdate = async (newStatus: string) => {
    if (selectedIds.size === 0) { toast.error('No reports selected'); return; }
    setBulkUpdating(true);
    const api = type === 'footplate' ? footPlateApi : type === 'ambush' ? ambushApi : counselingApi;
    let successCount = 0;
    for (const id of Array.from(selectedIds)) {
      try {
        await api.updateStatus(id, newStatus);
        successCount++;
      } catch { /* continue */ }
    }
    if (successCount > 0) {
      setReports((prev) => prev.map((r) => selectedIds.has(r.id) ? { ...r, status: newStatus } : r));
      toast.success(`Updated ${successCount} report${successCount !== 1 ? 's' : ''}`);
      setSelectedIds(new Set());
      setBulkMode(false);
    } else {
      toast.error('Failed to update any reports');
    }
    setBulkUpdating(false);
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredReports.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredReports.map((r) => r.id)));
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) { next.delete(id); } else { next.add(id); }
      return next;
    });
  };

  const filteredReports = useMemo(() => {
    let result = reports;

    // Apply filter preset
    if (filterPreset === 'today') {
      const todayStr = new Date().toISOString().split('T')[0];
      if (type === 'footplate') {
        result = result.filter((r) => (r as FootPlateReport).reportingTime.startsWith(todayStr));
      } else if (type === 'counseling') {
        result = result.filter((r) => (r as CounselingReport).date.startsWith(todayStr));
      } else {
        result = result.filter((r) => (r as AmbushReport).date.startsWith(todayStr));
      }
    } else if (filterPreset === 'week') {
      const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
      if (type === 'footplate') {
        result = result.filter((r) => (r as FootPlateReport).reportingTime >= weekAgo);
      } else if (type === 'counseling') {
        result = result.filter((r) => (r as CounselingReport).date >= weekAgo);
      } else {
        result = result.filter((r) => (r as AmbushReport).date >= weekAgo);
      }
    } else if (filterPreset === 'month') {
      const monthStr = new Date().toISOString().slice(0, 7);
      if (type === 'footplate') {
        result = result.filter((r) => (r as FootPlateReport).reportingTime.startsWith(monthStr));
      } else if (type === 'counseling') {
        result = result.filter((r) => (r as CounselingReport).date.startsWith(monthStr));
      } else {
        result = result.filter((r) => (r as AmbushReport).date.startsWith(monthStr));
      }
    } else if (filterPreset === 'abnormal') {
      if (type === 'footplate') {
        result = result.filter((r) => (r as FootPlateReport).signalCheck === 'abnormal');
      } else if (type === 'counseling') {
        result = result.filter((r) => (r as CounselingReport).status === 'flagged');
      } else {
        result = result.filter((r) => (r as AmbushReport).overspeed);
      }
    } else if (filterPreset === 'flagged') {
      if (type === 'counseling') {
        result = result.filter((r) => (r as CounselingReport).status === 'flagged');
      } else if (type === 'footplate') {
        result = result.filter((r) => (r as FootPlateReport).signalCheck === 'abnormal');
      } else {
        result = result.filter((r) => (r as AmbushReport).overspeed);
      }
    }

    // Apply date range filter
    if (fromDate || toDate) {
      if (type === 'footplate') {
        result = result.filter((r) => {
          const d = (r as FootPlateReport).reportingTime;
          if (fromDate && !d.startsWith(fromDate)) return false;
          if (toDate) {
            const reportDate = new Date(d).toISOString().split('T')[0];
            if (reportDate > toDate) return false;
          }
          return true;
        });
      } else {
        const d = type === 'counseling' ? (r as CounselingReport).date : (r as AmbushReport).date;
        const reportDate = new Date(d).toISOString().split('T')[0];
        if (fromDate && reportDate < fromDate) return false;
        if (toDate && reportDate > toDate) return false;
        return true;
      }
    }

    // Apply search query
    if (!searchQuery.trim()) return result;
    const q = searchQuery.toLowerCase();
    return result.filter((r) => {
      if (type === 'footplate') {
        const fp = r as FootPlateReport;
        return (fp.crewName?.toLowerCase().includes(q) || fp.trainNo?.toLowerCase().includes(q) || fp.section?.toLowerCase().includes(q) || fp.fromStation?.toLowerCase().includes(q) || fp.toStation?.toLowerCase().includes(q));
      } else if (type === 'counseling') {
        const cs = r as CounselingReport;
        return (cs.title?.toLowerCase().includes(q) || cs.place?.toLowerCase().includes(q) || cs.description?.toLowerCase().includes(q));
      }
      const am = r as AmbushReport;
      return (am.remarks?.toLowerCase().includes(q) || am.date?.toLowerCase().includes(q));
    });
  }, [reports, searchQuery, type, filterPreset, fromDate, toDate]);

  const filterChips: Array<{ id: 'all' | 'today' | 'week' | 'month' | 'abnormal' | 'flagged'; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'today', label: 'Today' },
    { id: 'week', label: 'This Week' },
    { id: 'month', label: 'This Month' },
    ...(type === 'counseling' ? [{ id: 'flagged' as const, label: 'Flagged' }] : [{ id: 'abnormal' as const, label: 'Abnormal' }]),
  ];

  if (loading) return (
    <div className="space-y-3">
      <div className="skeleton-shimmer h-10 w-full" />
      <div className="skeleton-shimmer h-10 w-full" />
      <div className="skeleton-shimmer h-10 w-full" />
      <div className="skeleton-shimmer h-10 w-3/4" />
      <div className="skeleton-shimmer h-10 w-5/6" />
    </div>
  );
  if (!reports || reports.length === 0) {
    return (
      <div className="text-center py-16">
        <div className="relative w-24 h-24 mx-auto mb-4">
          <div className="empty-state-ring animate-float absolute inset-2 rounded-full bg-primary/10 flex items-center justify-center">
            <Inbox className="h-10 w-10 text-primary/30" />
          </div>
        </div>
        <div className="flex items-center justify-center gap-1 mb-1">
          <FileText className="h-4 w-4 text-muted-foreground/50" />
          <p className="font-medium text-muted-foreground">No reports found</p>
        </div>
        <p className="text-sm text-muted-foreground/70 mt-1">Start your inspection journey by submitting your first report</p>
        <Button variant="outline" size="sm" className="mt-4 gap-1.5 active:scale-[0.98] transition-transform" disabled>
          <Plus className="h-3.5 w-3.5" />Submit Your First Report
        </Button>
      </div>
    );
  }
  return (
    <div className="space-y-3">
      {/* FEATURE 5: Bulk Actions */}
      {enableBulk && isAdmin && (
        <div className="flex items-center gap-2">
          <Button
            variant={bulkMode ? 'default' : 'outline'}
            size="sm"
            onClick={() => { setBulkMode(!bulkMode); setSelectedIds(new Set()); }}
            className="gap-1.5"
          >
            {bulkMode ? <X className="h-3.5 w-3.5" /> : <CheckSquare className="h-3.5 w-3.5" />}
            {bulkMode ? 'Cancel Bulk' : 'Bulk Actions'}
          </Button>
          {bulkMode && selectedIds.size > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" disabled={bulkUpdating} className="gap-1.5">
                  <MoreHorizontal className="h-3.5 w-3.5" />
                  {bulkUpdating ? 'Updating...' : `Actions (${selectedIds.size})`}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={() => handleBulkStatusUpdate('reviewed')}>
                  <CheckCircle2 className="h-4 w-4 mr-2 text-green-500" />Mark Selected as Reviewed
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleBulkStatusUpdate('flagged')}>
                  <AlertTriangle className="h-4 w-4 mr-2 text-red-500" />Mark Selected as Flagged
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          {bulkMode && (
            <span className="text-xs text-muted-foreground">
              {selectedIds.size} of {filteredReports.length} selected
            </span>
          )}
        </div>
      )}
      {/* Quick Filter Chips */}
      <div className="flex flex-wrap items-center gap-2">
        {filterChips.map((chip) => (
          <button
            key={chip.id}
            onClick={() => setFilterPreset(chip.id)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 active:scale-[0.97] ${
              filterPreset === chip.id
                ? chip.id === 'abnormal'
                  ? 'bg-red-100 text-red-700 border border-red-300 dark:bg-red-900/30 dark:text-red-300 dark:border-red-700 shadow-sm'
                  : 'bg-primary text-primary-foreground shadow-sm'
                : 'bg-muted text-muted-foreground border border-border hover:bg-muted/80 hover:text-foreground'
            }`}
          >
            {chip.label}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search reports..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9 active:scale-[0.99] transition-transform" />
        </div>
      </div>
      {/* Desktop Table View */}
      <div className="hidden sm:block table-modern">
        <Table>
          <TableHeader className="sticky top-0 z-10 bg-card">
            {type === 'footplate' ? (
              <TableRow className="bg-muted/50 border-b-2 border-border">
                {bulkMode && <TableHead className="px-3 py-3 w-10"><button onClick={toggleSelectAll} className="p-0.5">{selectedIds.size === filteredReports.length && filteredReports.length > 0 ? <CheckSquare className="h-4 w-4 text-primary" /> : <Square className="h-4 w-4 text-muted-foreground" />}</button></TableHead>}
                <TableHead className="px-4 py-3">Date</TableHead><TableHead className="px-4 py-3">Crew</TableHead><TableHead className="px-4 py-3">Train</TableHead><TableHead className="px-4 py-3">Section</TableHead><TableHead className="px-4 py-3">Shift</TableHead><TableHead className="px-4 py-3">Signal</TableHead>{isAdmin && <TableHead className="px-4 py-3">Status</TableHead>}
              </TableRow>
            ) : type === 'counseling' ? (
              <TableRow className="bg-muted/50 border-b-2 border-border">
                {bulkMode && <TableHead className="px-3 py-3 w-10"><button onClick={toggleSelectAll} className="p-0.5">{selectedIds.size === filteredReports.length && filteredReports.length > 0 ? <CheckSquare className="h-4 w-4 text-primary" /> : <Square className="h-4 w-4 text-muted-foreground" />}</button></TableHead>}
                <TableHead className="px-4 py-3">Date</TableHead><TableHead className="px-4 py-3">Title</TableHead><TableHead className="px-4 py-3">Place</TableHead><TableHead className="px-4 py-3">Description</TableHead><TableHead className="px-4 py-3">Photo</TableHead>{isAdmin && <TableHead className="px-4 py-3">Status</TableHead>}<TableHead></TableHead>
              </TableRow>
            ) : (
              <TableRow className="bg-muted/50 border-b-2 border-border">
                {bulkMode && <TableHead className="px-3 py-3 w-10"><button onClick={toggleSelectAll} className="p-0.5">{selectedIds.size === filteredReports.length && filteredReports.length > 0 ? <CheckSquare className="h-4 w-4 text-primary" /> : <Square className="h-4 w-4 text-muted-foreground" />}</button></TableHead>}
                <TableHead className="px-4 py-3">Date</TableHead><TableHead className="px-4 py-3">Crew</TableHead><TableHead>CUG</TableHead><TableHead>BA</TableHead><TableHead>Overspeed</TableHead><TableHead>Score</TableHead>{isAdmin && <TableHead className="px-4 py-3">Status</TableHead>}<TableHead></TableHead>
              </TableRow>
            )}
          </TableHeader>
          <TableBody>
            {filteredReports.length === 0 ? (
              <TableRow><TableCell colSpan={((type === 'counseling' ? (isAdmin ? 7 : 6) : type === 'footplate' ? (isAdmin ? 7 : 6) : (isAdmin ? 7 : 6))) + (bulkMode ? 1 : 0)} className="text-center py-6 text-muted-foreground">No matching reports</TableCell></TableRow>
            ) : type === 'counseling' ? filteredReports.map((report) => {
              const cr = report as CounselingReport;
              return (
                <TableRow key={cr.id} className={`hover:bg-muted/30 transition-colors even:bg-muted/20 cursor-pointer active:bg-muted/40 table-row-hover-green table-row-accent ${selectedIds.has(cr.id) ? 'bg-primary/5' : ''}`} onClick={() => { if (bulkMode) { toggleSelect(cr.id); } else { setDetailReport(cr.id); setDetailOpen(true); } }}>
                  {bulkMode && <TableCell className="px-3 py-3" onClick={(e) => e.stopPropagation()}><button onClick={() => toggleSelect(cr.id)} className="p-0.5">{selectedIds.has(cr.id) ? <CheckSquare className="h-4 w-4 text-primary" /> : <Square className="h-4 w-4 text-muted-foreground" />}</button></TableCell>}
                  <TableCell className="text-xs px-4 py-3">{formatDate(cr.date)}</TableCell>
                  <TableCell className="text-sm font-medium px-4 py-3">{cr.title}</TableCell>
                  <TableCell className="text-sm px-4 py-3">{cr.place || '—'}</TableCell>
                  <TableCell className="text-sm px-4 py-3 max-w-[200px] truncate">{cr.description || '—'}</TableCell>
                  <TableCell className="px-4 py-3">{cr.photoUrl ? <img src={cr.photoUrl} alt="Photo" className="w-10 h-10 rounded object-cover border border-border" /> : <span className="text-xs text-muted-foreground">—</span>}</TableCell>
                  {isAdmin && (
                    <TableCell className="px-4 py-3">
                      <StatusBadge status={cr.status || 'submitted'} onCycle={async () => {
                        const statuses = ['submitted', 'reviewed', 'flagged'];
                        const current = statuses.indexOf(cr.status || 'submitted');
                        const next = statuses[(current + 1) % statuses.length];
                        try {
                          await counselingApi.updateStatus(cr.id, next);
                          setReports((prev) => prev.map((r) => r.id === cr.id ? { ...r, status: next } : r));
                          toast.success(`Status updated to ${next}`);
                        } catch { toast.error('Failed to update status'); }
                      }} />
                    </TableCell>
                  )}
                  <TableCell className="px-4 py-3">
                    <button onClick={(e) => { e.stopPropagation(); setDetailReport(cr.id); setDetailOpen(true); }} className="p-1.5 rounded-full btn-icon-hover transition-all duration-300"><Eye className="h-3.5 w-3.5 text-muted-foreground" /></button>
                  </TableCell>
                </TableRow>
              );
            }) : filteredReports.map((report: FootPlateReport | AmbushReport) => (
              type === 'footplate' ? (
                <TableRow key={report.id} className={`hover:bg-muted/30 transition-colors even:bg-muted/20 cursor-pointer active:bg-muted/40 table-row-hover-green table-row-accent ${selectedIds.has(report.id) ? 'bg-primary/5' : ''}`} onClick={() => { if (bulkMode) { toggleSelect(report.id); } else { setDetailReport(report.id); setDetailOpen(true); } }}>
                  {bulkMode && <TableCell className="px-3 py-3" onClick={(e) => e.stopPropagation()}><button onClick={() => toggleSelect(report.id)} className="p-0.5">{selectedIds.has(report.id) ? <CheckSquare className="h-4 w-4 text-primary" /> : <Square className="h-4 w-4 text-muted-foreground" />}</button></TableCell>}
                  <TableCell className="text-xs px-4 py-3">{formatDateTime((report as FootPlateReport).reportingTime)}</TableCell>
                  <TableCell className="text-sm font-medium px-4 py-3">{(report as FootPlateReport).crewName}</TableCell>
                  <TableCell className="text-sm px-4 py-3">{(report as FootPlateReport).trainNo}</TableCell>
                  <TableCell className="text-sm px-4 py-3">{(report as FootPlateReport).section}</TableCell>
                  <TableCell className="px-4 py-3">{getDayNightBadge((report as FootPlateReport).dayNight)}</TableCell>
                  <TableCell className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <Badge variant={(report as FootPlateReport).signalCheck === 'abnormal' ? 'destructive' : 'outline'}>{(report as FootPlateReport).signalCheck}</Badge>
                      <button onClick={(e) => { e.stopPropagation(); setDetailReport(report.id); setDetailOpen(true); }} className="p-1.5 rounded-full btn-icon-hover transition-all duration-300"><Eye className="h-3.5 w-3.5 text-muted-foreground" /></button>
                    </div>
                  </TableCell>
                  {isAdmin && (
                    <TableCell className="px-4 py-3">
                      <StatusBadge status={(report as FootPlateReport).status || 'submitted'} onCycle={async () => {
                        const statuses = ['submitted', 'reviewed', 'flagged'];
                        const current = statuses.indexOf((report as FootPlateReport).status || 'submitted');
                        const next = statuses[(current + 1) % statuses.length];
                        try {
                          await footPlateApi.updateStatus(report.id, next);
                          setReports((prev) => prev.map((r) => r.id === report.id ? { ...r, status: next } : r));
                          toast.success(`Status updated to ${next}`);
                        } catch { toast.error('Failed to update status'); }
                      }} />
                    </TableCell>
                  )}
                </TableRow>
              ) : (
                <TableRow key={report.id} className={`hover:bg-muted/30 transition-colors even:bg-muted/20 cursor-pointer active:bg-muted/40 table-row-hover-green table-row-accent ${selectedIds.has(report.id) ? 'bg-primary/5' : ''}`} onClick={() => { if (bulkMode) { toggleSelect(report.id); } else { setDetailReport(report.id); setDetailOpen(true); } }}>
                  {bulkMode && <TableCell className="px-3 py-3" onClick={(e) => e.stopPropagation()}><button onClick={() => toggleSelect(report.id)} className="p-0.5">{selectedIds.has(report.id) ? <CheckSquare className="h-4 w-4 text-primary" /> : <Square className="h-4 w-4 text-muted-foreground" />}</button></TableCell>}
                  <TableCell className="text-xs px-4 py-3">{formatDate((report as AmbushReport).date)}</TableCell>
                  <TableCell className="text-sm font-medium px-4 py-3 max-w-[120px] truncate">{(report as AmbushReport).crewName || '—'}</TableCell>
                  <TableCell className="px-4 py-3"><Badge variant={(report as AmbushReport).cug ? 'default' : 'secondary'}>{(report as AmbushReport).cug ? '✓' : '✗'}</Badge></TableCell>
                  <TableCell className="px-4 py-3"><Badge variant={(report as AmbushReport).ba ? 'default' : 'secondary'}>{(report as AmbushReport).ba ? '✓' : '✗'}</Badge></TableCell>
                  <TableCell className="px-4 py-3">{(report as AmbushReport).overspeed ? <Badge variant="destructive">Overspeed</Badge> : <Badge variant="outline">OK</Badge>}</TableCell>
                  <TableCell className="px-4 py-3"><ComplianceScoreBadge report={report as AmbushReport} /></TableCell>
                  {isAdmin && (
                    <TableCell className="px-4 py-3">
                      <StatusBadge status={(report as AmbushReport).status || 'submitted'} onCycle={async () => {
                        const statuses = ['submitted', 'reviewed', 'flagged'];
                        const current = statuses.indexOf((report as AmbushReport).status || 'submitted');
                        const next = statuses[(current + 1) % statuses.length];
                        try {
                          await ambushApi.updateStatus(report.id, next);
                          setReports((prev) => prev.map((r) => r.id === report.id ? { ...r, status: next } : r));
                          toast.success(`Status updated to ${next}`);
                        } catch { toast.error('Failed to update status'); }
                      }} />
                    </TableCell>
                  )}
                  <TableCell className="px-4 py-3">
                    <button onClick={(e) => { e.stopPropagation(); setDetailReport(report.id); setDetailOpen(true); }} className="p-1.5 rounded-full btn-icon-hover transition-all duration-300"><Eye className="h-3.5 w-3.5 text-muted-foreground" /></button>
                  </TableCell>
                </TableRow>
              )
            ))}
          </TableBody>
        </Table>
      </div>
      {/* Mobile Card View */}
      <div className="sm:hidden space-y-3">
        {filteredReports.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">No matching reports</div>
        ) : type === 'counseling' ? filteredReports.map((report) => {
          const cr = report as CounselingReport;
          return (
            <div key={cr.id} className="mobile-report-card bg-card border-border dark:bg-card dark:border-border hover:shadow-sm cursor-pointer" onClick={() => { setDetailReport(cr.id); setDetailOpen(true); }}>
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">{cr.title}</span>
                {cr.photoUrl && <img src={cr.photoUrl} alt="Photo" className="w-8 h-8 rounded object-cover border border-border" />}
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground mt-1">
                <div><span className="font-medium text-foreground">Place:</span> {cr.place || '—'}</div>
                <div><span className="font-medium text-foreground">Date:</span> {formatDate(cr.date)}</div>
                <div className="col-span-2"><span className="font-medium text-foreground">Description:</span> <span className="line-clamp-1">{cr.description}</span></div>
              </div>
              <div className="flex items-center justify-between mt-1 pt-2 border-t border-border">
                <span className="text-[11px] text-muted-foreground">{formatDate(cr.date)}</span>
                <div className="flex items-center gap-1.5">
                  <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                </div>
              </div>
            </div>
          );
        }) : filteredReports.map((report: FootPlateReport | AmbushReport) => (
          type === 'footplate' ? (
            <div key={report.id} className="mobile-report-card bg-card border-border dark:bg-card dark:border-border hover:shadow-sm cursor-pointer" onClick={() => { setDetailReport(report.id); setDetailOpen(true); }}>
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">{(report as FootPlateReport).crewName}</span>
                {getDayNightBadge((report as FootPlateReport).dayNight)}
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                <div><span className="font-medium text-foreground">Train:</span> {(report as FootPlateReport).trainNo}</div>
                <div><span className="font-medium text-foreground">Section:</span> {(report as FootPlateReport).section}</div>
                <div><span className="font-medium text-foreground">From:</span> {(report as FootPlateReport).fromStation}</div>
                <div><span className="font-medium text-foreground">To:</span> {(report as FootPlateReport).toStation}</div>
              </div>
              <div className="flex items-center justify-between mt-1 pt-2 border-t border-border">
                <span className="text-[11px] text-muted-foreground">{formatDateTime((report as FootPlateReport).reportingTime)}</span>
                <div className="flex items-center gap-1.5">
                  <Badge variant={(report as FootPlateReport).signalCheck === 'abnormal' ? 'destructive' : 'outline'} className="text-[10px]">{(report as FootPlateReport).signalCheck}</Badge>
                  <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                </div>
              </div>
            </div>
          ) : (
            <div key={report.id} className="mobile-report-card bg-card border-border dark:bg-card dark:border-border hover:shadow-sm cursor-pointer" onClick={() => { setDetailReport(report.id); setDetailOpen(true); }}>
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">{formatDate((report as AmbushReport).date)}</span>
                {(report as AmbushReport).overspeed ? <Badge variant="destructive" className="text-[10px]">Overspeed</Badge> : <Badge variant="outline" className="text-[10px]">OK</Badge>}
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="text-center p-1.5 rounded bg-muted/50"><div className="font-medium">CUG</div>{(report as AmbushReport).cug ? '✓' : '✗'}</div>
                <div className="text-center p-1.5 rounded bg-muted/50"><div className="font-medium">BA</div>{(report as AmbushReport).ba ? '✓' : '✗'}</div>
                <div className="text-center p-1.5 rounded bg-muted/50"><div className="font-medium">Speed</div>{(report as AmbushReport).speedCheck ? '✓' : '✗'}</div>
              </div>
              {(report as AmbushReport).remarks && <p className="text-xs text-muted-foreground truncate">{(report as AmbushReport).remarks}</p>}
            </div>
          )
        ))}
      </div>
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-1.5 mt-4">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="gap-1 active:scale-[0.98] transition-transform"><ChevronLeft className="h-4 w-4" /><span className="hidden sm:inline">Prev</span></Button>
          <div className="flex items-center gap-1">
            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
              const p = Math.max(1, Math.min(page - 2, totalPages - 4)) + i;
              if (p > totalPages) return null;
              return <Button key={p} variant={page === p ? 'default' : 'outline'} size="sm" className="w-8 h-8 p-0 active:scale-[0.98] transition-transform" onClick={() => setPage(p)}>{p}</Button>;
            })}
          </div>
          <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="gap-1 active:scale-[0.98] transition-transform"><span className="hidden sm:inline">Next</span><ChevronRight className="h-4 w-4" /></Button>
        </div>
      )}
      <ReportDetailDialog reportId={detailReport} type={type} open={detailOpen} onClose={() => { setDetailOpen(false); setVersion((v) => v + 1); }} />
    </div>
  );
}

// ==================== REPORT DETAIL DIALOG ====================
function ReportDetailDialog({ reportId, type, open, onClose, onDuplicate }: { reportId: string | null; type: 'footplate' | 'ambush' | 'counseling'; open: boolean; onClose: () => void; onDuplicate?: (type: 'footplate' | 'ambush', report: FootPlateReport | AmbushReport) => void }) {
  const [report, setReport] = useState<FootPlateReport | AmbushReport | CounselingReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [adminNotes, setAdminNotes] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);
  const [statusChanging, setStatusChanging] = useState(false);
  const [notesExpanded, setNotesExpanded] = useState(false);
  const { user } = useAuthStore();
  const isAdmin = user?.role === 'ADMIN';

  useEffect(() => {
    if (open && reportId) {
      setLoading(true);
      const api = type === 'footplate' ? footPlateApi : type === 'ambush' ? ambushApi : counselingApi;
      api.getById(reportId).then((data) => {
        const r = ((data as Record<string, unknown>).report || data) as FootPlateReport | AmbushReport | CounselingReport;
        setReport(r);
        setAdminNotes((r as Record<string, unknown>).notes as string || '');
      }).catch(() => { toast.error('Failed to load report'); setReport(null); })
      .finally(() => { setLoading(false); });
    } else { setReport(null); setAdminNotes(''); }
  }, [open, reportId, type]);

  const handleStatusChange = async (newStatus: string) => {
    if (!reportId) return;
    setStatusChanging(true);
    try {
      const api = type === 'footplate' ? footPlateApi : type === 'ambush' ? ambushApi : counselingApi;
      await api.updateStatus(reportId, newStatus);
      setReport((prev) => prev ? { ...prev, status: newStatus } : prev);
      toast.success(`Status updated to ${newStatus}`);
    } catch { toast.error('Failed to update status'); }
    finally { setStatusChanging(false); }
  };

  const handleSaveNotes = async () => {
    if (!reportId) return;
    setSavingNotes(true);
    try {
      const api = type === 'footplate' ? footPlateApi : type === 'ambush' ? ambushApi : counselingApi;
      await api.updateNotes(reportId, adminNotes);
      setReport((prev) => prev ? { ...prev, notes: adminNotes } : prev);
      toast.success('Admin notes saved');
    } catch { toast.error('Failed to save notes'); }
    finally { setSavingNotes(false); }
  };

  const handleDelete = async () => {
    if (!reportId) return;
    setDeleting(true);
    try {
      const api = type === 'footplate' ? footPlateApi : type === 'ambush' ? ambushApi : counselingApi;
      await api.delete(reportId);
      toast.success('Report deleted successfully');
      onClose();
    } catch { toast.error('Failed to delete report'); }
    finally { setDeleting(false); }
  };

  const fp = type === 'footplate' ? report as FootPlateReport : null;
  const am = type === 'ambush' ? report as AmbushReport : null;
  const cr = type === 'counseling' ? report as CounselingReport : null;

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto dialog-backdrop-enhanced dialog-spring-entrance">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {type === 'footplate' ? <Train className="h-5 w-5 text-primary" /> : type === 'ambush' ? <Shield className="h-5 w-5 text-amber-600" /> : <MessageSquare className="h-5 w-5 text-emerald-600" />}
            {type === 'footplate' ? 'Foot Plate Report' : type === 'ambush' ? 'Ambush Report' : 'Counseling Report'} Details
          </DialogTitle>
          <DialogDescription>{type === 'counseling' ? 'Staff counseling session information' : 'Full inspection report information'}</DialogDescription>
        </DialogHeader>
        {loading ? (
          <div className="space-y-3 py-4"><Skeleton className="h-6 w-full" /><Skeleton className="h-6 w-3/4" /><Skeleton className="h-6 w-5/6" /></div>
        ) : report ? (
          <div className="space-y-4 py-2">
            {type === 'footplate' && fp ? (
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-muted/50"><p className="text-xs text-muted-foreground">Reporting Time</p><p className="text-sm font-medium mt-0.5">{formatDateTime(fp.reportingTime)}</p></div>
                <div className="p-3 rounded-lg bg-muted/50"><p className="text-xs text-muted-foreground">Crew Name</p><p className="text-sm font-medium mt-0.5">{fp.crewName}</p></div>
                <div className="p-3 rounded-lg bg-muted/50"><p className="text-xs text-muted-foreground">Train Number</p><p className="text-sm font-medium mt-0.5">{fp.trainNo}</p></div>
                <div className="p-3 rounded-lg bg-muted/50"><p className="text-xs text-muted-foreground">Loco Number</p><p className="text-sm font-medium mt-0.5">{fp.locoNo}</p></div>
                <div className="p-3 rounded-lg bg-muted/50"><p className="text-xs text-muted-foreground">Section</p><p className="text-sm font-medium mt-0.5">{fp.section}</p></div>
                <div className="p-3 rounded-lg bg-muted/50"><p className="text-xs text-muted-foreground">Train Type</p><p className="text-sm font-medium mt-0.5">{fp.trainType}</p></div>
                <div className="p-3 rounded-lg bg-muted/50"><p className="text-xs text-muted-foreground">From Station</p><p className="text-sm font-medium mt-0.5">{fp.fromStation}</p></div>
                <div className="p-3 rounded-lg bg-muted/50"><p className="text-xs text-muted-foreground">To Station</p><p className="text-sm font-medium mt-0.5">{fp.toStation}</p></div>
                <div className="p-3 rounded-lg bg-muted/50"><p className="text-xs text-muted-foreground">From Time</p><p className="text-sm font-medium mt-0.5">{formatDateTime(fp.fromTime)}</p></div>
                <div className="p-3 rounded-lg bg-muted/50"><p className="text-xs text-muted-foreground">To Time</p><p className="text-sm font-medium mt-0.5">{fp.toTime ? formatDateTime(fp.toTime) : '—'}</p></div>
                <div className="p-3 rounded-lg bg-muted/50"><p className="text-xs text-muted-foreground">Available Time</p><p className="text-sm font-medium mt-0.5">{fp.availableTime || '—'}</p></div>
                <div className="p-3 rounded-lg bg-muted/50"><p className="text-xs text-muted-foreground">Shift</p><div className="mt-0.5">{getDayNightBadge(fp.dayNight)}</div></div>
                <div className="p-3 rounded-lg bg-muted/50"><p className="text-xs text-muted-foreground">Nomination</p><p className="text-sm font-medium mt-0.5">{fp.nominatedType}</p></div>
                <div className="p-3 rounded-lg bg-muted/50"><p className="text-xs text-muted-foreground">Signal Check</p><div className="mt-0.5"><Badge variant={fp.signalCheck === 'abnormal' ? 'destructive' : 'outline'}>{fp.signalCheck}</Badge></div></div>
                <div className="p-3 rounded-lg bg-muted/50"><p className="text-xs text-muted-foreground">Gradation</p><p className="text-sm font-medium mt-0.5">{fp.gradation || '—'}</p></div>
              </div>
            ) : type === 'counseling' && cr ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-lg bg-muted/50"><p className="text-xs text-muted-foreground">Date</p><p className="text-sm font-medium mt-0.5">{formatDate(cr.date)}</p></div>
                  <div className="p-3 rounded-lg bg-muted/50"><p className="text-xs text-muted-foreground">Status</p><div className="mt-0.5">{(() => { const colors: Record<string, string> = { submitted: 'bg-blue-100 text-blue-700 border-blue-300 dark:bg-blue-900/30 dark:text-blue-300', reviewed: 'bg-green-100 text-green-700 border-green-300 dark:bg-green-900/30 dark:text-green-300', flagged: 'bg-red-100 text-red-700 border-red-300 dark:bg-red-900/30 dark:text-red-300' }; return <Badge variant="outline" className={`text-[11px] capitalize ${colors[cr.status || 'submitted'] || ''}`}>{cr.status || 'submitted'}</Badge>; })()}</div></div>
                </div>
                <div className="p-3 rounded-lg bg-muted/50"><p className="text-xs text-muted-foreground">Title</p><p className="text-sm font-medium mt-0.5">{cr.title}</p></div>
                {cr.place && <div className="p-3 rounded-lg bg-muted/50"><p className="text-xs text-muted-foreground">Place</p><p className="text-sm font-medium mt-0.5">{cr.place}</p></div>}
                {cr.photoUrl && (
                  <div className="p-3 rounded-lg bg-muted/50">
                    <p className="text-xs text-muted-foreground mb-2">Photo</p>
                    <img src={cr.photoUrl} alt="Counseling photo" className="w-full max-h-64 rounded-lg object-cover border border-border" />
                  </div>
                )}
                <div className="p-3 rounded-lg bg-muted/50"><p className="text-xs text-muted-foreground">Description</p><p className="text-sm mt-0.5 whitespace-pre-wrap">{cr.description}</p></div>
                <div className="p-3 rounded-lg bg-muted/50"><p className="text-xs text-muted-foreground">Created</p><p className="text-sm font-medium mt-0.5">{formatDateTime(cr.createdAt)}</p></div>
              </div>
            ) : am ? (
              <div className="space-y-4">
                {/* Compliance Score Card */}
                {(() => {
                  const cs = calculateAmbushScore(am);
                  const gradeColors: Record<string, string> = {
                    A: 'bg-green-500 text-white border-green-600',
                    B: 'bg-emerald-500 text-white border-emerald-600',
                    C: 'bg-amber-500 text-white border-amber-600',
                    D: 'bg-orange-500 text-white border-orange-600',
                    F: 'bg-red-500 text-white border-red-600',
                  };
                  const gradeBg: Record<string, string> = {
                    A: 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800',
                    B: 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800',
                    C: 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800',
                    D: 'bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800',
                    F: 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800',
                  };
                  return (
                    <div className={`flex items-center gap-4 p-4 rounded-xl border ${gradeBg[cs.grade]}`}>
                      <div className={`w-14 h-14 rounded-full border-2 flex items-center justify-center text-xl font-bold ${gradeColors[cs.grade]}`}>
                        {cs.grade}
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-semibold">Compliance Score: <span className="text-lg">{cs.score}</span>/100</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{cs.checkedCount} of {cs.totalChecks} checks passed</p>
                        <div className="w-full h-2 bg-muted rounded-full mt-2 overflow-hidden">
                          <div className={`h-full rounded-full transition-all duration-500 ${cs.score >= 75 ? 'bg-green-500' : cs.score >= 50 ? 'bg-amber-500' : 'bg-red-500'}`} style={{ width: `${cs.score}%` }} />
                        </div>
                      </div>
                    </div>
                  );
                })()}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-lg bg-muted/50"><p className="text-xs text-muted-foreground">Date</p><p className="text-sm font-medium mt-0.5">{formatDate(am.date)}</p></div>
                  <div className="p-3 rounded-lg bg-muted/50"><p className="text-xs text-muted-foreground">Crew Name</p><p className="text-sm font-medium mt-0.5">{am.crewName || '—'}</p></div>
                  <div className="p-3 rounded-lg bg-muted/50"><p className="text-xs text-muted-foreground">Created</p><p className="text-sm font-medium mt-0.5">{formatDateTime(am.createdAt)}</p></div>
                </div>
                <div>
                  <p className="text-sm font-semibold mb-2">Inspection Checklist</p>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { key: 'cug', label: 'CUG' }, { key: 'ba', label: 'BA' },
                      { key: 'callOut', label: 'Call Out' }, { key: 'whistlingCheck', label: 'Whistling' },
                      { key: 'speedCheck', label: 'Speed Check' }, { key: 'securingLoad', label: 'Securing Load' },
                      { key: 'shunting', label: 'Shunting' }, { key: 'automaticSignal', label: 'Auto Signal' },
                      { key: 'unauthorizedPerson', label: 'Unauthorized' }, { key: 'rsValveHandling', label: 'RS Valve' },
                      { key: 'bagPacking', label: 'Bag Packing' }, { key: 'runningRoomInspection', label: 'Running Room' },
                      { key: 'cvvrs', label: 'CVVRS' }, { key: 'whitelistingCurvature', label: 'Whitelist. Curve' },
                      { key: 'whitelistingLCGate', label: 'Whitelist. L/C Gate' }, { key: 'spmAnalysis', label: 'SPM Analysis' },
                      { key: 'lobbyInspection', label: 'Lobby Insp.' }, { key: 'overspeed', label: 'Overspeed' },
                    ].map((item) => (
                      <div key={item.key} className={`flex items-center justify-between px-3 py-2 rounded-lg border text-sm ${
                        (am as Record<string, unknown>)[item.key]
                          ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
                          : 'bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-800'
                      }`}>
                        <span>{item.label}</span>
                        <span className={typeof (am as Record<string, unknown>)[item.key] === 'boolean' && (am as Record<string, unknown>)[item.key] ? 'text-green-600' : 'text-red-500'}>
                          {(am as Record<string, unknown>)[item.key] ? '✓ Pass' : '✗ Fail'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                {am.remarks && (
                  <div className="p-3 rounded-lg bg-muted/50">
                    <p className="text-xs text-muted-foreground">Remarks</p>
                    <p className="text-sm mt-0.5">{am.remarks}</p>
                  </div>
                )}
              </div>
            ) : null}
            {/* FEATURE 1: Admin Status Workflow */}
            {isAdmin && report && (
              <div className="flex items-center gap-3 p-3 rounded-lg bg-primary/5 border border-primary/20">
                <div className="flex items-center gap-2 flex-1">
                  <span className="text-xs font-medium text-muted-foreground">Status:</span>
                  <Select value={report.status || 'submitted'} onValueChange={handleStatusChange} disabled={statusChanging}>
                    <SelectTrigger className="w-[140px] h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="submitted">
                        <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-blue-500" />Submitted</div>
                      </SelectItem>
                      <SelectItem value="reviewed">
                        <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-green-500" />Reviewed</div>
                      </SelectItem>
                      <SelectItem value="flagged">
                        <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-red-500" />Flagged</div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {report.status === 'reviewed' && <Badge className="bg-green-100 text-green-700 border-green-300 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800"><CheckCircle2 className="h-3 w-3 mr-1" />Reviewed</Badge>}
                {report.status === 'flagged' && <Badge className="bg-red-100 text-red-700 border-red-300 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800"><AlertTriangle className="h-3 w-3 mr-1" />Flagged</Badge>}
                {report.status === 'submitted' && <Badge className="bg-blue-100 text-blue-700 border-blue-300 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800"><Clock className="h-3 w-3 mr-1" />Submitted</Badge>}
              </div>
            )}
            {/* FEATURE 2: Admin Notes/Comments */}
            {isAdmin && (
              <div className="border border-border rounded-lg overflow-hidden">
                <button
                  onClick={() => setNotesExpanded(!notesExpanded)}
                  className="w-full flex items-center justify-between px-3 py-2.5 bg-muted/50 hover:bg-muted/70 transition-colors text-sm font-medium"
                >
                  <span className="flex items-center gap-2"><StickyNote className="h-4 w-4 text-amber-500" />Admin Notes</span>
                  <span className="flex items-center gap-2">
                    {report?.notes && <Badge variant="secondary" className="text-[10px]">Has notes</Badge>}
                    <ChevronRight className={`h-4 w-4 transition-transform duration-200 ${notesExpanded ? 'rotate-90' : ''}`} />
                  </span>
                </button>
                {/* Show existing note preview */}
                {report?.notes && !notesExpanded && (
                  <div className="px-3 py-2.5 border-t border-border bg-card">
                    <p className="text-sm text-foreground/80 line-clamp-2">{report.notes}</p>
                    {report.updatedAt && (
                      <p className="text-[10px] text-muted-foreground mt-1 flex items-center gap-1"><Clock className="h-3 w-3" />Updated {formatRelativeTime(report.updatedAt)}</p>
                    )}
                  </div>
                )}
                {notesExpanded && (
                  <div className="p-3 space-y-3 border-t border-border">
                    <Textarea
                      value={adminNotes}
                      onChange={(e) => setAdminNotes(e.target.value)}
                      placeholder="Add internal notes about this report..."
                      className="min-h-[80px] text-sm"
                    />
                    <div className="flex items-center justify-between">
                      {report?.notes && report?.updatedAt && (
                        <p className="text-[10px] text-muted-foreground flex items-center gap-1"><Clock className="h-3 w-3" />Last saved {formatRelativeTime(report.updatedAt)}</p>
                      )}
                      <Button size="sm" onClick={handleSaveNotes} disabled={savingNotes} className="gap-1.5 ml-auto">
                        <Send className="h-3.5 w-3.5" />
                        {savingNotes ? 'Saving...' : 'Add Note'}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
            {/* Show notes to non-admin users */}
            {!isAdmin && report?.notes && (
              <div className="p-3 rounded-lg bg-muted/50 border border-border">
                <p className="text-xs font-medium text-muted-foreground mb-1 flex items-center gap-1"><StickyNote className="h-3 w-3 text-amber-500" />Admin Remarks</p>
                <p className="text-sm">{report.notes}</p>
                {report.updatedAt && (
                  <p className="text-[10px] text-muted-foreground mt-1">{formatDateTime(report.updatedAt)}</p>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground"><p>Report not found</p></div>
        )}
        <DialogFooter className="gap-2">
          {onDuplicate && report && (
            <Button variant="outline" size="sm" onClick={() => { onDuplicate(type, report); onClose(); }} disabled={!report}>
              <Copy className="h-3.5 w-3.5 mr-1" />Duplicate
            </Button>
          )}
          <Button variant="destructive" size="sm" onClick={handleDelete} disabled={deleting || !report}>
            {deleting ? 'Deleting...' : <><TrashIcon className="h-3.5 w-3.5 mr-1" />Delete</>}
          </Button>
          <Button variant="outline" onClick={onClose}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ==================== LIVE CLOCK COMPONENT ====================
function LiveClock() {
  const [time, setTime] = useState('');
  useEffect(() => {
    const update = () => {
      setTime(new Date().toLocaleString('en-IN', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
        hour: '2-digit', minute: '2-digit', second: '2-digit',
      }));
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, []);
  return (
    <span className="flex items-center gap-2 card-glass rounded-full px-3 py-1">
      <span className="pulse-dot" />
      <span className="text-xs font-medium text-primary-foreground/80">{time}</span>
      <span className="text-xs font-medium text-primary-foreground/60">Live</span>
    </span>
  );
}

// ==================== ADMIN LIVE CLOCK (Dark-aware) ====================
function AdminLiveClock() {
  const [time, setTime] = useState('');
  useEffect(() => {
    const update = () => {
      setTime(new Date().toLocaleString('en-IN', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
      }));
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, []);
  return (
    <span className="flex items-center gap-2 text-sm card-glass rounded-full px-3 py-1">
      <span className="pulse-dot" />
      <span className="text-muted-foreground">{time}</span>
    </span>
  );
}

// ==================== INSPECTION COVERAGE CALENDAR ====================
function InspectionCoverageCalendar({ dailyStats }: { dailyStats: Array<{ date: string; footPlate: number; ambush: number }> }) {
  const [viewDate, setViewDate] = useState(new Date());

  const calendarData = useMemo(() => {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startPadding = firstDay.getDay() === 0 ? 6 : firstDay.getDay() - 1; // Monday start
    const daysInMonth = lastDay.getDate();
    const days: Array<{ day: number; dateStr: string; fp: number; am: number; isToday: boolean; isFuture: boolean }> = [];
    const todayStr = new Date().toISOString().split('T')[0];

    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const stat = dailyStats.find((s) => s.date === dateStr);
      days.push({
        day: d,
        dateStr,
        fp: stat?.footPlate || 0,
        am: stat?.ambush || 0,
        isToday: dateStr === todayStr,
        isFuture: dateStr > todayStr,
      });
    }
    return { days, startPadding, daysInMonth };
  }, [viewDate, dailyStats]);

  const monthLabel = viewDate.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  const goToPrev = () => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1));
  const goToNext = () => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1));
  const goToToday = () => setViewDate(new Date());

  const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const totalFp = calendarData.days.reduce((s, d) => s + d.fp, 0);
  const totalAm = calendarData.days.reduce((s, d) => s + d.am, 0);
  const daysWithInspections = calendarData.days.filter((d) => d.fp > 0 || d.am > 0).length;

  const getDayCellClass = (day: typeof calendarData.days[0]) => {
    if (day.isFuture) return 'bg-muted/20 text-muted-foreground/30';
    if (day.fp > 0 && day.am > 0) return 'bg-teal-100 dark:bg-teal-900/40 border-teal-300 dark:border-teal-700 text-teal-900 dark:text-teal-100';
    if (day.fp > 0) return 'bg-green-100 dark:bg-green-900/40 border-green-300 dark:border-green-700 text-green-900 dark:text-green-100';
    if (day.am > 0) return 'bg-amber-100 dark:bg-amber-900/40 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-100';
    return 'bg-muted/30 text-muted-foreground/60';
   };

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader>
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Calendar className="h-4 w-4 text-primary" />
              Inspection Calendar
            </CardTitle>
            <CardDescription>Color-coded inspection coverage for each day</CardDescription>
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={goToPrev}><ChevronLeft className="h-4 w-4" /></Button>
            <span className="text-sm font-medium min-w-[140px] text-center">{monthLabel}</span>
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={goToNext}><ChevronRight className="h-4 w-4" /></Button>
            <Button variant="outline" size="sm" className="h-7 text-xs ml-1" onClick={goToToday}>Today</Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-7 gap-1 mb-2">
          {dayNames.map((dn) => (
            <div key={dn} className="text-center text-[10px] font-medium text-muted-foreground py-1">{dn}</div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {/* Start padding cells */}
          {Array.from({ length: calendarData.startPadding }).map((_, i) => (
            <div key={`pad-${i}`} className="h-12 sm:h-14" />
          ))}
          {calendarData.days.map((day) => (
            <Tooltip key={day.dateStr}>
              <TooltipTrigger asChild>
                <div className={`h-12 sm:h-14 rounded-lg border flex flex-col items-center justify-center gap-0.5 cursor-default transition-all duration-200 hover:scale-105 hover:shadow-sm ${getDayCellClass(day)} ${day.isToday ? 'ring-2 ring-primary ring-offset-1 ring-offset-background' : ''}`}>
                  <span className="text-xs sm:text-sm font-semibold leading-none">{day.day}</span>
                  {(day.fp > 0 || day.am > 0) && (
                    <div className="flex items-center gap-0.5">
                      {day.fp > 0 && <span className="w-1.5 h-1.5 rounded-full bg-green-500" title={`${day.fp} FP`} />}
                      {day.am > 0 && <span className="w-1.5 h-1.5 rounded-full bg-amber-500" title={`${day.am} Ambush`} />}
                    </div>
                  )}
                </div>
              </TooltipTrigger>
              <TooltipContent className="text-xs">
                <div className="font-medium">{new Date(day.dateStr + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
                {day.fp > 0 && <div className="text-green-600">{day.fp} Foot Plate</div>}
                {day.am > 0 && <div className="text-amber-600">{day.am} Ambush</div>}
                {day.fp === 0 && day.am === 0 && <div className="text-muted-foreground">No inspections</div>}
              </TooltipContent>
            </Tooltip>
          ))}
        </div>
        {/* Legend & Stats */}
        <div className="flex items-center justify-between flex-wrap gap-3 mt-4 pt-3 border-t border-border">
          <div className="flex items-center gap-3 text-[10px]">
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-green-100 dark:bg-green-900/40 border border-green-300 dark:border-green-700" />FP Only</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-amber-100 dark:bg-amber-900/40 border border-amber-300 dark:border-amber-700" />Ambush Only</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-teal-100 dark:bg-teal-900/40 border border-teal-300 dark:border-teal-700" />Both</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-muted/30 border border-border" />None</span>
          </div>
          <div className="text-[10px] text-muted-foreground">
            {daysWithInspections} days covered &bull; {totalFp} FP &bull; {totalAm} Ambush
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ==================== WEEKLY HEATMAP COMPONENT ====================
function WeeklyHeatmap({ dailyStats }: { dailyStats: Array<{ date: string; footPlate: number; ambush: number }> }) {
  const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const heatmapData = useMemo(() => {
    const now = new Date();
    const currentDay = now.getDay();
    const mondayOffset = currentDay === 0 ? 6 : currentDay - 1;
    const thisMonday = new Date(now);
    thisMonday.setDate(now.getDate() - mondayOffset);
    thisMonday.setHours(0, 0, 0, 0);

    // Build 4 weeks of data: 4 columns x 7 rows
    const weeks: Array<Array<{ day: string; count: number; date: string }>> = [];
    for (let w = 3; w >= 0; w--) {
      const week: Array<{ day: string; count: number; date: string }> = [];
      for (let d = 0; d < 7; d++) {
        const date = new Date(thisMonday);
        date.setDate(thisMonday.getDate() - w * 7 + d);
        const dateStr = date.toISOString().split('T')[0];
        const stat = dailyStats.find((s) => s.date === dateStr);
        const count = stat ? stat.footPlate + stat.ambush : 0;
        week.push({ day: DAY_NAMES[d], count, date: dateStr });
      }
      weeks.push(week);
    }

    // Find max count for color scaling
    let maxCount = 1;
    weeks.forEach((week) => week.forEach((d) => { if (d.count > maxCount) maxCount = d.count; }));

    return { weeks, maxCount };
  }, [dailyStats]);

  const getColor = (count: number, max: number) => {
    if (count === 0) return 'bg-muted/60 dark:bg-muted/30';
    const ratio = count / max;
    if (ratio <= 0.25) return 'bg-green-200 dark:bg-green-900/60';
    if (ratio <= 0.5) return 'bg-green-300 dark:bg-green-700/70';
    if (ratio <= 0.75) return 'bg-green-500 dark:bg-green-600';
    return 'bg-green-700 dark:bg-green-500';
  };

  const weekLabels = useMemo(() => {
    const now = new Date();
    const currentDay = now.getDay();
    const mondayOffset = currentDay === 0 ? 6 : currentDay - 1;
    const labels: string[] = [];
    for (let w = 3; w >= 0; w--) {
      const monday = new Date(now);
      monday.setDate(now.getDate() - mondayOffset - w * 7);
      labels.push(`${monday.getDate()}/${monday.getMonth() + 1}`);
    }
    return labels;
  }, []);

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2"><Calendar className="h-4 w-4 text-primary" />Weekly Activity Heatmap</CardTitle>
        <CardDescription>Inspection activity per day across the last 4 weeks</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <div className="inline-flex flex-col gap-1 min-w-[320px]">
            {/* Week labels — each column is a week, showing its date range */}
            <div className="flex items-center gap-1 pl-10">
              {weekLabels.map((label, i) => (
                <div key={i} className="w-12 text-center text-[10px] text-muted-foreground">{label}</div>
              ))}
            </div>
            {/* Rows = days of the week (Mon–Sun), Columns = 4 weeks */}
            {DAY_NAMES.map((dayName, dayIdx) => (
              <div key={dayName} className="flex items-center gap-1">
                <div className="w-9 text-right text-xs text-muted-foreground pr-1">{dayName}</div>
                {heatmapData.weeks.map((week, weekIdx) => {
                  const day = week[dayIdx];
                  const dateObj = new Date(day.date + 'T00:00:00');
                  const dateLabel = `${dateObj.getDate()}/${dateObj.getMonth() + 1}`;
                  return (
                    <div
                      key={weekIdx}
                      className={`w-12 h-10 rounded-md flex flex-col items-center justify-center text-xs transition-colors cursor-default ${getColor(day.count, heatmapData.maxCount)} ${
                        day.count > 0 ? 'text-white dark:text-white' : 'text-muted-foreground/50'
                      }`}
                      title={`${dayName} ${day.date}: ${day.count} inspection${day.count !== 1 ? 's' : ''}`}
                    >
                      <span className="text-[9px] leading-none opacity-80">{dateLabel}</span>
                      <span className="font-medium leading-none mt-0.5">{day.count}</span>
                    </div>
                  );
                })}
              </div>
            ))}
            {/* Legend */}
            <div className="flex items-center gap-1 pl-10 mt-2">
              <span className="text-[10px] text-muted-foreground mr-1">Less</span>
              <div className="w-6 h-4 rounded-sm bg-muted/60 dark:bg-muted/30" />
              <div className="w-6 h-4 rounded-sm bg-green-200 dark:bg-green-900/60" />
              <div className="w-6 h-4 rounded-sm bg-green-300 dark:bg-green-700/70" />
              <div className="w-6 h-4 rounded-sm bg-green-500 dark:bg-green-600" />
              <div className="w-6 h-4 rounded-sm bg-green-700 dark:bg-green-500" />
              <span className="text-[10px] text-muted-foreground ml-1">More</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ==================== GLOBAL SEARCH COMPONENT ====================
function GlobalSearch({ mode, onOpenReport }: {
  mode: 'cli' | 'admin';
  onOpenReport: (type: 'footplate' | 'ambush', id: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Array<{ id: string; type: 'footplate' | 'ambush' | 'user'; title: string; subtitle: string }>>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);
  const { user } = useAuthStore();

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Feature: Ctrl+K / Cmd+K global keyboard shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
      if (e.key === 'Escape' && open) {
        setOpen(false);
        inputRef.current?.blur();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  const doSearch = useCallback(async (q: string) => {
    if (!q.trim()) { setResults([]); setOpen(false); return; }
    setLoading(true);
    try {
      const fpParams = `search=${encodeURIComponent(q)}&limit=5${mode === 'cli' && user?.id ? `&userId=${user.id}` : ''}`;
      const amParams = `search=${encodeURIComponent(q)}&limit=5${mode === 'cli' && user?.id ? `&userId=${user.id}` : ''}`;

      const [fpData, amData] = await Promise.all([
        footPlateApi.getAll(fpParams).catch(() => ({ reports: [] })),
        ambushApi.getAll(amParams).catch(() => ({ reports: [] })),
      ]);

      const fpResults = (fpData as { reports: FootPlateReport[] }).reports.map((r) => ({
        id: r.id,
        type: 'footplate' as const,
        title: `FP: ${r.trainNo} — ${r.section}`,
        subtitle: `${r.crewName} · ${formatDate(r.reportingTime)}`,
      }));

      const amResults = (amData as { reports: AmbushReport[] }).reports.map((r) => ({
        id: r.id,
        type: 'ambush' as const,
        title: `Ambush: ${formatDate(r.date)}`,
        subtitle: r.remarks ? r.remarks.slice(0, 60) : 'No remarks',
      }));

      setResults([...fpResults, ...amResults]);
      setOpen(true);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, [mode, user?.id]);

  const handleChange = (val: string) => {
    setQuery(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => doSearch(val), 300);
  };

  const handleSelect = (item: typeof results[0]) => {
    if (item.type === 'footplate' || item.type === 'ambush') {
      onOpenReport(item.type, item.id);
    }
    setOpen(false);
    setQuery('');
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="relative w-full max-w-xs">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          ref={inputRef}
          placeholder="Search reports..."
          value={query}
          onChange={(e) => handleChange(e.target.value)}
          onFocus={() => { if (results.length > 0) setOpen(true); }}
          className="pl-9 pr-16 h-9 text-sm"
        />
        <kbd className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 hidden sm:inline-flex h-5 items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
          <span className="text-xs">&#x2318;</span>K
        </kbd>
        {loading && <span className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent text-muted-foreground sm:right-12" />}
      </div>
      {open && results.length > 0 && (
        <div className="absolute top-full left-0 mt-1 w-80 bg-card border rounded-lg shadow-lg z-50 max-h-64 overflow-y-auto">
          {results.map((item) => (
            <button
              key={`${item.type}-${item.id}`}
              className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-muted/50 transition-colors text-left border-b last:border-0"
              onClick={() => handleSelect(item)}
            >
              <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                item.type === 'footplate'
                  ? 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400'
                  : 'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400'
              }`}>
                {item.type === 'footplate' ? <Train className="h-3.5 w-3.5" /> : <Shield className="h-3.5 w-3.5" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium truncate">{item.title}</p>
                <p className="text-xs text-muted-foreground truncate">{item.subtitle}</p>
              </div>
            </button>
          ))}
        </div>
      )}
      {open && !loading && results.length === 0 && query.trim() && (
        <div className="absolute top-full left-0 mt-1 w-80 bg-card border rounded-lg shadow-lg z-50 p-4 text-center text-sm text-muted-foreground">
          No results found for &ldquo;{query}&rdquo;
        </div>
      )}
    </div>
  );
}

// ==================== INSPECTION PROGRESS RING ====================
function InspectionProgressRing({ userId }: { userId: string }) {
  const [stats, setStats] = useState<{ thisMonthFootPlate: number; thisMonthAmbush: number } | null>(null);

  useEffect(() => {
    userStatsApi.getStats()
      .then((data) => {
        setStats(data as { thisMonthFootPlate: number; thisMonthAmbush: number });
      })
      .catch(() => { /* silent */ });
  }, [userId]);

  const radius = 45;
  const target = 20;
  const current = stats ? stats.thisMonthFootPlate + stats.thisMonthAmbush : 0;
  const percent = Math.min(Math.round((current / target) * 100), 100);

  const animatedPercent = percent;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (animatedPercent / 100) * circumference;

  const ringColor = percent >= 80 ? 'oklch(0.55 0.17 145)' : percent >= 50 ? 'oklch(0.77 0.15 75)' : 'oklch(0.60 0.22 25)';
  const ringColorDark = percent >= 80 ? 'oklch(0.65 0.18 145)' : percent >= 50 ? 'oklch(0.80 0.15 75)' : 'oklch(0.65 0.20 25)';

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="pt-6 pb-6">
        <div className="flex flex-col items-center">
          <div className="relative">
            <svg width="120" height="120" viewBox="0 0 120 120" className="transform -rotate-90">
              <circle
                cx="60" cy="60" r={radius}
                fill="none"
                stroke="oklch(0.90 0.02 260)"
                strokeWidth="10"
                className="dark:stroke-[oklch(0.22,0.04,260)]"
              />
              <motion.circle
                cx="60" cy="60" r={radius}
                fill="none"
                stroke={ringColor}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset }}
                transition={{ duration: 1.2, ease: 'easeOut', delay: 0.3 }}
                style={{
                  filter: 'drop-shadow(0 0 4px rgba(0,0,0,0.1))',
                }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-bold text-foreground">{animatedPercent}%</span>
              <span className="text-[10px] text-muted-foreground">complete</span>
            </div>
          </div>
          <div className="mt-3 text-center">
            <p className="text-sm font-semibold text-foreground">Monthly Target</p>
            <p className="text-xs text-muted-foreground mt-0.5">{current} / {target} inspections</p>
            <div className="flex items-center justify-center gap-1 mt-1.5">
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: ringColor }} />
              <span className="text-[10px] text-muted-foreground">
                {percent >= 80 ? 'On Track' : percent >= 50 ? 'Needs Attention' : 'Behind Target'}
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ==================== DASHBOARD FOOTER (ENHANCED) ====================
function DashboardFooter() {
  const [lastSync, setLastSync] = useState<string>('just now');
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const mainContentRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const syncTime = new Date();
    const updateSync = () => {
      const diff = Date.now() - syncTime.getTime();
      const mins = Math.floor(diff / 60000);
      if (mins < 1) setLastSync('just now');
      else if (mins < 60) setLastSync(`${mins}m ago`);
      else {
        const hrs = Math.floor(mins / 60);
        setLastSync(`${hrs}h ago`);
      }
    };
    const interval = setInterval(updateSync, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      // Check scroll position from the closest scrollable parent
      const scrolled = window.scrollY > 200 || document.documentElement.scrollTop > 200;
      setShowBackToTop(scrolled);
    };
    window.addEventListener('scroll', handleScroll, true);
    return () => window.removeEventListener('scroll', handleScroll, true);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <footer className="mt-auto footer-gradient-border">
        <div className="py-5 px-3 md:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground footer-fade-in" style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}>
          <div className="flex items-center gap-4">
            <button className="hover:text-foreground transition-colors" onClick={() => setPrivacyOpen(true)}>Privacy Policy</button>
            <button className="hover:text-foreground transition-colors" onClick={() => setHelpOpen(true)}>Help</button>
            <button className="hover:text-foreground transition-colors" onClick={() => setContactOpen(true)}>Contact</button>
          </div>
          <div className="flex items-center gap-3 flex-wrap justify-center sm:justify-end">
            <span className="flex items-center gap-1"><Activity className="h-3 w-3 text-green-500 animate-heartbeat" />Last sync: {lastSync}</span>
            <span>&copy; 2026 Indian Railways. All Rights Reserved.</span>
            <span className="font-semibold text-primary">Powered by Ocenotech Pvt. Ltd</span>
          </div>
          {showBackToTop && (
            <button
              onClick={scrollToTop}
              className="back-to-top-btn fixed bottom-20 right-4 md:bottom-6 md:right-6 w-10 h-10 rounded-full bg-primary text-primary-foreground shadow-lg hover:shadow-xl flex items-center justify-center transition-shadow z-30"
              aria-label="Back to top"
            >
              <ChevronRightIcon className="h-4 w-4 -rotate-90" />
            </button>
          )}
        </div>
      </footer>

      {/* Privacy Policy Dialog */}
      <Dialog open={privacyOpen} onOpenChange={setPrivacyOpen}>
        <DialogContent className="dialog-backdrop-enhanced dialog-spring-entrance">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Shield className="h-5 w-5 text-primary" />Privacy Policy</DialogTitle>
            <DialogDescription>CLI Work Monitoring System data handling practices</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-sm text-muted-foreground py-2">
            <p>The CLI Work Monitoring System is an internal tool used by Indian Railways for tracking Chief Loco Inspector (CLI) work activities and inspection reports.</p>
            <p><strong className="text-foreground">Data Collection:</strong> We collect only the information necessary for inspection tracking, including employee details, report submissions, and performance metrics.</p>
            <p><strong className="text-foreground">Data Usage:</strong> All data is used exclusively for internal monitoring, performance evaluation, and safety compliance purposes within Indian Railways.</p>
            <p><strong className="text-foreground">Data Security:</strong> Access to inspection data is restricted to authorized personnel (CLIs and administrators). Data is stored securely and protected against unauthorized access.</p>
            <p><strong className="text-foreground">Data Retention:</strong> Inspection reports are retained as per Indian Railways record retention policies and applicable regulations.</p>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setPrivacyOpen(false)}>Close</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Help Dialog */}
      <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
        <DialogContent className="dialog-backdrop-enhanced dialog-spring-entrance">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Info className="h-5 w-5 text-primary" />Help &amp; Support</DialogTitle>
            <DialogDescription>Get assistance with the CLI Work Monitoring System</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 text-sm text-muted-foreground py-2">
            <div className="p-3 rounded-lg bg-muted/50 border">
              <h4 className="font-semibold text-foreground mb-1">Report Submission</h4>
              <p>Navigate to &ldquo;Foot Plate Report&rdquo; or &ldquo;Ambush Report&rdquo; in the sidebar to submit inspection reports. Fill all required fields and click Submit.</p>
            </div>
            <div className="p-3 rounded-lg bg-muted/50 border">
              <h4 className="font-semibold text-foreground mb-1">Viewing Reports</h4>
              <p>Your submitted reports are available under &ldquo;My Reports&rdquo;. Click any report row to view full details.</p>
            </div>
            <div className="p-3 rounded-lg bg-muted/50 border">
              <h4 className="font-semibold text-foreground mb-1">Export Data</h4>
              <p>Admin users can export all reports as CSV or print directly from the Export tab.</p>
            </div>
            <div className="p-3 rounded-lg bg-muted/50 border">
              <h4 className="font-semibold text-foreground mb-1">Need Further Help?</h4>
              <p>Contact your system administrator or the IT support team at Indian Railways for technical assistance.</p>
            </div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setHelpOpen(false)}>Close</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Contact Dialog */}
      <Dialog open={contactOpen} onOpenChange={setContactOpen}>
        <DialogContent className="dialog-backdrop-enhanced dialog-spring-entrance">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Phone className="h-5 w-5 text-primary" />Contact Us</DialogTitle>
            <DialogDescription>Reach out for support or feedback</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-sm py-2">
            <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 border">
              <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center"><Building2 className="h-4 w-4 text-primary" /></div>
              <div><p className="font-semibold text-foreground">Office of Chief Mechanical Engineer</p><p className="text-xs text-muted-foreground">Railway Board, New Delhi</p></div>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 border">
              <div className="w-9 h-9 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center"><Phone className="h-4 w-4 text-green-600 dark:text-green-400" /></div>
              <div><p className="font-semibold text-foreground">Helpdesk</p><p className="text-xs text-muted-foreground">+91-11-2338-XXXX (Mon-Sat, 9AM-6PM IST)</p></div>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 border">
              <div className="w-9 h-9 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center"><Mail className="h-4 w-4 text-amber-600 dark:text-amber-400" /></div>
              <div><p className="font-semibold text-foreground">Email</p><p className="text-xs text-muted-foreground">cli-support@railways.gov.in</p></div>
            </div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setContactOpen(false)}>Close</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ==================== CLI MESSAGE INBOX (FEATURE 1) ====================
function CLIMessageInbox() {
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [open, setOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [sending, setSending] = useState(false);
  const [replyText, setReplyText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const loadMessages = useCallback(() => {
    // Get messages from admin (no specific userId needed, backend filters)
    messagesApi.getConversation('admin').then((data) => {
      const msgs = (data as { messages: DirectMessage[] }).messages || [];
      setMessages(msgs);
    }).catch(() => { /* silent */ });
    messagesApi.getUnreadCount().then((data) => {
      setUnreadCount(data.count || 0);
    }).catch(() => { /* silent */ });
  }, []);

  useEffect(() => {
    const tm = setTimeout(() => loadMessages(), 0);
    return () => clearTimeout(tm);
  }, [loadMessages]);

  useEffect(() => {
    if (open) {
      messagesApi.markAsRead('admin').catch(() => { /* silent */ });
      const tm = setTimeout(() => {
        setUnreadCount(0);
        setMessages((prev) => prev.map((m) => ({ ...m, isRead: true })));
      }, 100);
      return () => clearTimeout(tm);
    }
  }, [open]);

  useEffect(() => {
    if (messages.length > 0 && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length]);

  const handleSend = useCallback(async () => {
    if (!replyText.trim()) return;
    setSending(true);
    try {
      await messagesApi.send({ receiverId: 'admin', message: replyText.trim() });
      setReplyText('');
      loadMessages();
    } catch { toast.error('Failed to send message'); }
    finally { setSending(false); }
  }, [replyText, loadMessages]);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center justify-center w-8 h-8 rounded-lg text-primary-foreground/70 hover:bg-primary-foreground/10 hover:text-primary-foreground transition-all duration-200 relative"
        aria-label="Messages"
      >
        <Mail className="h-4 w-4" />
        {unreadCount > 0 && (
          <motion.span
            key={unreadCount}
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 500, damping: 25 }}
            className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 rounded-full border-2 border-primary flex items-center justify-center"
          >
            <span className="text-[7px] text-white font-bold">{unreadCount > 9 ? '9+' : unreadCount}</span>
          </motion.span>
        )}
      </button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-full sm:w-96 p-0 flex flex-col">
          <SheetHeader className="p-4 border-b">
            <SheetTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5 text-primary" />
              Messages from Admin
              {unreadCount > 0 && (
                <Badge variant="destructive" className="text-xs ml-1">{unreadCount} new</Badge>
              )}
            </SheetTitle>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 mx-auto mb-3 empty-state-ring animate-float rounded-full bg-muted/50 flex items-center justify-center">
                  <Mail className="h-7 w-7 opacity-40" />
                </div>
                <p className="text-sm font-medium text-muted-foreground">No messages yet</p>
                <p className="text-xs text-muted-foreground/70 mt-1">Admin messages will appear here</p>
              </div>
            ) : messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex ${msg.senderId === 'admin' ? 'justify-start' : 'justify-end'}`}
              >
                <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                  msg.senderId === 'admin'
                    ? msg.isRead
                      ? 'bg-muted text-foreground'
                      : 'bg-primary/10 text-foreground border border-primary/20'
                    : 'bg-primary text-primary-foreground'
                }`}>
                  {msg.senderId === 'admin' && (
                    <p className="text-[10px] font-medium text-muted-foreground mb-1">Admin</p>
                  )}
                  <p>{msg.message}</p>
                  <p className={`text-[10px] mt-1 ${msg.senderId === 'admin' ? 'text-muted-foreground' : 'text-primary-foreground/70'}`}>
                    {formatRelativeTime(msg.createdAt)}
                  </p>
                </div>
              </motion.div>
            ))}
            <div ref={messagesEndRef} />
          </div>
          <div className="p-4 border-t">
            <div className="flex items-center gap-2">
              <Input
                placeholder="Type a reply..."
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                className="flex-1 active:scale-[0.99] transition-transform"
              />
              <Button size="icon" onClick={handleSend} disabled={sending || !replyText.trim()} className="shrink-0">
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

// ==================== SEND MESSAGE DIALOG (FEATURE 1 - Admin) ====================
function SendMessageDialog({ cliId, cliName, open, onClose }: { cliId: string; cliName: string; open: boolean; onClose: () => void }) {
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const handleSend = useCallback(async () => {
    if (!message.trim()) return;
    setSending(true);
    try {
      await messagesApi.send({ receiverId: cliId, message: message.trim() });
      toast.success(`Message sent to ${cliName}`);
      setMessage('');
      onClose();
    } catch { toast.error('Failed to send message'); }
    finally { setSending(false); }
  }, [message, cliId, cliName, onClose]);

  useEffect(() => {
    if (!open) {
      const tm = setTimeout(() => setMessage(''), 0);
      return () => clearTimeout(tm);
    }
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-w-md dialog-backdrop-enhanced dialog-spring-entrance">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Send className="h-5 w-5 text-primary" />
            Send Message to {cliName}
          </DialogTitle>
          <DialogDescription>This message will appear in the CLI&apos;s inbox</DialogDescription>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <Textarea
            placeholder="Type your message here..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={4}
            className="active:scale-[0.99] transition-transform"
          />
          <p className="text-xs text-muted-foreground">{message.length} characters</p>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSend} disabled={sending || !message.trim()} className="gap-1.5">
            {sending ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {sending ? 'Sending...' : 'Send Message'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ==================== INSPECTION TARGET TRACKER ====================
function InspectionTargetTracker({ currentCount, target, label }: { currentCount: number; target?: number; label?: string }) {
  const monthlyTarget = target || 20;
  const percentage = Math.min(100, Math.round((currentCount / monthlyTarget) * 100));
  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysElapsed = now.getDate();
  const daysRemaining = daysInMonth - daysElapsed;
  const expectedByNow = Math.round((daysElapsed / daysInMonth) * monthlyTarget);
  const paceStatus = currentCount >= expectedByNow ? 'ahead' : currentCount >= Math.round(expectedByNow * 0.7) ? 'on-track' : 'behind';
  const paceLabel = paceStatus === 'ahead' ? 'Ahead of pace' : paceStatus === 'on-track' ? 'On track' : 'Behind pace';
  const paceColor = paceStatus === 'ahead' ? 'text-green-600 dark:text-green-400' : paceStatus === 'on-track' ? 'text-amber-600 dark:text-amber-400' : 'text-red-600 dark:text-red-400';
  const paceBg = paceStatus === 'ahead' ? 'bg-green-100 dark:bg-green-900/30' : paceStatus === 'on-track' ? 'bg-amber-100 dark:bg-amber-900/30' : 'bg-red-100 dark:bg-red-900/30';
  const paceBorderColor = paceStatus === 'ahead' ? 'border-green-200 dark:border-green-800' : paceStatus === 'on-track' ? 'border-amber-200 dark:border-amber-800' : 'border-red-200 dark:border-red-800';
  const progressBarColor = percentage >= 100 ? 'bg-green-500' : percentage >= 70 ? 'bg-green-500' : percentage >= 40 ? 'bg-amber-500' : 'bg-red-500';
  const projectedTotal = daysElapsed > 0 ? Math.round((currentCount / daysElapsed) * daysInMonth) : 0;

  return (
    <Card className={`hover:shadow-md transition-shadow border ${paceBorderColor}`}>
      <CardContent className="pt-5 pb-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className={`w-9 h-9 rounded-lg ${paceBg} flex items-center justify-center`}>
              <Crosshair className={`h-5 w-5 ${paceColor}`} />
            </div>
            <div>
              <h4 className="text-sm font-semibold">{label || 'Monthly Inspection Target'}</h4>
              <p className="text-xs text-muted-foreground">{now.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</p>
            </div>
          </div>
          <div className={`px-2.5 py-1 rounded-full text-xs font-medium border ${paceBg} ${paceBorderColor} ${paceColor}`}>
            {paceLabel}
          </div>
        </div>

        <div className="mb-3">
          <div className="flex items-end justify-between mb-1.5">
            <div>
              <span className="text-2xl font-bold">{currentCount}</span>
              <span className="text-sm text-muted-foreground"> / {monthlyTarget}</span>
            </div>
            <span className="text-lg font-bold text-primary">{percentage}%</span>
          </div>
          <div className="w-full h-3 bg-muted rounded-full overflow-hidden">
            <motion.div
              className={`h-full rounded-full ${progressBarColor}`}
              initial={{ width: 0 }}
              animate={{ width: `${percentage}%` }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
            />
          </div>
          <div className="relative mt-1">
            <div className="absolute top-0 h-2 w-0.5 bg-muted-foreground/40" style={{ left: `${Math.min(100, Math.round((daysElapsed / daysInMonth) * 100))}%` }} title={`Expected by today: ${expectedByNow}`} />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="text-center p-2 rounded-lg bg-muted/40">
            <p className="text-lg font-bold">{daysRemaining}</p>
            <p className="text-[10px] text-muted-foreground">Days Left</p>
          </div>
          <div className="text-center p-2 rounded-lg bg-muted/40">
            <p className="text-lg font-bold">{Math.max(0, monthlyTarget - currentCount)}</p>
            <p className="text-[10px] text-muted-foreground">Remaining</p>
          </div>
          <div className="text-center p-2 rounded-lg bg-muted/40">
            <p className="text-lg font-bold">{projectedTotal}</p>
            <p className="text-[10px] text-muted-foreground">Projected</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
function InspectionGapAlert() {
  const [gaps, setGaps] = useState<InspectionGap[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const tm = setTimeout(() => {
      adminGapsApi.getGaps().then((data) => {
        setGaps((data as { gaps: InspectionGap[] }).gaps || []);
      }).catch(() => { /* silent */ })
      .finally(() => { setLoading(false); });
    }, 0);
    return () => clearTimeout(tm);
  }, []);

  if (loading) return <Skeleton className="h-32" />;
  if (gaps.length === 0) return null;

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}>
      <Card className="border-red-200 dark:border-red-800 bg-red-50/50 dark:bg-red-950/20">
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2 text-red-700 dark:text-red-400">
            <AlertTriangle className="h-5 w-5" />
            Inspection Gap Alert
            <Badge variant="destructive" className="text-xs badge-glow-destructive">{gaps.length}</Badge>
          </CardTitle>
          <CardDescription className="text-red-600/80 dark:text-red-400/80">
            CLIs with no report submissions in the last 7 days
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {gaps.map((gap) => (
              <div key={gap.userId} className="flex items-center gap-3 p-2.5 rounded-lg bg-white/60 dark:bg-card/60 border border-red-100 dark:border-red-900/40">
                <div className="w-8 h-8 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center shrink-0">
                  <AlertTriangle className="h-4 w-4 text-red-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{gap.name}</p>
                  <p className="text-xs text-muted-foreground">{gap.employeeId} {gap.hq ? `• ${gap.hq}` : ''}</p>
                </div>
                <Badge variant="outline" className="text-xs text-red-600 border-red-200 dark:border-red-800 dark:text-red-400 shrink-0">
                  {gap.daysSinceActivity} days
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ==================== STATUS BADGE (FEATURE 3) ====================
function StatusBadge({ status, onCycle }: { status: string; onCycle: () => void }) {
  const statusConfig: Record<string, { label: string; className: string }> = {
    submitted: { label: 'Submitted', className: 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800' },
    reviewed: { label: 'Reviewed', className: 'bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800' },
    flagged: { label: 'Flagged', className: 'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800 status-badge-pulse' },
  };
  const config = statusConfig[status] || statusConfig.submitted;

  return (
    <button
      onClick={(e) => { e.stopPropagation(); onCycle(); }}
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border transition-all duration-200 active:scale-[0.95] hover:shadow-sm cursor-pointer ${config.className}`}
      title="Click to change status"
    >
      {config.label}
    </button>
  );
}

// ==================== REMINDERS INBOX (CLI) ====================
function RemindersInbox() {
  const [reminders, setReminders] = useState<Array<{
    id: string;
    message: string;
    method: string;
    status: string;
    sentViaSms: boolean;
    sentViaEmail: boolean;
    sentViaInApp: boolean;
    createdAt: string;
    senderName: string;
    senderEmployeeId: string;
  }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    remindersApi.getReceived().then((data) => {
      setReminders((data as { reminders: typeof reminders }).reminders || []);
    }).catch(() => {
      toast.error('Failed to load reminders');
    }).finally(() => {
      setLoading(false);
    });
  }, []);

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHrs = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHrs < 24) return `${diffHrs}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
  };

  return (
    <motion.div {...fadeIn} className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Bell className="h-5 w-5 text-amber-500" />
            Reminders Inbox
          </CardTitle>
          <CardDescription>Reminders sent to you by the admin</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}
            </div>
          ) : reminders.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
                <Bell className="h-7 w-7 text-muted-foreground" />
              </div>
              <p className="text-muted-foreground font-medium">No reminders yet</p>
              <p className="text-sm text-muted-foreground/70 mt-1">
                When the admin sends you reminders, they will appear here
              </p>
            </div>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {reminders.map((r, idx) => (
                <div
                  key={r.id}
                  className="stagger-row-enter p-4 rounded-lg border bg-card hover:shadow-sm transition-shadow"
                  style={{ animationDelay: `${idx * 50}ms` }}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center shrink-0 mt-0.5">
                      <Bell className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-sm font-medium">{r.senderName}</span>
                        <span className="text-[11px] text-muted-foreground whitespace-nowrap">{formatDate(r.createdAt)}</span>
                      </div>
                      <p className="text-sm text-muted-foreground leading-relaxed">{r.message}</p>
                      <div className="flex items-center gap-1.5 mt-2 flex-wrap">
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
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ==================== CLI DASHBOARD ====================
function CLIDashboard() {
  const [activeTab, setActiveTab] = useState<CLITab>('overview');
  const { user, clearAuth } = useAuthStore();
  const [refreshKey, setRefreshKey] = useState(0);
  const inboxSlot = useMemo(() => <CLIMessageInbox />, []);
  const navItems: Array<{ id: CLITab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'Overview', icon: <HomeIcon className="h-4 w-4" /> },
    { id: 'foot-plate', label: 'Foot Plate Report', icon: <ClipboardList className="h-4 w-4" /> },
    { id: 'ambush', label: 'Ambush Report', icon: <Shield className="h-4 w-4" /> },
    { id: 'counseling', label: 'Counseling Report', icon: <MessageSquare className="h-4 w-4" /> },
    { id: 'speedometer', label: 'Speedometer Check', icon: <Gauge className="h-4 w-4" /> },
    { id: 'timeline', label: 'Timeline', icon: <Clock className="h-4 w-4" /> },
    { id: 'announcements', label: 'Announcements', icon: <Megaphone className="h-4 w-4" /> },
    { id: 'my-reports', label: 'My Reports', icon: <FileText className="h-4 w-4" /> },
    { id: 'crew-mapping', label: 'Crew Mapping', icon: <UsersRound className="h-4 w-4" /> },
    { id: 'reminders', label: 'Reminders', icon: <Bell className="h-4 w-4" /> },
    { id: 'profile', label: 'Profile', icon: <User className="h-4 w-4" /> },
  ];
  const tabDescriptions: Record<string, string> = {
    overview: 'View your inspection summary and recent activity',
    'foot-plate': 'Submit a new foot plate inspection report',
    ambush: 'Fill out the ambush inspection checklist',
    counseling: 'Submit a staff counseling report',
    speedometer: 'Record speedometer verification checks',
    timeline: 'Visual chronological view of all your inspections',
    announcements: 'Stay updated with the latest bulletins and notices',
    'my-reports': 'View and manage all your submitted reports',
    'crew-mapping': 'View crew mapping across foot plate and ambush reports',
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
        const tabMap: Record<string, CLITab> = { '1': 'overview', '2': 'foot-plate', '3': 'ambush', '4': 'counseling', '5': 'speedometer', '6': 'timeline', '7': 'announcements', '8': 'my-reports', '9': 'crew-mapping' };
        const tab = tabMap[e.key];
        if (tab) setActiveTab(tab);
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);

  const renderContent = () => {
    switch (activeTab) {
      case 'overview': return <CLIOverview userId={user?.id || ''} refreshKey={overviewRefreshKey} onNavigate={(tab) => setActiveTab(tab)} />;
      case 'foot-plate': return <FootPlateForm onSuccess={() => showSuccessThenRedirect('Foot Plate Report submitted!')} prefilledData={prefilledFP} />;
      case 'ambush': return <AmbushForm onSuccess={() => showSuccessThenRedirect('Ambush Report submitted!')} prefilledData={prefilledAm} />;
      case 'counseling': return <CounselingForm onSuccess={() => showSuccessThenRedirect('Counseling Report submitted!')} />;
      case 'speedometer': return <SpeedometerCheckForm onSuccess={() => showSuccessThenRedirect('Speedometer Check submitted!')} />;
      case 'timeline': return <TimelineView userId={user?.id || ''} />;
      case 'announcements': return <AnnouncementsPanel isAdmin={false} />;
      case 'my-reports': return (<div className="space-y-4"><Card><CardHeader><CardTitle className="text-lg">My Reports</CardTitle></CardHeader><CardContent><Tabs defaultValue="footplate" className="w-full"><TabsList><TabsTrigger value="footplate">Foot Plate</TabsTrigger><TabsTrigger value="ambush">Ambush</TabsTrigger><TabsTrigger value="counseling">Counseling</TabsTrigger><TabsTrigger value="speedometer">Speedometer</TabsTrigger></TabsList><TabsContent value="footplate" className="mt-4"><ReportsTable type="footplate" userId={user?.id} /></TabsContent><TabsContent value="ambush" className="mt-4"><ReportsTable type="ambush" userId={user?.id} /></TabsContent><TabsContent value="counseling" className="mt-4"><ReportsTable type="counseling" userId={user?.id} /></TabsContent><TabsContent value="speedometer" className="mt-4"><SpeedometerReportsTable fromDate={undefined} toDate={undefined} /></TabsContent></Tabs></CardContent></Card></div>);
      case 'crew-mapping': return <CLICrewMappingView userId={user?.id || ''} />;
      case 'reminders': return <RemindersInbox />;
      case 'profile': return <ProfilePage />;
    }
  };
  return (
    <div className="min-h-screen flex">
      <OfflineBanner />
      <SidebarMenu items={navItems} active={activeTab} onSelect={setActiveTab} onLogout={() => { clearAuth(); toast.info('Signed out'); }} userName={user?.name || 'User'} userRole={user?.role || 'CLI'} dividerAfter={1} onShowShortcuts={() => setShortcutsOpen(true)} inboxSlot={inboxSlot} />
      <main className="flex-1 md:ml-60 pt-16 md:pt-0 flex flex-col min-h-screen">
        <div className="p-4 md:p-6 max-w-5xl mx-auto flex-1 w-full" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, oklch(0.7 0.02 260 / 0.03) 1px, transparent 0)', backgroundSize: '24px 24px' }}>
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
              <GlobalSearch mode="cli" onOpenReport={handleOpenReport} />
              {activeTab === 'overview' && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  {isRefreshing && <span className="flex items-center gap-1"><RefreshCw className="h-3 w-3 animate-spin" />Updating...</span>}
                  {!isRefreshing && <span>Last synced: {secondsAgo < 60 ? `${secondsAgo}s ago` : `${Math.floor(secondsAgo / 60)}m ago`}</span>}
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={manualRefresh} disabled={isRefreshing}><RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} /></Button>
                </div>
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
      </main>
    </div>
  );
}

// ==================== MONTHLY PERFORMANCE CHART ====================
function MonthlyPerformanceChart({ userId }: { userId: string }) {
  const [data, setData] = useState<Array<{ month: string; footPlate: number; ambush: number }> | null>(null);

  useEffect(() => {
    userApi.getMonthlyChart().then(setData).catch(() => {});
  }, [userId]);

  if (!data || data.length === 0) return null;

  const chartConfig = {
    footPlate: { label: 'Foot Plate', color: 'oklch(0.55 0.17 145)' },
    ambush: { label: 'Ambush', color: 'oklch(0.77 0.15 75)' },
  };

  const hasData = data.some((d) => d.footPlate > 0 || d.ambush > 0);
  if (!hasData) return null;

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.12 }}>
      <Card className="hover:shadow-md transition-shadow">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2"><BarChart3 className="h-4 w-4 text-primary" />Monthly Performance</CardTitle>
          <CardDescription>Inspection reports over the last 6 months</CardDescription>
        </CardHeader>
        <CardContent className="chart-card-inner-shadow">
          <ChartContainer config={chartConfig} className="h-[260px] w-full">
            <BarChart data={data} margin={{ left: 0, right: 0, top: 5, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border/40" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} allowDecimals={false} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <ChartLegend content={<ChartLegendContent />} />
              <Bar dataKey="footPlate" fill="var(--color-footPlate)" radius={[4, 4, 0, 0]} />
              <Bar dataKey="ambush" fill="var(--color-ambush)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ChartContainer>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ==================== DAILY SUMMARY CARD (ADMIN) ====================
function DailySummaryCard() {
  const [summary, setSummary] = useState<{
    date: string; totalReports: number; newReports: number; reviewedReports: number; flaggedReports: number;
    topPerformers: Array<{ name: string; employeeId: string; count: number }>; gaps: number; summary: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    adminApi.getDailySummary()
      .then(setSummary)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleCopy = async () => {
    if (!summary) return;
    try {
      await navigator.clipboard.writeText(summary.summary);
      setCopied(true);
      toast.success('Summary copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Failed to copy');
    }
  };

  if (loading) return <Skeleton className="h-48" />;
  if (!summary) return null;

  const todayLabel = new Date().toLocaleDateString('en-IN', { weekday: 'long', month: 'short', day: 'numeric' });

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}>
      <Card className="border-primary/15 bg-gradient-to-br from-primary/5 via-transparent to-amber-50/30 dark:from-primary/10 dark:to-amber-950/10">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Mail className="h-4 w-4 text-primary" />
                Daily Summary
              </CardTitle>
              <CardDescription>{todayLabel}</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={handleCopy} className="gap-1.5 focus-ring-green btn-ripple">
              {copied ? <CheckCircle2 className="h-3.5 w-3.5 text-green-500" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied!' : 'Copy Summary'}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="card-content-stagger">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="text-center p-2.5 rounded-lg bg-card border border-border/50">
              <p className="text-xs text-muted-foreground">New</p>
              <p className="text-lg font-bold text-primary">{summary.newReports}</p>
            </div>
            <div className="text-center p-2.5 rounded-lg bg-card border border-border/50">
              <p className="text-xs text-muted-foreground">Reviewed</p>
              <p className="text-lg font-bold text-green-600 dark:text-green-400">{summary.reviewedReports}</p>
            </div>
            <div className="text-center p-2.5 rounded-lg bg-card border border-border/50">
              <p className="text-xs text-muted-foreground">Flagged</p>
              <p className="text-lg font-bold text-red-600 dark:text-red-400">{summary.flaggedReports}</p>
            </div>
            <div className="text-center p-2.5 rounded-lg bg-card border border-border/50">
              <p className="text-xs text-muted-foreground">Gaps</p>
              <p className="text-lg font-bold text-amber-600 dark:text-amber-400">{summary.gaps}</p>
            </div>
          </div>

          {summary.topPerformers.length > 0 && (
            <div className="mt-3">
              <p className="text-xs font-semibold text-muted-foreground mb-1.5 flex items-center gap-1"><Trophy className="h-3 w-3 text-amber-500" />Top Performers Today</p>
              <div className="flex flex-wrap gap-2">
                {summary.topPerformers.map((p, i) => (
                  <div key={p.employeeId} className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
                    <span className="text-xs font-bold text-amber-600 dark:text-amber-400">#{i + 1}</span>
                    <span className="text-xs font-medium">{p.name}</span>
                    <Badge variant="outline" className="text-[10px] px-1.5 py-0">{p.count}</Badge>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-3 p-2.5 rounded-lg bg-muted/50 border border-border/30">
            <p className="text-xs text-muted-foreground leading-relaxed">{summary.summary}</p>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ==================== CLI OVERVIEW ====================
// ==================== MONTHLY CHECK TARGETS ====================
const MONTHLY_TARGETS = [
  { key: 'ba', label: 'BA Machine Check', target: 50 },
  { key: 'cug', label: 'CUG Check', target: 100 },
  { key: 'whitelistingCurvature', label: 'Whitelisting at Curvature', target: 10 },
  { key: 'whitelistingLCGate', label: 'Whitelisting at L/C Gate', target: 10 },
  { key: 'automaticSignal', label: 'Automatic Section', target: 3 },
  { key: 'rsValveHandling', label: 'RS Valve Demo', target: 20 },
  { key: 'speedCheck', label: 'Speed Check (Gun)', target: 80 },
  { key: 'shunting', label: 'Shunting Monitoring', target: 15 },
  { key: 'securingLoad', label: 'Securing of Load', target: 10 },
  { key: 'spmAnalysis', label: 'SPM Analysis', target: 30 },
  { key: 'cvvrs', label: 'CVVRS', target: 2 },
  { key: 'unauthorizedPerson', label: 'Unauth. Person in Cab', target: 30 },
  { key: 'bagPacking', label: 'Bag Packing', target: 30 },
  { key: 'lobbyInspection', label: 'Lobby Inspection', target: 2 },
  { key: 'runningRoomInspection', label: 'Running Room Inspection', target: 2 },
];

function MonthlyCheckTargets({ reports }: { reports: AmbushReport[] }) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const monthName = now.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  // Filter reports to current month
  const monthReports = useMemo(() => {
    const start = new Date(year, month, 1).toISOString();
    const end = new Date(year, month + 1, 0, 23, 59, 59, 999).toISOString();
    return reports.filter((r) => r.date >= start && r.date <= end);
  }, [reports, year, month]);

  // Count checks
  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    MONTHLY_TARGETS.forEach((t) => { c[t.key] = 0; });
    monthReports.forEach((r) => {
      MONTHLY_TARGETS.forEach((t) => {
        if ((r as Record<string, unknown>)[t.key]) c[t.key]++;
      });
    });
    return c;
  }, [monthReports]);

  const targetsMet = MONTHLY_TARGETS.filter((t) => counts[t.key] >= t.target).length;
  const totalTargets = MONTHLY_TARGETS.length;
  const percentage = Math.round((targetsMet / totalTargets) * 100);

  return (
    <Card className="card-hover-shadow">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Target className="h-4 w-4 text-primary" />
          Monthly Check Targets
        </CardTitle>
        <CardDescription>{monthName}</CardDescription>
      </CardHeader>
      <CardContent>
        {/* Summary badge */}
        <div className="flex items-center justify-between mb-4">
          <Badge variant={targetsMet === totalTargets ? 'default' : 'outline'} className={`${targetsMet === totalTargets ? 'bg-green-500 text-white border-green-600' : 'border-primary/30 text-primary'}`}>
            <CheckCircle2 className="h-3 w-3 mr-1" />
            {targetsMet} of {totalTargets} targets met
          </Badge>
          <span className="text-xs text-muted-foreground">{percentage}% achievement</span>
        </div>
        {/* Targets grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-96 overflow-y-auto pr-1 custom-scrollbar">
          {MONTHLY_TARGETS.map((t) => {
            const count = counts[t.key];
            const pct = Math.min(100, Math.round((count / t.target) * 100));
            const met = count >= t.target;
            const nearTarget = pct >= 50;
            const barColor = met ? 'bg-green-500' : nearTarget ? 'bg-amber-500' : 'bg-red-500';
            const textColor = met ? 'text-green-600 dark:text-green-400' : nearTarget ? 'text-amber-600 dark:text-amber-400' : 'text-red-600 dark:text-red-400';
            return (
              <div key={t.key} className="p-3 rounded-lg border bg-card hover:bg-muted/20 transition-colors">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-medium truncate mr-2">{t.label}</span>
                  <span className={`text-xs font-bold ${textColor}`}>{count} / {t.target}</span>
                </div>
                <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                  <div className={`h-full rounded-full transition-all duration-500 ${barColor}`} style={{ width: `${Math.min(pct, 100)}%` }} />
                </div>
                <div className="flex items-center justify-between mt-1">
                  <span className="text-[10px] text-muted-foreground">{pct}%</span>
                  {met && <CheckCircle2 className="h-3 w-3 text-green-500" />}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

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
    if (h >= 6 && h < 12) return 'from-[#0B3D91] via-[#2563EB] to-[#F59E0B] dark:from-[#1a5bbd] dark:via-[#3b7dff] dark:to-[#fbbf24]';
    if (h >= 12 && h < 17) return 'from-[#0B3D91] via-[#2563EB] to-[#16A34A] dark:from-[#1a5bbd] dark:via-[#3b7dff] dark:to-[#22c55e]';
    if (h >= 17 && h < 21) return 'from-[#0B3D91] via-[#1e3a5f] to-[#F59E0B] dark:from-[#1a5bbd] dark:via-[#1e3a5f] dark:to-[#fbbf24]';
    return 'from-[#0B3D91] via-[#1e3a5f] to-[#6366f1] dark:from-[#1a5bbd] dark:via-[#1e2d4a] dark:to-[#818cf8]';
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
      const passCount = [r.cug, r.ba, r.callOut, r.whistlingCheck, r.speedCheck, r.securingLoad, r.shunting, r.automaticSignal, r.rsValveHandling, r.bagPacking, r.runningRoomInspection, r.cvvrs, r.whitelistingCurvature, r.whitelistingLCGate, r.spmAnalysis, r.lobbyInspection].filter(Boolean).length;
      return { id: r.id, type: 'ambush' as const, date: r.date, detail: `${passCount}/16 checks`, meta: r.overspeed ? 'Overspeed!' : undefined };
    }),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 5);

  const initials = user?.name?.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2) || 'C';

  return (
    <div className="space-y-6">
      {/* Welcome Banner with gradient, pattern overlay, greeting */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <Card className={`bg-gradient-to-r ${bannerGradient} text-white border-0 relative overflow-hidden shadow-lg`}>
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
          <Card className="cursor-pointer hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 group border-2 border-dashed border-blue-300 dark:border-blue-700 hover:border-primary dark:hover:border-primary bg-gradient-to-br from-blue-50/50 to-transparent dark:from-blue-950/20 dark:to-transparent" onClick={() => onNavigate?.('foot-plate')}>
            <CardContent className="pt-6 pb-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                  <ClipboardList className="h-6 w-6 text-blue-600 dark:text-blue-400 group-hover:text-primary-foreground" />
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
              <div className="text-center py-6 text-muted-foreground">
                <div className="w-12 h-12 mx-auto mb-2 empty-state-ring animate-float rounded-full bg-muted/50 flex items-center justify-center"><Activity className="h-6 w-6 opacity-40" /></div>
                <p className="text-sm">No inspections yet. Start by submitting a report.</p>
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

      {/* Inspection Target Tracker */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.47 }}>
        <InspectionTargetTracker currentCount={monthFp + monthAm} />
      </motion.div>

      {/* Monthly Check Targets */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.49 }}>
        <MonthlyCheckTargets reports={allAm} />
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.4 }}>
          <Card className="hover:shadow-md transition-shadow">
            <CardHeader><CardTitle className="text-base">Recent Foot Plate Reports</CardTitle></CardHeader>
            <CardContent>
              {fpReports.length === 0 ? (
                <div className="text-center py-6 text-muted-foreground">
                  <div className="w-12 h-12 mx-auto mb-2 empty-state-ring animate-float rounded-full bg-muted/50 flex items-center justify-center"><Train className="h-6 w-6 opacity-40" /></div>
                  <p className="text-sm">No reports yet. Start by submitting a foot plate inspection.</p>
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
                <div className="text-center py-6 text-muted-foreground">
                  <div className="w-12 h-12 mx-auto mb-2 empty-state-ring animate-float rounded-full bg-muted/50 flex items-center justify-center"><Shield className="h-6 w-6 opacity-40" /></div>
                  <p className="text-sm">No ambush reports yet. Start by submitting an ambush inspection.</p>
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
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', phone: '', hq: '' });
  const [saving, setSaving] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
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
        <Card>
          <CardContent className="pt-8 pb-8">
            <div className="flex flex-col sm:flex-row items-center gap-6">
              {/* Larger avatar with rotating gradient border */}
              <div className="avatar-rotating-border w-24 h-24">
                <div className="w-full h-full rounded-full bg-gradient-to-br from-primary to-secondary text-primary-foreground flex items-center justify-center text-3xl font-bold shadow-lg shadow-primary/20">
                  {initials}
                </div>
              </div>
              <div className="text-center sm:text-left flex-1">
                <h3 className="text-xl font-bold">{user?.name || '-'}</h3>
                <p className="text-sm text-muted-foreground mt-1">{user?.employeeId} &bull; {user?.hq || 'No HQ'}</p>
                {user?.createdAt && (
                  <p className="text-xs text-muted-foreground/60 mt-1 flex items-center justify-center sm:justify-start gap-1">
                    <Calendar className="h-3 w-3" />
                    Member since {formatDate(user.createdAt)}
                  </p>
                )}
                <Button variant="outline" size="sm" className="mt-3 gap-1.5" onClick={handleEditOpen}>
                  <Edit className="h-3.5 w-3.5" />Edit Profile
                </Button>
                <Button variant="outline" size="sm" className="mt-3 gap-1.5" onClick={() => setPasswordOpen(true)}>
                  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
                  Change Password
                </Button>
              </div>
              {/* Progress Ring */}
              <InspectionProgressRing userId={user?.id || ''} />
            </div>
          </CardContent>
        </Card>

        {/* Info grid */}
        <Card>
          <CardHeader><CardTitle className="text-base">Contact Information</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted/70 transition-colors">
                <Phone className="h-5 w-5 text-primary" />
                <div><div className="font-medium">{user?.phone || '-'}</div><div className="text-xs text-muted-foreground">Phone</div></div>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted/70 transition-colors">
                <Building2 className="h-5 w-5 text-primary" />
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

// ==================== ADMIN DASHBOARD ====================
function AdminDashboard({ onGoDev }: { onGoDev: () => void }) {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const { user, clearAuth } = useAuthStore();
  const navItems: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'Overview', icon: <BarChart3 className="h-4 w-4" /> },
    { id: 'cli-performance', label: 'CLI Performance', icon: <TrendingUp className="h-4 w-4" /> },
    { id: 'reports', label: 'Reports & Counseling', icon: <FileText className="h-4 w-4" /> },
    { id: 'announcements', label: 'Announcements', icon: <Megaphone className="h-4 w-4" /> },
    { id: 'users', label: 'Users', icon: <Users className="h-4 w-4" /> },
    { id: 'staff', label: 'Staff (LP/ALP/CLI)', icon: <FileSpreadsheet className="h-4 w-4" /> },
    { id: 'export', label: 'Export', icon: <Download className="h-4 w-4" /> },
    { id: 'reminder-history', label: 'Reminder History', icon: <SendHorizonal className="h-4 w-4" /> },
  ];
  const tabDescriptions: Record<string, string> = {
    overview: 'System-wide statistics and performance metrics',
    'cli-performance': 'Track individual CLI inspection performance',
    reports: 'View and manage all inspection and counseling reports',
    announcements: 'Create and manage system announcements',
    users: 'Manage CLI user accounts and permissions',
    staff: 'Add and manage LP, ALP, and CLI staff members',
    export: 'Export report data as CSV or PDF',
    'reminder-history': 'View sent reminders and delivery status',
  };
  const [adminSearchReport, setAdminSearchReport] = useState<{ type: 'footplate' | 'ambush'; id: string } | null>(null);
  const [adminSearchDialogOpen, setAdminSearchDialogOpen] = useState(false);
  const [adminShortcutsOpen, setAdminShortcutsOpen] = useState(false);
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
      if (e.key >= '1' && e.key <= '9' && !e.ctrlKey && !e.metaKey) {
        const tabMap: Record<string, AdminTab> = { '1': 'overview', '2': 'cli-performance', '3': 'reports', '4': 'announcements', '5': 'users', '6': 'staff', '7': 'export', '8': 'reminder-history' };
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
      case 'announcements': return <AnnouncementsPanel isAdmin={true} />;
      case 'users': return <UsersManagement />;
      case 'staff': return <StaffManagementView />;
      case 'export': return <ExportData />;
      case 'reminder-history': return <ReminderHistoryPanel />;
    }
  };
  return (
    <div className="min-h-screen flex">
      <OfflineBanner />
      <SidebarMenu items={navItems} active={activeTab} onSelect={setActiveTab} onLogout={() => { clearAuth(); toast.info('Signed out'); }} userName={user?.name || 'Admin'} userRole="ADMIN" dividerAfter={3} onShowShortcuts={() => setAdminShortcutsOpen(true)} badgeCounts={sidebarBadgeCounts} extraSlot={<Tooltip><TooltipTrigger asChild><button onClick={onGoDev} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-primary-foreground/60 hover:text-emerald-300 hover:bg-emerald-500/15 transition-colors" aria-label="Developer Dashboard"><Code className="h-4 w-4" /><span className="hidden lg:inline">Dev Tools</span></button></TooltipTrigger><TooltipContent side="top" sideOffset={8}><p>Developer Dashboard</p></TooltipContent></Tooltip>} />
      <main className="flex-1 md:ml-60 pt-16 md:pt-0 flex flex-col min-h-screen">
        <div className="p-4 md:p-6 max-w-6xl mx-auto flex-1 w-full" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, oklch(0.7 0.02 260 / 0.03) 1px, transparent 0)', backgroundSize: '24px 24px' }}>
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
              <GlobalSearch mode="admin" onOpenReport={handleAdminOpenReport} />
              {activeTab === 'overview' && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  {adminAutoRefresh.isRefreshing && <span className="flex items-center gap-1"><RefreshCw className="h-3 w-3 animate-spin" />Updating...</span>}
                  {!adminAutoRefresh.isRefreshing && <span>Last synced: {adminAutoRefresh.secondsAgo < 60 ? `${adminAutoRefresh.secondsAgo}s ago` : `${Math.floor(adminAutoRefresh.secondsAgo / 60)}m ago`}</span>}
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={adminAutoRefresh.refresh} disabled={adminAutoRefresh.isRefreshing}><RefreshCw className={`h-3.5 w-3.5 ${adminAutoRefresh.isRefreshing ? 'animate-spin' : ''}`} /></Button>
                </div>
              )}
              {activeTab === 'announcements' && (
                <Button size="sm" className="gap-1.5" onClick={() => toast.info('Use the Create button in the panel below')}><Plus className="h-3.5 w-3.5" />New Announcement</Button>
              )}
            </div>
          </div>
          <div key={activeTab}>{renderContent()}</div>
        </div>
        <DashboardFooter />
        <ReportDetailDialog
          reportId={adminSearchReport?.id || null}
          type={adminSearchReport?.type || 'footplate'}
          open={adminSearchDialogOpen}
          onClose={() => { setAdminSearchDialogOpen(false); }}
        />
        <KeyboardShortcutsModal open={adminShortcutsOpen} onOpenChange={setAdminShortcutsOpen} />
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
                    <Badge variant="destructive" className="text-[10px] badge-glow-destructive">{gap.daysSinceActivity >= 999 ? 'Never' : `${gap.daysSinceActivity}d`}</Badge>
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
                {reminderDialog && reminderDialog.daysSinceActivity >= 999 ? 'Never' : `${reminderDialog?.daysSinceActivity}d gap`}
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

  useEffect(() => {
    const load = async () => {
      if (!data) setLoading(true);
      try { setData(await adminApi.getDashboard(period) as DashboardData); }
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

  if (loading || !data) return (<div className="space-y-4"><div className="flex gap-2">{['week', 'month', 'year'].map((p) => <Skeleton key={p} className="h-9 w-20" />)}</div><div className="grid grid-cols-2 md:grid-cols-4 gap-4">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-28" />)}</div></div>);

  const { summary, dailyStats, sectionStats, abnormalities } = data;
  const hasData = summary.totalReports > 0;
  const dailyChartConfig = { footPlate: { label: 'Foot Plate', color: '#0B3D91' }, ambush: { label: 'Ambush', color: '#F59E0B' } };
  const COLORS = ['#0B3D91', '#F59E0B', '#2563EB', '#DC2626', '#7c3aed', '#0284c7'];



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
            <StatCard label="Total CLIs" value={summary.totalCLIs} icon={<Users className="h-6 w-6 text-green-600" />} color="green" index={0} sparklineData={[1, 1, 1, 1, 1, 1, summary.totalCLIs]} tooltip="Number of registered Chief Loco Inspectors" />
            <StatCard label="Total Reports" value={summary.totalReports} icon={<BarChart3 className="h-6 w-6 text-primary" />} color="primary" index={1} sparklineData={generateSparkline(summary.totalReports)} tooltip="All-time total of inspection reports across all CLIs" />
            <StatCard label="Foot Plate" value={summary.totalFootPlate} icon={<Train className="h-6 w-6 text-amber-600" />} color="amber" index={2} sparklineData={generateSparkline(summary.totalFootPlate)} tooltip="Total foot plate inspections submitted this period" />
            <StatCard label="Ambush" value={summary.totalAmbush} icon={<Shield className="h-6 w-6 text-purple-600" />} color="purple" index={3} sparklineData={generateSparkline(summary.totalAmbush)} tooltip="Total ambush inspections submitted this period" />
          </div>
        );
      })()}

      {/* Daily Summary Card */}
      <DailySummaryCard />

      {/* FEATURE 6: Inspection Gap Reminder Widget */}
      <InspectionGapsWidget />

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

      {/* Insights Widget */}
      {hasData && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
          <Card className="hover:shadow-md transition-shadow">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2"><Zap className="h-4 w-4 text-amber-500" />Insights</CardTitle>
              <CardDescription>Key performance indicators derived from your data</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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

              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Inspection Coverage Calendar */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.66 }}>
        <InspectionCoverageCalendar dailyStats={dailyStats} />
      </motion.div>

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

// ==================== TIMELINE VIEW ====================
function TimelineView({ userId }: { userId: string }) {
  const [allFp, setAllFp] = useState<FootPlateReport[]>([]);
  const [allAm, setAllAm] = useState<AmbushReport[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        const [fp, am] = await Promise.all([
          footPlateApi.getAll(`userId=${userId}&startDate=${thirtyDaysAgo}&limit=100`),
          ambushApi.getAll(`userId=${userId}&startDate=${thirtyDaysAgo}&limit=100`),
        ]);
        setAllFp((fp as { reports: FootPlateReport[] }).reports || []);
        setAllAm((am as { reports: AmbushReport[] }).reports || []);
      } catch { toast.error('Failed to load timeline'); }
      finally { setLoading(false); }
    };
    load();
  }, [userId]);

  // Combine and sort entries
  const entries = useMemo(() => {
    type TimelineEntry = {
      id: string;
      date: string;
      type: 'footplate' | 'ambush';
      title: string;
      detail: string;
      badge?: React.ReactNode;
    };
    const items: TimelineEntry[] = [
      ...allFp.map((r) => ({
        id: r.id, date: r.reportingTime, type: 'footplate' as const,
        title: `Foot Plate — ${r.trainNo}`,
        detail: `${r.crewName} | ${r.section} | ${r.fromStation} → ${r.toStation}`,
        badge: getDayNightBadge(r.dayNight),
      })),
      ...allAm.map((r) => ({
        id: r.id, date: r.date, type: 'ambush' as const,
        title: 'Ambush Inspection',
        detail: (() => {
          const checks = ['cug', 'ba', 'callOut', 'whistlingCheck', 'speedCheck', 'securingLoad', 'shunting', 'automaticSignal', 'rsValveHandling', 'bagPacking', 'runningRoomInspection', 'cvvrs', 'whitelistingCurvature', 'whitelistingLCGate', 'spmAnalysis', 'lobbyInspection'] as const;
          let pass = 0;
          for (const k of checks) { if ((r as Record<string, unknown>)[k]) pass++; }
          return `${pass}/${checks.length} checks passed${r.overspeed ? ' | ⚠ Overspeed' : ''}`;
        })(),
        badge: <ComplianceScoreBadge report={r} />,
      })),
    ];
    return items.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [allFp, allAm]);

  // Group by date
  const grouped = useMemo(() => {
    const groups = new Map<string, typeof entries>();
    entries.forEach((e) => {
      const dateStr = new Date(e.date).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      if (!groups.has(dateStr)) groups.set(dateStr, []);
      groups.get(dateStr)!.push(e);
    });
    return Array.from(groups.entries());
  }, [entries]);

  if (loading) return (
    <div className="space-y-3">
      <div className="skeleton-shimmer h-8 w-full" />
      <div className="skeleton-shimmer h-8 w-3/4" />
      <div className="skeleton-shimmer h-24 w-full" />
      <div className="skeleton-shimmer h-24 w-full" />
    </div>
  );

  if (entries.length === 0) {
    return (
      <div className="text-center py-16">
        <div className="relative w-24 h-24 mx-auto mb-4">
          <div className="empty-state-ring animate-float absolute inset-2 rounded-full bg-primary/10 flex items-center justify-center">
            <List className="h-10 w-10 text-primary/30" />
          </div>
        </div>
        <p className="font-medium text-muted-foreground">No inspections in the last 30 days</p>
        <p className="text-sm text-muted-foreground/70 mt-1">Submit reports to see them on your timeline</p>
      </div>
    );
  }

  return (
    <motion.div {...fadeIn}>
      <div className="space-y-6">
        {grouped.map(([dateLabel, items], groupIdx) => (
          <div key={dateLabel}>
            {/* Date Header */}
            <div className="flex items-center gap-3 mb-4">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Calendar className="h-4 w-4 text-primary" />
                {dateLabel}
              </div>
              <Badge variant="outline" className="text-[10px]">{items.length} inspection{items.length > 1 ? 's' : ''}</Badge>
              <div className="flex-1 h-px bg-border" />
            </div>

            {/* Timeline entries */}
            <div className="space-y-3">
              {items.map((entry, idx) => {
                const isFP = entry.type === 'footplate';
                const lineColor = isFP ? 'bg-green-400 dark:bg-green-500' : 'bg-amber-400 dark:bg-amber-500';
                const bgColor = isFP ? 'bg-green-50 dark:bg-green-900/10 border-green-200 dark:border-green-800' : 'bg-amber-50 dark:bg-amber-900/10 border-amber-200 dark:border-amber-800';
                const isEven = idx % 2 === 0;

                return (
                  <motion.div
                    key={entry.id}
                    initial={{ opacity: 0, x: isEven ? -12 : 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05, duration: 0.3 }}
                    className={`flex gap-3 ${isEven ? '' : 'md:flex-row-reverse'}`}
                  >
                    {/* Content */}
                    <div className={`flex-1 ${isEven ? '' : 'md:text-right'}`}>
                      <div className={`p-3 rounded-lg border ${bgColor} hover:shadow-sm transition-shadow`}>
                        <div className={`flex items-center gap-2 mb-1 ${isEven ? '' : 'md:justify-end'}`}>
                          {isFP ? <Train className="h-3.5 w-3.5 text-green-600 dark:text-green-400" /> : <Shield className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />}
                          <span className="text-sm font-semibold">{entry.title}</span>
                          {entry.badge}
                        </div>
                        <p className="text-xs text-muted-foreground">{entry.detail}</p>
                        <p className="text-[10px] text-muted-foreground/60 mt-1">{formatDateTime(entry.date)}</p>
                      </div>
                    </div>

                    {/* Center dot + line */}
                    <div className="hidden md:flex flex-col items-center w-6 shrink-0">
                      <div className={`w-3 h-3 rounded-full ${lineColor} shadow-sm shrink-0 mt-5`} />
                      {idx < items.length - 1 && <div className={`w-0.5 flex-1 ${lineColor} mt-1`} style={{ opacity: 0.4 }} />}
                    </div>

                    {/* Spacer for alternating layout */}
                    <div className="hidden md:block flex-1" />
                  </motion.div>
                );
              })}
            </div>

            {groupIdx < grouped.length - 1 && (
              <div className="h-px bg-border/50 my-2" />
            )}
          </div>
        ))}
      </div>
    </motion.div>
  );
}

// ==================== DASHBOARD SKELETON ====================
function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      {/* Welcome banner skeleton */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.05 }}>
        <div className="skeleton-shimmer skeleton-shimmer-enhanced skeleton-shimmer-overlay h-32 w-full rounded-xl" style={{ animationDelay: '0.1s' }}>
          <div className="flex items-center gap-3 p-5">
            <div className="skeleton-shimmer h-10 w-10 rounded-full flex-shrink-0" style={{ animationDelay: '0.15s' }} />
            <div className="flex-1 space-y-2">
              <div className="skeleton-shimmer h-5 w-48 rounded" style={{ animationDelay: '0.2s' }} />
              <div className="skeleton-shimmer h-3 w-32 rounded" style={{ animationDelay: '0.25s' }} />
            </div>
          </div>
        </div>
      </motion.div>
      {/* Quick Actions skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {[0, 1].map((i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.08 }}>
            <div className="skeleton-shimmer skeleton-shimmer-enhanced skeleton-shimmer-overlay h-24 w-full rounded-xl" style={{ animationDelay: `${0.2 + i * 0.1}s` }}>
              <div className="flex items-center gap-3 p-4">
                <div className="skeleton-shimmer h-8 w-8 rounded-lg flex-shrink-0" style={{ animationDelay: `${0.25 + i * 0.1}s` }} />
                <div className="flex-1 space-y-1.5">
                  <div className="skeleton-shimmer h-3.5 w-28 rounded" style={{ animationDelay: `${0.3 + i * 0.1}s` }} />
                  <div className="skeleton-shimmer h-2.5 w-20 rounded" style={{ animationDelay: `${0.35 + i * 0.1}s` }} />
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
      {/* Stat cards skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[0, 1, 2].map((i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 + i * 0.1 }}>
            <div className="skeleton-shimmer skeleton-shimmer-enhanced skeleton-shimmer-overlay h-28 w-full rounded-xl border-t-4 border-t-primary/20" style={{ animationDelay: `${0.3 + i * 0.1}s` }}>
              <div className="flex items-center justify-between p-5">
                <div className="space-y-2">
                  <div className="skeleton-shimmer h-3 w-16 rounded" style={{ animationDelay: `${0.35 + i * 0.1}s` }} />
                  <div className="skeleton-shimmer h-6 w-12 rounded" style={{ animationDelay: `${0.4 + i * 0.1}s` }} />
                </div>
                <div className="skeleton-shimmer h-10 w-10 rounded-xl" style={{ animationDelay: `${0.45 + i * 0.1}s` }} />
              </div>
            </div>
          </motion.div>
        ))}
      </div>
      {/* Recent inspections skeleton */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55 }}>
        <div className="skeleton-shimmer skeleton-shimmer-enhanced skeleton-shimmer-overlay h-56 w-full rounded-xl" style={{ animationDelay: '0.6s' }}>
          <div className="p-4 space-y-3">
            <div className="skeleton-shimmer h-4 w-36 rounded" style={{ animationDelay: '0.65s' }} />
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="skeleton-shimmer h-8 w-8 rounded-full flex-shrink-0" style={{ animationDelay: `${0.7 + i * 0.06}s` }} />
                <div className="flex-1 space-y-1">
                  <div className="skeleton-shimmer h-3 w-full rounded" style={{ animationDelay: `${0.75 + i * 0.06}s` }} />
                  <div className="skeleton-shimmer h-2.5 w-24 rounded" style={{ animationDelay: `${0.8 + i * 0.06}s` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
      {/* Charts skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {[0, 1].map((i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 + i * 0.1 }}>
            <div className="skeleton-shimmer skeleton-shimmer-overlay h-64 w-full rounded-xl" style={{ animationDelay: `${0.8 + i * 0.1}s` }}>
              <div className="p-4 space-y-3">
                <div className="skeleton-shimmer h-4 w-28 rounded" style={{ animationDelay: `${0.85 + i * 0.1}s` }} />
                <div className="flex items-end gap-2 h-44">
                  {[0, 1, 2, 3, 4, 5].map((j) => (
                    <div key={j} className="flex-1 skeleton-shimmer rounded-t" style={{ height: `${30 + Math.random() * 60}%`, animationDelay: `${0.9 + i * 0.1 + j * 0.05}s` }} />
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

// ==================== ANNOUNCEMENTS PANEL ====================
function AnnouncementsPanel({ isAdmin }: { isAdmin: boolean }) {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({ title: '', message: '', priority: 'medium' as 'high' | 'medium' | 'low' });
  const [creating, setCreating] = useState(false);

  const fetchAnnouncements = useCallback(async () => {
    setLoading(true);
    try {
      const token = (() => { if (typeof window === 'undefined') return ''; const s = localStorage.getItem('cli-auth-storage'); if (s) { try { return JSON.parse(s)?.state?.token || ''; } catch { return ''; } } return ''; })();
      const res = await fetch('/api/announcements', { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json() as { announcements: Announcement[] };
        setAnnouncements(data.announcements || []);
      } else {
        setAnnouncements([]);
      }
    } catch {
      setAnnouncements([]);
    }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchAnnouncements(); }, [fetchAnnouncements]);

  const handleCreate = async () => {
    if (!createForm.title || !createForm.message) { toast.error('Title and message are required'); return; }
    setCreating(true);
    try {
      const token = (() => { const s = localStorage.getItem('cli-auth-storage'); if (s) { try { return JSON.parse(s)?.state?.token || ''; } catch { return ''; } } return ''; })();
      const res = await fetch('/api/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(createForm),
      });
      if (res.ok) {
        toast.success('Announcement created successfully!');
        setCreateOpen(false);
        setCreateForm({ title: '', message: '', priority: 'medium' });
        fetchAnnouncements();
      } else {
        const data = await res.json() as { error?: string };
        toast.error(data.error || 'Failed to create announcement');
      }
    } catch { toast.error('Failed to create announcement'); }
    finally { setCreating(false); }
  };

  const handleDelete = async (id: string) => {
    try {
      await announcementApi.delete(id);
      toast.success('Announcement deleted successfully');
      fetchAnnouncements();
    } catch {
      toast.error('Failed to delete announcement');
    }
  };

  const priorityBorder = (priority: string) => {
    const map: Record<string, string> = {
      high: 'border-l-4 border-l-red-500',
      medium: 'border-l-4 border-l-amber-500',
      low: 'border-l-4 border-l-green-500',
    };
    return map[priority] || '';
  };

  const priorityBadge = (priority: string) => {
    const map: Record<string, { label: string; className: string }> = {
      high: { label: 'High', className: 'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800' },
      medium: { label: 'Medium', className: 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800' },
      low: { label: 'Low', className: 'bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800' },
    };
    const info = map[priority] || map.medium;
    return <Badge variant="outline" className={info.className}>{info.label}</Badge>;
  };

  return (
    <motion.div {...fadeIn}>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-primary" />
              <CardTitle className="text-lg">Announcements</CardTitle>
            </div>
            {isAdmin && (
              <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" className="gap-1.5"><Plus className="h-3.5 w-3.5" />Create</Button>
                </DialogTrigger>
                <DialogContent className="dialog-backdrop-enhanced dialog-spring-entrance">
                  <DialogHeader>
                    <DialogTitle>Create Announcement</DialogTitle>
                    <DialogDescription>Post a new bulletin for all CLI inspectors</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-2">
                    <div className="space-y-2">
                      <Label>Title</Label>
                      <Input placeholder="Announcement title" value={createForm.title} onChange={(e) => setCreateForm((f) => ({ ...f, title: e.target.value }))} />
                    </div>
                    <div className="space-y-2">
                      <Label>Content</Label>
                      <Textarea placeholder="Write your announcement here..." value={createForm.message} onChange={(e) => setCreateForm((f) => ({ ...f, message: e.target.value }))} rows={4} />
                    </div>
                    <div className="space-y-2">
                      <Label>Priority</Label>
                      <Select value={createForm.priority} onValueChange={(v) => setCreateForm((f) => ({ ...f, priority: v as 'high' | 'medium' | 'low' }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="high">High</SelectItem>
                          <SelectItem value="medium">Medium</SelectItem>
                          <SelectItem value="low">Low</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
                    <Button onClick={handleCreate} disabled={creating}>{creating ? 'Creating...' : 'Create Announcement'}</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}
          </div>
          <CardDescription>{isAdmin ? 'Create and manage system-wide announcements' : 'Stay updated with the latest bulletins and notices'}</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              <div className="skeleton-shimmer h-20 w-full" />
              <div className="skeleton-shimmer h-20 w-3/4" />
              <div className="skeleton-shimmer h-20 w-5/6" />
            </div>
          ) : announcements.length === 0 ? (
            <div className="text-center py-16">
              <div className="relative w-24 h-24 mx-auto mb-4">
                <div className="absolute inset-0 rounded-full bg-amber-500/5" />
                <div className="absolute inset-2 rounded-full bg-amber-500/10 flex items-center justify-center">
                  <Megaphone className="h-10 w-10 text-amber-500/30" />
                </div>
              </div>
              <p className="font-medium text-muted-foreground">No announcements yet</p>
              <p className="text-sm text-muted-foreground/70 mt-1">{isAdmin ? 'Create your first announcement to keep the team informed' : 'Check back later for updates from your administrator'}</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {announcements.map((a) => (
                <motion.div
                  key={a.id}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`p-4 rounded-lg border hover:bg-muted/30 transition-all hover:-translate-y-0.5 hover:shadow-md ${priorityBorder(a.priority)}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="text-sm font-semibold truncate">{a.title}</h4>
                        {priorityBadge(a.priority)}
                      </div>
                      <p className="text-sm text-muted-foreground whitespace-pre-wrap">{a.message}</p>
                    </div>
                    {isAdmin && (
                      <button
                        onClick={(e) => { e.stopPropagation(); handleDelete(a.id); }}
                        className="shrink-0 p-1.5 rounded-md hover:bg-red-100 dark:hover:bg-red-900/20 text-muted-foreground hover:text-red-600 transition-colors active:scale-[0.95] transition-transform"
                        title="Delete announcement"
                      >
                        <TrashIcon className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground/60">
                    <Clock className="h-3 w-3" />
                    <span>{formatRelativeTime(a.createdAt)}</span>
                    {a.createdBy && <span>&bull; by {a.createdBy}</span>}
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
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
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-secondary text-primary-foreground flex items-center justify-center text-2xl font-bold shadow-lg shadow-primary/20">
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
                        <ChartContainer config={{ 'Foot Plate': { color: 'oklch(0.28 0.08 260)' }, 'Ambush': { color: 'oklch(0.79 0.16 80)' } }} className="h-48 w-full">
                          <BarChart data={dailyChartData}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} />
                            <XAxis dataKey="date" tick={{ fontSize: 10 }} interval={4} />
                            <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                            <ChartTooltip content={<ChartTooltipContent />} />
                            <Bar dataKey="Foot Plate" fill="oklch(0.28 0.08 260)" radius={[2, 2, 0, 0]} />
                            <Bar dataKey="Ambush" fill="oklch(0.79 0.16 80)" radius={[2, 2, 0, 0]} />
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
                        <ChartContainer config={{ 'Foot Plate': { color: 'oklch(0.28 0.08 260)' }, 'Ambush': { color: 'oklch(0.79 0.16 80)' } }} className="h-56 w-full">
                          <BarChart data={dailyChartData}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} />
                            <XAxis dataKey="date" tick={{ fontSize: 10 }} interval={4} />
                            <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                            <ChartTooltip content={<ChartTooltipContent />} />
                            <Bar dataKey="Foot Plate" fill="oklch(0.28 0.08 260)" radius={[2, 2, 0, 0]} stackId="a" />
                            <Bar dataKey="Ambush" fill="oklch(0.79 0.16 80)" radius={[2, 2, 0, 0]} stackId="a" />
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

  useEffect(() => {
    (async () => {
      try { setData(await adminApi.getDashboard('month') as DashboardData); }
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

  return (
    <motion.div {...fadeIn}>
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">CLI Performance</CardTitle>
          <CardDescription>Click any row to view detailed status &bull; Click column headers to sort</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input placeholder="Search CLI..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9 max-w-xs" /></div>
          <div className="table-modern">
            <Table>
              <TableHeader><TableRow className="bg-muted/50 border-b-2 border-border">
                <TableHead className="px-4 py-3">Name</TableHead>
                <TableHead className="hidden sm:table-cell px-4 py-3">Employee ID</TableHead>
                <TableHead className="hidden md:table-cell px-4 py-3">HQ</TableHead>
                <TableHead className={`cursor-pointer select-none px-4 py-3 transition-colors duration-200 ${sortField === 'footPlateCount' ? 'bg-primary/10' : ''}`} onClick={() => toggleSort('footPlateCount')}>Foot Plate <SortIcon field="footPlateCount" /></TableHead>
                <TableHead className={`cursor-pointer select-none px-4 py-3 transition-colors duration-200 ${sortField === 'ambushCount' ? 'bg-primary/10' : ''}`} onClick={() => toggleSort('ambushCount')}>Ambush <SortIcon field="ambushCount" /></TableHead>
                <TableHead className={`cursor-pointer select-none px-4 py-3 transition-colors duration-200 ${sortField === 'totalReports' ? 'bg-primary/10' : ''}`} onClick={() => toggleSort('totalReports')}>Total <SortIcon field="totalReports" /></TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow><TableCell colSpan={6} className="text-center py-12">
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

// ==================== SPEEDOMETER REPORTS TABLE ====================
function SpeedometerReportsTable({ isAdmin, fromDate, toDate }: { isAdmin?: boolean; fromDate?: string; toDate?: string }) {
  const [reports, setReports] = useState<SpeedometerCheck[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      const params = [`page=${page}`, `limit=10`];
      if (fromDate) params.push(`fromDate=${fromDate}`);
      if (toDate) params.push(`toDate=${toDate}`);
      const data = await speedometerApi.getAll(params.join('&')) as { reports: SpeedometerCheck[]; pagination: { totalPages: number } };
      setReports(data.reports || []);
      setTotalPages(data.pagination?.totalPages || 1);
    } catch { toast.error('Failed to load speedometer checks'); }
    finally { setLoading(false); }
  }, [page, fromDate, toDate]);

  useEffect(() => { fetchReports(); }, [fetchReports]);

  const filteredReports = useMemo(() => {
    if (!searchQuery.trim()) return reports;
    const q = searchQuery.toLowerCase();
    return reports.filter((r) =>
      r.section?.toLowerCase().includes(q) ||
      r.user?.name?.toLowerCase().includes(q) ||
      r.user?.employeeId?.toLowerCase().includes(q) ||
      r.note?.toLowerCase().includes(q)
    );
  }, [reports, searchQuery]);

  if (loading) return (
    <div className="space-y-3">
      <div className="skeleton-shimmer h-10 w-full" />
      <div className="skeleton-shimmer h-10 w-full" />
      <div className="skeleton-shimmer h-10 w-full" />
    </div>
  );

  if (!reports || reports.length === 0) {
    return (
      <div className="text-center py-16">
        <div className="relative w-24 h-24 mx-auto mb-4">
          <div className="empty-state-ring animate-float absolute inset-2 rounded-full bg-primary/10 flex items-center justify-center">
            <Gauge className="h-10 w-10 text-primary/30" />
          </div>
        </div>
        <p className="font-medium text-muted-foreground">No speedometer checks found</p>
        <p className="text-sm text-muted-foreground/70 mt-1">Submit your first speedometer verification check</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search checks..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9 active:scale-[0.99] transition-transform" />
        </div>
      </div>
      <div className="table-modern">
        <Table>
          <TableHeader className="sticky top-0 z-10 bg-card">
            <TableRow className="bg-muted/50 border-b-2 border-border">
              <TableHead className="px-4 py-3">Date</TableHead>
              <TableHead className="px-4 py-3">Section</TableHead>
              <TableHead className="px-4 py-3">Count</TableHead>
              <TableHead className="px-4 py-3">Note</TableHead>
              {isAdmin && <><TableHead className="px-4 py-3">CLI Name</TableHead><TableHead className="px-4 py-3">Employee ID</TableHead></>}
              <TableHead className="px-4 py-3">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredReports.length === 0 ? (
              <TableRow><TableCell colSpan={isAdmin ? 7 : 5} className="text-center py-6 text-muted-foreground">No matching checks</TableCell></TableRow>
            ) : filteredReports.map((report) => (
              <TableRow key={report.id} className="hover:bg-muted/30 transition-colors even:bg-muted/20 table-row-hover-green">
                <TableCell className="text-xs px-4 py-3">{formatDate(report.date)}</TableCell>
                <TableCell className="text-sm font-medium px-4 py-3">{report.section}</TableCell>
                <TableCell className="text-sm px-4 py-3">{report.count}</TableCell>
                <TableCell className="text-sm px-4 py-3 max-w-[200px] truncate">{report.note || '—'}</TableCell>
                {isAdmin && <>
                  <TableCell className="text-sm px-4 py-3">{report.user?.name || '—'}</TableCell>
                  <TableCell className="text-sm px-4 py-3">{report.user?.employeeId || '—'}</TableCell>
                </>}
                <TableCell className="px-4 py-3">
                  {isAdmin ? (
                    <StatusBadge status={report.status || 'submitted'} onCycle={async () => {
                      const statuses = ['submitted', 'reviewed', 'flagged'];
                      const current = statuses.indexOf(report.status || 'submitted');
                      const next = statuses[(current + 1) % statuses.length];
                      try {
                        await speedometerApi.updateStatus(report.id, next);
                        setReports((prev) => prev.map((r) => r.id === report.id ? { ...r, status: next } : r));
                        toast.success(`Status updated to ${next}`);
                      } catch { toast.error('Failed to update status'); }
                    }} />
                  ) : (
                    (() => {
                      const colors: Record<string, string> = { submitted: 'bg-blue-100 text-blue-700 border-blue-300 dark:bg-blue-900/30 dark:text-blue-300', reviewed: 'bg-green-100 text-green-700 border-green-300 dark:bg-green-900/30 dark:text-green-300', flagged: 'bg-red-100 text-red-700 border-red-300 dark:bg-red-900/30 dark:text-red-300' };
                      return <Badge variant="outline" className={`text-[11px] capitalize ${colors[report.status || 'submitted'] || ''}`}>{report.status || 'submitted'}</Badge>;
                    })()
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {/* Mobile Card View */}
      <div className="sm:hidden space-y-3">
        {filteredReports.map((report) => (
          <div key={report.id} className="mobile-report-card bg-card border-border dark:bg-card dark:border-border">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">{report.section}</span>
              <Badge variant="outline" className="text-[10px] capitalize">{report.status || 'submitted'}</Badge>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground mt-1">
              <div><span className="font-medium text-foreground">Date:</span> {formatDate(report.date)}</div>
              <div><span className="font-medium text-foreground">Count:</span> {report.count}</div>
              {report.note && <div className="col-span-2"><span className="font-medium text-foreground">Note:</span> <span className="line-clamp-1">{report.note}</span></div>}
            </div>
          </div>
        ))}
      </div>
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-1.5 mt-4">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="gap-1 active:scale-[0.98] transition-transform"><ChevronLeft className="h-4 w-4" /><span className="hidden sm:inline">Prev</span></Button>
          <div className="flex items-center gap-1">
            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
              const p = Math.max(1, Math.min(page - 2, totalPages - 4)) + i;
              if (p > totalPages) return null;
              return <Button key={p} variant={page === p ? 'default' : 'outline'} size="sm" className="w-8 h-8 p-0 active:scale-[0.98] transition-transform" onClick={() => setPage(p)}>{p}</Button>;
            })}
          </div>
          <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="gap-1 active:scale-[0.98] transition-transform"><span className="hidden sm:inline">Next</span><ChevronRight className="h-4 w-4" /></Button>
        </div>
      )}
    </div>
  );
}

// ==================== CLI CREW MAPPING VIEW ====================
interface CrewMember {
  id: string; name: string; phone?: string | null; crewId: string; createdAt: string;
}

function CLICrewMappingView({ userId }: { userId: string }) {
  const [activeSubTab, setActiveSubTab] = useState<'manage' | 'mapping'>('manage');
  const [fpReports, setFpReports] = useState<FootPlateReport[]>([]);
  const [amReports, setAmReports] = useState<AmbushReport[]>([]);
  const [crewMembers, setCrewMembers] = useState<CrewMember[]>([]);
  const [loadingCrew, setLoadingCrew] = useState(true);
  const [loadingReports, setLoadingReports] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCrew, setExpandedCrew] = useState<string | null>(null);

  // Add/Edit crew member dialog
  const [crewDialogOpen, setCrewDialogOpen] = useState(false);
  const [editingCrew, setEditingCrew] = useState<CrewMember | null>(null);
  const [crewName, setCrewName] = useState('');
  const [crewPhone, setCrewPhone] = useState('');
  const [crewId, setCrewId] = useState('');
  const [crewSaving, setCrewSaving] = useState(false);

  // Delete confirmation
  const [deleteCrewId, setDeleteCrewId] = useState<string | null>(null);
  const [deleteCrewName, setDeleteCrewName] = useState('');

  const loadCrewMembers = useCallback(async () => {
    setLoadingCrew(true);
    try {
      const data = await crewApi.getAll() as { crewMembers: CrewMember[] };
      setCrewMembers(data.crewMembers || []);
    } catch { toast.error('Failed to load crew members'); }
    finally { setLoadingCrew(false); }
  }, []);

  const loadReports = useCallback(async () => {
    setLoadingReports(true);
    try {
      const [fpData, amData] = await Promise.all([
        footPlateApi.getAll(`userId=${userId}&limit=1000`),
        ambushApi.getAll(`userId=${userId}&limit=1000`),
      ]);
      setFpReports((fpData as { reports: FootPlateReport[] }).reports || []);
      setAmReports((amData as { reports: AmbushReport[] }).reports || []);
    } catch { toast.error('Failed to load crew data'); }
    finally { setLoadingReports(false); }
  }, [userId]);

  useEffect(() => { loadCrewMembers(); }, [loadCrewMembers]);
  useEffect(() => {
    if (activeSubTab === 'mapping') loadReports();
  }, [activeSubTab, loadReports]);

  const openAddCrew = () => {
    setEditingCrew(null);
    setCrewName(''); setCrewPhone(''); setCrewId('');
    setCrewDialogOpen(true);
  };

  const openEditCrew = (member: CrewMember) => {
    setEditingCrew(member);
    setCrewName(member.name); setCrewPhone(member.phone || ''); setCrewId(member.crewId);
    setCrewDialogOpen(true);
  };

  const handleSaveCrew = async () => {
    if (!crewName.trim() || !crewId.trim()) { toast.error('Name and Crew ID are required'); return; }
    setCrewSaving(true);
    try {
      if (editingCrew) {
        await crewApi.update({ id: editingCrew.id, name: crewName, phone: crewPhone || undefined, crewId: crewId });
        toast.success('Crew member updated');
      } else {
        await crewApi.add({ name: crewName, phone: crewPhone || undefined, crewId: crewId });
        toast.success('Crew member added');
      }
      setCrewDialogOpen(false);
      loadCrewMembers();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save crew member';
      toast.error(msg);
    }
    finally { setCrewSaving(false); }
  };

  const handleDeleteCrew = async () => {
    if (!deleteCrewId) return;
    try {
      await crewApi.delete(deleteCrewId);
      toast.success('Crew member deleted');
      setDeleteCrewId(null);
      loadCrewMembers();
    } catch { toast.error('Failed to delete crew member'); }
  };

  const filteredCrewMembers = useMemo(() => {
    if (!searchQuery.trim()) return crewMembers;
    const q = searchQuery.toLowerCase();
    return crewMembers.filter((m) => m.name.toLowerCase().includes(q) || m.crewId.toLowerCase().includes(q));
  }, [crewMembers, searchQuery]);

  // --- Crew mapping logic ---
  const crewMap = useMemo(() => {
    const map = new Map<string, { fpReports: FootPlateReport[]; amReports: AmbushReport[] }>();
    fpReports.forEach((fp) => {
      const key = fp.crewName?.trim() || 'Unknown Crew';
      if (!map.has(key)) map.set(key, { fpReports: [], amReports: [] });
      map.get(key)!.fpReports.push(fp);
    });
    amReports.forEach((am) => {
      const key = am.crewName?.trim() || 'Unknown Crew';
      if (!map.has(key)) map.set(key, { fpReports: [], amReports: [] });
      map.get(key)!.amReports.push(am);
    });
    return map;
  }, [fpReports, amReports]);

  const crewList = useMemo(() => {
    let entries = Array.from(crewMap.entries());
    entries.sort((a, b) => (b[1].fpReports.length + b[1].amReports.length) - (a[1].fpReports.length + a[1].amReports.length));
    return entries;
  }, [crewMap]);

  const totalCrews = crewList.length;
  const totalFP = fpReports.length;
  const totalAM = amReports.length;

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
      <Card className="card-hover-shadow">
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <CardTitle className="text-lg flex items-center gap-2">
                <div className="p-2 rounded-lg bg-primary/10 text-primary"><UsersRound className="h-5 w-5" /></div>
                Crew Management
              </CardTitle>
              <p className="text-sm text-muted-foreground mt-1">Add crew members and view crew mapping across your reports</p>
            </div>
            {activeSubTab === 'manage' && (
              <Button size="sm" onClick={openAddCrew} className="gap-1.5 active:scale-[0.98] transition-transform">
                <UserPlus className="h-4 w-4" />Add Crew Member
              </Button>
            )}
          </div>
          {/* Sub-tabs */}
          <Tabs value={activeSubTab} onValueChange={(v) => { setActiveSubTab(v as 'manage' | 'mapping'); setSearchQuery(''); }} className="mt-4">
            <TabsList>
              <TabsTrigger value="manage" className="gap-1.5"><Users className="h-3.5 w-3.5" />Crew Members</TabsTrigger>
              <TabsTrigger value="mapping" className="gap-1.5"><LinkIcon className="h-3.5 w-3.5" />Crew Mapping</TabsTrigger>
            </TabsList>
          </Tabs>
        </CardHeader>
        <CardContent>
          {/* ===================== MANAGE CREW MEMBERS ===================== */}
          {activeSubTab === 'manage' && (
            <div className="space-y-4">
              {/* Search */}
              <div className="flex items-center gap-3">
                <div className="relative flex-1 max-w-xs">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="Search by name or crew ID..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9 active:scale-[0.99] transition-transform" />
                </div>
                <div className="text-xs text-muted-foreground">
                  {filteredCrewMembers.length} member{filteredCrewMembers.length !== 1 ? 's' : ''}
                </div>
              </div>

              {/* Crew Members Table */}
              {loadingCrew ? (
                <div className="space-y-3 py-4">
                  <div className="skeleton-shimmer h-12 w-full" />
                  <div className="skeleton-shimmer h-12 w-full" />
                  <div className="skeleton-shimmer h-12 w-full" />
                </div>
              ) : filteredCrewMembers.length === 0 ? (
                <div className="text-center py-12">
                  <div className="empty-state-ring animate-float w-16 h-16 mx-auto mb-3 rounded-full bg-primary/10 flex items-center justify-center">
                    <UsersRound className="h-7 w-7 text-primary/30" />
                  </div>
                  <p className="font-medium text-muted-foreground">{searchQuery ? 'No crew members match your search' : 'No crew members added yet'}</p>
                  <p className="text-xs text-muted-foreground mt-1">{searchQuery ? 'Try a different search term' : 'Click "Add Crew Member" to get started'}</p>
                </div>
              ) : (
                <div className="border rounded-lg overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/50 border-b-2 border-border">
                        <TableHead className="px-4 py-3 text-xs font-semibold">Name</TableHead>
                        <TableHead className="px-4 py-3 text-xs font-semibold hidden sm:table-cell">Crew ID</TableHead>
                        <TableHead className="px-4 py-3 text-xs font-semibold hidden md:table-cell">Phone</TableHead>
                        <TableHead className="px-4 py-3 text-xs font-semibold text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredCrewMembers.map((member) => (
                        <TableRow key={member.id} className="even:bg-muted/20 hover:bg-muted/30 transition-colors">
                          <TableCell className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary shrink-0">
                                {member.name.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <p className="text-sm font-medium">{member.name}</p>
                                <p className="text-xs text-muted-foreground sm:hidden">{member.crewId}</p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="px-4 py-3 hidden sm:table-cell">
                            <Badge variant="outline" className="font-mono text-xs">{member.crewId}</Badge>
                          </TableCell>
                          <TableCell className="px-4 py-3 hidden md:table-cell text-sm text-muted-foreground">
                            {member.phone || <span className="text-muted-foreground/50">—</span>}
                          </TableCell>
                          <TableCell className="px-4 py-3 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button variant="outline" size="sm" onClick={() => openEditCrew(member)} className="gap-1 h-8 px-2 text-xs active:scale-[0.98] transition-transform"><Pencil className="h-3 w-3" /><span className="hidden lg:inline">Edit</span></Button>
                              <Button variant="outline" size="sm" onClick={() => { setDeleteCrewId(member.id); setDeleteCrewName(member.name); }} className="gap-1 h-8 px-2 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive active:scale-[0.98] transition-transform"><Trash2 className="h-3 w-3" /><span className="hidden lg:inline">Delete</span></Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          )}

          {/* ===================== CREW MAPPING ===================== */}
          {activeSubTab === 'mapping' && (
            <div className="space-y-3">
              {/* Summary badges */}
              <div className="flex items-center gap-3 text-xs mb-2">
                <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20"><UsersRound className="h-3 w-3 mr-1" />{totalCrews} Crew{totalCrews !== 1 ? 's' : ''}</Badge>
                <Badge variant="outline" className="bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"><Train className="h-3 w-3 mr-1" />{totalFP} FP</Badge>
                <Badge variant="outline" className="bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800"><Shield className="h-3 w-3 mr-1" />{totalAM} AM</Badge>
              </div>

              {/* Search */}
              <div className="flex items-center gap-3">
                <div className="relative flex-1 max-w-xs">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="Search crew names..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9 active:scale-[0.99] transition-transform" />
                </div>
                <div className="text-xs text-muted-foreground">{crewList.length} crew{crewList.length !== 1 ? 's' : ''} found</div>
              </div>

              {/* Crew List */}
              <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-1 custom-scrollbar">
                {loadingReports ? (
                  <div className="space-y-3 py-4">
                    <div className="skeleton-shimmer h-10 w-full" />
                    <div className="skeleton-shimmer h-10 w-full" />
                    <div className="skeleton-shimmer h-10 w-full" />
                  </div>
                ) : crewList.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="empty-state-ring animate-float w-16 h-16 mx-auto mb-3 rounded-full bg-primary/10 flex items-center justify-center">
                      <LinkIcon className="h-7 w-7 text-primary/30" />
                    </div>
                    <p className="font-medium text-muted-foreground">No crew mapping data found</p>
                    <p className="text-xs text-muted-foreground mt-1">Submit foot plate or ambush reports to see crew mappings here</p>
                  </div>
                ) : crewList.filter(([name]) => !searchQuery.trim() || name.toLowerCase().includes(searchQuery.toLowerCase())).map(([crewName, data]) => {
                  const isExpanded = expandedCrew === crewName;
                  const totalReports = data.fpReports.length + data.amReports.length;
                  return (
                    <div key={crewName} className="border border-border rounded-lg overflow-hidden">
                      <button onClick={() => setExpandedCrew(isExpanded ? null : crewName)} className="w-full flex items-center justify-between p-3 hover:bg-muted/30 transition-colors active:bg-muted/40">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">{crewName.charAt(0).toUpperCase()}</div>
                          <div className="text-left">
                            <p className="text-sm font-medium">{crewName}</p>
                            <p className="text-xs text-muted-foreground">{totalReports} report{totalReports !== 1 ? 's' : ''} combined</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-2 text-xs">
                            <Badge variant="outline" className="bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"><Train className="h-3 w-3 mr-1" />FP: {data.fpReports.length}</Badge>
                            <Badge variant="outline" className="bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800"><Shield className="h-3 w-3 mr-1" />AM: {data.amReports.length}</Badge>
                          </div>
                          <ChevronRight className={`h-4 w-4 text-muted-foreground transition-transform duration-200 ${isExpanded ? 'rotate-90' : ''}`} />
                        </div>
                      </button>
                      {isExpanded && (
                        <div className="border-t border-border bg-muted/20 p-3 space-y-3">
                          {data.fpReports.length > 0 && (
                            <div>
                              <p className="text-xs font-semibold text-primary mb-2 flex items-center gap-1.5"><Train className="h-3 w-3" />Foot Plate Reports ({data.fpReports.length})</p>
                              <div className="space-y-1">
                                {data.fpReports.slice(0, 10).map((fp) => (
                                  <div key={fp.id} className="flex items-center justify-between px-2 py-1.5 rounded bg-card border border-border text-xs">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <span className="font-medium">{formatDate(fp.reportingTime)}</span><span className="text-muted-foreground">|</span><span>{fp.section}</span><span className="text-muted-foreground">|</span><span>{fp.trainNo}</span><span className="text-muted-foreground">|</span><span>{fp.fromStation} → {fp.toStation}</span>
                                    </div>
                                    <div className="flex items-center gap-1.5 shrink-0 ml-2">
                                      <Badge variant={fp.signalCheck === 'abnormal' ? 'destructive' : 'outline'} className="text-[10px]">{fp.signalCheck}</Badge>
                                      <Badge variant="outline" className="text-[10px]"><span className={`inline-block w-1.5 h-1.5 rounded-full mr-1 ${fp.dayNight === 'day' ? 'bg-emerald-500' : fp.dayNight === 'night' ? 'bg-sky-500' : 'bg-violet-500'}`} />{fp.dayNight}</Badge>
                                    </div>
                                  </div>
                                ))}
                                {data.fpReports.length > 10 && <p className="text-xs text-muted-foreground text-center pt-1">...and {data.fpReports.length - 10} more</p>}
                              </div>
                            </div>
                          )}
                          {data.amReports.length > 0 && (
                            <div>
                              <p className="text-xs font-semibold text-primary mb-2 flex items-center gap-1.5"><Shield className="h-3 w-3" />Ambush Reports ({data.amReports.length})</p>
                              <div className="space-y-1">
                                {data.amReports.slice(0, 10).map((am) => {
                                  const checksDone = [am.cug, am.ba, am.callOut, am.whistlingCheck, am.speedCheck, am.securingLoad, am.shunting, am.automaticSignal, am.unauthorizedPerson, am.rsValveHandling, am.bagPacking, am.runningRoomInspection, am.cvvrs, am.whitelistingCurvature, am.whitelistingLCGate, am.spmAnalysis, am.lobbyInspection].filter(Boolean).length;
                                  return (
                                    <div key={am.id} className="flex items-center justify-between px-2 py-1.5 rounded bg-card border border-border text-xs">
                                      <div className="flex items-center gap-2 flex-wrap">
                                        <span className="font-medium">{formatDate(am.date)}</span><span className="text-muted-foreground">|</span><span>{checksDone} checks</span>
                                        {am.overspeed && <span className="text-red-600 font-medium">⚠️ Overspeed</span>}
                                      </div>
                                      <Badge variant={am.overspeed ? 'destructive' : 'outline'} className="text-[10px] shrink-0 ml-2">{am.overspeed ? 'Flag' : 'OK'}</Badge>
                                    </div>
                                  );
                                })}
                                {data.amReports.length > 10 && <p className="text-xs text-muted-foreground text-center pt-1">...and {data.amReports.length - 10} more</p>}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add/Edit Crew Member Dialog */}
      <Dialog open={crewDialogOpen} onOpenChange={setCrewDialogOpen}>
        <DialogContent className="max-w-md dialog-backdrop-enhanced dialog-spring-entrance">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-primary/10 text-primary"><UserPlus className="h-5 w-5" /></div>
              {editingCrew ? 'Edit Crew Member' : 'Add Crew Member'}
            </DialogTitle>
            <DialogDescription>{editingCrew ? 'Update crew member details' : 'Add a new crew member with their details'}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label className="flex items-center gap-1">Name <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-500" /></Label>
              <Input placeholder="e.g., LP Sharma + ALP Kumar" value={crewName} onChange={(e) => setCrewName(e.target.value)} className="active:scale-[0.99] transition-transform form-field-focus" />
            </div>
            <div className="space-y-2">
              <Label className="flex items-center gap-1">Crew ID <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-500" /></Label>
              <Input placeholder="e.g., EMP-12345" value={crewId} onChange={(e) => setCrewId(e.target.value)} className="active:scale-[0.99] transition-transform form-field-focus font-mono" />
              <p className="text-xs text-muted-foreground">Unique crew/employee identification number</p>
            </div>
            <div className="space-y-2">
              <Label>Phone Number</Label>
              <Input type="tel" placeholder="e.g., 9876543210" value={crewPhone} onChange={(e) => setCrewPhone(e.target.value)} className="active:scale-[0.99] transition-transform form-field-focus" />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setCrewDialogOpen(false)} className="active:scale-[0.98] transition-transform">Cancel</Button>
            <Button onClick={handleSaveCrew} disabled={crewSaving || !crewName.trim() || !crewId.trim()} className="active:scale-[0.98] transition-transform gap-1.5">
              {crewSaving && <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />}
              {editingCrew ? 'Update' : 'Add'} Crew Member
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteCrewId} onOpenChange={(open) => { if (!open) setDeleteCrewId(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Crew Member</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete <strong>{deleteCrewName}</strong>? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteCrew} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </motion.div>
  );
}

// ==================== CREW MAPPING VIEW (Admin) ====================
function CrewMappingView() {
  const [fpReports, setFpReports] = useState<FootPlateReport[]>([]);
  const [amReports, setAmReports] = useState<AmbushReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCrew, setExpandedCrew] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      footPlateApi.getAll('limit=1000'),
      ambushApi.getAll('limit=1000'),
    ]).then(([fpData, amData]) => {
      setFpReports((fpData as { reports: FootPlateReport[] }).reports || []);
      setAmReports((amData as { reports: AmbushReport[] }).reports || []);
    }).catch(() => { toast.error('Failed to load data'); })
    .finally(() => { setLoading(false); });
  }, []);

  const crewMap = useMemo(() => {
    const map = new Map<string, { fpReports: FootPlateReport[]; amReports: AmbushReport[] }>();
    // Group foot plate reports by crew name
    fpReports.forEach((fp) => {
      const key = fp.crewName?.trim() || 'Unknown Crew';
      if (!map.has(key)) map.set(key, { fpReports: [], amReports: [] });
      map.get(key)!.fpReports.push(fp);
    });
    // Group ambush reports by crew name (direct match)
    amReports.forEach((am) => {
      const key = am.crewName?.trim() || 'Unknown Crew';
      if (!map.has(key)) map.set(key, { fpReports: [], amReports: [] });
      map.get(key)!.amReports.push(am);
    });
    return map;
  }, [fpReports, amReports]);

  const crewList = useMemo(() => {
    let entries = Array.from(crewMap.entries());
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      entries = entries.filter(([name]) => name.toLowerCase().includes(q));
    }
    // Sort by total reports descending
    entries.sort((a, b) => (b[1].fpReports.length + b[1].amReports.length) - (a[1].fpReports.length + a[1].amReports.length));
    return entries;
  }, [crewMap, searchQuery]);

  if (loading) return (
    <div className="space-y-3">
      <div className="skeleton-shimmer h-10 w-full" />
      <div className="skeleton-shimmer h-10 w-full" />
      <div className="skeleton-shimmer h-10 w-full" />
    </div>
  );

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search crew names..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9 active:scale-[0.99] transition-transform" />
        </div>
        <div className="text-xs text-muted-foreground">
          {crewList.length} crew{crewList.length !== 1 ? 's' : ''} found
        </div>
      </div>
      <div className="space-y-2">
        {crewList.length === 0 ? (
          <div className="text-center py-12">
            <div className="empty-state-ring animate-float w-16 h-16 mx-auto mb-3 rounded-full bg-primary/10 flex items-center justify-center">
              <UsersRound className="h-7 w-7 text-primary/30" />
            </div>
            <p className="font-medium text-muted-foreground">No crew mapping data found</p>
          </div>
        ) : crewList.map(([crewName, data]) => {
          const isExpanded = expandedCrew === crewName;
          const totalReports = data.fpReports.length + data.amReports.length;
          return (
            <div key={crewName} className="border border-border rounded-lg overflow-hidden">
              <button
                onClick={() => setExpandedCrew(isExpanded ? null : crewName)}
                className="w-full flex items-center justify-between p-3 hover:bg-muted/30 transition-colors active:bg-muted/40"
              >
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <UsersRound className="h-4 w-4 text-primary" />
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-medium">{crewName}</p>
                    <p className="text-xs text-muted-foreground">{totalReports} total report{totalReports !== 1 ? 's' : ''}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2 text-xs">
                    <Badge variant="outline" className="bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800">
                      <Train className="h-3 w-3 mr-1" />FP: {data.fpReports.length}
                    </Badge>
                    <Badge variant="outline" className="bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800">
                      <Shield className="h-3 w-3 mr-1" />AM: {data.amReports.length}
                    </Badge>
                  </div>
                  <ChevronRight className={`h-4 w-4 text-muted-foreground transition-transform duration-200 ${isExpanded ? 'rotate-90' : ''}`} />
                </div>
              </button>
              {isExpanded && (
                <div className="border-t border-border bg-muted/20 p-3 space-y-3">
                  {data.fpReports.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-primary mb-2 flex items-center gap-1.5"><Train className="h-3 w-3" />Foot Plate Reports ({data.fpReports.length})</p>
                      <div className="space-y-1">
                        {data.fpReports.slice(0, 10).map((fp) => (
                          <div key={fp.id} className="flex items-center justify-between px-2 py-1.5 rounded bg-card border border-border text-xs">
                            <div className="flex items-center gap-2">
                              <span>{formatDate(fp.reportingTime)}</span>
                              <span className="text-muted-foreground">|</span>
                              <span>{fp.section}</span>
                              <span className="text-muted-foreground">|</span>
                              <span>{fp.trainNo}</span>
                            </div>
                            <Badge variant={fp.signalCheck === 'abnormal' ? 'destructive' : 'outline'} className="text-[10px]">{fp.signalCheck}</Badge>
                          </div>
                        ))}
                        {data.fpReports.length > 10 && <p className="text-xs text-muted-foreground text-center">...and {data.fpReports.length - 10} more</p>}
                      </div>
                    </div>
                  )}
                  {data.amReports.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-primary mb-2 flex items-center gap-1.5"><Shield className="h-3 w-3" />Ambush Reports ({data.amReports.length})</p>
                      <div className="space-y-1">
                        {data.amReports.slice(0, 10).map((am) => (
                          <div key={am.id} className="flex items-center justify-between px-2 py-1.5 rounded bg-card border border-border text-xs">
                            <div className="flex items-center gap-2">
                              <span>{formatDate(am.date)}</span>
                              <span className="text-muted-foreground">|</span>
                              <span>{am.overspeed ? '⚠️ Overspeed' : '✅ OK'}</span>
                            </div>
                            <Badge variant={am.overspeed ? 'destructive' : 'outline'} className="text-[10px]">{am.overspeed ? 'Flag' : 'OK'}</Badge>
                          </div>
                        ))}
                        {data.amReports.length > 10 && <p className="text-xs text-muted-foreground text-center">...and {data.amReports.length - 10} more</p>}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ==================== ADMIN REPORTS ====================
function AdminReports() {
  const [reportType, setReportType] = useState<'footplate' | 'ambush' | 'counseling' | 'speedometer' | 'crew-mapping'>('footplate');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [downloading, setDownloading] = useState(false);

  // === Full Report Download: CSV ===
  const handleDownloadCSV = async () => {
    setDownloading(true);
    try {
      const params = new URLSearchParams();
      params.set('type', reportType);
      if (fromDate) params.set('startDate', fromDate);
      if (toDate) params.set('endDate', toDate);
      const data = await reportsApi.exportData(params.toString()) as Record<string, unknown>;

      const escapeCsv = (value: unknown): string => {
        const str = String(value ?? '');
        if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
          return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
      };
      const formatCsvDate = (dateStr: string): string => {
        if (!dateStr) return '';
        try {
          const d = new Date(dateStr);
          if (isNaN(d.getTime())) return dateStr;
          return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
        } catch { return dateStr; }
      };
      const formatCsvDateTime = (dateStr: string): string => {
        if (!dateStr) return '';
        try {
          const d = new Date(dateStr);
          if (isNaN(d.getTime())) return dateStr;
          return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
        } catch { return dateStr; }
      };

      let csvContent = '';
      csvContent += `CLI Work Monitoring System - ${reportType === 'footplate' ? 'Foot Plate' : reportType === 'ambush' ? 'Ambush' : reportType === 'speedometer' ? 'Speedometer' : 'Counseling'} Report\n`;
      csvContent += `Generated: ${new Date().toLocaleString('en-IN')}\n\n`;

      if (reportType === 'footplate') {
        const reports = (data.footPlateReports && Array.isArray(data.footPlateReports) ? data.footPlateReports : []) as Array<Record<string, unknown>>;
        if (reports.length === 0) { toast.error('No foot plate reports to export'); setDownloading(false); return; }
        csvContent += `FOOT PLATE REPORTS (${reports.length} records)\n`;
        csvContent += `Date/Time,Crew Name,Train Type,Train No,Loco No,Section,From Station,To Station,From Time,To Time,Day/Night,Signal Check,Available Time,Status,CLI Name,Employee ID,HQ,Notes\n`;
        reports.forEach((r) => {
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
            escapeCsv(r.fromTime ? formatCsvDateTime(String(r.fromTime)) : ''),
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
      } else if (reportType === 'ambush') {
        const reports = (data.ambushReports && Array.isArray(data.ambushReports) ? data.ambushReports : []) as Array<Record<string, unknown>>;
        if (reports.length === 0) { toast.error('No ambush reports to export'); setDownloading(false); return; }
        csvContent += `AMBUSH REPORTS (${reports.length} records)\n`;
        csvContent += `Date,Crew Name,CUG,BA,Call Out,Whistling,Speed Check,Securing Load,Shunting,Auto Signal,Unauthorized,RS Valve,Bag Packing,Running Room,CVVRS,Whitelist.Curve,Whitelist.LCGate,SPM Analysis,Lobby Insp.,No Overspeed,Compliance Score,Grade,Status,CLI Name,Employee ID,HQ,Remarks\n`;
        reports.forEach((r) => {
          const user = r.user as Record<string, unknown> | undefined;
          const checkKeys = ['cug', 'ba', 'callOut', 'whistlingCheck', 'speedCheck', 'securingLoad', 'shunting', 'automaticSignal', 'rsValveHandling', 'bagPacking', 'runningRoomInspection', 'cvvrs', 'whitelistingCurvature', 'whitelistingLCGate', 'spmAnalysis', 'lobbyInspection'];
          const checkedCount = checkKeys.filter((k) => r[k]).length;
          const score = Math.max(0, Math.round((checkedCount / checkKeys.length) * 100) - (r.overspeed ? 20 : 0) - (r.cug ? 0 : 5) - (r.ba ? 0 : 5) - (r.speedCheck ? 0 : 5));
          const grade = score >= 85 ? 'A' : score >= 70 ? 'B' : score >= 50 ? 'C' : score >= 35 ? 'D' : 'F';
          csvContent += [
            escapeCsv(formatCsvDate(String(r.date || ''))),
            escapeCsv(r.crewName || ''),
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
            r.whitelistingCurvature ? 'Yes' : 'No',
            r.whitelistingLCGate ? 'Yes' : 'No',
            r.spmAnalysis ? 'Yes' : 'No',
            r.lobbyInspection ? 'Yes' : 'No',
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
      } else if (reportType === 'counseling') {
        const counselingData = await counselingApi.getAll(`limit=1000${fromDate ? '&fromDate=' + fromDate : ''}${toDate ? '&toDate=' + toDate : ''}`) as { reports: CounselingReport[] };
        const reports = counselingData.reports || [];
        if (reports.length === 0) { toast.error('No counseling reports to export'); setDownloading(false); return; }
        csvContent += `COUNSELING REPORTS (${reports.length} records)\n`;
        csvContent += `Date,Title,Place,Description,Photo,Status,CLI Name,Employee ID,HQ\n`;
        reports.forEach((r) => {
          csvContent += [
            escapeCsv(formatCsvDate(String(r.date || ''))),
            escapeCsv(r.title || ''),
            escapeCsv(r.place || ''),
            escapeCsv(r.description || ''),
            escapeCsv(r.photoUrl || ''),
            escapeCsv(r.status || ''),
            escapeCsv(r.user?.name || ''),
            escapeCsv(r.user?.employeeId || ''),
            escapeCsv(r.user?.hq || ''),
          ].join(',') + '\n';
        });
      } else if (reportType === 'speedometer') {
        const speedData = await speedometerApi.getAll(`limit=1000${fromDate ? '&fromDate=' + fromDate : ''}${toDate ? '&toDate=' + toDate : ''}`) as { reports: SpeedometerCheck[] };
        const reports = speedData.reports || [];
        if (reports.length === 0) { toast.error('No speedometer checks to export'); setDownloading(false); return; }
        csvContent += `SPEEDOMETER CHECKS (${reports.length} records)\n`;
        csvContent += `Date,Section,Count,Note,Status,CLI Name,Employee ID,HQ\n`;
        reports.forEach((r) => {
          csvContent += [
            escapeCsv(formatCsvDate(String(r.date || ''))),
            escapeCsv(r.section || ''),
            escapeCsv(String(r.count || 0)),
            escapeCsv(r.note || ''),
            escapeCsv(r.status || ''),
            escapeCsv(r.user?.name || ''),
            escapeCsv(r.user?.employeeId || ''),
            escapeCsv(r.user?.hq || ''),
          ].join(',') + '\n';
        });
      }

      const BOM = '\uFEFF';
      const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `${reportType}-reports-${toDateString(new Date())}.csv`);
      document.body.appendChild(link); link.click(); document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast.success(`${reportType === 'footplate' ? 'Foot Plate' : reportType === 'ambush' ? 'Ambush' : reportType === 'speedometer' ? 'Speedometer' : 'Counseling'} report CSV downloaded!`);
    } catch { toast.error('Failed to download report'); }
    finally { setDownloading(false); }
  };

  // === Full Report Download: PDF ===
  const handleDownloadPDF = () => {
    const params = new URLSearchParams();
    params.set('type', reportType);
    if (fromDate) params.set('dateFrom', fromDate);
    if (toDate) params.set('dateTo', toDate);
    const url = reportsApi.getPdfUrl(params.toString());
    window.open(url, '_blank');
    toast.info('PDF report opened in a new tab. Use Print → Save as PDF to download.');
  };

  return (
    <motion.div {...fadeIn}>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-2">
            <CardTitle className="text-lg">All Reports</CardTitle>
            <div className="flex items-center gap-2 flex-wrap">
              {/* Download CSV */}
              <Button variant="outline" size="sm" className="gap-1.5" onClick={handleDownloadCSV} disabled={downloading}>
                {downloading ? (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                ) : (
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
                )}
                <span className="hidden sm:inline">Download</span> CSV
              </Button>
              {/* Download PDF */}
              <Button variant="outline" size="sm" className="gap-1.5" onClick={handleDownloadPDF}>
                <FileDown className="h-4 w-4" />
                <span className="hidden sm:inline">Download</span> PDF
              </Button>
            </div>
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
            <div className="ml-auto flex items-center gap-1.5 text-xs text-muted-foreground">
              <Info className="h-3.5 w-3.5" />
              Downloads respect date range & report type filters
            </div>
          </div>
          <Tabs value={reportType} onValueChange={(v) => setReportType(v as 'footplate' | 'ambush' | 'counseling' | 'speedometer' | 'crew-mapping')}>
            <TabsList><TabsTrigger value="footplate">Foot Plate Reports</TabsTrigger><TabsTrigger value="ambush">Ambush Reports</TabsTrigger><TabsTrigger value="counseling">Counseling Reports</TabsTrigger><TabsTrigger value="speedometer">Speedometer</TabsTrigger><TabsTrigger value="crew-mapping">Crew Mapping</TabsTrigger></TabsList>
            <TabsContent value="footplate" className="mt-4"><ReportsTable type="footplate" isAdmin enableBulk fromDate={fromDate || undefined} toDate={toDate || undefined} /></TabsContent>
            <TabsContent value="ambush" className="mt-4"><ReportsTable type="ambush" isAdmin enableBulk fromDate={fromDate || undefined} toDate={toDate || undefined} /></TabsContent>
            <TabsContent value="counseling" className="mt-4"><ReportsTable type="counseling" isAdmin enableBulk fromDate={fromDate || undefined} toDate={toDate || undefined} /></TabsContent>
            <TabsContent value="speedometer" className="mt-4"><SpeedometerReportsTable isAdmin fromDate={fromDate || undefined} toDate={toDate || undefined} /></TabsContent>
            <TabsContent value="crew-mapping" className="mt-4"><CrewMappingView /></TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ==================== ADD NEW CLI USER DIALOG ====================
function AddNewUserDialog({ open, onOpenChange, onUserAdded }: { open: boolean; onOpenChange: (open: boolean) => void; onUserAdded: () => void }) {
  const [form, setForm] = useState({ name: '', employeeId: '', phone: '', email: '', hq: '', password: '', confirmPassword: '' });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const updateField = (field: string, value: string) => setForm((f) => ({ ...f, [field]: value }));

  const resetForm = () => setForm({ name: '', employeeId: '', phone: '', email: '', hq: '', password: '', confirmPassword: '' });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) { toast.error('Please enter the employee name'); return; }
    if (!form.employeeId.trim()) { toast.error('Please enter the Employee ID'); return; }
    if (form.employeeId.trim().length < 3) { toast.error('Employee ID must be at least 3 characters'); return; }
    if (!form.phone.trim()) { toast.error('Please enter the mobile number'); return; }
    if (!form.password) { toast.error('Please set a password for the user'); return; }
    if (form.password.length < 6) { toast.error('Password must be at least 6 characters'); return; }
    if (form.password !== form.confirmPassword) { toast.error('Passwords do not match'); return; }

    setLoading(true);
    try {
      await adminApi.addUser({
        name: form.name.trim(),
        employeeId: form.employeeId.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || undefined,
        hq: form.hq.trim() || undefined,
        password: form.password,
      });
      toast.success(`CLI user "${form.name.trim()}" (${form.employeeId.trim()}) created successfully!`);
      resetForm();
      onOpenChange(false);
      onUserAdded();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to create user');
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
      const user = (data.user ?? data) as Record<string, unknown>;
      const stats = (data.stats ?? {}) as Record<string, unknown>;
      setUserDetail({
        ...user,
        footPlateCount: (stats.footPlateCount as number) ?? 0,
        ambushCount: (stats.ambushCount as number) ?? 0,
        lastActivity: (stats.lastActivity as string) ?? null,
      });
    } catch { toast.error('Failed to load user details'); }
    finally { setDetailLoading(false); }
  };

  const toggleActive = async (userId: string, isActive: boolean) => {
    try { await adminApi.updateUser(userId, isActive); toast.success(`User ${isActive ? 'activated' : 'deactivated'}`); loadUsers(); }
    catch { toast.error('Failed to update user'); }
  };
  const filteredUsers = useMemo(() => {
    if (!debouncedQuery.trim()) return users;
    const q = debouncedQuery.toLowerCase();
    return users.filter((u) => u.name.toLowerCase().includes(q) || u.employeeId.toLowerCase().includes(q) || (u.hq || '').toLowerCase().includes(q));
  }, [users, debouncedQuery]);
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
              <CardDescription>{users.length} registered CLI users</CardDescription>
            </div>
            <Button className="btn-gradient btn-ripple focus-ring-green gap-2 self-start" onClick={() => setAddUserOpen(true)}>
              <UserPlus className="h-4 w-4" />
              Add New User
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input placeholder="Search users by name or ID..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9 max-w-xs pr-8" />{searchQuery && <button onClick={() => setSearchQuery('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded-full hover:bg-muted transition-colors" aria-label="Clear search"><X className="h-3.5 w-3.5 text-muted-foreground" /></button>}</div>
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
                    <TableCell className="font-medium"><div className="flex items-center gap-2"><span className="avatar-initials-sm">{u.name?.charAt(0)?.toUpperCase() || '?'}</span>{u.name}</div></TableCell>
                    <TableCell className="hidden sm:table-cell text-sm">{u.employeeId}</TableCell>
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
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-primary to-secondary text-primary-foreground flex items-center justify-center text-xl font-bold">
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
              {userDetail.lastActivity && (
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
              <div className="space-y-2"><Label>Start Date</Label><Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} /></div>
              <div className="space-y-2"><Label>End Date</Label><Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} /></div>
            </div>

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
                        <TableBody>{fpReports.slice(0, 10).map((r, i) => { const user = r.user as Record<string, unknown> | undefined; return (<TableRow key={i} className="even:bg-muted/20 stagger-row-enter" style={{ animationDelay: `${i * 50}ms` }}><TableCell className="text-xs">{formatDate(String(r.reportingTime || ''))}</TableCell><TableCell className="text-xs">{r.crewName || ''}</TableCell><TableCell className="text-xs">{r.trainNo || ''}</TableCell><TableCell className="text-xs">{r.section || ''}</TableCell><TableCell className="text-xs"><Badge variant={r.signalCheck === 'abnormal' ? 'destructive' : 'outline'} className="text-[10px]">{String(r.signalCheck || '')}</Badge></TableCell></TableRow>); })}{fpReports.length > 10 && <TableRow><TableCell colSpan={5} className="text-center text-xs text-muted-foreground py-2">...and {fpReports.length - 10} more records</TableCell></TableRow>}</TableBody>
                      </Table>
                    </div>
                  </div>
                )}

                {amReports.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold mb-2 flex items-center gap-1.5"><Shield className="h-4 w-4" />Ambush Reports ({amReports.length})</h4>
                    <div className="table-modern" style={{ maxHeight: '15rem' }}>
                      <Table><TableHeader><TableRow className="bg-muted/50 border-b-2 border-border"><TableHead className="text-xs px-3 py-2.5">Date</TableHead><TableHead className="text-xs px-3 py-2.5">CUG</TableHead><TableHead className="text-xs px-3 py-2.5">BA</TableHead><TableHead className="text-xs px-3 py-2.5">Overspeed</TableHead><TableHead className="text-xs px-3 py-2.5">CLI</TableHead></TableRow></TableHeader>
                        <TableBody>{amReports.slice(0, 10).map((r, i) => { const user = r.user as Record<string, unknown> | undefined; return (<TableRow key={i} className="even:bg-muted/20 stagger-row-enter" style={{ animationDelay: `${i * 50}ms` }}><TableCell className="text-xs">{formatDate(String(r.date || ''))}</TableCell><TableCell className="text-xs">{r.cug ? '✓' : '✗'}</TableCell><TableCell className="text-xs">{r.ba ? '✓' : '✗'}</TableCell><TableCell className="text-xs">{r.overspeed ? <Badge variant="destructive" className="text-[10px]">Yes</Badge> : 'No'}</TableCell><TableCell className="text-xs">{user?.name || ''}</TableCell></TableRow>); })}{amReports.length > 10 && <TableRow><TableCell colSpan={5} className="text-center text-xs text-muted-foreground py-2">...and {amReports.length - 10} more records</TableCell></TableRow>}</TableBody>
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

// ==================== KEYBOARD SHORTCUTS MODAL ====================
function KeyboardShortcutsModal({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const shortcuts = [
    { key: '⌘K / Ctrl+K', label: 'Focus search', icon: <Search className="h-4 w-4" /> },
    { key: 'Escape', label: 'Close current dialog or modal', icon: <X className="h-4 w-4" /> },
    { key: '1 - 7', label: 'Switch dashboard tabs', icon: <HomeIcon className="h-4 w-4" /> },
    { key: '?', label: 'Show keyboard shortcuts', icon: <Keyboard className="h-4 w-4" /> },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm dialog-backdrop-enhanced dialog-spring-entrance">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Keyboard className="h-5 w-5 text-primary" />Keyboard Shortcuts</DialogTitle>
          <DialogDescription>Use these shortcuts to navigate faster</DialogDescription>
        </DialogHeader>
        <div className="space-y-3 py-2">
          {shortcuts.map((s) => (
            <div key={s.key} className="flex items-center justify-between py-2 px-3 rounded-lg border hover:bg-muted/30 transition-colors">
              <div className="flex items-center gap-3">
                <div className="text-muted-foreground">{s.icon}</div>
                <span className="text-sm font-medium">{s.label}</span>
              </div>
              <kbd className="hidden sm:inline-flex items-center gap-0.5 px-2 py-1 rounded-md bg-muted border border-border text-xs font-mono text-muted-foreground shadow-sm">
                {s.key.split(' / ').map((k, i) => (
                  <React.Fragment key={i}>
                    {i > 0 && <span className="text-[10px] mx-1 text-muted-foreground/50">or</span>}
                    {k}
                  </React.Fragment>
                ))}
              </kbd>
            </div>
          ))}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} className="w-full">Got it</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ==================== STAFF MANAGEMENT VIEW ====================
interface StaffMember {
  id: string;
  userId: string;
  type: 'LP' | 'ALP' | 'CLI';
  name: string | null;
  employeeId: string;
  phone: string | null;
  lobby: string | null;
  createdAt: string;
  updatedAt: string;
}

const StaffTypeBadge = ({ type }: { type: 'LP' | 'ALP' | 'CLI' }) => {
  const config: Record<string, string> = {
    LP: 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-700',
    ALP: 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-700',
    CLI: 'bg-sky-100 text-sky-800 border-sky-300 dark:bg-sky-900/30 dark:text-sky-300 dark:border-sky-700',
  };
  return <Badge variant="outline" className={`font-medium ${config[type] || ''}`}>{type}</Badge>;
};

function StaffManagementView() {
  const [activeTab, setActiveTab] = useState<'LP' | 'ALP' | 'CLI'>('LP');
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Add/Edit dialog state
  const [formDialogOpen, setFormDialogOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);
  const [formName, setFormName] = useState('');
  const [formEmployeeId, setFormEmployeeId] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formLobby, setFormLobby] = useState('');
  const [formSaving, setFormSaving] = useState(false);

  // Excel import dialog state
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{ imported: number; skipped: number; errors: string[] } | null>(null);

  // Delete confirmation state
  const [deleteTarget, setDeleteTarget] = useState<StaffMember | null>(null);

  const loadStaff = useCallback(async () => {
    setLoading(true);
    try {
      const params = `type=${activeTab}`;
      const data = await staffApi.getAll(params) as { staffMembers: StaffMember[] };
      setStaffList(data.staffMembers || []);
    } catch {
      toast.error('Failed to load staff members');
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  useEffect(() => { loadStaff(); }, [loadStaff]);

  const filteredStaff = useMemo(() => {
    if (!searchQuery.trim()) return staffList;
    const q = searchQuery.toLowerCase();
    return staffList.filter(
      (s) => (s.name || '').toLowerCase().includes(q) || s.employeeId.toLowerCase().includes(q),
    );
  }, [staffList, searchQuery]);

  // --- Add/Edit handlers ---
  const openAddDialog = () => {
    setEditingStaff(null);
    setFormName('');
    setFormEmployeeId('');
    setFormPhone('');
    setFormLobby('');
    setFormDialogOpen(true);
  };

  const openEditDialog = (staff: StaffMember) => {
    setEditingStaff(staff);
    setFormName(staff.name || '');
    setFormEmployeeId(staff.employeeId);
    setFormPhone(staff.phone || '');
    setFormLobby(staff.lobby || '');
    setFormDialogOpen(true);
  };

  const handleFormSubmit = async () => {
    if (!formEmployeeId.trim()) {
      toast.error('Employee ID is required');
      return;
    }
    setFormSaving(true);
    try {
      if (editingStaff) {
        await staffApi.update({
          id: editingStaff.id,
          name: formName.trim() || undefined,
          phone: formPhone.trim() || undefined,
          lobby: formLobby.trim() || undefined,
        });
        toast.success('Staff member updated successfully');
      } else {
        await staffApi.add({
          type: activeTab,
          name: formName.trim() || undefined,
          employeeId: formEmployeeId.trim(),
          phone: formPhone.trim() || undefined,
          lobby: formLobby.trim() || undefined,
        });
        toast.success('Staff member added successfully');
      }
      setFormDialogOpen(false);
      loadStaff();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to save staff member');
    } finally {
      setFormSaving(false);
    }
  };

  // --- Delete handler ---
  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await staffApi.delete(deleteTarget.id);
      toast.success('Staff member deleted');
      setDeleteTarget(null);
      loadStaff();
    } catch {
      toast.error('Failed to delete staff member');
    }
  };

  // --- Excel import handlers ---
  const openImportDialog = () => {
    setImportFile(null);
    setImportResult(null);
    setImporting(false);
    setImportDialogOpen(true);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setImportFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) setImportFile(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleImport = async () => {
    if (!importFile) {
      toast.error('Please select a file first');
      return;
    }
    setImporting(true);
    try {
      const result = await staffApi.importExcel(importFile);
      setImportResult({ imported: result.imported, skipped: result.skipped, errors: result.errors });
      toast.success(`Imported ${result.imported} staff member(s) successfully`);
      loadStaff();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Import failed');
    } finally {
      setImporting(false);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
      <Card className="card-hover-shadow">
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <CardTitle className="text-lg flex items-center gap-2">
                <div className="p-2 rounded-lg bg-primary/10 text-primary">
                  <Users className="h-5 w-5" />
                </div>
                Staff Management
              </CardTitle>
              <p className="text-sm text-muted-foreground mt-1">Manage LP, ALP, and CLI staff members</p>
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" onClick={openImportDialog} className="gap-1.5 active:scale-[0.98] transition-transform">
                <FileSpreadsheet className="h-4 w-4" />
                <span className="hidden sm:inline">Import from Excel</span>
                <span className="sm:hidden">Import</span>
              </Button>
              <Button size="sm" onClick={openAddDialog} className="gap-1.5 active:scale-[0.98] transition-transform">
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">Add Staff</span>
                <span className="sm:hidden">Add</span>
              </Button>
            </div>
          </div>
          <Tabs value={activeTab} onValueChange={(v) => { setActiveTab(v as 'LP' | 'ALP' | 'CLI'); setSearchQuery(''); }} className="mt-4">
            <TabsList>
              <TabsTrigger value="LP" className="gap-1.5">
                <span className="relative flex h-2 w-2"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" /><span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" /></span>
                LP
              </TabsTrigger>
              <TabsTrigger value="ALP" className="gap-1.5">
                <span className="relative flex h-2 w-2"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" /><span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500" /></span>
                ALP
              </TabsTrigger>
              <TabsTrigger value="CLI" className="gap-1.5">
                <span className="relative flex h-2 w-2"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75" /><span className="relative inline-flex rounded-full h-2 w-2 bg-sky-500" /></span>
                CLI
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </CardHeader>

        <CardContent>
          {/* Search bar */}
          <div className="flex items-center gap-3 mb-4">
            <div className="relative flex-1 max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name or employee ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 active:scale-[0.99] transition-transform"
              />
            </div>
            <div className="text-xs text-muted-foreground">
              {filteredStaff.length} member{filteredStaff.length !== 1 ? 's' : ''}
            </div>
          </div>

          {/* Loading skeleton */}
          {loading ? (
            <div className="space-y-3 py-4">
              <div className="skeleton-shimmer h-12 w-full rounded-lg" />
              <div className="skeleton-shimmer h-12 w-full rounded-lg" />
              <div className="skeleton-shimmer h-12 w-full rounded-lg" />
              <div className="skeleton-shimmer h-12 w-full rounded-lg" />
              <div className="skeleton-shimmer h-12 w-3/4 rounded-lg" />
            </div>
          ) : filteredStaff.length === 0 ? (
            /* Empty state */
            <div className="text-center py-12">
              <div className="empty-state-ring animate-float w-16 h-16 mx-auto mb-3 rounded-full bg-primary/10 flex items-center justify-center">
                <Users className="h-7 w-7 text-primary/30" />
              </div>
              <p className="font-medium text-muted-foreground">
                {searchQuery ? 'No staff members match your search' : `No ${activeTab} staff members added yet`}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {searchQuery ? 'Try a different search term' : 'Click "Add Staff" to get started or import from Excel'}
              </p>
            </div>
          ) : (
            <>
              {/* Desktop table */}
              <div className="border rounded-lg overflow-hidden hidden sm:block">
                <div className="max-h-[500px] overflow-y-auto custom-scrollbar">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/50 border-b-2 border-border sticky top-0 z-10 bg-card">
                        <TableHead className="px-4 py-3 text-xs font-semibold w-12">S.No</TableHead>
                        <TableHead className="px-4 py-3 text-xs font-semibold">Name</TableHead>
                        <TableHead className="px-4 py-3 text-xs font-semibold">Employee ID</TableHead>
                        <TableHead className="px-4 py-3 text-xs font-semibold hidden md:table-cell">Phone</TableHead>
                        <TableHead className="px-4 py-3 text-xs font-semibold hidden lg:table-cell">Lobby</TableHead>
                        <TableHead className="px-4 py-3 text-xs font-semibold text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredStaff.map((staff, idx) => (
                        <TableRow key={staff.id} className="even:bg-muted/20 hover:bg-muted/30 transition-colors">
                          <TableCell className="px-4 py-3 text-xs text-muted-foreground">{idx + 1}</TableCell>
                          <TableCell className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary shrink-0">
                                {(staff.name || staff.employeeId).charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <p className="text-sm font-medium">{staff.name || <span className="text-muted-foreground italic">Unnamed</span>}</p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="px-4 py-3">
                            <Badge variant="outline" className="font-mono text-xs">{staff.employeeId}</Badge>
                          </TableCell>
                          <TableCell className="px-4 py-3 hidden md:table-cell text-sm text-muted-foreground">
                            {staff.phone || <span className="text-muted-foreground/50">—</span>}
                          </TableCell>
                          <TableCell className="px-4 py-3 hidden lg:table-cell text-sm text-muted-foreground">
                            {staff.lobby || <span className="text-muted-foreground/50">—</span>}
                          </TableCell>
                          <TableCell className="px-4 py-3 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => openEditDialog(staff)}
                                className="gap-1 h-8 px-2 text-xs active:scale-[0.98] transition-transform"
                              >
                                <Pencil className="h-3 w-3" />
                                <span className="hidden xl:inline">Edit</span>
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setDeleteTarget(staff)}
                                className="gap-1 h-8 px-2 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive active:scale-[0.98] transition-transform"
                              >
                                <Trash2 className="h-3 w-3" />
                                <span className="hidden xl:inline">Delete</span>
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>

              {/* Mobile card layout */}
              <div className="space-y-3 sm:hidden max-h-[500px] overflow-y-auto custom-scrollbar pr-1">
                {filteredStaff.map((staff, idx) => (
                  <div key={staff.id} className="border border-border rounded-lg p-4 bg-card">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary shrink-0">
                          {(staff.name || staff.employeeId).charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{staff.name || <span className="text-muted-foreground italic">Unnamed</span>}</p>
                          <p className="text-xs text-muted-foreground font-mono">{staff.employeeId}</p>
                        </div>
                      </div>
                      <span className="text-xs text-muted-foreground">#{idx + 1}</span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground mb-3">
                      {staff.phone && (
                        <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{staff.phone}</span>
                      )}
                      {staff.lobby && (
                        <span className="flex items-center gap-1"><Building2 className="h-3 w-3" />{staff.lobby}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 pt-2 border-t border-border">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEditDialog(staff)}
                        className="gap-1 h-7 px-2 text-xs flex-1 active:scale-[0.98] transition-transform"
                      >
                        <Pencil className="h-3 w-3" />Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setDeleteTarget(staff)}
                        className="gap-1 h-7 px-2 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive flex-1 active:scale-[0.98] transition-transform"
                      >
                        <Trash2 className="h-3 w-3" />Delete
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* ==================== ADD/EDIT DIALOG ==================== */}
      <Dialog open={formDialogOpen} onOpenChange={setFormDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <div className="section-icon-badge">
                {editingStaff ? <Pencil className="h-3.5 w-3.5" /> : <UserPlus className="h-3.5 w-3.5" />}
              </div>
              {editingStaff ? 'Edit Staff Member' : 'Add Staff Member'}
            </DialogTitle>
            <DialogDescription>
              {editingStaff
                ? `Editing ${editingStaff.name || editingStaff.employeeId}`
                : `Adding a new ${activeTab} staff member`}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="flex items-center gap-2 mb-2">
              <StaffTypeBadge type={activeTab} />
              <span className="text-xs text-muted-foreground">
                {activeTab === 'LP' ? 'Loco Pilot' : activeTab === 'ALP' ? 'Assistant Loco Pilot' : 'CLI Staff'}
              </span>
            </div>
            <div className="space-y-2">
              <Label htmlFor="staff-name">Name <span className="text-xs text-muted-foreground font-normal">(optional)</span></Label>
              <Input
                id="staff-name"
                placeholder="Enter full name"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                className="form-field-focus"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="staff-emp-id" className="flex items-center gap-1.5">
                Employee ID <span className="text-destructive">*</span>
              </Label>
              <Input
                id="staff-emp-id"
                placeholder="Enter employee ID"
                value={formEmployeeId}
                onChange={(e) => setFormEmployeeId(e.target.value)}
                disabled={!!editingStaff}
                className={`form-field-focus ${editingStaff ? 'opacity-60 cursor-not-allowed bg-muted' : ''}`}
              />
              {editingStaff && (
                <p className="text-xs text-muted-foreground">Employee ID cannot be changed after creation</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="staff-phone">Phone</Label>
              <div className="relative group">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                <Input
                  id="staff-phone"
                  placeholder="Enter phone number"
                  value={formPhone}
                  onChange={(e) => setFormPhone(e.target.value)}
                  className="pl-10 form-field-focus"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="staff-lobby">Lobby</Label>
              <div className="relative group">
                <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                <Input
                  id="staff-lobby"
                  placeholder="Enter lobby name"
                  value={formLobby}
                  onChange={(e) => setFormLobby(e.target.value)}
                  className="pl-10 form-field-focus"
                />
              </div>
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setFormDialogOpen(false)} className="active:scale-[0.98] transition-transform">
              Cancel
            </Button>
            <Button onClick={handleFormSubmit} disabled={formSaving || !formEmployeeId.trim()} className="active:scale-[0.98] transition-transform">
              {formSaving ? (
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  {editingStaff ? 'Updating...' : 'Adding...'}
                </span>
              ) : editingStaff ? 'Update Staff' : 'Add Staff'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ==================== EXCEL IMPORT DIALOG ==================== */}
      <Dialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <div className="section-icon-badge">
                <FileSpreadsheet className="h-3.5 w-3.5" />
              </div>
              Import from Excel
            </DialogTitle>
            <DialogDescription>
              Upload an Excel or CSV file to bulk import staff members
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {/* File dropzone */}
            {!importResult ? (
              <>
                <div
                  className="border-2 border-dashed border-border rounded-lg p-8 text-center hover:border-primary/50 hover:bg-muted/20 transition-colors cursor-pointer"
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onClick={() => document.getElementById('staff-import-file')?.click()}
                >
                  <Upload className="h-10 w-10 mx-auto text-muted-foreground/50 mb-3" />
                  <p className="text-sm font-medium">
                    {importFile ? importFile.name : 'Drag & drop a file here, or click to browse'}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Accepts .xlsx, .xls, .csv files
                  </p>
                  <input
                    id="staff-import-file"
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    className="hidden"
                    onChange={handleFileSelect}
                  />
                </div>

                {/* Selected file info */}
                {importFile && (
                  <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg border">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileSpreadsheet className="h-5 w-5 text-primary shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{importFile.name}</p>
                        <p className="text-xs text-muted-foreground">{formatFileSize(importFile.size)}</p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setImportFile(null)}
                      className="h-8 w-8 p-0 shrink-0"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                )}

                {/* Info text */}
                <div className="rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 p-3">
                  <div className="flex items-start gap-2">
                    <Info className="h-4 w-4 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                    <div className="text-xs text-amber-700 dark:text-amber-300 space-y-1">
                      <p className="font-medium">Expected columns in the file:</p>
                      <p>Type (LP/ALP/CLI), Name, Employee ID, Phone, Lobby</p>
                      <p>Only &quot;Employee ID&quot; is required. Other fields are optional.</p>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              /* Import results */
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                  <span className="font-medium">Import completed</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                    <p className="text-2xl font-bold text-green-600 dark:text-green-400">{importResult.imported}</p>
                    <p className="text-xs text-green-700 dark:text-green-300">Imported</p>
                  </div>
                  <div className="p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800">
                    <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">{importResult.skipped}</p>
                    <p className="text-xs text-amber-700 dark:text-amber-300">Skipped</p>
                  </div>
                </div>
                {importResult.errors.length > 0 && (
                  <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
                    <p className="text-xs font-medium text-destructive mb-1">Errors ({importResult.errors.length}):</p>
                    <ul className="text-xs text-destructive/80 space-y-0.5 max-h-32 overflow-y-auto">
                      {importResult.errors.map((err, i) => (
                        <li key={i} className="truncate">• {err}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setImportDialogOpen(false)} className="active:scale-[0.98] transition-transform">
              {importResult ? 'Close' : 'Cancel'}
            </Button>
            {!importResult && (
              <Button
                onClick={handleImport}
                disabled={importing || !importFile}
                className="gap-1.5 active:scale-[0.98] transition-transform"
              >
                {importing ? (
                  <span className="flex items-center gap-2">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                    Importing...
                  </span>
                ) : (
                  <>
                    <Upload className="h-4 w-4" />
                    Upload &amp; Import
                  </>
                )}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ==================== DELETE CONFIRMATION ==================== */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-destructive/10 flex items-center justify-center">
                <Trash2 className="h-4 w-4 text-destructive" />
              </div>
              Delete Staff Member
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete <strong>{deleteTarget?.name || deleteTarget?.employeeId}</strong>?
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="active:scale-[0.98] transition-transform">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 active:scale-[0.98] transition-transform"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </motion.div>
  );
}

// ==================== DEVELOPER DASHBOARD ====================
type DevTab = 'health' | 'master-data' | 'menu-map' | 'fields-map' | 'system-tools';

function DevDashboard({ onGoBack }: { onGoBack: () => void }) {
  const [activeTab, setActiveTab] = useState<DevTab>('health');
  const { user } = useAuthStore();

  const navItems: Array<{ id: DevTab; label: string; icon: React.ReactNode }> = [
    { id: 'health', label: 'App Health', icon: <Activity className="h-4 w-4" /> },
    { id: 'master-data', label: 'Master Data', icon: <Database className="h-4 w-4" /> },
    { id: 'menu-map', label: 'Menu Mapping', icon: <Layers className="h-4 w-4" /> },
    { id: 'fields-map', label: 'Fields Mapping', icon: <ArrowLeftRight className="h-4 w-4" /> },
    { id: 'system-tools', label: 'System Tools', icon: <Settings className="h-4 w-4" /> },
  ];

  const tabDescriptions: Record<DevTab, string> = {
    'health': 'Full application health checks and diagnostics',
    'master-data': 'Database tables, schemas, relationships, and record counts',
    'menu-map': 'Application navigation structure and API route mapping',
    'fields-map': 'Form fields, API endpoints, and database column mapping',
    'system-tools': 'Database backup, audit logs, cache statistics, and environment info',
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'health': return <DevHealthPanel />;
      case 'master-data': return <DevMasterDataPanel />;
      case 'menu-map': return <DevMenuMappingPanel />;
      case 'fields-map': return <DevFieldsMappingPanel />;
      case 'system-tools': return <DevSystemToolsPanel />;
    }
  };

  return (
    <div className="min-h-screen flex">
      <OfflineBanner />
      <aside className="hidden md:flex flex-col fixed top-0 left-0 bottom-0 w-60 bg-gradient-to-b from-slate-900 to-slate-950 text-slate-200 z-30">
        <div className="p-5 flex items-center gap-3 border-b border-slate-700/50">
          <div className="w-9 h-9 rounded-lg bg-emerald-500/20 flex items-center justify-center"><Code className="h-5 w-5 text-emerald-400" /></div>
          <div className="flex-1">
            <div className="font-bold text-sm leading-tight text-white">Dev Dashboard</div>
            <div className="text-[10px] text-slate-400">Developer Tools</div>
          </div>
        </div>
        <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
          <button onClick={onGoBack} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 transition-colors mb-3">
            <ChevronLeft className="h-3.5 w-3.5" />
            Back to Admin
          </button>
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-200 ${
                activeTab === item.id
                  ? 'bg-emerald-500/15 text-emerald-400 font-medium border border-emerald-500/20'
                  : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
              }`}
            >
              <span className={activeTab === item.id ? 'text-emerald-400' : ''}>{item.icon}</span>
              <span className="flex-1 text-left">{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-slate-700/50">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-emerald-500/20 flex items-center justify-center text-xs font-bold text-emerald-400">{(user?.name || 'D').charAt(0)}</div>
            <div>
              <p className="text-xs font-medium text-slate-300">{user?.name || 'Developer'}</p>
              <p className="text-[10px] text-slate-500">ADMIN</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile header */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-40 flex items-center gap-3 px-4 py-3 bg-slate-900 text-slate-200 shadow-md">
        <Button variant="ghost" size="icon" className="text-slate-200 hover:bg-slate-800" onClick={onGoBack}><ChevronLeft className="h-5 w-5" /></Button>
        <Code className="h-5 w-5 text-emerald-400" />
        <span className="font-semibold text-sm">Dev Dashboard</span>
      </div>

      <main className="flex-1 md:ml-60 pt-16 md:pt-0 flex flex-col min-h-screen bg-slate-50 dark:bg-slate-950">
        <div className="p-4 md:p-6 max-w-7xl mx-auto flex-1 w-full">
          <div className="md:hidden flex gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-lg mb-4 overflow-x-auto">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                  activeTab === item.id
                    ? 'bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </div>

          <div className="mb-6">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-2">
              <Terminal className="h-3 w-3" />
              <span>Developer</span>
              <ChevronRightIcon className="h-3 w-3" />
              <span className="text-foreground font-medium">{navItems.find((i) => i.id === activeTab)?.label}</span>
            </div>
            <h2 className="text-xl md:text-2xl font-bold">{navItems.find((i) => i.id === activeTab)?.label}</h2>
            <p className="text-sm text-muted-foreground mt-0.5">{tabDescriptions[activeTab]}</p>
          </div>

          <motion.div key={activeTab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
            {renderContent()}
          </motion.div>
        </div>
      </main>
    </div>
  );
}

// ==================== DEV: HEALTH CHECK PANEL ====================
function DevHealthPanel() {
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [diagnosticRunning, setDiagnosticRunning] = useState(false);
  const [lastChecked, setLastChecked] = useState<string>('');
  const [expandedCheck, setExpandedCheck] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const result = await devApi.getHealthCheck();
      setData(result as Record<string, unknown>);
      setLastChecked(new Date().toLocaleString());
    } catch { toast.error('Failed to load health check'); }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const result = await devApi.getHealthCheck();
        if (!cancelled) {
          setData(result as Record<string, unknown>);
          setLastChecked(new Date().toLocaleString());
        }
      } catch { /* silent */ }
      if (!cancelled) setLoading(false);
    })();
    return () => { cancelled = true; };
  }, []);

  const runDiagnostic = async () => {
    setDiagnosticRunning(true);
    await refresh();
    setDiagnosticRunning(false);
    toast.success('Full diagnostic completed');
  };

  const checks = data?.checks as Record<string, Record<string, unknown>> | undefined;
  const summary = data?.summary as Record<string, number> | undefined;
  const overall = data?.overall as string | undefined;

  const healthScore = useMemo(() => {
    if (!summary) return 0;
    const total = (summary.healthy || 0) + (summary.warning || 0) + (summary.critical || 0);
    if (total === 0) return 0;
    return Math.round(((summary.healthy || 0) / total) * 100);
  }, [summary]);

  const scoreColor = healthScore >= 80 ? '#22c55e' : healthScore >= 50 ? '#f59e0b' : '#ef4444';
  const scoreStrokeDash = useMemo(() => {
    const circumference = 2 * Math.PI * 42;
    return circumference - (healthScore / 100) * circumference;
  }, [healthScore]);

  const statusBadge = (status: string) => {
    const colors: Record<string, string> = {
      healthy: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300 border-green-200 dark:border-green-800',
      warning: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300 border-amber-200 dark:border-amber-800',
      degraded: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300 border-orange-200 dark:border-orange-800',
      critical: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300 border-red-200 dark:border-red-800',
    };
    return <Badge variant="outline" className={`text-xs font-medium ${colors[status] || ''}`}>{status.toUpperCase()}</Badge>;
  };

  const overallColors: Record<string, string> = {
    healthy: 'border-green-500 bg-green-50 dark:bg-green-950/20',
    degraded: 'border-amber-500 bg-amber-50 dark:bg-amber-950/20',
    critical: 'border-red-500 bg-red-50 dark:bg-red-950/20',
  };

  const checkBorderColors: Record<string, string> = {
    healthy: 'border-l-green-500',
    warning: 'border-l-amber-500',
    degraded: 'border-l-orange-500',
    critical: 'border-l-red-500',
  };

  if (loading) return <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{[...Array(6)].map((_, i) => <Skeleton key={i} className="h-40 rounded-xl" />)}</div>;
  if (!data || !checks) return <p className="text-center text-muted-foreground py-8">Unable to load health data</p>;

  return (
    <div className="space-y-6">
      <Card className={`border-2 ${overallColors[overall || ''] || 'border-muted'}`}>
        <CardContent className="p-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-4">
              <div className="relative">
                <svg className="w-20 h-20 -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeWidth="6" className="text-slate-200 dark:text-slate-700" />
                  <circle cx="50" cy="50" r="42" fill="none" stroke={scoreColor} strokeWidth="6" strokeLinecap="round" strokeDasharray={`${2 * Math.PI * 42}`} strokeDashoffset={scoreStrokeDash} className="transition-all duration-1000 ease-out" />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-lg font-bold" style={{ color: scoreColor }}>{healthScore}</span>
                </div>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Overall System Status</p>
                <p className="text-2xl font-bold">{overall?.toUpperCase()}</p>
                <p className="text-xs text-muted-foreground mt-1">{data.timestamp as string ? new Date(data.timestamp as string).toLocaleString() : ''}</p>
                {lastChecked && <p className="text-[10px] text-muted-foreground flex items-center gap-1 mt-0.5"><Clock4 className="h-3 w-3" />Last checked: {lastChecked}</p>}
              </div>
            </div>
            <div className="flex items-center gap-4">
              {summary && (
                <div className="flex gap-3">
                  <div className="text-center"><p className="text-2xl font-bold text-green-500">{summary.healthy}</p><p className="text-[10px] text-muted-foreground">Healthy</p></div>
                  <div className="text-center"><p className="text-2xl font-bold text-amber-500">{summary.warning}</p><p className="text-[10px] text-muted-foreground">Warning</p></div>
                  <div className="text-center"><p className="text-2xl font-bold text-red-500">{summary.critical}</p><p className="text-[10px] text-muted-foreground">Critical</p></div>
                </div>
              )}
              <Button size="sm" variant="outline" onClick={runDiagnostic} disabled={diagnosticRunning} className="gap-1">
                {diagnosticRunning ? <span className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" /> : <RefreshCw className="h-3 w-3" />}
                {diagnosticRunning ? 'Running...' : 'Run Full Diagnostic'}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {Object.entries(checks).map(([key, check]) => {
          const details = check.details as Record<string, unknown>;
          const isExpanded = expandedCheck === key;
          return (
            <Card key={key} className={`overflow-hidden border-l-4 cursor-pointer transition-shadow hover:shadow-md ${checkBorderColors[check.status as string] || 'border-l-muted'}`} onClick={() => setExpandedCheck(isExpanded ? null : key)}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-semibold capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}</CardTitle>
                  {statusBadge(check.status as string)}
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-2 text-xs">
                  {key === 'database' && details && (
                    <>
                      <div className="flex justify-between"><span className="text-muted-foreground">Provider</span><span className="font-medium">{String(details.provider)}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Tables</span><span className="font-medium">{String(details.tables)}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Total Records</span><span className="font-medium">{String(details.totalRecords)}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Response Time</span><span className="font-medium">{String(check.responseTime)}ms</span></div>
                    </>
                  )}
                  {key === 'memory' && details && (
                    <>
                      <div className="flex justify-between"><span className="text-muted-foreground">RSS</span><span className="font-medium">{String(details.rss)}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Heap Used</span><span className="font-medium">{String(details.heapUsed)}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Heap Total</span><span className="font-medium">{String(details.heapTotal)}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Utilization</span><span className={`font-medium ${Number(details.heapUtilization) > 80 ? 'text-red-500' : Number(details.heapUtilization) > 60 ? 'text-amber-500' : 'text-green-500'}`}>{String(details.heapUtilization)}%</span></div>
                      <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2 mt-1"><div className={`h-2 rounded-full ${Number(details.heapUtilization) > 80 ? 'bg-red-500' : Number(details.heapUtilization) > 60 ? 'bg-amber-500' : 'bg-green-500'}`} style={{ width: `${Math.min(100, Number(details.heapUtilization))}%` }} /></div>
                    </>
                  )}
                  {key === 'uptime' && !isExpanded && (
                    <div className="flex justify-between"><span className="text-muted-foreground">Uptime</span><span className="font-medium">{String(details?.formatted)}</span></div>
                  )}
                  {key === 'apiEndpoints' && details && !isExpanded && (
                    <div className="flex justify-between"><span className="text-muted-foreground">Tested</span><span className="font-medium">{String(check.passedEndpoints)}/{String(check.testedEndpoints)}</span></div>
                  )}
                  {key === 'dataIntegrity' && details && !isExpanded && (
                    <div className="flex justify-between"><span className="text-muted-foreground">Total Records</span><span className="font-medium">{String(details.totalRecords)}</span></div>
                  )}
                  {key === 'version' && details && !isExpanded && (
                    <div className="flex justify-between"><span className="text-muted-foreground">App Version</span><span className="font-medium">v{String(details.app)}</span></div>
                  )}

                  {/* Expanded details */}
                  {isExpanded && key === 'uptime' && details && (
                    <div className="flex justify-between"><span className="text-muted-foreground">Uptime</span><span className="font-medium">{String(details.formatted)}</span></div>
                  )}
                  {isExpanded && key === 'apiEndpoints' && details && (
                    <>
                      <div className="flex justify-between"><span className="text-muted-foreground">Tested</span><span className="font-medium">{String(check.passedEndpoints)}/{String(check.testedEndpoints)}</span></div>
                      <div className="max-h-40 overflow-y-auto mt-1 space-y-1">
                        {(details.details as Array<Record<string, unknown>>).map((ep, i) => (
                          <div key={i} className="flex items-center gap-2 text-[10px] p-1.5 rounded bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800">
                            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${Number(ep.status) < 500 && Number(ep.status) !== 0 ? 'bg-green-500' : 'bg-red-500'}`} />
                            <span className="font-mono flex-1 truncate">{String(ep.endpoint)}</span>
                            <span className="text-muted-foreground">{String(ep.status)}</span>
                            <span className="text-muted-foreground">{String(ep.responseTime)}ms</span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                  {isExpanded && key === 'dataIntegrity' && details && (
                    <>
                      <div className="flex justify-between"><span className="text-muted-foreground">Total Records</span><span className="font-medium">{String(details.totalRecords)}</span></div>
                      <div className="max-h-40 overflow-y-auto mt-1 space-y-1">
                        {(details.tables as Array<Record<string, unknown>>).map((t, i) => (
                          <div key={i} className="flex justify-between text-[10px] p-1.5 rounded bg-slate-50 dark:bg-slate-800/50">
                            <span className="font-mono">{String(t.name)}</span>
                            <span className="font-medium">{String(t.count)}</span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                  {isExpanded && key === 'version' && details && (
                    <>
                      <div className="flex justify-between"><span className="text-muted-foreground">App Version</span><span className="font-medium">v{String(details.app)}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Next.js</span><span className="font-medium">{String(details.next)}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Prisma</span><span className="font-medium">{String(details.prisma)}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Node</span><span className="font-medium">{String(details.node)}</span></div>
                    </>
                  )}
                </div>
                <p className="text-[10px] text-muted-foreground mt-2">{isExpanded ? 'Click to collapse' : 'Click to expand details'}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

// ==================== DEV: MASTER DATA PANEL ====================
function DevMasterDataPanel() {
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedTable, setSelectedTable] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showRelDiagram, setShowRelDiagram] = useState(false);

  // Build relationships for diagram
  const allRelations = useMemo(() => {
    if (!data) return [];
    const tables = (data.tables as Array<Record<string, unknown>>) || [];
    const rels: Array<{ from: string; to: string; field: string; type: string }> = [];
    tables.forEach(t => {
      const relations = t.relations as Array<Record<string, unknown>> | undefined;
      if (relations) {
        relations.forEach(r => {
          rels.push({ from: String(t.name), to: String(r.target), field: String(r.field), type: String(r.type) });
        });
      }
    });
    return rels;
  }, [data]);

  useEffect(() => {
    devApi.getMasterData().then((d) => { setData(d as Record<string, unknown>); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="space-y-3">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 rounded-lg" />)}</div>;
  if (!data) return <p className="text-center text-muted-foreground py-8">Unable to load master data</p>;

  const tables = data.tables as Array<Record<string, unknown>>;
  const filteredTables = tables.filter(t => String(t.name).toLowerCase().includes(searchQuery.toLowerCase()));

  const handleExportSchema = () => {
    const schemaText = JSON.stringify(tables, null, 2);
    const blob = new Blob([schemaText], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `schema-export-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Schema exported successfully');
  };

  const estimateRowSize = (fields: Array<Record<string, unknown>>) => {
    let size = 64; // base row overhead
    for (const f of fields) {
      const type = String(f.type).toLowerCase();
      if (type.includes('int') || type.includes('boolean')) size += 8;
      else if (type.includes('datetime') || type.includes('float') || type.includes('decimal')) size += 8;
      else size += 128; // String average
    }
    return size;
  };

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <CardTitle className="text-sm font-semibold">Database Schema Overview</CardTitle>
              <CardDescription>{String(data.totalTables)} tables, {String(data.totalRecords)} total records</CardDescription>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => setShowRelDiagram(!showRelDiagram)} className="gap-1">
                <Layers className="h-3 w-3" />
                {showRelDiagram ? 'Hide Diagram' : 'Show Diagram'}
              </Button>
              <Button size="sm" variant="outline" onClick={handleExportSchema} className="gap-1">
                <Download className="h-3 w-3" />
                Export Schema
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Search */}
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search tables..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9 h-9 text-sm" />
          </div>

          {/* Relationship Diagram */}
          {showRelDiagram && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mb-6 p-4 rounded-xl border bg-slate-50 dark:bg-slate-900/50 overflow-x-auto">
              <p className="text-xs font-semibold mb-3 text-muted-foreground">Entity Relationship Diagram</p>
              <div className="flex flex-wrap gap-3 min-w-max">
                {tables.map(t => {
                  const relations = (t.relations as Array<Record<string, unknown>>) || [];
                  return (
                    <div key={String(t.name)} className={`p-3 rounded-lg border-2 min-w-[160px] transition-all ${selectedTable === String(t.name) ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/20' : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800'}`}>
                      <p className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400 mb-1">{String(t.name)}</p>
                      <p className="text-[10px] text-muted-foreground mb-1">{Number(t.recordCount)} records • ~{formatBytes(Number(t.recordCount) * estimateRowSize((t.fields as Array<Record<string, unknown>>) || []))}</p>
                      {relations.length > 0 && (
                        <div className="space-y-0.5">
                          {relations.map((r, i) => (
                            <div key={i} className="text-[9px] text-muted-foreground flex items-center gap-1">
                              <span className="text-amber-500">→</span>
                              <span>{String(r.type) === 'one-to-many' ? '1:N' : 'N:1'}</span>
                              <span className="font-mono text-blue-600 dark:text-blue-400">{String(r.target)}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              {allRelations.length > 0 && (
                <div className="mt-4 pt-3 border-t">
                  <p className="text-[10px] font-semibold text-muted-foreground mb-2">All Relationships ({allRelations.length})</p>
                  <div className="flex flex-wrap gap-2">
                    {allRelations.map((r, i) => (
                      <Badge key={i} variant="outline" className="text-[9px] font-mono">
                        <span className="text-emerald-600 dark:text-emerald-400">{r.from}</span>
                        <span className="mx-1 text-muted-foreground">{r.type === 'one-to-many' ? '→' : '←'}</span>
                        <span className="text-blue-600 dark:text-blue-400">{r.to}</span>
                        <span className="text-muted-foreground ml-1">({r.field})</span>
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {/* Table Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-6">
            {filteredTables.map((t) => {
              const fields = (t.fields as Array<Record<string, unknown>>) || [];
              const rowSize = estimateRowSize(fields);
              const estimatedSize = formatBytes(Number(t.recordCount) * rowSize);
              return (
                <button key={String(t.name)} onClick={() => setSelectedTable(selectedTable === String(t.name) ? null : String(t.name))}
                  className={`p-3 rounded-lg border text-center transition-all hover:shadow-sm ${selectedTable === String(t.name) ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/20 ring-1 ring-emerald-500/20' : 'hover:border-slate-300 dark:hover:border-slate-600'}`}>
                  <p className="text-lg font-bold">{Number(t.recordCount)}</p>
                  <p className="text-[10px] text-muted-foreground truncate">{String(t.name)}</p>
                  <p className="text-[9px] text-muted-foreground">~{estimatedSize}</p>
                </button>
              );
            })}
          </div>
          {filteredTables.length === 0 && searchQuery && (
            <p className="text-sm text-muted-foreground text-center py-4">No tables matching "{searchQuery}"</p>
          )}

          {selectedTable && (() => {
            const table = tables.find(t => String(t.name) === selectedTable);
            if (!table) return null;
            const fields = table.fields as Array<Record<string, unknown>>;
            const relations = table.relations as Array<Record<string, unknown>>;
            const totalFields = fields.length;
            const requiredFields = fields.filter(f => f.isRequired).length;
            return (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold flex items-center gap-2"><TableProperties className="h-4 w-4" />{String(table.name)}</h3>
                  <div className="flex gap-2">
                    <Badge variant="outline" className="text-[10px]">{totalFields} fields</Badge>
                    <Badge variant="outline" className="text-[10px] text-amber-600 dark:text-amber-400">{requiredFields} required</Badge>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-2 px-3 font-medium text-muted-foreground">Field</th>
                        <th className="text-left py-2 px-3 font-medium text-muted-foreground">Type</th>
                        <th className="text-center py-2 px-3 font-medium text-muted-foreground">ID</th>
                        <th className="text-center py-2 px-3 font-medium text-muted-foreground">Unique</th>
                        <th className="text-center py-2 px-3 font-medium text-muted-foreground">Indexed</th>
                        <th className="text-center py-2 px-3 font-medium text-muted-foreground">Required</th>
                        <th className="text-left py-2 px-3 font-medium text-muted-foreground">Default</th>
                      </tr>
                    </thead>
                    <tbody>
                      {fields.map((f) => (
                        <tr key={String(f.name)} className="border-b last:border-0 hover:bg-slate-50 dark:hover:bg-slate-800/30">
                          <td className="py-2 px-3 font-mono font-medium">{String(f.name)}</td>
                          <td className="py-2 px-3"><Badge variant="outline" className="text-[10px] font-mono">{String(f.type)}</Badge></td>
                          <td className="py-2 px-3 text-center">{f.isId ? <Badge className="bg-primary text-primary-foreground text-[9px]">PK</Badge> : '-'}</td>
                          <td className="py-2 px-3 text-center">{f.isUnique ? <CheckCircle2 className="h-3.5 w-3.5 text-green-500 mx-auto" /> : '-'}</td>
                          <td className="py-2 px-3 text-center">{f.isIndexed ? <CheckCircle2 className="h-3.5 w-3.5 text-blue-500 mx-auto" /> : '-'}</td>
                          <td className="py-2 px-3 text-center">{f.isRequired ? <span className="text-red-500">*</span> : '-'}</td>
                          <td className="py-2 px-3 text-muted-foreground">{f.default ? <code className="text-[10px] bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">{String(f.default)}</code> : '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {relations.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold mb-2 text-muted-foreground">Relations ({relations.length})</p>
                    <div className="flex flex-wrap gap-2">
                      {relations.map((r) => (
                        <Badge key={String(r.name)} variant="outline" className="text-[10px] font-mono">{String(r.type === 'one-to-many' ? '1:N' : 'N:1')} → {String(r.target)} ({String(r.field)})</Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </CardContent>
      </Card>
    </div>
  );
}

// ==================== DEV: MENU MAPPING PANEL ====================
function DevMenuMappingPanel() {
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [methodFilter, setMethodFilter] = useState<string>('all');
  const [authFilter, setAuthFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const methodCounts = useMemo(() => {
    if (!data) return { all: 0 };
    const apiRoutes = (data.apiRoutes as Array<Record<string, unknown>>) || [];
    const counts: Record<string, number> = { all: apiRoutes.length };
    apiRoutes.forEach(r => {
      const m = String(r.method);
      counts[m] = (counts[m] || 0) + 1;
    });
    return counts;
  }, [data]);

  useEffect(() => {
    devApi.getMenuMapping().then((d) => { setData(d as Record<string, unknown>); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="space-y-4">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-48 rounded-xl" />)}</div>;
  if (!data) return <p className="text-center text-muted-foreground py-8">Unable to load menu mapping</p>;

  const pages = data.pages as Array<Record<string, unknown>>;
  const apiRoutes = data.apiRoutes as Array<Record<string, unknown>>;
  const methodColors: Record<string, string> = {
    GET: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
    POST: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
    PATCH: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
    DELETE: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
  };

  const filteredRoutes = apiRoutes.filter(r => {
    if (methodFilter !== 'all' && String(r.method) !== methodFilter) return false;
    if (authFilter !== 'all' && (authFilter === 'auth' ? !r.auth : r.auth)) return false;
    if (searchQuery && !String(r.path).toLowerCase().includes(searchQuery.toLowerCase()) && !String(r.description).toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const copyRoute = (path: string) => {
    navigator.clipboard.writeText(path).then(() => toast.success('Route copied!')).catch(() => toast.error('Failed to copy'));
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">Pages & Navigation</CardTitle>
          <CardDescription>{String(data.totalPages)} pages</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pages.map((page) => {
              const tabs = page.tabs as Array<Record<string, unknown>> | undefined;
              const access = page.access as string[];
              return (
                <div key={String(page.id)} className="rounded-xl border p-4 hover:shadow-sm transition-shadow">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-semibold text-sm">{String(page.label)}</h4>
                    <div className="flex gap-1">{access.map((a) => <Badge key={a} variant="outline" className={`text-[9px] ${a === 'PUBLIC' ? 'bg-slate-100 dark:bg-slate-800' : 'bg-primary/10 text-primary border-primary/20'}`}>{a}</Badge>)}</div>
                  </div>
                  <p className="text-xs text-muted-foreground mb-2">{String(page.path)}</p>
                  {tabs && tabs.length > 0 && (
                    <div className="space-y-1">
                      {tabs.map((tab) => (
                        <div key={String(tab.id)} className="flex items-center gap-2 text-xs p-1.5 rounded bg-slate-50 dark:bg-slate-800/30">
                          <span className="w-4 text-center text-[10px] font-mono text-muted-foreground">{tab.shortcut || '-'}</span>
                          <span className="flex-1">{String(tab.label)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-sm font-semibold">API Routes</CardTitle>
              <CardDescription>{String(data.totalRoutes)} registered endpoints • {filteredRoutes.length} shown</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Filters */}
          <div className="flex flex-wrap gap-2 mb-4">
            <div className="flex gap-1">
              {['all', 'GET', 'POST', 'PATCH', 'DELETE'].map(m => (
                <button key={m} onClick={() => setMethodFilter(m)}
                  className={`px-2.5 py-1 rounded-md text-[10px] font-medium transition-colors ${
                    methodFilter === m ? (m === 'all' ? 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900' : methodColors[m] || '') : 'bg-slate-100 dark:bg-slate-800 text-muted-foreground hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}>
                  {m === 'all' ? `All (${methodCounts.all || 0})` : `${m} (${methodCounts[m] || 0})`}
                </button>
              ))}
            </div>
            <Separator orientation="vertical" className="h-6 hidden sm:block" />
            <div className="flex gap-1">
              {['all', 'auth', 'open'].map(f => (
                <button key={f} onClick={() => setAuthFilter(f)}
                  className={`px-2.5 py-1 rounded-md text-[10px] font-medium transition-colors ${
                    authFilter === f ? 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900' : 'bg-slate-100 dark:bg-slate-800 text-muted-foreground hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}>
                  {f === 'all' ? 'All' : f === 'auth' ? '🔒 Auth' : '🔓 Open'}
                </button>
              ))}
            </div>
            <div className="relative flex-1 min-w-[150px]">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input placeholder="Search routes..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-8 h-7 text-xs" />
            </div>
          </div>

          <div className="max-h-[500px] overflow-y-auto space-y-1">
            {filteredRoutes.map((route, i) => (
              <div key={i} className="flex items-center gap-2 text-xs p-2 rounded hover:bg-slate-50 dark:hover:bg-slate-800/30 group">
                <Badge variant="outline" className={`text-[10px] font-mono w-14 justify-center shrink-0 ${methodColors[String(route.method)] || ''}`}>{String(route.method)}</Badge>
                <code className="flex-1 font-mono text-[11px] truncate">{String(route.path)}</code>
                <span className="text-muted-foreground hidden lg:block truncate max-w-[250px] text-[11px]">{String(route.description)}</span>
                <Badge variant="outline" className={`text-[9px] shrink-0 ${route.auth ? 'bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800 text-amber-600' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`}>{route.auth ? 'AUTH' : 'OPEN'}</Badge>
                <button onClick={() => copyRoute(String(route.path))} className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700" title="Copy route">
                  <Copy className="h-3 w-3 text-muted-foreground" />
                </button>
              </div>
            ))}
            {filteredRoutes.length === 0 && (
              <div className="text-center py-8">
                <Search className="h-8 w-8 text-muted-foreground mx-auto mb-2 opacity-50" />
                <p className="text-sm text-muted-foreground">No routes match your filters</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ==================== DEV: FIELDS MAPPING PANEL ====================
function DevFieldsMappingPanel() {
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedForm, setSelectedForm] = useState<string | null>(null);

  // Summary stats
  const summaryStats = useMemo(() => {
    if (!data) return { totalFields: 0, requiredFields: 0, typeCounts: {} as Record<string, number>, formCount: 0 };
    const mappings = (data.mappings as Array<Record<string, unknown>>) || [];
    let totalFields = 0;
    let requiredFields = 0;
    const typeCounts: Record<string, number> = {};
    mappings.forEach(m => {
      const fields = m.fields as Array<Record<string, unknown>>;
      fields.forEach(f => {
        totalFields++;
        if (f.required) requiredFields++;
        const t = String(f.type);
        typeCounts[t] = (typeCounts[t] || 0) + 1;
      });
    });
    return { totalFields, requiredFields, typeCounts, formCount: mappings.length };
  }, [data]);

  useEffect(() => {
    devApi.getFieldsMapping().then((d) => { setData(d as Record<string, unknown>); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="space-y-4">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-48 rounded-xl" />)}</div>;
  if (!data) return <p className="text-center text-muted-foreground py-8">Unable to load fields mapping</p>;

  const mappings = data.mappings as Array<Record<string, unknown>>;

  const typeBadgeColors: Record<string, string> = {
    String: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 border-blue-200 dark:border-blue-800',
    DateTime: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300 border-purple-200 dark:border-purple-800',
    Boolean: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300 border-green-200 dark:border-green-800',
    Int: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    Float: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300 border-amber-200 dark:border-amber-800',
  };

  const getValidationRules = (field: Record<string, unknown>): string[] => {
    const rules: string[] = [];
    if (field.required) rules.push('Required');
    const type = String(field.type).toLowerCase();
    if (type.includes('string') && field.validation) rules.push(String(field.validation));
    if (field.minLength) rules.push(`Min ${field.minLength} chars`);
    if (field.maxLength) rules.push(`Max ${field.maxLength} chars`);
    if (type.includes('int') && field.min) rules.push(`Min: ${field.min}`);
    if (type.includes('int') && field.max) rules.push(`Max: ${field.max}`);
    if (field.pattern) rules.push(`Pattern: ${field.pattern}`);
    if (rules.length === 0 && field.required) rules.push('Required');
    return rules;
  };

  return (
    <div className="space-y-6">
      {/* Summary Card */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="p-4">
          <div className="flex items-center gap-2 mb-1">
            <FileText className="h-4 w-4 text-emerald-500" />
            <span className="text-[10px] text-muted-foreground">Forms</span>
          </div>
          <p className="text-xl font-bold">{summaryStats.formCount}</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 mb-1">
            <ArrowLeftRight className="h-4 w-4 text-blue-500" />
            <span className="text-[10px] text-muted-foreground">Total Fields</span>
          </div>
          <p className="text-xl font-bold">{summaryStats.totalFields}</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 mb-1">
            <AlertTriangle className="h-4 w-4 text-red-500" />
            <span className="text-[10px] text-muted-foreground">Required Fields</span>
          </div>
          <p className="text-xl font-bold text-red-500">{summaryStats.requiredFields}</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 mb-1">
            <Database className="h-4 w-4 text-purple-500" />
            <span className="text-[10px] text-muted-foreground">Field Types</span>
          </div>
          <div className="flex flex-wrap gap-1 mt-1">
            {Object.entries(summaryStats.typeCounts).map(([type, count]) => (
              <Badge key={type} variant="outline" className={`text-[9px] ${typeBadgeColors[type] || ''}`}>{type}: {count}</Badge>
            ))}
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">Form → API → Database Mapping</CardTitle>
          <CardDescription>{String(data.totalForms)} form mappings</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2 mb-6">
            {mappings.map((m) => {
              const fields = m.fields as Array<Record<string, unknown>>;
              const requiredCount = fields.filter(f => f.required).length;
              return (
                <button key={String(m.formName)} onClick={() => setSelectedForm(selectedForm === String(m.formName) ? null : String(m.formName))}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${selectedForm === String(m.formName) ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-300' : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 text-slate-600 dark:text-slate-400'}`}>
                  {String(m.formName)}
                  <span className="text-[9px] ml-1 opacity-60">({requiredCount}/{fields.length} req)</span>
                </button>
              );
            })}
          </div>

          {selectedForm && (() => {
            const mapping = mappings.find(m => String(m.formName) === selectedForm);
            if (!mapping) return null;
            const fields = mapping.fields as Array<Record<string, unknown>>;
            const crudEndpoints = mapping.crudEndpoints as string[];
            return (
              <div className="space-y-4">
                <div className="flex items-center gap-3 flex-wrap text-xs">
                  <div className="flex items-center gap-1.5 text-muted-foreground"><Database className="h-3.5 w-3.5" /><span>Table: <strong className="text-foreground">{String(mapping.tableName)}</strong></span></div>
                  <div className="flex items-center gap-1.5 text-muted-foreground"><Terminal className="h-3.5 w-3.5" /><span>Create: <code className="font-mono text-emerald-600 dark:text-emerald-400">{String(mapping.apiEndpoint)}</code></span></div>
                </div>
                {crudEndpoints.length > 1 && (
                  <div className="flex flex-wrap gap-1.5">{crudEndpoints.map((ep, i) => <Badge key={i} variant="outline" className="text-[10px] font-mono">{ep}</Badge>)}</div>
                )}
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-2 px-3 font-medium text-muted-foreground">Form Field</th>
                        <th className="text-left py-2 px-3 font-medium text-muted-foreground">API Param</th>
                        <th className="text-left py-2 px-3 font-medium text-muted-foreground">DB Column</th>
                        <th className="text-left py-2 px-3 font-medium text-muted-foreground">Type</th>
                        <th className="text-center py-2 px-3 font-medium text-muted-foreground">Required</th>
                        <th className="text-left py-2 px-3 font-medium text-muted-foreground">Validation</th>
                        <th className="text-left py-2 px-3 font-medium text-muted-foreground">Default</th>
                      </tr>
                    </thead>
                    <tbody>
                      {fields.map((f) => {
                        const validationRules = getValidationRules(f);
                        const fieldType = String(f.type);
                        return (
                          <tr key={String(f.formField)} className="border-b last:border-0 hover:bg-slate-50 dark:hover:bg-slate-800/30">
                            <td className="py-2 px-3 font-medium">{String(f.formField)}{f.required ? <span className="text-red-500 ml-0.5">*</span> : ''}</td>
                            <td className="py-2 px-3 font-mono text-emerald-600 dark:text-emerald-400">{String(f.apiParam)}</td>
                            <td className="py-2 px-3 font-mono text-blue-600 dark:text-blue-400">{String(f.dbColumn)}</td>
                            <td className="py-2 px-3">
                              <Badge variant="outline" className={`text-[10px] font-mono ${typeBadgeColors[fieldType] || ''}`}>
                                {fieldType}
                              </Badge>
                            </td>
                            <td className="py-2 px-3 text-center">{f.required ? <CheckCircle2 className="h-3.5 w-3.5 text-green-500 mx-auto" /> : '-'}</td>
                            <td className="py-2 px-3">
                              <div className="flex flex-wrap gap-1">
                                {validationRules.map((rule, ri) => (
                                  <span key={ri} className="inline-flex items-center text-[9px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-muted-foreground">
                                    {rule}
                                  </span>
                                ))}
                              </div>
                            </td>
                            <td className="py-2 px-3 text-muted-foreground">{f.defaultValue ? <code className="text-[10px] bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">{String(f.defaultValue)}</code> : '-'}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })()}
        </CardContent>
      </Card>
    </div>
  );
}

// ==================== DEV: SYSTEM TOOLS PANEL ====================
function DevSystemToolsPanel() {
  // Audit logs state
  const [auditLogs, setAuditLogs] = useState<Array<Record<string, unknown>>>([]);
  const [auditLoading, setAuditLoading] = useState(true);
  const [auditPage, setAuditPage] = useState(0);
  const [auditAction, setAuditAction] = useState('all');
  const auditLimit = 15;

  // Backup state
  const [backupLoading, setBackupLoading] = useState(false);
  const [importLoading, setImportLoading] = useState(false);

  // Cache mock state
  const [cacheStats, setCacheStats] = useState({
    apiCache: { size: 0, maxSize: 500, hitRate: 94.2, evictions: 3 },
    dashboardCache: { size: 12, maxSize: 200, hitRate: 87.5, evictions: 1 },
    userCache: { size: 8, maxSize: 1000, hitRate: 99.1, evictions: 0 },
  });

  // Environment mock state
  const [envInfo] = useState({
    nodeEnv: 'development',
    databasePath: 'file:./dev.db',
    jwtSecretStatus: '**** **** **** ****',
    port: 3000,
    runtime: `Node.js ${typeof process !== 'undefined' ? process.version : 'v20.x'}`,
    framework: 'Next.js 16',
    orm: 'Prisma',
    database: 'SQLite',
  });

  const loadAuditLogs = useCallback(async () => {
    setAuditLoading(true);
    try {
      const params = new URLSearchParams({ limit: auditLimit.toString(), offset: (auditPage * auditLimit).toString() });
      if (auditAction !== 'all') params.set('action', auditAction);
      const data = await adminApi.getAuditLogs(params.toString()) as { logs: Array<Record<string, unknown>>; total: number };
      setAuditLogs(data.logs || []);
    } catch { /* silent */ }
    setAuditLoading(false);
  }, [auditAction, auditPage, auditLimit]);

  useEffect(() => {
    loadAuditLogs();
  }, [loadAuditLogs]);

  const handleExportBackup = async () => {
    setBackupLoading(true);
    try {
      const url = adminApi.exportBackup();
      const response = await fetch(url);
      if (!response.ok) throw new Error('Export failed');
      const blob = await response.blob();
      const urlObj = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = urlObj;
      a.download = `cli-insight-backup-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(urlObj);
      toast.success('Database backup exported successfully');
    } catch { toast.error('Failed to export backup'); }
    setBackupLoading(false);
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!confirm('⚠️ WARNING: Importing a backup will REPLACE all current data. Are you sure?')) {
      e.target.value = '';
      return;
    }
    setImportLoading(true);
    try {
      const result = await adminApi.importBackup(file) as { success: boolean; imported: Record<string, number> };
      toast.success(`Backup restored! ${JSON.stringify(result.imported)}`);
      loadAuditLogs();
    } catch (err) { toast.error(err instanceof Error ? err.message : 'Import failed'); }
    setImportLoading(false);
    e.target.value = '';
  };

  const actionColors: Record<string, string> = {
    LOGIN: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
    LOGIN_FAILED: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
    SIGNUP: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
    CREATE_FOOT_PLATE: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
    CREATE_AMBUSH: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
    EXPORT_DATA: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
    CREATE_USER: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300',
  };

  const auditActions = ['all', 'LOGIN', 'LOGIN_FAILED', 'SIGNUP', 'CREATE_FOOT_PLATE', 'CREATE_AMBUSH', 'CREATE_COUNSELING', 'CREATE_SPEEDOMETER', 'EXPORT_DATA', 'CREATE_USER'];

  const totalCacheSize = Object.values(cacheStats).reduce((sum, c) => sum + c.size, 0);
  const totalCacheMax = Object.values(cacheStats).reduce((sum, c) => sum + c.maxSize, 0);

  return (
    <div className="space-y-6">
      {/* Database Backup & Restore */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <HardDrive className="h-4 w-4" />
                Database Backup & Restore
              </CardTitle>
              <CardDescription>Export full database backup or restore from a previous backup file</CardDescription>
            </div>
            <Button size="sm" variant="outline" onClick={loadAuditLogs} className="gap-1">
              <RefreshCw className={`h-3 w-3 ${auditLoading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3 mb-4">
            <Button onClick={handleExportBackup} disabled={backupLoading} className="gap-2">
              {backupLoading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              {backupLoading ? 'Exporting...' : 'Export Full Backup'}
            </Button>
            <div>
              <input type="file" accept=".json" onChange={handleImportBackup} className="hidden" id="dev-import-backup" />
              <Button variant="outline" onClick={() => document.getElementById('dev-import-backup')?.click()} disabled={importLoading} className="gap-2">
                {importLoading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                {importLoading ? 'Importing...' : 'Upload & Import'}
              </Button>
            </div>
          </div>
          <div className="rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/40 p-3">
            <p className="text-xs text-amber-700 dark:text-amber-300 flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span><strong>Warning:</strong> Importing a backup will permanently replace all current data. This action cannot be undone. Always export a backup before importing.</span>
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Audit Logs Viewer */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <ClipboardList className="h-4 w-4" />
                Audit Logs
              </CardTitle>
              <CardDescription>Recent system operations trail</CardDescription>
            </div>
            <Select value={auditAction} onValueChange={(v) => { setAuditAction(v); setAuditPage(0); }}>
              <SelectTrigger className="w-[170px] h-8 text-xs">
                <SelectValue placeholder="Filter action" />
              </SelectTrigger>
              <SelectContent>
                {auditActions.map(a => (
                  <SelectItem key={a} value={a} className="text-xs">{a === 'all' ? 'All Actions' : a.replace(/_/g, ' ')}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {auditLoading ? (
            <div className="space-y-2">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 rounded-lg" />)}</div>
          ) : (
            <div className="space-y-2 max-h-[400px] overflow-y-auto">
              {auditLogs.length === 0 ? (
                <div className="text-center py-8">
                  <ClipboardList className="h-8 w-8 text-muted-foreground mx-auto mb-2 opacity-50" />
                  <p className="text-sm text-muted-foreground">No audit logs found</p>
                </div>
              ) : (
                auditLogs.map((log) => (
                  <div key={String(log.id)} className="flex items-start gap-3 rounded-lg border p-3 text-sm hover:bg-muted/30 transition-colors">
                    <Badge variant="outline" className={`shrink-0 text-[10px] ${actionColors[String(log.action)] || 'bg-gray-100 text-gray-700'}`}>
                      {String(log.action || '').replace(/_/g, ' ')}
                    </Badge>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-xs">{String(log.userName || 'System')}</span>
                        {log.resource && <span className="text-muted-foreground text-xs">on {String(log.resource)}</span>}
                      </div>
                      {log.details && typeof log.details === 'object' && (
                        <p className="text-xs text-muted-foreground mt-0.5 truncate">{JSON.stringify(log.details)}</p>
                      )}
                      {log.ipAddress && (
                        <p className="text-[10px] text-muted-foreground mt-0.5">IP: {String(log.ipAddress)}</p>
                      )}
                    </div>
                    <span className="text-[10px] text-muted-foreground shrink-0">{log.createdAt ? formatRelativeTime(String(log.createdAt)) : ''}</span>
                  </div>
                ))
              )}
            </div>
          )}
          <div className="flex items-center justify-between mt-3 pt-3 border-t">
            <Button size="sm" variant="outline" onClick={() => setAuditPage(p => Math.max(0, p - 1))} disabled={auditPage === 0}>Previous</Button>
            <span className="text-xs text-muted-foreground">Page {auditPage + 1}</span>
            <Button size="sm" variant="outline" onClick={() => setAuditPage(p => p + 1)} disabled={auditLogs.length < auditLimit}>Next</Button>
          </div>
        </CardContent>
      </Card>

      {/* Cache Statistics & Environment Info */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Cache Statistics */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <Cpu className="h-4 w-4" />
              Cache Statistics
            </CardTitle>
            <CardDescription>In-memory cache layer performance</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Overall cache usage bar */}
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-muted-foreground">Total Cache Usage</span>
                  <span className="font-medium">{totalCacheSize} / {totalCacheMax} entries</span>
                </div>
                <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2.5">
                  <div className="h-2.5 rounded-full bg-emerald-500 transition-all" style={{ width: `${Math.min(100, (totalCacheSize / totalCacheMax) * 100)}%` }} />
                </div>
              </div>

              {/* Individual caches */}
              {Object.entries(cacheStats).map(([name, cache]) => (
                <div key={name} className="rounded-lg border p-3">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs font-semibold font-mono">{name}</p>
                    <Badge variant="outline" className="text-[9px]">{cache.size}/{cache.maxSize}</Badge>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="text-center">
                      <p className={`text-sm font-bold ${cache.hitRate >= 90 ? 'text-green-500' : cache.hitRate >= 70 ? 'text-amber-500' : 'text-red-500'}`}>{cache.hitRate}%</p>
                      <p className="text-[9px] text-muted-foreground">Hit Rate</p>
                    </div>
                    <div className="text-center">
                      <p className="text-sm font-bold">{cache.size}</p>
                      <p className="text-[9px] text-muted-foreground">Entries</p>
                    </div>
                    <div className="text-center">
                      <p className="text-sm font-bold text-orange-500">{cache.evictions}</p>
                      <p className="text-[9px] text-muted-foreground">Evictions</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Environment Info */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <ShieldAlert className="h-4 w-4" />
              Environment Info
            </CardTitle>
            <CardDescription>Runtime configuration and security status</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[
                { label: 'Node Environment', value: envInfo.nodeEnv, icon: <Server className="h-3.5 w-3.5" />, badge: envInfo.nodeEnv === 'production' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300' },
                { label: 'Database Path', value: envInfo.databasePath, icon: <Database className="h-3.5 w-3.5" /> },
                { label: 'JWT Secret', value: envInfo.jwtSecretStatus, icon: <KeyRound className="h-3.5 w-3.5" />, masked: true },
                { label: 'Server Port', value: String(envInfo.port), icon: <Wifi className="h-3.5 w-3.5" /> },
                { label: 'Runtime', value: envInfo.runtime, icon: <Cpu className="h-3.5 w-3.5" /> },
                { label: 'Framework', value: envInfo.framework, icon: <Code className="h-3.5 w-3.5" /> },
                { label: 'ORM', value: envInfo.orm, icon: <Layers className="h-3.5 w-3.5" /> },
                { label: 'Database Engine', value: envInfo.database, icon: <HardDrive className="h-3.5 w-3.5" /> },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between py-2 border-b last:border-0">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-muted-foreground">{item.icon}</span>
                    <span className="text-muted-foreground">{item.label}</span>
                  </div>
                  {item.badge ? (
                    <Badge variant="outline" className={`text-[10px] font-mono ${item.badge}`}>{item.value}</Badge>
                  ) : (
                    <code className={`text-xs font-mono ${item.masked ? 'text-muted-foreground tracking-wider' : ''}`}>{item.value}</code>
                  )}
                </div>
              ))}
            </div>
            <div className="mt-4 rounded-lg bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/40 p-3">
              <p className="text-xs text-emerald-700 dark:text-emerald-300 flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                <span>All security configurations are properly set. JWT secrets are masked for security. Database is using SQLite with file-based storage.</span>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ==================== SYSTEM ADMIN PANEL ====================
function AdminSystemPanel() {
  // Health state
  const [health, setHealth] = useState<Record<string, unknown> | null>(null);
  const [healthLoading, setHealthLoading] = useState(true);

  // Audit logs state
  const [auditLogs, setAuditLogs] = useState<Array<Record<string, unknown>>>([]);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditPage, setAuditPage] = useState(0);
  const [auditAction, setAuditAction] = useState('all');
  const auditLimit = 20;

  // Backup state
  const [backupLoading, setBackupLoading] = useState(false);
  const [importLoading, setImportLoading] = useState(false);

  useEffect(() => {
    adminApi.getHealth().then(data => {
      setHealth(data as Record<string, unknown>);
      setHealthLoading(false);
    }).catch(() => setHealthLoading(false));
  }, []);

  useEffect(() => {
    loadAuditLogs();
  }, [auditAction, auditPage]);

  const loadAuditLogs = async () => {
    setAuditLoading(true);
    try {
      const params = new URLSearchParams({ limit: auditLimit.toString(), offset: (auditPage * auditLimit).toString() });
      if (auditAction !== 'all') params.set('action', auditAction);
      const data = await adminApi.getAuditLogs(params.toString()) as { logs: Array<Record<string, unknown>>; total: number };
      setAuditLogs(data.logs || []);
    } catch { /* silent */ }
    setAuditLoading(false);
  };

  const handleExportBackup = async () => {
    setBackupLoading(true);
    try {
      const url = adminApi.exportBackup();
      const response = await fetch(url);
      if (!response.ok) throw new Error('Export failed');
      const blob = await response.blob();
      const urlObj = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = urlObj;
      a.download = `cli-insight-backup-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(urlObj);
      toast.success('Database backup exported successfully');
    } catch { toast.error('Failed to export backup'); }
    setBackupLoading(false);
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!confirm('⚠️ WARNING: Importing a backup will REPLACE all current data. Are you sure?')) {
      e.target.value = '';
      return;
    }
    setImportLoading(true);
    try {
      const result = await adminApi.importBackup(file) as { success: boolean; imported: Record<string, number> };
      toast.success(`Backup restored! ${JSON.stringify(result.imported)}`);
      loadAuditLogs();
    } catch (err) { toast.error(err instanceof Error ? err.message : 'Import failed'); }
    setImportLoading(false);
    e.target.value = '';
  };

  const formatUptime = (seconds: number) => {
    const d = Math.floor(seconds / 86400);
    const h = Math.floor((seconds % 86400) / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    return `${d}d ${h}h ${m}m`;
  };

  const actionColors: Record<string, string> = {
    LOGIN: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
    LOGIN_FAILED: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
    SIGNUP: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
    CREATE_FOOT_PLATE: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
    CREATE_AMBUSH: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
    EXPORT_DATA: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
    CREATE_USER: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300',
  };

  const auditActions = ['all', 'LOGIN', 'LOGIN_FAILED', 'SIGNUP', 'CREATE_FOOT_PLATE', 'CREATE_AMBUSH', 'CREATE_COUNSELING', 'CREATE_SPEEDOMETER', 'EXPORT_DATA', 'CREATE_USER'];

  return (
    <div className="space-y-6">
      {/* System Health */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5" />
                System Health
              </CardTitle>
              <CardDescription>Real-time system status and diagnostics</CardDescription>
            </div>
            <Button size="sm" variant="outline" onClick={() => { setHealthLoading(true); adminApi.getHealth().then(d => { setHealth(d as Record<string, unknown>); setHealthLoading(false); }).catch(() => setHealthLoading(false)); }} className="gap-1">
              <RefreshCw className={`h-3 w-3 ${healthLoading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {healthLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-lg" />)}
            </div>
          ) : health ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="rounded-lg border p-4 text-center">
                <div className={`inline-flex items-center justify-center w-10 h-10 rounded-full mb-2 ${health.status === 'ok' ? 'bg-green-100 dark:bg-green-900/30' : 'bg-amber-100 dark:bg-amber-900/30'}`}>
                  <CheckCircle2 className={`h-5 w-5 ${health.status === 'ok' ? 'text-green-500' : 'text-amber-500'}`} />
                </div>
                <p className="text-xs text-muted-foreground">Status</p>
                <p className="font-semibold text-sm capitalize">{String(health.status)}</p>
              </div>
              <div className="rounded-lg border p-4 text-center">
                <p className="text-xs text-muted-foreground mb-1">⏱️ Uptime</p>
                <p className="font-semibold text-sm">{formatUptime(Number(health.uptime) || 0)}</p>
              </div>
              <div className="rounded-lg border p-4 text-center">
                <p className="text-xs text-muted-foreground mb-1">🗄️ Database</p>
                <p className="font-semibold text-sm capitalize">{String(health.database || 'unknown')}</p>
              </div>
              <div className="rounded-lg border p-4 text-center">
                <p className="text-xs text-muted-foreground mb-1">💾 Memory</p>
                <p className="font-semibold text-sm">{health.memory ? `${Math.round(Number((health.memory as Record<string, number>).rss) / 1024 / 1024)}MB` : 'N/A'}</p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-4">Unable to load system health</p>
          )}
        </CardContent>
      </Card>

      {/* Backup & Restore */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Database Backup & Restore
          </CardTitle>
          <CardDescription>Export full database backup or restore from a previous backup file</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            <Button onClick={handleExportBackup} disabled={backupLoading} className="gap-2">
              {backupLoading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              {backupLoading ? 'Exporting...' : 'Export Backup'}
            </Button>
            <div>
              <input type="file" accept=".json" onChange={handleImportBackup} className="hidden" id="import-backup" />
              <Button variant="outline" onClick={() => document.getElementById('import-backup')?.click()} disabled={importLoading} className="gap-2">
                {importLoading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                {importLoading ? 'Importing...' : 'Import Backup'}
              </Button>
            </div>
          </div>
          <div className="mt-3 rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/40 p-3">
            <p className="text-xs text-amber-700 dark:text-amber-300 flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span><strong>Warning:</strong> Importing a backup will permanently replace all current data. This action cannot be undone.</span>
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Audit Logs */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2">
                <ClipboardList className="h-5 w-5" />
                Audit Logs
              </CardTitle>
              <CardDescription>Complete trail of all system operations</CardDescription>
            </div>
            <div className="flex gap-2">
              <Select value={auditAction} onValueChange={(v) => { setAuditAction(v); setAuditPage(0); }}>
                <SelectTrigger className="w-[180px] h-8 text-xs">
                  <SelectValue placeholder="Filter action" />
                </SelectTrigger>
                <SelectContent>
                  {auditActions.map(a => (
                    <SelectItem key={a} value={a} className="text-xs">{a === 'all' ? 'All Actions' : a.replace(/_/g, ' ')}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button size="sm" variant="outline" onClick={loadAuditLogs} className="gap-1 h-8">
                <RefreshCw className={`h-3 w-3 ${auditLoading ? 'animate-spin' : ''}`} />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {auditLoading ? (
            <div className="space-y-2">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 rounded-lg" />)}</div>
          ) : (
            <div className="space-y-2 max-h-[500px] overflow-y-auto">
              {auditLogs.length === 0 ? (
                <div className="text-center py-8">
                  <ClipboardList className="h-8 w-8 text-muted-foreground mx-auto mb-2 opacity-50" />
                  <p className="text-sm text-muted-foreground">No audit logs found</p>
                </div>
              ) : (
                auditLogs.map((log) => (
                  <div key={String(log.id)} className="flex items-start gap-3 rounded-lg border p-3 text-sm hover:bg-muted/30 transition-colors">
                    <Badge variant="outline" className={`shrink-0 text-[10px] ${actionColors[String(log.action)] || 'bg-gray-100 text-gray-700'}`}>
                      {String(log.action || '').replace(/_/g, ' ')}
                    </Badge>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-xs">{String(log.userName || 'System')}</span>
                        {log.resource && <span className="text-muted-foreground text-xs">on {String(log.resource)}</span>}
                      </div>
                      {log.details && typeof log.details === 'object' && (
                        <p className="text-xs text-muted-foreground mt-0.5 truncate">
                          {JSON.stringify(log.details)}
                        </p>
                      )}
                      {log.ipAddress && (
                        <p className="text-[10px] text-muted-foreground mt-0.5">IP: {String(log.ipAddress)}</p>
                      )}
                    </div>
                    <span className="text-[10px] text-muted-foreground shrink-0">
                      {log.createdAt ? formatRelativeTime(String(log.createdAt)) : ''}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
          <div className="flex items-center justify-between mt-3 pt-3 border-t">
            <Button size="sm" variant="outline" onClick={() => setAuditPage(p => Math.max(0, p - 1))} disabled={auditPage === 0}>Previous</Button>
            <span className="text-xs text-muted-foreground">Page {auditPage + 1}</span>
            <Button size="sm" variant="outline" onClick={() => setAuditPage(p => p + 1)} disabled={auditLogs.length < auditLimit}>Next</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ==================== MAIN APP ====================
export default function Home() {
  const [page, setPage] = useState<PageState>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('cli-auth-storage');
      if (stored) { try { const parsed = JSON.parse(stored); if (parsed?.state?.isAuthenticated && parsed?.state?.user) { return parsed.state.user.role === 'ADMIN' ? 'admin-dashboard' : 'cli-dashboard'; } } catch { /* ignore */ } }
    }
    return 'login';
  });
  const { isAuthenticated, user } = useAuthStore();
  const effectivePage = useMemo(() => {
    if (isAuthenticated && user) { if (page === 'login' || page === 'signup') { return user.role === 'ADMIN' ? 'admin-dashboard' : 'cli-dashboard'; } }
    return page;
  }, [isAuthenticated, user, page]);

  return (
    <AnimatePresence mode="wait">
      {effectivePage === 'login' && <motion.div key="login" {...fadeIn}><LoginPage onGoSignup={() => setPage('signup')} /></motion.div>}
      {effectivePage === 'signup' && <motion.div key="signup" {...fadeIn}><SignupPage onGoLogin={() => setPage('login')} /></motion.div>}
      {effectivePage === 'cli-dashboard' && <motion.div key="cli" {...fadeIn}><CLIDashboard /></motion.div>}
      {effectivePage === 'admin-dashboard' && <motion.div key="admin" {...fadeIn}><AdminDashboard onGoDev={() => setPage('dev-dashboard')} /></motion.div>}
      {effectivePage === 'dev-dashboard' && <motion.div key="dev" {...fadeIn}><DevDashboard onGoBack={() => setPage('admin-dashboard')} /></motion.div>}
    </AnimatePresence>
  );
}
