import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, ArrowRight, CheckCircle2, Layers } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { Button } from '@/components/ui/primitives';

export function LoginPage() {
  const navigate = useNavigate();
  const { setSession, enterDemoMode } = useAuthStore();

  const [mode, setMode] = useState<'login' | 'register'>('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [workspaceName, setWorkspaceName] = useState('');
  const [workspaceType, setWorkspaceType] = useState<'CREATOR' | 'AGENCY'>(
    'CREATOR',
  );
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await apiFetch<any>('/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        setSession(res);
      } else {
        const res = await apiFetch<any>('/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            name,
            email,
            password,
            workspaceName: workspaceName || `${name}'s Studio`,
            workspaceType,
          }),
        });
        setSession(res);
      }
      navigate('/');
    } catch (err: any) {
      setError(err?.message || 'Authentication failed. Check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = () => {
    enterDemoMode();
    navigate('/');
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[#FAF9F7]">
      {/* Left Hero Panel */}
      <div className="hidden lg:flex flex-col justify-between bg-[#111118] p-12 text-white relative overflow-hidden">
        <div className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-violet-600/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 font-display font-extrabold text-sm shadow-lg shadow-violet-600/30">
            CD
          </div>
          <span className="font-display text-lg font-bold tracking-tight">
            Creator Desk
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
          Multi-tenant PostgreSQL · Personal & Team Workspaces · AI-Ready
        </div>
      </div>

      {/* Right Auth Form */}
      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden flex items-center gap-2.5 mb-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600 text-white font-display font-bold text-sm">
              CD
            </div>
            <span className="font-display text-lg font-bold text-slate-900">
              Creator Desk
            </span>
          </div>

          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">
              {mode === 'login' ? 'Welcome back' : 'Create your workspace'}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {mode === 'login'
                ? 'Sign in to manage your content, brand deals, and payments.'
                : 'Set up your personal creator desk or team workspace in seconds.'}
            </p>
          </div>

          {/* Mode Toggle */}
          <div className="grid grid-cols-2 rounded-xl bg-slate-200/70 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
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

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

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
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-100"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-100"
              />
            </div>

            {mode === 'register' && (
              <>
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
                  ? 'Sign In to Creator Desk'
                  : 'Create Live Workspace'}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <p className="text-center text-xs text-slate-400">
            Connected live to your PostgreSQL database via NestJS API.
          </p>
        </div>
      </div>
    </div>
  );
}
