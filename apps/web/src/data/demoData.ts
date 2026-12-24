export interface ContentSeriesRecord {
  id: string;
  name: string;
  description?: string | null;
  color: string;
  platform: string;
  cadence?: string | null;
  _count?: { contents: number };
}

export interface ContentItemRecord {
  id: string;
  title: string;
  category?: string | null;
  platform: string;
  contentType: string;
  status:
    | 'IDEA'
    | 'SCRIPT'
    | 'SHOOTING'
    | 'EDITING'
    | 'REVIEW'
    | 'APPROVED'
    | 'SCHEDULED'
    | 'PUBLISHED'
    | 'ARCHIVED';
  hook?: string | null;
  script?: string | null;
  caption?: string | null;
  hashtags: string[];
  referenceUrl?: string | null;
  notes?: string | null;
  scheduledAt?: string | null;
  publishedAt?: string | null;
  publishedUrl?: string | null;
  views?: number | null;
  likes?: number | null;
  comments?: number | null;
  shares?: number | null;
  saves?: number | null;
  reach?: number | null;
  followersGained?: number | null;
  seriesId?: string | null;
  series?: { id: string; name: string; color: string } | null;
  collaboration?: {
    id: string;
    title: string;
    brand: { name: string };
  } | null;
}

export interface ScriptDocRecord {
  id: string;
  title: string;
  kind: 'SCRIPT' | 'HOOK' | 'CAPTION' | 'HASHTAG_SET' | 'TEMPLATE' | 'VOICEOVER';
  category?: string | null;
  content: string;
  tags: string[];
  notes?: string | null;
  isPinned: boolean;
  version: number;
  updatedAt: string;
}

const today = new Date();
const addDays = (days: number) => {
  const d = new Date(today);
  d.setDate(d.getDate() + days);
  return d.toISOString();
};

export const DEMO_SERIES: ContentSeriesRecord[] = [
  {
    id: 'ser-1',
    name: 'Chatpata Lip Combo Series',
    description: 'High-retention desi lip combo tutorials & wear tests',
    color: '#EC4899',
    platform: 'INSTAGRAM',
    cadence: 'Every Tuesday',
    _count: { contents: 2 },
  },
  {
    id: 'ser-2',
    name: 'PR Diaries',
    description: 'Aesthetic unboxing & honest first impressions of brand PR',
    color: '#7C3AED',
    platform: 'INSTAGRAM',
    cadence: 'Twice a week',
    _count: { contents: 2 },
  },
  {
    id: 'ser-3',
    name: 'Paisa Mat Fuko',
    description: 'De-influencing viral beauty & lifestyle products',
    color: '#F59E0B',
    platform: 'INSTAGRAM',
    cadence: 'Every Friday',
    _count: { contents: 1 },
  },
  {
    id: 'ser-4',
    name: 'Daily Yapping',
    description: 'Relatable GRWM & shopping addiction storytimes',
    color: '#0EA5E9',
    platform: 'YOUTUBE',
    cadence: '3x a week',
    _count: { contents: 1 },
  },
  {
    id: 'ser-5',
    name: 'Outfit of the Week',
    description: 'Styled transitional looks with links in broadcast channel',
    color: '#10B981',
    platform: 'INSTAGRAM',
    cadence: 'Every Sunday',
    _count: { contents: 1 },
  },
];

