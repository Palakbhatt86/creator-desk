import React, { useState } from 'react';
import {
  Instagram,
  Youtube,
  Globe,
  Plus,
  ExternalLink,
  Trash2,
  Users,
} from 'lucide-react';
import { Badge, Button, Card, Modal } from '@/components/ui/primitives';

interface SocialAccountItem {
  id: string;
  platform: 'INSTAGRAM' | 'YOUTUBE' | 'TIKTOK' | 'LINKEDIN';
  username: string;
  niche: string;
  followers: number;
  avgViews: number;
  profileUrl: string;
}

const INITIAL_ACCOUNTS: SocialAccountItem[] = [
  {
    id: 'sa-1',
    platform: 'INSTAGRAM',
    username: '@palak.creates',
    niche: 'Beauty, Skincare & Lifestyle',
    followers: 128400,
    avgViews: 162000,
    profileUrl: 'https://instagram.com',
  },
  {
    id: 'sa-2',
    platform: 'YOUTUBE',
    username: 'Palak Vlogs & Shorts',
    niche: 'GRWM, De-influencing & Yapping',
    followers: 42100,
    avgViews: 58000,
    profileUrl: 'https://youtube.com',
  },
  {
    id: 'sa-3',
    platform: 'INSTAGRAM',
    username: '@palak.ugcstudio',
    niche: 'UGC Portfolio & Skincare Demos',
    followers: 8900,
    avgViews: 19400,
    profileUrl: 'https://instagram.com',
  },
];

export function SocialAccountsPage() {
  const [accounts, setAccounts] = useState(INITIAL_ACCOUNTS);
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({
    platform: 'INSTAGRAM' as SocialAccountItem['platform'],
    username: '',
    niche: '',
    followers: '',
    avgViews: '',
    profileUrl: '',
  });

  const totalFollowers = accounts.reduce((s, a) => s + a.followers, 0);

  const addAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.username.trim()) return;
    setAccounts((prev) => [
      ...prev,
      {
        id: `sa-${Date.now()}`,
        platform: form.platform,
        username: form.username.trim(),
        niche: form.niche || 'Creator',
        followers: Number(form.followers) || 0,
        avgViews: Number(form.avgViews) || 0,
        profileUrl: form.profileUrl || 'https://instagram.com',
      },
    ]);
    setForm({
      platform: 'INSTAGRAM',
      username: '',
      niche: '',
      followers: '',
      avgViews: '',
      profileUrl: '',
    });
    setAddOpen(false);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900">
            Social Accounts
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Track all your Instagram, YouTube, and UGC accounts in one place ·{' '}
            <strong className="text-slate-800">
              {totalFollowers.toLocaleString()}
            </strong>{' '}
            total audience
          </p>
        </div>
        <Button size="sm" onClick={() => setAddOpen(true)}>
          <Plus className="h-4 w-4" />
          Add Account
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {accounts.map((acc) => {
          const Icon =
            acc.platform === 'INSTAGRAM'
              ? Instagram
              : acc.platform === 'YOUTUBE'
                ? Youtube
                : Globe;
          const accent =
            acc.platform === 'INSTAGRAM'
              ? 'bg-pink-50 text-pink-600'
              : acc.platform === 'YOUTUBE'
                ? 'bg-rose-50 text-rose-600'
                : 'bg-sky-50 text-sky-600';

          return (
            <Card key={acc.id} className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-2xl ${accent}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <Badge variant="slate">{acc.platform}</Badge>
                    <h3 className="mt-1 font-display text-base font-bold text-slate-900">
                      {acc.username}
                    </h3>
                    <p className="text-xs text-slate-500">{acc.niche}</p>
                  </div>
                </div>
                <button
                  onClick={() =>
                    setAccounts((prev) => prev.filter((a) => a.id !== acc.id))
                  }
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3">
                <div>
                  <div className="text-[11px] text-slate-500 flex items-center gap-1">
                    <Users className="h-3 w-3" /> Followers
                  </div>
                  <div className="mt-0.5 font-display text-lg font-extrabold text-slate-900">
                    {acc.followers.toLocaleString()}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">Avg Views</div>
                  <div className="mt-0.5 font-display text-lg font-extrabold text-violet-700">
                    {acc.avgViews.toLocaleString()}
                  </div>
                </div>
              </div>

              <a
                href={acc.profileUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-600 hover:underline"
              >
                Open Profile <ExternalLink className="h-3 w-3" />
              </a>
            </Card>
          );
        })}
      </div>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Social Account"
        maxWidth="max-w-md"
      >
        <form onSubmit={addAccount} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Platform
              </label>
              <select
                value={form.platform}
                onChange={(e) =>
                  setForm({
                    ...form,
                    platform: e.target.value as SocialAccountItem['platform'],
                  })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="INSTAGRAM">Instagram</option>
                <option value="YOUTUBE">YouTube</option>
                <option value="TIKTOK">TikTok</option>
                <option value="LINKEDIN">LinkedIn</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Handle / Channel *
              </label>
              <input
                required
                value={form.username}
                onChange={(e) =>
                  setForm({ ...form, username: e.target.value })
                }
                placeholder="Enter username or handle"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Niche
            </label>
            <input
              value={form.niche}
              onChange={(e) => setForm({ ...form, niche: e.target.value })}
              placeholder="Enter your niche (e.g. Beauty, Fashion, Lifestyle)"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Followers
              </label>
              <input
                type="number"
                value={form.followers}
                onChange={(e) =>
                  setForm({ ...form, followers: e.target.value })
                }
                placeholder="Enter follower count"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Avg Views
              </label>
              <input
                type="number"
                value={form.avgViews}
                onChange={(e) => setForm({ ...form, avgViews: e.target.value })}
                placeholder="Enter average views"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setAddOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Add Account</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
