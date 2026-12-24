import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  LayoutGrid,
  List,
  Calendar,
  Trash2,
  ArrowRight,
  Sparkles,
  Music,
  ExternalLink,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useWorkspaceDataStore } from '@/store/workspaceDataStore';
import { apiFetch } from '@/lib/api';
import { cn, formatShortDate } from '@/lib/utils';
import { Badge, Button, Card, Modal } from '@/components/ui/primitives';
import {
  DEMO_CONTENT,
  DEMO_SERIES,
  type ContentItemRecord,
  type ContentSeriesRecord,
} from '@/data/demoData';

// 4 clean, zero-scroll columns
const SIMPLE_COLUMNS: {
  id: string;
  label: string;
  dot: string;
  statuses: ContentItemRecord['status'][];
  nextStatus?: ContentItemRecord['status'];
}[] = [
  {
    id: 'ideas',
    label: 'Ideas',
    dot: 'bg-slate-400',
    statuses: ['IDEA'],
    nextStatus: 'SHOOTING',
  },
  {
    id: 'working',
    label: 'Working On It',
    dot: 'bg-amber-500',
    statuses: ['SCRIPT', 'SHOOTING', 'EDITING', 'REVIEW'],
    nextStatus: 'SCHEDULED',
  },
  {
    id: 'ready',
    label: 'Ready to Post',
    dot: 'bg-violet-600',
    statuses: ['APPROVED', 'SCHEDULED'],
    nextStatus: 'PUBLISHED',
  },
  {
    id: 'posted',
    label: 'Posted',
    dot: 'bg-emerald-500',
    statuses: ['PUBLISHED'],
  },
];

