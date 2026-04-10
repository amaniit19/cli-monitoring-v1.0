'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuthStore } from '@/store/auth';
import { authApi, footPlateApi, ambushApi, adminApi, reportsApi } from '@/lib/api';
import { toast } from 'sonner';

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
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger,
} from '@/components/ui/sheet';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent,
} from '@/components/ui/chart';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid,
} from 'recharts';

// === Icons ===
import {
  Train, Shield, ClipboardList, FileText, Users, BarChart3, LogOut,
  Menu, Plus, Trash2, HomeIcon, User, Download, Sun, Moon, Clock,
  AlertTriangle, CheckCircle2, XCircle, Eye, ChevronLeft, ChevronRight,
  Activity, Gauge, MapPin, Calendar, Phone, Building2, TrendingUp,
} from 'lucide-react';

// ==================== TYPES ====================
type PageState = 'login' | 'signup' | 'cli-dashboard' | 'admin-dashboard';
type CLITab = 'overview' | 'foot-plate' | 'ambush' | 'my-reports' | 'profile';
type AdminTab = 'overview' | 'cli-performance' | 'reports' | 'users' | 'export';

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
  createdAt: string;
  user?: { name: string; employeeId: string; hq: string | null };
}

interface AmbushReport {
  id: string;
  userId: string;
  date: string;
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
  overspeed: boolean;
  remarks: string | null;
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

// ==================== UTILITIES ====================
function getDayNightBadge(dayNight: string) {
  const map: Record<string, { label: string; className: string }> = {
    day: { label: 'Day', className: 'bg-amber-100 text-amber-800 border-amber-200' },
    night: { label: 'Night', className: 'bg-slate-100 text-slate-700 border-slate-200' },
    wee_hours: { label: 'Wee Hours', className: 'bg-purple-100 text-purple-700 border-purple-200' },
  };
  const info = map[dayNight] || { label: dayNight, className: '' };
  return <Badge variant="outline" className={info.className}>{info.label}</Badge>;
}

function formatDate(dateStr: string) {
  try {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

function formatDateTime(dateStr: string) {
  try {
    return new Date(dateStr).toLocaleString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  } catch {
    return dateStr;
  }
}

function toLocalDateTimeString(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function toDateString(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// ==================== LOGIN PAGE ====================
function LoginPage({ onGoSignup }: { onGoSignup: () => void }) {
  const [employeeId, setEmployeeId] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { setAuth } = useAuthStore();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employeeId || !password) {
      toast.error('Please enter Employee ID and Password');
      return;
    }
    setLoading(true);
    try {
      const data = await authApi.login(employeeId, password) as { token: string; user: { id: string; name: string; employeeId: string; phone: string; role: string; hq: string | null } };
      setAuth(data.token, data.user);
      toast.success(`Welcome, ${data.user.name}!`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Login failed';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-green-50 via-white to-amber-50">
      <div className="w-full max-w-md">
        {/* Branding */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary text-primary-foreground mb-4">
            <Train className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-primary">CLI Work Monitor</h1>
          <p className="text-muted-foreground mt-1">Chief Loco Inspector Monitoring System</p>
          <p className="text-xs text-muted-foreground mt-0.5">Indian Railways</p>
        </div>

        <Card className="shadow-lg border-green-100">
          <CardHeader>
            <CardTitle className="text-xl">Sign In</CardTitle>
            <CardDescription>Enter your credentials to access the system</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="employeeId">Employee ID</Label>
                <div className="relative">
                  <Shield className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="employeeId"
                    placeholder="e.g. ADMIN001"
                    value={employeeId}
                    onChange={(e) => setEmployeeId(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <svg className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                  <Input
                    id="password"
                    type="password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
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
      </div>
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

  const updateForm = (field: string, value: string) => setForm((f) => ({ ...f, [field]: value }));

  const addLpEntry = () => setLpList((l) => [...l, { name: '', hq: '' }]);
  const removeLpEntry = (idx: number) => setLpList((l) => l.filter((_, i) => i !== idx));
  const updateLpEntry = (idx: number, field: 'name' | 'hq', value: string) =>
    setLpList((l) => l.map((e, i) => (i === idx ? { ...e, [field]: value } : e)));

  const addAlpEntry = () => setAlpList((l) => [...l, { name: '', hq: '' }]);
  const removeAlpEntry = (idx: number) => setAlpList((l) => l.filter((_, i) => i !== idx));
  const updateAlpEntry = (idx: number, field: 'name' | 'hq', value: string) =>
    setAlpList((l) => l.map((e, i) => (i === idx ? { ...e, [field]: value } : e)));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.employeeId || !form.phone || !form.password) {
      toast.error('Please fill all required fields');
      return;
    }
    if (form.password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    if (form.password !== form.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    setLoading(true);
    try {
      const validLp = lpList.filter((e) => e.name && e.hq);
      const validAlp = alpList.filter((e) => e.name && e.hq);
      const data = await authApi.signup({
        ...form,
        lpList: validLp.length > 0 ? validLp : undefined,
        alpList: validAlp.length > 0 ? validAlp : undefined,
      }) as { token: string; user: { id: string; name: string; employeeId: string; phone: string; role: string; hq: string | null } };
      useAuthStore.getState().setAuth(data.token, data.user);
      toast.success('Registration successful!');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Registration failed';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-green-50 via-white to-amber-50">
      <div className="w-full max-w-lg">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-primary text-primary-foreground mb-3">
            <Train className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold text-primary">CLI Registration</h1>
          <p className="text-muted-foreground mt-1">Register as a Chief Loco Inspector</p>
        </div>

        <Card className="shadow-lg">
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Full Name *</Label>
                  <Input id="name" value={form.name} onChange={(e) => updateForm('name', e.target.value)} placeholder="Your full name" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="empId">Employee ID *</Label>
                  <Input id="empId" value={form.employeeId} onChange={(e) => updateForm('employeeId', e.target.value)} placeholder="e.g. CLI2024001" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number *</Label>
                  <Input id="phone" value={form.phone} onChange={(e) => updateForm('phone', e.target.value)} placeholder="10-digit mobile number" type="tel" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="hq">Headquarters (HQ)</Label>
                  <Input id="hq" value={form.hq} onChange={(e) => updateForm('hq', e.target.value)} placeholder="e.g. New Delhi" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Password *</Label>
                  <Input id="password" type="password" value={form.password} onChange={(e) => updateForm('password', e.target.value)} placeholder="Min 6 characters" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirm Password *</Label>
                  <Input id="confirmPassword" type="password" value={form.confirmPassword} onChange={(e) => updateForm('confirmPassword', e.target.value)} placeholder="Re-enter password" />
                </div>
              </div>

              {/* LP List */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-medium">LP List (Loco Pilot)</Label>
                  <Button type="button" variant="outline" size="sm" onClick={addLpEntry}>
                    <Plus className="h-3 w-3 mr-1" /> Add LP
                  </Button>
                </div>
                {lpList.map((entry, idx) => (
                  <div key={idx} className="flex gap-2 items-start">
                    <Input placeholder="LP Name" value={entry.name} onChange={(e) => updateLpEntry(idx, 'name', e.target.value)} className="flex-1" />
                    <Input placeholder="HQ" value={entry.hq} onChange={(e) => updateLpEntry(idx, 'hq', e.target.value)} className="flex-1" />
                    <Button type="button" variant="ghost" size="icon" onClick={() => removeLpEntry(idx)} className="shrink-0 text-destructive hover:text-destructive">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>

              {/* ALP List */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-medium">ALP List (Asst. Loco Pilot)</Label>
                  <Button type="button" variant="outline" size="sm" onClick={addAlpEntry}>
                    <Plus className="h-3 w-3 mr-1" /> Add ALP
                  </Button>
                </div>
                {alpList.map((entry, idx) => (
                  <div key={idx} className="flex gap-2 items-start">
                    <Input placeholder="ALP Name" value={entry.name} onChange={(e) => updateAlpEntry(idx, 'name', e.target.value)} className="flex-1" />
                    <Input placeholder="HQ" value={entry.hq} onChange={(e) => updateAlpEntry(idx, 'hq', e.target.value)} className="flex-1" />
                    <Button type="button" variant="ghost" size="icon" onClick={() => removeAlpEntry(idx)} className="shrink-0 text-destructive hover:text-destructive">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>

              <div className="flex gap-3 pt-2">
                <Button type="submit" className="flex-1" disabled={loading}>
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                      Registering...
                    </span>
                  ) : 'Register'}
                </Button>
                <Button type="button" variant="outline" onClick={onGoLogin}>Back to Login</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ==================== SIDEBAR COMPONENT ====================
function SidebarMenu({
  items, active, onSelect, onLogout, userName, userRole,
}: {
  items: Array<{ id: string; label: string; icon: React.ReactNode }>;
  active: string;
  onSelect: (id: string) => void;
  onLogout: () => void;
  userName: string;
  userRole: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {/* Mobile Hamburger */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-40 flex items-center gap-3 px-4 py-3 bg-primary text-primary-foreground shadow-md">
        <Button variant="ghost" size="icon" className="text-primary-foreground hover:bg-primary-foreground/10" onClick={() => setOpen(true)}>
          <Menu className="h-5 w-5" />
        </Button>
        <div className="flex items-center gap-2">
          <Train className="h-5 w-5" />
          <span className="font-semibold text-sm">CLI Monitor</span>
        </div>
        <div className="ml-auto text-xs opacity-80">{userName}</div>
      </div>

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col fixed top-0 left-0 bottom-0 w-60 bg-primary text-primary-foreground z-30">
        <div className="p-5 flex items-center gap-3 border-b border-primary-foreground/10">
          <div className="w-9 h-9 rounded-full bg-accent flex items-center justify-center text-accent-foreground">
            <Train className="h-5 w-5" />
          </div>
          <div>
            <div className="font-bold text-sm leading-tight">CLI Work Monitor</div>
            <div className="text-[10px] opacity-70">Railway Monitoring</div>
          </div>
        </div>
        <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
          {items.map((item) => (
            <button
              key={item.id}
              onClick={() => onSelect(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                active === item.id
                  ? 'bg-primary-foreground/15 text-primary-foreground font-medium'
                  : 'text-primary-foreground/70 hover:bg-primary-foreground/10 hover:text-primary-foreground'
              }`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-primary-foreground/10">
          <div className="flex items-center gap-2 mb-3 px-2">
            <div className="w-7 h-7 rounded-full bg-accent flex items-center justify-center text-accent-foreground text-xs font-bold">
              {userName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium truncate">{userName}</div>
              <div className="text-[10px] opacity-60">{userRole}</div>
            </div>
          </div>
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-primary-foreground/70 hover:bg-red-500/20 hover:text-red-200 transition-colors"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Sheet Sidebar */}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-72 p-0 bg-primary text-primary-foreground">
          <SheetHeader className="p-5 border-b border-primary-foreground/10">
            <SheetTitle className="flex items-center gap-3 text-primary-foreground">
              <div className="w-9 h-9 rounded-full bg-accent flex items-center justify-center text-accent-foreground">
                <Train className="h-5 w-5" />
              </div>
              <div>
                <div className="text-base font-bold">CLI Work Monitor</div>
                <div className="text-xs opacity-70">Railway Monitoring</div>
              </div>
            </SheetTitle>
          </SheetHeader>
          <nav className="flex-1 py-4 px-3 space-y-1">
            {items.map((item) => (
              <button
                key={item.id}
                onClick={() => { onSelect(item.id); setOpen(false); }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                  active === item.id
                    ? 'bg-primary-foreground/15 text-primary-foreground font-medium'
                    : 'text-primary-foreground/70 hover:bg-primary-foreground/10 hover:text-primary-foreground'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </nav>
          <div className="p-4 border-t border-primary-foreground/10 mt-auto">
            <div className="flex items-center gap-2 mb-3 px-2">
              <div className="w-7 h-7 rounded-full bg-accent flex items-center justify-center text-accent-foreground text-xs font-bold">
                {userName.charAt(0).toUpperCase()}
              </div>
              <div>
                <div className="text-sm font-medium">{userName}</div>
                <div className="text-[10px] opacity-60">{userRole}</div>
              </div>
            </div>
            <button
              onClick={() => { setOpen(false); onLogout(); }}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-primary-foreground/70 hover:bg-red-500/20 hover:text-red-200 transition-colors"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

// ==================== FOOT PLATE FORM ====================
function FootPlateForm({ onSuccess }: { onSuccess: () => void }) {
  const [form, setForm] = useState({
    reportingTime: toLocalDateTimeString(new Date()),
    crewName: '', nominatedType: 'nominated', gradation: '', trainType: 'goods',
    trainNo: '', locoNo: '', section: '', fromStation: '', toStation: '',
    fromTime: toLocalDateTimeString(new Date()), toTime: '', signalCheck: 'normal',
  });
  const [loading, setLoading] = useState(false);

  const updateField = (field: string, value: string) => setForm((f) => ({ ...f, [field]: value }));

  const calcAvailableTime = () => {
    if (!form.fromTime || !form.toTime) return null;
    const diff = new Date(form.toTime).getTime() - new Date(form.fromTime).getTime();
    if (diff <= 0) return null;
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    return `${h}h ${m}m`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.crewName || !form.trainNo || !form.locoNo || !form.section || !form.fromStation || !form.toStation || !form.fromTime) {
      toast.error('Please fill all required fields');
      return;
    }
    setLoading(true);
    try {
      await footPlateApi.submit({ ...form, toTime: form.toTime || null });
      toast.success('Foot Plate Report submitted successfully!');
      onSuccess();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Submission failed';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const availableTime = calcAvailableTime();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <ClipboardList className="h-5 w-5 text-primary" />
          New Foot Plate Report
        </CardTitle>
        <CardDescription>Fill in the foot plate inspection details</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Reporting Time *</Label>
              <Input type="datetime-local" value={form.reportingTime} onChange={(e) => updateField('reportingTime', e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Crew Name *</Label>
              <Input placeholder="Crew name" value={form.crewName} onChange={(e) => updateField('crewName', e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Nomination Type</Label>
              <Select value={form.nominatedType} onValueChange={(v) => updateField('nominatedType', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="nominated">Nominated</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Gradation</Label>
              <Input placeholder="e.g. A, B, C" value={form.gradation} onChange={(e) => updateField('gradation', e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Train Type</Label>
              <Select value={form.trainType} onValueChange={(v) => updateField('trainType', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="goods">Goods</SelectItem>
                  <SelectItem value="pass">Passenger</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Train Number *</Label>
              <Input placeholder="e.g. 12345" value={form.trainNo} onChange={(e) => updateField('trainNo', e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Loco Number *</Label>
              <Input placeholder="e.g. WAG-9-12345" value={form.locoNo} onChange={(e) => updateField('locoNo', e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Section *</Label>
              <Input placeholder="e.g. NDLS-CNB" value={form.section} onChange={(e) => updateField('section', e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>From Station *</Label>
              <Input placeholder="Origin station" value={form.fromStation} onChange={(e) => updateField('fromStation', e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>To Station *</Label>
              <Input placeholder="Destination station" value={form.toStation} onChange={(e) => updateField('toStation', e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>From Time *</Label>
              <Input type="datetime-local" value={form.fromTime} onChange={(e) => updateField('fromTime', e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>To Time</Label>
              <Input type="datetime-local" value={form.toTime} onChange={(e) => updateField('toTime', e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Signal Check</Label>
              <Select value={form.signalCheck} onValueChange={(v) => updateField('signalCheck', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="normal">Normal</SelectItem>
                  <SelectItem value="abnormal">Abnormal</SelectItem>
                  <SelectItem value="not_checked">Not Checked</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {availableTime && (
              <div className="space-y-2">
                <Label>Available Time</Label>
                <div className="flex items-center gap-2 px-3 py-2 bg-green-50 border border-green-200 rounded-md text-green-800 text-sm font-medium">
                  <Clock className="h-4 w-4" />
                  {availableTime}
                </div>
              </div>
            )}
          </div>
          <Button type="submit" className="w-full sm:w-auto" disabled={loading}>
            {loading ? 'Submitting...' : 'Submit Report'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

// ==================== AMBUSH FORM ====================
function AmbushForm({ onSuccess }: { onSuccess: () => void }) {
  const [form, setForm] = useState({
    date: toDateString(new Date()),
    cug: false, ba: false, callOut: false, whistlingCheck: false, speedCheck: false,
    securingLoad: false, shunting: false, automaticSignal: false,
    unauthorizedPerson: false, rsValveHandling: false, bagPacking: false,
    runningRoomInspection: false, cvvrs: false, overspeed: false,
    remarks: '',
  });
  const [loading, setLoading] = useState(false);

  const toggleCheck = (field: string) => setForm((f) => ({ ...f, [field]: !f[field as keyof typeof f] }));

  const checks: Array<{ key: string; label: string }> = [
    { key: 'cug', label: 'CUG (Communication)' },
    { key: 'ba', label: 'BA (First Aid Box)' },
    { key: 'callOut', label: 'Call Out Procedure' },
    { key: 'whistlingCheck', label: 'Whistling Rules' },
    { key: 'speedCheck', label: 'Speed Compliance' },
    { key: 'securingLoad', label: 'Securing of Load' },
    { key: 'shunting', label: 'Shunting Rules' },
    { key: 'automaticSignal', label: 'Automatic Signal' },
    { key: 'unauthorizedPerson', label: 'Unauthorized Person' },
    { key: 'rsValveHandling', label: 'RS Valve Handling' },
    { key: 'bagPacking', label: 'Bag Packing' },
    { key: 'runningRoomInspection', label: 'Running Room Inspection' },
    { key: 'cvvrs', label: 'CVVRS' },
    { key: 'overspeed', label: 'Overspeed Detected' },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await ambushApi.submit(form);
      toast.success('Ambush Report submitted successfully!');
      onSuccess();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Submission failed';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Shield className="h-5 w-5 text-primary" />
          New Ambush Report
        </CardTitle>
        <CardDescription>Fill in the ambush inspection checklist</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label>Date *</Label>
            <Input type="date" value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} />
          </div>
          <div className="space-y-1">
            <Label className="text-sm font-medium mb-3 block">Inspection Checklist</Label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {checks.map((check) => (
                <div key={check.key} className={`flex items-center justify-between rounded-lg border px-4 py-3 transition-colors ${
                  form[check.key as keyof typeof form]
                    ? 'bg-green-50 border-green-200'
                    : 'bg-white border-border'
                }`}>
                  <span className="text-sm font-medium">{check.label}</span>
                  <Switch
                    checked={form[check.key as keyof typeof form] as boolean}
                    onCheckedChange={() => toggleCheck(check.key)}
                  />
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="ambushRemarks">Remarks</Label>
            <Textarea id="ambushRemarks" placeholder="Additional observations..." value={form.remarks} onChange={(e) => setForm((f) => ({ ...f, remarks: e.target.value }))} rows={3} />
          </div>
          <Button type="submit" className="w-full sm:w-auto" disabled={loading}>
            {loading ? 'Submitting...' : 'Submit Report'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

// ==================== REPORTS TABLE ====================
function ReportsTable({ type, userId }: { type: 'footplate' | 'ambush'; userId?: string }) {
  const [reports, setReports] = useState<FootPlateReport[] | AmbushReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      const api = type === 'footplate' ? footPlateApi : ambushApi;
      const params = [`page=${page}`, `limit=10`];
      if (userId) params.push(`userId=${userId}`);
      const data = await api.getAll(params.join('&')) as { reports: FootPlateReport[] | AmbushReport[]; pagination: { totalPages: number } };
      setReports(data.reports);
      setTotalPages(data.pagination.totalPages);
    } catch {
      toast.error('Failed to load reports');
    } finally {
      setLoading(false);
    }
  }, [type, page, userId]);

  useEffect(() => { fetchReports(); }, [fetchReports]);

  if (loading) return <div className="space-y-3"><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /></div>;

  if (!reports || reports.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <FileText className="h-12 w-12 mx-auto mb-3 opacity-30" />
        <p className="font-medium">No reports found</p>
        <p className="text-sm">Reports will appear here once submitted</p>
      </div>
    );
  }

  return (
    <div>
      <div className="overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader>
            {type === 'footplate' ? (
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Crew</TableHead>
                <TableHead>Train</TableHead>
                <TableHead>Section</TableHead>
                <TableHead>Shift</TableHead>
                <TableHead>Signal</TableHead>
              </TableRow>
            ) : (
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead className="hidden sm:table-cell">CUG</TableHead>
                <TableHead className="hidden sm:table-cell">BA</TableHead>
                <TableHead className="hidden sm:table-cell">Overspeed</TableHead>
                <TableHead>Remarks</TableHead>
              </TableRow>
            )}
          </TableHeader>
          <TableBody>
            {reports.map((report: FootPlateReport | AmbushReport) => (
              type === 'footplate' ? (
                <TableRow key={report.id}>
                  <TableCell className="text-xs">{formatDateTime((report as FootPlateReport).reportingTime)}</TableCell>
                  <TableCell className="text-sm font-medium">{(report as FootPlateReport).crewName}</TableCell>
                  <TableCell className="text-sm">{(report as FootPlateReport).trainNo}</TableCell>
                  <TableCell className="text-sm">{(report as FootPlateReport).section}</TableCell>
                  <TableCell>{getDayNightBadge((report as FootPlateReport).dayNight)}</TableCell>
                  <TableCell>
                    <Badge variant={(report as FootPlateReport).signalCheck === 'abnormal' ? 'destructive' : 'outline'}>
                      {(report as FootPlateReport).signalCheck}
                    </Badge>
                  </TableCell>
                </TableRow>
              ) : (
                <TableRow key={report.id}>
                  <TableCell className="text-xs">{formatDate((report as AmbushReport).date)}</TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <Badge variant={(report as AmbushReport).cug ? 'default' : 'secondary'}>
                      {(report as AmbushReport).cug ? '✓' : '✗'}
                    </Badge>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <Badge variant={(report as AmbushReport).ba ? 'default' : 'secondary'}>
                      {(report as AmbushReport).ba ? '✓' : '✗'}
                    </Badge>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    {(report as AmbushReport).overspeed ? (
                      <Badge variant="destructive">Overspeed</Badge>
                    ) : (
                      <Badge variant="outline">OK</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground max-w-[150px] truncate">
                    {(report as AmbushReport).remarks || '-'}
                  </TableCell>
                </TableRow>
              )
            ))}
          </TableBody>
        </Table>
      </div>
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-4">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm text-muted-foreground">Page {page} of {totalPages}</span>
          <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}

// ==================== CLI DASHBOARD ====================
function CLIDashboard() {
  const [activeTab, setActiveTab] = useState<CLITab>('overview');
  const { user, clearAuth } = useAuthStore();
  const [refreshKey, setRefreshKey] = useState(0);

  const navItems: Array<{ id: CLITab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'Overview', icon: <HomeIcon className="h-4 w-4" /> },
    { id: 'foot-plate', label: 'Foot Plate Report', icon: <ClipboardList className="h-4 w-4" /> },
    { id: 'ambush', label: 'Ambush Report', icon: <Shield className="h-4 w-4" /> },
    { id: 'my-reports', label: 'My Reports', icon: <FileText className="h-4 w-4" /> },
    { id: 'profile', label: 'Profile', icon: <User className="h-4 w-4" /> },
  ];

  const handleSuccess = () => {
    setRefreshKey((k) => k + 1);
    setActiveTab('my-reports');
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'overview':
        return <CLIOverview userId={user?.id || ''} />;
      case 'foot-plate':
        return <FootPlateForm onSuccess={handleSuccess} />;
      case 'ambush':
        return <AmbushForm onSuccess={handleSuccess} />;
      case 'my-reports':
        return (
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">My Reports</CardTitle>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="footplate" className="w-full">
                  <TabsList>
                    <TabsTrigger value="footplate">Foot Plate</TabsTrigger>
                    <TabsTrigger value="ambush">Ambush</TabsTrigger>
                  </TabsList>
                  <TabsContent value="footplate" className="mt-4">
                    <ReportsTable type="footplate" userId={user?.id} />
                  </TabsContent>
                  <TabsContent value="ambush" className="mt-4">
                    <ReportsTable type="ambush" userId={user?.id} />
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </div>
        );
      case 'profile':
        return (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <User className="h-5 w-5 text-primary" />
                Profile
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                  <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">
                    {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                  </div>
                  <div>
                    <div className="font-medium">{user?.name || '-'}</div>
                    <div className="text-xs text-muted-foreground">Name</div>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                  <Shield className="h-5 w-5 text-primary" />
                  <div>
                    <div className="font-medium">{user?.employeeId || '-'}</div>
                    <div className="text-xs text-muted-foreground">Employee ID</div>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                  <Phone className="h-5 w-5 text-primary" />
                  <div>
                    <div className="font-medium">{user?.phone || '-'}</div>
                    <div className="text-xs text-muted-foreground">Phone</div>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                  <Building2 className="h-5 w-5 text-primary" />
                  <div>
                    <div className="font-medium">{user?.hq || '-'}</div>
                    <div className="text-xs text-muted-foreground">Headquarters</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        );
    }
  };

  return (
    <div className="min-h-screen flex">
      <SidebarMenu
        items={navItems}
        active={activeTab}
        onSelect={setActiveTab}
        onLogout={() => { clearAuth(); toast.info('Signed out'); }}
        userName={user?.name || 'User'}
        userRole={user?.role || 'CLI'}
      />
      <main className="flex-1 md:ml-60 pt-16 md:pt-0">
        <div className="p-4 md:p-6 max-w-5xl mx-auto">
          <div className="mb-6">
            <h2 className="text-xl md:text-2xl font-bold text-foreground">
              {navItems.find((i) => i.id === activeTab)?.label || 'Dashboard'}
            </h2>
          </div>
          <div key={refreshKey}>{renderContent()}</div>
        </div>
        <footer className="mt-auto py-4 text-center text-xs text-muted-foreground border-t">
          © {new Date().getFullYear()} CLI Work Monitoring System — Indian Railways
        </footer>
      </main>
    </div>
  );
}

// ==================== CLI OVERVIEW ====================
function CLIOverview({ userId }: { userId: string }) {
  const [fpReports, setFpReports] = useState<FootPlateReport[]>([]);
  const [ambushReports, setAmbushReports] = useState<AmbushReport[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [fp, am] = await Promise.all([
          footPlateApi.getAll(`userId=${userId}&limit=5`),
          ambushApi.getAll(`userId=${userId}&limit=5`),
        ]);
        setFpReports((fp as { reports: FootPlateReport[] }).reports || []);
        setAmbushReports((am as { reports: AmbushReport[] }).reports || []);
      } catch {
        // silent
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [userId]);

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => <Skeleton key={i} className="h-28" />)}
      </div>
    );
  }

  const today = new Date().toISOString().split('T')[0];
  const todayFp = fpReports.filter((r) => r.reportingTime.startsWith(today)).length;
  const todayAm = ambushReports.filter((r) => r.date.startsWith(today)).length;

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <Card className="bg-gradient-to-r from-primary to-green-700 text-primary-foreground border-0">
        <CardContent className="pt-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-white/20 flex items-center justify-center text-2xl font-bold">
              {useAuthStore.getState().user?.name?.charAt(0)?.toUpperCase() || 'C'}
            </div>
            <div>
              <h3 className="text-xl font-bold">Welcome, {useAuthStore.getState().user?.name || 'Inspector'}!</h3>
              <p className="text-sm opacity-80 mt-1">
                {useAuthStore.getState().user?.employeeId} • {useAuthStore.getState().user?.hq || 'HQ'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Today&apos;s Foot Plate</p>
                <p className="text-3xl font-bold text-primary mt-1">{todayFp}</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                <Train className="h-5 w-5 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Today&apos;s Ambush</p>
                <p className="text-3xl font-bold text-primary mt-1">{todayAm}</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center">
                <Shield className="h-5 w-5 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Reports</p>
                <p className="text-3xl font-bold text-primary mt-1">{fpReports.length + ambushReports.length}</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                <FileText className="h-5 w-5 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent Foot Plate Reports</CardTitle>
          </CardHeader>
          <CardContent>
            {fpReports.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No reports yet</p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {fpReports.slice(0, 5).map((r) => (
                  <div key={r.id} className="flex items-center justify-between py-2 border-b last:border-0">
                    <div>
                      <div className="text-sm font-medium">{r.trainNo} — {r.section}</div>
                      <div className="text-xs text-muted-foreground">{formatDate(r.reportingTime)}</div>
                    </div>
                    {getDayNightBadge(r.dayNight)}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent Ambush Reports</CardTitle>
          </CardHeader>
          <CardContent>
            {ambushReports.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No reports yet</p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {ambushReports.slice(0, 5).map((r) => (
                  <div key={r.id} className="flex items-center justify-between py-2 border-b last:border-0">
                    <div>
                      <div className="text-sm font-medium">
                        {formatDate(r.date)}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {r.overspeed && <Badge variant="destructive" className="mr-1 text-[10px] px-1">Overspeed</Badge>}
                        {!r.cug && <Badge variant="outline" className="mr-1 text-[10px] px-1">No CUG</Badge>}
                        {!r.ba && <Badge variant="outline" className="text-[10px] px-1">No BA</Badge>}
                        {r.overspeed || !r.cug || !r.ba ? null : (
                          <span className="text-[10px] text-green-600">All checks OK</span>
                        )}
                      </div>
                    </div>
                    <Eye className="h-4 w-4 text-muted-foreground" />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ==================== ADMIN DASHBOARD ====================
function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const { user, clearAuth } = useAuthStore();

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'Overview', icon: <BarChart3 className="h-4 w-4" /> },
    { id: 'cli-performance', label: 'CLI Performance', icon: <TrendingUp className="h-4 w-4" /> },
    { id: 'reports', label: 'Reports', icon: <FileText className="h-4 w-4" /> },
    { id: 'users', label: 'Users', icon: <Users className="h-4 w-4" /> },
    { id: 'export', label: 'Export', icon: <Download className="h-4 w-4" /> },
  ];

  const renderContent = () => {
    switch (activeTab) {
      case 'overview': return <AdminOverview />;
      case 'cli-performance': return <CLIPerformance />;
      case 'reports': return <AdminReports />;
      case 'users': return <UsersManagement />;
      case 'export': return <ExportData />;
    }
  };

  return (
    <div className="min-h-screen flex">
      <SidebarMenu
        items={navItems}
        active={activeTab}
        onSelect={setActiveTab}
        onLogout={() => { clearAuth(); toast.info('Signed out'); }}
        userName={user?.name || 'Admin'}
        userRole="ADMIN"
      />
      <main className="flex-1 md:ml-60 pt-16 md:pt-0">
        <div className="p-4 md:p-6 max-w-6xl mx-auto">
          <div className="mb-6">
            <h2 className="text-xl md:text-2xl font-bold">
              {navItems.find((i) => i.id === activeTab)?.label || 'Dashboard'}
            </h2>
          </div>
          {renderContent()}
        </div>
        <footer className="mt-auto py-4 text-center text-xs text-muted-foreground border-t">
          © {new Date().getFullYear()} CLI Work Monitoring System — Indian Railways
        </footer>
      </main>
    </div>
  );
}

// ==================== ADMIN OVERVIEW ====================
function AdminOverview() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('month');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const d = await adminApi.getDashboard(period) as DashboardData;
        setData(d);
      } catch {
        toast.error('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [period]);

  if (loading || !data) {
    return (
      <div className="space-y-4">
        <div className="flex gap-2">
          {['week', 'month', 'year'].map((p) => (
            <Skeleton key={p} className="h-9 w-20" />
          ))}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-28" />)}
        </div>
      </div>
    );
  }

  const { summary, dailyStats, sectionStats, abnormalities } = data;

  const dailyChartConfig = {
    footPlate: { label: 'Foot Plate', color: 'oklch(0.27 0.065 155)' },
    ambush: { label: 'Ambush', color: 'oklch(0.77 0.15 75)' },
  };

  const COLORS = ['#1a5c33', '#d97706', '#059669', '#dc2626', '#7c3aed', '#0284c7'];

  return (
    <div className="space-y-6">
      {/* Period Selector */}
      <div className="flex gap-2">
        {(['week', 'month', 'year'] as const).map((p) => (
          <Button key={p} variant={period === p ? 'default' : 'outline'} size="sm" onClick={() => setPeriod(p)}>
            {p.charAt(0).toUpperCase() + p.slice(1)}
          </Button>
        ))}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Total CLIs</p>
                <p className="text-2xl font-bold text-primary">{summary.totalCLIs}</p>
              </div>
              <div className="w-9 h-9 rounded-full bg-green-100 flex items-center justify-center">
                <Users className="h-4 w-4 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Total Reports</p>
                <p className="text-2xl font-bold text-primary">{summary.totalReports}</p>
              </div>
              <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center">
                <BarChart3 className="h-4 w-4 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Foot Plate</p>
                <p className="text-2xl font-bold">{summary.totalFootPlate}</p>
              </div>
              <div className="w-9 h-9 rounded-full bg-amber-100 flex items-center justify-center">
                <Train className="h-4 w-4 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Ambush</p>
                <p className="text-2xl font-bold">{summary.totalAmbush}</p>
              </div>
              <div className="w-9 h-9 rounded-full bg-purple-100 flex items-center justify-center">
                <Shield className="h-4 w-4 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Day/Night Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="bg-amber-50 border-amber-200">
          <CardContent className="pt-4 pb-4 text-center">
            <Sun className="h-6 w-6 text-amber-500 mx-auto mb-1" />
            <p className="text-2xl font-bold text-amber-700">{summary.dayCount}</p>
            <p className="text-xs text-amber-600">Day Shifts</p>
          </CardContent>
        </Card>
        <Card className="bg-slate-50 border-slate-200">
          <CardContent className="pt-4 pb-4 text-center">
            <Moon className="h-6 w-6 text-slate-500 mx-auto mb-1" />
            <p className="text-2xl font-bold text-slate-700">{summary.nightCount}</p>
            <p className="text-xs text-slate-600">Night Shifts</p>
          </CardContent>
        </Card>
        <Card className="bg-purple-50 border-purple-200">
          <CardContent className="pt-4 pb-4 text-center">
            <Clock className="h-6 w-6 text-purple-500 mx-auto mb-1" />
            <p className="text-2xl font-bold text-purple-700">{summary.weeHoursCount}</p>
            <p className="text-xs text-purple-600">Wee Hours</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Reporting Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Daily Reporting Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer config={dailyChartConfig} className="h-[280px] w-full">
              <BarChart data={dailyStats} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border/40" />
                <XAxis dataKey="date" tickFormatter={(v: string) => {
                  const d = new Date(v);
                  return `${d.getDate()}/${d.getMonth() + 1}`;
                }} className="text-xs" />
                <YAxis className="text-xs" />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar dataKey="footPlate" fill="var(--color-footPlate)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="ambush" fill="var(--color-ambush)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>

        {/* Section-wise Pie Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Section-wise Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            {sectionStats.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No section data available</p>
            ) : (
              <ChartContainer config={
                Object.fromEntries(sectionStats.map((s, i) => [s.section, { label: s.section, color: COLORS[i % COLORS.length] }]))
              } className="h-[280px] w-full">
                <PieChart>
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Pie
                    data={sectionStats}
                    dataKey="count"
                    nameKey="section"
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    label={({ section, count }: { section: string; count: number }) => `${section}: ${count}`}
                    labelLine={true}
                  >
                    {sectionStats.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <ChartLegend content={<ChartLegendContent nameKey="section" />} />
                </PieChart>
              </ChartContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Abnormalities */}
      {abnormalities.length > 0 && (
        <Card className="border-red-200 bg-red-50/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base text-red-700">
              <AlertTriangle className="h-5 w-5" />
              Abnormalities Detected
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {abnormalities.slice(0, 20).map((a, i) => (
                <div key={i} className="flex items-center gap-3 py-2 px-3 bg-white rounded-lg border border-red-100">
                  <XCircle className="h-4 w-4 text-red-500 shrink-0" />
                  <span className="text-sm font-medium text-red-700">{a.type}</span>
                  <span className="text-xs text-muted-foreground ml-auto">{formatDate(a.date)}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ==================== CLI PERFORMANCE TABLE ====================
function CLIPerformance() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [sortField, setSortField] = useState<string>('totalReports');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  useEffect(() => {
    (async () => {
      try {
        const d = await adminApi.getDashboard('month') as DashboardData;
        setData(d);
      } catch {
        toast.error('Failed to load CLI performance data');
      } finally {
        setLoading(false);
      }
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

  const toggleSort = (field: string) => {
    if (sortField === field) {
      setSortDir((d) => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir('desc');
    }
  };

  if (loading) return <Skeleton className="h-64" />;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">CLI Performance</CardTitle>
        <CardDescription>Click column headers to sort</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead className="hidden sm:table-cell">Employee ID</TableHead>
                <TableHead className="hidden md:table-cell">HQ</TableHead>
                <TableHead className="cursor-pointer select-none" onClick={() => toggleSort('footPlateCount')}>
                  Foot Plate {sortField === 'footPlateCount' && (sortDir === 'desc' ? '↓' : '↑')}
                </TableHead>
                <TableHead className="cursor-pointer select-none" onClick={() => toggleSort('ambushCount')}>
                  Ambush {sortField === 'ambushCount' && (sortDir === 'desc' ? '↓' : '↑')}
                </TableHead>
                <TableHead className="cursor-pointer select-none" onClick={() => toggleSort('totalReports')}>
                  Total {sortField === 'totalReports' && (sortDir === 'desc' ? '↓' : '↑')}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sorted.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    No CLI data available
                  </TableCell>
                </TableRow>
              ) : (
                sorted.map((cli) => (
                  <TableRow key={cli.id}>
                    <TableCell className="font-medium">{cli.name}</TableCell>
                    <TableCell className="hidden sm:table-cell text-sm">{cli.employeeId}</TableCell>
                    <TableCell className="hidden md:table-cell text-sm">{cli.hq || '-'}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{cli.footPlateCount}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{cli.ambushCount}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className="bg-primary text-primary-foreground">{cli.totalReports}</Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}

// ==================== ADMIN REPORTS ====================
function AdminReports() {
  const [reportType, setReportType] = useState<'footplate' | 'ambush'>('footplate');

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">All Reports</CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs value={reportType} onValueChange={(v) => setReportType(v as 'footplate' | 'ambush')}>
          <TabsList>
            <TabsTrigger value="footplate">Foot Plate Reports</TabsTrigger>
            <TabsTrigger value="ambush">Ambush Reports</TabsTrigger>
          </TabsList>
          <TabsContent value="footplate" className="mt-4">
            <ReportsTable type="footplate" />
          </TabsContent>
          <TabsContent value="ambush" className="mt-4">
            <ReportsTable type="ambush" />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

// ==================== USERS MANAGEMENT ====================
function UsersManagement() {
  const [users, setUsers] = useState<Array<{
    id: string; name: string; employeeId: string; phone: string;
    hq: string | null; isActive: boolean; createdAt: string;
    _count: { footPlateReports: number; ambushReports: number };
  }>>([]);
  const [loading, setLoading] = useState(true);

  const loadUsers = useCallback(async () => {
    try {
      const data = await adminApi.getUsers() as { users: typeof users };
      setUsers(data.users || []);
    } catch {
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadUsers(); }, [loadUsers]);

  const toggleActive = async (userId: string, isActive: boolean) => {
    try {
      await adminApi.updateUser(userId, isActive);
      toast.success(`User ${isActive ? 'activated' : 'deactivated'}`);
      loadUsers();
    } catch {
      toast.error('Failed to update user');
    }
  };

  if (loading) return <Skeleton className="h-64" />;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">CLI Users Management</CardTitle>
        <CardDescription>{users.length} registered CLI users</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead className="hidden sm:table-cell">Employee ID</TableHead>
                <TableHead className="hidden md:table-cell">Phone</TableHead>
                <TableHead className="hidden md:table-cell">HQ</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden lg:table-cell">Reports</TableHead>
                <TableHead>Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    No users found
                  </TableCell>
                </TableRow>
              ) : (
                users.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell className="font-medium">{u.name}</TableCell>
                    <TableCell className="hidden sm:table-cell text-sm">{u.employeeId}</TableCell>
                    <TableCell className="hidden md:table-cell text-sm">{u.phone}</TableCell>
                    <TableCell className="hidden md:table-cell text-sm">{u.hq || '-'}</TableCell>
                    <TableCell>
                      <Badge variant={u.isActive ? 'default' : 'destructive'}>
                        {u.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell text-sm">
                      {u._count.footPlateReports + u._count.ambushReports}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => toggleActive(u.id, !u.isActive)}
                      >
                        {u.isActive ? 'Deactivate' : 'Activate'}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}

// ==================== EXPORT DATA ====================
function ExportData() {
  const [exportType, setExportType] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(false);

  const handleExport = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('type', exportType);
      if (startDate) params.set('startDate', startDate);
      if (endDate) params.set('endDate', endDate);

      const data = await reportsApi.exportData(params.toString()) as Record<string, unknown>;
      const jsonData = data as Record<string, unknown>;

      // Generate CSV
      let csvContent = '';

      if (jsonData.footPlateReports && Array.isArray(jsonData.footPlateReports)) {
        const fpReports = jsonData.footPlateReports as Array<Record<string, unknown>>;
        if (fpReports.length > 0) {
          const headers = ['Date', 'Crew Name', 'Train Type', 'Train No', 'Loco No', 'Section', 'From', 'To', 'Day/Night', 'Signal', 'Available Time', 'CLI Name', 'HQ'];
          csvContent += 'FOOT PLATE REPORTS\n';
          csvContent += headers.join(',') + '\n';
          fpReports.forEach((r) => {
            const user = r.user as Record<string, unknown> | undefined;
            csvContent += [
              formatDate(String(r.reportingTime || '')),
              `"${r.crewName || ''}"`,
              r.trainType || '',
              r.trainNo || '',
              r.locoNo || '',
              `"${r.section || ''}"`,
              `"${r.fromStation || ''}"`,
              `"${r.toStation || ''}"`,
              r.dayNight || '',
              r.signalCheck || '',
              r.availableTime || '',
              `"${user?.name || ''}"`,
              `"${user?.hq || ''}"`,
            ].join(',') + '\n';
          });
          csvContent += '\n';
        }
      }

      if (jsonData.ambushReports && Array.isArray(jsonData.ambushReports)) {
        const amReports = jsonData.ambushReports as Array<Record<string, unknown>>;
        if (amReports.length > 0) {
          const headers = ['Date', 'CUG', 'BA', 'Call Out', 'Whistling', 'Speed Check', 'Securing Load', 'Shunting', 'Auto Signal', 'Unauthorized', 'RS Valve', 'Bag Packing', 'Running Room', 'CVVRS', 'Overspeed', 'Remarks', 'CLI Name', 'HQ'];
          csvContent += 'AMBUSH REPORTS\n';
          csvContent += headers.join(',') + '\n';
          amReports.forEach((r) => {
            const user = r.user as Record<string, unknown> | undefined;
            csvContent += [
              formatDate(String(r.date || '')),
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
              r.overspeed ? 'Yes' : 'No',
              `"${r.remarks || ''}"`,
              `"${user?.name || ''}"`,
              `"${user?.hq || ''}"`,
            ].join(',') + '\n';
          });
        }
      }

      if (!csvContent) {
        toast.error('No data to export');
        return;
      }

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `cli-reports-${toDateString(new Date())}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast.success('Report exported successfully!');
    } catch {
      toast.error('Failed to export data');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Download className="h-5 w-5 text-primary" />
          Export Reports
        </CardTitle>
        <CardDescription>Download report data as CSV file</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Report Type</Label>
              <Select value={exportType} onValueChange={setExportType}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Reports</SelectItem>
                  <SelectItem value="footplate">Foot Plate Only</SelectItem>
                  <SelectItem value="ambush">Ambush Only</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Start Date</Label>
              <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>End Date</Label>
              <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </div>
          </div>
          <Button onClick={handleExport} disabled={loading} className="w-full sm:w-auto">
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                Exporting...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Download className="h-4 w-4" />
                Export as CSV
              </span>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// ==================== MAIN APP ====================
export default function Home() {
  const [page, setPage] = useState<PageState>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('cli-auth-storage');
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (parsed?.state?.isAuthenticated && parsed?.state?.user) {
            return parsed.state.user.role === 'ADMIN' ? 'admin-dashboard' : 'cli-dashboard';
          }
        } catch { /* ignore */ }
      }
    }
    return 'login';
  });
  const { isAuthenticated, user } = useAuthStore();

  const effectivePage = useMemo(() => {
    if (isAuthenticated && user) {
      if (page === 'login' || page === 'signup') {
        return user.role === 'ADMIN' ? 'admin-dashboard' : 'cli-dashboard';
      }
    }
    return page;
  }, [isAuthenticated, user, page]);

  switch (effectivePage) {
    case 'login':
      return <LoginPage onGoSignup={() => setPage('signup')} />;
    case 'signup':
      return <SignupPage onGoLogin={() => setPage('login')} />;
    case 'cli-dashboard':
      return <CLIDashboard />;
    case 'admin-dashboard':
      return <AdminDashboard />;
    default:
      return <LoginPage onGoSignup={() => setPage('signup')} />;
  }
}
