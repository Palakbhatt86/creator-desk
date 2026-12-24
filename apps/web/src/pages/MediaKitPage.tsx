import React, { useState } from 'react';
import {
  Printer,
  Copy,
  Check,
  Instagram,
  Youtube,
  Mail,
  Sparkles,
  Plus,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { formatINR } from '@/lib/utils';
import { Badge, Button, Card } from '@/components/ui/primitives';

export function MediaKitPage() {
  const { user } = useAuthStore();
  const [copied, setCopied] = useState(false);

  const [profile, setProfile] = useState({
    displayName: user?.name || 'Palak',
    handle: '@palak.creates',
    tagline: 'Beauty, Skincare & Relatable Lifestyle Creator · Mumbai / India',
    bio: 'Creating high-retention beauty demos, honest de-influencing reels, and viral desi lip combo series for Gen-Z & millennial Indian women.',
    email: user?.email || 'collabs@palakcreates.in',
    instagramFollowers: '128K',
    youtubeSubscribers: '42K',
    avgViews: '162K',
    engagementRate: '8.4%',
    audienceSplit: '86% Female · Age 18–30 · Top Cities: Mumbai, Delhi, Bengaluru',
    pastBrands: ['Nykaa', 'Dot & Key', 'Minimalist', 'Plum Goodness', 'Rare Beauty', 'Westside'],
  });

  const [rates, setRates] = useState([
    { id: 'r1', service: '1x Dedicated Instagram Reel (45–60s)', price: 32000 },
    { id: 'r2', service: '1x Instagram Reel + 3 Stories Bundle', price: 40000 },
    { id: 'r3', service: '1x YouTube Shorts Integration', price: 24000 },
    { id: 'r4', service: 'UGC Video Package (2x Raw Vertical Ads)', price: 22000 },
    { id: 'r5', service: '30-Day Paid Ad Usage / Whitelisting', price: 12000 },
  ]);

  const [newService, setNewService] = useState('');
  const [newPrice, setNewPrice] = useState('');

  const addRate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newService.trim() || !newPrice) return;
    setRates((prev) => [
      ...prev,
      { id: `r-${Date.now()}`, service: newService.trim(), price: Number(newPrice) },
    ]);
    setNewService('');
    setNewPrice('');
  };

  const copyShareUrl = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900">
            Media Kit & Rate Card
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Customize your brand-ready creator profile and export a one-click PDF media kit.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="secondary" onClick={copyShareUrl}>
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Link Copied' : 'Copy Share Link'}
          </Button>
          <Button size="sm" onClick={() => window.print()}>
            <Printer className="h-3.5 w-3.5" />
            Export PDF Media Kit
          </Button>
        </div>
      </div>

      {/* Live Brand-Ready Media Kit Card */}
      <Card className="overflow-hidden border-violet-200/80">
        {/* Banner */}
        <div className="bg-gradient-to-r from-[#111118] via-violet-950 to-indigo-950 p-8 text-white">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-400 to-fuchsia-400 font-display text-2xl font-extrabold text-white shadow-xl">
                {profile.displayName.charAt(0).toUpperCase()}
              </div>
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-violet-200 mb-1.5">
                  <Sparkles className="h-3 w-3" />
                  Official Creator Media Kit
                </div>
                <h2 className="font-display text-2xl font-extrabold tracking-tight">
                  {profile.displayName}{' '}
                  <span className="text-violet-300 font-semibold text-base">
                    {profile.handle}
                  </span>
                </h2>
                <p className="text-xs text-slate-300 mt-0.5">{profile.tagline}</p>
              </div>
            </div>

            <div className="flex flex-col gap-1.5 text-xs text-slate-200">
              <span className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-violet-300" />
                {profile.email}
              </span>
              <span className="flex items-center gap-2">
                <Instagram className="h-3.5 w-3.5 text-pink-300" />
                {profile.instagramFollowers} Instagram
              </span>
              <span className="flex items-center gap-2">
                <Youtube className="h-3.5 w-3.5 text-rose-300" />
                {profile.youtubeSubscribers} YouTube
              </span>
            </div>
          </div>

          {/* Stats Strip */}
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Instagram', value: profile.instagramFollowers },
              { label: 'YouTube', value: profile.youtubeSubscribers },
              { label: 'Avg Reel Views', value: profile.avgViews },
              { label: 'Engagement Rate', value: profile.engagementRate },
            ].map((s) => (
              <div
                key={s.label}
                className="rounded-xl border border-white/10 bg-white/[0.06] px-4 py-3"
              >
                <div className="text-[11px] text-slate-300">{s.label}</div>
                <div className="mt-1 font-display text-xl font-extrabold text-white">
                  {s.value}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="p-8 grid grid-cols-1 gap-8 lg:grid-cols-12 bg-white">
          <div className="lg:col-span-6 space-y-6">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                About Me
              </h3>
              <textarea
                rows={3}
                value={profile.bio}
                onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                className="w-full rounded-xl border border-slate-200 p-3 text-sm text-slate-700 leading-relaxed focus:border-violet-500 focus:outline-none"
              />
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Audience Demographics
              </h3>
              <input
                value={profile.audienceSplit}
                onChange={(e) =>
                  setProfile({ ...profile, audienceSplit: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700"
              />
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Previous Brand Collaborations
              </h3>
              <div className="flex flex-wrap gap-2">
                {profile.pastBrands.map((b) => (
                  <Badge key={b} variant="violet" className="px-3 py-1 text-xs">
                    {b}
                  </Badge>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Services & Rate Card (INR)
            </h3>
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden">
              {rates.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between px-4 py-3 text-sm bg-white"
                >
                  <span className="font-medium text-slate-800">{r.service}</span>
                  <span className="font-display font-extrabold text-violet-700">
                    {formatINR(r.price)}
                  </span>
                </div>
              ))}
            </div>

            <form onSubmit={addRate} className="flex gap-2 pt-1">
              <input
                value={newService}
                onChange={(e) => setNewService(e.target.value)}
                placeholder="Enter service or deliverable"
                className="flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs"
              />
              <input
                type="number"
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                placeholder="Enter price"
                className="w-28 rounded-xl border border-slate-200 px-3 py-1.5 text-xs"
              />
              <Button size="sm" type="submit">
                <Plus className="h-3.5 w-3.5" />
                Add
              </Button>
            </form>
          </div>
        </div>
      </Card>
    </div>
  );
}
