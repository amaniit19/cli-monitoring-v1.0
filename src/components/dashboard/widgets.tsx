'use client';

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useAuthStore } from '@/store/auth';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';
import {
  Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Tooltip, TooltipTrigger, TooltipContent,
} from '@/components/ui/tooltip';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger,
} from '@/components/ui/dialog';
import {
  Sheet, SheetContent, SheetHeader, SheetTitle,
} from '@/components/ui/sheet';
import {
  Popover, PopoverTrigger, PopoverContent,
} from '@/components/ui/popover';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { formatDate, formatDateTime, formatRelativeTime, fadeIn, toDateString } from '@/lib/utils';
import {
  ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent,
} from '@/components/ui/chart';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from 'recharts';
import { footPlateApi, ambushApi, userStatsApi, adminGapsApi, reminderApi, remindersApi, counselingApi, messagesApi, activityApi, userApi, adminApi, announcementApi, reportsApi } from '@/lib/api';
import { useAutoRefresh } from '@/hooks/use-auto-refresh';
import type {
  FootPlateReport, AmbushReport, DirectMessage, InspectionGap, CounselingReport, Announcement, RecentActivity,
} from '@/lib/types';
import { getDayNightBadge, ComplianceScoreBadge } from '@/components/ui-shared';
import {
  Calendar, ChevronLeft, ChevronRight, ChevronRightIcon, Search, Activity, Clock,
  AlertTriangle, Bell, Mail, Send, SendHorizonal, Smartphone,
  MessageSquare, Train, Shield, HeartHandshake, Camera,
  Trash2, Crosshair, RefreshCw, X, MapPin, User, Info,
  Plus, Inbox, ArrowUpRight, ArrowDownRight, TrendingUp,
  Phone, Building2, BarChart3, CheckCircle2, Copy, Trophy,
  List, Megaphone, TrashIcon, HomeIcon, Keyboard, WifiOff, Sun, Moon,
  Menu, LogOut, ShieldCheck, ExternalLink, BellRing, Filter, Eye,
  UserPlus, Database, Server, FileText, Zap, Sparkles,
} from 'lucide-react';
import { useNetworkStatus } from '@/hooks/use-network-status';

