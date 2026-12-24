import React, { useState } from 'react';
import {
  Mail,
  Calendar,
  Instagram,
  HardDrive,
  MessageCircle,
  CheckCircle2,
  RefreshCw,
  Plug,
} from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/primitives';

interface IntegrationItem {
  id: string;
  name: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
  connected: boolean;
  account?: string;
  lastSynced?: string;
  scopes: string[];
  note: string;
}

const INITIAL_INTEGRATIONS: IntegrationItem[] = [
  {
    id: 'gmail',
    name: 'Gmail',
    desc: 'Sync brand email threads, link conversations to deals, and create approved follow-up drafts.',
    icon: Mail,
    accent: 'bg-rose-50 text-rose-600',
    connected: true,
    account: 'collabs@palakcreates.in',
    lastSynced: '2 mins ago',
    scopes: ['Read brand threads', 'Create drafts (never auto-sends)'],
    note: 'Uses Google OAuth 2.0 + Gmail API Pub/Sub.',
  },
  {
    id: 'gcal',
    name: 'Google Calendar',
    desc: 'Automatically push campaign deadlines, shoot days, and scheduled posts to your calendar.',
    icon: Calendar,
    accent: 'bg-sky-50 text-sky-600',
    connected: true,
    account: 'palak@creatordesk.app',
    lastSynced: '5 mins ago',
    scopes: ['Create & update deadline events', 'Two-way sync'],
    note: 'Prevents duplicates via mapped Google Calendar event IDs.',
  },
  {
    id: 'instagram',
    name: 'Instagram Professional',
    desc: 'Connect your Instagram Creator/Business account for follower stats, reel reach, and insights.',
    icon: Instagram,
    accent: 'bg-pink-50 text-pink-600',
    connected: false,
    scopes: ['Profile metrics', 'Published reel insights'],
    note: 'Requires an eligible Instagram Professional (Creator or Business) account.',
  },
  {
    id: 'gdrive',
    name: 'Google Drive',
    desc: 'Attach brand briefs, contracts, invoices, and raw video folders directly to your deals.',
    icon: HardDrive,
    accent: 'bg-amber-50 text-amber-600',
    connected: false,
    scopes: ['Per-file access (drive.file)', 'Auto-create campaign folders'],
    note: 'Uses narrowest drive.file OAuth scope for privacy.',
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp Business',
    desc: 'Receive morning summaries, overdue payment nudges, and deadline reminders on WhatsApp.',
    icon: MessageCircle,
    accent: 'bg-emerald-50 text-emerald-600',
    connected: false,
    scopes: ['Approved reminder templates', 'Daily digest alerts'],
    note: 'Powered by the official WhatsApp Business Cloud API.',
  },
];

export function IntegrationsPage() {
  const [items, setItems] = useState(INITIAL_INTEGRATIONS);
  const [syncingId, setSyncingId] = useState<string | null>(null);

  const toggleConnect = (id: string) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        if (item.connected) {
          return {
            ...item,
            connected: false,
            account: undefined,
            lastSynced: undefined,
          };
        }
        return {
          ...item,
          connected: true,
          account: 'Connected Workspace Account',
          lastSynced: 'Just now',
        };
      }),
    );
  };

  const syncNow = (id: string) => {
    setSyncingId(id);
    setTimeout(() => {
      setItems((prev) =>
        prev.map((it) =>
          it.id === id ? { ...it, lastSynced: 'Just now' } : it,
        ),
      );
      setSyncingId(null);
    }, 600);
  };

  const connectedCount = items.filter((i) => i.connected).length;

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900">
            Integrations
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Connect your favorite tools so emails, deadlines, and files stay in sync automatically.
          </p>
        </div>
        <Badge variant="violet">
          <Plug className="h-3 w-3" />
          {connectedCount} of {items.length} Connected
        </Badge>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.id} className="p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${item.accent}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-base font-bold text-slate-900">
                        {item.name}
                      </h2>
                      {item.connected ? (
                        <Badge variant="emerald">
                          <CheckCircle2 className="h-3 w-3" />
                          Connected
                        </Badge>
                      ) : (
                        <Badge variant="slate">Not Connected</Badge>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-600 max-w-xl">
                      {item.desc}
                    </p>
                    {item.connected && (
                      <div className="mt-2 text-[11px] text-slate-500">
                        Account:{' '}
                        <strong className="text-slate-700">{item.account}</strong>{' '}
                        · Last synced: <strong>{item.lastSynced}</strong>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {item.connected && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => syncNow(item.id)}
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${syncingId === item.id ? 'animate-spin' : ''}`}
                      />
                      Sync
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant={item.connected ? 'secondary' : 'primary'}
                    onClick={() => toggleConnect(item.id)}
                  >
                    {item.connected ? 'Disconnect' : 'Connect'}
                  </Button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-[11px] text-slate-500">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-slate-700">Permissions:</span>
                  {item.scopes.map((s) => (
                    <span
                      key={s}
                      className="rounded-md bg-white border border-slate-200/80 px-2 py-0.5 text-slate-600"
                    >
                      {s}
                    </span>
                  ))}
                </div>
                <span>{item.note}</span>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
