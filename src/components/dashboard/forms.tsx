'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '@/store/auth';
import { Button } from '@/components/ui/button';
import {
  Card, CardHeader, CardTitle, CardDescription, CardContent,
} from '@/components/ui/card';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { toLocalDateTimeString, toDateString, fadeIn, formatDate, calculateAmbushScore } from '@/lib/utils';
import { footPlateApi, ambushApi } from '@/lib/api';
import type { FootPlateReport, AmbushReport } from '@/lib/types';
import {
  ClipboardList, Shield, Clock, Train, MapPin, Activity, FileText,
  CheckCircle2, RotateCcw, Calendar, Eye, User, Gauge, BarChart3, Send,
  ChevronDown, History, Trash2,
} from 'lucide-react';

export function FootPlateForm({ onSuccess, prefilledData }: { onSuccess: () => void; prefilledData?: Record<string, unknown> }) {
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
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const firstInputRef = React.useRef<HTMLInputElement>(null);
  const updateField = (field: string, value: string) => setForm((f) => ({ ...f, [field]: value }));
  const resetForm = () => {
    setForm({
      reportingTime: toLocalDateTimeString(new Date()),
      crewName: '', nominatedType: 'nominated', gradation: '', trainType: 'goods',
      trainNo: '', locoNo: '', section: '', fromStation: '', toStation: '',
      fromTime: toLocalDateTimeString(new Date()), toTime: '', signalCheck: 'normal',
    });
    setShowClearConfirm(false);
    toast.info('Form has been cleared');
  };

  // Form completion progress
  const requiredFields = ['crewName', 'trainNo', 'locoNo', 'section', 'fromStation', 'toStation', 'fromTime'];
  const filledRequired = requiredFields.filter((f) => form[f as keyof typeof form]?.toString().trim()).length;
  const formCompletion = Math.round((filledRequired / requiredFields.length) * 100);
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
      <Card className="border-l-4 border-l-primary card-elevated">
        <CardHeader>
          <CardTitle className="flex items-center gap-2.5 text-lg"><span className="section-icon-badge-lg"><ClipboardList className="h-4 w-4" /></span>New Foot Plate Report</CardTitle>
          <CardDescription>Fill in the foot plate inspection details</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <h4 className="text-sm font-semibold text-primary mb-3 flex items-center gap-2"><span className="section-icon-badge-lg"><Clock className="h-4 w-4" /></span>Inspection Details</h4>
              <div className="form-field-group grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2"><Label className="flex items-center gap-1">Reporting Time <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-500" aria-label="required" /></Label><Input ref={firstInputRef} type="datetime-local" value={form.reportingTime} onChange={(e) => updateField('reportingTime', e.target.value)} className="active:scale-[0.99] transition-transform form-field-focus" /></div>
                <div className="space-y-2"><Label className="flex items-center gap-1">Crew Name <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-500" aria-label="required" /></Label><Input placeholder="Crew name" value={form.crewName} onChange={(e) => updateField('crewName', e.target.value)} className="active:scale-[0.99] transition-transform form-field-focus" /></div>
                <div className="space-y-2"><Label>Nomination Type</Label><Select value={form.nominatedType} onValueChange={(v) => updateField('nominatedType', v)}><SelectTrigger className="active:scale-[0.99] transition-transform form-field-focus"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="nominated">Nominated</SelectItem><SelectItem value="other">Other</SelectItem></SelectContent></Select></div>
                <div className="space-y-2"><Label>Gradation</Label><Input placeholder="e.g. A, B, C" value={form.gradation} onChange={(e) => updateField('gradation', e.target.value)} className="active:scale-[0.99] transition-transform form-field-focus" /></div>
              </div>
            </div>
            <div className="form-divider-enhanced" />
            <div>
              <h4 className="text-sm font-semibold text-primary mb-3 flex items-center gap-2"><span className="section-icon-badge-lg"><Train className="h-4 w-4" /></span>Train Information</h4>
              <div className="form-field-group grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2"><Label>Train Type</Label><Select value={form.trainType} onValueChange={(v) => updateField('trainType', v)}><SelectTrigger className="active:scale-[0.99] transition-transform form-field-focus"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="goods">Goods</SelectItem><SelectItem value="pass">Passenger</SelectItem></SelectContent></Select></div>
                <div className="space-y-2"><Label className="flex items-center gap-1">Train Number <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-500" aria-label="required" /></Label><Input placeholder="e.g. 12345" value={form.trainNo} onChange={(e) => updateField('trainNo', e.target.value)} className="active:scale-[0.99] transition-transform form-field-focus" /></div>
                <div className="space-y-2"><Label className="flex items-center gap-1">Loco Number <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-500" aria-label="required" /></Label><Input placeholder="e.g. WAG-9-12345" value={form.locoNo} onChange={(e) => updateField('locoNo', e.target.value)} className="active:scale-[0.99] transition-transform form-field-focus" /></div>
              </div>
            </div>
            <div className="form-divider-enhanced" />
            <div>
              <h4 className="text-sm font-semibold text-primary mb-3 flex items-center gap-2"><span className="section-icon-badge-lg"><MapPin className="h-4 w-4" /></span>Route &amp; Schedule</h4>
              <div className="form-field-group grid grid-cols-1 sm:grid-cols-2 gap-4">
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
              <h4 className="text-sm font-semibold text-primary mb-3 flex items-center gap-2"><span className="section-icon-badge-lg"><BarChart3 className="h-4 w-4" /></span>Signal Check</h4>
              <div className="form-field-group grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2"><Label>Signal Check</Label><Select value={form.signalCheck} onValueChange={(v) => updateField('signalCheck', v)}><SelectTrigger className="active:scale-[0.99] transition-transform form-field-focus"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="normal">Normal</SelectItem><SelectItem value="abnormal">Abnormal</SelectItem><SelectItem value="not_checked">Not Checked</SelectItem></SelectContent></Select></div>
              </div>
            </div>
            {/* Form completion progress bar */}
            <div className="form-progress-bar">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs text-muted-foreground font-medium">Form completion</span>
                <span className="text-xs font-semibold" style={{ color: formCompletion === 100 ? 'oklch(0.55 0.17 145)' : formCompletion >= 50 ? 'oklch(0.77 0.15 75)' : 'oklch(0.60 0.22 25)' }}>{formCompletion}%</span>
              </div>
              <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                <motion.div
                  className="h-full rounded-full"
                  style={{ background: formCompletion === 100 ? 'oklch(0.55 0.17 145)' : formCompletion >= 50 ? 'oklch(0.77 0.15 75)' : 'oklch(0.60 0.22 25)' }}
                  initial={{ width: 0 }}
                  animate={{ width: `${formCompletion}%` }}
                  transition={{ duration: 0.4, ease: 'easeOut' }}
                />
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <Button type="submit" className="w-full sm:w-auto btn-gradient btn-ripple btn-press" disabled={loading}>{loading ? 'Submitting...' : <><Send className="h-4 w-4 mr-1.5" />Submit Report</>}</Button>
              <Button type="button" variant="outline" className="gap-1.5 btn-press" onClick={resetForm}><RotateCcw className="h-3.5 w-3.5" />Reset</Button>
              <Button type="button" variant="outline" className="gap-1.5 btn-press text-destructive hover:bg-destructive/10 hover:text-destructive border-destructive/30" onClick={() => setShowClearConfirm(true)}><Trash2 className="h-3.5 w-3.5" />Clear Form</Button>
            </div>
          </form>
          {/* Clear form confirmation dialog */}
          <Dialog open={showClearConfirm} onOpenChange={setShowClearConfirm}>
            <DialogContent className="sm:max-w-sm">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2"><Trash2 className="h-5 w-5 text-destructive" />Clear Form</DialogTitle>
                <DialogDescription>Are you sure you want to clear all fields? This action cannot be undone.</DialogDescription>
              </DialogHeader>
              <DialogFooter className="gap-2">
                <Button variant="outline" onClick={() => setShowClearConfirm(false)}>Cancel</Button>
                <Button variant="destructive" onClick={resetForm}>Clear All</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ==================== AMBUSH FORM =====================
export function AmbushForm({ onSuccess, prefilledData }: { onSuccess: () => void; prefilledData?: Record<string, unknown> }) {
  const [form, setForm] = useState({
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
    overspeed: (prefilledData?.overspeed as boolean) || false,
    remarks: (prefilledData?.remarks as string) || '',
  });
  const [loading, setLoading] = useState(false);
  const firstInputRef = React.useRef<HTMLInputElement>(null);

  // Feature 2: Recent ambush report history
  const [recentReports, setRecentReports] = useState<AmbushReport[]>([]);
  const [recentLoading, setRecentLoading] = useState(true);
  const [showRecent, setShowRecent] = useState(false);
  const { user } = useAuthStore();

  const fetchRecentReports = useCallback(async () => {
    if (!user?.id) return;
    setRecentLoading(true);
    try {
      const data = await ambushApi.getAll(`userId=${user.id}&limit=3`) as { reports: AmbushReport[] };
      setRecentReports(data.reports || []);
    } catch { /* silent */ }
    finally { setRecentLoading(false); }
  }, [user?.id]);

  useEffect(() => { setTimeout(() => firstInputRef.current?.focus(), 100); }, []);
  useEffect(() => { fetchRecentReports(); }, [fetchRecentReports]);

  const toggleCheck = (field: string) => setForm((f) => ({ ...f, [field]: !f[field as keyof typeof f] }));
  const resetForm = () => {
    setForm({
      date: toDateString(new Date()),
      cug: false, ba: false, callOut: false, whistlingCheck: false, speedCheck: false,
      securingLoad: false, shunting: false, automaticSignal: false,
      unauthorizedPerson: false, rsValveHandling: false, bagPacking: false,
      runningRoomInspection: false, cvvrs: false, overspeed: false, remarks: '',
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
    { key: 'cvvrs', label: 'CVVRS' }, { key: 'overspeed', label: 'Overspeed Detected' },
  ];
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true);
    try { await ambushApi.submit(form); onSuccess(); fetchRecentReports(); }
    catch (err: unknown) { toast.error(err instanceof Error ? err.message : 'Submission failed'); }
    finally { setLoading(false); }
  };

  const getScoreBadge = (report: AmbushReport) => {
    const cs = calculateAmbushScore(report);
    const colorClass = cs.score >= 75 ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' : cs.score >= 50 ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300' : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300';
    return { score: cs.score, grade: cs.grade, passed: cs.checkedCount, colorClass };
  };

  return (
    <motion.div {...fadeIn} className="space-y-4">
      <Card className="border-l-4 border-l-primary card-elevated">
        <CardHeader>
          <CardTitle className="flex items-center gap-2.5 text-lg"><span className="section-icon-badge-lg-amber"><Shield className="h-4 w-4" /></span>New Ambush Report</CardTitle>
          <CardDescription>Fill in the ambush inspection checklist</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <h4 className="text-sm font-semibold text-primary mb-3 flex items-center gap-2"><span className="section-icon-badge-lg-amber"><Calendar className="h-4 w-4" /></span>Schedule</h4>
              <div className="form-field-group grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2"><Label className="flex items-center gap-1">Date <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-500" aria-label="required" /></Label><Input ref={firstInputRef} type="date" value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} className="active:scale-[0.99] transition-transform form-field-focus" /></div>
              </div>
            </div>
            <div className="form-divider-enhanced" />
            <div>
              <h4 className="text-sm font-semibold text-primary mb-3 flex items-center gap-2"><span className="section-icon-badge-lg-amber"><CheckCircle2 className="h-4 w-4" /></span>Inspection Checklist</h4>
              {/* Completion progress bar */}
              <div className="mb-4">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs text-muted-foreground font-medium">{checks.filter((c) => form[c.key as keyof typeof form]).length}/14 checks completed</span>
                  <span className="text-xs text-muted-foreground">{Math.round((checks.filter((c) => form[c.key as keyof typeof form]).length / 14) * 100)}%</span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-gradient-to-r from-green-500 to-green-600 dark:from-green-400 dark:to-green-500 rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${(checks.filter((c) => form[c.key as keyof typeof form]).length / 14) * 100}%` }}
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
              <h4 className="text-sm font-semibold text-primary mb-3 flex items-center gap-2"><span className="section-icon-badge-lg-amber"><FileText className="h-4 w-4" /></span>Additional Notes</h4>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="ambushRemarks">Remarks</Label>
                  <span className={`text-xs textarea-counter ${form.remarks.length > 400 ? 'text-amber-600 dark:text-amber-400' : 'text-muted-foreground/60'}`}>{form.remarks.length}/500</span>
                </div>
                <Textarea id="ambushRemarks" placeholder="Additional observations..." value={form.remarks} onChange={(e) => setForm((f) => ({ ...f, remarks: e.target.value.slice(0, 500) }))} rows={3} maxLength={500} className="active:scale-[0.99] transition-transform form-field-focus resize-none" />
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <Button type="submit" className="w-full sm:w-auto btn-gradient btn-ripple btn-press" disabled={loading}>{loading ? 'Submitting...' : <><Send className="h-4 w-4 mr-1.5" />Submit Report</>}</Button>
              <Button type="button" variant="outline" className="gap-1.5 btn-press" onClick={resetForm}><RotateCcw className="h-3.5 w-3.5" />Reset</Button>
              <Button type="button" variant="outline" className="gap-1.5 btn-press text-destructive hover:bg-destructive/10 hover:text-destructive border-destructive/30" onClick={() => { resetForm(); toast.info('Form cleared'); }}><Trash2 className="h-3.5 w-3.5" />Clear Form</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Feature 2: Recent Ambush Report History */}
      <Collapsible open={showRecent} onOpenChange={setShowRecent}>
        <Card className="card-elevated">
          <CollapsibleTrigger asChild>
            <CardHeader className="cursor-pointer hover:bg-muted/30 transition-colors rounded-t-lg select-none">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <History className="h-4 w-4 text-amber-500" />
                  <CardTitle className="text-base">Recent Ambush History</CardTitle>
                  {recentReports.length > 0 && !showRecent && (
                    <Badge variant="secondary" className="text-xs bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
                      {recentReports.length} recent
                    </Badge>
                  )}
                </div>
                <motion.div
                  animate={{ rotate: showRecent ? 180 : 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                </motion.div>
              </div>
              <CardDescription className="text-xs">Your last {showRecent ? '3' : ''} ambush reports</CardDescription>
            </CardHeader>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <CardContent>
              {recentLoading ? (
                <div className="space-y-2">
                  {[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 w-full rounded-lg" />)}
                </div>
              ) : recentReports.length === 0 ? (
                <div className="text-center py-6">
                  <p className="text-sm text-muted-foreground">No ambush reports submitted yet</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {recentReports.map((report, idx) => {
                    const { score, grade, passed, colorClass } = getScoreBadge(report);
                    return (
                      <motion.div
                        key={report.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.08 }}
                        className="flex items-center justify-between gap-3 p-3 rounded-lg border hover:bg-muted/30 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold text-white bg-gradient-to-br from-amber-500 to-orange-500">
                            {score}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium">{formatDate(report.date)}</p>
                            <p className="text-xs text-muted-foreground">
                              {passed}/14 checks passed
                              {report.overspeed && <span className="text-red-500 ml-1">· Overspeed</span>}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Badge className={`text-xs font-medium ${colorClass}`}>
                            {grade}
                          </Badge>
                          <button
                            onClick={() => { toast.info('Navigate to My Reports to view details'); }}
                            className="p-1.5 rounded-md hover:bg-primary/10 text-muted-foreground hover:text-primary transition-colors"
                            title="View full report"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </CollapsibleContent>
        </Card>
      </Collapsible>
    </motion.div>
  );
}