// ==================== INSPECTION COVERAGE CALENDAR ====================
export function InspectionCoverageCalendar({ dailyStats }: { dailyStats: Array<{ date: string; footPlate: number; ambush: number }> }) {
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
export function WeeklyHeatmap({ dailyStats }: { dailyStats: Array<{ date: string; footPlate: number; ambush: number }> }) {
  const heatmapData = useMemo(() => {
    const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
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
        week.push({ day: dayNames[d], count, date: dateStr });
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
            {/* Week labels */}
            <div className="flex items-center gap-1 pl-10">
              {weekLabels.map((label, i) => (
                <div key={i} className="w-12 text-center text-[10px] text-muted-foreground">{label}</div>
              ))}
            </div>
            {heatmapData.weeks.map((week, dayIdx) => (
              <div key={dayIdx} className="flex items-center gap-1">
                <div className="w-9 text-right text-xs text-muted-foreground pr-1">{week[0].day}</div>
                {week.map((day, weekIdx) => (
                  <div
                    key={weekIdx}
                    className={`w-12 h-10 rounded-md flex items-center justify-center text-xs font-medium transition-colors cursor-default ${getColor(day.count, heatmapData.maxCount)} ${
                      day.count > 0 ? 'text-white dark:text-white' : 'text-muted-foreground/50'
                    }`}
                    title={`${day.day} ${day.date}: ${day.count} inspection${day.count !== 1 ? 's' : ''}`}
                  >
                    {day.count}
                  </div>
                ))}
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

// ==================== INSPECTION ROUTE HEAT MAP ====================
export function InspectionRouteHeatMap({ sectionStats }: { sectionStats: Array<{ section: string; count: number }> }) {
  if (!sectionStats || sectionStats.length === 0) return null;

  const maxCount = Math.max(...sectionStats.map((s) => s.count), 1);
  const sortedSections = [...sectionStats].sort((a, b) => b.count - a.count);

  const getHeatColor = (count: number, max: number) => {
    if (count === 0) return 'bg-muted/60 dark:bg-muted/30 text-muted-foreground/50';
    const ratio = count / max;
    if (ratio >= 0.75) return 'bg-green-700 dark:bg-green-600 text-white';
    if (ratio >= 0.5) return 'bg-green-500 dark:bg-green-500 text-white';
    if (ratio >= 0.25) return 'bg-green-300 dark:bg-green-700 text-green-900 dark:text-green-100';
    return 'bg-amber-200 dark:bg-amber-700 text-amber-800 dark:text-amber-100';
  };

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <MapPin className="h-4 w-4 text-primary" />
          Inspection Route Heat Map
        </CardTitle>
        <CardDescription>Visual breakdown of inspection frequency by route section</CardDescription>
      </CardHeader>
      <CardContent>
        {/* Legend */}
        <div className="flex items-center gap-3 mb-4 text-[10px] text-muted-foreground">
          <span className="flex items-center gap-1">
            <span className="w-4 h-3 rounded-sm bg-amber-200 dark:bg-amber-700" />Low
          </span>
          <span className="flex items-center gap-1">
            <span className="w-4 h-3 rounded-sm bg-green-300 dark:bg-green-700" />Medium
          </span>
          <span className="flex items-center gap-1">
            <span className="w-4 h-3 rounded-sm bg-green-500 dark:bg-green-500" />High
          </span>
          <span className="flex items-center gap-1">
            <span className="w-4 h-3 rounded-sm bg-green-700 dark:bg-green-600" />Highest
          </span>
        </div>

        {/* Grid layout */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
          {sortedSections.map((section) => {
            const percentage = maxCount > 0 ? Math.round((section.count / maxCount) * 100) : 0;
            return (
              <Tooltip key={section.section}>
                <TooltipTrigger asChild>
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className={`rounded-lg p-3 flex flex-col items-center justify-center min-h-[72px] transition-all duration-200 hover:scale-105 hover:shadow-md cursor-default ${getHeatColor(section.count, maxCount)}`}
                  >
                    <span className="text-lg font-bold leading-tight">{section.count}</span>
                    <span className="text-[10px] font-medium mt-0.5 truncate max-w-full text-center">{section.section}</span>
                    {section.count > 0 && (
                      <span className="text-[9px] opacity-70 mt-0.5">{percentage}% of top</span>
                    )}
                  </motion.div>
                </TooltipTrigger>
                <TooltipContent className="text-xs">
                  <div className="font-medium">{section.section}</div>
                  <div>{section.count} inspection{section.count !== 1 ? 's' : ''}</div>
                  <div className="text-muted-foreground">{percentage}% of most inspected route</div>
                </TooltipContent>
              </Tooltip>
            );
          })}
        </div>

        {/* Summary bar */}
        <div className="mt-4 pt-3 border-t border-border">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{sectionStats.length} route{sectionStats.length !== 1 ? 's' : ''} covered</span>
            <span>Total: {sectionStats.reduce((s, sec) => s + sec.count, 0)} inspections</span>
          </div>
          <div className="mt-2 h-2 rounded-full bg-muted/60 overflow-hidden">
            <div className="h-full rounded-full bg-gradient-to-r from-amber-300 via-green-400 to-green-700 transition-all duration-700" style={{ width: '100%' }} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ==================== CLI PERFORMANCE SCORE ====================
export function CLIPerformanceScore({ score, grade }: { score: number; grade: string }) {
  const radius = 28;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  const gradeConfig: Record<string, { ring: string; bg: string; text: string; border: string }> = {
    A: { ring: '#16a34a', bg: 'bg-green-50 dark:bg-green-900/20', text: 'text-green-700 dark:text-green-400', border: 'border-green-200 dark:border-green-800' },
    B: { ring: '#0d9488', bg: 'bg-teal-50 dark:bg-teal-900/20', text: 'text-teal-700 dark:text-teal-400', border: 'border-teal-200 dark:border-teal-800' },
    C: { ring: '#d97706', bg: 'bg-amber-50 dark:bg-amber-900/20', text: 'text-amber-700 dark:text-amber-400', border: 'border-amber-200 dark:border-amber-800' },
    D: { ring: '#ea580c', bg: 'bg-orange-50 dark:bg-orange-900/20', text: 'text-orange-700 dark:text-orange-400', border: 'border-orange-200 dark:border-orange-800' },
  };
  const colors = gradeConfig[grade] || gradeConfig.D;

  return (
    <div className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border ${colors.bg} ${colors.border}`}>
      <div className="relative w-12 h-12 shrink-0">
        <svg width="48" height="48" viewBox="0 0 48 48" className="transform -rotate-90">
          <circle cx="24" cy="24" r={radius} fill="none" stroke="oklch(0.90 0.02 155)" strokeWidth="4" className="dark:stroke-[oklch(0.25,0.04,155)]" />
          <motion.circle
            cx="24" cy="24" r={radius}
            fill="none"
            stroke={colors.ring}
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 1, ease: 'easeOut', delay: 0.2 }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className={`text-xs font-bold ${colors.text}`}>{grade}</span>
        </div>
      </div>
      <div className="flex flex-col">
        <span className={`text-sm font-bold ${colors.text}`}>{score}</span>
        <span className="text-[9px] text-muted-foreground">score</span>
      </div>
    </div>
  );
}

// ==================== GLOBAL SEARCH COMPONENT ====================
export function GlobalSearch({ mode, onOpenReport }: {
  mode: 'cli' | 'admin';
  onOpenReport: (type: 'footplate' | 'ambush', id: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Array<{ id: string; type: 'footplate' | 'ambush' | 'user'; title: string; subtitle: string; highlight?: string }>>([]);
  const [suggestions, setSuggestions] = useState<Array<{ id: string; type: 'footplate' | 'ambush'; label: string; category: string }>>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);
  const suggestionsRef = useRef<NodeJS.Timeout | null>(null);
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

  const doSuggestions = useCallback((q: string) => {
    if (!q.trim() || q.trim().length < 2) { setSuggestions([]); setShowSuggestions(false); return; }
    const lowerQ = q.toLowerCase().trim();
    const now = new Date();

    // Generate date suggestions
    const dateSuggestions: Array<{ id: string; type: 'footplate' | 'ambush'; label: string; category: string }> = [];
    const dateStr = formatDate(now.toISOString());
    if (dateStr.toLowerCase().includes(lowerQ)) {
      dateSuggestions.push({ id: 'today', type: 'footplate', label: `Today: ${dateStr}`, category: 'Date' });
    }
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const weekStr = formatDate(weekAgo.toISOString());
    if (weekStr.toLowerCase().includes(lowerQ)) {
      dateSuggestions.push({ id: 'week', type: 'footplate', label: `A week ago: ${weekStr}`, category: 'Date' });
    }
    const monthStr = now.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
    if (monthStr.toLowerCase().includes(lowerQ)) {
      dateSuggestions.push({ id: 'month', type: 'footplate', label: `This month: ${monthStr}`, category: 'Date' });
    }

    if (dateSuggestions.length > 0) {
      setSuggestions(dateSuggestions);
      setShowSuggestions(true);
      return;
    }

    // Generate category suggestion
    const catSuggestions: Array<{ id: string; type: 'footplate' | 'ambush'; label: string; category: string }> = [];
    if ('train'.includes(lowerQ) || 'number'.includes(lowerQ) || 'trainno'.includes(lowerQ)) {
      catSuggestions.push({ id: 'train-search', type: 'footplate', label: `Search by train number: "${q}"`, category: 'Train' });
    }
    if ('crew'.includes(lowerQ) || 'name'.includes(lowerQ) || 'driver'.includes(lowerQ)) {
      catSuggestions.push({ id: 'crew-search', type: 'footplate', label: `Search by crew name: "${q}"`, category: 'Crew' });
    }
    if ('route'.includes(lowerQ) || 'section'.includes(lowerQ) || 'station'.includes(lowerQ)) {
      catSuggestions.push({ id: 'route-search', type: 'footplate', label: `Search by route/section: "${q}"`, category: 'Route' });
    }
    if (catSuggestions.length > 0) {
      setSuggestions(catSuggestions);
      setShowSuggestions(true);
      return;
    }

    setShowSuggestions(false);
    setSuggestions([]);
  }, []);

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
        highlight: q,
      }));

      const amResults = (amData as { reports: AmbushReport[] }).reports.map((r) => ({
        id: r.id,
        type: 'ambush' as const,
        title: `Ambush: ${formatDate(r.date)}`,
        subtitle: r.remarks ? r.remarks.slice(0, 60) : 'No remarks',
        highlight: q,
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
    // Show suggestions quickly for shorter queries
    if (suggestionsRef.current) clearTimeout(suggestionsRef.current);
    if (val.trim().length >= 2) {
      suggestionsRef.current = setTimeout(() => doSuggestions(val), 150);
    }
    debounceRef.current = setTimeout(() => doSearch(val), 300);
  };

  const highlightText = (text: string, query: string) => {
    if (!query.trim()) return text;
    const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    return text.replace(regex, (match) => `<mark class="bg-primary/20 text-foreground font-semibold rounded px-0.5">${match}</mark>`);
  };

  const handleSelect = (item: typeof results[0]) => {
    if (item.type === 'footplate' || item.type === 'ambush') {
      onOpenReport(item.type, item.id);
    }
    setOpen(false);
    setShowSuggestions(false);
    setQuery('');
  };

  const handleSelectSuggestion = (item: typeof suggestions[0]) => {
    setQuery(item.label.split(': ')[1]?.trim() || query);
    setShowSuggestions(false);
    // Trigger search immediately
    setTimeout(() => doSearch(item.label.split(': ')[1]?.trim() || query), 0);
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="relative w-full max-w-xs">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          ref={inputRef}
          placeholder="Search by train, crew, date, route..."
          value={query}
          onChange={(e) => handleChange(e.target.value)}
          onFocus={() => { if (results.length > 0) setOpen(true); if (suggestions.length > 0) setShowSuggestions(true); }}
          className="pl-9 pr-16 h-9 text-sm"
        />
        <kbd className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 hidden sm:inline-flex h-5 items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
          <span className="text-xs">&#x2318;</span>K
        </kbd>
        {loading && <span className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent text-muted-foreground sm:right-12" />}
      </div>
      {/* Search Suggestions */}
      {showSuggestions && suggestions.length > 0 && !open && (
        <div className="absolute top-full left-0 mt-1 w-80 bg-card border rounded-lg shadow-lg z-50">
          <div className="px-3 py-2 border-b">
            <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">Suggestions</p>
          </div>
          {suggestions.map((item) => (
            <button
              key={`${item.id}-${item.category}`}
              className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-muted/50 transition-colors text-left border-b last:border-0"
              onClick={() => handleSelectSuggestion(item)}
            >
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate" dangerouslySetInnerHTML={{ __html: highlightText(item.label, query) }} />
                <p className="text-[10px] text-muted-foreground">{item.category}</p>
              </div>
              <Search className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
            </button>
          ))}
        </div>
      )}
      {/* Search Results */}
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
                <p className="text-sm font-medium truncate" dangerouslySetInnerHTML={{ __html: highlightText(item.title, item.highlight || '') }} />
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
export function InspectionProgressRing({ userId }: { userId: string }) {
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
                stroke="oklch(0.90 0.02 155)"
                strokeWidth="10"
                className="dark:stroke-[oklch(0.25,0.04,155)]"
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
export function DashboardFooter() {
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
      <footer className="mt-auto footer-gradient-border footer-gradient-bg">
        <div className="footer-top-bar" />
        <div className="py-5 px-3 md:px-6 flex flex-col items-center gap-4 text-xs text-primary-foreground/80 footer-fade-in" style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}>
          {/* Top row: links + sync */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 w-full">
            <div className="flex items-center gap-4">
              <button className="footer-link" onClick={() => setPrivacyOpen(true)}>Privacy Policy</button>
              <button className="footer-link" onClick={() => setHelpOpen(true)}>Help</button>
              <button className="footer-link" onClick={() => setContactOpen(true)}>Contact</button>
            </div>
            <div className="flex items-center gap-2.5 order-first sm:order-last">
              <div className="footer-system-status">
                <span className="footer-system-dot" />
                <span>System Status: Online</span>
              </div>
              <span className="text-primary-foreground/40">•</span>
              <span className="flex items-center gap-1.5">
                <Activity className="h-3 w-3 text-green-400 animate-heartbeat" />
                <span>Last sync: <span className="font-medium text-primary-foreground/90">{lastSync}</span></span>
              </span>
            </div>
          </div>
          {/* Divider */}
          <div className="w-full max-w-xl h-px bg-primary-foreground/10" />
          {/* Bottom row: branding */}
          <div className="flex flex-col items-center gap-2">
            {/* Indian Railways logo + Powered by */}
            <div className="flex items-center gap-3 flex-wrap justify-center">
              <img src="/indian-railway-logo.png" alt="Indian Railways" className="w-5 h-5 object-contain opacity-70" />
              <span>&copy; {new Date().getFullYear()} CLI Work Monitoring System</span>
              <span className="hidden sm:inline text-primary-foreground/20">|</span>
              <span className="flex items-center gap-1 text-[10px] font-medium text-primary-foreground/50">
                v2.4.0
              </span>
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-foreground/5 border border-primary-foreground/10">
              <span className="text-[10px] text-primary-foreground/60">Powered by Ocenotech Pvt. Ltd.</span>
              <Sparkles className="h-3 w-3 text-primary-foreground/40" />
            </div>
          </div>
        </div>
      </footer>

      {/* Privacy Policy Dialog */}
      <Dialog open={privacyOpen} onOpenChange={setPrivacyOpen}>
        <DialogContent className="dialog-backdrop-enhanced dialog-spring-entrance dialog-top-gradient">
          <DialogHeader className="dialog-header-gradient">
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
        <DialogContent className="dialog-backdrop-enhanced dialog-spring-entrance dialog-top-gradient">
          <DialogHeader className="dialog-header-gradient">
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
        <DialogContent className="dialog-backdrop-enhanced dialog-spring-entrance dialog-top-gradient">
          <DialogHeader className="dialog-header-gradient">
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
export function CLIMessageInbox() {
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
export function SendMessageDialog({ cliId, cliName, open, onClose }: { cliId: string; cliName: string; open: boolean; onClose: () => void }) {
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
export function InspectionTargetTracker({ currentCount, target, label }: { currentCount: number; target?: number; label?: string }) {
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

        <div className="mb-3 flex items-center gap-5">
          <ProgressRing percentage={percentage} size={90} strokeWidth={9} color={percentage >= 100 ? 'oklch(0.55 0.17 145)' : percentage >= 70 ? 'oklch(0.55 0.17 145)' : percentage >= 40 ? 'oklch(0.77 0.15 75)' : 'oklch(0.60 0.22 25)'} />
          <div className="flex-1 min-w-0">
            <div className="flex items-end justify-between mb-1.5">
              <div>
                <span className="text-2xl font-bold">{currentCount}</span>
                <span className="text-sm text-muted-foreground"> / {monthlyTarget}</span>
              </div>
              <span className="text-lg font-bold text-primary">{percentage}%</span>
            </div>
            <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
              <motion.div
                className={`h-full rounded-full ${progressBarColor}`}
                initial={{ width: 0 }}
                animate={{ width: `${percentage}%` }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
              />
            </div>
            <div className="relative">
              <div className="absolute top-0 h-3 w-0.5 bg-muted-foreground/40" style={{ left: `${Math.min(100, Math.round((daysElapsed / daysInMonth) * 100))}%` }} title={`Expected by today: ${expectedByNow}`} />
            </div>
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

// ==================== INSPECTION GAP ALERT (FEATURE 2) ====================
export function InspectionGapAlert() {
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
                  {gap.daysSinceActivity >= 999 ? 'Never' : `${gap.daysSinceActivity} days`}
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
export function StatusBadge({ status, onCycle }: { status: string; onCycle: () => void }) {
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
export function RemindersInbox() {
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

  if (loading) {
    return (
      <motion.div {...fadeIn} className="space-y-4">
        <Card>
          <CardHeader><Skeleton className="h-6 w-40" /></CardHeader>
          <CardContent className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}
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
            <Bell className="h-5 w-5 text-amber-500" />
            Reminders Inbox
          </CardTitle>
          <CardDescription>Reminders sent to you by the admin</CardDescription>
        </CardHeader>
        <CardContent>
          {reminders.length === 0 ? (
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

// ==================== STATUS WORKFLOW BAR ====================
export function StatusWorkflowBar({ isAdmin }: { isAdmin?: boolean }) {
  const [stats, setStats] = useState<{ submitted: number; reviewed: number; flagged: number } | null>(null);
  const { user } = useAuthStore();

  useEffect(() => {
    reportsApi.getStatusStats().then(setStats).catch(() => {});
  }, []);

  if (!stats) return <Skeleton className="h-20 w-full" />;

  const steps = [
    { label: 'Submitted', count: stats.submitted, color: stats.submitted > 0 ? 'bg-blue-500 dark:bg-blue-400' : 'bg-muted-foreground/30', ring: stats.submitted > 0 ? 'ring-blue-200 dark:ring-blue-800' : 'ring-muted' },
    { label: 'Reviewed', count: stats.reviewed, color: stats.reviewed > 0 ? 'bg-green-500 dark:bg-green-400' : 'bg-muted-foreground/30', ring: stats.reviewed > 0 ? 'ring-green-200 dark:ring-green-800' : 'ring-muted' },
    { label: 'Flagged', count: stats.flagged, color: stats.flagged > 0 ? 'bg-red-500 dark:bg-red-400' : 'bg-muted-foreground/30', ring: stats.flagged > 0 ? 'ring-red-200 dark:ring-red-800' : 'ring-muted' },
  ];

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="pt-5 pb-5">
        <div className="flex items-center gap-2 mb-4">
          <Activity className="h-4 w-4 text-primary" />
          <h4 className="text-sm font-semibold text-primary">Report Status Workflow</h4>
        </div>
        <div className="flex items-center justify-between gap-2">
          {steps.map((step, i) => (
            <React.Fragment key={step.label}>
              <div className="flex flex-col items-center gap-1.5 flex-1">
                <div className={`relative w-12 h-12 rounded-full ring-4 ${step.ring} flex items-center justify-center transition-all duration-300`}>
                  <div className={`w-full h-full rounded-full ${step.color} flex items-center justify-center text-white font-bold text-sm shadow-sm transition-all duration-300`}>
                    {step.count}
                  </div>
                </div>
                <span className="text-xs font-medium text-muted-foreground">{step.label}</span>
              </div>
              {i < steps.length - 1 && (
                <div className="flex-shrink-0 flex items-center justify-center px-1">
                  <div className="w-8 sm:w-12 h-0.5 bg-gradient-to-r from-muted-foreground/20 to-muted-foreground/40 relative">
                    <ChevronRightIcon className="absolute -right-1 -top-1.5 h-3 w-3 text-muted-foreground/40" />
                  </div>
                </div>
              )}
            </React.Fragment>
          ))}
        </div>
        <p className="text-xs text-muted-foreground text-center mt-3">
          {isAdmin ? 'All users combined' : `${user?.name || 'Your'} report pipeline`}
        </p>
      </CardContent>
    </Card>
  );
}

// ==================== MONTHLY PERFORMANCE CHART ====================
export function MonthlyPerformanceChart({ userId }: { userId: string }) {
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
export function DailySummaryCard() {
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

// ==================== TIMELINE VIEW ====================
export function TimelineView({ userId }: { userId: string }) {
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
          const checks = ['cug', 'ba', 'callOut', 'whistlingCheck', 'speedCheck', 'securingLoad', 'shunting', 'automaticSignal', 'rsValveHandling', 'bagPacking', 'runningRoomInspection', 'cvvrs'] as const;
          let pass = 0;
          for (const k of checks) { if ((r as unknown as Record<string, unknown>)[k]) pass++; }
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
export function DashboardSkeleton() {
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
export function AnnouncementsPanel({ isAdmin }: { isAdmin: boolean }) {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({ title: '', content: '', priority: 'medium' as 'high' | 'medium' | 'low', type: 'info' as 'info' | 'warning' | 'urgent' });
  const [creating, setCreating] = useState(false);
  const [pinnedIds, setPinnedIds] = useState<Set<string>>(new Set());

  // Feature 5: Read/unread tracking via localStorage
  const [readIds, setReadIds] = useState<Set<string>>(new Set());

  // Load read announcement IDs from localStorage
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const stored = localStorage.getItem('cli-announcements-read');
      if (stored) {
        setReadIds(new Set(JSON.parse(stored) as string[]));
      }
    } catch { /* ignore */ }
  }, []);

  const unreadCount = useMemo(() => {
    return announcements.filter((a) => !readIds.has(a.id)).length;
  }, [announcements, readIds]);

  const markAsRead = useCallback((id: string) => {
    setReadIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      // Persist to localStorage
      if (typeof window !== 'undefined') {
        try { localStorage.setItem('cli-announcements-read', JSON.stringify(Array.from(next))); } catch { /* ignore */ }
      }
      return next;
    });
  }, []);

  const markAllAsRead = useCallback(() => {
    const allIds = announcements.map((a) => a.id);
    setReadIds(new Set(allIds));
    if (typeof window !== 'undefined') {
      try { localStorage.setItem('cli-announcements-read', JSON.stringify(allIds)); } catch { /* ignore */ }
    }
    toast.success('All announcements marked as read');
  }, [announcements]);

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
    if (!createForm.title || !createForm.content) { toast.error('Title and content are required'); return; }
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
        setCreateForm({ title: '', content: '', priority: 'medium', type: 'info' });
        fetchAnnouncements();
      } else {
        const data = await res.json() as { error?: string };
        toast.error(data.error || 'Failed to create announcement');
      }
    } catch { toast.error('Failed to create announcement'); }
    finally { setCreating(false); }
  };

  const togglePin = (id: string) => {
    setPinnedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
        toast.info('Announcement unpinned');
      } else {
        next.add(id);
        toast.success('Announcement pinned to top');
      }
      return next;
    });
  };

  const typeBadge = (type: string) => {
    const map: Record<string, { label: string; className: string; icon: React.ReactNode }> = {
      info: { label: 'Info', className: 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800', icon: <Info className="h-3 w-3 mr-1" /> },
      warning: { label: 'Warning', className: 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800', icon: <AlertTriangle className="h-3 w-3 mr-1" /> },
      urgent: { label: 'Urgent', className: 'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800', icon: <BellRing className="h-3 w-3 mr-1" /> },
    };
    const info = map[type] || map.info;
    return <Badge variant="outline" className={info.className}>{info.icon}{info.label}</Badge>;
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

  // Sort: pinned first, then by creation date
  const sortedAnnouncements = useMemo(() => {
    const pinned = announcements.filter((a) => pinnedIds.has(a.id));
    const unpinned = announcements.filter((a) => !pinnedIds.has(a.id));
    return [...pinned, ...unpinned];
  }, [announcements, pinnedIds]);

  return (
    <motion.div {...fadeIn}>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-primary" />
              <CardTitle className="text-lg">Announcements</CardTitle>
              {unreadCount > 0 && (
                <motion.span
                  key={unreadCount}
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="inline-flex items-center justify-center px-2 py-0.5 text-[10px] font-bold text-white bg-red-500 rounded-full shadow-sm"
                >
                  {unreadCount} unread
                </motion.span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {!isAdmin && unreadCount > 0 && (
                <Button variant="ghost" size="sm" className="h-7 text-xs gap-1 text-muted-foreground hover:text-foreground" onClick={markAllAsRead}>
                  <Eye className="h-3 w-3" />Mark all read
                </Button>
              )}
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
                        <Textarea placeholder="Write your announcement here..." value={createForm.content} onChange={(e) => setCreateForm((f) => ({ ...f, content: e.target.value }))} rows={4} />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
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
                        <div className="space-y-2">
                          <Label>Type</Label>
                          <Select value={createForm.type} onValueChange={(v) => setCreateForm((f) => ({ ...f, type: v as 'info' | 'warning' | 'urgent' }))}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="info">Info</SelectItem>
                              <SelectItem value="warning">Warning</SelectItem>
                              <SelectItem value="urgent">Urgent</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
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
                <div className="absolute inset-2 rounded-full bg-amber-500/10 flex items-center justify-center animate-float">
                  <Megaphone className="h-10 w-10 text-amber-500/30" />
                </div>
              </div>
              <div className="w-16 h-1 bg-gradient-to-r from-transparent via-muted-foreground/20 to-transparent mx-auto mb-3 rounded-full" />
              <p className="font-medium text-muted-foreground">No announcements yet</p>
              <p className="text-sm text-muted-foreground/70 mt-1">{isAdmin ? 'Create your first announcement to keep the team informed' : 'Check back later for updates from your administrator'}</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {sortedAnnouncements.map((a) => (
                <motion.div
                  key={a.id}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`p-4 rounded-lg border hover:bg-muted/30 transition-all hover:-translate-y-0.5 hover:shadow-md ${pinnedIds.has(a.id) ? 'ring-1 ring-primary/30 bg-primary/[0.02]' : ''} ${priorityBorder(a.priority)}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        {/* Feature 5: Unread pulsing dot indicator */}
                        {!readIds.has(a.id) && (
                          <motion.span
                            animate={{ scale: [1, 1.3, 1], opacity: [1, 0.5, 1] }}
                            transition={{ duration: 2, repeat: Infinity }}
                            className="w-2 h-2 rounded-full bg-blue-500 shrink-0"
                          />
                        )}
                        {pinnedIds.has(a.id) && <span className="text-xs text-primary font-medium flex items-center gap-0.5"><MapPin className="h-3 w-3" />Pinned</span>}
                        <h4 className={`text-sm ${!readIds.has(a.id) ? 'font-bold' : 'font-semibold'} truncate`}>{a.title}</h4>
                        {priorityBadge(a.priority)}
                        {a.type && typeBadge(a.type)}
                      </div>
                      <p className="text-sm text-muted-foreground whitespace-pre-wrap">{a.content}</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {/* Feature 5: Mark as Read button */}
                      {!readIds.has(a.id) && !isAdmin && (
                        <button
                          onClick={(e) => { e.stopPropagation(); markAsRead(a.id); }}
                          className="p-1.5 rounded-md transition-colors active:scale-[0.95] transition-transform text-muted-foreground hover:bg-blue-100 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:hover:text-blue-400"
                          title="Mark as read"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        onClick={() => togglePin(a.id)}
                        className={`p-1.5 rounded-md transition-colors active:scale-[0.95] transition-transform ${pinnedIds.has(a.id) ? 'text-primary bg-primary/10 hover:bg-primary/20' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}
                        title={pinnedIds.has(a.id) ? 'Unpin announcement' : 'Pin announcement'}
                      >
                        <MapPin className={`h-3.5 w-3.5 ${pinnedIds.has(a.id) ? 'fill-current' : ''}`} />
                      </button>
                      {isAdmin && (
                        <button
                          onClick={(e) => { e.stopPropagation(); handleDelete(a.id); }}
                          className="p-1.5 rounded-md hover:bg-red-100 dark:hover:bg-red-900/20 text-muted-foreground hover:text-red-600 transition-colors active:scale-[0.95] transition-transform"
                          title="Delete announcement"
                        >
                          <TrashIcon className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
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

// ==================== KEYBOARD SHORTCUTS MODAL ====================
export function KeyboardShortcutsModal({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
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

// ==================== OFFLINE BANNER (ENHANCED) ====================
export function OfflineBanner() {
  const isOnline = useNetworkStatus();
  const [retrying, setRetrying] = useState(false);
  const { user } = useAuthStore();

  const handleRetry = async () => {
    setRetrying(true);
    try {
      // Attempt a lightweight API call to verify connectivity
      const token = (() => { if (typeof window === 'undefined') return ''; const s = localStorage.getItem('cli-auth-storage'); if (s) { try { return JSON.parse(s)?.state?.token || ''; } catch { return ''; } } return ''; })();
      await fetch('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } });
      toast.success('Connection restored!');
    } catch {
      toast.error('Still offline. Please check your network connection.');
    } finally {
      setRetrying(false);
    }
  };

  if (isOnline) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: -40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: -40, opacity: 0 }}
        className="fixed top-0 left-0 right-0 z-[60] shadow-lg"
      >
        <div className="bg-gradient-to-r from-amber-500 via-amber-500 to-orange-500 dark:from-amber-600 dark:via-amber-600 dark:to-orange-600 text-white">
          <div className="flex items-center justify-center gap-2 py-2.5 px-4 text-sm">
            <motion.div
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              <WifiOff className="h-4 w-4" />
            </motion.div>
            <span className="font-medium">You are offline</span>
            <span className="text-white/70 hidden sm:inline">— Changes will be synced when connection is restored</span>
            <Button
              size="sm"
              variant="ghost"
              onClick={handleRetry}
              disabled={retrying}
              className="ml-2 h-7 px-3 text-xs bg-white/20 hover:bg-white/30 text-white border border-white/30 gap-1.5"
            >
              {retrying ? (
                <>
                  <span className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  Checking...
                </>
              ) : (
                <>
                  <RefreshCw className="h-3 w-3" />
                  Retry
                </>
              )}
            </Button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

// ==================== LAST SYNC INDICATOR ====================
export function LastSyncIndicator({ lastRefresh, secondsAgo, isRefreshing, onRefresh }: {
  lastRefresh?: number;
  secondsAgo: number;
  isRefreshing: boolean;
  onRefresh: () => void;
}) {
  const formatSyncTime = (secs: number) => {
    if (secs < 5) return 'Just now';
    if (secs < 60) return `${secs}s ago`;
    const mins = Math.floor(secs / 60);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    return `${hrs}h ago`;
  };

  return (
    <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/40 rounded-full px-3 py-1.5 border border-border/50">
      <div className="flex items-center gap-1.5">
        <span className={`w-1.5 h-1.5 rounded-full ${isRefreshing ? 'bg-amber-400 animate-pulse' : 'bg-green-500'}`} />
        {isRefreshing ? (
          <span className="flex items-center gap-1">
            <RefreshCw className="h-3 w-3 animate-spin" />Syncing...
          </span>
        ) : (
          <span>Last sync: <span className="font-medium text-foreground/80">{formatSyncTime(secondsAgo)}</span></span>
        )}
      </div>
      <Button variant="ghost" size="icon" className="h-6 w-6" onClick={onRefresh} disabled={isRefreshing}>
        <RefreshCw className={`h-3 w-3 ${isRefreshing ? 'animate-spin' : ''}`} />
      </Button>
    </div>
  );
}

// ==================== SUCCESS ANIMATION COMPONENT ====================
export function SuccessAnimation({ show, message }: { show: boolean; message: string }) {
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

// ==================== DARK MODE TOGGLE ====================
export function DarkModeToggle() {
  const { theme, setTheme } = useTheme();
  return (
    <button
      onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
      className="flex items-center justify-center w-9 h-9 rounded-lg text-primary-foreground/70 hover:bg-primary-foreground/10 hover:text-primary-foreground transition-colors"
      aria-label="Toggle theme"
    >
      {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}

// ==================== NOTIFICATION BELL ====================
export function NotificationBell({ onViewAll }: { onViewAll?: () => void }) {
  const [activities, setActivities] = useState<RecentActivity[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const prevCountRef = useRef(0);

  const fetchNotifications = useCallback(() => {
    setLoading(true);
    activityApi.getRecent().then((data) => {
      const acts = (data as { activities: RecentActivity[] }).activities || [];
      setActivities(acts);
      prevCountRef.current = acts.length;
    }).catch(() => { /* silent */ }).finally(() => { setLoading(false); });
    messagesApi.getUnreadCount().then((data) => {
      setUnreadCount(data.count || 0);
    }).catch(() => { /* silent */ });
  }, []);

  useEffect(() => {
    const tm = setTimeout(() => { fetchNotifications(); }, 0);
    // Auto-refresh every 30s to keep badge count fresh
    const interval = setInterval(() => {
      messagesApi.getUnreadCount().then((data) => {
        setUnreadCount(data.count || 0);
      }).catch(() => { /* silent */ });
    }, 30000);
    return () => { clearTimeout(tm); clearInterval(interval); };
  }, [fetchNotifications]);

  useEffect(() => {
    if (open) {
      const tm = setTimeout(() => { fetchNotifications(); }, 0);
      messagesApi.markAsRead('admin').then(() => {
        setUnreadCount(0);
      }).catch(() => { /* silent */ });
      return () => clearTimeout(tm);
    }
  }, [open, fetchNotifications]);

  const handleMarkAllRead = () => {
    setActivities([]);
    prevCountRef.current = 0;
    setUnreadCount(0);
    messagesApi.markAsRead('admin').catch(() => { /* silent */ });
    toast.info('All notifications marked as read');
  };

  const getNotificationIcon = (item: RecentActivity) => {
    if (item.severity === 'urgent') return <AlertTriangle className="h-4 w-4" />;
    if (item.severity === 'abnormal') return <AlertTriangle className="h-4 w-4" />;
    if (item.type === 'footplate') return <Train className="h-4 w-4" />;
    return <Shield className="h-4 w-4" />;
  };

  const getIconBg = (item: RecentActivity) => {
    if (item.severity === 'urgent') return 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400';
    if (item.severity === 'abnormal') return 'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400';
    if (item.type === 'footplate') return 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400';
    return 'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400';
  };

  const getSeverityBorder = (severity?: string) => {
    if (severity === 'urgent') return 'border-l-4 border-l-red-500';
    if (severity === 'abnormal') return 'border-l-4 border-l-amber-500';
    return 'border-l-4 border-l-green-500';
  };

  const getSeverityDot = (severity?: string) => {
    if (severity === 'urgent') return 'bg-red-500';
    if (severity === 'abnormal') return 'bg-amber-500';
    return 'bg-green-500';
  };

  const urgentCount = activities.filter((a) => a.severity === 'urgent').length;
  const abnormalCount = activities.filter((a) => a.severity === 'abnormal').length;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          className="flex items-center justify-center w-9 h-9 rounded-lg text-muted-foreground hover:bg-muted/80 hover:text-foreground transition-all duration-200 relative"
          aria-label="Notifications"
        >
          {unreadCount > 0 && (
            <span className="bell-pulse-ring" />
          )}
          {unreadCount > 0 && (
            <span className="bell-pulse-ring-2" />
          )}
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <motion.span
              key={unreadCount}
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 500, damping: 25 }}
              className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-red-500 rounded-full border-2 border-background flex items-center justify-center notification-badge-wiggle"
            >
              <span className="text-[10px] text-white font-bold leading-none">{unreadCount > 9 ? '9+' : unreadCount}</span>
            </motion.span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end" sideOffset={8} asChild>
        <motion.div
          initial={{ opacity: 0, y: -8, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
        >
          {/* Header */}
          <div className="px-4 py-3 border-b flex items-center justify-between">
            <div>
              <h4 className="text-sm font-semibold flex items-center gap-2">
                <BellRing className="h-4 w-4 text-primary" />
                Notifications
                {activities.length > 0 && (
                  <motion.span
                    key={`badge-${activities.length}`}
                    initial={{ scale: 0.8 }}
                    animate={{ scale: 1 }}
                    className="text-[10px] px-1.5 py-0.5 rounded-full bg-primary/10 text-primary font-medium"
                  >
                    {activities.length} new
                  </motion.span>
                )}
              </h4>
              <p className="text-xs text-muted-foreground mt-0.5">Latest inspections &amp; alerts</p>
            </div>
            {activities.length > 0 && (
              <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground hover:text-foreground" onClick={(e) => { e.stopPropagation(); handleMarkAllRead(); }}>
                <ShieldCheck className="h-3 w-3 mr-1" />Mark all read
              </Button>
            )}
          </div>

          {/* Severity summary chips */}
          {activities.length > 0 && (
            <div className="px-4 py-2 flex items-center gap-2 border-b bg-muted/30">
              {urgentCount > 0 && (
                <span className="flex items-center gap-1 text-[10px] text-red-600 dark:text-red-400 font-medium">
                  <span className="w-2 h-2 rounded-full bg-red-500" />{urgentCount} Urgent
                </span>
              )}
              {abnormalCount > 0 && (
                <span className="flex items-center gap-1 text-[10px] text-amber-600 dark:text-amber-400 font-medium">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />{abnormalCount} Abnormal
                </span>
              )}
              <span className="flex items-center gap-1 text-[10px] text-green-600 dark:text-green-400 font-medium">
                <span className="w-2 h-2 rounded-full bg-green-500" />{activities.length - urgentCount - abnormalCount} Normal
              </span>
            </div>
          )}

          {/* Notification list */}
          <div className="max-h-72 overflow-y-auto">
            {loading && activities.length === 0 ? (
              <div className="p-4 space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <Skeleton className="w-8 h-8 rounded-full shrink-0" />
                    <div className="flex-1 space-y-1.5">
                      <Skeleton className="h-3.5 w-3/4" />
                      <Skeleton className="h-2.5 w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : activities.length === 0 ? (
              <div className="p-6 text-center text-muted-foreground">
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.1 }}
                  className="w-16 h-16 mx-auto mb-3 empty-state-ring animate-float rounded-full bg-muted/50 flex items-center justify-center"
                >
                  <Inbox className="h-7 w-7 opacity-40" />
                </motion.div>
                <p className="text-sm font-medium">All caught up!</p>
                <p className="text-xs text-muted-foreground/60 mt-1">No new notifications</p>
              </div>
            ) : (
              <AnimatePresence mode="popLayout">
                {activities.map((item, idx) => (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    transition={{ duration: 0.15, delay: idx * 0.03 }}
                    className={`flex items-start gap-3 px-4 py-3 border-b last:border-0 hover:bg-muted/50 transition-colors cursor-default ${getSeverityBorder(item.severity)}`}
                  >
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${getIconBg(item)}`}>
                      {getNotificationIcon(item)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="text-sm font-medium truncate">{item.title}</p>
                        <span className={`w-2 h-2 rounded-full shrink-0 ${getSeverityDot(item.severity)}`} />
                      </div>
                      <p className="text-xs text-muted-foreground truncate">{item.subtitle}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <p className="text-[10px] text-muted-foreground/60">{formatRelativeTime(item.timestamp)}</p>
                        {item.userName && (
                          <p className="text-[10px] text-muted-foreground/60">• {item.userName}</p>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            )}
          </div>

          {/* Footer with View All */}
          {onViewAll && activities.length > 0 && (
            <div className="border-t">
              <Button
                variant="ghost"
                className="w-full h-9 rounded-none text-xs text-primary hover:text-primary font-medium"
                onClick={(e) => { e.stopPropagation(); setOpen(false); onViewAll(); }}
              >
                <Eye className="h-3.5 w-3.5 mr-1.5" />
                View All Notifications
                <ExternalLink className="h-3 w-3 ml-auto opacity-50" />
              </Button>
            </div>
          )}
        </motion.div>
      </PopoverContent>
    </Popover>
  );
}

// ==================== NOTIFICATION CENTER ====================
export function NotificationCenter({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [activities, setActivities] = useState<RecentActivity[]>([]);
  const [activeFilter, setActiveFilter] = useState<'all' | 'urgent' | 'abnormal' | 'normal'>('all');
  const [loading, setLoading] = useState(true);
  const autoRefreshRef = useRef<NodeJS.Timeout | null>(null);

  const fetchActivities = useCallback(() => {
    activityApi.getRecent().then((data) => {
      const acts = (data as { activities: RecentActivity[] }).activities || [];
      setActivities(acts);
    }).catch(() => { /* silent */ }).finally(() => { setLoading(false); });
  }, []);

  // Fetch on open and set up auto-refresh
  useEffect(() => {
    if (open) {
      fetchActivities();
      autoRefreshRef.current = setInterval(fetchActivities, 60000);
    }
    return () => {
      if (autoRefreshRef.current) {
        clearInterval(autoRefreshRef.current);
        autoRefreshRef.current = null;
      }
    };
  }, [open, fetchActivities]);

  const filteredActivities = useMemo(() => {
    if (activeFilter === 'all') return activities;
    return activities.filter((a) => a.severity === activeFilter);
  }, [activities, activeFilter]);

  const urgentCount = activities.filter((a) => a.severity === 'urgent').length;
  const abnormalCount = activities.filter((a) => a.severity === 'abnormal').length;
  const normalCount = activities.filter((a) => a.severity === 'normal' || !a.severity).length;

  const getNotificationIcon = (item: RecentActivity) => {
    if (item.severity === 'urgent') return <AlertTriangle className="h-5 w-5" />;
    if (item.severity === 'abnormal') return <AlertTriangle className="h-5 w-5" />;
    if (item.type === 'footplate') return <Train className="h-5 w-5" />;
    return <Shield className="h-5 w-5" />;
  };

  const getIconBg = (item: RecentActivity) => {
    if (item.severity === 'urgent') return 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400';
    if (item.severity === 'abnormal') return 'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400';
    if (item.type === 'footplate') return 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400';
    return 'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400';
  };

  const getSeverityBorder = (severity?: string) => {
    if (severity === 'urgent') return 'border-l-4 border-l-red-500';
    if (severity === 'abnormal') return 'border-l-4 border-l-amber-500';
    return 'border-l-4 border-l-green-500';
  };

  const getSeverityDot = (severity?: string) => {
    if (severity === 'urgent') return 'bg-red-500';
    if (severity === 'abnormal') return 'bg-amber-500';
    return 'bg-green-500';
  };

  const getSeverityBadge = (severity?: string) => {
    if (severity === 'urgent') return <Badge className="bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 text-[10px] px-1.5 py-0 h-5">Urgent</Badge>;
    if (severity === 'abnormal') return <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 text-[10px] px-1.5 py-0 h-5">Abnormal</Badge>;
    return <Badge className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 text-[10px] px-1.5 py-0 h-5">Normal</Badge>;
  };

  const getTypeLabel = (type: string) => {
    if (type === 'footplate') return 'Foot Plate Inspection';
    if (type === 'ambush') return 'Ambush Inspection';
    return 'Activity';
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:w-[480px] p-0 flex flex-col">
        {/* Header */}
        <SheetHeader className="p-5 border-b">
          <SheetTitle className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
              <BellRing className="h-5 w-5 text-primary" />
            </div>
            <div className="text-left">
              <div className="text-base font-bold">Notification Center</div>
              <div className="text-xs text-muted-foreground font-normal">All alerts &amp; activity feed</div>
            </div>
          </SheetTitle>
        </SheetHeader>

        {/* Stats row */}
        <div className="px-5 py-3 border-b bg-muted/20 flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
            {urgentCount} Urgent
          </div>
          <div className="flex items-center gap-1.5 text-xs font-medium text-amber-600 dark:text-amber-400">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            {abnormalCount} Abnormal
          </div>
          <div className="flex items-center gap-1.5 text-xs font-medium text-green-600 dark:text-green-400">
            <span className="w-2.5 h-2.5 rounded-full bg-green-500" />
            {normalCount} Normal
          </div>
          <div className="ml-auto text-[10px] text-muted-foreground">
            Auto-refreshes every 60s
          </div>
        </div>

        {/* Filter Tabs */}
        <Tabs value={activeFilter} onValueChange={(v) => setActiveFilter(v as 'all' | 'urgent' | 'abnormal' | 'normal')} className="px-5 pt-3">
          <TabsList className="w-full">
            <TabsTrigger value="all" className="flex-1 text-xs gap-1">
              <Filter className="h-3 w-3" />All
              <Badge variant="secondary" className="ml-0.5 text-[10px] px-1 py-0 h-4">{activities.length}</Badge>
            </TabsTrigger>
            <TabsTrigger value="urgent" className="flex-1 text-xs gap-1">
              <span className="w-2 h-2 rounded-full bg-red-500" />Urgent
              {urgentCount > 0 && <Badge variant="secondary" className="ml-0.5 text-[10px] px-1 py-0 h-4">{urgentCount}</Badge>}
            </TabsTrigger>
            <TabsTrigger value="abnormal" className="flex-1 text-xs gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-500" />Warning
              {abnormalCount > 0 && <Badge variant="secondary" className="ml-0.5 text-[10px] px-1 py-0 h-4">{abnormalCount}</Badge>}
            </TabsTrigger>
            <TabsTrigger value="normal" className="flex-1 text-xs gap-1">
              <span className="w-2 h-2 rounded-full bg-green-500" />Normal
              {normalCount > 0 && <Badge variant="secondary" className="ml-0.5 text-[10px] px-1 py-0 h-4">{normalCount}</Badge>}
            </TabsTrigger>
          </TabsList>

          {/* Content */}
          <div className="flex-1 overflow-hidden mt-3">
            <TabsContent value={activeFilter} className="m-0 h-full">
              <ScrollArea className="h-[calc(100vh-280px)]">
                {loading ? (
                  <div className="p-4 space-y-4">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <div key={i} className="flex items-start gap-3 p-3 border rounded-lg">
                        <Skeleton className="w-10 h-10 rounded-full shrink-0" />
                        <div className="flex-1 space-y-2">
                          <Skeleton className="h-4 w-2/3" />
                          <Skeleton className="h-3 w-full" />
                          <Skeleton className="h-3 w-1/3" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : filteredActivities.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
                    <motion.div
                      initial={{ opacity: 0, scale: 0.8, y: 10 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      transition={{ duration: 0.4, ease: 'easeOut' }}
                      className="relative"
                    >
                      <div className="w-20 h-20 rounded-full bg-muted/60 flex items-center justify-center mb-4 mx-auto">
                        <Bell className="h-9 w-9 text-muted-foreground/40" />
                      </div>
                      <motion.div
                        animate={{ y: [0, -4, 0] }}
                        transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
                        className="absolute -top-1 -right-1"
                      >
                        <CheckCircle2 className="h-6 w-6 text-green-400" />
                      </motion.div>
                    </motion.div>
                    <motion.p
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.15 }}
                      className="text-sm font-semibold text-foreground mt-2"
                    >
                      {activeFilter === 'all' ? 'No notifications yet' : `No ${activeFilter} notifications`}
                    </motion.p>
                    <motion.p
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.25 }}
                      className="text-xs text-muted-foreground/70 mt-1 max-w-[250px]"
                    >
                      {activeFilter === 'all'
                        ? 'When inspection reports are submitted, alerts will appear here.'
                        : activeFilter === 'urgent'
                          ? 'No urgent alerts. Everything looks good!'
                          : activeFilter === 'abnormal'
                            ? 'No abnormal findings detected.'
                            : 'Normal activity notifications will appear here.'}
                    </motion.p>
                  </div>
                ) : (
                  <div className="p-4 space-y-3">
                    <AnimatePresence mode="popLayout">
                      {filteredActivities.map((item, idx) => (
                        <motion.div
                          key={item.id}
                          initial={{ opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -12 }}
                          transition={{ duration: 0.2, delay: idx * 0.04 }}
                          className={`rounded-lg border p-3.5 hover:shadow-sm transition-all duration-200 ${getSeverityBorder(item.severity)} bg-card`}
                        >
                          <div className="flex items-start gap-3">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${getIconBg(item)}`}>
                              {getNotificationIcon(item)}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <h4 className="text-sm font-semibold truncate">{item.title}</h4>
                                <span className={`w-2 h-2 rounded-full shrink-0 ${getSeverityDot(item.severity)}`} />
                              </div>
                              <p className="text-xs text-muted-foreground leading-relaxed">{item.subtitle}</p>
                              <div className="flex items-center flex-wrap gap-2 mt-2">
                                {getSeverityBadge(item.severity)}
                                <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-5">{getTypeLabel(item.type)}</Badge>
                                <span className="text-[10px] text-muted-foreground/60 flex items-center gap-1">
                                  <Clock className="h-3 w-3" />{formatRelativeTime(item.timestamp)}
                                </span>
                                {item.userName && (
                                  <span className="text-[10px] text-muted-foreground/60 flex items-center gap-1">
                                    <User className="h-3 w-3" />{item.userName}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                )}
              </ScrollArea>
            </TabsContent>
          </div>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
}

// ==================== SIDEBAR COMPONENT ====================
function SidebarNavItems({ items, active, onSelectItem, dividerAfter, userName, userRole, onLogout, onShowShortcuts, badgeCounts, collapsed }: {
  items: Array<{ id: string; label: string; icon: React.ReactNode }>;
  active: string;
  onSelectItem: (id: string) => void;
  dividerAfter?: number;
  userName: string;
  userRole: string;
  onLogout: () => void;
  onShowShortcuts?: () => void;
  badgeCounts?: Record<string, number>;
  collapsed?: boolean;
}) {
  return (
    <>
      <nav className={`flex-1 py-4 ${collapsed ? 'px-2' : 'px-3'} space-y-1 overflow-y-auto custom-scrollbar-thin`}>
        {items.map((item, idx) => {
          const navButton = (
            <button
              onClick={() => { onSelectItem(item.id); }}
              className={`w-full flex items-center ${collapsed ? 'justify-center px-0 py-2.5' : 'gap-3 px-3 py-2.5'} rounded-lg text-sm transition-all duration-200 relative group sidebar-nav-hover ${
                active === item.id
                  ? 'bg-primary-foreground/15 text-primary-foreground font-medium sidebar-active-glow'
                  : 'text-primary-foreground/70 hover:bg-primary-foreground/10 hover:text-primary-foreground'
              }`}
              title={collapsed ? item.label : undefined}
            >
              {active === item.id && (
                <motion.div
                  className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-primary-foreground rounded-r-full"
                  layoutId="sidebar-active"
                  transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                />
              )}
              <span className="transition-transform group-hover:translate-x-0.5">{item.icon}</span>
              {!collapsed && <span className="flex-1 text-left">{item.label}</span>}
              {!collapsed && badgeCounts && badgeCounts[item.id] !== undefined && badgeCounts[item.id] > 0 && (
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
              {collapsed && badgeCounts && badgeCounts[item.id] !== undefined && badgeCounts[item.id] > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-primary-foreground text-primary text-[9px] font-bold flex items-center justify-center">
                  {badgeCounts[item.id]}
                </span>
              )}
            </button>
          );

          return (
            <React.Fragment key={item.id}>
              {collapsed ? (
                <Tooltip>
                  <TooltipTrigger asChild>{navButton}</TooltipTrigger>
                  <TooltipContent side="right" sideOffset={8} className="nav-tooltip">
                    <p className="font-medium">{item.label}</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">Navigate to {item.label}</p>
                  </TooltipContent>
                </Tooltip>
              ) : (
                navButton
              )}
              {dividerAfter !== undefined && idx === dividerAfter - 1 && (
                <div className={`my-2 ${collapsed ? 'mx-1' : 'mx-3'} border-t border-primary-foreground/10`} />
              )}
            </React.Fragment>
          );
        })}
      </nav>
    </>
  );
}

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

function SidebarActivityFeed({ collapsed }: { collapsed?: boolean }) {
  const [activities, setActivities] = useState<RecentActivity[]>([]);

  useEffect(() => {
    activityApi.getRecent().then((data) => {
      setActivities((data as { activities: RecentActivity[] }).activities?.slice(0, 5) || []);
    }).catch(() => { /* silent */ });
  }, []);

  if (activities.length === 0 || collapsed) return null;

  return (
    <div className="border-t border-primary-foreground/10 px-3 py-3">
      <div className="flex items-center gap-2 px-1 mb-2">
        <Activity className="h-3.5 w-3.5 opacity-70" />
        <span className="text-[11px] font-semibold uppercase tracking-wider opacity-70">Recent Activity</span>
      </div>
      <div className="space-y-1 max-h-40 overflow-y-auto">
        {activities.map((a) => (
          <div key={a.id} className="flex items-start gap-2 px-2 py-1.5 rounded-md hover:bg-primary-foreground/10 transition-colors">
            <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
              a.type === 'footplate'
                ? 'bg-green-500/20 text-green-300'
                : 'bg-amber-500/20 text-amber-300'
            }`}>
              {a.type === 'footplate' ? <Train className="h-3 w-3" /> : <Shield className="h-3 w-3" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] leading-tight font-medium truncate">{a.title}</p>
              <p className="text-[10px] opacity-50">{formatRelativeTime(a.timestamp)}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SidebarMenu({
  items, active, onSelect, onLogout, userName, userRole, dividerAfter, onShowShortcuts, inboxSlot, badgeCounts,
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
}) {
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  return (
    <>
      <div className="md:hidden fixed top-0 left-0 right-0 z-40 flex items-center gap-3 px-4 py-3 bg-primary text-primary-foreground shadow-md backdrop-blur-md border-b border-primary-foreground/10">
        <Button variant="ghost" size="icon" className="text-primary-foreground hover:bg-primary-foreground/10 hamburger-bounce" onClick={() => setOpen(true)}><Menu className="h-5 w-5" /></Button>
        <div className="flex items-center gap-2"><Train className="h-5 w-5" /><span className="font-semibold text-sm">CLI Monitor</span></div>
        <div className="ml-auto flex items-center gap-1">
          <NotificationBell />
          {inboxSlot}
          <div className="text-xs opacity-80">{userName}</div>
        </div>
      </div>

      <aside className={`hidden md:flex flex-col fixed top-0 left-0 bottom-0 bg-primary text-primary-foreground z-30 sidebar-desktop-slide-in transition-all duration-300 ease-in-out ${collapsed ? 'w-16' : 'w-60'}`}>
        <div className={`p-4 flex items-center gap-3 border-b border-primary-foreground/10 ${collapsed ? 'justify-center' : ''}`}>
          <div className="w-9 h-9 rounded-full bg-accent flex items-center justify-center text-accent-foreground shrink-0"><Train className="h-5 w-5" /></div>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <div className="font-bold text-sm leading-tight">CLI Work Monitor</div>
              <div className="text-[10px] opacity-70">Railway Monitoring</div>
            </div>
          )}
          {!collapsed && (
            <div className="flex items-center gap-1">
              <NotificationBell />
              {inboxSlot}
            </div>
          )}
        </div>
        {/* Collapse toggle button */}
        <div className="px-2 pt-2">
          <button
            onClick={() => setCollapsed((c) => !c)}
            className={`w-full flex items-center ${collapsed ? 'justify-center' : 'justify-end'} px-2 py-1.5 rounded-md text-primary-foreground/50 hover:text-primary-foreground hover:bg-primary-foreground/10 transition-colors`}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <motion.div
              animate={{ rotate: collapsed ? 180 : 0 }}
              transition={{ duration: 0.2 }}
            >
              <ChevronLeft className="h-4 w-4" />
            </motion.div>
          </button>
        </div>
        <SidebarNavItems items={items} active={active} onSelectItem={onSelect} dividerAfter={dividerAfter} userName={userName} userRole={userRole} onLogout={onLogout} onShowShortcuts={onShowShortcuts} badgeCounts={badgeCounts} collapsed={collapsed} />
        <SidebarActivityFeed collapsed={collapsed} />
        {/* User section at bottom */}
        <div className={`border-t border-primary-foreground/10 ${collapsed ? 'p-2' : 'p-4'}`}>
          {collapsed ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <button onClick={onLogout} className="w-full flex items-center justify-center p-2 rounded-lg text-primary-foreground/70 hover:bg-red-500/20 hover:text-red-200 transition-colors">
                  <LogOut className="h-4 w-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right" sideOffset={8} className="nav-tooltip">
                <p className="font-medium">Sign Out</p>
                <p className="text-[10px] text-muted-foreground">{userName}</p>
              </TooltipContent>
            </Tooltip>
          ) : (
            <>
              <div className="flex items-center gap-2 mb-3 px-2">
                <div className="relative shrink-0">
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-[10px] font-bold leading-none">
                    {userName.split(' ').map((n) => n.charAt(0)).slice(0, 2).join('').toUpperCase()}
                  </div>
                  <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-green-500 border-2 border-primary animate-pulse-dot" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium truncate">{userName}</div>
                  <div className="text-[10px] opacity-60">{userRole}</div>
                </div>
                <NetworkStatusDot />
                <DarkModeToggle />
              </div>
              <div className="flex items-center gap-2">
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
            </>
          )}
        </div>
      </aside>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-72 p-0 bg-primary text-primary-foreground flex flex-col mobile-sidebar-slide mobile-sidebar-gradient-overlay relative">
          <SheetHeader className="p-5 border-b border-primary-foreground/10 relative z-10">
            <SheetTitle className="flex items-center gap-3 text-primary-foreground">
              <div className="w-9 h-9 rounded-full bg-accent flex items-center justify-center text-accent-foreground"><Train className="h-5 w-5" /></div>
              <div>
                <div className="text-base font-bold">CLI Work Monitor</div>
                <div className="text-xs opacity-70">Railway Monitoring</div>
              </div>
            </SheetTitle>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto relative z-10 custom-scrollbar-thin">
            <SidebarNavItems items={items} active={active} onSelectItem={(id: string) => { onSelect(id); setOpen(false); }} dividerAfter={dividerAfter} userName={userName} userRole={userRole} onLogout={onLogout} onShowShortcuts={() => { setOpen(false); onShowShortcuts?.(); }} badgeCounts={badgeCounts} />
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

// ==================== STAT CARD COMPONENT (ENHANCED WITH SPARKLINES) ====================
function CountUpNumber({ target, duration = 800 }: { target: number | string; duration?: number }) {
  const isNonNumeric = typeof target === 'string' && isNaN(parseFloat(String(target)));
  const numericTarget = typeof target === 'number' ? target : parseFloat(String(target)) || 0;
  const [display, setDisplay] = useState(isNonNumeric ? String(target) : '0');

  useEffect(() => {
    if (isNonNumeric) return;
    const startTime = Date.now();
    const startVal = 0;
    const endVal = numericTarget;
    const step = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // easeOutCubic
      const current = Math.round(startVal + (endVal - startVal) * eased);
      setDisplay(String(current));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [numericTarget, duration, isNonNumeric]);

  return <>{display}</>;
}

export function StatCard({ label, value, icon, color, index, trend, sparklineData, tooltip, comparison }: {
  label: string; value: number | string; icon: React.ReactNode; color: string; index?: number; trend?: 'up' | 'down' | null; sparklineData?: number[]; tooltip?: string; comparison?: string;
}) {
  const [tiltStyle, setTiltStyle] = useState<React.CSSProperties>({});
  const cardRef = useRef<HTMLDivElement>(null);

  const borderMap: Record<string, string> = {
    green: 'border-t-green-500',
    amber: 'border-t-amber-500',
    primary: 'border-t-primary',
    purple: 'border-t-purple-500',
    red: 'border-t-red-500',
  };
  const gradientBgMap: Record<string, string> = {
    green: 'stat-card-gradient-green',
    amber: 'stat-card-gradient-amber',
    primary: 'stat-card-gradient-blue',
    purple: 'stat-card-gradient-purple',
    red: 'stat-card-gradient-red',
  };
  const iconBgMap: Record<string, string> = {
    green: 'bg-gradient-to-br from-green-500/20 to-green-600/10 dark:from-green-400/20 dark:to-green-500/10',
    amber: 'bg-gradient-to-br from-amber-500/20 to-amber-600/10 dark:from-amber-400/20 dark:to-amber-500/10',
    primary: 'bg-gradient-to-br from-primary/20 to-green-700/10 dark:from-primary/20 dark:to-green-600/10',
    purple: 'bg-gradient-to-br from-purple-500/20 to-purple-600/10 dark:from-purple-400/20 dark:to-purple-500/10',
    red: 'bg-gradient-to-br from-red-500/20 to-red-600/10 dark:from-red-400/20 dark:to-red-500/10',
  };
  const progressColorMap: Record<string, string> = {
    green: 'bg-green-500',
    amber: 'bg-amber-500',
    primary: 'bg-primary',
    purple: 'bg-purple-500',
    red: 'bg-red-500',
  };
  const borderColor = borderMap[color] || 'border-t-primary';
  const gradientBg = gradientBgMap[color] || gradientBgMap.primary;
  const iconBg = iconBgMap[color] || iconBgMap.primary;
  const progressColor = progressColorMap[color] || progressColorMap.primary;

  // Micro-tilt handler
  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const tiltX = (y - 0.5) * -4;
    const tiltY = (x - 0.5) * 4;
    setTiltStyle({
      transform: `perspective(600px) rotateX(${tiltX}deg) rotateY(${tiltY}deg) translateY(-2px)`,
      transition: 'transform 0.1s ease-out',
    });
  }, []);

  const handleMouseLeave = useCallback(() => {
    setTiltStyle({
      transform: 'perspective(600px) rotateX(0) rotateY(0) translateY(0)',
      transition: 'transform 0.3s ease-out',
    });
  }, []);

  const sparkline = useMemo(() => {
    if (!sparklineData || sparklineData.length < 2) return null;
    const min = Math.min(...sparklineData);
    const max = Math.max(...sparklineData);
    const range = max - min || 1;
    const w = 48;
    const h = 20;
    const points = sparklineData.map((v, i) => {
      const x = (i / (sparklineData.length - 1)) * w;
      const y = h - ((v - min) / range) * (h - 4) - 2;
      return `${x},${y}`;
    });
    const isPositive = sparklineData[sparklineData.length - 1] >= sparklineData[0];
    return { points: points.join(' '), isPositive, width: w, height: h };
  }, [sparklineData]);

  // Mini progress indicator: value as percentage of some reasonable max
  const numericValue = typeof value === 'number' ? value : parseFloat(String(value)) || 0;
  const progressPercent = Math.min(Math.max((numericValue / Math.max(numericValue * 1.5, 10)) * 100, 5), 100);

  const cardContent = (
    <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: (index || 0) * 0.08 }} className="card-stagger-enter" style={{ animationDelay: `${(index || 0) * 60}ms` }}>
      <div ref={cardRef} onMouseMove={handleMouseMove} onMouseLeave={handleMouseLeave} style={tiltStyle}>
        <Card className={`stat-card-shimmer card-elevated hover:shadow-md transition-all duration-300 border-t-4 ${borderColor} ${gradientBg} ${color === 'green' || color === 'primary' ? 'stat-card-value-good' : color === 'amber' || color === 'red' ? 'stat-card-value-concern' : ''} group relative overflow-hidden`}>
          <CardContent className="pt-5 relative">
            {/* Shine sweep effect */}
            <div className="stat-card-shine absolute inset-0 pointer-events-none" />
            <div className="flex items-center justify-between">
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1">
                  <p className="text-xs text-muted-foreground font-medium">{label}</p>
                  <span className="text-[9px] text-muted-foreground/60 flex items-center gap-0.5 shrink-0">
                    <Clock className="h-2.5 w-2.5" />now
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <motion.p
                    className="text-2xl font-bold text-primary mt-1 stat-number count-up"
                    key={String(value)}
                    initial={{ scale: 1.05 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.3 }}
                  >
                    <CountUpNumber target={value} />
                  </motion.p>
                  {trend === 'up' && <ArrowUpRight className="h-4 w-4 text-green-500 mt-1.5" />}
                  {trend === 'down' && <ArrowDownRight className="h-4 w-4 text-red-500 mt-1.5" />}
                </div>
                {/* Sparkline + comparison row */}
                <div className="flex items-end gap-2 mt-1.5">
                  {sparkline && (
                    <svg width={sparkline.width} height={sparkline.height} viewBox={`0 0 ${sparkline.width} ${sparkline.height}`} className="opacity-70 shrink-0">
                      <defs>
                        <linearGradient id={`spark-${color}-${index}`} x1="0%" y1="0%" x2="0%" y2="100%">
                          <stop offset="0%" stopColor={sparkline.isPositive ? 'oklch(0.55 0.15 145)' : 'oklch(0.60 0.22 25)'} stopOpacity="0.3" />
                          <stop offset="100%" stopColor={sparkline.isPositive ? 'oklch(0.55 0.15 145)' : 'oklch(0.60 0.22 25)'} stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      <polygon
                        points={`0,${sparkline.height} ${sparkline.points} ${sparkline.width},${sparkline.height}`}
                        fill={`url(#spark-${color}-${index})`}
                      />
                      <polyline
                        points={sparkline.points}
                        fill="none"
                        stroke={sparkline.isPositive ? 'oklch(0.55 0.15 145)' : 'oklch(0.60 0.22 25)'}
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <circle
                        cx={sparkline.width}
                        cy={sparkline.points.split(' ').pop()?.split(',')[1] || sparkline.height / 2}
                        r="2"
                        fill={sparkline.isPositive ? 'oklch(0.55 0.15 145)' : 'oklch(0.60 0.22 25)'}
                        opacity="0.8"
                      />
                    </svg>
                  )}
                  <div className="flex-1 min-w-0">
                    {/* Mini progress bar */}
                    <div className="h-1 rounded-full bg-muted/50 overflow-hidden">
                      <motion.div
                        className={`h-full rounded-full ${progressColor}`}
                        initial={{ width: 0 }}
                        animate={{ width: `${progressPercent}%` }}
                        transition={{ duration: 0.8, delay: 0.3 + (index || 0) * 0.1 }}
                      />
                    </div>
                    {comparison && (
                      <p className="text-[9px] text-muted-foreground mt-0.5 truncate">{comparison}</p>
                    )}
                  </div>
                </div>
              </div>
              <div className={`w-11 h-11 rounded-xl ${iconBg} flex items-center justify-center transition-all duration-200 group-hover:scale-110 ml-2 shrink-0`}>
                {icon}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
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

// ==================== ACTIVITY TIMELINE ====================
export function ActivityTimeline({ activities, limit }: { activities: RecentActivity[]; limit?: number }) {
  const maxItems = limit || 8;
  const displayed = activities.slice(0, maxItems);

  const getSeverityColor = (severity?: string) => {
    switch (severity) {
      case 'urgent': return { dot: 'bg-red-500', line: 'border-red-300 dark:border-red-700', badge: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400', icon: <AlertTriangle className="h-3.5 w-3.5 text-red-500" /> };
      case 'abnormal': return { dot: 'bg-amber-500', line: 'border-amber-300 dark:border-amber-700', badge: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400', icon: <AlertTriangle className="h-3.5 w-3.5 text-amber-500" /> };
      default: return { dot: 'bg-green-500', line: 'border-green-300 dark:border-green-700', badge: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400', icon: <CheckCircle2 className="h-3.5 w-3.5 text-green-500" /> };
    }
  };

  const getTypeIcon = (type: string) => {
    if (type === 'footplate') return <Train className="h-4 w-4 text-primary" />;
    if (type === 'ambush') return <Shield className="h-4 w-4 text-amber-600 dark:text-amber-400" />;
    return <Activity className="h-4 w-4 text-muted-foreground" />;
  };

  if (displayed.length === 0) {
    return (
      <Card className="hover:shadow-md transition-shadow">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Clock className="h-4 w-4 text-primary" />
            Activity Timeline
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Clock className="h-8 w-8 text-muted-foreground/40 mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">No recent activity</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Clock className="h-4 w-4 text-primary" />
              Activity Timeline
            </CardTitle>
            <CardDescription>Recent inspection activities across all CLIs</CardDescription>
          </div>
          <Badge variant="secondary" className="text-xs">
            {activities.length > maxItems ? `Showing ${maxItems} of ${activities.length}` : `${activities.length} activities`}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <motion.div
          className="relative"
          initial="hidden"
          animate="visible"
          variants={{
            hidden: {},
            visible: { transition: { staggerChildren: 0.06 } },
          }}
        >
          {/* Vertical timeline line */}
          <div className="absolute left-[18px] top-3 bottom-3 w-0.5 bg-border" />

          <div className="space-y-0">
            {displayed.map((activity, index) => {
              const colors = getSeverityColor(activity.severity);
              return (
                <motion.div
                  key={activity.id}
                  className="relative flex gap-4 pb-4 last:pb-0"
                  variants={{
                    hidden: { opacity: 0, x: -10 },
                    visible: { opacity: 1, x: 0 },
                  }}
                  transition={{ duration: 0.3 }}
                >
                  {/* Timeline dot + time badge */}
                  <div className="flex flex-col items-center shrink-0 w-[36px] relative z-10">
                    {/* Dot */}
                    <div className={`w-3.5 h-3.5 rounded-full ${colors.dot} ring-4 ring-background shrink-0 mt-1`} />
                  </div>

                  {/* Time badge (left) */}
                  <div className="absolute left-[44px] -top-1">
                    <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-md ${colors.badge}`}>
                      {formatRelativeTime(activity.timestamp)}
                    </span>
                  </div>

                  {/* Activity card (right) */}
                  <div className="flex-1 min-w-0 ml-6">
                    <div className="flex items-start gap-3 p-3 rounded-lg border hover:bg-muted/30 transition-colors group">
                      <div className="w-9 h-9 rounded-lg bg-muted/50 flex items-center justify-center shrink-0 mt-0.5">
                        {getTypeIcon(activity.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-sm font-medium truncate">{activity.title}</h4>
                          {colors.icon}
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5 truncate">{activity.subtitle}</p>
                        {activity.userName && (
                          <p className="text-[10px] text-muted-foreground/70 mt-1">by {activity.userName}</p>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </motion.div>
      </CardContent>
    </Card>
  );
}

// ==================== PROGRESS RING (REUSABLE) ====================
export function ProgressRing({ percentage, size = 120, strokeWidth = 10, color }: {
  percentage: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
}) {
  const radius = (size - strokeWidth) / 2;
  const safeRadius = Math.max(radius, 1);
  const circumference = 2 * Math.PI * safeRadius;
  const clampedPercentage = Math.min(100, Math.max(0, percentage));
  const strokeDashoffset = circumference - (clampedPercentage / 100) * circumference;
  const center = size / 2;

  const defaultColor = clampedPercentage >= 80
    ? 'oklch(0.55 0.17 145)'
    : clampedPercentage >= 50
      ? 'oklch(0.77 0.15 75)'
      : 'oklch(0.60 0.22 25)';
  const strokeColor = color || defaultColor;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="transform -rotate-90">
        <circle
          cx={center}
          cy={center}
          r={safeRadius}
          fill="none"
          stroke="oklch(0.90 0.02 155)"
          strokeWidth={strokeWidth}
          className="dark:stroke-[oklch(0.25,0.04,155)]"
        />
        <motion.circle
          cx={center}
          cy={center}
          r={safeRadius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 1.2, ease: 'easeOut', delay: 0.3 }}
          style={{ filter: 'drop-shadow(0 0 4px rgba(0,0,0,0.1))' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-bold text-foreground">{clampedPercentage}%</span>
      </div>
    </div>
  );
}

// ==================== SYSTEM HEALTH STATUS WIDGET ====================
export function SystemHealthStatus({ totalRecords, totalCLIs }: { totalRecords: number; totalCLIs: number }) {
  const [dbStatus, setDbStatus] = useState<'checking' | 'online' | 'offline'>('checking');
  const [uptime, setUptime] = useState<number>(0);
  const mountTimeRef = useRef<number>(Date.now());

  useEffect(() => {
    // Check DB by calling admin dashboard API
    adminApi.getDashboard('month')
      .then(() => { setDbStatus('online'); })
      .catch(() => { setDbStatus('offline'); });

    const interval = setInterval(() => {
      setUptime(Math.floor((Date.now() - mountTimeRef.current) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const formatUptime = (seconds: number) => {
    if (seconds < 60) return `${seconds}s`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    return `${hrs}h ${mins}m`;
  };

  const lastSync = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <Card className="hover:shadow-md transition-shadow">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Zap className="h-4 w-4 text-primary" />
            System Health
          </CardTitle>
          <CardDescription>Real-time system status monitoring</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {/* Server Status */}
            <div className="flex items-center gap-2.5 p-3 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800">
              <div className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse shrink-0" />
              <div className="min-w-0">
                <p className="text-[10px] text-muted-foreground leading-none">Server</p>
                <p className="text-xs font-semibold text-green-700 dark:text-green-400 mt-0.5">Online</p>
              </div>
            </div>

            {/* DB Status */}
            <div className={`flex items-center gap-2.5 p-3 rounded-lg border ${
              dbStatus === 'online'
                ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
                : dbStatus === 'checking'
                  ? 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800'
                  : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
            }`}>
              <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                dbStatus === 'online'
                  ? 'bg-green-500'
                  : dbStatus === 'checking'
                    ? 'bg-amber-500 animate-pulse'
                    : 'bg-red-500'
              }`} />
              <div className="min-w-0">
                <p className="text-[10px] text-muted-foreground leading-none">Database</p>
                <p className={`text-xs font-semibold mt-0.5 ${
                  dbStatus === 'online'
                    ? 'text-green-700 dark:text-green-400'
                    : dbStatus === 'checking'
                      ? 'text-amber-700 dark:text-amber-400'
                      : 'text-red-700 dark:text-red-400'
                }`}>
                  {dbStatus === 'online' ? 'Online' : dbStatus === 'checking' ? 'Checking...' : 'Offline'}
                </p>
              </div>
            </div>

            {/* Last Sync */}
            <div className="flex items-center gap-2.5 p-3 rounded-lg bg-muted/40 border border-border">
              <Clock className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <div className="min-w-0">
                <p className="text-[10px] text-muted-foreground leading-none">Last Sync</p>
                <p className="text-xs font-semibold mt-0.5">{lastSync}</p>
              </div>
            </div>

            {/* Records */}
            <div className="flex items-center gap-2.5 p-3 rounded-lg bg-muted/40 border border-border">
              <Database className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <div className="min-w-0">
                <p className="text-[10px] text-muted-foreground leading-none">Records</p>
                <p className="text-xs font-semibold mt-0.5">{totalRecords} reports</p>
              </div>
            </div>
          </div>

          {/* Uptime bar */}
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-border">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Activity className="h-3 w-3 text-green-500" />
              <span>Session uptime: <span className="font-medium text-foreground">{formatUptime(uptime)}</span></span>
            </div>
            <span className="text-[10px] text-muted-foreground">{totalCLIs} active CLIs</span>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ==================== DAILY ACTIVITY HEATMAP (GitHub-style) ====================
export function DailyActivityHeatmap({ dateCounts }: { dateCounts: Record<string, number> }) {
  const dayLabels = ['Mon', '', 'Wed', '', 'Fri', '', ''];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const today = new Date();
  // Generate 91 days (13 weeks) ending on today
  const weeks: Array<Array<{ date: string; count: number; dayOfWeek: number }>> = [];
  let currentWeek: Array<{ date: string; count: number; dayOfWeek: number }> = [];

  // Find the start: go back 12 weeks from today, then align to Sunday
  const startDate = new Date(today);
  startDate.setDate(startDate.getDate() - (12 * 7 + today.getDay()));
  startDate.setHours(0, 0, 0, 0);

  const totalDays = 91;

  for (let i = 0; i < totalDays; i++) {
    const d = new Date(startDate);
    d.setDate(d.getDate() + i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const dayOfWeek = d.getDay();

    if (i === 0 || dayOfWeek === 0) {
      if (currentWeek.length > 0) weeks.push(currentWeek);
      currentWeek = [];
    }

    currentWeek.push({ date: key, count: dateCounts[key] || 0, dayOfWeek });
  }
  if (currentWeek.length > 0) weeks.push(currentWeek);

  const getHeatColor = (count: number) => {
    if (count === 0) return 'bg-muted/50 dark:bg-muted/30';
    if (count >= 4) return 'bg-green-700 dark:bg-green-500';
    if (count >= 3) return 'bg-green-500 dark:bg-green-600';
    if (count >= 2) return 'bg-green-400 dark:bg-green-700';
    return 'bg-green-300 dark:bg-green-800';
  };

  const totalReports = Object.values(dateCounts).reduce((s, c) => s + c, 0);
  const activeDays = Object.values(dateCounts).filter((c) => c > 0).length;

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.1 }}>
      <Card className="hover:shadow-md transition-shadow">
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Calendar className="h-4 w-4 text-primary" />
                Daily Activity
              </CardTitle>
              <CardDescription>Last 3 months of inspection activity</CardDescription>
            </div>
            <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
              <span>Less</span>
              <div className="flex items-center gap-0.5">
                <span className="w-3 h-3 rounded-sm bg-muted/50 dark:bg-muted/30" />
                <span className="w-3 h-3 rounded-sm bg-green-300 dark:bg-green-800" />
                <span className="w-3 h-3 rounded-sm bg-green-400 dark:bg-green-700" />
                <span className="w-3 h-3 rounded-sm bg-green-500 dark:bg-green-600" />
                <span className="w-3 h-3 rounded-sm bg-green-700 dark:bg-green-500" />
              </div>
              <span>More</span>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto pb-2">
            <div className="inline-flex gap-[3px] min-w-fit">
              {/* Day labels column */}
              <div className="flex flex-col gap-[3px] mr-1 pt-0">
                {dayLabels.map((label, i) => (
                  <div key={i} className="h-3 text-[9px] text-muted-foreground flex items-center leading-none" style={{ height: '12px' }}>
                    {label}
                  </div>
                ))}
              </div>
              {/* Weeks columns */}
              {weeks.map((week, wi) => (
                <div key={wi} className="flex flex-col gap-[3px]">
                  {/* Month label on first week of each new month */}
                  {(() => {
                    const firstDay = week[0];
                    if (!firstDay) return null;
                    const m = firstDay.date.split('-')[1];
                    const mLabel = months[Number(m) - 1];
                    const prevWeek = wi > 0 ? weeks[wi - 1] : null;
                    const prevM = prevWeek?.[0]?.date?.split('-')[1];
                    if (m !== prevM) {
                      return <div key={`ml-${wi}`} className="h-3 text-[9px] text-muted-foreground leading-none truncate" style={{ width: '12px' }}>{mLabel}</div>;
                    }
                    return <div key={`ml-empty-${wi}`} className="h-3" style={{ width: '12px' }} />;
                  })()}
                  {week.map((day) => (
                    <Tooltip key={day.date}>
                      <TooltipTrigger asChild>
                        <div
                          className={`w-3 h-3 rounded-sm transition-all duration-150 hover:scale-125 hover:ring-1 hover:ring-primary/30 cursor-default ${getHeatColor(day.count)}`}
                        />
                      </TooltipTrigger>
                      <TooltipContent className="text-xs" side="top">
                        <div className="font-medium">
                          {new Date(day.date + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </div>
                        <div>{day.count} report{day.count !== 1 ? 's' : ''}</div>
                      </TooltipContent>
                    </Tooltip>
                  ))}
                </div>
              ))}
            </div>
          </div>
          {/* Summary stats */}
          <div className="flex items-center gap-4 mt-3 pt-3 border-t border-border text-xs text-muted-foreground">
            <span>{activeDays} active day{activeDays !== 1 ? 's' : ''} in the last 3 months</span>
            <span className="ml-auto font-medium text-foreground">{totalReports} total reports</span>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ==================== RECENT CHANGES LOG ====================
export function RecentChangesLog() {
  const [activities, setActivities] = useState<RecentActivity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    activityApi.getRecent()
      .then((data) => {
        const result = data as { activities: RecentActivity[] };
        setActivities((result.activities || []).slice(0, 5));
      })
      .catch(() => { /* silent */ })
      .finally(() => { setLoading(false); });
  }, []);

  const getTypeInfo = (type: string) => {
    switch (type) {
      case 'footplate':
        return {
          icon: <Train className="h-3.5 w-3.5" />,
          label: 'Report',
          bgClass: 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400',
        };
      case 'ambush':
        return {
          icon: <Shield className="h-3.5 w-3.5" />,
          label: 'Report',
          bgClass: 'bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400',
        };
      default:
        return {
          icon: <Activity className="h-3.5 w-3.5" />,
          label: 'Activity',
          bgClass: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400',
        };
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <Card className="hover:shadow-md transition-shadow">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <List className="h-4 w-4 text-primary" />
            Recent Changes
          </CardTitle>
          <CardDescription>Latest system activities and report submissions</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-2.5">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3">
                  <Skeleton className="h-8 w-8 rounded-full shrink-0" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-3.5 w-3/4" />
                    <Skeleton className="h-2.5 w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : activities.length === 0 ? (
            <div className="text-center py-6">
              <Clock className="h-8 w-8 text-muted-foreground/40 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">No recent activity</p>
            </div>
          ) : (
            <div className="space-y-1">
              {activities.map((activity, index) => {
                const typeInfo = getTypeInfo(activity.type);
                return (
                  <motion.div
                    key={activity.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/30 transition-colors"
                  >
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${typeInfo.bgClass}`}>
                      {typeInfo.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium truncate">{activity.title}</p>
                      <p className="text-[10px] text-muted-foreground truncate">
                        {activity.userName ? `${activity.userName} · ` : ''}{activity.subtitle}
                      </p>
                    </div>
                    <span className="text-[10px] text-muted-foreground whitespace-nowrap shrink-0">
                      {formatRelativeTime(activity.timestamp)}
                    </span>
                  </motion.div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