export const DEMO_CONTENT: ContentItemRecord[] = [
  {
    id: 'cnt-1',
    title: 'Viral ₹299 Brown Lip Liner + Gloss Combo',
    category: 'Beauty',
    platform: 'INSTAGRAM',
    contentType: 'REEL',
    status: 'SCHEDULED',
    hook: 'Stop spending ₹2,500 on lip combos when this ₹299 combo lasts through chai & samosa.',
    script:
      '0:00 Hook while applying liner\n0:05 Show shade name close-up\n0:12 Chai cup transfer test\n0:22 Final glossy reveal + CTA: comment COMBO',
    caption: 'Brown girls, this combo is literally undefeated. Comment "COMBO" for direct links!',
    hashtags: ['#LipCombo', '#IndianBeauty', '#BudgetBeauty', '#ChatpataLipCombo'],
    scheduledAt: addDays(1),
    seriesId: 'ser-1',
    series: { id: 'ser-1', name: 'Chatpata Lip Combo Series', color: '#EC4899' },
  },
  {
    id: 'cnt-2',
    title: 'Nykaa Pink Box PR Unboxing & Honest Wear Test',
    category: 'Beauty',
    platform: 'INSTAGRAM',
    contentType: 'REEL',
    status: 'EDITING',
    hook: 'Nykaa sent me a 6kg PR box — let’s see what’s actually worth your money.',
    script:
      '0:00 Box reveal ASMR\n0:08 Swatch top 3 launches\n0:20 Honest verdict on each product',
    caption: 'Unboxing the newest Pink Box! Which shade should I test next?',
    hashtags: ['#PRDiaries', '#NykaaPR', '#Unboxing'],
    scheduledAt: addDays(3),
    seriesId: 'ser-2',
    series: { id: 'ser-2', name: 'PR Diaries', color: '#7C3AED' },
    collaboration: {
      id: 'col-1',
      title: 'Nykaa Winter Glow Campaign',
      brand: { name: 'Nykaa' },
    },
  },
  {
    id: 'cnt-3',
    title: '5 Viral Skincare Products You Do NOT Need',
    category: 'Lifestyle',
    platform: 'INSTAGRAM',
    contentType: 'REEL',
    status: 'SHOOTING',
    hook: 'Paisa mat fuko! Here are 5 hyped products sitting unused on my vanity.',
    script: 'Fast-paced de-influencing list with budget swaps for each.',
    caption: 'Saving your wallet one reel at a time. Save this before the next sale!',
    hashtags: ['#PaisaMatFuko', '#Deinfluencing', '#SkincareIndia'],
    scheduledAt: addDays(5),
    seriesId: 'ser-3',
    series: { id: 'ser-3', name: 'Paisa Mat Fuko', color: '#F59E0B' },
  },
  {
    id: 'cnt-4',
    title: 'GRWM: Why My Cart Always Has 27 Items at 2 AM',
    category: 'Yapping',
    platform: 'YOUTUBE',
    contentType: 'SHORT',
    status: 'SCRIPT',
    hook: 'Tell me I am not the only one who adds ₹18,000 worth of clothes to cart just to close the app.',
    script: 'Casual coffee-in-hand yapping while doing base makeup.',
    caption: 'Late night window shopping is my cardio.',
    hashtags: ['#DailyYapping', '#GRWM', '#Relatable'],
    scheduledAt: addDays(6),
    seriesId: 'ser-4',
    series: { id: 'ser-4', name: 'Daily Yapping', color: '#0EA5E9' },
  },
  {
    id: 'cnt-5',
    title: 'Dot & Key Barrier Repair Winter Routine (Paid)',
    category: 'UGC',
    platform: 'INSTAGRAM',
    contentType: 'REEL',
    status: 'REVIEW',
    hook: 'My dry winter skin literally thanked me after 7 days of this 3-step barrier routine.',
    script: 'Brand brief deliverables: 1 Reel + 3 Stories with swipe-up link.',
    caption: 'Ad | Winter skin rescue with @dotandkey.skincare',
    hashtags: ['#DotAndKey', '#WinterSkincare', '#Ad'],
    scheduledAt: addDays(2),
    collaboration: {
      id: 'col-2',
      title: 'Dot & Key Barrier Repair Launch',
      brand: { name: 'Dot & Key' },
    },
  },
  {
    id: 'cnt-6',
    title: 'Cozy Neutral Brunch Fit + Accessories Breakdown',
    category: 'Fashion',
    platform: 'INSTAGRAM',
    contentType: 'CAROUSEL',
    status: 'IDEA',
    hook: 'How to look effortlessly put-together in 10 minutes flat.',
    hashtags: ['#OOTW', '#MinimalStyle'],
    seriesId: 'ser-5',
    series: { id: 'ser-5', name: 'Outfit of the Week', color: '#10B981' },
  },
  {
    id: 'cnt-7',
    title: 'Spicy Plum Berry Lip Combo (Viral Ep. 12)',
    category: 'Beauty',
    platform: 'INSTAGRAM',
    contentType: 'REEL',
    status: 'PUBLISHED',
    hook: 'The berry lip combo that got me 400 DMs in 3 hours.',
    caption: 'Episode 12 of Chatpata Lip Combos is here!',
    hashtags: ['#ChatpataLipCombo', '#BerryLips'],
    publishedAt: addDays(-3),
    scheduledAt: addDays(-3),
    views: 184200,
    likes: 14800,
    comments: 612,
    shares: 3420,
    saves: 8910,
    reach: 162400,
    followersGained: 1240,
    seriesId: 'ser-1',
    series: { id: 'ser-1', name: 'Chatpata Lip Combo Series', color: '#EC4899' },
  },
];

export const DEMO_SCRIPTS: ScriptDocRecord[] = [
  {
    id: 'scr-1',
    title: 'High-Retention De-Influencing Hook Bank',
    kind: 'HOOK',
    category: 'Beauty & Lifestyle',
    content:
      '1. "Paisa mat fuko! Stop buying this viral product until you see the wear test."\n2. "I tested ₹15,000 worth of PR so you only spend ₹499."\n3. "Unpopular opinion: this bestseller broke me out in 48 hours."\n4. "If you have brown skin, skip shade 03 and get THIS instead."',
    tags: ['hooks', 'viral', 'beauty'],
    notes: 'Works best with 1.5s text overlay + zoom cut.',
    isPinned: true,
    version: 3,
    updatedAt: addDays(-1),
  },
  {
    id: 'scr-2',
    title: 'Nykaa Winter Glow — Brand Campaign Script',
    kind: 'SCRIPT',
    category: 'Brand Deal',
    content:
      '[0:00 - 0:03] HOOK: "Winter dullness is cancelled — here’s my 60-second glass skin prep."\n[0:03 - 0:15] PROBLEM/DEMO: Apply serum on bare skin in natural window light.\n[0:15 - 0:28] TEXTURE SHOT: Macro close-up of dewy finish, zero white cast.\n[0:28 - 0:35] CTA: "Shop the Pink Winter Sale using code PALAK15."',
    tags: ['nykaa', 'paid', 'reel-script'],
    notes: 'Brand requires logo visible in first 5 seconds.',
    isPinned: true,
    version: 2,
    updatedAt: addDays(-2),
  },
  {
    id: 'scr-3',
    title: 'Sponsored Reel Caption Template (ManyChat CTA)',
    kind: 'CAPTION',
    category: 'Templates',
    content:
      'Honestly obsessed with how [PRODUCT] sits under makeup all day ✨\n\nComment "[KEYWORD]" and I’ll DM you the direct shade link + my discount code!\n\n#Ad #[BrandName] #IndianCreator #BeautyFinds',
    tags: ['caption', 'manychat', 'cta'],
    notes: 'Pair with ManyChat auto-DM trigger.',
    isPinned: false,
    version: 1,
    updatedAt: addDays(-4),
  },
  {
    id: 'scr-4',
    title: 'Beauty + Lifestyle Core Hashtag Pack',
    kind: 'HASHTAG_SET',
    category: 'Beauty',
    content:
      '#IndianBeautyCreator #MakeupIndia #SkincareIndia #BrownGirlMakeup #GRWMIndia #CreatorLife #ContentCreatorIndia',
    tags: ['hashtags', 'instagram'],
    isPinned: false,
    version: 1,
    updatedAt: addDays(-6),
  },
];