export function ContentStudioPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { activeWorkspaceId, isDemoMode } = useAuthStore();

  const [view, setView] = useState<'board' | 'list' | 'inspo'>('board');
  const [doneFilter, setDoneFilter] = useState<'ALL' | 'ACTIVE' | 'DONE'>('ALL');
  const [selectedSeriesId, setSelectedSeriesId] = useState<string>('ALL');
  const [quickIdea, setQuickIdea] = useState('');

  const {
    contentItems: demoItems,
    setContentItems: setDemoItems,
    contentSeries: demoSeries,
    inspoList,
    setInspoList,
  } = useWorkspaceDataStore();

  const [inspoForm, setInspoForm] = useState({
    title: '',
    vibe: 'GRWM',
    kind: 'Inspo Reel',
    url: '',
  });

  const [editorOpen, setEditorOpen] = useState(searchParams.get('new') === '1');
  const [editingItem, setEditingItem] = useState<ContentItemRecord | null>(null);

  const [form, setForm] = useState({
    title: '',
    platform: 'INSTAGRAM',
    contentType: 'REEL',
    status: 'IDEA' as ContentItemRecord['status'],
    seriesId: '',
    hook: '',
    script: '',
    caption: '',
    scheduledAt: '',
  });

  const { data: apiItems } = useQuery({
    queryKey: ['content', activeWorkspaceId, isDemoMode],
    queryFn: () =>
      apiFetch<ContentItemRecord[]>(`/workspaces/${activeWorkspaceId}/content`),
    enabled: !isDemoMode && !!activeWorkspaceId,
  });

  const { data: apiSeries } = useQuery({
    queryKey: ['content-series', activeWorkspaceId, isDemoMode],
    queryFn: () =>
      apiFetch<ContentSeriesRecord[]>(
        `/workspaces/${activeWorkspaceId}/content-series`,
      ),
    enabled: !isDemoMode && !!activeWorkspaceId,
  });

  const items = isDemoMode ? demoItems : (apiItems ?? []);
  const seriesList = isDemoMode ? demoSeries : (apiSeries ?? []);
  const searchQ = (searchParams.get('q') || '').toLowerCase();

  const doneContentCount = items.filter((i) => i.status === 'PUBLISHED').length;
  const activeContentCount = items.length - doneContentCount;

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const isDone = item.status === 'PUBLISHED';
      if (doneFilter === 'ACTIVE' && isDone) return false;
      if (doneFilter === 'DONE' && !isDone) return false;
      if (selectedSeriesId !== 'ALL' && item.seriesId !== selectedSeriesId)
        return false;
      if (
        searchQ &&
        !item.title.toLowerCase().includes(searchQ) &&
        !(item.hook || '').toLowerCase().includes(searchQ)
      ) {
        return false;
      }
      return true;
    });
  }, [items, doneFilter, selectedSeriesId, searchQ]);

  const handleQuickAddIdea = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickIdea.trim()) return;
    const title = quickIdea.trim();
    const seriesId = selectedSeriesId !== 'ALL' ? selectedSeriesId : undefined;

    if (isDemoMode) {
      const linked = seriesList.find((s) => s.id === seriesId);
      setDemoItems((prev) => [
        {
          id: `cnt-${Date.now()}`,
          title,
          platform: 'INSTAGRAM',
          contentType: 'REEL',
          status: 'IDEA',
          hashtags: [],
          seriesId,
          series: linked
            ? { id: linked.id, name: linked.name, color: linked.color }
            : null,
        },
        ...prev,
      ]);
    } else {
      await apiFetch(`/workspaces/${activeWorkspaceId}/content`, {
        method: 'POST',
        body: JSON.stringify({
          title,
          platform: 'INSTAGRAM',
          contentType: 'REEL',
          status: 'IDEA',
          seriesId,
        }),
      });
      queryClient.invalidateQueries({ queryKey: ['content'] });
    }
    setQuickIdea('');
  };

  const saveContentMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        title: form.title.trim(),
        platform: form.platform,
        contentType: form.contentType,
        status: form.status,
        seriesId: form.seriesId || undefined,
        hook: form.hook || undefined,
        script: form.script || undefined,
        caption: form.caption || undefined,
        scheduledAt: form.scheduledAt
          ? new Date(form.scheduledAt).toISOString()
          : undefined,
      };

      if (isDemoMode) {
        const linked = seriesList.find((s) => s.id === form.seriesId);
        if (editingItem) {
          setDemoItems((prev) =>
            prev.map((it) =>
              it.id === editingItem.id
                ? {
                    ...it,
                    ...payload,
                    series: linked
                      ? { id: linked.id, name: linked.name, color: linked.color }
                      : null,
                  }
                : it,
            ),
          );
        } else {
          setDemoItems((prev) => [
            {
              id: `cnt-${Date.now()}`,
              ...payload,
              hashtags: [],
              series: linked
                ? { id: linked.id, name: linked.name, color: linked.color }
                : null,
            },
            ...prev,
          ]);
        }
        return;
      }

      if (editingItem) {
        return apiFetch(
          `/workspaces/${activeWorkspaceId}/content/${editingItem.id}`,
          { method: 'PATCH', body: JSON.stringify(payload) },
        );
      }
      return apiFetch(`/workspaces/${activeWorkspaceId}/content`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['content'] });
      setEditorOpen(false);
      setEditingItem(null);
      if (searchParams.get('new')) {
        searchParams.delete('new');
        setSearchParams(searchParams);
      }
    },
  });

  const moveStatus = async (
    item: ContentItemRecord,
    status: ContentItemRecord['status'],
  ) => {
    if (isDemoMode) {
      setDemoItems((prev) =>
        prev.map((it) => (it.id === item.id ? { ...it, status } : it)),
      );
      return;
    }
    await apiFetch(`/workspaces/${activeWorkspaceId}/content/${item.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    queryClient.invalidateQueries({ queryKey: ['content'] });
  };

  const deleteItem = async (id: string) => {
    if (isDemoMode) {
      setDemoItems((prev) => prev.filter((it) => it.id !== id));
      return;
    }
    await apiFetch(`/workspaces/${activeWorkspaceId}/content/${id}`, {
      method: 'DELETE',
    });
    queryClient.invalidateQueries({ queryKey: ['content'] });
  };

  const openEdit = (item: ContentItemRecord) => {
    setEditingItem(item);
    setForm({
      title: item.title,
      platform: item.platform,
      contentType: item.contentType,
      status: item.status,
      seriesId: item.seriesId || item.series?.id || '',
      hook: item.hook || '',
      script: item.script || '',
      caption: item.caption || '',
      scheduledAt: item.scheduledAt
        ? new Date(item.scheduledAt).toISOString().slice(0, 16)
        : '',
    });
    setEditorOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Clean Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900">
            Content
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Save reel ideas, write scripts, and track what’s ready to post.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden md:inline-flex rounded-xl border border-slate-200 bg-white p-1">
            <button
              onClick={() => setView('board')}
              className={cn(
                'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer',
                view === 'board'
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-600 hover:text-slate-900',
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Board
            </button>
            <button
              onClick={() => setView('list')}
              className={cn(
                'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer',
                view === 'list'
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-600 hover:text-slate-900',
              )}
            >
              <List className="h-3.5 w-3.5" />
              List
            </button>
            <button
              onClick={() => setView('inspo')}
              className={cn(
                'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer',
                view === 'inspo'
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-600 hover:text-slate-900',
              )}
            >
              <Music className="h-3.5 w-3.5" />
              Inspo & Audio
            </button>
          </div>
          <Button
            size="sm"
            onClick={() => {
              setEditingItem(null);
              setForm({
                title: '',
                platform: 'INSTAGRAM',
                contentType: 'REEL',
                status: 'IDEA',
                seriesId: selectedSeriesId !== 'ALL' ? selectedSeriesId : '',
                hook: '',
                script: '',
                caption: '',
                scheduledAt: '',
              });
              setEditorOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            New Post
          </Button>
        </div>
      </div>

      {/* Instant 1-Line Quick Idea Capture */}
      <Card className="p-3">
        <form onSubmit={handleQuickAddIdea} className="flex items-center gap-2">
          <Sparkles className="ml-2 h-4 w-4 shrink-0 text-violet-500" />
          <input
            value={quickIdea}
            onChange={(e) => setQuickIdea(e.target.value)}
            placeholder="Enter a content idea and press Enter to save..."
            className="flex-1 bg-transparent px-2 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <Button size="sm" type="submit" disabled={!quickIdea.trim()}>
            Save Idea
          </Button>
        </form>
      </Card>

      {/* Mobile Clean Dropdown Controls */}
      <div className="space-y-2.5 md:hidden">
        <div className="grid grid-cols-2 gap-2.5">
          <select
            aria-label="Content view"
            value={view}
            onChange={(e) => setView(e.target.value as typeof view)}
            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800"
          >
            <option value="board">View: Board</option>
            <option value="list">View: List</option>
            <option value="inspo">Inspo & Audio</option>
          </select>

          {view !== 'inspo' ? (
            <select
              aria-label="Content status"
              value={doneFilter}
              onChange={(e) =>
                setDoneFilter(e.target.value as 'ALL' | 'ACTIVE' | 'DONE')
              }
              className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800"
            >
              <option value="ALL">All ({items.length})</option>
              <option value="ACTIVE">Working ({activeContentCount})</option>
              <option value="DONE">✓ Posted ({doneContentCount})</option>
            </select>
          ) : (
            <div />
          )}
        </div>

        {view !== 'inspo' && (
          <select
            aria-label="Content series"
            value={selectedSeriesId}
            onChange={(e) => setSelectedSeriesId(e.target.value)}
            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800"
          >
            <option value="ALL">Series: All Content Series</option>
            {seriesList.map((ser) => (
              <option key={ser.id} value={ser.id}>
                Series: {ser.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Desktop All / Active / Done + Series Filter Strip */}
      <div className="hidden md:flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
          {(
            [
              { id: 'ALL', label: `All (${items.length})` },
              { id: 'ACTIVE', label: `In Progress (${activeContentCount})` },
              { id: 'DONE', label: `✓ Posted (${doneContentCount})` },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              onClick={() => setDoneFilter(f.id)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer',
                doneFilter === f.id
                  ? f.id === 'DONE'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-violet-600 text-white'
                  : 'text-slate-600 hover:text-slate-900',
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => setSelectedSeriesId('ALL')}
            className={cn(
              'shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer',
              selectedSeriesId === 'ALL'
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50',
            )}
          >
            All Series
          </button>
          {seriesList.map((ser) => (
            <button
              key={ser.id}
              onClick={() =>
                setSelectedSeriesId(selectedSeriesId === ser.id ? 'ALL' : ser.id)
              }
              className={cn(
                'shrink-0 flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer',
                selectedSeriesId === ser.id
                  ? 'border-violet-600 bg-violet-50 text-violet-900'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50',
              )}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: ser.color }}
              />
              {ser.name}
            </button>
          ))}
        </div>
      </div>

      {/* 4-COLUMN ZERO-SCROLL BOARD */}
      {view === 'board' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {SIMPLE_COLUMNS.map((col) => {
            const colItems = filteredItems.filter((i) =>
              col.statuses.includes(i.status),
            );
            return (
              <div
                key={col.id}
                className="rounded-2xl border border-slate-200/80 bg-slate-100/60 p-3 flex flex-col min-h-[260px]"
              >
                <div className="flex items-center justify-between px-1 pb-3">
                  <div className="flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${col.dot}`} />
                    <span className="text-sm font-bold text-slate-800">
                      {col.label}
                    </span>
                  </div>
                  <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-slate-600 border border-slate-200">
                    {colItems.length}
                  </span>
                </div>

                <div className="space-y-2.5 flex-1">
                  {colItems.map((item) => (
                    <Card
                      key={item.id}
                      onClick={() => openEdit(item)}
                      className="p-4 hover:border-violet-300 hover:shadow-md transition cursor-pointer"
                    >
                      <div className="text-[11px] font-semibold text-slate-400 mb-1">
                        {item.platform} · {item.contentType}
                      </div>
                      <div className="text-sm font-semibold text-slate-900 leading-snug">
                        {item.title}
                      </div>

                      {item.series && (
                        <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-slate-50 border border-slate-200/80 px-2 py-0.5 text-[10px] font-medium text-slate-700">
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: item.series.color }}
                          />
                          {item.series.name}
                        </div>
                      )}

                      <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {formatShortDate(item.scheduledAt || item.publishedAt)}
                        </span>
                        {col.nextStatus && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              moveStatus(item, col.nextStatus!);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-violet-50 px-2.5 py-1 text-[11px] font-semibold text-violet-700 hover:bg-violet-100 cursor-pointer"
                          >
                            Move Next <ArrowRight className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </Card>
                  ))}

                  {colItems.length === 0 && (
                    <div className="rounded-xl border border-dashed border-slate-300/80 py-8 text-center text-xs text-slate-400">
                      Nothing here yet
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* SIMPLE LIST VIEW */}
      {view === 'list' && (
        <Card className="divide-y divide-slate-100 overflow-hidden">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              onClick={() => openEdit(item)}
              className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50 cursor-pointer"
            >
              <div className="min-w-0">
                <div className="font-semibold text-sm text-slate-900 truncate">
                  {item.title}
                </div>
                <div className="text-xs text-slate-500">
                  {item.platform} · {item.series?.name || item.contentType}
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="text-xs text-slate-500">
                  {formatShortDate(item.scheduledAt)}
                </span>
                <Badge variant="violet">{item.status}</Badge>
              </div>
            </div>
          ))}
        </Card>
      )}

      {/* INSPO & TRENDING AUDIO VAULT */}
      {view === 'inspo' && (
        <div className="space-y-4">
          <Card className="p-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!inspoForm.title.trim()) return;
                setInspoList((prev) => [
                  {
                    id: `in-${Date.now()}`,
                    title: inspoForm.title.trim(),
                    vibe: inspoForm.vibe,
                    kind: inspoForm.kind,
                    url: inspoForm.url || 'https://instagram.com/reels',
                  },
                  ...prev,
                ]);
                setInspoForm({
                  title: '',
                  vibe: 'GRWM',
                  kind: 'Inspo Reel',
                  url: '',
                });
              }}
              className="grid grid-cols-1 sm:grid-cols-4 gap-2.5"
            >
              <input
                required
                value={inspoForm.title}
                onChange={(e) =>
                  setInspoForm({ ...inspoForm, title: e.target.value })
                }
                placeholder="Enter inspo reel or trending audio title"
                className="sm:col-span-2 rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <select
                value={inspoForm.vibe}
                onChange={(e) =>
                  setInspoForm({ ...inspoForm, vibe: e.target.value })
                }
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="GRWM">GRWM</option>
                <option value="Lip Combo">Lip Combo</option>
                <option value="Transition">Transition</option>
                <option value="Yapping">Yapping</option>
                <option value="PR Diaries">PR Diaries</option>
                <option value="ASMR">ASMR</option>
              </select>
              <div className="flex gap-2">
                <input
                  value={inspoForm.url}
                  onChange={(e) =>
                    setInspoForm({ ...inspoForm, url: e.target.value })
                  }
                  placeholder="Enter reel or audio URL"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <Button size="sm" type="submit">
                  Save
                </Button>
              </div>
            </form>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {inspoList.map((inspo) => (
              <Card
                key={inspo.id}
                className="p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={inspo.kind === 'Audio' ? 'violet' : 'sky'}
                      >
                        {inspo.kind}
                      </Badge>
                      <Badge variant="slate">{inspo.vibe}</Badge>
                    </div>
                    <button
                      onClick={() =>
                        setInspoList((prev) =>
                          prev.filter((x) => x.id !== inspo.id),
                        )
                      }
                      className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="mt-2 font-semibold text-sm text-slate-900">
                    {inspo.title}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <a
                    href={inspo.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-violet-700"
                  >
                    Open Link <ExternalLink className="h-3 w-3" />
                  </a>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setDemoItems((prev) => [
                        {
                          id: `cnt-${Date.now()}`,
                          title: inspo.title,
                          platform: 'INSTAGRAM',
                          contentType: 'REEL',
                          status: 'IDEA',
                          hashtags: [],
                          referenceUrl: inspo.url,
                        },
                        ...prev,
                      ]);
                      setView('board');
                    }}
                  >
                    Turn into Idea <ArrowRight className="h-3 w-3" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Clean Add / Edit Content Modal */}
      <Modal
        open={editorOpen}
        onClose={() => {
          setEditorOpen(false);
          setEditingItem(null);
        }}
        title={editingItem ? 'Edit Content' : 'New Reel / Post'}
        maxWidth="max-w-lg"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveContentMutation.mutate();
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Title
            </label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Enter content title"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Platform
              </label>
              <select
                value={form.platform}
                onChange={(e) => setForm({ ...form, platform: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs"
              >
                <option value="INSTAGRAM">Instagram</option>
                <option value="YOUTUBE">YouTube</option>
                <option value="TIKTOK">TikTok</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Status
              </label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm({
                    ...form,
                    status: e.target.value as ContentItemRecord['status'],
                  })
                }
                className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs"
              >
                <option value="IDEA">Idea</option>
                <option value="SHOOTING">Working On It</option>
                <option value="SCHEDULED">Ready to Post</option>
                <option value="PUBLISHED">Posted</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Post Date
              </label>
              <input
                type="date"
                value={form.scheduledAt ? form.scheduledAt.slice(0, 10) : ''}
                onChange={(e) =>
                  setForm({ ...form, scheduledAt: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Hook / Opening Line
            </label>
            <input
              value={form.hook}
              onChange={(e) => setForm({ ...form, hook: e.target.value })}
              placeholder="Enter your opening hook"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Script / Notes
            </label>
            <textarea
              rows={4}
              value={form.script}
              onChange={(e) => setForm({ ...form, script: e.target.value })}
              placeholder="Enter your script, talking points, or caption"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            {editingItem ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-rose-600 hover:bg-rose-50"
                onClick={() => {
                  deleteItem(editingItem.id);
                  setEditorOpen(false);
                }}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </Button>
            ) : (
              <div />
            )}
            <div className="flex gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setEditorOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">Save</Button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
