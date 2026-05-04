'use client';

import React, { useState } from 'react';
import { useAuthStore } from '@/store/auth';
import { authApi } from '@/lib/api';
import { toast } from 'sonner';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import {
  Card, CardHeader, CardTitle, CardDescription, CardContent,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Shield, CheckCircle2, Train, BadgeCheck, UserCheck, Phone, Building2, KeyRound, Info, XCircle, Plus, Trash2, Sparkles, HelpCircle } from 'lucide-react';

export function SignupPage({ onGoLogin }: { onGoLogin: () => void }) {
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
      <div className="absolute inset-0 bg-gradient-to-br from-blue-50 via-white to-indigo-50 dark:from-blue-950 dark:via-gray-950 dark:to-indigo-950" />
      <div className="absolute inset-0 opacity-[0.03] dark:opacity-[0.05]"
        style={{
          backgroundImage: `repeating-linear-gradient(90deg, transparent, transparent 48px, oklch(0.30 0.10 260) 48px, oklch(0.30 0.10 260) 50px),
            repeating-linear-gradient(0deg, transparent, transparent 48px, oklch(0.30 0.10 260) 48px, oklch(0.30 0.10 260) 50px)`,
          backgroundSize: '50px 50px',
        }}
      />
      {/* Animated gradient top bar — matching LoginPage */}
      <div
        className="absolute top-0 left-0 right-0 h-2"
        style={{
          background: 'linear-gradient(90deg, oklch(0.30 0.10 260), oklch(0.77 0.15 75), oklch(0.30 0.10 260), oklch(0.77 0.15 75))',
          backgroundSize: '300% 100%',
          animation: 'loginGradient 8s ease infinite',
        }}
      />

      <motion.div
        className="w-full max-w-lg relative z-10"
        initial={{ opacity: 0, y: 30, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
      >
        {/* Branding — matching LoginPage with railway icon badge */}
        <div className="text-center mb-6">
          <motion.div
            className="mx-auto mb-4"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
          >
            <img src="/indian-railway-logo.png" alt="Indian Railways" className="w-20 h-20 mx-auto object-contain drop-shadow-lg" />
          </motion.div>
          <h1 className="text-2xl font-bold text-gradient">CLI Registration</h1>
          <p className="text-muted-foreground mt-1">Register as a Chief Loco Inspector</p>
          <p className="text-xs text-muted-foreground mt-0.5">Indian Railways</p>
        </div>

        {/* Sparkle particles around the card — matching LoginPage */}
        <div className="login-sparkle-container" aria-hidden="true">
          <span className="login-sparkle login-sparkle-1" />
          <span className="login-sparkle login-sparkle-2" />
          <span className="login-sparkle login-sparkle-3" />
          <span className="login-sparkle login-sparkle-4" />
          <span className="login-sparkle login-sparkle-5" />
          <span className="login-sparkle login-sparkle-6" />
        </div>

        <Card className="shadow-xl overflow-hidden login-card-glow login-card-enhanced login-card-top-gradient">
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
            {/* Forgot password / Need help links */}
            <div className="mt-3 flex justify-center">
              <button
                type="button"
                onClick={() => toast.info('For account issues, please contact your system administrator or IT support team.')}
                className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors group"
              >
                <HelpCircle className="h-3 w-3 group-hover:scale-110 transition-transform" />
                Need help?
              </button>
            </div>
            <div className="mt-2 text-center">
              <p className="text-sm text-muted-foreground">
                Already have an account?{' '}
                <button onClick={onGoLogin} className="text-primary font-medium hover:underline">
                  Sign in here
                </button>
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Powered by Indian Railways badge — matching LoginPage */}
        <motion.div
          className="mt-6 text-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
        >
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 dark:bg-primary/20 border border-primary/20 text-xs text-primary font-medium">
              <Train className="h-3.5 w-3.5" />
              Powered by Indian Railways
            </div>
          </div>
        </motion.div>
        {/* Footer with Ocenotech branding — matching LoginPage */}
        <motion.div
          className="mt-4 text-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
        >
          <p className="text-xs text-muted-foreground">
            &copy; {new Date().getFullYear()} Indian Railways — CLI Monitoring System
          </p>
          <div className="inline-flex items-center gap-1.5 mt-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-blue-500/8 via-indigo-500/8 to-blue-500/8 dark:from-blue-400/10 dark:via-indigo-400/10 dark:to-blue-400/10 border border-blue-200/40 dark:border-blue-700/30">
            <Building2 className="h-3 w-3 text-blue-500 dark:text-blue-400" />
            <span className="text-[10px] text-muted-foreground font-medium">Powered by Ocenotech Pvt. Ltd.</span>
            <Sparkles className="h-2.5 w-2.5 text-blue-400/60 dark:text-blue-300/40" />
          </div>
        </motion.div>
      </motion.div>
      {/* Keyframes for signup page — reusing login animations */}
      <style>{`
        @keyframes loginGradient {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        @keyframes loginTopBorderGradient {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
      `}</style>
    </div>
  );
}