export const DEMO_DASHBOARD = {
  activeDeals: 7,
  totalDeals: 18,
  totalBrands: 24,
  pendingDeliverables: 5,
  bookedRevenue: 145000,
  receivedRevenue: 98500,
  pendingPayments: 46500,
  monthlyEarnings: 62000,
  barterValue: 28000,
  pipelineCounts: {
    INQUIRY: 3,
    NEGOTIATION: 2,
    CONFIRMED: 2,
    IN_PROGRESS: 3,
    DRAFT_SUBMITTED: 1,
    PAYMENT_PENDING: 2,
    COMPLETED: 5,
  },
  upcomingDeliverables: [
    {
      id: 'del-1',
      title: '1x Instagram Reel + 3 Stories',
      type: 'INSTAGRAM_REEL',
      status: 'EDITING',
      publishDeadline: addDays(2),
      submissionDeadline: addDays(1),
      collaborationId: 'col-2',
      collaborationTitle: 'Barrier Repair Winter Launch',
      brandName: 'Dot & Key',
    },
    {
      id: 'del-2',
      title: 'Pink Box Unboxing Reel',
      type: 'INSTAGRAM_REEL',
      status: 'SHOOTING',
      publishDeadline: addDays(4),
      submissionDeadline: addDays(3),
      collaborationId: 'col-1',
      collaborationTitle: 'Winter Glow Campaign',
      brandName: 'Nykaa',
    },
    {
      id: 'del-3',
      title: 'UGC Product Demo Video (30s)',
      type: 'UGC_VIDEO',
      status: 'SCRIPTING',
      publishDeadline: addDays(6),
      submissionDeadline: addDays(5),
      collaborationId: 'col-3',
      collaborationTitle: 'SPF 50 Invisible Gel UGC',
      brandName: 'Minimalist',
    },
  ],
  recentActivity: [
    {
      id: 'act-1',
      entityType: 'Payment',
      entityId: 'p1',
      action: 'Received ₹25,000 from Nykaa (UTR #44912)',
      createdAt: addDays(0),
    },
    {
      id: 'act-2',
      entityType: 'Collaboration',
      entityId: 'c2',
      action: 'Moved Dot & Key deal to Draft Submitted',
      createdAt: addDays(-1),
    },
    {
      id: 'act-3',
      entityType: 'PR Package',
      entityId: 'pr1',
      action: 'Rare Beauty PR Box marked Delivered',
      createdAt: addDays(-2),
    },
  ],
};

export const DEMO_EARNINGS_CHART = [
  { month: 'Jul', paid: 38000, pending: 6000 },
  { month: 'Aug', paid: 52000, pending: 9000 },
  { month: 'Sep', paid: 48000, pending: 12000 },
  { month: 'Oct', paid: 71000, pending: 15000 },
  { month: 'Nov', paid: 84000, pending: 18500 },
  { month: 'Dec', paid: 62000, pending: 46500 },
];

export const DEMO_AGENDA_TASKS = [
  {
    id: 't-1',
    title: 'Submit Dot & Key draft reel by 5:00 PM',
    tag: 'Submission',
    priority: 'HIGH',
    done: false,
    due: 'Today, 5:00 PM',
  },
  {
    id: 't-2',
    title: 'Follow up with Plum Goodness on ₹15,000 invoice',
    tag: 'Payment',
    priority: 'HIGH',
    done: false,
    due: 'Today',
  },
  {
    id: 't-3',
    title: 'Film Chatpata Lip Combo Ep. 13 B-roll',
    tag: 'Content',
    priority: 'MEDIUM',
    done: true,
    due: 'Today',
  },
  {
    id: 't-4',
    title: 'Check Rare Beauty PR courier tracking',
    tag: 'PR',
    priority: 'LOW',
    done: false,
    due: 'Tomorrow',
  },
];

export interface BrandContactRecord {
  id: string;
  name: string;
  role?: string | null;
  email?: string | null;
  phone?: string | null;
  instagram?: string | null;
  isPrimary: boolean;
}

export interface BrandRecord {
  id: string;
  name: string;
  category?: string | null;
  website?: string | null;
  instagramHandle?: string | null;
  agencyName?: string | null;
  relationshipStatus: 'PROSPECT' | 'ACTIVE' | 'PAST' | 'DO_NOT_WORK';
  notes?: string | null;
  contacts?: BrandContactRecord[];
  _count?: { collaborations: number };
  totalRevenue?: number;
}

export interface DeliverableRecord {
  id: string;
  title: string;
  type:
    | 'INSTAGRAM_REEL'
    | 'INSTAGRAM_STORY'
    | 'INSTAGRAM_POST'
    | 'YOUTUBE_VIDEO'
    | 'YOUTUBE_SHORTS'
    | 'UGC_VIDEO'
    | 'RAW_FOOTAGE'
    | 'PRODUCT_PHOTOGRAPHY'
    | 'OTHER';
  platform: string;
  quantity: number;
  submissionDeadline?: string | null;
  publishDeadline?: string | null;
  status:
    | 'PENDING'
    | 'SCRIPTING'
    | 'SHOOTING'
    | 'EDITING'
    | 'DRAFT_SUBMITTED'
    | 'REVISION_REQUESTED'
    | 'APPROVED'
    | 'PUBLISHED';
  draftUrl?: string | null;
  liveUrl?: string | null;
  brandFeedback?: string | null;
}

