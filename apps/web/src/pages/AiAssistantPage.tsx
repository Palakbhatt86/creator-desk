import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Sparkles,
  Send,
  Copy,
  Check,
  MessageSquare,
  ArrowRight,
  Wand2,
  CheckCircle2,
  SlidersHorizontal,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useWorkspaceDataStore } from '@/store/workspaceDataStore';
import { apiFetch } from '@/lib/api';
import {
  executeAiBuildPlan,
  parseCreatorInput,
  type AiBuildPlan,
  type CreatedItemSummary,
} from '@/lib/aiAutoBuilder';
import { type BrandRecord } from '@/data/demoData';
import { cn } from '@/lib/utils';
import { Badge, Button, Card } from '@/components/ui/primitives';

interface ExtractedBrief {
  brand: string;
  campaign: string;
  deliverables: string;
  budget: string;
  numericAmount: string;
  dealType: 'PAID' | 'UGC' | 'PR' | 'BARTER' | 'AFFILIATE';
  submissionDeadline: string;
  publishDeadline: string;
  publishDateIso: string;
  usageRights: string;
  rightType: 'ORGANIC' | 'PAID_ADS' | 'WHITELISTING' | 'BOTH';
  usageDays: string;
  whitelisting: boolean;
  exclusivity: string;
  exclusivityDays: string;
  rawBrief: string;
}

function parseDateToIso(text: string): string {
  if (!text) return '';
  const parsed = new Date(text);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return '';
}

function parseAmountNumber(text: string): string {
  if (!text) return '';
  const kMatch = text.match(/(\d+(?:\.\d+)?)\s*k\b/i);
  if (kMatch) return String(Math.round(Number(kMatch[1]) * 1000));
  const numMatch = text.replace(/,/g, '').match(/\d+/);
  return numMatch ? numMatch[0] : '';
}

function parseDaysNumber(text: string, fallback = '30'): string {
  if (!text) return fallback;
  const m = text.match(/(\d+)\s*(?:day|days|d\b)/i);
  if (m) return m[1];
  const mo = text.match(/(\d+)\s*(?:month|months)/i);
  if (mo) return String(Number(mo[1]) * 30);
  const anyNum = text.match(/\d+/);
  return anyNum ? anyNum[0] : fallback;
}
interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  highlights?: string[];
  draftMessage?: string;
}

const QUICK_PROMPTS = [
  'Which brands owe me money?',
  'What deliverables are due this week?',
  'Give me 5 relatable yapping reel ideas about shopping addiction',
  'Draft a rate negotiation reply for ₹40,000',
  'Give me my morning creator business summary',
];

