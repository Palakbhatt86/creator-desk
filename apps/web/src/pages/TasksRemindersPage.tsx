import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  Clock,
  CheckCircle2,
  X,
  Plus,
  Send,
  Zap,
  Circle,
  CheckSquare,
  IndianRupee,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useWorkspaceDataStore } from '@/store/workspaceDataStore';
import { apiFetch } from '@/lib/api';
import { cn, formatINR, formatShortDate } from '@/lib/utils';
import { Badge, Button, Card, Modal } from '@/components/ui/primitives';
import {
  DEMO_AGENDA_TASKS,
  DEMO_COLLABORATIONS,
  DEMO_FOLLOW_UPS,
  DEMO_PAYMENTS,
  DEMO_REMINDERS,
  type CollaborationRecord,
  type FollowUpRecord,
  type PaymentRecord,
  type ReminderRecord,
} from '@/data/demoData';

const AUTOMATION_RULES = [
  {
    id: 'r1',
    trigger: 'Deliverable submission deadline approaching',
    action: 'Auto-remind 3 days before, 1 day before, and at 9 AM on due date',
    enabled: true,
  },
  {
    id: 'r2',
    trigger: 'Invoice payment overdue (> 3 days)',
    action: 'Send internal alert + create brand payment follow-up task',
    enabled: true,
  },
  {
    id: 'r3',
    trigger: 'Ad usage rights expiring within 7 days',
    action: 'Notify workspace owner to pitch renewal fee',
    enabled: true,
  },
  {
    id: 'r4',
    trigger: 'Task or deliverable marked completed',
    action: 'Automatically cancel remaining pending reminders',
    enabled: true,
  },
];

