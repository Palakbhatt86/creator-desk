import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  type BrandRecord,
  type CollaborationRecord,
  type ContentItemRecord,
  type ContentSeriesRecord,
  type FollowUpRecord,
  type InvoiceRecord,
  type PaymentRecord,
  type ProductRecord,
  type ReminderRecord,
  type ScriptDocRecord,
  type UsageRightRecord,
} from '@/data/demoData';
import type { AffiliateRecord, ExpenseRecord } from '@/lib/calculations';

export interface AgendaTaskRecord {
  id: string;
  title: string;
  tag: string;
  priority: string;
  done: boolean;
  due: string;
}

export interface InspoRecord {
  id: string;
  title: string;
  vibe: string;
  kind: string;
  url: string;
}

export interface WorkspacePrefs {
  inApp: boolean;
  browserPush: boolean;
  emailDigest: boolean;
  whatsappAlerts: boolean;
  morningSummaryTime: string;
  eveningSummaryTime: string;
  autoCancelOnComplete: boolean;
  deadlineDaysBefore: string;
}

const INITIAL_PREFS: WorkspacePrefs = {
  inApp: true,
  browserPush: true,
  emailDigest: true,
  whatsappAlerts: false,
  morningSummaryTime: '09:00',
  eveningSummaryTime: '19:30',
  autoCancelOnComplete: true,
  deadlineDaysBefore: '3',
};

interface WorkspaceDataState {
  brands: BrandRecord[];
  collaborations: CollaborationRecord[];
  contentItems: ContentItemRecord[];
  contentSeries: ContentSeriesRecord[];
  scripts: ScriptDocRecord[];
  payments: PaymentRecord[];
  invoices: InvoiceRecord[];
  expenses: ExpenseRecord[];
  affiliates: AffiliateRecord[];
  products: ProductRecord[];
  usageRights: UsageRightRecord[];
  reminders: ReminderRecord[];
  followUps: FollowUpRecord[];
  tasks: AgendaTaskRecord[];
  inspoList: InspoRecord[];
  prefs: WorkspacePrefs;

  setBrands: (fn: (prev: BrandRecord[]) => BrandRecord[]) => void;
  setCollaborations: (
    fn: (prev: CollaborationRecord[]) => CollaborationRecord[],
  ) => void;
  setContentItems: (
    fn: (prev: ContentItemRecord[]) => ContentItemRecord[],
  ) => void;
  setContentSeries: (
    fn: (prev: ContentSeriesRecord[]) => ContentSeriesRecord[],
  ) => void;
  setScripts: (fn: (prev: ScriptDocRecord[]) => ScriptDocRecord[]) => void;
  setPayments: (fn: (prev: PaymentRecord[]) => PaymentRecord[]) => void;
  setInvoices: (fn: (prev: InvoiceRecord[]) => InvoiceRecord[]) => void;
  setExpenses: (fn: (prev: ExpenseRecord[]) => ExpenseRecord[]) => void;
  setAffiliates: (fn: (prev: AffiliateRecord[]) => AffiliateRecord[]) => void;
  setProducts: (fn: (prev: ProductRecord[]) => ProductRecord[]) => void;
  setUsageRights: (
    fn: (prev: UsageRightRecord[]) => UsageRightRecord[],
  ) => void;
  setReminders: (fn: (prev: ReminderRecord[]) => ReminderRecord[]) => void;
  setFollowUps: (fn: (prev: FollowUpRecord[]) => FollowUpRecord[]) => void;
  setTasks: (fn: (prev: AgendaTaskRecord[]) => AgendaTaskRecord[]) => void;
  setInspoList: (fn: (prev: InspoRecord[]) => InspoRecord[]) => void;
  setPrefs: (fn: (prev: WorkspacePrefs) => WorkspacePrefs) => void;
  resetAllDemoData: () => void;
}

const getInitialState = () => ({
  brands: [] as BrandRecord[],
  collaborations: [] as CollaborationRecord[],
  contentItems: [] as ContentItemRecord[],
  contentSeries: [] as ContentSeriesRecord[],
  scripts: [] as ScriptDocRecord[],
  payments: [] as PaymentRecord[],
  invoices: [] as InvoiceRecord[],
  expenses: [] as ExpenseRecord[],
  affiliates: [] as AffiliateRecord[],
  products: [] as ProductRecord[],
  usageRights: [] as UsageRightRecord[],
  reminders: [] as ReminderRecord[],
  followUps: [] as FollowUpRecord[],
  tasks: [] as AgendaTaskRecord[],
  inspoList: [] as InspoRecord[],
  prefs: INITIAL_PREFS,
});

export const useWorkspaceDataStore = create<WorkspaceDataState>()(
  persist(
    (set) => ({
      ...getInitialState(),
      setBrands: (fn) => set((s) => ({ brands: fn(s.brands) })),
      setCollaborations: (fn) =>
        set((s) => ({ collaborations: fn(s.collaborations) })),
      setContentItems: (fn) =>
        set((s) => ({ contentItems: fn(s.contentItems) })),
      setContentSeries: (fn) =>
        set((s) => ({ contentSeries: fn(s.contentSeries) })),
      setScripts: (fn) => set((s) => ({ scripts: fn(s.scripts) })),
      setPayments: (fn) => set((s) => ({ payments: fn(s.payments) })),
      setInvoices: (fn) => set((s) => ({ invoices: fn(s.invoices) })),
      setExpenses: (fn) => set((s) => ({ expenses: fn(s.expenses) })),
      setAffiliates: (fn) => set((s) => ({ affiliates: fn(s.affiliates) })),
      setProducts: (fn) => set((s) => ({ products: fn(s.products) })),
      setUsageRights: (fn) => set((s) => ({ usageRights: fn(s.usageRights) })),
      setReminders: (fn) => set((s) => ({ reminders: fn(s.reminders) })),
      setFollowUps: (fn) => set((s) => ({ followUps: fn(s.followUps) })),
      setTasks: (fn) => set((s) => ({ tasks: fn(s.tasks) })),
      setInspoList: (fn) => set((s) => ({ inspoList: fn(s.inspoList) })),
      setPrefs: (fn) => set((s) => ({ prefs: fn(s.prefs) })),
      resetAllDemoData: () => set(getInitialState()),
    }),
    {
      name: 'creator-desk-workspace-data-live-v2',
    },
  ),
);