function demoAiReply(question: string): Omit<ChatMessage, 'id' | 'role'> {
  const q = question.toLowerCase();
  if (q.includes('owe') || q.includes('payment') || q.includes('unpaid')) {
    return {
      text: '2 brands currently have outstanding balances totaling ₹30,200 (after TDS).',
      highlights: [
        'Plum Goodness (Vanilla Caramello Holiday Reel): ₹13,500 OVERDUE by 3 days',
        'Nykaa (Winter Glow Pink Box): ₹15,200 remaining balance (due in 12 days)',
      ],
      draftMessage:
        'Hi Sneha,\n\nHope you’re having a great week! Following up on Invoice #INV-2026-019 (₹13,500 net) for our Plum Vanilla Caramello Holiday Reel, which crossed 142K views. Could you please share an update on the payout timeline?\n\nBest,\nPalak',
    };
  }
  if (q.includes('yapping') || q.includes('idea') || q.includes('reel')) {
    return {
      text: 'Here are 5 high-retention yapping reel concepts tailored to your audience:',
      highlights: [
        '1. "Why my cart has ₹18,000 worth of clothes at 2 AM that I will never buy" (GRWM + coffee)',
        '2. "Girl math is convincing myself a ₹2,400 lip oil is basically free because I skipped 4 coffees"',
        '3. "Paisa mat fuko: 3 impulse buys from last month I genuinely regret"',
        '4. "Rating my 2026 shopping delusions while getting ready for brunch"',
        '5. "POV: You walked into Nykaa for one lip liner and walked out with a new personality"',
      ],
    };
  }
  if (q.includes('negotiat') || q.includes('rate') || q.includes('40,000')) {
    return {
      text: 'Here’s a confident, brand-friendly counter-offer draft anchoring on your recent engagement & usage rights:',
      highlights: [
        'Anchors on 140K–180K average reel reach',
        'Separates organic deliverable fee from 30-day paid usage rights',
        'Keeps tone warm and collaborative',
      ],
      draftMessage:
        'Hi Team,\n\nThank you so much for reaching out — I genuinely love the product line and would be thrilled to collaborate! Based on my current average reach (160K+ per reel) and full production effort, my rate for 1x Instagram Reel + 2 Stories with 30-day organic repost rights is ₹40,000 (+ applicable taxes). If you also require paid ad whitelisting, we can add that as a 30-day extension.\n\nLet me know if this works and I’ll block the shoot slot for this week!\n\nWarmly,\nPalak',
    };
  }
  if (q.includes('deliverable') || q.includes('deadline')) {
    return {
      text: 'You have 3 upcoming campaign deliverables in the next 7 days:',
      highlights: [
        'Dot & Key — Winter Barrier Routine Reel (Draft Submitted · Publish in 2 days)',
        'Nykaa — Pink Box Unboxing & Glow Reel (Editing · Submit in 2 days)',
        'Minimalist — 2x UGC Demo Videos (Scripting · Submit in 5 days)',
      ],
    };
  }
  return {
    text: 'Morning Creator Briefing: You’ve earned ₹62,000 this month with ₹46,500 in pending payouts and 7 active brand deals.',
    highlights: [
      'Top Priority: Follow up with Plum Goodness on ₹15,000 overdue invoice',
      'Due Today 5 PM: Submit Dot & Key Winter Barrier Reel draft',
      'PR Alert: Rare Beauty Holiday Vault (₹14,500) arriving tomorrow via BlueDart',
      'Negotiation Uplift: +24% average increase above initial brand offers',
    ],
  };
}

const REPLY_TEMPLATES = [
  {
    id: 'tpl-1',
    title: 'Send Rate Card & Media Kit',
    tag: 'Inbound Deal',
    body: 'Hi [Brand Name] team!\n\nThank you so much for reaching out — I love your products and would be super excited to collaborate! Based on my recent average reel reach (160K+) and engagement rate (8.4%), my commercial for 1x Instagram Reel + 2 Stories (30-day organic rights) is ₹[Amount].\n\nAttaching my Media Kit & recent performance highlights. Let me know what timeline you have in mind!\n\nWarmly,\nPalak',
  },
  {
    id: 'tpl-2',
    title: 'Politely Decline Barter & Pitch Paid',
    tag: 'Barter → Paid',
    body: 'Hi [Name],\n\nThank you for thinking of me for this campaign! At the moment my calendar is booked for paid partnerships, so I’m unable to take on barter deliverables.\n\nIf you have a Q1 creator budget, I’d love to put together a high-converting Reel + Story package starting at ₹[Amount]. Happy to still try the products as a no-obligation PR gift if you’d like!\n\nBest,\nPalak',
  },
  {
    id: 'tpl-3',
    title: 'Polite Overdue Payment Follow-Up',
    tag: 'Payment',
    body: 'Hi [Name],\n\nHope your week is going well! Just a gentle follow-up on Invoice #[Invoice Number] for ₹[Amount] regarding our [Campaign Name] reel, which was due on [Due Date].\n\nCould you please share an update or UTR once processed? Thank you so much!\n\nBest,\nPalak',
  },
  {
    id: 'tpl-4',
    title: 'Charge Extra for Ad Usage Rights / Whitelisting',
    tag: 'Usage Rights',
    body: 'Hi [Name],\n\nOf course! My quoted fee covers organic posting on my feed + 30-day organic repost on your brand handle. If you’d like to run the reel as a Meta Paid Ad / Whitelisting, I charge a usage extension of ₹12,000 per 30 days.\n\nLet me know if you’d like me to add 30 or 60 days of paid usage to the agreement!',
  },
  {
    id: 'tpl-5',
    title: 'Cold Pitch a Dream Brand',
    tag: 'Pitch',
    body: 'Hi [Brand Name] team,\n\nI’m Palak (@palak.creates — 128K on Instagram, 8.4% engagement) and I create beauty, skincare & honest wear-test reels for Indian Gen-Z/millennial women.\n\nI’ve been loving your [Product Name] lately and have a viral reel concept that fits my "Chatpata Lip Combo / Honest Wear Test" series (avg 160K+ views). Would love to share 2 quick ideas if you’re planning upcoming creator campaigns!\n\nBest,\nPalak',
  },
];