export function TasksRemindersPage({
  defaultTab = 'reminders',
}: {
  defaultTab?: 'reminders' | 'followups' | 'payments' | 'tasks' | 'automations';
}) {
  const queryClient = useQueryClient();
  const { activeWorkspaceId, isDemoMode } = useAuthStore();

  const [tab, setTab] = useState<
    'reminders' | 'followups' | 'payments' | 'tasks' | 'automations'
  >(defaultTab);
  const [doneFilter, setDoneFilter] = useState<'ALL' | 'OPEN' | 'DONE'>('OPEN');
  const {
    reminders: demoReminders,
    setReminders: setDemoReminders,
    followUps: demoFollowUps,
    setFollowUps: setDemoFollowUps,
    tasks: demoTasks,
    setTasks: setDemoTasks,
    collaborations: storeDeals,
    payments: storePayments,
  } = useWorkspaceDataStore();
  const [rules, setRules] = useState(AUTOMATION_RULES);

  const [reminderModal, setReminderModal] = useState(false);
  const [followUpModal, setFollowUpModal] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');

  const [remForm, setRemForm] = useState({
    title: '',
    message: '',
    scheduledAt: new Date(Date.now() + 86400000).toISOString().slice(0, 16),
    channel: 'IN_APP' as ReminderRecord['channel'],
  });

  const [fuForm, setFuForm] = useState({
    collaborationId: '',
    reason: '',
    notes: '',
    scheduledAt: new Date(Date.now() + 86400000).toISOString().slice(0, 16),
  });

  const { data: apiReminders } = useQuery({
    queryKey: ['reminders', activeWorkspaceId, isDemoMode],
    queryFn: () =>
      apiFetch<ReminderRecord[]>(`/workspaces/${activeWorkspaceId}/reminders`),
    enabled: !isDemoMode && !!activeWorkspaceId,
  });

  const { data: apiFollowUps } = useQuery({
    queryKey: ['follow-ups', activeWorkspaceId, isDemoMode],
    queryFn: () =>
      apiFetch<FollowUpRecord[]>(`/workspaces/${activeWorkspaceId}/follow-ups`),
    enabled: !isDemoMode && !!activeWorkspaceId,
  });

  const { data: apiDeals } = useQuery({
    queryKey: ['collaborations', activeWorkspaceId, isDemoMode],
    queryFn: () =>
      apiFetch<CollaborationRecord[]>(
        `/workspaces/${activeWorkspaceId}/collaborations`,
      ),
    enabled: !isDemoMode && !!activeWorkspaceId,
  });

  const { data: apiPayments } = useQuery({
    queryKey: ['payments', activeWorkspaceId, isDemoMode],
    queryFn: () =>
      apiFetch<PaymentRecord[]>(`/workspaces/${activeWorkspaceId}/payments`),
    enabled: !isDemoMode && !!activeWorkspaceId,
  });

  const reminders = isDemoMode ? demoReminders : (apiReminders ?? []);
  const followUps = isDemoMode ? demoFollowUps : (apiFollowUps ?? []);
  const deals = isDemoMode ? storeDeals : (apiDeals ?? []);
  const payments = isDemoMode ? storePayments : (apiPayments ?? []);

  const activeReminders = reminders.filter((r) => {
    const isDone = r.status === 'COMPLETED' || r.status === 'DISMISSED';
    if (doneFilter === 'OPEN') return !isDone;
    if (doneFilter === 'DONE') return isDone;
    return true;
  });
  const filteredFollowUps = followUps.filter((f) => {
    const isDone = f.status === 'COMPLETED';
    if (doneFilter === 'OPEN') return !isDone;
    if (doneFilter === 'DONE') return isDone;
    return true;
  });
  const filteredTasks = demoTasks.filter((t) => {
    if (doneFilter === 'OPEN') return !t.done;
    if (doneFilter === 'DONE') return t.done;
    return true;
  });

  const createReminderMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        title: remForm.title.trim(),
        message: remForm.message || undefined,
        scheduledAt: new Date(remForm.scheduledAt).toISOString(),
        channel: remForm.channel,
      };
      if (isDemoMode) {
        setDemoReminders((prev) => [
          {
            id: `rem-${Date.now()}`,
            ...payload,
            status: 'SCHEDULED',
            category: 'Personal',
          },
          ...prev,
        ]);
        return;
      }
      return apiFetch(`/workspaces/${activeWorkspaceId}/reminders`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
      setReminderModal(false);
      setRemForm({
        title: '',
        message: '',
        scheduledAt: new Date(Date.now() + 86400000).toISOString().slice(0, 16),
        channel: 'IN_APP',
      });
    },
  });

  const createFollowUpMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        collaborationId: fuForm.collaborationId || deals[0]?.id,
        reason: fuForm.reason.trim(),
        notes: fuForm.notes || undefined,
        scheduledAt: new Date(fuForm.scheduledAt).toISOString(),
      };
      if (isDemoMode) {
        const deal = deals.find((d) => d.id === payload.collaborationId);
        setDemoFollowUps((prev) => [
          {
            id: `fu-${Date.now()}`,
            ...payload,
            status: 'PENDING',
            collaboration: deal
              ? { title: deal.title, brand: { name: deal.brand.name } }
              : undefined,
          },
          ...prev,
        ]);
        return;
      }
      return apiFetch(`/workspaces/${activeWorkspaceId}/follow-ups`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['follow-ups'] });
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
      setFollowUpModal(false);
      setFuForm({
        collaborationId: deals[0]?.id || '',
        reason: '',
        notes: '',
        scheduledAt: new Date(Date.now() + 86400000).toISOString().slice(0, 16),
      });
    },
  });

  const reminderAction = async (
    id: string,
    action: 'complete' | 'dismiss' | 'snooze',
  ) => {
    if (isDemoMode) {
      setDemoReminders((prev) =>
        prev.map((r) => {
          if (r.id !== id) return r;
          if (action === 'complete') return { ...r, status: 'COMPLETED' };
          if (action === 'dismiss') return { ...r, status: 'DISMISSED' };
          const tomorrow = new Date(Date.now() + 86400000).toISOString();
          return { ...r, status: 'SNOOZED', snoozedUntil: tomorrow, scheduledAt: tomorrow };
        }),
      );
      return;
    }

    if (action === 'snooze') {
      await apiFetch(`/workspaces/${activeWorkspaceId}/reminders/${id}/snooze`, {
        method: 'POST',
        body: JSON.stringify({ minutes: 1440 }),
      });
    } else {
      await apiFetch(
        `/workspaces/${activeWorkspaceId}/reminders/${id}/${action}`,
        { method: 'POST' },
      );
    }
    queryClient.invalidateQueries({ queryKey: ['reminders'] });
  };

  const completeFollowUp = async (id: string) => {
    if (isDemoMode) {
      setDemoFollowUps((prev) =>
        prev.map((f) => (f.id === id ? { ...f, status: 'COMPLETED' } : f)),
      );
      return;
    }
    await apiFetch(`/workspaces/${activeWorkspaceId}/follow-ups/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'COMPLETED' }),
    });
    queryClient.invalidateQueries({ queryKey: ['follow-ups'] });
  };

  const addQuickTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    setDemoTasks((prev) => [
      {
        id: `t-${Date.now()}`,
        title: newTaskTitle.trim(),
        tag: 'Personal',
        priority: 'MEDIUM',
        done: false,
        due: 'Today',
      },
      ...prev,
    ]);
    setNewTaskTitle('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900">
            Tasks, Follow-ups & Smart Reminders
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Proactive deadline alerts, brand follow-ups, and automated reminder rules.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setFollowUpModal(true)}
          >
            <Send className="h-3.5 w-3.5 text-violet-600" />
            Follow-up
          </Button>
          <Button size="sm" onClick={() => setReminderModal(true)}>
            <Plus className="h-3.5 w-3.5" />
            New Reminder
          </Button>
        </div>
      </div>

      {/* Mobile Clean Dropdowns (Section + Status) */}
      <div className="grid grid-cols-2 gap-2.5 md:hidden">
        <select
          aria-label="Section"
          value={tab}
          onChange={(e) => setTab(e.target.value as typeof tab)}
          className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800 shadow-2xs focus:border-violet-500 focus:outline-none"
        >
          <option value="reminders">
            Reminders ({activeReminders.length})
          </option>
          <option value="followups">
            Follow-ups ({followUps.filter((f) => f.status === 'PENDING').length})
          </option>
          <option value="payments">
            Payment Timelines (
            {payments.filter((p) => p.status !== 'PAID').length})
          </option>
          <option value="tasks">
            To-Do ({demoTasks.filter((t) => !t.done).length})
          </option>
          <option value="automations">Automation Rules</option>
        </select>

        {tab !== 'automations' ? (
          <select
            aria-label="Filter status"
            value={doneFilter}
            onChange={(e) =>
              setDoneFilter(e.target.value as 'ALL' | 'OPEN' | 'DONE')
            }
            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800 shadow-2xs focus:border-violet-500 focus:outline-none"
          >
            <option value="OPEN">Status: Open</option>
            <option value="DONE">Status: ✓ Done</option>
            <option value="ALL">Status: All</option>
          </select>
        ) : (
          <div />
        )}
      </div>

      {/* Desktop Tabs + Open / Done Filter */}
      <div className="hidden md:flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              {
                id: 'reminders',
                label: `Smart Reminders (${activeReminders.length})`,
                icon: Bell,
              },
              {
                id: 'followups',
                label: `Brand Follow-ups (${followUps.filter((f) => f.status === 'PENDING').length})`,
                icon: Send,
              },
              {
                id: 'payments',
                label: `Payment Timelines (${payments.filter((p) => p.status !== 'PAID').length})`,
                icon: IndianRupee,
              },
              {
                id: 'tasks',
                label: `To-Do List (${demoTasks.filter((t) => !t.done).length})`,
                icon: CheckSquare,
              },
              { id: 'automations', label: 'Automation Rules', icon: Zap },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer',
                  tab === t.id
                    ? 'bg-violet-600 text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50',
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {tab !== 'automations' && (
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
            {(
              [
                { id: 'OPEN', label: 'Open' },
                { id: 'DONE', label: '✓ Done' },
                { id: 'ALL', label: 'All' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                onClick={() => setDoneFilter(f.id)}
                className={cn(
                  'rounded-lg px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer',
                  doneFilter === f.id
                    ? f.id === 'DONE'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900',
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* SMART REMINDERS TAB */}
      {tab === 'reminders' && (
        <div className="space-y-3">
          {activeReminders.length === 0 ? (
            <Card className="p-10 text-center">
              <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-500" />
              <p className="mt-2 text-sm font-semibold text-slate-800">
                All caught up! No pending reminders.
              </p>
            </Card>
          ) : (
            activeReminders.map((rem) => (
              <Card
                key={rem.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 hover:border-violet-200 transition"
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                    <Bell className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-bold text-slate-900 break-words">
                        {rem.title}
                      </span>
                      <Badge variant="violet">{rem.channel}</Badge>
                      {rem.status === 'SNOOZED' && (
                        <Badge variant="amber">Snoozed</Badge>
                      )}
                    </div>
                    {rem.message && (
                      <p className="mt-1 text-xs text-slate-500 leading-relaxed break-words">
                        {rem.message}
                      </p>
                    )}
                    <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                      <Clock className="h-3 w-3 shrink-0" />
                      <span>Scheduled: {formatShortDate(rem.scheduledAt)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 shrink-0 border-t border-slate-100 pt-3 sm:border-t-0 sm:pt-0">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => reminderAction(rem.id, 'snooze')}
                  >
                    <Clock className="h-3.5 w-3.5" />
                    Snooze 1d
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => reminderAction(rem.id, 'complete')}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Done
                  </Button>
                  <button
                    onClick={() => reminderAction(rem.id, 'dismiss')}
                    title="Dismiss"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {/* BRAND FOLLOW-UPS TAB */}
      {tab === 'followups' && (
        <div className="space-y-3">
          {filteredFollowUps.map((fu) => (
            <Card
              key={fu.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <Badge variant={fu.status === 'COMPLETED' ? 'emerald' : 'amber'}>
                    {fu.status}
                  </Badge>
                  {(fu.brandName || fu.collaboration) && (
                    <span className="text-xs font-bold text-violet-700">
                      {fu.brandName || fu.collaboration?.brand.name} ·{' '}
                      {fu.collaborationTitle || fu.collaboration?.title}
                    </span>
                  )}
                </div>
                <div className="mt-1.5 text-sm font-bold text-slate-900">
                  {fu.reason}
                </div>
                {fu.notes && (
                  <p className="mt-0.5 text-xs text-slate-500">{fu.notes}</p>
                )}
                <div className="mt-1.5 text-[11px] text-slate-400">
                  Follow-up date: {formatShortDate(fu.scheduledAt)}
                </div>
              </div>
              {fu.status !== 'COMPLETED' && (
                <Button size="sm" onClick={() => completeFollowUp(fu.id)}>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Mark Sent
                </Button>
              )}
            </Card>
          ))}
        </div>
      )}

      {/* PAYMENT TIMELINES TAB */}
      {tab === 'payments' && (
        <div className="space-y-3">
          {[...payments]
            .sort((a, b) => {
              const da = a.dueDate ? new Date(a.dueDate).getTime() : Infinity;
              const db = b.dueDate ? new Date(b.dueDate).getTime() : Infinity;
              return da - db;
            })
            .map((p) => {
              const net = Math.max(
                0,
                Number(p.totalAmount) - Number(p.tdsAmount || 0),
              );
              const rec = p.transactions.reduce(
                (s, t) => s + Number(t.amount),
                0,
              );
              const balance = Math.max(0, net - rec);
              const daysDiff = p.dueDate
                ? Math.ceil(
                    (new Date(p.dueDate).getTime() - Date.now()) / 86400000,
                  )
                : null;
              const isOverdue = balance > 0 && daysDiff !== null && daysDiff < 0;

              return (
                <Card
                  key={p.id}
                  className={cn(
                    'p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4',
                    isOverdue && 'border-rose-200 bg-rose-50/20',
                  )}
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-violet-700">
                        {p.brandName || p.collaboration?.brand.name || 'Brand'}
                      </span>
                      {p.paymentTermsDay ? (
                        <Badge variant="slate">Net-{p.paymentTermsDay}</Badge>
                      ) : null}
                      {balance === 0 ? (
                        <Badge variant="emerald">Paid in Full</Badge>
                      ) : daysDiff !== null ? (
                        <Badge variant={isOverdue ? 'rose' : 'amber'}>
                          {isOverdue
                            ? `${Math.abs(daysDiff)} days overdue`
                            : daysDiff === 0
                              ? 'Due today'
                              : `Due in ${daysDiff} days`}
                        </Badge>
                      ) : null}
                    </div>
                    <div className="mt-1 text-sm font-bold text-slate-900">
                      {p.collaborationTitle || p.collaboration?.title || 'Campaign Payment'}
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      Due: <strong>{formatShortDate(p.dueDate)}</strong> · Received{' '}
                      {formatINR(rec)} of {formatINR(net)} net
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <div className="text-[10px] uppercase text-slate-400 font-semibold">
                        {balance > 0 ? 'Balance' : 'Settled'}
                      </div>
                      <div className="font-display text-base font-extrabold text-slate-900">
                        {formatINR(balance > 0 ? balance : rec)}
                      </div>
                    </div>
                    {balance > 0 && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setFuForm((f) => ({
                            ...f,
                            collaborationId: p.collaborationId,
                            reason: `Follow up on ${formatINR(balance)} payout`,
                          }));
                          setFollowUpModal(true);
                        }}
                      >
                        <Send className="h-3.5 w-3.5 text-violet-600" />
                        Follow Up
                      </Button>
                    )}
                  </div>
                </Card>
              );
            })}
        </div>
      )}

      {/* PERSONAL TO-DO LIST TAB */}
      {tab === 'tasks' && (
        <Card className="p-5 space-y-4">
          <form onSubmit={addQuickTask} className="flex gap-2">
            <input
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="Enter a task (e.g. Edit reels, Update Media Kit, Reply to emails)"
              className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-violet-500 focus:outline-none"
            />
            <Button type="submit">Add Task</Button>
          </form>

          <div className="space-y-2">
            {filteredTasks.map((t) => (
              <button
                key={t.id}
                onClick={() =>
                  setDemoTasks((prev) =>
                    prev.map((x) =>
                      x.id === t.id ? { ...x, done: !x.done } : x,
                    ),
                  )
                }
                className="flex w-full items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3 text-left hover:bg-slate-100 transition cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  {t.done ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  ) : (
                    <Circle className="h-4 w-4 text-slate-400" />
                  )}
                  <span
                    className={cn(
                      'text-sm font-medium',
                      t.done ? 'line-through text-slate-400' : 'text-slate-900',
                    )}
                  >
                    {t.title}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="slate">{t.tag}</Badge>
                  <span className="text-xs text-slate-500">{t.due}</span>
                </div>
              </button>
            ))}
          </div>
        </Card>
      )}

      {/* AUTOMATION RULES TAB */}
      {tab === 'automations' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {rules.map((rule) => (
            <Card key={rule.id} className="p-5 flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <Zap className="h-4 w-4 text-violet-600" />
                  <span className="text-xs font-bold uppercase tracking-wider text-violet-700">
                    Automated Workflow
                  </span>
                </div>
                <div className="mt-2 text-sm font-bold text-slate-900">
                  When: {rule.trigger}
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  Then: {rule.action}
                </div>
              </div>
              <button
                onClick={() =>
                  setRules((prev) =>
                    prev.map((r) =>
                      r.id === rule.id ? { ...r, enabled: !r.enabled } : r,
                    ),
                  )
                }
                className={cn(
                  'h-6 w-11 shrink-0 rounded-full p-0.5 transition cursor-pointer',
                  rule.enabled ? 'bg-violet-600' : 'bg-slate-200',
                )}
              >
                <div
                  className={cn(
                    'h-5 w-5 rounded-full bg-white shadow transition-transform',
                    rule.enabled ? 'translate-x-5' : 'translate-x-0',
                  )}
                />
              </button>
            </Card>
          ))}
        </div>
      )}

      {/* New Reminder Modal */}
      <Modal
        open={reminderModal}
        onClose={() => setReminderModal(false)}
        title="Create Smart Reminder"
        subtitle="Never miss a shoot, submission, payment, or contract expiry."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createReminderMutation.mutate();
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Reminder Title *
            </label>
            <input
              required
              value={remForm.title}
              onChange={(e) => setRemForm({ ...remForm, title: e.target.value })}
              placeholder="Enter reminder title"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Details
            </label>
            <textarea
              rows={2}
              value={remForm.message}
              onChange={(e) =>
                setRemForm({ ...remForm, message: e.target.value })
              }
              placeholder="Enter optional notes or checklist"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Remind At *
              </label>
              <input
                type="datetime-local"
                required
                value={remForm.scheduledAt}
                onChange={(e) =>
                  setRemForm({ ...remForm, scheduledAt: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Channel
              </label>
              <select
                value={remForm.channel}
                onChange={(e) =>
                  setRemForm({
                    ...remForm,
                    channel: e.target.value as ReminderRecord['channel'],
                  })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="IN_APP">In-App</option>
                <option value="PUSH">Browser Push</option>
                <option value="EMAIL">Email</option>
                <option value="CALENDAR">Google Calendar</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setReminderModal(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Schedule Reminder</Button>
          </div>
        </form>
      </Modal>

      {/* Schedule Follow-up Modal */}
      <Modal
        open={followUpModal}
        onClose={() => setFollowUpModal(false)}
        title="Schedule Brand Follow-up"
        subtitle="Automatically creates a smart reminder so no brand thread goes cold."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createFollowUpMutation.mutate();
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Campaign / Brand Deal
            </label>
            <select
              value={fuForm.collaborationId}
              onChange={(e) =>
                setFuForm({ ...fuForm, collaborationId: e.target.value })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            >
              {deals.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.brand.name} — {d.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Follow-up Reason *
            </label>
            <input
              required
              value={fuForm.reason}
              onChange={(e) => setFuForm({ ...fuForm, reason: e.target.value })}
              placeholder="Enter follow-up reason (e.g. Draft approval or payment update)"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Follow-up Date & Time *
            </label>
            <input
              type="datetime-local"
              required
              value={fuForm.scheduledAt}
              onChange={(e) =>
                setFuForm({ ...fuForm, scheduledAt: e.target.value })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setFollowUpModal(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Schedule Follow-up</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