export interface CollaborationRecord {
  id: string;
  brandId: string;
  collabCode?: string | null;
  title: string;
  type: 'PAID' | 'BARTER' | 'PR' | 'UGC' | 'AFFILIATE';
  platform: string;
  stage:
    | 'INQUIRY'
    | 'NEGOTIATION'
    | 'CONFIRMED'
    | 'IN_PROGRESS'
    | 'DRAFT_SUBMITTED'
    | 'APPROVAL'
    | 'PUBLISHED'
    | 'PAYMENT_PENDING'
    | 'COMPLETED'
    | 'REJECTED'
    | 'CANCELLED'
    | 'ON_HOLD';
  offeredAmount?: number | string | null;
  finalAmount?: number | string | null;
  barterValue?: number | string | null;
  currency: string;
  startDate?: string | null;
  endDate?: string | null;
  brief?: string | null;
  notes?: string | null;
  trackerMeta?: Record<string, any> | null;
  brand: {
    id: string;
    name: string;
    category?: string | null;
    instagramHandle?: string | null;
    contacts?: BrandContactRecord[];
  };
  deliverables: DeliverableRecord[];
}

export const DEMO_BRANDS: BrandRecord[] = [
  {
    id: 'br-1',
    name: 'Nykaa',
    category: 'Beauty & Cosmetics',
    website: 'https://nykaa.com',
    instagramHandle: '@mynykaa',
    agencyName: 'Monk Entertainment',
    relationshipStatus: 'ACTIVE',
    notes: 'Fast approvals, Net-30 payment terms. Loves lip combo & winter glow reels.',
    contacts: [
      {
        id: 'bc-1',
        name: 'Ananya Verma',
        role: 'Influencer Partnerships Lead',
        email: 'ananya.verma@nykaa.com',
        phone: '+91 98201 44210',
        instagram: '@ananyaverma',
        isPrimary: true,
      },
    ],
    _count: { collaborations: 4 },
    totalRevenue: 95000,
  },
  {
    id: 'br-2',
    name: 'Dot & Key',
    category: 'Skincare',
    website: 'https://dotandkey.com',
    instagramHandle: '@dotandkey.skincare',
    agencyName: 'Direct Brand Team',
    relationshipStatus: 'ACTIVE',
    notes: 'Prefers natural window light demos + 30-day organic usage rights.',
    contacts: [
      {
        id: 'bc-2',
        name: 'Riya Mehta',
        role: 'Brand Marketing Manager',
        email: 'riya@dotandkey.com',
        phone: '+91 98310 55129',
        isPrimary: true,
      },
    ],
    _count: { collaborations: 3 },
    totalRevenue: 62000,
  },
  {
    id: 'br-3',
    name: 'Minimalist',
    category: 'Skincare & UGC',
    website: 'https://beminimalist.co',
    instagramHandle: '@beminimalist__',
    agencyName: 'Direct UGC Team',
    relationshipStatus: 'ACTIVE',
    notes: 'High-converting UGC whitelisting campaigns. Always negotiate usage duration.',
    contacts: [
      {
        id: 'bc-3',
        name: 'Kabir Jain',
        role: 'Performance Creative Lead',
        email: 'kabir@beminimalist.co',
        isPrimary: true,
      },
    ],
    _count: { collaborations: 2 },
    totalRevenue: 36000,
  },
  {
    id: 'br-4',
    name: 'Plum Goodness',
    category: 'Clean Beauty',
    website: 'https://plumgoodness.com',
    instagramHandle: '@plumgoodness',
    agencyName: 'Klients Media',
    relationshipStatus: 'ACTIVE',
    notes: 'Follow up on invoice after 15 days. Great holiday gift PR drops.',
    contacts: [
      {
        id: 'bc-4',
        name: 'Sneha Kulkarni',
        role: 'Account Executive',
        email: 'sneha@klientsmedia.in',
        isPrimary: true,
      },
    ],
    _count: { collaborations: 2 },
    totalRevenue: 30000,
  },
  {
    id: 'br-5',
    name: 'Rare Beauty India',
    category: 'Luxury Makeup',
    website: 'https://sephora.in',
    instagramHandle: '@rarebeauty',
    agencyName: 'Sephora India PR',
    relationshipStatus: 'PROSPECT',
    notes: 'On PR list — pitch paid Q1 Soft Pinch Luminous Blush campaign.',
    contacts: [
      {
        id: 'bc-5',
        name: 'Meera Kapoor',
        role: 'PR Coordinator',
        email: 'meera@sephorapr.in',
        isPrimary: true,
      },
    ],
    _count: { collaborations: 1 },
    totalRevenue: 0,
  },
];

