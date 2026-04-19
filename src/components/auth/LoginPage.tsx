'use client';

import React, { useState } from 'react';
import { useAuthStore } from '@/store/auth';
import { authApi } from '@/lib/api';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import {
  Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Shield, Eye, EyeOff, CheckCircle2, Train, Building2, Sparkles, Fingerprint, HelpCircle } from 'lucide-react';

// ==================== LOGIN PAGE ====================
export function LoginPage({ onGoSignup }: { onGoSignup: () => void }) {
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
      <div className="absolute inset-0 bg-gradient-to-br from-blue-50 via-white to-indigo-50 dark:from-blue-950 dark:via-gray-950 dark:to-indigo-950" />
      <div className="absolute inset-0 opacity-[0.03] dark:opacity-[0.05]"
        style={{
          backgroundImage: `repeating-linear-gradient(90deg, transparent, transparent 48px, oklch(0.30 0.10 260) 48px, oklch(0.30 0.10 260) 50px),
            repeating-linear-gradient(0deg, transparent, transparent 48px, oklch(0.30 0.10 260) 48px, oklch(0.30 0.10 260) 50px)`,
          backgroundSize: '50px 50px',
        }}
      />
      {/* TASK 5: Animated gradient top bar */}
      <div
        className="absolute top-0 left-0 right-0 h-2"
        style={{
          background: 'linear-gradient(90deg, oklch(0.30 0.10 260), oklch(0.77 0.15 75), oklch(0.30 0.10 260), oklch(0.77 0.15 75))',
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
            className="mx-auto mb-4"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
          >
            <img src="/indian-railway-logo.png" alt="Indian Railways" className="w-20 h-20 mx-auto object-contain drop-shadow-lg" />
          </motion.div>
          <h1 className="text-2xl font-bold text-gradient">CLI Work Monitor</h1>
          <p className="text-muted-foreground mt-1">Chief Loco Inspector Monitoring System</p>
          <p className="text-xs text-muted-foreground mt-0.5">Indian Railways</p>
        </div>

        {/* Sparkle particles around the login card */}
        <div className="login-sparkle-container" aria-hidden="true">
          <span className="login-sparkle login-sparkle-1" />
          <span className="login-sparkle login-sparkle-2" />
          <span className="login-sparkle login-sparkle-3" />
          <span className="login-sparkle login-sparkle-4" />
          <span className="login-sparkle login-sparkle-5" />
          <span className="login-sparkle login-sparkle-6" />
        </div>
        <Card className="shadow-xl border-blue-100 dark:border-blue-900 overflow-hidden login-card-glow login-card-enhanced login-card-top-gradient">
          <CardHeader>
            <CardTitle className="text-xl">Sign In</CardTitle>
            <CardDescription>Enter your credentials to access the system</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="employeeId" className="input-focus-label-label transition-colors">Employee ID</Label>
                <div className="relative group">
                  <div className="absolute left-0 top-0 bottom-0 flex items-center">
                    <div className="w-9 h-full flex items-center justify-center bg-primary/5 dark:bg-primary/10 rounded-l-md border-r border-border login-badge-glow">
                      <Train className="h-4 w-4 text-primary/70 group-focus-within:text-primary transition-colors" />
                    </div>
                  </div>
                  <Input
                    id="employeeId"
                    placeholder="e.g. ADMIN001"
                    value={employeeId}
                    onChange={(e) => setEmployeeId(e.target.value)}
                    className="pl-[2.65rem] transition-all login-input-enhanced"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="password" className="input-focus-label-label transition-colors">Password</Label>
                <div className="relative group">
                  <svg className="absolute left-3 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10 pr-10 transition-all login-input-enhanced"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-3 h-5 w-5 text-muted-foreground hover:text-foreground transition-all duration-200 active:scale-110 hover:scale-110 hover:text-primary"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    style={{ transition: 'color 0.2s ease, transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1)' }}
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
              {/* Forgot password link */}
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => toast.info('Password reset is managed by your system administrator. Please contact the IT support team.')}
                  className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors group"
                >
                  <HelpCircle className="h-3 w-3 group-hover:scale-110 transition-transform" />
                  Forgot password?
                </button>
              </div>
              <Button type="submit" className="w-full btn-gradient btn-ripple relative overflow-hidden" disabled={loading}>
                <AnimatePresence mode="wait">
                  {loading ? (
                    <motion.span
                      key="loading"
                      className="relative z-10 flex items-center gap-2"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.2 }}
                    >
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                      Authenticating...
                    </motion.span>
                  ) : (
                    <motion.span
                      key="idle"
                      className="relative z-10"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.2 }}
                    >
                      Sign In
                    </motion.span>
                  )}
                </AnimatePresence>
                {loading && (
                  <span className="absolute inset-0 btn-loading-shimmer" aria-hidden="true" />
                )}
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

        {/* TASK 5: Powered by Indian Railways badge */}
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

        {/* Footer with enhanced Ocenotech branding */}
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
        @keyframes sparkleFloat {
          0%, 100% { opacity: 0; transform: translateY(0) scale(0.5); }
          20% { opacity: 1; transform: translateY(-8px) scale(1); }
          80% { opacity: 0.6; transform: translateY(-20px) scale(0.8); }
        }
        @keyframes sparkleTwinkle {
          0%, 100% { opacity: 0.3; transform: scale(0.7) rotate(0deg); }
          50% { opacity: 1; transform: scale(1.1) rotate(180deg); }
        }
        @keyframes loginTopBorderGradient {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        .login-card-top-gradient::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 3px;
          background: linear-gradient(90deg, oklch(0.40 0.15 260), oklch(0.55 0.17 145), oklch(0.77 0.15 75), oklch(0.55 0.15 260), oklch(0.40 0.15 260));
          background-size: 300% 100%;
          animation: loginTopBorderGradient 4s ease infinite;
          border-radius: 0.75rem 0.75rem 0 0;
          z-index: 2;
        }
        @keyframes btnLoadingShimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
        .btn-loading-shimmer {
          background: linear-gradient(90deg, transparent 0%, oklch(0.95 0.01 250 / 0.3) 50%, transparent 100%);
          animation: btnLoadingShimmer 1.5s ease-in-out infinite;
          pointer-events: none;
        }
      `}</style>
    </div>
  );
}
