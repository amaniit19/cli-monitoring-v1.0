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
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Tooltip, TooltipTrigger, TooltipContent,
} from '@/components/ui/tooltip';
import {
  ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent,
} from '@/components/ui/chart';
import {
  BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid,
} from 'recharts';
import {
  Search, Plus, ChevronLeft, ChevronRight, Train, Shield, FileText,
  Inbox, Eye, CheckSquare, Square, MoreHorizontal, CheckCircle2,
  AlertTriangle, ArrowUpRight, ArrowDownRight, Timer, TrashIcon, Send,
  StickyNote, Clock, Copy, Flame, X, XCircle, Calendar, User, MapPin,
  Gauge, Activity, BarChart3, ClipboardCheck, FileDown, CheckCheck, Circle,
  Printer, Share2, Columns3, ChevronDown, Info, MessageSquarePlus, MessageSquare,
  Star,
} from 'lucide-react';
import { formatDate, formatDateTime, formatRelativeTime, calculateAmbushScore } from '@/lib/utils';
import { footPlateApi, ambushApi, reportsApi } from '@/lib/api';
import { useAutoRefresh } from '@/hooks/use-auto-refresh';
import type { FootPlateReport, AmbushReport, DashboardData, CLITab } from '@/lib/types';
import { getDayNightBadge, ComplianceScoreBadge } from '@/components/ui-shared';
import { StatusBadge } from './widgets';