export const DEMO_COLLABORATIONS: CollaborationRecord[] = [
  {
    id: 'col-1',
    brandId: 'br-1',
    title: 'Nykaa Winter Glow Pink Box Campaign',
    type: 'PAID',
    platform: 'INSTAGRAM',
    stage: 'IN_PROGRESS',
    offeredAmount: 30000,
    finalAmount: 38000,
    currency: 'INR',
    startDate: addDays(-4),
    endDate: addDays(6),
    brief: '1x 45-sec Instagram Reel showcasing 3 hero winter skincare products + 2 Stories with coupon code PALAK15. 30-day organic repost rights.',
    notes: '50% advance received. Final 50% due Net-15 post-publishing.',
    brand: {
      id: 'br-1',
      name: 'Nykaa',
      category: 'Beauty & Cosmetics',
      instagramHandle: '@mynykaa',
      contacts: DEMO_BRANDS[0].contacts,
    },
    deliverables: [
      {
        id: 'del-101',
        title: 'Pink Box Unboxing & Glow Reel',
        type: 'INSTAGRAM_REEL',
        platform: 'INSTAGRAM',
        quantity: 1,
        submissionDeadline: addDays(2),
        publishDeadline: addDays(4),
        status: 'EDITING',
      },
      {
        id: 'del-102',
        title: 'Swipe-Up Discount Code Stories',
        type: 'INSTAGRAM_STORY',
        platform: 'INSTAGRAM',
        quantity: 2,
        submissionDeadline: addDays(4),
        publishDeadline: addDays(5),
        status: 'PENDING',
      },
    ],
  },
  {
    id: 'col-2',
    brandId: 'br-2',
    title: 'Dot & Key Barrier Repair Winter Launch',
    type: 'PAID',
    platform: 'INSTAGRAM',
    stage: 'DRAFT_SUBMITTED',
    offeredAmount: 22000,
    finalAmount: 28000,
    currency: 'INR',
    startDate: addDays(-7),
    endDate: addDays(3),
    brief: '1x GRWM Reel featuring Barrier Repair Ceramide Cream + 3 Stories. No competitor skincare mentions for 14 days.',
    notes: 'Draft link sent to Riya — awaiting final approval.',
    brand: {
      id: 'br-2',
      name: 'Dot & Key',
      category: 'Skincare',
      instagramHandle: '@dotandkey.skincare',
      contacts: DEMO_BRANDS[1].contacts,
    },
    deliverables: [
      {
        id: 'del-201',
        title: 'Winter Barrier Routine Reel',
        type: 'INSTAGRAM_REEL',
        platform: 'INSTAGRAM',
        quantity: 1,
        submissionDeadline: addDays(0),
        publishDeadline: addDays(2),
        status: 'DRAFT_SUBMITTED',
        draftUrl: 'https://drive.google.com/file/d/demo-draft',
      },
    ],
  },
  {
    id: 'col-3',
    brandId: 'br-3',
    title: 'SPF 50 Invisible Gel — 2x UGC Ads',
    type: 'UGC',
    platform: 'INSTAGRAM',
    stage: 'CONFIRMED',
    offeredAmount: 18000,
    finalAmount: 22000,
    currency: 'INR',
    startDate: addDays(0),
    endDate: addDays(9),
    brief: '2x raw vertical UGC videos (30s each) with 2 alternate hooks for Meta paid ads. 60-day paid usage rights included.',
    notes: 'Products arrived yesterday. Shoot scheduled for Thursday.',
    brand: {
      id: 'br-3',
      name: 'Minimalist',
      category: 'Skincare & UGC',
      instagramHandle: '@beminimalist__',
      contacts: DEMO_BRANDS[2].contacts,
    },
    deliverables: [
      {
        id: 'del-301',
        title: 'UGC Demo Video #1 (No White Cast)',
        type: 'UGC_VIDEO',
        platform: 'INSTAGRAM',
        quantity: 2,
        submissionDeadline: addDays(5),
        publishDeadline: addDays(8),
        status: 'SCRIPTING',
      },
    ],
  },
  {
    id: 'col-4',
    brandId: 'br-4',
    title: 'Plum Vanilla Caramello Holiday Reel',
    type: 'PAID',
    platform: 'INSTAGRAM',
    stage: 'PAYMENT_PENDING',
    offeredAmount: 15000,
    finalAmount: 15000,
    currency: 'INR',
    startDate: addDays(-18),
    endDate: addDays(-5),
    brief: '1x Fragrance Layering Reel + Story link.',
    notes: 'Published with 142K views! Invoice #INV-2026-019 sent — follow up today.',
    brand: {
      id: 'br-4',
      name: 'Plum Goodness',
      category: 'Clean Beauty',
      instagramHandle: '@plumgoodness',
      contacts: DEMO_BRANDS[3].contacts,
    },
    deliverables: [
      {
        id: 'del-401',
        title: 'Vanilla Caramello Layering Reel',
        type: 'INSTAGRAM_REEL',
        platform: 'INSTAGRAM',
        quantity: 1,
        publishDeadline: addDays(-5),
        status: 'PUBLISHED',
        liveUrl: 'https://instagram.com/reel/demo',
      },
    ],
  },
  {
    id: 'col-5',
    brandId: 'br-5',
    title: 'Rare Beauty Soft Pinch Holiday PR Drop',
    type: 'PR',
    platform: 'INSTAGRAM',
    stage: 'NEGOTIATION',
    offeredAmount: 0,
    barterValue: 14500,
    currency: 'INR',
    startDate: addDays(2),
    endDate: addDays(14),
    brief: 'PR gifting box + pitching paid YouTube Shorts add-on (₹25,000).',
    notes: 'Sent rate card + media kit on Tuesday. Waiting for Sephora PR reply.',
    brand: {
      id: 'br-5',
      name: 'Rare Beauty India',
      category: 'Luxury Makeup',
      instagramHandle: '@rarebeauty',
      contacts: DEMO_BRANDS[4].contacts,
    },
    deliverables: [
      {
        id: 'del-501',
        title: 'PR Unboxing Story Sequence',
        type: 'INSTAGRAM_STORY',
        platform: 'INSTAGRAM',
        quantity: 3,
        publishDeadline: addDays(10),
        status: 'PENDING',
      },
    ],
  },
  {
    id: 'col-6',
    brandId: 'br-1',
    title: 'Nykaa New Year Glam Lip Combo Integration',
    type: 'PAID',
    platform: 'YOUTUBE',
    stage: 'INQUIRY',
    offeredAmount: 32000,
    currency: 'INR',
    brief: 'Inbound inquiry for 60s YouTube Shorts + Instagram Reel cross-post.',
    notes: 'Counter-offer ₹42,000 for cross-platform bundle.',
    brand: {
      id: 'br-1',
      name: 'Nykaa',
      category: 'Beauty & Cosmetics',
      instagramHandle: '@mynykaa',
      contacts: DEMO_BRANDS[0].contacts,
    },
    deliverables: [],
  },
  {
    id: 'col-7',
    brandId: 'br-3',
    title: 'Minimalist Autumn UGC Bundle',
    type: 'UGC',
    platform: 'INSTAGRAM',
    stage: 'COMPLETED',
    offeredAmount: 18000,
    finalAmount: 22000,
    currency: 'INR',
    startDate: addDays(-28),
    endDate: addDays(-12),
    brief: '2x Vertical UGC videos + 60-day paid usage rights.',
    notes: 'Delivered, published, and settled in full via IMPS.',
    brand: {
      id: 'br-3',
      name: 'Minimalist',
      category: 'Skincare & UGC',
      instagramHandle: '@beminimalist__',
      contacts: DEMO_BRANDS[2].contacts,
    },
    deliverables: [
      {
        id: 'del-701',
        title: '2x Vertical UGC Product Videos',
        type: 'UGC_VIDEO',
        platform: 'INSTAGRAM',
        quantity: 2,
        publishDeadline: addDays(-14),
        status: 'PUBLISHED',
      },
    ],
  },
  {
    id: 'col-8',
    brandId: 'br-2',
    title: 'Dot & Key Vitamin C Glow Reel',
    type: 'PAID',
    platform: 'INSTAGRAM',
    stage: 'COMPLETED',
    offeredAmount: 20000,
    finalAmount: 24000,
    currency: 'INR',
    startDate: addDays(-35),
    endDate: addDays(-20),
    brief: '1x Morning Skincare Reel + 2 Stories.',
    notes: '210K views! Paid in full.',
    brand: {
      id: 'br-2',
      name: 'Dot & Key',
      category: 'Skincare',
      instagramHandle: '@dotandkey.skincare',
      contacts: DEMO_BRANDS[1].contacts,
    },
    deliverables: [
      {
        id: 'del-801',
        title: 'Vitamin C Morning Glow Reel',
        type: 'INSTAGRAM_REEL',
        platform: 'INSTAGRAM',
        quantity: 1,
        publishDeadline: addDays(-20),
        status: 'PUBLISHED',
      },
    ],
  },
];

