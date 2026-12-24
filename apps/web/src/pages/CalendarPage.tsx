import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useWorkspaceDataStore } from '@/store/workspaceDataStore';
import { apiFetch } from '@/lib/api';
import { cn } from '@/lib/utils';
import { Badge, Button, Card } from '@/components/ui/primitives';
import {
  DEMO_CONTENT,
  DEMO_DASHBOARD,
  type ContentItemRecord,
} from '@/data/demoData';

interface CalendarEvent {
  id: string;
  title: string;
  date: Date;
  kind: 'content' | 'deliverable' | 'task';
  color: string;
  meta: string;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function CalendarPage() {
  const navigate = useNavigate();
  const { activeWorkspaceId, isDemoMode } = useAuthStore();

  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [filter, setFilter] = useState<'all' | 'content' | 'deliverable'>('all');

  const { contentItems: storeContents, collaborations: storeDeals } =
    useWorkspaceDataStore();

  const { data: calData } = useQuery({
    queryKey: ['calendar', activeWorkspaceId, isDemoMode, storeContents.length, storeDeals.length],
    queryFn: async () => {
      if (isDemoMode || !activeWorkspaceId) {
        return {
          contents: storeContents,
          deliverables: storeDeals.flatMap((c) =>
            c.deliverables.map((d) => ({
              ...d,
              brandName: c.brand.name,
            })),
          ),
          tasks: [],
        };
      }
      return apiFetch<{
        contents: ContentItemRecord[];
        deliverables: any[];
        tasks: any[];
      }>(`/workspaces/${activeWorkspaceId}/content/calendar`);
    },
  });

  const events: CalendarEvent[] = useMemo(() => {
    const list: CalendarEvent[] = [];
    for (const c of calData?.contents ?? []) {
      const dt = c.scheduledAt || c.publishedAt;
      if (!dt) continue;
      list.push({
        id: `c-${c.id}`,
        title: c.title,
        date: new Date(dt),
        kind: 'content',
        color: c.series?.color || '#7C3AED',
        meta: `${c.platform} · ${c.status}`,
      });
    }
    for (const d of calData?.deliverables ?? []) {
      const dt = d.publishDeadline || d.submissionDeadline;
      if (!dt) continue;
      list.push({
        id: `d-${d.id}`,
        title: `${d.brandName || d.collaboration?.brand?.name || 'Brand'}: ${d.title}`,
        date: new Date(dt),
        kind: 'deliverable',
        color: '#F59E0B',
        meta: `Brand Deliverable`,
      });
    }
    return list.filter((e) => filter === 'all' || e.kind === filter);
  }, [calData, filter]);

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: (Date | null)[] = [];
  for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
  while (cells.length % 7 !== 0) cells.push(null);

  const todayKey = new Date().toDateString();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900">
            Content & Campaign Calendar
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Unified schedule across reels, YouTube videos, series, and brand deliverables.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'content', label: 'Content' },
                { id: 'deliverable', label: 'Brand Deadlines' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                className={cn(
                  'rounded-lg px-3 py-1 text-xs font-semibold transition cursor-pointer',
                  filter === f.id
                    ? 'bg-violet-600 text-white'
                    : 'text-slate-600 hover:text-slate-900',
                )}
              >
                {f.label}
              </button>
            ))}
          </div>

          <Button size="sm" onClick={() => navigate('/content?new=1')}>
            <Plus className="h-3.5 w-3.5" />
            Schedule Post
          </Button>
        </div>
      </div>

      <Card className="overflow-hidden">
        {/* Month Toolbar */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-3">
            <h2 className="font-display text-lg font-bold text-slate-900">
              {currentMonth.toLocaleDateString('en-IN', {
                month: 'long',
                year: 'numeric',
              })}
            </h2>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                const now = new Date();
                setCurrentMonth(new Date(now.getFullYear(), now.getMonth(), 1));
              }}
            >
              Today
            </Button>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setCurrentMonth(new Date(year, month - 1, 1))}
              className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-50 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4 text-slate-600" />
            </button>
            <button
              onClick={() => setCurrentMonth(new Date(year, month + 1, 1))}
              className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-50 cursor-pointer"
            >
              <ChevronRight className="h-4 w-4 text-slate-600" />
            </button>
          </div>
        </div>

        {/* Horizontally scrollable on tiny mobile screens so cells never squish */}
        <div className="overflow-x-auto">
          <div className="min-w-[640px]">
            {/* Weekday Headers */}
            <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50/80 text-center text-xs font-semibold text-slate-500">
              {WEEKDAYS.map((day) => (
                <div key={day} className="py-2.5">
                  {day}
                </div>
              ))}
            </div>

            {/* Calendar Grid */}
            <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
              {cells.map((date, idx) => {
                if (!date) {
                  return <div key={`empty-${idx}`} className="min-h-24 sm:min-h-28 bg-slate-50/40" />;
                }
                const key = date.toDateString();
                const isToday = key === todayKey;
                const dayEvents = events.filter(
                  (e) => e.date.toDateString() === key,
                );
                return (
                  <div
                    key={key}
                    className={cn(
                      'min-h-24 sm:min-h-28 p-2 transition hover:bg-violet-50/30',
                      isToday && 'bg-violet-50/40',
                    )}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span
                        className={cn(
                          'inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold',
                          isToday
                            ? 'bg-violet-600 text-white'
                            : 'text-slate-700',
                        )}
                      >
                        {date.getDate()}
                      </span>
                      {dayEvents.length > 0 && (
                        <span className="text-[10px] font-medium text-slate-400">
                          {dayEvents.length}
                        </span>
                      )}
                    </div>

                    <div className="space-y-1">
                      {dayEvents.map((ev) => (
                        <div
                          key={ev.id}
                          onClick={() =>
                            navigate(
                              ev.kind === 'content'
                                ? '/content'
                                : '/collaborations',
                            )
                          }
                          className="truncate rounded-md px-1.5 py-1 text-[11px] font-medium text-white shadow-2xs cursor-pointer hover:opacity-90"
                          style={{ backgroundColor: ev.color }}
                          title={`${ev.title} (${ev.meta})`}
                        >
                          {ev.title}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </Card>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-violet-600" />
          Scheduled Content / Series
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
          Brand Deliverable Deadlines
        </span>
        <Badge variant="slate">Synced with Content Studio</Badge>
      </div>
    </div>
  );
}