// ==================== REPORTS TABLE ====================
export function ReportsTable({ type, userId, isAdmin, enableBulk, fromDate, toDate, onDuplicate, bookmarkable }: { type: 'footplate' | 'ambush'; userId?: string; isAdmin?: boolean; enableBulk?: boolean; fromDate?: string; toDate?: string; onDuplicate?: (type: 'footplate' | 'ambush', report: FootPlateReport | AmbushReport) => void; bookmarkable?: boolean }) {
  const [reports, setReports] = useState<FootPlateReport[] | AmbushReport[] | (FootPlateReport | AmbushReport)[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPreset, setFilterPreset] = useState<'all' | 'today' | 'week' | 'month' | 'abnormal' | 'flagged' | 'reviewed'>('all');
  const [detailReport, setDetailReport] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [version, setVersion] = useState(0);
  const [bulkMode, setBulkMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkUpdating, setBulkUpdating] = useState(false);
  const [mobileLoadingMore, setMobileLoadingMore] = useState(false);
  const [mobileDisplayCount, setMobileDisplayCount] = useState(5);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [touchStartY, setTouchStartY] = useState<number | null>(null);

  // Bookmark state from localStorage
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(() => {
    if (typeof window === 'undefined') return new Set();
    try {
      const stored = localStorage.getItem('cli-bookmarked-reports');
      return stored ? new Set(JSON.parse(stored) as string[]) : new Set();
    } catch { return new Set(); }
  });
  const [showBookmarkedOnly, setShowBookmarkedOnly] = useState(false);

  const toggleBookmark = useCallback((id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setBookmarkedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) { next.delete(id); toast.info('Bookmark removed'); }
      else { next.add(id); toast.success('Report bookmarked'); }
      if (typeof window !== 'undefined') {
        localStorage.setItem('cli-bookmarked-reports', JSON.stringify(Array.from(next)));
      }
      return next;
    });
  }, []);

  const bookmarkedCount = bookmarkedIds.size;

  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      const api = type === 'footplate' ? footPlateApi : ambushApi;
      const params = [`page=${page}`, `limit=10`];
      if (userId) params.push(`userId=${userId}`);
      const data = await api.getAll(params.join('&')) as { reports: FootPlateReport[] | AmbushReport[]; pagination: { totalPages: number } };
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
    const api = type === 'footplate' ? footPlateApi : ambushApi;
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

    // Apply bookmark filter first
    if (showBookmarkedOnly) {
      result = result.filter((r) => bookmarkedIds.has(r.id));
    }

    // Apply filter preset
    if (filterPreset === 'today') {
      const todayStr = new Date().toISOString().split('T')[0];
      if (type === 'footplate') {
        result = result.filter((r) => (r as FootPlateReport).reportingTime.startsWith(todayStr));
      } else {
        result = result.filter((r) => (r as AmbushReport).date.startsWith(todayStr));
      }
    } else if (filterPreset === 'week') {
      const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
      if (type === 'footplate') {
        result = result.filter((r) => (r as FootPlateReport).reportingTime >= weekAgo);
      } else {
        result = result.filter((r) => (r as AmbushReport).date >= weekAgo);
      }
    } else if (filterPreset === 'month') {
      const monthStr = new Date().toISOString().slice(0, 7);
      if (type === 'footplate') {
        result = result.filter((r) => (r as FootPlateReport).reportingTime.startsWith(monthStr));
      } else {
        result = result.filter((r) => (r as AmbushReport).date.startsWith(monthStr));
      }
    } else if (filterPreset === 'abnormal') {
      if (type === 'footplate') {
        result = result.filter((r) => (r as FootPlateReport).signalCheck === 'abnormal');
      } else {
        result = result.filter((r) => (r as AmbushReport).overspeed);
      }
    } else if (filterPreset === 'flagged') {
      result = result.filter((r) => r.status === 'flagged');
    } else if (filterPreset === 'reviewed') {
      result = result.filter((r) => r.status === 'reviewed');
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
        result = result.filter((r) => {
          const d = (r as AmbushReport).date;
          const reportDate = new Date(d).toISOString().split('T')[0];
          if (fromDate && reportDate < fromDate) return false;
          if (toDate && reportDate > toDate) return false;
          return true;
        });
      }
    }

    // Apply search query
    if (!searchQuery.trim()) return result;
    const q = searchQuery.toLowerCase();
    return result.filter((r) => {
      const fp = r as FootPlateReport;
      const am = r as AmbushReport;
      if (type === 'footplate') {
        return (fp.crewName?.toLowerCase().includes(q) || fp.trainNo?.toLowerCase().includes(q) || fp.section?.toLowerCase().includes(q) || fp.fromStation?.toLowerCase().includes(q) || fp.toStation?.toLowerCase().includes(q));
      }
      return (am.remarks?.toLowerCase().includes(q) || am.date?.toLowerCase().includes(q) || am.notes?.toLowerCase().includes(q));
    });
  }, [reports, searchQuery, type, filterPreset, fromDate, toDate, showBookmarkedOnly, bookmarkedIds]);

  // Export selected reports as CSV
  const handleExportSelected = useCallback(() => {
    if (selectedIds.size === 0) { toast.error('No reports selected'); return; }
    const exportReports = filteredReports.filter((r) => selectedIds.has(r.id));
    if (exportReports.length === 0) return;

    let csv = '';
    if (type === 'footplate') {
      csv = 'Date,Crew,Train,Loco,Section,From,To,Signal,Status\n';
      exportReports.forEach((r) => {
        const fp = r as FootPlateReport;
        csv += `"${fp.reportingTime}","${fp.crewName}","${fp.trainNo}","${fp.locoNo}","${fp.section}","${fp.fromStation}","${fp.toStation}","${fp.signalCheck}","${fp.status}"\n`;
      });
    } else {
      csv = 'Date,CUG,BA,CallOut,Whistling,Speed,SecuringLoad,Shunting,AutoSignal,RSValve,BagPacking,RunRoom,CVVRS,Overspeed,Status\n';
      exportReports.forEach((r) => {
        const am = r as AmbushReport;
        csv += `"${am.date}",${am.cug},${am.ba},${am.callOut},${am.whistlingCheck},${am.speedCheck},${am.securingLoad},${am.shunting},${am.automaticSignal},${am.rsValveHandling},${am.bagPacking},${am.runningRoomInspection},${am.cvvrs},${am.overspeed},"${am.status}"\n`;
      });
    }
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `${type}-reports-export-${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link); link.click(); document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(`Exported ${exportReports.length} report${exportReports.length !== 1 ? 's' : ''} as CSV`);
  }, [selectedIds, filteredReports, type]);

  // Mobile reports subset
  const mobileReports = useMemo(() => {
    return filteredReports.slice(0, mobileDisplayCount);
  }, [filteredReports, mobileDisplayCount]);

  const hasMoreMobile = mobileDisplayCount < filteredReports.length;

  const handleLoadMore = useCallback(() => {
    setMobileLoadingMore(true);
    setTimeout(() => {
      setMobileDisplayCount((c) => c + 5);
      setMobileLoadingMore(false);
    }, 600);
  }, []);

  const handlePullToRefresh = useCallback(async () => {
    setIsRefreshing(true);
    setMobileDisplayCount(5);
    await fetchReports();
    setIsRefreshing(false);
  }, [fetchReports]);

  const filterChips: Array<{ id: 'all' | 'today' | 'week' | 'month' | 'abnormal' | 'flagged' | 'reviewed'; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'today', label: 'Today' },
    { id: 'week', label: 'This Week' },
    { id: 'month', label: 'This Month' },
    { id: 'abnormal', label: 'Abnormal' },
    { id: 'flagged', label: 'Flagged' },
    { id: 'reviewed', label: 'Reviewed' },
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
                <DropdownMenuItem onClick={handleExportSelected}>
                  <FileDown className="h-4 w-4 mr-2 text-blue-500" />Export Selected as CSV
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
            onClick={() => { setFilterPreset(chip.id); setShowBookmarkedOnly(false); }}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-300 active:scale-[0.97] ${
              filterPreset === chip.id && !showBookmarkedOnly
                ? chip.id === 'abnormal'
                  ? 'bg-red-100 text-red-700 border border-red-300 dark:bg-red-900/30 dark:text-red-300 dark:border-red-700 shadow-sm filter-tab-active'
                  : chip.id === 'flagged'
                    ? 'bg-orange-100 text-orange-700 border border-orange-300 dark:bg-orange-900/30 dark:text-orange-300 dark:border-orange-700 shadow-sm filter-tab-active'
                    : chip.id === 'reviewed'
                      ? 'bg-green-100 text-green-700 border border-green-300 dark:bg-green-900/30 dark:text-green-300 dark:border-green-700 shadow-sm filter-tab-active'
                      : 'bg-primary text-primary-foreground shadow-sm filter-tab-active'
                : 'bg-muted text-muted-foreground border border-border hover:bg-muted/80 hover:text-foreground'
            }`}
          >
            {chip.label}
          </button>
        ))}
        {/* Bookmarked filter tab */}
        {bookmarkable && (
          <button
            onClick={() => { setShowBookmarkedOnly(!showBookmarkedOnly); if (showBookmarkedOnly) setFilterPreset('all'); }}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-300 active:scale-[0.97] flex items-center gap-1.5 ${
              showBookmarkedOnly
                ? 'bg-amber-100 text-amber-700 border border-amber-300 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-700 shadow-sm filter-tab-active'
                : 'bg-muted text-muted-foreground border border-border hover:bg-muted/80 hover:text-foreground'
            }`}
          >
            <Star className={`h-3 w-3 ${showBookmarkedOnly ? 'fill-amber-500 text-amber-500' : ''}`} />
            Bookmarked
            {bookmarkedCount > 0 && (
              <Badge variant="secondary" className="text-[9px] px-1 py-0 h-4 min-w-[16px] flex items-center justify-center">{bookmarkedCount}</Badge>
            )}
          </button>
        )}
      </div>
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search reports..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9 active:scale-[0.99] transition-transform" />
        </div>
      </div>
      {/* Desktop Table View */}
      <div className="hidden sm:block table-modern shadow-md dark:shadow-lg dark:shadow-black/20">
        <Table>
          <TableHeader className="sticky top-0 z-10 bg-card">
            {type === 'footplate' ? (
              <TableRow className="bg-muted/50 border-b-2 border-border">
                {bulkMode && <TableHead className="px-3 py-3 w-10"><button onClick={toggleSelectAll} className="p-0.5">{selectedIds.size === filteredReports.length && filteredReports.length > 0 ? <CheckSquare className="h-4 w-4 text-primary" /> : <Square className="h-4 w-4 text-muted-foreground" />}</button></TableHead>}
                <TableHead className="px-4 py-3">Date</TableHead><TableHead className="px-4 py-3">Crew</TableHead><TableHead className="px-4 py-3">Train</TableHead><TableHead className="px-4 py-3">Section</TableHead><TableHead className="px-4 py-3">Shift</TableHead><TableHead className="px-4 py-3">Signal</TableHead>{isAdmin && <TableHead className="px-4 py-3">Status</TableHead>}
              </TableRow>
            ) : (
              <TableRow className="bg-muted/50 border-b-2 border-border">
                {bulkMode && <TableHead className="px-3 py-3 w-10"><button onClick={toggleSelectAll} className="p-0.5">{selectedIds.size === filteredReports.length && filteredReports.length > 0 ? <CheckSquare className="h-4 w-4 text-primary" /> : <Square className="h-4 w-4 text-muted-foreground" />}</button></TableHead>}
                <TableHead className="px-4 py-3">Date</TableHead><TableHead>CUG</TableHead><TableHead>BA</TableHead><TableHead>Overspeed</TableHead><TableHead>Score</TableHead>{isAdmin && <TableHead className="px-4 py-3">Status</TableHead>}<TableHead></TableHead>
              </TableRow>
            )}
          </TableHeader>
          <TableBody>
            {filteredReports.length === 0 ? (
              <TableRow><TableCell colSpan={(type === 'footplate' ? (isAdmin ? 7 : 6) : (isAdmin ? 7 : 6)) + (bulkMode ? 1 : 0)} className="text-center py-6 text-muted-foreground">No matching reports</TableCell></TableRow>
            ) : filteredReports.map((report: FootPlateReport | AmbushReport) => (
              type === 'footplate' ? (
                <TableRow key={report.id} className={`hover:bg-muted/40 transition-all duration-200 even:bg-muted/15 cursor-pointer active:bg-muted/50 active:scale-[0.999] table-row-stripe table-row-hover-accent ${selectedIds.has(report.id) ? 'bg-primary/5 ring-1 ring-primary/10' : ''}`} onClick={() => { if (bulkMode) { toggleSelect(report.id); } else { setDetailReport(report.id); setDetailOpen(true); } }}>
                  {bulkMode && <TableCell className="px-3 py-3" onClick={(e) => e.stopPropagation()}><button onClick={() => toggleSelect(report.id)} className="p-0.5">{selectedIds.has(report.id) ? <CheckSquare className="h-4 w-4 text-primary" /> : <Square className="h-4 w-4 text-muted-foreground" />}</button></TableCell>}
                  <TableCell className="text-xs px-4 py-3 text-muted-foreground">{formatDateTime((report as FootPlateReport).reportingTime)}</TableCell>
                  <TableCell className="text-sm font-semibold px-4 py-3">{(report as FootPlateReport).crewName}</TableCell>
                  <TableCell className="text-sm px-4 py-3 font-mono">{(report as FootPlateReport).trainNo}</TableCell>
                  <TableCell className="text-sm px-4 py-3">{(report as FootPlateReport).section}</TableCell>
                  <TableCell className="px-4 py-3">{getDayNightBadge((report as FootPlateReport).dayNight)}</TableCell>
                  <TableCell className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <Badge className={(report as FootPlateReport).signalCheck === 'abnormal' ? 'status-badge-flagged' : 'status-badge-submitted'}>{(report as FootPlateReport).signalCheck === 'abnormal' ? <X className="h-3 w-3" /> : <CheckCircle2 className="h-3 w-3" />}{(report as FootPlateReport).signalCheck}</Badge>
                      {bookmarkable && (
                        <button onClick={(e) => toggleBookmark(report.id, e)} className="p-1.5 rounded-full btn-icon-hover btn-press transition-all duration-300" title={bookmarkedIds.has(report.id) ? 'Remove bookmark' : 'Bookmark report'}>
                          <Star className={`h-3.5 w-3.5 transition-colors ${bookmarkedIds.has(report.id) ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground'}`} />
                        </button>
                      )}
                      {onDuplicate && (
                        <button onClick={(e) => { e.stopPropagation(); onDuplicate('footplate', report); }} className="p-1.5 rounded-full btn-icon-hover btn-press transition-all duration-300" title="Duplicate report">
                          <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                        </button>
                      )}
                      <button onClick={(e) => { e.stopPropagation(); setDetailReport(report.id); setDetailOpen(true); }} className="p-1.5 rounded-full btn-icon-hover btn-press transition-all duration-300"><Eye className="h-3.5 w-3.5 text-muted-foreground" /></button>
                    </div>
                  </TableCell>
                  {isAdmin && (
                    <TableCell className="px-4 py-3">
                      <ReportStatusWorkflow status={(report as FootPlateReport).status || 'submitted'} onCycle={async () => {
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
                <TableRow key={report.id} className={`hover:bg-muted/40 transition-all duration-200 even:bg-muted/15 cursor-pointer active:bg-muted/50 active:scale-[0.999] table-row-stripe table-row-hover-accent ${selectedIds.has(report.id) ? 'bg-primary/5 ring-1 ring-primary/10' : ''}`} onClick={() => { if (bulkMode) { toggleSelect(report.id); } else { setDetailReport(report.id); setDetailOpen(true); } }}>
                  {bulkMode && <TableCell className="px-3 py-3" onClick={(e) => e.stopPropagation()}><button onClick={() => toggleSelect(report.id)} className="p-0.5">{selectedIds.has(report.id) ? <CheckSquare className="h-4 w-4 text-primary" /> : <Square className="h-4 w-4 text-muted-foreground" />}</button></TableCell>}
                  <TableCell className="text-xs px-4 py-3 text-muted-foreground">{formatDate((report as AmbushReport).date)}</TableCell>
                  <TableCell className="px-4 py-3"><Badge className={(report as AmbushReport).cug ? 'status-badge-submitted' : 'status-badge-flagged'}>{(report as AmbushReport).cug ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}{(report as AmbushReport).cug ? 'Pass' : 'Fail'}</Badge></TableCell>
                  <TableCell className="px-4 py-3"><Badge className={(report as AmbushReport).ba ? 'status-badge-submitted' : 'status-badge-flagged'}>{(report as AmbushReport).ba ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}{(report as AmbushReport).ba ? 'Pass' : 'Fail'}</Badge></TableCell>
                  <TableCell className="px-4 py-3">{(report as AmbushReport).overspeed ? <Badge className="status-badge-flagged"><AlertTriangle className="h-3 w-3" />Overspeed</Badge> : <Badge className="status-badge-submitted"><CheckCircle2 className="h-3 w-3" />OK</Badge>}</TableCell>
                  <TableCell className="px-4 py-3"><ComplianceScoreBadge report={report as AmbushReport} /></TableCell>
                  {isAdmin && (
                    <TableCell className="px-4 py-3">
                      <ReportStatusWorkflow status={(report as AmbushReport).status || 'submitted'} onCycle={async () => {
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
                    <div className="flex items-center gap-1.5">
                      {bookmarkable && (
                        <button onClick={(e) => toggleBookmark(report.id, e)} className="p-1.5 rounded-full btn-icon-hover btn-press transition-all duration-300" title={bookmarkedIds.has(report.id) ? 'Remove bookmark' : 'Bookmark report'}>
                          <Star className={`h-3.5 w-3.5 transition-colors ${bookmarkedIds.has(report.id) ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground'}`} />
                        </button>
                      )}
                      {onDuplicate && (
                        <button onClick={(e) => { e.stopPropagation(); onDuplicate('ambush', report); }} className="p-1.5 rounded-full btn-icon-hover btn-press transition-all duration-300" title="Duplicate report">
                          <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                        </button>
                      )}
                      <button onClick={(e) => { e.stopPropagation(); setDetailReport(report.id); setDetailOpen(true); }} className="p-1.5 rounded-full btn-icon-hover btn-press transition-all duration-300"><Eye className="h-3.5 w-3.5 text-muted-foreground" /></button>
                    </div>
                  </TableCell>
                </TableRow>
              )
            ))}
          </TableBody>
        </Table>
      </div>
      {/* Mobile Card View */}
      <div
        className="sm:hidden space-y-3"
        onTouchStart={(e) => { setTouchStartY(e.touches[0].clientY); }}
        onTouchEnd={(e) => {
          if (touchStartY === null) return;
          const diff = touchStartY - e.changedTouches[0].clientY;
          if (diff > 80) { handlePullToRefresh(); }
          setTouchStartY(null);
        }}
      >
        {isRefreshing && (
          <div className="flex justify-center py-3">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full"
            />
            <span className="ml-2 text-xs text-muted-foreground">Refreshing...</span>
          </div>
        )}
        {filteredReports.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">No matching reports</div>
        ) : mobileReports.map((report: FootPlateReport | AmbushReport) => (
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
                  {bookmarkable && (
                    <button onClick={(e) => { e.stopPropagation(); toggleBookmark(report.id, e); }} className="p-1.5 rounded-full btn-icon-hover btn-press transition-all duration-300" title={bookmarkedIds.has(report.id) ? 'Remove bookmark' : 'Bookmark'}>
                      <Star className={`h-3.5 w-3.5 transition-colors ${bookmarkedIds.has(report.id) ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground'}`} />
                    </button>
                  )}
                  <Badge variant={(report as FootPlateReport).signalCheck === 'abnormal' ? 'destructive' : 'outline'} className="text-[10px]">{(report as FootPlateReport).signalCheck}</Badge>
                  {onDuplicate && (
                    <button onClick={(e) => { e.stopPropagation(); onDuplicate('footplate', report); }} className="p-1.5 rounded-full btn-icon-hover btn-press transition-all duration-300" title="Duplicate"><Copy className="h-3.5 w-3.5 text-muted-foreground" /></button>
                  )}
                  <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                </div>
              </div>
            </div>
          ) : (
            <div key={report.id} className="mobile-report-card bg-card border-border dark:bg-card dark:border-border hover:shadow-sm cursor-pointer" onClick={() => { setDetailReport(report.id); setDetailOpen(true); }}>
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">{formatDate((report as AmbushReport).date)}</span>
                <div className="flex items-center gap-1">
                  {bookmarkable && (
                    <button onClick={(e) => { e.stopPropagation(); toggleBookmark(report.id, e); }} className="p-1.5 rounded-full btn-icon-hover btn-press transition-all duration-300" title={bookmarkedIds.has(report.id) ? 'Remove bookmark' : 'Bookmark'}>
                      <Star className={`h-3.5 w-3.5 transition-colors ${bookmarkedIds.has(report.id) ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground'}`} />
                    </button>
                  )}
                  {(report as AmbushReport).overspeed ? <Badge variant="destructive" className="text-[10px]">Overspeed</Badge> : <Badge variant="outline" className="text-[10px]">OK</Badge>}
                  {onDuplicate && (
                    <button onClick={(e) => { e.stopPropagation(); onDuplicate('ambush', report); }} className="p-1.5 rounded-full btn-icon-hover btn-press transition-all duration-300" title="Duplicate"><Copy className="h-3.5 w-3.5 text-muted-foreground" /></button>
                  )}
                </div>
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
        {hasMoreMobile && (
          <div className="flex justify-center pt-2 pb-4">
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={handleLoadMore}
              disabled={mobileLoadingMore}
            >
              {mobileLoadingMore ? (
                <>
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  Loading...
                </>
              ) : (
                <>
                  <ChevronRight className="h-4 w-4" />
                  Load More ({filteredReports.length - mobileDisplayCount} remaining)
                </>
              )}
            </Button>
          </div>
        )}
        {!hasMoreMobile && filteredReports.length > 0 && (
          <div className="text-center py-2 text-xs text-muted-foreground">
            Showing all {filteredReports.length} report{filteredReports.length !== 1 ? 's' : ''}
          </div>
        )}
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
// Comment type for the notes JSON structure
interface ReportComment {
  author: string;
  authorId: string;
  timestamp: string;
  text: string;
}

interface ParsedNotes {
  adminNotes?: string;
  comments?: ReportComment[];
}

function parseReportNotes(raw: string | null | undefined): ParsedNotes {
  if (!raw || raw.trim() === '') return {};
  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed === 'object' && parsed !== null && (parsed.adminNotes !== undefined || parsed.comments !== undefined)) {
      return parsed as ParsedNotes;
    }
    return { adminNotes: raw };
  } catch {
    return { adminNotes: raw };
  }
}

export function ReportDetailDialog({ reportId, type, open, onClose, onDuplicate }: { reportId: string | null; type: 'footplate' | 'ambush'; open: boolean; onClose: () => void; onDuplicate?: (type: 'footplate' | 'ambush', report: FootPlateReport | AmbushReport) => void }) {
  const [report, setReport] = useState<FootPlateReport | AmbushReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [adminNotes, setAdminNotes] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);
  const [statusChanging, setStatusChanging] = useState(false);
  const [notesExpanded, setNotesExpanded] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const { user } = useAuthStore();
  const isAdmin = user?.role === 'ADMIN';

  // Parse notes from report into structured data
  const parsedNotes = useMemo((): ParsedNotes => {
    if (!report) return {};
    const rawNotes = (report as unknown as Record<string, unknown>).notes as string | null | undefined;
    return parseReportNotes(rawNotes);
  }, [report]);

  useEffect(() => {
    if (open && reportId) {
      setLoading(true);
      const api = type === 'footplate' ? footPlateApi : ambushApi;
      api.getById(reportId).then((data) => {
        // API returns { report: {...} }, unwrap it
        const wrapped = data as Record<string, unknown>;
        const r = (wrapped.report || data) as FootPlateReport | AmbushReport;
        setReport(r);
        const pn = parseReportNotes((r as unknown as Record<string, unknown>).notes as string | null | undefined);
        setAdminNotes(pn.adminNotes || '');
        setCommentText('');
      }).catch(() => { toast.error('Failed to load report'); setReport(null); })
      .finally(() => { setLoading(false); });
    } else { setReport(null); setAdminNotes(''); setCommentText(''); }
  }, [open, reportId, type]);

  const handleStatusChange = async (newStatus: string) => {
    if (!reportId) return;
    setStatusChanging(true);
    try {
      const api = type === 'footplate' ? footPlateApi : ambushApi;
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
      const api = type === 'footplate' ? footPlateApi : ambushApi;
      // Re-serialize notes preserving comments
      const currentParsed = parseReportNotes((report as unknown as Record<string, unknown>).notes as string | null | undefined);
      const newNotes: ParsedNotes = { ...currentParsed, adminNotes: adminNotes.trim() || undefined };
      const serialized = Object.keys(newNotes).length > 0 ? JSON.stringify(newNotes) : '';
      await api.updateNotes(reportId, serialized);
      setReport((prev) => prev ? { ...prev, notes: serialized } : prev);
      toast.success('Admin notes saved');
    } catch { toast.error('Failed to save notes'); }
    finally { setSavingNotes(false); }
  };

  const handleAddComment = async () => {
    if (!reportId || !commentText.trim()) return;
    setSubmittingComment(true);
    try {
      const api = type === 'footplate' ? footPlateApi : ambushApi;
      await api.addComment(reportId, commentText.trim(), user?.name || 'User', user?.id || '');
      // Refresh report to get updated notes
      const data = await api.getById(reportId);
      const wrapped = data as Record<string, unknown>;
      const r = (wrapped.report || data) as FootPlateReport | AmbushReport;
      setReport(r);
      setCommentText('');
      toast.success('Comment added');
    } catch { toast.error('Failed to add comment'); }
    finally { setSubmittingComment(false); }
  };

  const handleDelete = async () => {
    if (!reportId) return;
    setDeleting(true);
    try {
      const api = type === 'footplate' ? footPlateApi : ambushApi;
      await api.delete(reportId);
      toast.success('Report deleted successfully');
      onClose();
    } catch { toast.error('Failed to delete report'); }
    finally { setDeleting(false); }
  };

  const fp = type === 'footplate' ? report as FootPlateReport : null;
  const am = type === 'footplate' ? null : report as AmbushReport;

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto dialog-backdrop-enhanced dialog-spring-entrance dialog-top-gradient">
        <DialogHeader className="dialog-header-gradient">
            <DialogTitle className="flex items-center gap-2">
            {type === 'footplate' ? <Train className="h-5 w-5 text-primary" /> : <Shield className="h-5 w-5 text-amber-600" />}
            {type === 'footplate' ? 'Foot Plate Report' : 'Ambush Report'} Details
          </DialogTitle>
          <DialogDescription>Full inspection report information</DialogDescription>
        </DialogHeader>
        {loading ? (
          <div className="space-y-3 py-4"><Skeleton className="h-6 w-full skeleton-wave" style={{ animationDelay: '0ms' }} /><Skeleton className="h-6 w-3/4 skeleton-wave" style={{ animationDelay: '150ms' }} /><Skeleton className="h-6 w-5/6 skeleton-wave" style={{ animationDelay: '300ms' }} /></div>
        ) : report ? (
          <div className="space-y-4 py-2">
            {/* Feature 4: Report Statistics Summary */}
            {type === 'footplate' && fp && (
              <div className="flex flex-wrap items-center gap-2 p-3 rounded-lg bg-muted/50 border">
                <div className="flex items-center gap-1.5 text-xs">
                  <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="text-muted-foreground">Available:</span>
                  <span className="font-medium">{fp.availableTime || '—'}</span>
                </div>
                <div className="w-px h-4 bg-border" />
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-muted-foreground">Signal:</span>
                  <Badge variant={fp.signalCheck === 'abnormal' ? 'destructive' : fp.signalCheck === 'normal' ? 'default' : 'secondary'} className={fp.signalCheck === 'normal' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' : ''}>
                    {fp.signalCheck}
                  </Badge>
                </div>
                <div className="w-px h-4 bg-border" />
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-muted-foreground">Shift:</span>
                  {getDayNightBadge(fp.dayNight)}
                </div>
              </div>
            )}
            {type === 'ambush' && am && (() => {
              const cs = calculateAmbushScore(am);
              return (
                <div className="flex flex-wrap items-center gap-2 p-3 rounded-lg bg-muted/50 border">
                  <div className="flex items-center gap-1.5 text-xs">
                    <CheckCircle2 className="h-3.5 w-3.5 text-green-600" />
                    <span className="text-muted-foreground">Pass/Fail:</span>
                    <span className="font-medium">{cs.checkedCount}/{cs.totalChecks} passed</span>
                  </div>
                  <div className="w-px h-4 bg-border" />
                  <div className="flex items-center gap-1.5 text-xs">
                    <Gauge className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="text-muted-foreground">Compliance:</span>
                    <span className={`font-bold ${cs.score >= 75 ? 'text-green-600' : cs.score >= 50 ? 'text-amber-600' : 'text-red-600'}`}>{cs.score}%</span>
                  </div>
                  <div className="w-px h-4 bg-border" />
                  <div className="flex items-center gap-1.5 text-xs">
                    <span className="text-muted-foreground">Grade:</span>
                    <Badge className={cs.grade === 'A' || cs.grade === 'B' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' : cs.grade === 'C' || cs.grade === 'D' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300' : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'}>
                      {cs.grade}
                    </Badge>
                  </div>
                </div>
              );
            })()}
            {type === 'footplate' && fp ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                <div className="detail-field-row"><span className="detail-field-icon"><Clock className="h-3.5 w-3.5" /></span><div><p className="text-[11px] text-muted-foreground">Reporting Time</p><p className="text-sm font-medium">{formatDateTime(fp.reportingTime)}</p></div></div>
                <div className="detail-field-row"><span className="detail-field-icon"><User className="h-3.5 w-3.5" /></span><div><p className="text-[11px] text-muted-foreground">Crew Name</p><p className="text-sm font-medium">{fp.crewName}</p></div></div>
                <div className="detail-field-row"><span className="detail-field-icon"><Train className="h-3.5 w-3.5" /></span><div><p className="text-[11px] text-muted-foreground">Train Number</p><p className="text-sm font-medium font-mono">{fp.trainNo}</p></div></div>
                <div className="detail-field-row"><span className="detail-field-icon"><Activity className="h-3.5 w-3.5" /></span><div><p className="text-[11px] text-muted-foreground">Loco Number</p><p className="text-sm font-medium font-mono">{fp.locoNo}</p></div></div>
                <div className="detail-field-row"><span className="detail-field-icon"><MapPin className="h-3.5 w-3.5" /></span><div><p className="text-[11px] text-muted-foreground">Section</p><p className="text-sm font-medium">{fp.section}</p></div></div>
                <div className="detail-field-row"><span className="detail-field-icon"><Train className="h-3.5 w-3.5" /></span><div><p className="text-[11px] text-muted-foreground">Train Type</p><p className="text-sm font-medium capitalize">{fp.trainType}</p></div></div>
                <div className="detail-field-row"><span className="detail-field-icon"><MapPin className="h-3.5 w-3.5" /></span><div><p className="text-[11px] text-muted-foreground">From Station</p><p className="text-sm font-medium">{fp.fromStation}</p></div></div>
                <div className="detail-field-row"><span className="detail-field-icon"><MapPin className="h-3.5 w-3.5" /></span><div><p className="text-[11px] text-muted-foreground">To Station</p><p className="text-sm font-medium">{fp.toStation}</p></div></div>
                <div className="detail-field-row"><span className="detail-field-icon"><Clock className="h-3.5 w-3.5" /></span><div><p className="text-[11px] text-muted-foreground">From Time</p><p className="text-sm font-medium">{formatDateTime(fp.fromTime)}</p></div></div>
                <div className="detail-field-row"><span className="detail-field-icon"><Clock className="h-3.5 w-3.5" /></span><div><p className="text-[11px] text-muted-foreground">To Time</p><p className="text-sm font-medium">{fp.toTime ? formatDateTime(fp.toTime) : '—'}</p></div></div>
                <div className="detail-field-row"><span className="detail-field-icon"><Timer className="h-3.5 w-3.5" /></span><div><p className="text-[11px] text-muted-foreground">Available Time</p><p className="text-sm font-medium">{fp.availableTime || '—'}</p></div></div>
                <div className="detail-field-row"><span className="detail-field-icon"><Gauge className="h-3.5 w-3.5" /></span><div><p className="text-[11px] text-muted-foreground">Shift</p><div className="mt-0.5">{getDayNightBadge(fp.dayNight)}</div></div></div>
                <div className="detail-field-row"><span className="detail-field-icon"><ClipboardCheck className="h-3.5 w-3.5" /></span><div><p className="text-[11px] text-muted-foreground">Nomination</p><p className="text-sm font-medium capitalize">{fp.nominatedType}</p></div></div>
                <div className="detail-field-row"><span className="detail-field-icon"><BarChart3 className="h-3.5 w-3.5" /></span><div><p className="text-[11px] text-muted-foreground">Signal Check</p><div className="mt-0.5"><Badge className={fp.signalCheck === 'abnormal' ? 'status-badge-flagged' : 'status-badge-submitted'}>{fp.signalCheck === 'abnormal' ? <X className="h-3 w-3" /> : <CheckCircle2 className="h-3 w-3" />}{fp.signalCheck}</Badge></div></div></div>
                <div className="detail-field-row"><span className="detail-field-icon"><BarChart3 className="h-3.5 w-3.5" /></span><div><p className="text-[11px] text-muted-foreground">Gradation</p><p className="text-sm font-medium">{fp.gradation || '—'}</p></div></div>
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
                <div className="grid grid-cols-2 gap-1">
                  <div className="detail-field-row"><span className="detail-field-icon"><Calendar className="h-3.5 w-3.5" /></span><div><p className="text-[11px] text-muted-foreground">Inspection Date</p><p className="text-sm font-medium">{formatDate(am.date)}</p></div></div>
                  <div className="detail-field-row"><span className="detail-field-icon"><Clock className="h-3.5 w-3.5" /></span><div><p className="text-[11px] text-muted-foreground">Created At</p><p className="text-sm font-medium">{formatDateTime(am.createdAt)}</p></div></div>
                </div>
                <div>
                  <p className="text-sm font-semibold mb-3 flex items-center gap-2"><ClipboardCheck className="h-4 w-4 text-primary" />Inspection Checklist</p>
                  <div className="space-y-1.5">
                    {[
                      { key: 'cug', label: 'CUG (Communication)' }, { key: 'ba', label: 'BA (First Aid Box)' },
                      { key: 'callOut', label: 'Call Out Procedure' }, { key: 'whistlingCheck', label: 'Whistling Rules' },
                      { key: 'speedCheck', label: 'Speed Compliance' }, { key: 'securingLoad', label: 'Securing of Load' },
                      { key: 'shunting', label: 'Shunting Rules' }, { key: 'automaticSignal', label: 'Automatic Signal' },
                      { key: 'unauthorizedPerson', label: 'Unauthorized Person' }, { key: 'rsValveHandling', label: 'RS Valve Handling' },
                      { key: 'bagPacking', label: 'Bag Packing' }, { key: 'runningRoomInspection', label: 'Running Room Inspection' },
                      { key: 'cvvrs', label: 'CVVRS' }, { key: 'overspeed', label: 'Overspeed Detected' },
                    ].map((item) => {
                      const isPass = (am as unknown as Record<string, unknown>)[item.key] as boolean;
                      return (
                        <div key={item.key} className={isPass ? 'checklist-item-pass' : 'checklist-item-fail'}>
                          <span className="text-sm font-medium">{item.label}</span>
                          <span className={`inline-flex items-center gap-1 text-xs font-semibold ${isPass ? 'text-green-600 dark:text-green-400' : 'text-red-500 dark:text-red-400'}`}>
                            {isPass ? <><CheckCircle2 className="h-3.5 w-3.5" />Pass</> : <><XCircle className="h-3.5 w-3.5" />Fail</>}
                          </span>
                        </div>
                      );
                    })}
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
                    {parsedNotes.adminNotes && <Badge variant="secondary" className="text-[10px]">Has notes</Badge>}
                    <ChevronRight className={`h-4 w-4 transition-transform duration-200 ${notesExpanded ? 'rotate-90' : ''}`} />
                  </span>
                </button>
                {/* Show existing note preview */}
                {parsedNotes.adminNotes && !notesExpanded && (
                  <div className="px-3 py-2.5 border-t border-border bg-card">
                    <p className="text-sm text-foreground/80 line-clamp-2">{parsedNotes.adminNotes}</p>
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
            {!isAdmin && parsedNotes.adminNotes && (
              <div className="p-3 rounded-lg bg-muted/50 border border-border">
                <p className="text-xs font-medium text-muted-foreground mb-1 flex items-center gap-1"><StickyNote className="h-3 w-3 text-amber-500" />Admin Remarks</p>
                <p className="text-sm">{parsedNotes.adminNotes}</p>
                {report.updatedAt && (
                  <p className="text-[10px] text-muted-foreground mt-1">{formatDateTime(report.updatedAt)}</p>
                )}
              </div>
            )}
            {/* NEW FEATURE: Comments Section */}
            <div className="border border-border rounded-lg overflow-hidden">
              <div className="flex items-center justify-between px-3 py-2.5 bg-muted/50">
                <span className="flex items-center gap-2 text-sm font-medium">
                  <MessageSquare className="h-4 w-4 text-primary" />
                  Comments
                  {parsedNotes.comments && parsedNotes.comments.length > 0 && (
                    <Badge variant="secondary" className="text-[10px]">{parsedNotes.comments.length}</Badge>
                  )}
                </span>
              </div>
              {/* Existing comments */}
              {parsedNotes.comments && parsedNotes.comments.length > 0 && (
                <div className="max-h-48 overflow-y-auto custom-scrollbar-thin border-t border-border">
                  {[...parsedNotes.comments].reverse().map((c, i) => (
                    <div key={`${c.timestamp}-${i}`} className="px-3 py-2.5 border-b border-border last:border-0 hover:bg-muted/30 transition-colors">
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-1.5">
                          <span className="w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[10px] font-bold">
                            {c.author?.charAt(0)?.toUpperCase() || '?'}
                          </span>
                          <span className="text-xs font-semibold">{c.author || 'Unknown'}</span>
                          {c.authorId && user?.id === c.authorId && (
                            <Badge variant="outline" className="text-[8px] px-1 py-0">You</Badge>
                          )}
                        </div>
                        <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                          <Clock className="h-2.5 w-2.5" />
                          {formatRelativeTime(c.timestamp)}
                        </span>
                      </div>
                      <p className="text-sm text-foreground/90 pl-[26px]">{c.text}</p>
                    </div>
                  ))}
                </div>
              )}
              {/* Add comment input */}
              <div className="p-3 border-t border-border space-y-2">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[10px] font-bold shrink-0">
                    {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                  </span>
                  <Input
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Add a comment..."
                    className="text-sm h-9"
                    onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleAddComment(); } }}
                    disabled={submittingComment}
                  />
                  <Button
                    size="sm"
                    onClick={handleAddComment}
                    disabled={!commentText.trim() || submittingComment}
                    className="gap-1.5 shrink-0"
                  >
                    {submittingComment ? (
                      <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                    ) : (
                      <MessageSquarePlus className="h-3.5 w-3.5" />
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground"><p>Report not found</p></div>
        )}
        <DialogFooter className="gap-2">
          {/* Print Report Button */}
          {report && (
            <Button variant="outline" size="sm" onClick={() => { window.print(); }} className="gap-1.5">
              <Printer className="h-3.5 w-3.5" />Print
            </Button>
          )}
          {/* Share Report Button */}
          {report && (
            <Button variant="outline" size="sm" onClick={() => {
              let summary = `📋 CLI Work Monitor - Inspection Report\n`;
              summary += `━━━━━━━━━━━━━━━━━━━━━━━━━\n\n`;
              if (type === 'footplate' && fp) {
                summary += `Type: Foot Plate Inspection\n`;
                summary += `Date: ${formatDateTime(fp.reportingTime)}\n`;
                summary += `Crew: ${fp.crewName}\n`;
                summary += `Train: ${fp.trainNo} (${fp.trainType})\n`;
                summary += `Loco: ${fp.locoNo}\n`;
                summary += `Route: ${fp.fromStation} → ${fp.toStation}\n`;
                summary += `Section: ${fp.section}\n`;
                summary += `Signal: ${fp.signalCheck}\n`;
                summary += `Shift: ${fp.dayNight || 'N/A'}\n`;
              } else if (am) {
                const cs = calculateAmbushScore(am);
                summary += `Type: Ambush Inspection\n`;
                summary += `Date: ${formatDate(am.date)}\n`;
                summary += `Score: ${cs.score}/100 (Grade: ${cs.grade})\n`;
                summary += `Passed: ${cs.checkedCount}/${cs.totalChecks}\n`;
                if (am.remarks) summary += `Remarks: ${am.remarks}\n`;
              }
              summary += `\n— Indian Railways CLI Work Monitor`;
              navigator.clipboard.writeText(summary).then(() => {
                toast.success('Report summary copied to clipboard!');
              }).catch(() => {
                toast.error('Failed to copy to clipboard');
              });
            }} className="gap-1.5">
              <Share2 className="h-3.5 w-3.5" />Share
            </Button>
          )}
          {/* Feature 5: Download as .txt */}
          {report && (
            <Button variant="outline" size="sm" onClick={() => {
              const timestamp = new Date().toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
              let content = '═'.repeat(50) + '\n';
              content += '  CLI WORK MONITORING SYSTEM - INSPECTION REPORT\n';
              content += '═'.repeat(50) + '\n\n';
              content += `  Generated: ${timestamp}\n\n`;

              if (type === 'footplate' && fp) {
                content += '─'.repeat(50) + '\n';
                content += '  FOOT PLATE INSPECTION REPORT\n';
                content += '─'.repeat(50) + '\n\n';
                content += `  Reporting Time:   ${formatDateTime(fp.reportingTime)}\n`;
                content += `  Crew Name:        ${fp.crewName}\n`;
                content += `  Train Number:     ${fp.trainNo}\n`;
                content += `  Loco Number:      ${fp.locoNo}\n`;
                content += `  Section:          ${fp.section}\n`;
                content += `  Train Type:       ${fp.trainType}\n`;
                content += `  From Station:     ${fp.fromStation}\n`;
                content += `  To Station:       ${fp.toStation}\n`;
                content += `  From Time:        ${formatDateTime(fp.fromTime)}\n`;
                content += `  To Time:          ${fp.toTime ? formatDateTime(fp.toTime) : '—'}\n`;
                content += `  Available Time:   ${fp.availableTime || '—'}\n`;
                content += `  Shift:            ${fp.dayNight || '—'}\n`;
                content += `  Nomination:       ${fp.nominatedType}\n`;
                content += `  Signal Check:     ${fp.signalCheck}\n`;
                content += `  Gradation:        ${fp.gradation || '—'}\n`;
                if (fp.status) content += `  Status:           ${fp.status}\n`;
                if (fp.notes) content += `\n  Admin Notes:      ${fp.notes}\n`;
              } else if (am) {
                const cs = calculateAmbushScore(am);
                content += '─'.repeat(50) + '\n';
                content += '  AMBUSH INSPECTION REPORT\n';
                content += '─'.repeat(50) + '\n\n';
                content += `  Date:             ${formatDate(am.date)}\n`;
                content += `  Created:          ${formatDateTime(am.createdAt)}\n`;
                content += `  Compliance Score: ${cs.score}/100 (Grade: ${cs.grade})\n`;
                content += `  Checks Passed:    ${cs.checkedCount}/${cs.totalChecks}\n\n`;
                content += '  CHECKLIST:\n';
                content += '  ' + '─'.repeat(40) + '\n';
                const checklist = [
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
                checklist.forEach((item) => {
                  const val = (am as unknown as Record<string, unknown>)[item.key] as boolean;
                  content += `  ${val ? '✓' : '✗'} ${item.label}\n`;
                });
                if (am.remarks) content += `\n  Remarks:          ${am.remarks}\n`;
                if (am.status) content += `  Status:           ${am.status}\n`;
                if (am.notes) content += `\n  Admin Notes:      ${am.notes}\n`;
              }

              content += '\n' + '═'.repeat(50) + '\n';
              content += '  End of Report\n';
              content += '═'.repeat(50) + '\n';

              const reportType = type === 'footplate' ? 'foot-plate' : 'ambush';
              const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
              const url = URL.createObjectURL(blob);
              const link = document.createElement('a');
              link.setAttribute('href', url);
              link.setAttribute('download', `inspection-${reportType}-${report?.id?.slice(0, 8)}.txt`);
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
              URL.revokeObjectURL(url);
              toast.success('Report downloaded!');
            }}>
              <FileDown className="h-3.5 w-3.5 mr-1" />Download
            </Button>
          )}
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

// ==================== REPORT STATUS WORKFLOW (VISUAL TIMELINE) ====================
function ReportStatusWorkflow({ status, onCycle }: { status: string; onCycle: () => void }) {
  const steps = [
    { key: 'submitted', label: 'Submitted', icon: <Circle className="h-2 w-2" /> },
    { key: 'reviewed', label: 'Reviewed', icon: <CheckCheck className="h-2.5 w-2.5" /> },
    { key: 'flagged', label: 'Flagged', icon: <AlertTriangle className="h-2.5 w-2.5" /> },
  ];

  const currentIndex = steps.findIndex((s) => s.key === status);

  const getStepColor = (idx: number) => {
    if (status === 'flagged' && steps[idx].key === 'flagged') return 'bg-red-500 text-red-500';
    if (idx <= currentIndex) return 'bg-green-500 text-green-500';
    return 'bg-muted text-muted-foreground';
  };

  const getLineColor = (fromIdx: number, toIdx: number) => {
    if (status === 'flagged' && toIdx === 2) return 'bg-red-300 dark:bg-red-700';
    if (toIdx <= currentIndex) return 'bg-green-400 dark:bg-green-600';
    return 'bg-border';
  };

  return (
    <button
      onClick={(e) => { e.stopPropagation(); onCycle(); }}
      className="inline-flex items-center gap-0 group cursor-pointer"
      title="Click to change status"
    >
      <div className="flex items-center gap-0">
        {steps.map((step, idx) => (
          <React.Fragment key={step.key}>
            {idx > 0 && (
              <div className={`h-[2px] w-4 transition-colors duration-300 ${getLineColor(idx - 1, idx)}`} />
            )}
            <div className="flex flex-col items-center">
              <div className={`w-4 h-4 rounded-full flex items-center justify-center transition-all duration-300 ${idx <= currentIndex ? getStepColor(idx) : 'bg-muted-foreground/20'} ${idx === currentIndex ? 'ring-2 ring-offset-1 ring-offset-background ' + (status === 'flagged' ? 'ring-red-300 dark:ring-red-700' : 'ring-green-300 dark:ring-green-700') : ''}`}>
                <span className={`${idx < currentIndex || (status === 'submitted' && idx === 0) ? 'text-white' : ''} ${idx === currentIndex ? getStepColor(idx) : ''}`}>
                  {idx < currentIndex ? <CheckCheck className="h-2.5 w-2.5 text-white" /> : step.icon}
                </span>
              </div>
            </div>
          </React.Fragment>
        ))}
      </div>
      <span className="ml-1.5 text-[10px] font-medium text-muted-foreground group-hover:text-foreground transition-colors capitalize">
        {status}
      </span>
    </button>
  );
}

// ==================== LIVE CLOCK COMPONENT ====================
export function LiveClock() {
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
export function AdminLiveClock() {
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