export interface ReminderRecord {
  id: string;
  title: string;
  message?: string | null;
  scheduledAt: string;
  snoozedUntil?: string | null;
  channel: 'IN_APP' | 'PUSH' | 'EMAIL' | 'CALENDAR';
  status: 'SCHEDULED' | 'SENT' | 'SNOOZED' | 'DISMISSED' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
  category?: string;
}

export interface FollowUpRecord {
  id: string;
  collaborationId: string;
  brandName?: string | null;
  collaborationTitle?: string | null;
  reason: string;
  notes?: string | null;
  scheduledAt: string;
  status: 'PENDING' | 'COMPLETED' | 'SNOOZED' | 'CANCELLED';
  collaboration?: {
    title: string;
    brand: { name: string };
  };
}

export interface PaymentRecord {
  id: string;
  collaborationId: string;
  brandName?: string | null;
  collaborationTitle?: string | null;
  totalAmount: number | string;
  tdsAmount: number | string;
  gstAmount: number | string;
  currency: string;
  paymentTermsDay?: number | null;
  dueDate?: string | null;
  status: 'NOT_INVOICED' | 'INVOICE_SENT' | 'PENDING' | 'PARTIALLY_PAID' | 'PAID' | 'OVERDUE';
  notes?: string | null;
  collaboration?: {
    title: string;
    brand: { name: string };
  };
  transactions: {
    id: string;
    amount: number | string;
    paidAt: string;
    reference?: string | null;
  }[];
}

export interface InvoiceRecord {
  id: string;
  collaborationId: string;
  brandName?: string | null;
  collaborationTitle?: string | null;
  invoiceNumber: string;
  subtotal: number | string;
  taxAmount: number | string;
  tdsAmount: number | string;
  totalAmount: number | string;
  currency: string;
  issuedAt: string;
  dueDate: string;
  status: 'DRAFT' | 'SENT' | 'PARTIALLY_PAID' | 'PAID' | 'OVERDUE' | 'CANCELLED';
  collaboration?: {
    title: string;
    brand: { name: string };
  };
  items: {
    id: string;
    description: string;
    quantity: number;
    unitPrice: number | string;
    lineTotal: number | string;
  }[];
}

export interface ProductRecord {
  id: string;
  brandId?: string | null;
  brandName?: string | null;
  collaborationId?: string | null;
  name: string;
  category: 'PR_PACKAGE' | 'GIFTED' | 'BARTER';
  estimatedValue?: number | string | null;
  trackingNumber?: string | null;
  expectedDeliveryDate?: string | null;
  deliveredAt?: string | null;
  postingObligation: boolean;
  trackerMeta?: Record<string, any> | null;
  brand?: { id: string; name: string } | null;
  collaboration?: { id: string; title: string } | null;
}

export const DEMO_REMINDERS: ReminderRecord[] = [
  {
    id: 'rem-1',
    title: 'Submit Dot & Key Winter Barrier Reel draft',
    message: 'Submission deadline is today at 5:00 PM. Auto-reminder created from campaign deliverable.',
    scheduledAt: addDays(0),
    channel: 'IN_APP',
    status: 'SCHEDULED',
    category: 'Submission',
  },
  {
    id: 'rem-2',
    title: 'Follow up with Plum Goodness on ₹15,000 overdue invoice',
    message: 'Invoice #INV-2026-019 is 3 days past Net-15 due date.',
    scheduledAt: addDays(0),
    channel: 'EMAIL',
    status: 'SCHEDULED',
    category: 'Payment',
  },
  {
    id: 'rem-3',
    title: 'Nykaa Winter Glow Reel publishing deadline (in 2 days)',
    message: 'Remember to include coupon code PALAK15 in caption & stories.',
    scheduledAt: addDays(2),
    channel: 'PUSH',
    status: 'SCHEDULED',
    category: 'Publishing',
  },
  {
    id: 'rem-4',
    title: 'Minimalist 60-day paid ad usage rights expiring soon',
    message: 'Send renewal quote (₹12,000 / 30 days) before usage expires.',
    scheduledAt: addDays(5),
    channel: 'IN_APP',
    status: 'SCHEDULED',
    category: 'Contract',
  },
  {
    id: 'rem-5',
    title: 'Check Rare Beauty PR courier tracking',
    message: 'BlueDart AWB #88392014 expected tomorrow.',
    scheduledAt: addDays(1),
    channel: 'IN_APP',
    status: 'SCHEDULED',
    category: 'PR',
  },
];

