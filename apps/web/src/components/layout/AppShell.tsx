import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Home,
  CalendarDays,
  Clapperboard,
  Briefcase,
  Wallet,
  Gift,
  Bell,
  Sparkles,
  FileText,
  Building2,
  BarChart3,
  IdCard,
  Settings,
  Users,
  Plug,
  FolderOpen,
  Share2,
  ChevronDown,
  ChevronRight,
  Plus,
  Search,
  LogOut,
  Menu,
  X,
  Check,
  Download,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { apiFetch } from '@/lib/api';
import { cn } from '@/lib/utils';
import { Button, Modal } from '@/components/ui/primitives';
import { type ReminderRecord } from '@/data/demoData';

const PRIMARY_NAV = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/ai-assistant', label: 'AI Auto-Create', icon: Sparkles },
  { to: '/collaborations', label: 'Brand Deals', icon: Briefcase },
  { to: '/content', label: 'Content', icon: Clapperboard },
  { to: '/finance', label: 'Money', icon: Wallet },
  { to: '/pr-products', label: 'PR Boxes', icon: Gift },
  { to: '/tasks', label: 'Reminders', icon: Bell, badge: '3' },
];

const MORE_NAV = [
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/scripts', label: 'Scripts & Hooks', icon: FileText },
  { to: '/brands', label: 'Brand Directory', icon: Building2 },
  { to: '/invoices', label: 'Invoices', icon: Wallet },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/media-kit', label: 'Media Kit', icon: IdCard },
  { to: '/social-accounts', label: 'Social Accounts', icon: Share2 },
  { to: '/files', label: 'Files & Contracts', icon: FolderOpen },
  { to: '/integrations', label: 'Integrations', icon: Plug },
  { to: '/team', label: 'Team & Roles', icon: Users },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function AppShell() {
  const navigate = useNavigate();
  const {
    user,
    workspaces,
    activeWorkspaceId,
    setActiveWorkspace,
    setWorkspaces,
    isDemoMode,
    logout,
  } = useAuthStore();
  const { data: apiReminders } = useQuery({
    queryKey: ['reminders', activeWorkspaceId],
    queryFn: () =>
      apiFetch<ReminderRecord[]>(`/workspaces/${activeWorkspaceId}/reminders`),
    enabled: !!activeWorkspaceId,
  });
  const openRemindersCount = (apiReminders ?? []).filter(
    (r) => r.status !== 'COMPLETED' && r.status !== 'DISMISSED',
  ).length;

  const [wsOpen, setWsOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [createWsModal, setCreateWsModal] = useState(false);
  const [newWsName, setNewWsName] = useState('');
  const [newWsType, setNewWsType] = useState<'CREATOR' | 'AGENCY'>('CREATOR');
  const [creatingWs, setCreatingWs] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [showIosInstall, setShowIosInstall] = useState(false);
  const [isIosSafari, setIsIosSafari] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);

    const ua = window.navigator.userAgent;
    const isIos = /iPad|iPhone|iPod/.test(ua);
    const isStandalone =
      (window.navigator as any).standalone === true ||
      window.matchMedia('(display-mode: standalone)').matches;
    setIsIosSafari(isIos && !isStandalone);

    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallApp = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  const activeWs =
    workspaces.find((w) => w.id === activeWorkspaceId) || workspaces[0];

  const handleCreateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWsName.trim()) return;
    setCreatingWs(true);
    try {
      if (isDemoMode) {
        const fakeWs = {
          id: `demo-${Date.now()}`,
          name: newWsName.trim(),
          slug: newWsName.trim().toLowerCase().replace(/\s+/g, '-'),
          type: newWsType,
          role: 'OWNER' as const,
          currency: 'INR',
          timezone: 'Asia/Kolkata',
        };
        setWorkspaces([...workspaces, fakeWs]);
        setActiveWorkspace(fakeWs.id);
      } else {
        const created = await apiFetch<{
          id: string;
          name: string;
          slug: string;
          type: 'CREATOR' | 'AGENCY';
          currency: string;
          timezone: string;
        }>('/workspaces', {
          method: 'POST',
          body: JSON.stringify({ name: newWsName.trim(), type: newWsType }),
        });
        setWorkspaces([...workspaces, { ...created, role: 'OWNER' as const }]);
        setActiveWorkspace(created.id);
      }
      setNewWsName('');
      setCreateWsModal(false);
      setWsOpen(false);
    } finally {
      setCreatingWs(false);
    }
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#111118] text-slate-300">
      {/* Brand header */}
      <div className="flex items-center justify-between px-4 pt-5 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 text-white font-display font-extrabold text-sm shadow-lg shadow-violet-600/30">
            CD
          </div>
          <div className="font-display text-base font-bold text-white tracking-tight">
            Creator Desk
          </div>
        </div>
        <button
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Workspace Switcher */}
      <div className="relative px-3 pb-4">
        <button
          onClick={() => setWsOpen((v) => !v)}
          className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-left hover:bg-white/[0.08] transition cursor-pointer"
        >
          <div className="min-w-0">
            <div className="truncate text-xs font-semibold text-white">
              {activeWs?.name || 'My Desk'}
            </div>
            <div className="text-[11px] text-slate-400">
              {activeWs?.type === 'AGENCY' ? 'Team' : 'Personal'}
            </div>
          </div>
          <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
        </button>

        {wsOpen && (
          <div className="absolute left-3 right-3 top-full z-30 mt-1 rounded-xl border border-white/10 bg-[#191924] p-1.5 shadow-2xl">
            {workspaces.map((ws) => (
              <button
                key={ws.id}
                onClick={() => {
                  setActiveWorkspace(ws.id);
                  setWsOpen(false);
                }}
                className={cn(
                  'flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition cursor-pointer',
                  ws.id === activeWs?.id
                    ? 'bg-violet-600/20 text-white'
                    : 'text-slate-300 hover:bg-white/5',
                )}
              >
                <span className="truncate font-medium">{ws.name}</span>
                {ws.id === activeWs?.id && (
                  <Check className="h-3.5 w-3.5 text-violet-400" />
                )}
              </button>
            ))}
            <div className="my-1 border-t border-white/10" />
            <button
              onClick={() => {
                setWsOpen(false);
                setCreateWsModal(true);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-violet-300 hover:bg-violet-500/15 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              New Workspace
            </button>
          </div>
        )}
      </div>

      {/* Primary Simple Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 pb-4 space-y-1">
        {PRIMARY_NAV.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all',
                  isActive
                    ? 'bg-violet-600 text-white shadow-sm shadow-violet-600/30'
                    : 'text-slate-300 hover:bg-white/[0.06] hover:text-white',
                )
              }
            >
              <span className="flex items-center gap-3">
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </span>
              {item.to === '/tasks' && openRemindersCount > 0 && (
                <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[11px] font-semibold text-rose-300">
                  {openRemindersCount}
                </span>
              )}
            </NavLink>
          );
        })}

        {/* Collapsible More Tools */}
        <div className="pt-4">
          <button
            onClick={() => setMoreOpen((v) => !v)}
            className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-slate-400 hover:bg-white/[0.04] hover:text-slate-200 cursor-pointer"
          >
            <span>More Tools</span>
            {moreOpen ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
          </button>

          {moreOpen && (
            <div className="mt-1 space-y-0.5 pl-1">
              {MORE_NAV.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium transition-all',
                        isActive
                          ? 'bg-violet-600/90 text-white'
                          : 'text-slate-400 hover:bg-white/[0.06] hover:text-slate-100',
                      )
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          )}
        </div>
      </nav>

      {/* User Footer */}
      <div className="border-t border-white/10 p-3">
        <div className="flex items-center justify-between rounded-xl bg-white/[0.04] px-3 py-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet-600/30 text-xs font-bold text-violet-200">
              {user?.name?.charAt(0).toUpperCase() || 'C'}
            </div>
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-white">
                {user?.name || 'Creator'}
              </div>
              <div className="truncate text-[10px] text-slate-400">
                {isDemoMode ? 'Demo Mode' : user?.email}
              </div>
            </div>
          </div>
          <button
            onClick={() => {
              logout();
              navigate('/login');
            }}
            title="Sign out"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-[#FAF9F7]">
      <aside className="hidden lg:block w-60 shrink-0 border-r border-slate-900/10">
        {sidebarContent}
      </aside>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-64 max-w-[82vw] pt-[env(safe-area-inset-top)] bg-[#111118]">
            {sidebarContent}
          </div>
        </div>
      )}

      <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
        {/* Clean Minimal Topbar with iOS Notch / Dynamic Island Safe Area */}
        <header className="flex min-h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200/70 bg-white/90 backdrop-blur-md px-4 pt-[env(safe-area-inset-top)] lg:px-8">
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && searchQuery.trim()) {
                    navigate(`/content?q=${encodeURIComponent(searchQuery.trim())}`);
                  }
                }}
                placeholder="Search anything..."
                className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-9 pr-4 text-sm text-slate-800 placeholder:text-slate-400 focus:border-violet-400 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            {(installPrompt || isIosSafari) && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  if (installPrompt) handleInstallApp();
                  else setShowIosInstall(true);
                }}
              >
                <Download className="h-3.5 w-3.5 text-violet-600" />
                <span>Install</span>
              </Button>
            )}
            {isDemoMode && (
              <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-xs font-medium text-amber-800">
                Demo
              </span>
            )}
            <Button
              size="sm"
              className="hidden sm:inline-flex"
              onClick={() => setQuickAddOpen(true)}
            >
              <Plus className="h-4 w-4" />
              Quick Add
            </Button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto px-4 py-5 pb-24 lg:px-8 lg:py-6 lg:pb-8">
          <div className="mx-auto max-w-[1200px]">
            <Outlet />
          </div>
        </main>

        {/* Native-Style Mobile Bottom Tab Bar */}
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200/90 bg-white/95 backdrop-blur-lg px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(15,23,42,0.06)]">
          <div className="grid grid-cols-5 items-center max-w-md mx-auto">
            {[
              { to: '/', label: 'Home', icon: Home },
              { to: '/content', label: 'Content', icon: Clapperboard },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    cn(
                      'flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-semibold transition',
                      isActive ? 'text-violet-600' : 'text-slate-500',
                    )
                  }
                >
                  <Icon className="h-5 w-5" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}

            {/* Center Elevated + Quick Add Button */}
            <div className="flex justify-center">
              <button
                onClick={() => setQuickAddOpen(true)}
                aria-label="Quick Add"
                className="-mt-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-600/35 active:scale-95 transition cursor-pointer"
              >
                <Plus className="h-6 w-6" />
              </button>
            </div>

            {[
              { to: '/collaborations', label: 'Deals', icon: Briefcase },
              { to: '/finance', label: 'Money', icon: Wallet },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      'flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-semibold transition',
                      isActive ? 'text-violet-600' : 'text-slate-500',
                    )
                  }
                >
                  <Icon className="h-5 w-5" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </div>
        </nav>
      </div>

      {/* Super Simple Quick Add Chooser */}
      <Modal
        open={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        title="What do you want to add?"
        subtitle="Pick one and you're done in seconds."
        maxWidth="max-w-md"
      >
        <div className="grid grid-cols-2 gap-3">
          {[
            {
              title: 'AI Auto-Create',
              desc: 'Paste details, AI builds all',
              icon: Sparkles,
              color: 'bg-fuchsia-50 text-fuchsia-600',
              to: '/ai-assistant',
            },
            {
              title: 'Brand Deal',
              desc: 'Paid, PR, or barter',
              icon: Briefcase,
              color: 'bg-violet-50 text-violet-600',
              to: '/collaborations?new=1',
            },
            {
              title: 'Reel / Idea',
              desc: 'Save a content idea',
              icon: Clapperboard,
              color: 'bg-pink-50 text-pink-600',
              to: '/content?new=1',
            },
            {
              title: 'PR Box',
              desc: 'Track a package',
              icon: Gift,
              color: 'bg-emerald-50 text-emerald-600',
              to: '/pr-products?new=1',
            },
          ].map((opt) => {
            const Icon = opt.icon;
            return (
              <button
                key={opt.title}
                onClick={() => {
                  setQuickAddOpen(false);
                  navigate(opt.to);
                }}
                className="flex flex-col items-start rounded-2xl border border-slate-200 p-4 text-left hover:border-violet-400 hover:bg-violet-50/40 transition cursor-pointer"
              >
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ${opt.color}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div className="mt-3 font-display text-sm font-bold text-slate-900">
                  {opt.title}
                </div>
                <div className="text-xs text-slate-500">{opt.desc}</div>
              </button>
            );
          })}
        </div>
      </Modal>

      {/* iOS Add to Home Screen Guide Modal */}
      <Modal
        open={showIosInstall}
        onClose={() => setShowIosInstall(false)}
        title="Install Creator Desk on iPhone"
        subtitle="Get the full-screen app icon on your Home Screen in 2 taps."
        maxWidth="max-w-sm"
      >
        <div className="space-y-4 text-sm text-slate-700">
          <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-3.5">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-violet-600 text-xs font-bold text-white">
              1
            </span>
            <div>
              Tap the <strong>Share</strong> button (square with up arrow{' '}
              <span className="font-mono">↑</span>) at the bottom of Safari.
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-3.5">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-violet-600 text-xs font-bold text-white">
              2
            </span>
            <div>
              Scroll down and tap <strong>Add to Home Screen</strong>, then tap{' '}
              <strong>Add</strong>.
            </div>
          </div>
          <Button
            className="w-full"
            onClick={() => setShowIosInstall(false)}
          >
            Got it
          </Button>
        </div>
      </Modal>

      {/* Create Workspace Modal */}
      <Modal
        open={createWsModal}
        onClose={() => setCreateWsModal(false)}
        title="New Workspace"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleCreateWorkspace} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Name
            </label>
            <input
              required
              value={newWsName}
              onChange={(e) => setNewWsName(e.target.value)}
              placeholder="Enter workspace name"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {(['CREATOR', 'AGENCY'] as const).map((t) => (
              <button
                type="button"
                key={t}
                onClick={() => setNewWsType(t)}
                className={cn(
                  'rounded-xl border p-3 text-left text-xs font-semibold cursor-pointer',
                  newWsType === t
                    ? 'border-violet-600 bg-violet-50 text-violet-900'
                    : 'border-slate-200 text-slate-600',
                )}
              >
                {t === 'CREATOR' ? 'Just Me' : 'Me + Team'}
              </button>
            ))}
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setCreateWsModal(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={creatingWs}>
              Create
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
