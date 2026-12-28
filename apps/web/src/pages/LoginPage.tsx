import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { Button } from '@/components/ui/primitives';

export function LoginPage() {
  const navigate = useNavigate();
  const { setSession } = useAuthStore();

  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [workspaceName, setWorkspaceName] = useState('');
  const [workspaceType, setWorkspaceType] = useState<'CREATOR' | 'AGENCY'>(
    'CREATOR',
  );
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Reset Password (OTP) state
  const [resetIdentifier, setResetIdentifier] = useState('');
  const [resetStep, setResetStep] = useState<'request' | 'verify'>('request');
  const [resetOtp, setResetOtp] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetInfo, setResetInfo] = useState<string | null>(null);

  // Warm up API server (eliminates Render free-tier cold start) & preload Dashboard chunk while user types
  useEffect(() => {
    apiFetch('/health').catch(() => {});
    import('@/pages/DashboardPage').catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      if (mode === 'login') {
        const res = await apiFetch<any>('/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email: cleanEmail, password }),
        });
        setSession(res);
        navigate('/');
      } else if (mode === 'register') {
        const res = await apiFetch<any>('/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            name: name.trim(),
            email: cleanEmail,
            phone: phone.trim() || undefined,
            password,
            workspaceName: workspaceName.trim() || `${name.trim()}'s Studio`,
            workspaceType,
          }),
        });
        setSession(res);
        navigate('/');
      }
    } catch (err: any) {
      setError(err?.message || 'Authentication failed. Check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendResetOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetIdentifier.trim()) return;
    setError(null);
    setResetInfo(null);
    setLoading(true);
    try {
      const res = await apiFetch<{
        sent: boolean;
        message: string;
        maskedTarget?: string;
      }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ identifier: resetIdentifier.trim() }),
      });
      setResetInfo(res.message);
      setResetStep('verify');
    } catch (err: any) {
      setError(err?.message || 'Could not send OTP. Please check your email or mobile number.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{
        success: boolean;
        email?: string;
        message: string;
      }>('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({
          identifier: resetIdentifier.trim(),
          otp: resetOtp.trim(),
          newPassword: resetNewPassword,
        }),
      });
      if (res.email) setEmail(res.email);
      setPassword('');
      setResetOtp('');
      setResetNewPassword('');
      setResetStep('request');
      setResetInfo(null);
      setMode('login');
      setSuccessMsg(res.message || 'Password reset! Sign in with your new password.');
    } catch (err: any) {
      setError(err?.message || 'Invalid or expired OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[#FAF9F7]">
      {/* Left Hero Panel */}
      <div className="hidden lg:flex flex-col justify-between bg-[#111118] p-12 text-white relative overflow-hidden">
        <div className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-violet-600/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 font-display font-extrabold text-sm shadow-lg shadow-violet-600/30">
            Kr
          </div>
          <span className="font-display text-lg font-bold tracking-tight">
            Kreatrly
          </span>
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-200">
            <Sparkles className="h-3.5 w-3.5" />
            All-in-One Creator Business OS
          </div>
          <h1 className="font-display text-4xl font-extrabold leading-[1.12] tracking-tight">
            Your creator business,{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-fuchsia-300">
              beautifully organized.
            </span>
          </h1>
          <p className="text-sm leading-relaxed text-slate-400">
            Manage content calendars, scripts, brand collaborations, PR packages,
            invoices, and smart reminders from one personal or team workspace.
          </p>

          <div className="grid grid-cols-2 gap-3 pt-2">
            {[
              'Content Studio & Kanban',
              'Scripts & Hook Library',
              'Brand CRM & Pipeline',
              'Finance & Smart Reminders',
            ].map((item) => (
              <div
                key={item}
                className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-xs text-slate-200"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-violet-400" />
                {item}
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 text-xs text-slate-500">
          Personal & Team Workspaces · AI-Powered · Mobile Ready
        </div>
      </div>

      {/* Right Auth Form */}
      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden flex items-center gap-2.5 mb-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600 text-white font-display font-bold text-sm">
              Kr
            </div>
            <span className="font-display text-lg font-bold text-slate-900">
              Kreatrly
            </span>
          </div>

          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">
              {mode === 'login'
                ? 'Welcome back'
                : mode === 'reset'
                  ? 'Reset your password'
                  : 'Create your workspace'}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {mode === 'login'
                ? 'Sign in to manage your content, brand deals, and payments.'
                : mode === 'reset'
                  ? 'Receive a 6-digit OTP on your email or registered mobile number.'
                  : 'Set up your personal creator desk or team workspace in seconds.'}
            </p>
          </div>

          {/* Mode Toggle */}
          {mode !== 'reset' && (
            <div className="grid grid-cols-2 rounded-xl bg-slate-200/70 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                  setSuccessMsg(null);
                }}
                className={`rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                  mode === 'login'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                  setSuccessMsg(null);
                }}
                className={`rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                  mode === 'register'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Create Account
              </button>
            </div>
          )}

          {successMsg && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
              {successMsg}
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          {mode === 'reset' ? (
            <div className="space-y-4">
              {resetInfo && (
                <div className="rounded-xl border border-violet-200 bg-violet-50 px-4 py-3 text-xs font-medium text-violet-900">
                  {resetInfo}
                </div>
              )}

              {resetStep === 'request' ? (
                <form onSubmit={handleSendResetOtp} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Email Address or Mobile Number
                    </label>
                    <input
                      required
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      value={resetIdentifier}
                      onChange={(e) => setResetIdentifier(e.target.value)}
                      placeholder="Enter email or +91 mobile number"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-100"
                    />
                  </div>
                  <Button
                    type="submit"
                    size="lg"
                    className="w-full"
                    disabled={loading}
                  >
                    <KeyRound className="h-4 w-4" />
                    {loading ? 'Sending OTP...' : 'Send 6-Digit OTP'}
                  </Button>
                </form>
              ) : (
                <form onSubmit={handleConfirmReset} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      6-Digit OTP Code
                    </label>
                    <input
                      required
                      inputMode="numeric"
                      maxLength={6}
                      value={resetOtp}
                      onChange={(e) =>
                        setResetOtp(e.target.value.replace(/\D/g, ''))
                      }
                      placeholder="Enter 6-digit OTP"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-center font-mono text-lg font-bold tracking-[0.4em] focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      New Password (min 8 characters)
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={8}
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        value={resetNewPassword}
                        onChange={(e) => setResetNewPassword(e.target.value)}
                        placeholder="Enter your new password"
                        className="w-full rounded-xl border border-slate-200 bg-white pl-3.5 pr-10 py-2.5 text-sm focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-100"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                  <Button
                    type="submit"
                    size="lg"
                    className="w-full"
                    disabled={loading}
                  >
                    {loading ? 'Updating Password...' : 'Reset Password'}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                  <button
                    type="button"
                    onClick={() => {
                      setResetStep('request');
                      setError(null);
                    }}
                    className="w-full text-center text-xs font-semibold text-violet-600 hover:underline cursor-pointer"
                  >
                    Resend OTP or change email / mobile
                  </button>
                </form>
              )}

              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setResetStep('request');
                  setError(null);
                  setResetInfo(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Sign In
              </button>
            </div>
          ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Full Name
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-100"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-100"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Password
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setResetIdentifier(email.trim());
                      setResetStep('request');
                      setError(null);
                      setSuccessMsg(null);
                      setResetInfo(null);
                      setMode('reset');
                    }}
                    className="text-xs font-semibold text-violet-600 hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-slate-200 bg-white pl-3.5 pr-10 py-2.5 text-sm focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-100"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Mobile Number (optional, for SMS OTP reset)
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Enter mobile number (e.g. +91 98765 43210)"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Workspace Name
                  </label>
                  <input
                    value={workspaceName}
                    onChange={(e) => setWorkspaceName(e.target.value)}
                    placeholder="Enter workspace name"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-100"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {(['CREATOR', 'AGENCY'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setWorkspaceType(t)}
                      className={`rounded-xl border px-3 py-2 text-left text-xs font-medium cursor-pointer ${
                        workspaceType === t
                          ? 'border-violet-600 bg-violet-50 text-violet-900'
                          : 'border-slate-200 bg-white text-slate-600'
                      }`}
                    >
                      {t === 'CREATOR' ? 'Personal Workspace' : 'Team Workspace'}
                    </button>
                  ))}
                </div>
              </>
            )}

            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign In to Kreatrly'
                  : 'Create Live Workspace'}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>
          )}
        </div>
      </div>
    </div>
  );
}