export const DEMO_FOLLOW_UPS: FollowUpRecord[] = [
  {
    id: 'fu-1',
    collaborationId: 'col-5',
    reason: 'Follow up on Rare Beauty Q1 paid Shorts pitch',
    notes: 'Sent media kit + rate card on Tuesday. Nudge Meera if no reply by Friday.',
    scheduledAt: addDays(1),
    status: 'PENDING',
    collaboration: {
      title: 'Rare Beauty Soft Pinch Holiday PR Drop',
      brand: { name: 'Rare Beauty India' },
    },
  },
  {
    id: 'fu-2',
    collaborationId: 'col-4',
    reason: 'Payment follow-up for INV-2026-019 (₹15,000)',
    notes: 'Send polite WhatsApp + email reminder to Sneha at Klients Media.',
    scheduledAt: addDays(0),
    status: 'PENDING',
    collaboration: {
      title: 'Plum Vanilla Caramello Holiday Reel',
      brand: { name: 'Plum Goodness' },
    },
  },
  {
    id: 'fu-3',
    collaborationId: 'col-2',
    reason: 'Check brand approval on submitted Dot & Key draft',
    notes: 'Draft uploaded to Drive link yesterday.',
    scheduledAt: addDays(1),
    status: 'PENDING',
    collaboration: {
      title: 'Dot & Key Barrier Repair Winter Launch',
      brand: { name: 'Dot & Key' },
    },
  },
];

export const DEMO_PAYMENTS: PaymentRecord[] = [
  {
    id: 'pay-1',
    collaborationId: 'col-1',
    totalAmount: 38000,
    tdsAmount: 3800,
    gstAmount: 0,
    currency: 'INR',
    paymentTermsDay: 15,
    dueDate: addDays(12),
    status: 'PARTIALLY_PAID',
    notes: '50% advance received via NEFT; balance on publishing.',
    collaboration: {
      title: 'Nykaa Winter Glow Pink Box Campaign',
      brand: { name: 'Nykaa' },
    },
    transactions: [
      {
        id: 'tx-1',
        amount: 19000,
        paidAt: addDays(-3),
        reference: 'UTR-NYK-449120',
      },
    ],
  },
  {
    id: 'pay-2',
    collaborationId: 'col-4',
    totalAmount: 15000,
    tdsAmount: 1500,
    gstAmount: 0,
    currency: 'INR',
    paymentTermsDay: 15,
    dueDate: addDays(-3),
    status: 'OVERDUE',
    notes: 'Invoice sent 18 days ago — follow up today.',
    collaboration: {
      title: 'Plum Vanilla Caramello Holiday Reel',
      brand: { name: 'Plum Goodness' },
    },
    transactions: [],
  },
  {
    id: 'pay-3',
    collaborationId: 'col-2',
    totalAmount: 28000,
    tdsAmount: 2800,
    gstAmount: 0,
    currency: 'INR',
    paymentTermsDay: 30,
    dueDate: addDays(22),
    status: 'PENDING',
    notes: 'Invoice will be triggered after draft approval.',
    collaboration: {
      title: 'Dot & Key Barrier Repair Winter Launch',
      brand: { name: 'Dot & Key' },
    },
    transactions: [],
  },
  {
    id: 'pay-4',
    collaborationId: 'col-3',
    totalAmount: 22000,
    tdsAmount: 2200,
    gstAmount: 0,
    currency: 'INR',
    paymentTermsDay: 15,
    dueDate: addDays(-12),
    status: 'PAID',
    notes: 'Settled in full via IMPS.',
    collaboration: {
      title: 'Minimalist Autumn UGC Bundle',
      brand: { name: 'Minimalist' },
    },
    transactions: [
      {
        id: 'tx-2',
        amount: 19800,
        paidAt: addDays(-10),
        reference: 'IMPS-MIN-88301',
      },
    ],
  },
];