const AUTO_EXAMPLES = [
  {
    label: 'Paid Brand Deal',
    text: 'Paid collab with Dot & Key for 1 Instagram Reel and 2 Stories, budget ₹35,000 (50% advance, Net-15), publish 15 Jan 2027, 30 days paid ads usage rights, 14 days exclusivity. Contact Riya riya@dotandkey.com.',
  },
  {
    label: 'PR Package',
    text: 'Received PR box from Rare Beauty worth ₹8,500, BlueDart tracking BD992814, unboxing reel due 10 Jan 2027.',
  },
  {
    label: 'Content Idea',
    text: 'Idea for Beauty Reel on Instagram: 5 lip combos under ₹299 that last all day\nHook: Stop spending ₹2000 on lip combos when this ₹299 combo survives chai\nSchedule for 8 Jan 2027',
  },
];

export function AiAssistantPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { activeWorkspaceId, isDemoMode } = useAuthStore();
  const {
    brands: storeBrands,
    setBrands: setStoreBrands,
    setCollaborations: setStoreDeals,
    setPayments: setStorePayments,
    setUsageRights: setStoreRights,
    setProducts: setStoreProducts,
    setContentItems: setStoreContent,
    setTasks: setStoreTasks,
  } = useWorkspaceDataStore();

  const { data: apiBrands } = useQuery({
    queryKey: ['brands', activeWorkspaceId, isDemoMode],
    queryFn: () =>
      apiFetch<BrandRecord[]>(`/workspaces/${activeWorkspaceId}/brands`),
    enabled: !isDemoMode && !!activeWorkspaceId,
  });
  const existingBrands = isDemoMode ? storeBrands : (apiBrands ?? []);

  const [tab, setTab] = useState<'builder' | 'chat' | 'templates'>('builder');
  const [builderInput, setBuilderInput] = useState('');
  const [plan, setPlan] = useState<AiBuildPlan | null>(null);
  const [creatingAll, setCreatingAll] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createdItems, setCreatedItems] = useState<CreatedItemSummary[]>([]);
  const [templates, setTemplates] = useState(REPLY_TEMPLATES);
  const [newTplTitle, setNewTplTitle] = useState('');
  const [newTplBody, setNewTplBody] = useState('');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Hi! I’m your Creator Desk AI Assistant. Ask me about overdue payments, upcoming deadlines, reel hooks, or brand negotiation drafts. I never send emails or change deals without your approval.',
    },
  ]);

  // Brief Extractor State
  const [briefText, setBriefText] = useState(
    'Brand: Nykaa Cosmetics\nCampaign: Winter Matte Lip Launch\nDeliverables: 1x Instagram Reel (45s) + 2x Stories with swipe-up link\nBudget: ₹35,000 (50% advance, Net-15 balance)\nSubmission Deadline: 24 Dec 2026\nPublish Date: 27 Dec 2026\nUsage Rights: 30 days organic repost on brand handle\nExclusivity: 14 days lip category exclusivity',
  );
  const [extracted, setExtracted] = useState<ExtractedBrief | null>(null);

  const sendQuestion = async (qText: string) => {
    const trimmed = qText.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      if (isDemoMode || !activeWorkspaceId) {
        await new Promise((r) => setTimeout(r, 350));
        const reply = demoAiReply(trimmed);
        setMessages((prev) => [
          ...prev,
          { id: `a-${Date.now()}`, role: 'assistant', ...reply },
        ]);
      } else {
        const res = await apiFetch<{
          answer: string;
          highlights?: string[];
          draftMessage?: string;
        }>(`/workspaces/${activeWorkspaceId}/ai/ask`, {
          method: 'POST',
          body: JSON.stringify({ question: trimmed }),
        });
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            text: res.answer,
            highlights: res.highlights,
            draftMessage: res.draftMessage,
          },
        ]);
      }
    } catch {
      const fallback = demoAiReply(trimmed);
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: 'assistant', ...fallback },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const extractBrief = () => {
    const pick = (regex: RegExp, fallback: string) => {
      const m = briefText.match(regex);
      return m ? m[1].trim() : fallback;
    };
    const brand = pick(/brand[:\-\s]+([^\n]+)/i, 'Nykaa');
    const campaign = pick(/campaign[:\-\s]+([^\n]+)/i, '');
    const deliverables = pick(
      /deliverables?[:\-\s]+([^\n]+)/i,
      campaign || '1x Instagram Reel',
    );
    const budget = pick(
      /(?:budget|fee|payment|amount|compensation)[:\-\s]+([^\n]+)/i,
      '₹25,000',
    );
    const submissionDeadline = pick(
      /submission[^:\n]*[:\-\s]+([^\n]+)/i,
      '',
    );
    const publishDeadline = pick(
      /(?:publish|live|posting)[^:\n]*[:\-\s]+([^\n]+)/i,
      '',
    );
    const usageRights = pick(/usage[^:\n]*[:\-\s]+([^\n]+)/i, '30 days organic');
    const exclusivity = pick(/exclusivity[:\-\s]+([^\n]+)/i, '0 days');

    const lowerAll = briefText.toLowerCase();
    const dealType: ExtractedBrief['dealType'] = lowerAll.includes('ugc')
      ? 'UGC'
      : lowerAll.includes('barter')
        ? 'BARTER'
        : lowerAll.includes('affiliate')
          ? 'AFFILIATE'
          : lowerAll.includes('pr gifting') || lowerAll.includes('pr box')
            ? 'PR'
            : 'PAID';

    const lowerUsage = usageRights.toLowerCase();
    const whitelisting =
      lowerUsage.includes('whitelist') || lowerAll.includes('spark ad');
    const rightType: ExtractedBrief['rightType'] =
      lowerUsage.includes('organic') && lowerUsage.includes('paid')
        ? 'BOTH'
        : whitelisting
          ? 'WHITELISTING'
          : lowerUsage.includes('paid') || lowerUsage.includes('ad')
            ? 'PAID_ADS'
            : 'ORGANIC';

    setExtracted({
      brand,
      campaign,
      deliverables,
      budget,
      numericAmount: parseAmountNumber(budget),
      dealType,
      submissionDeadline,
      publishDeadline,
      publishDateIso: parseDateToIso(publishDeadline),
      usageRights,
      rightType,
      usageDays: parseDaysNumber(usageRights, '30'),
      whitelisting,
      exclusivity,
      exclusivityDays: parseDaysNumber(exclusivity, '0'),
      rawBrief: briefText.trim(),
    });
  };

  const copyText = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handlePreviewPlan = () => {
    if (!builderInput.trim()) return;
    setCreateError(null);
    setCreatedItems([]);
    setPlan(parseCreatorInput(builderInput));
  };

  const handleAutoCreate = async (overridePlan?: AiBuildPlan) => {
    const activePlan = overridePlan || (builderInput.trim() ? parseCreatorInput(builderInput) : null);
    if (!activePlan) return;
    setPlan(activePlan);
    setCreatingAll(true);
    setCreateError(null);
    try {
      const results = await executeAiBuildPlan(activePlan, {
        activeWorkspaceId,
        isDemoMode,
        existingBrands,
        addDemoBrand: (b) => setStoreBrands((prev) => [b, ...prev]),
        addDemoDeal: (d) => setStoreDeals((prev) => [d, ...prev]),
        addDemoPayment: (p) => setStorePayments((prev) => [p, ...prev]),
        addDemoUsageRight: (u) => setStoreRights((prev) => [u, ...prev]),
        addDemoProduct: (p) => setStoreProducts((prev) => [p, ...prev]),
        addDemoContent: (c) => setStoreContent((prev) => [c, ...prev]),
        addTask: (title, due) =>
          setStoreTasks((prev) => [
            {
              id: `t-${Date.now()}`,
              title,
              tag: 'AI Created',
              priority: 'HIGH',
              done: false,
              due,
            },
            ...prev,
          ]),
      });

      queryClient.invalidateQueries({ queryKey: ['brands'] });
      queryClient.invalidateQueries({ queryKey: ['collaborations'] });
      queryClient.invalidateQueries({ queryKey: ['payments'] });
      queryClient.invalidateQueries({ queryKey: ['usage-rights'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['content'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      queryClient.invalidateQueries({ queryKey: ['finance-summary'] });

      setCreatedItems(results);
      if (results.length === 0) {
        setCreateError(
          'Include a brand name, deal details, PR box, or content idea so I know what to create.',
        );
      }
    } catch (err: any) {
      setCreateError(
        err?.message || 'Could not create items. Please check your connection and try again.',
      );
    } finally {
      setCreatingAll(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900">
              AI Auto-Creator
            </h1>
            <Badge variant="violet">1-Tap Setup</Badge>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Paste any brand DM, email, brief, PR message, or reel idea — AI creates everything automatically and you can edit anytime.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
          <button
            onClick={() => setTab('builder')}
            className={cn(
              'flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer',
              tab === 'builder'
                ? 'bg-violet-600 text-white'
                : 'text-slate-600 hover:text-slate-900',
            )}
          >
            <Wand2 className="h-3.5 w-3.5" />
            Auto-Create
          </button>
          <button
            onClick={() => setTab('chat')}
            className={cn(
              'flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer',
              tab === 'chat'
                ? 'bg-violet-600 text-white'
                : 'text-slate-600 hover:text-slate-900',
            )}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            AI Chat
          </button>
          <button
            onClick={() => setTab('templates')}
            className={cn(
              'flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer',
              tab === 'templates'
                ? 'bg-violet-600 text-white'
                : 'text-slate-600 hover:text-slate-900',
            )}
          >
            <Copy className="h-3.5 w-3.5" />
            1-Tap Replies
          </button>
        </div>
      </div>

      {/* 1-TAP AI AUTO-CREATE TAB */}
      {tab === 'builder' && (
        <div className="space-y-5">
          <Card className="p-5 sm:p-6 space-y-4 border-violet-200/80">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-bold text-slate-900">
                Tell AI what happened or paste a brand message / brief
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-slate-400">Try example:</span>
                {AUTO_EXAMPLES.map((ex) => (
                  <button
                    key={ex.label}
                    type="button"
                    onClick={() => {
                      setBuilderInput(ex.text);
                      setPlan(parseCreatorInput(ex.text));
                      setCreatedItems([]);
                      setCreateError(null);
                    }}
                    className="rounded-lg border border-violet-200 bg-violet-50/70 px-2.5 py-1 text-[11px] font-semibold text-violet-700 hover:bg-violet-100 cursor-pointer"
                  >
                    {ex.label}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              rows={4}
              value={builderInput}
              onChange={(e) => setBuilderInput(e.target.value)}
              placeholder="Example: Paid collab with Nykaa for 1 Reel + 2 Stories, ₹35,000 (50% advance, Net-15), publish 15 Jan, 30 days paid ads usage rights, 14 days exclusivity. Contact Ananya ananya@nykaa.com"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 text-sm text-slate-800 leading-relaxed focus:border-violet-500 focus:bg-white focus:outline-none"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-500">
                Creates Brand, Deal, Payment, Usage Rights, PR Box, Content & Task automatically — editable before or after!
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={!builderInput.trim() || creatingAll}
                  onClick={handlePreviewPlan}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 text-violet-600" />
                  Preview & Edit First
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={!builderInput.trim() || creatingAll}
                  onClick={() => handleAutoCreate(plan ?? undefined)}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {creatingAll ? 'Creating...' : 'Auto-Create Everything'}
                </Button>
              </div>
            </div>

            {createError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {createError}
              </div>
            )}
          </Card>

          {/* Created Success Banner with Direct Edit Links */}
          {createdItems.length > 0 && (
            <Card className="border-emerald-200 bg-emerald-50/50 p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-emerald-900">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                Created {createdItems.length} item{createdItems.length > 1 ? 's' : ''} in your workspace! Click any to view or edit manually:
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {createdItems.map((item, idx) => (
                  <button
                    key={`${item.kind}-${idx}`}
                    type="button"
                    onClick={() => navigate(item.route)}
                    className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200/80 bg-white px-3.5 py-2.5 text-left hover:border-violet-400 transition cursor-pointer"
                  >
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                        {item.kind}
                      </span>
                      <div className="truncate text-xs font-semibold text-slate-900">
                        {item.label}
                      </div>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-violet-600">
                      Edit <ArrowRight className="h-3 w-3" />
                    </span>
                  </button>
                ))}
              </div>
            </Card>
          )}

          {/* Editable Preview Plan */}
          {plan && createdItems.length === 0 && (
            <Card className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Review & Edit Before Creating
                  </h2>
                  <p className="text-xs text-slate-500">{plan.summary}</p>
                </div>
                <Button
                  size="sm"
                  disabled={creatingAll}
                  onClick={() => handleAutoCreate(plan)}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {creatingAll ? 'Creating...' : 'Confirm & Create All'}
                </Button>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {/* Brand & Deal */}
                <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">
                      1. Brand & Deal
                    </span>
                    <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={plan.createDeal}
                        onChange={(e) =>
                          setPlan({ ...plan, createDeal: e.target.checked })
                        }
                      />
                      Create Deal
                    </label>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                        Brand Name
                      </label>
                      <input
                        value={plan.brandName}
                        onChange={(e) =>
                          setPlan({
                            ...plan,
                            brandName: e.target.value,
                            createBrand: Boolean(e.target.value.trim()),
                          })
                        }
                        placeholder="Enter brand name"
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                        Deal Type
                      </label>
                      <select
                        value={plan.dealType}
                        onChange={(e) =>
                          setPlan({
                            ...plan,
                            dealType: e.target.value as AiBuildPlan['dealType'],
                          })
                        }
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                      >
                        <option value="PAID">Paid</option>
                        <option value="UGC">UGC</option>
                        <option value="PR">PR</option>
                        <option value="BARTER">Barter</option>
                        <option value="AFFILIATE">Affiliate</option>
                      </select>
                    </div>
                    <div className="col-span-2">
                      <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                        Deliverables
                      </label>
                      <input
                        value={plan.dealTitle}
                        onChange={(e) =>
                          setPlan({ ...plan, dealTitle: e.target.value })
                        }
                        placeholder="Enter deliverables"
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                        Amount (₹)
                      </label>
                      <input
                        type="number"
                        value={plan.amount}
                        onChange={(e) =>
                          setPlan({
                            ...plan,
                            amount: e.target.value,
                            createPayment: Number(e.target.value) > 0,
                          })
                        }
                        placeholder="Enter amount"
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                        Publish Date
                      </label>
                      <input
                        type="date"
                        value={plan.publishDate}
                        onChange={(e) =>
                          setPlan({
                            ...plan,
                            publishDate: e.target.value,
                            contentScheduledDate: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                  </div>
                </div>

                {/* Payment, Usage Rights, PR & Content */}
                <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                  <span className="text-xs font-bold text-slate-900">
                    2. Linked Auto-Creations
                  </span>
                  <div className="space-y-2.5 text-xs">
                    <label className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 cursor-pointer">
                      <span className="flex items-center gap-2 font-medium text-slate-700">
                        <input
                          type="checkbox"
                          checked={plan.createPayment}
                          onChange={(e) =>
                            setPlan({ ...plan, createPayment: e.target.checked })
                          }
                        />
                        Payment Schedule
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {plan.amount ? `₹${Number(plan.amount).toLocaleString('en-IN')}` : 'No amount'}
                        {plan.advanceAmount ? ` · ₹${Number(plan.advanceAmount).toLocaleString('en-IN')} adv` : ''}
                      </span>
                    </label>

                    <label className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 cursor-pointer">
                      <span className="flex items-center gap-2 font-medium text-slate-700">
                        <input
                          type="checkbox"
                          checked={plan.createUsageRight}
                          onChange={(e) =>
                            setPlan({
                              ...plan,
                              createUsageRight: e.target.checked,
                            })
                          }
                        />
                        Usage Rights ({plan.rightType.replace('_', ' ')})
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {plan.usageDays}d · Excl {plan.exclusivityDays}d
                      </span>
                    </label>

                    <label className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 cursor-pointer">
                      <span className="flex items-center gap-2 font-medium text-slate-700">
                        <input
                          type="checkbox"
                          checked={plan.createPrProduct}
                          onChange={(e) =>
                            setPlan({
                              ...plan,
                              createPrProduct: e.target.checked,
                            })
                          }
                        />
                        PR / Barter Box
                      </span>
                      <span className="truncate max-w-[140px] text-[11px] text-slate-500">
                        {plan.prProductName}
                      </span>
                    </label>

                    <label className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 cursor-pointer">
                      <span className="flex items-center gap-2 font-medium text-slate-700">
                        <input
                          type="checkbox"
                          checked={plan.createContent}
                          onChange={(e) =>
                            setPlan({ ...plan, createContent: e.target.checked })
                          }
                        />
                        Content Studio Item
                      </span>
                      <span className="truncate max-w-[140px] text-[11px] text-slate-500">
                        {plan.contentTitle}
                      </span>
                    </label>

                    <label className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 cursor-pointer">
                      <span className="flex items-center gap-2 font-medium text-slate-700">
                        <input
                          type="checkbox"
                          checked={plan.createTask}
                          onChange={(e) =>
                            setPlan({ ...plan, createTask: e.target.checked })
                          }
                        />
                        Reminder / Task
                      </span>
                      <span className="truncate max-w-[140px] text-[11px] text-slate-500">
                        {plan.taskTitle || 'None'}
                      </span>
                    </label>
                  </div>
                </div>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* AI CHAT TAB */}
      {tab === 'chat' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-8 flex flex-col h-[600px] overflow-hidden">
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={cn(
                    'flex',
                    m.role === 'user' ? 'justify-end' : 'justify-start',
                  )}
                >
                  <div
                    className={cn(
                      'max-w-[85%] rounded-2xl px-4 py-3 text-sm',
                      m.role === 'user'
                        ? 'bg-violet-600 text-white'
                        : 'bg-slate-100 text-slate-800',
                    )}
                  >
                    <div className="leading-relaxed">{m.text}</div>

                    {m.highlights && m.highlights.length > 0 && (
                      <ul className="mt-2.5 space-y-1.5 border-t border-slate-200/70 pt-2.5 text-xs">
                        {m.highlights.map((h, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-violet-600" />
                            <span>{h}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {m.draftMessage && (
                      <div className="mt-3 rounded-xl border border-violet-200 bg-white p-3 text-xs text-slate-700">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="font-bold text-violet-700">
                            Reviewable Draft (not sent automatically)
                          </span>
                          <button
                            onClick={() => copyText(m.id, m.draftMessage!)}
                            className="inline-flex items-center gap-1 rounded-md bg-violet-50 px-2 py-0.5 font-semibold text-violet-700 hover:bg-violet-100 cursor-pointer"
                          >
                            {copiedId === m.id ? (
                              <Check className="h-3 w-3" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                            {copiedId === m.id ? 'Copied' : 'Copy'}
                          </button>
                        </div>
                        <pre className="whitespace-pre-wrap font-sans leading-relaxed">
                          {m.draftMessage}
                        </pre>
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="text-xs text-slate-400 animate-pulse">
                  Analyzing workspace...
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendQuestion(input);
              }}
              className="border-t border-slate-200 p-3 flex gap-2 bg-white"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Enter your question about payments, deadlines, or reel ideas..."
                className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-violet-500 focus:outline-none"
              />
              <Button type="submit" disabled={loading || !input.trim()}>
                <Send className="h-4 w-4" />
                Ask
              </Button>
            </form>
          </Card>

          {/* Suggested Prompts */}
          <Card className="lg:col-span-4 p-5 h-fit space-y-3">
            <div className="flex items-center gap-2">
              <Wand2 className="h-4 w-4 text-violet-600" />
              <h2 className="font-display text-sm font-bold text-slate-900">
                Quick Prompts
              </h2>
            </div>
            <div className="space-y-2">
              {QUICK_PROMPTS.map((p) => (
                <button
                  key={p}
                  onClick={() => sendQuestion(p)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-left text-xs font-medium text-slate-700 hover:border-violet-300 hover:bg-violet-50/60 transition cursor-pointer"
                >
                  {p}
                </button>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* 1-TAP BRAND REPLY TEMPLATES TAB */}
      {tab === 'templates' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {templates.map((tpl) => (
              <Card key={tpl.id} className="p-5 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <h3 className="font-display text-sm font-bold text-slate-900">
                      {tpl.title}
                    </h3>
                    <Badge variant="violet">{tpl.tag}</Badge>
                  </div>
                  <pre className="whitespace-pre-wrap rounded-xl bg-slate-50 p-3 font-sans text-xs leading-relaxed text-slate-700 border border-slate-100">
                    {tpl.body}
                  </pre>
                </div>
                <div className="flex justify-end">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => copyText(tpl.id, tpl.body)}
                  >
                    {copiedId === tpl.id ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedId === tpl.id ? 'Copied!' : '1-Tap Copy'}
                  </Button>
                </div>
              </Card>
            ))}
          </div>

          <Card className="p-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newTplTitle.trim() || !newTplBody.trim()) return;
                setTemplates((prev) => [
                  {
                    id: `tpl-${Date.now()}`,
                    title: newTplTitle.trim(),
                    tag: 'Custom',
                    body: newTplBody.trim(),
                  },
                  ...prev,
                ]);
                setNewTplTitle('');
                setNewTplBody('');
              }}
              className="space-y-3"
            >
              <div className="text-xs font-bold text-slate-800">
                + Save Your Own Quick Reply Template
              </div>
              <input
                required
                value={newTplTitle}
                onChange={(e) => setNewTplTitle(e.target.value)}
                placeholder="Enter template name"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <textarea
                required
                rows={3}
                value={newTplBody}
                onChange={(e) => setNewTplBody(e.target.value)}
                placeholder="Enter your reply message"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <div className="flex justify-end">
                <Button size="sm" type="submit">
                  Save Template
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
