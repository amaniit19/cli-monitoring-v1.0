'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useAuthStore } from '@/store/auth';
import { activityApi } from '@/lib/api';
import { useTheme } from 'next-themes';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Card, CardHeader, CardTitle, CardDescription, CardContent,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Tooltip, TooltipTrigger, TooltipContent,
} from '@/components/ui/tooltip';
import {
  Sheet, SheetContent, SheetHeader, SheetTitle,
} from '@/components/ui/sheet';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Popover, PopoverTrigger, PopoverContent,
} from '@/components/ui/popover';
import type { AmbushReport, RecentActivity } from '@/lib/types';
import { calculateAmbushScore } from '@/lib/utils';
import { formatRelativeTime } from '@/lib/utils';
import { useNetworkStatus } from '@/hooks/use-network-status';
import {
  WifiOff, Bell, Sun, Moon, CheckCircle2, XCircle, Inbox,
  Train, Shield, Activity, Menu, LogOut, User, Keyboard,
  ArrowUpRight, ArrowDownRight, ShieldCheck, TrendingUp, Gauge, AlertTriangle,
} from 'lucide-react';
import type { TooltipProps } from '@radix-ui/react-tooltip';

// ==================== DAY/NIGHT BADGE (JSX) ====================
function getDayNightBadge(dayNight: string) {
  const map: Record<string, { label: string; className: string }> = {
    day: { label: 'Day Shift', className: 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-700 font-medium' },
    night: { label: 'Night Shift', className: 'bg-sky-100 text-sky-800 border-sky-300 dark:bg-sky-900/30 dark:text-sky-300 dark:border-sky-700 font-medium' },
    wee_hours: { label: 'Wee Hours', className: 'bg-violet-100 text-violet-700 border-violet-300 dark:bg-violet-900/30 dark:text-violet-300 dark:border-violet-700 font-medium' },
  };
  const info = map[dayNight] || { label: dayNight, className: '' };
  return <Badge variant="outline" className={info.className}>{info.label}</Badge>;
}

export { getDayNightBadge };

export function ComplianceScoreBadge({ report }: { report: AmbushReport }) {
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
function DarkModeToggle() {
  const { theme, setTheme } = useTheme();
  const [resolvedTheme, setResolvedTheme] = useState<string | null>(null);
  useEffect(() => {
    const tm = setTimeout(() => setResolvedTheme(theme || 'light'), 0);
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
            <div className="font-bold text-sm leading-tight">CLI Work Monitor</div>
            <div className="text-[10px] opacity-70">Railway Monitoring</div>
          </div>
          <div className="flex items-center gap-1">
            <NotificationBell />
            {inboxSlot}
          </div>
        </div>
        <SidebarNavItems items={items} active={active} onSelectItem={onSelect} dividerAfter={dividerAfter} userName={userName} userRole={userRole} onLogout={onLogout} onShowShortcuts={onShowShortcuts} badgeCounts={badgeCounts} />
        {/* FEATURE 3: Recent Activity Feed - Desktop only */}
        <SidebarActivityFeed />
      </aside>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-72 p-0 bg-primary text-primary-foreground flex flex-col mobile-sidebar-slide">
          <SheetHeader className="p-5 border-b border-primary-foreground/10">
            <SheetTitle className="flex items-center gap-3 text-primary-foreground">
              <div className="w-9 h-9 rounded-full bg-accent flex items-center justify-center text-accent-foreground"><Train className="h-5 w-5" /></div>
              <div>
                <div className="text-base font-bold">CLI Work Monitor</div>
                <div className="text-xs opacity-70">Railway Monitoring</div>
              </div>
            </SheetTitle>
          </SheetHeader>
          <SidebarNavItems items={items} active={active} onSelectItem={(id: string) => { onSelect(id); setOpen(false); }} dividerAfter={dividerAfter} userName={userName} userRole={userRole} onLogout={onLogout} onShowShortcuts={() => { setOpen(false); onShowShortcuts?.(); }} badgeCounts={badgeCounts} />
        </SheetContent>
      </Sheet>
    </>
  );
}

// ==================== SIDEBAR ACTIVITY FEED (FEATURE 3) ====================
function SidebarActivityFeed() {
  const [activities, setActivities] = useState<RecentActivity[]>([]);

  useEffect(() => {
    activityApi.getRecent().then((data) => {
      setActivities((data as { activities: RecentActivity[] }).activities?.slice(0, 5) || []);
    }).catch(() => { /* silent */ });
  }, []);

  if (activities.length === 0) return null;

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

// ==================== SIDEBAR NAV ITEMS ====================
function SidebarNavItems({ items, active, onSelectItem, dividerAfter, userName, userRole, onLogout, onShowShortcuts, badgeCounts }: {
  items: Array<{ id: string; label: string; icon: React.ReactNode }>;
  active: string;
  onSelectItem: (id: string) => void;
  dividerAfter?: number;
  userName: string;
  userRole: string;
  onLogout: () => void;
  onShowShortcuts?: () => void;
  badgeCounts?: Record<string, number>;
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
    amber: 'from-amber-500/10 to-amber-500/5',
    primary: 'from-primary/10 to-primary/5',
    purple: 'from-purple-500/10 to-purple-500/5',
    red: 'from-red-500/10 to-red-500/5',
  };
  const iconBgMap: Record<string, string> = {
    green: 'bg-gradient-to-br from-green-500/20 to-green-600/10 dark:from-green-400/20 dark:to-green-500/10',
    amber: 'bg-gradient-to-br from-amber-500/20 to-amber-600/10 dark:from-amber-400/20 dark:to-amber-500/10',
    primary: 'bg-gradient-to-br from-primary/20 to-green-700/10 dark:from-primary/20 dark:to-green-600/10',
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
