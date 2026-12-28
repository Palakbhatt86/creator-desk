import React, { useState } from 'react';
import {
  Save,
  Download,
  Bell,
  Globe,
  Shield,
  Check,
  RotateCcw,
  KeyRound,
  Smartphone,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useWorkspaceDataStore } from '@/store/workspaceDataStore';
import { apiFetch } from '@/lib/api';
import { cn } from '@/lib/utils';
import { Badge, Button, Card } from '@/components/ui/primitives';

export function SettingsPage() {
  const { user, workspaces, activeWorkspaceId, setWorkspaces, isDemoMode } =
    useAuthStore();
  const store = useWorkspaceDataStore();
  const activeWs =
    workspaces.find((w) => w.id === activeWorkspaceId) || workspaces[0];

  const [wsName, setWsName] = useState(activeWs?.name || 'My Kreatrly');
  const [currency, setCurrency] = useState(activeWs?.currency || 'INR');
  const [timezone, setTimezone] = useState(
    activeWs?.timezone || 'Asia/Kolkata',
  );
  const [saved, setSaved] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  // Security & OTP Reset Password state
  const [phoneNumber, setPhoneNumber] = useState('');
  const [phoneSaved, setPhoneSaved] = useState(false);
  const [otpTarget, setOtpTarget] = useState(user?.email || '');
  const [otpSentMsg, setOtpSentMsg] = useState<string | null>(null);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [otpStep, setOtpStep] = useState<'idle' | 'verify' | 'done'>('idle');
  const [otpBusy, setOtpBusy] = useState(false);

  const handleSavePhone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneNumber.trim()) return;
    setOtpError(null);
    try {
      await apiFetch('/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({ phone: phoneNumber.trim() }),
      });
      setPhoneSaved(true);
      setTimeout(() => setPhoneSaved(false), 2500);
    } catch (err: any) {
      setOtpError(err?.message || 'Could not save mobile number.');
    }
  };

  const handleRequestOtp = async () => {
    const target = (otpTarget || user?.email || '').trim();
    if (!target) return;
    setOtpBusy(true);
    setOtpError(null);
    setOtpSentMsg(null);
    try {
      const res = await apiFetch<{ message: string }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ identifier: target }),
      });
      setOtpSentMsg(res.message);
      setOtpStep('verify');
    } catch (err: any) {
      setOtpError(err?.message || 'Could not send OTP.');
    } finally {
      setOtpBusy(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpBusy(true);
    setOtpError(null);
    try {
      const res = await apiFetch<{ message: string }>('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({
          identifier: (otpTarget || user?.email || '').trim(),
          otp: otpCode.trim(),
          newPassword,
        }),
      });
      setOtpSentMsg(res.message);
      setOtpCode('');
      setNewPassword('');
      setOtpStep('done');
    } catch (err: any) {
      setOtpError(err?.message || 'Invalid or expired OTP.');
    } finally {
      setOtpBusy(false);
    }
  };

  const prefs = store.prefs;
  const setPrefs = (
    updater:
      | typeof prefs
      | ((prev: typeof prefs) => typeof prefs),
  ) => {
    if (typeof updater === 'function') {
      store.setPrefs(updater);
    } else {
      store.setPrefs(() => updater);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeWs) {
      setWorkspaces(
        workspaces.map((w) =>
          w.id === activeWs.id
            ? { ...w, name: wsName.trim() || w.name, currency, timezone }
            : w,
        ),
      );
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleExportJson = () => {
    const bundle = {
      exportedAt: new Date().toISOString(),
      workspace: { name: wsName, currency, timezone, type: activeWs?.type },
      brands: store.brands,
      collaborations: store.collaborations,
      content: store.contentItems,
      scripts: store.scripts,
      payments: store.payments,
      invoices: store.invoices,
      expenses: store.expenses,
      affiliates: store.affiliates,
      products: store.products,
      usageRights: store.usageRights,
      reminders: store.reminders,
      followUps: store.followUps,
      tasks: store.tasks,
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `creator-desk-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900">
            Settings
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Keep your workspace, reminder preferences, and data backups simple.
          </p>
        </div>
        {isDemoMode && <Badge variant="amber">Demo Mode</Badge>}
      </div>

      {/* Security & Reset Password (OTP) */}
      <Card className="p-6 space-y-4">
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-violet-600" />
          <h2 className="font-display text-base font-bold text-slate-900">
            Reset Password (OTP via Email or Mobile)
          </h2>
        </div>

        <p className="text-xs text-slate-500">
          Save your mobile number for SMS OTPs, or send a 6-digit verification code to your email to reset your password anytime.
        </p>

        <form
          onSubmit={handleSavePhone}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <div className="relative flex-1">
            <Smartphone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="tel"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="Enter mobile number (e.g. +91 98765 43210)"
              className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-sm"
            />
          </div>
          <Button type="submit" size="sm" variant="secondary">
            {phoneSaved ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                Saved
              </>
            ) : (
              'Save Mobile'
            )}
          </Button>
        </form>

        <div className="border-t border-slate-100 pt-4 space-y-3">
          {otpSentMsg && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
              {otpSentMsg}
            </div>
          )}
          {otpError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {otpError}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              value={otpTarget}
              onChange={(e) => setOtpTarget(e.target.value)}
              placeholder="Enter email or registered mobile number"
              className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
            <Button
              type="button"
              size="sm"
              disabled={otpBusy}
              onClick={handleRequestOtp}
            >
              <KeyRound className="h-3.5 w-3.5" />
              {otpBusy && otpStep !== 'verify' ? 'Sending...' : 'Send 6-Digit OTP'}
            </Button>
          </div>

          {otpStep === 'verify' && (
            <form
              onSubmit={handleResetPassword}
              className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1"
            >
              <input
                required
                inputMode="numeric"
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 6-digit OTP"
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-mono font-bold tracking-widest"
              />
              <input
                required
                type="password"
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <Button type="submit" size="sm" disabled={otpBusy}>
                {otpBusy ? 'Updating...' : 'Confirm Reset'}
              </Button>
            </form>
          )}
        </div>
      </Card>

      {/* Workspace Profile */}
      <form onSubmit={handleSave} className="space-y-6">
        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-violet-600" />
            <h2 className="font-display text-base font-bold text-slate-900">
              Workspace Profile
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Workspace Name
              </label>
              <input
                value={wsName}
                onChange={(e) => setWsName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-violet-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Default Currency
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="GBP">GBP (£)</option>
                <option value="AED">AED (د.إ)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Timezone
              </label>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="Asia/Kolkata">India (Asia/Kolkata)</option>
                <option value="Asia/Dubai">Dubai (Asia/Dubai)</option>
                <option value="Europe/London">London (Europe/London)</option>
                <option value="America/New_York">New York (EST)</option>
              </select>
            </div>
          </div>

          <div className="text-xs text-slate-500 pt-1">
            Signed in as <strong className="text-slate-800">{user?.name}</strong> ({user?.email})
          </div>
        </Card>

        {/* Smart Reminder Preferences */}
        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-violet-600" />
            <h2 className="font-display text-base font-bold text-slate-900">
              Smart Reminder Preferences
            </h2>
          </div>

          <div className="space-y-3">
            {(
              [
                ['inApp', 'In-App Notifications', 'Show badge & alerts inside Kreatrly'],
                ['browserPush', 'Browser Push Alerts', 'Notify even when tab is minimized'],
                ['emailDigest', 'Daily Email Summary', 'Morning & evening task recap'],
                ['whatsappAlerts', 'WhatsApp Reminders', 'Requires WhatsApp Business connection'],
                [
                  'autoCancelOnComplete',
                  'Auto-cancel reminders on completion',
                  'Stop nudging as soon as a task or post is done',
                ],
              ] as const
            ).map(([key, title, desc]) => (
              <div
                key={key}
                className="flex items-center justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3"
              >
                <div>
                  <div className="text-sm font-semibold text-slate-900">
                    {title}
                  </div>
                  <div className="text-xs text-slate-500">{desc}</div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setPrefs((p) => ({ ...p, [key]: !p[key] }))
                  }
                  className={cn(
                    'h-6 w-11 shrink-0 rounded-full p-0.5 transition cursor-pointer',
                    prefs[key] ? 'bg-violet-600' : 'bg-slate-300',
                  )}
                >
                  <div
                    className={cn(
                      'h-5 w-5 rounded-full bg-white shadow transition-transform',
                      prefs[key] ? 'translate-x-5' : 'translate-x-0',
                    )}
                  />
                </button>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Morning Summary
              </label>
              <input
                type="time"
                value={prefs.morningSummaryTime}
                onChange={(e) =>
                  setPrefs({ ...prefs, morningSummaryTime: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Evening Recap
              </label>
              <input
                type="time"
                value={prefs.eveningSummaryTime}
                onChange={(e) =>
                  setPrefs({ ...prefs, eveningSummaryTime: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Advance Deadline Alert
              </label>
              <select
                value={prefs.deadlineDaysBefore}
                onChange={(e) =>
                  setPrefs({ ...prefs, deadlineDaysBefore: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="1">1 day before</option>
                <option value="2">2 days before</option>
                <option value="3">3 days before (Recommended)</option>
                <option value="7">7 days before</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <Button type="submit">
              {saved ? (
                <>
                  <Check className="h-4 w-4" />
                  Saved!
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Save Preferences
                </>
              )}
            </Button>
          </div>
        </Card>
      </form>

      {/* Data Export & Security */}
      <Card className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Your Data, Always Exportable
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Download a full backup of your brands, deals, content, scripts, payments, invoices, and usage rights anytime.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={handleExportJson}>
            <Download className="h-4 w-4 text-violet-600" />
            Export JSON
          </Button>
          {isDemoMode && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                store.resetAllDemoData();
                setResetDone(true);
                setTimeout(() => setResetDone(false), 2000);
              }}
            >
              <RotateCcw className="h-4 w-4 text-slate-500" />
              {resetDone ? 'Reset!' : 'Reset Demo'}
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