export const DEMO_INVOICES: InvoiceRecord[] = [
  {
    id: 'inv-1',
    collaborationId: 'col-1',
    invoiceNumber: 'INV-2026-021',
    subtotal: 38000,
    taxAmount: 0,
    tdsAmount: 3800,
    totalAmount: 34200,
    currency: 'INR',
    issuedAt: addDays(-4),
    dueDate: addDays(12),
    status: 'PARTIALLY_PAID',
    collaboration: {
      title: 'Nykaa Winter Glow Pink Box Campaign',
      brand: { name: 'Nykaa' },
    },
    items: [
      {
        id: 'ii-1',
        description: '1x Instagram Collab Reel (Winter Glow Pink Box)',
        quantity: 1,
        unitPrice: 30000,
        lineTotal: 30000,
      },
      {
        id: 'ii-2',
        description: '2x Instagram Stories with Coupon Code Link',
        quantity: 2,
        unitPrice: 4000,
        lineTotal: 8000,
      },
    ],
  },
  {
    id: 'inv-2',
    collaborationId: 'col-4',
    invoiceNumber: 'INV-2026-019',
    subtotal: 15000,
    taxAmount: 0,
    tdsAmount: 1500,
    totalAmount: 13500,
    currency: 'INR',
    issuedAt: addDays(-18),
    dueDate: addDays(-3),
    status: 'OVERDUE',
    collaboration: {
      title: 'Plum Vanilla Caramello Holiday Reel',
      brand: { name: 'Plum Goodness' },
    },
    items: [
      {
        id: 'ii-3',
        description: '1x Fragrance Layering Instagram Reel + Story',
        quantity: 1,
        unitPrice: 15000,
        lineTotal: 15000,
      },
    ],
  },
  {
    id: 'inv-3',
    collaborationId: 'col-3',
    invoiceNumber: 'INV-2026-016',
    subtotal: 22000,
    taxAmount: 0,
    tdsAmount: 2200,
    totalAmount: 19800,
    currency: 'INR',
    issuedAt: addDays(-25),
    dueDate: addDays(-10),
    status: 'PAID',
    collaboration: {
      title: 'Minimalist Autumn UGC Bundle',
      brand: { name: 'Minimalist' },
    },
    items: [
      {
        id: 'ii-4',
        description: '2x Vertical UGC Videos + 60-day Paid Usage Rights',
        quantity: 2,
        unitPrice: 11000,
        lineTotal: 22000,
      },
    ],
  },
];

export const DEMO_PRODUCTS: ProductRecord[] = [
  {
    id: 'pr-1',
    brandId: 'br-5',
    name: 'Rare Beauty Soft Pinch Holiday Vault (6 Shades)',
    category: 'PR_PACKAGE',
    estimatedValue: 14500,
    trackingNumber: 'BLUEDART-88392014',
    expectedDeliveryDate: addDays(1),
    deliveredAt: null,
    postingObligation: false,
    brand: { id: 'br-5', name: 'Rare Beauty India' },
  },
  {
    id: 'pr-2',
    brandId: 'br-1',
    name: 'Nykaa Pink Winter Glow PR Trunk',
    category: 'PR_PACKAGE',
    estimatedValue: 8500,
    trackingNumber: 'DELHIVERY-559102',
    expectedDeliveryDate: addDays(-2),
    deliveredAt: addDays(-2),
    postingObligation: true,
    brand: { id: 'br-1', name: 'Nykaa' },
    collaboration: { id: 'col-1', title: 'Nykaa Winter Glow Pink Box Campaign' },
  },
  {
    id: 'pr-3',
    brandId: 'br-3',
    name: 'Minimalist SPF 50 Invisible Gel + Ceramide Serum',
    category: 'BARTER',
    estimatedValue: 2400,
    trackingNumber: 'XPRESSBEES-99012',
    expectedDeliveryDate: addDays(-1),
    deliveredAt: addDays(-1),
    postingObligation: true,
    brand: { id: 'br-3', name: 'Minimalist' },
    collaboration: { id: 'col-3', title: 'SPF 50 Invisible Gel — 2x UGC Ads' },
  },
  {
    id: 'pr-4',
    brandId: 'br-4',
    name: 'Plum Vanilla Caramello Perfume + Body Oil Gift Set',
    category: 'GIFTED',
    estimatedValue: 3200,
    trackingNumber: 'BLUEDART-771204',
    expectedDeliveryDate: addDays(-9),
    deliveredAt: addDays(-9),
    postingObligation: false,
    brand: { id: 'br-4', name: 'Plum Goodness' },
  },
];

export interface UsageRightRecord {
  id: string;
  collaborationId: string;
  brandName?: string | null;
  collaborationTitle?: string | null;
  type: 'ORGANIC' | 'PAID_ADS' | 'WHITELISTING' | 'BOTH';
  startDate: string;
  expiryDate: string;
  platforms: string[];
  whitelisting: boolean;
  exclusivityDays?: number | null;
  competitorRestrictions?: string | null;
  renewalFee?: number | string | null;
  collaboration?: {
    id: string;
    title: string;
    brand: { name: string };
  };
}

export const DEMO_USAGE_RIGHTS: UsageRightRecord[] = [
  {
    id: 'ur-1',
    collaborationId: 'col-3',
    type: 'PAID_ADS',
    startDate: addDays(-55),
    expiryDate: addDays(5),
    platforms: ['Instagram', 'Meta Ads'],
    whitelisting: true,
    exclusivityDays: 30,
    competitorRestrictions: 'No competing SPF / sunscreen brands during exclusivity window',
    renewalFee: 12000,
    collaboration: {
      id: 'col-3',
      title: 'SPF 50 Invisible Gel — 2x UGC Ads',
      brand: { name: 'Minimalist' },
    },
  },
  {
    id: 'ur-2',
    collaborationId: 'col-1',
    type: 'ORGANIC',
    startDate: addDays(-4),
    expiryDate: addDays(26),
    platforms: ['Instagram', 'Nykaa App'],
    whitelisting: false,
    exclusivityDays: 14,
    competitorRestrictions: 'No competing winter skincare boxes for 14 days',
    renewalFee: 10000,
    collaboration: {
      id: 'col-1',
      title: 'Nykaa Winter Glow Pink Box Campaign',
      brand: { name: 'Nykaa' },
    },
  },
  {
    id: 'ur-3',
    collaborationId: 'col-2',
    type: 'BOTH',
    startDate: addDays(-7),
    expiryDate: addDays(23),
    platforms: ['Instagram', 'Meta Ads'],
    whitelisting: true,
    exclusivityDays: 14,
    competitorRestrictions: 'No competing ceramide moisturizers for 14 days',
    renewalFee: 9000,
    collaboration: {
      id: 'col-2',
      title: 'Dot & Key Barrier Repair Winter Launch',
      brand: { name: 'Dot & Key' },
    },
  },
];



