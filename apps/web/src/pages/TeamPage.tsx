import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  UserPlus,
  ShieldCheck,
  Mail,
  Trash2,
  Copy,
  Check,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { apiFetch } from '@/lib/api';
import { Badge, Button, Card, Modal } from '@/components/ui/primitives';

interface MemberItem {
  id: string;
  name: string;
  email: string;
  role: 'OWNER' | 'ADMIN' | 'MANAGER' | 'EDITOR' | 'FINANCE' | 'VIEWER';
  status: 'ACTIVE' | 'INVITED';
}

const ROLE_INFO: Record<
  MemberItem['role'],
  { label: string; desc: string; variant: 'violet' | 'emerald' | 'sky' | 'amber' | 'slate' }
> = {
  OWNER: {
    label: 'Owner',
    desc: 'Full control over workspace, billing & team',
    variant: 'violet',
  },
  ADMIN: {
    label: 'Admin',
    desc: 'Manage team members, settings & all modules',
    variant: 'violet',
  },
  MANAGER: {
    label: 'Manager',
    desc: 'Manage brands, deals, negotiations & content',
    variant: 'sky',
  },
  EDITOR: {
    label: 'Editor',
    desc: 'Work on assigned reels, scripts & files',
    variant: 'emerald',
  },
  FINANCE: {
    label: 'Finance',
    desc: 'Access payments, invoices & tax records only',
    variant: 'amber',
  },
  VIEWER: {
    label: 'Viewer',
    desc: 'Read-only access to calendar & reports',
    variant: 'slate',
  },
};

export function TeamPage() {
  const { user, activeWorkspaceId, isDemoMode } = useAuthStore();

  const [demoMembers, setDemoMembers] = useState<MemberItem[]>([
    {
      id: 'm-1',
      name: user?.name || 'Palak',
      email: user?.email || 'palak@creatordesk.app',
      role: 'OWNER',
      status: 'ACTIVE',
    },
    {
      id: 'm-2',
      name: 'Rhea Kapoor',
      email: 'rhea@talentdesk.in',
      role: 'MANAGER',
      status: 'ACTIVE',
    },
    {
      id: 'm-3',
      name: 'Aarav Mehta',
      email: 'aarav.edits@gmail.com',
      role: 'EDITOR',
      status: 'ACTIVE',
    },
  ]);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<MemberItem['role']>('EDITOR');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const { data: wsDetails } = useQuery({
    queryKey: ['workspace-detail', activeWorkspaceId, isDemoMode],
    queryFn: () =>
      apiFetch<{
        members?: {
          id: string;
          role: MemberItem['role'];
          user: { name: string; email: string };
        }[];
      }>(`/workspaces/${activeWorkspaceId}`),
    enabled: !isDemoMode && !!activeWorkspaceId,
  });

  const members: MemberItem[] = isDemoMode
    ? demoMembers
    : (wsDetails?.members || []).map((m) => ({
        id: m.id,
        name: m.user.name,
        email: m.user.email,
        role: m.role,
        status: 'ACTIVE',
      }));

  const sendInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setDemoMembers((prev) => [
      ...prev,
      {
        id: `inv-${Date.now()}`,
        name: inviteEmail.split('@')[0],
        email: inviteEmail.trim(),
        role: inviteRole,
        status: 'INVITED',
      },
    ]);
    setInviteEmail('');
    setInviteOpen(false);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900">
            Team & Permissions
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Invite your manager, video editor, or accountant — everyone only sees what they need.
          </p>
        </div>
        <Button size="sm" onClick={() => setInviteOpen(true)}>
          <UserPlus className="h-4 w-4" />
          Invite Member
        </Button>
      </div>

      {/* Members List */}
      <Card className="divide-y divide-slate-100 overflow-hidden">
        {members.map((m) => {
          const role = ROLE_INFO[m.role];
          return (
            <div
              key={m.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet-100 font-display text-sm font-bold text-violet-700">
                  {m.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">
                      {m.name}
                    </span>
                    {m.status === 'INVITED' && (
                      <Badge variant="amber">Invite Pending</Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <Mail className="h-3 w-3" />
                    {m.email}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                {m.role === 'OWNER' ? (
                  <Badge variant="violet">Owner</Badge>
                ) : (
                  <select
                    value={m.role}
                    onChange={(e) =>
                      setDemoMembers((prev) =>
                        prev.map((x) =>
                          x.id === m.id
                            ? {
                                ...x,
                                role: e.target.value as MemberItem['role'],
                              }
                            : x,
                        ),
                      )
                    }
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700"
                  >
                    {(['ADMIN', 'MANAGER', 'EDITOR', 'FINANCE', 'VIEWER'] as const).map(
                      (r) => (
                        <option key={r} value={r}>
                          {ROLE_INFO[r].label}
                        </option>
                      ),
                    )}
                  </select>
                )}

                {m.status === 'INVITED' && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      navigator.clipboard.writeText(
                        `${window.location.origin}/login?invite=${m.id}`,
                      );
                      setCopiedId(m.id);
                      setTimeout(() => setCopiedId(null), 1800);
                    }}
                  >
                    {copiedId === m.id ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedId === m.id ? 'Copied' : 'Copy Link'}
                  </Button>
                )}

                {m.role !== 'OWNER' && (
                  <button
                    onClick={() =>
                      setDemoMembers((prev) => prev.filter((x) => x.id !== m.id))
                    }
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </Card>

      {/* Simple Role Guide */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <ShieldCheck className="h-4 w-4 text-violet-600" />
          <h2 className="font-display text-sm font-bold text-slate-800">
            What each role can access
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {Object.entries(ROLE_INFO).map(([key, info]) => (
            <Card key={key} className="p-4">
              <Badge variant={info.variant}>{info.label}</Badge>
              <p className="mt-2 text-xs text-slate-600">{info.desc}</p>
            </Card>
          ))}
        </div>
      </div>

      {/* Invite Modal */}
      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Invite Team Member"
        subtitle="Send an invite link to your manager, editor, or finance partner."
        maxWidth="max-w-md"
      >
        <form onSubmit={sendInvite} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Email Address *
            </label>
            <input
              type="email"
              required
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="Enter team member email address"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Role
            </label>
            <select
              value={inviteRole}
              onChange={(e) =>
                setInviteRole(e.target.value as MemberItem['role'])
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
            >
              {(['ADMIN', 'MANAGER', 'EDITOR', 'FINANCE', 'VIEWER'] as const).map(
                (r) => (
                  <option key={r} value={r}>
                    {ROLE_INFO[r].label} — {ROLE_INFO[r].desc}
                  </option>
                ),
              )}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setInviteOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Send Invite</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
