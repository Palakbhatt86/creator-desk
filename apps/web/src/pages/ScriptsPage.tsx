import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  Pin,
  Copy,
  Check,
  Trash2,
  Search,
  FileText,
  Sparkles,
  Save,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useWorkspaceDataStore } from '@/store/workspaceDataStore';
import { apiFetch } from '@/lib/api';
import { cn, formatShortDate } from '@/lib/utils';
import { Badge, Button, Card, Modal } from '@/components/ui/primitives';
import { DEMO_SCRIPTS, type ScriptDocRecord } from '@/data/demoData';

const KINDS: { id: 'ALL' | ScriptDocRecord['kind']; label: string }[] = [
  { id: 'ALL', label: 'All' },
  { id: 'SCRIPT', label: 'Scripts' },
  { id: 'HOOK', label: 'Hooks' },
  { id: 'CAPTION', label: 'Captions' },
  { id: 'HASHTAG_SET', label: 'Hashtags' },
  { id: 'TEMPLATE', label: 'Templates' },
  { id: 'VOICEOVER', label: 'Voiceovers' },
];

export function ScriptsPage() {
  const queryClient = useQueryClient();
  const { activeWorkspaceId, isDemoMode } = useAuthStore();

  const { scripts: demoDocs, setScripts: setDemoDocs } =
    useWorkspaceDataStore();
  const [kindFilter, setKindFilter] = useState<'ALL' | ScriptDocRecord['kind']>(
    'ALL',
  );
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  const [newForm, setNewForm] = useState({
    title: '',
    kind: 'SCRIPT' as ScriptDocRecord['kind'],
    category: 'Beauty',
    content: '',
    tags: '',
  });

  const { data: apiDocs } = useQuery({
    queryKey: ['scripts', activeWorkspaceId, isDemoMode],
    queryFn: async () => {
      if (isDemoMode || !activeWorkspaceId) return demoDocs;
      return apiFetch<ScriptDocRecord[]>(
        `/workspaces/${activeWorkspaceId}/scripts`,
      );
    },
    enabled: !isDemoMode && !!activeWorkspaceId,
  });

  const docs = isDemoMode ? demoDocs : (apiDocs ?? []);

  const filteredDocs = useMemo(() => {
    return docs.filter((d) => {
      if (kindFilter !== 'ALL' && d.kind !== kindFilter) return false;
      if (
        search &&
        !d.title.toLowerCase().includes(search.toLowerCase()) &&
        !d.content.toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [docs, kindFilter, search]);

  const activeDoc =
    filteredDocs.find((d) => d.id === selectedId) || filteredDocs[0] || null;

  const [draftTitle, setDraftTitle] = useState(activeDoc?.title || '');
  const [draftContent, setDraftContent] = useState(activeDoc?.content || '');
  const [draftNotes, setDraftNotes] = useState(activeDoc?.notes || '');

  const selectDoc = (doc: ScriptDocRecord) => {
    setSelectedId(doc.id);
    setDraftTitle(doc.title);
    setDraftContent(doc.content);
    setDraftNotes(doc.notes || '');
  };

  const saveActiveMutation = useMutation({
    mutationFn: async () => {
      if (!activeDoc) return;
      if (isDemoMode) {
        setDemoDocs((prev) =>
          prev.map((d) =>
            d.id === activeDoc.id
              ? {
                  ...d,
                  title: draftTitle,
                  content: draftContent,
                  notes: draftNotes,
                  version: d.version + 1,
                  updatedAt: new Date().toISOString(),
                }
              : d,
          ),
        );
        return;
      }
      return apiFetch(`/workspaces/${activeWorkspaceId}/scripts/${activeDoc.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title: draftTitle,
          content: draftContent,
          notes: draftNotes,
        }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['scripts'] });
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        title: newForm.title.trim(),
        kind: newForm.kind,
        category: newForm.category,
        content: newForm.content,
        tags: newForm.tags
          .split(/[,\s]+/)
          .map((t) => t.trim())
          .filter(Boolean),
      };
      if (isDemoMode) {
        const created: ScriptDocRecord = {
          id: `scr-${Date.now()}`,
          ...payload,
          isPinned: false,
          version: 1,
          updatedAt: new Date().toISOString(),
        };
        setDemoDocs((prev) => [created, ...prev]);
        selectDoc(created);
        return;
      }
      const created = await apiFetch<ScriptDocRecord>(
        `/workspaces/${activeWorkspaceId}/scripts`,
        {
          method: 'POST',
          body: JSON.stringify(payload),
        },
      );
      selectDoc(created);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['scripts'] });
      setCreateOpen(false);
      setNewForm({
        title: '',
        kind: 'SCRIPT',
        category: 'Beauty',
        content: '',
        tags: '',
      });
    },
  });

  const togglePin = async (doc: ScriptDocRecord) => {
    if (isDemoMode) {
      setDemoDocs((prev) =>
        prev.map((d) =>
          d.id === doc.id ? { ...d, isPinned: !d.isPinned } : d,
        ),
      );
      return;
    }
    await apiFetch(`/workspaces/${activeWorkspaceId}/scripts/${doc.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isPinned: !doc.isPinned }),
    });
    queryClient.invalidateQueries({ queryKey: ['scripts'] });
  };

  const deleteDoc = async (id: string) => {
    if (isDemoMode) {
      setDemoDocs((prev) => prev.filter((d) => d.id !== id));
      return;
    }
    await apiFetch(`/workspaces/${activeWorkspaceId}/scripts/${id}`, {
      method: 'DELETE',
    });
    queryClient.invalidateQueries({ queryKey: ['scripts'] });
  };

  const handleCopy = () => {
    if (!draftContent) return;
    navigator.clipboard.writeText(draftContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900">
            Scripts & Creative Library
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Write scripts, store viral hooks, reusable captions, and hashtag packs.
          </p>
        </div>
        <Button size="sm" onClick={() => setCreateOpen(true)}>
          <Plus className="h-3.5 w-3.5" />
          New Document
        </Button>
      </div>

      {/* Kind filter tabs */}
      <div className="flex flex-wrap items-center gap-1.5">
        {KINDS.map((k) => (
          <button
            key={k.id}
            onClick={() => setKindFilter(k.id)}
            className={cn(
              'rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer',
              kindFilter === k.id
                ? 'bg-violet-600 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50',
            )}
          >
            {k.label}
          </button>
        ))}
      </div>

      {/* Split Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left List */}
        <Card className="lg:col-span-4 p-4 flex flex-col max-h-[680px]">
          <div className="relative mb-3">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search scripts and hooks..."
              className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 text-xs focus:border-violet-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="space-y-2 overflow-y-auto flex-1">
            {filteredDocs.map((doc) => (
              <button
                key={doc.id}
                onClick={() => selectDoc(doc)}
                className={cn(
                  'w-full rounded-xl border p-3 text-left transition cursor-pointer',
                  activeDoc?.id === doc.id
                    ? 'border-violet-500 bg-violet-50/70'
                    : 'border-slate-100 bg-white hover:border-slate-200 hover:bg-slate-50',
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="violet" className="text-[10px]">
                    {doc.kind.replace('_', ' ')}
                  </Badge>
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                    {doc.isPinned && <Pin className="h-3 w-3 text-violet-600" />}
                    <span>v{doc.version}</span>
                  </div>
                </div>
                <div className="mt-1.5 text-sm font-semibold text-slate-900 line-clamp-1">
                  {doc.title}
                </div>
                <div className="mt-1 text-xs text-slate-500 line-clamp-2">
                  {doc.content}
                </div>
              </button>
            ))}
            {filteredDocs.length === 0 && (
              <div className="py-10 text-center text-xs text-slate-400">
                No documents match your filter.
              </div>
            )}
          </div>
        </Card>

        {/* Right Editor */}
        <Card className="lg:col-span-8 p-6 flex flex-col min-h-[540px]">
          {activeDoc ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2">
                  <Badge variant="violet">{activeDoc.kind.replace('_', ' ')}</Badge>
                  <span className="text-xs text-slate-400">
                    Version {activeDoc.version} · Updated{' '}
                    {formatShortDate(activeDoc.updatedAt)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => togglePin(activeDoc)}
                  >
                    <Pin
                      className={cn(
                        'h-3.5 w-3.5',
                        activeDoc.isPinned && 'text-violet-600 fill-violet-600',
                      )}
                    />
                    {activeDoc.isPinned ? 'Pinned' : 'Pin'}
                  </Button>
                  <Button size="sm" variant="secondary" onClick={handleCopy}>
                    {copied ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copied ? 'Copied' : 'Copy'}
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => saveActiveMutation.mutate()}
                    disabled={saveActiveMutation.isPending}
                  >
                    <Save className="h-3.5 w-3.5" />
                    {saveActiveMutation.isPending ? 'Saving...' : 'Save'}
                  </Button>
                </div>
              </div>

              <input
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                className="mt-4 font-display text-xl font-bold text-slate-900 focus:outline-none"
                placeholder="Enter document title"
              />

              <textarea
                value={draftContent}
                onChange={(e) => setDraftContent(e.target.value)}
                rows={13}
                className="mt-3 flex-1 w-full rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 text-sm leading-relaxed text-slate-800 focus:border-violet-400 focus:bg-white focus:outline-none font-mono"
                placeholder="Enter your script, hooks, voiceover, or caption..."
              />

              <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100">
                <input
                  value={draftNotes}
                  onChange={(e) => setDraftNotes(e.target.value)}
                  placeholder="Enter production notes (lighting, B-roll, requirements)"
                  className="flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs text-slate-700 focus:border-violet-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => deleteDoc(activeDoc.id)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:underline cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center text-center py-16">
              <FileText className="h-10 w-10 text-slate-300" />
              <p className="mt-3 text-sm font-semibold text-slate-700">
                Select or create a script document
              </p>
              <Button size="sm" className="mt-4" onClick={() => setCreateOpen(true)}>
                <Sparkles className="h-3.5 w-3.5" />
                Create First Script
              </Button>
            </div>
          )}
        </Card>
      </div>

      {/* Create Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="New Creative Document"
        subtitle="Add a script, hook bank, caption template, or hashtag set."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Title *
            </label>
            <input
              required
              value={newForm.title}
              onChange={(e) =>
                setNewForm({ ...newForm, title: e.target.value })
              }
              placeholder="Enter title (e.g. GRWM Hook Bank)"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Document Kind
              </label>
              <select
                value={newForm.kind}
                onChange={(e) =>
                  setNewForm({
                    ...newForm,
                    kind: e.target.value as ScriptDocRecord['kind'],
                  })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              >
                {KINDS.filter((k) => k.id !== 'ALL').map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Category
              </label>
              <input
                value={newForm.category}
                onChange={(e) =>
                  setNewForm({ ...newForm, category: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Content *
            </label>
            <textarea
              required
              rows={6}
              value={newForm.content}
              onChange={(e) =>
                setNewForm({ ...newForm, content: e.target.value })
              }
              placeholder="Enter your script, hooks, or caption"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setCreateOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending ? 'Creating...' : 'Create Document'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
