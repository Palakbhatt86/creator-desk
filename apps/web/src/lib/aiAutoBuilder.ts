import { apiFetch } from '@/lib/api';
import type {
  BrandRecord,
  CollaborationRecord,
  ContentItemRecord,
  PaymentRecord,
  ProductRecord,
  UsageRightRecord,
} from '@/data/demoData';

export interface AiBuildPlan {
  summary: string;
  rawText: string;

  // 1. Brand
  createBrand: boolean;
  brandName: string;
  brandCategory: string;
  brandContactName: string;
  brandContactEmail: string;
  brandInstagram: string;

  // 2. Brand Deal / Collaboration
  createDeal: boolean;
  dealTitle: string;
  dealType: CollaborationRecord['type'];
  platform: 'INSTAGRAM' | 'YOUTUBE' | 'TIKTOK' | 'LINKEDIN' | 'X' | 'OTHER';
  amount: string;
  publishDate: string;
  submissionDate: string;
  reelsCount: string;
  storiesCount: string;
  source: string;

  // 3. Payment Schedule
  createPayment: boolean;
  advanceAmount: string;
  paymentTermsDay: string;
  paymentDueDate: string;

  // 4. Usage Rights
  createUsageRight: boolean;
  rightType: UsageRightRecord['type'];
  usageDays: string;
  exclusivityDays: string;
  whitelisting: boolean;

  // 5. PR / Barter Box
  createPrProduct: boolean;
  prProductName: string;
  prCategory: ProductRecord['category'];
  prEstimatedValue: string;
  prTrackingNumber: string;
  prPostingObligation: boolean;

  // 6. Content Studio Item
  createContent: boolean;
  contentTitle: string;
  contentType: 'REEL' | 'STORY' | 'CAROUSEL' | 'POST' | 'VIDEO' | 'SHORT' | 'UGC';
  contentCategory: string;
  contentHook: string;
  contentScheduledDate: string;

  // 7. To-Do Task
  createTask: boolean;
  taskTitle: string;
}

export interface CreatedItemSummary {
  kind: 'Brand' | 'Brand Deal' | 'Payment' | 'Usage Rights' | 'PR Box' | 'Content' | 'Task';
  label: string;
  route: string;
}

function addDaysIso(days: number): string {
  return new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
}

function parseAmount(text: string): string {
  if (!text) return '';
  // Look for currency-marked amounts first: ₹35,000 / Rs 25k / INR 40000 / 35k
  const currencyMatch = text.match(
    /(?:₹|rs\.?|inr|budget|amount|fee|worth|value|rate|paid|pay)\s*[:\-]?\s*(\d+(?:,\d+)*(?:\.\d+)?)\s*(k)?\b/i,
  );
  if (currencyMatch) {
    const raw = Number(currencyMatch[1].replace(/,/g, ''));
    return String(currencyMatch[2] ? Math.round(raw * 1000) : Math.round(raw));
  }
  const kMatch = text.match(/\b(\d+(?:\.\d+)?)\s*k\b/i);
  if (kMatch) return String(Math.round(Number(kMatch[1]) * 1000));
  return '';
}

function parseDateFromSnippet(snippet: string): string {
  if (!snippet) return '';
  const cleaned = snippet.trim().replace(/(\d+)(st|nd|rd|th)\b/gi, '$1');
  const direct = new Date(cleaned);
  if (!Number.isNaN(direct.getTime()) && direct.getFullYear() >= 2024) {
    return direct.toISOString().slice(0, 10);
  }
  // Try adding current/next year for "15 Jan" or "Dec 28"
  const withYear = new Date(`${cleaned} ${new Date().getFullYear()}`);
  if (!Number.isNaN(withYear.getTime())) {
    return withYear.toISOString().slice(0, 10);
  }
  if (/tomorrow/i.test(snippet)) return addDaysIso(1);
  if (/next week/i.test(snippet)) return addDaysIso(7);
  if (/today/i.test(snippet)) return addDaysIso(0);
  return '';
}

function extractDateNear(text: string, keywords: RegExp): string {
  const m = text.match(
    new RegExp(
      `${keywords.source}[^\\n.,;]{0,30}?(\\d{4}-\\d{2}-\\d{2}|\\d{1,2}(?:st|nd|rd|th)?\\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*(?:\\s+\\d{4})?|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s+\\d{4})?|tomorrow|today|next week)`,
      'i',
    ),
  );
  return m ? parseDateFromSnippet(m[1]) : '';
}

function extractBrandName(text: string): string {
  // Explicit "Brand: XYZ"
  const explicit = text.match(/brand(?:\s+name)?\s*[:\-]\s*([^\n,;]+)/i);
  if (explicit) return explicit[1].trim();

  // Natural phrases: "collab with Nykaa", "deal with Dot & Key", "from Rare Beauty"
  const natural = text.match(
    /(?:collab(?:oration)?\s+with|deal\s+with|campaign\s+(?:with|for)|pr\s+(?:box|package|gift)\s+from|from\s+brand|with)\s+([A-Z][A-Za-z0-9&.'\s]{1,28}?)(?=\s+(?:for|worth|budget|at|on|due|deliverables?|budget|paying|₹|rs|inr|\d|tracking|contact|email|publish|submit|reel|story|ugc)|[,\n.]|$)/i,
  );
  if (natural) return natural[1].trim();

  // Handle @brandname
  const handle = text.match(/@([a-z0-9._]{2,25})/i);
  if (handle) {
    return handle[1]
      .replace(/[._]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());
  }

  return '';
}

export function parseCreatorInput(rawText: string): AiBuildPlan {
  const text = rawText.trim();
  const lower = text.toLowerCase();

  const brandName = extractBrandName(text);
  const emailMatch = text.match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i);
  const handleMatch = text.match(/@([a-z0-9._]{2,25})/i);
  const contactMatch = text.match(
    /(?:contact|poc|manager|person)\s*[:\-]?\s*([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/i,
  );

  // Detect platform
  const platform: AiBuildPlan['platform'] = lower.includes('youtube')
    ? 'YOUTUBE'
    : lower.includes('tiktok')
      ? 'TIKTOK'
      : lower.includes('linkedin')
        ? 'LINKEDIN'
        : 'INSTAGRAM';

  // Detect counts of reels & stories
  const reelsMatch = text.match(/(\d+)\s*x?\s*(?:instagram\s+)?reels?/i);
  const storiesMatch = text.match(/(\d+)\s*x?\s*(?:instagram\s+)?stor(?:y|ies)/i);
  const ugcMatch = text.match(/(\d+)\s*x?\s*ugc\s*(?:videos?|clips?)?/i);

  const reelsCount = reelsMatch ? reelsMatch[1] : '';
  const storiesCount = storiesMatch ? storiesMatch[1] : '';

  // Detect intent: PR box vs Content Idea vs Brand Deal
  const isPrIntent =
    /\b(pr\s*box|pr\s*package|pr\s*gift|gifted|unboxing|courier|tracking|awb|bluedart|delhivery|barter)\b/i.test(
      text,
    );
  const isPureIdea =
    /\b(content\s+idea|reel\s+idea|video\s+idea|idea\s+for|hook:|script:)\b/i.test(
      text,
    ) && !brandName;

  const dealType: CollaborationRecord['type'] = lower.includes('ugc')
    ? 'UGC'
    : lower.includes('barter')
      ? 'BARTER'
      : lower.includes('affiliate')
        ? 'AFFILIATE'
        : isPrIntent && !/\b(paid|invoice|advance|net[-\s]?\d+)\b/i.test(text)
          ? 'PR'
          : 'PAID';

  const amount = parseAmount(text);

  // Deliverables / Title extraction
  const delivLine = text.match(/deliverables?\s*[:\-]\s*([^\n]+)/i);
  const campaignLine = text.match(/campaign\s*[:\-]\s*([^\n]+)/i);
  const ideaLine = text.match(
    /(?:idea(?:\s+for[^:]+)?|title)\s*[:\-]\s*([^\n]+)/i,
  );
  const hookLine = text.match(/hook\s*[:\-]\s*([^\n]+)/i);

  let dealTitle = '';
  if (delivLine) {
    dealTitle = campaignLine
      ? `${campaignLine[1].trim()} — ${delivLine[1].trim()}`
      : delivLine[1].trim();
  } else if (campaignLine) {
    dealTitle = campaignLine[1].trim();
  } else {
    const parts: string[] = [];
    if (reelsCount) parts.push(`${reelsCount} Reel${Number(reelsCount) > 1 ? 's' : ''}`);
    if (storiesCount) parts.push(`${storiesCount} Stor${Number(storiesCount) > 1 ? 'ies' : 'y'}`);
    if (ugcMatch) parts.push(`${ugcMatch[1]} UGC Video${Number(ugcMatch[1]) > 1 ? 's' : ''}`);
    dealTitle =
      parts.length > 0
        ? parts.join(' + ')
        : isPrIntent
          ? `${brandName || 'Brand'} PR Collaboration`
          : `${brandName || 'Brand'} Sponsored Content`;
  }

  // Dates
  const publishDate =
    extractDateNear(text, /(?:publish|post|posting|live|schedule|scheduled|due)/) ||
    '';
  const submissionDate =
    extractDateNear(text, /(?:submit|submission|draft)/) || '';

  // Payment terms & advance
  const netMatch = text.match(/net[-\s]?(\d+)/i);
  const paymentTermsDay = netMatch ? netMatch[1] : '15';
  let advanceAmount = '';
  const advPct = text.match(/(\d+)\s*%\s*advance/i);
  const advFixed = text.match(/advance\s*(?:of|:|-)?\s*(?:₹|rs\.?|inr)?\s*(\d+(?:,\d+)*)\s*(k)?/i);
  if (advFixed) {
    const raw = Number(advFixed[1].replace(/,/g, ''));
    advanceAmount = String(advFixed[2] ? Math.round(raw * 1000) : Math.round(raw));
  } else if (advPct && amount) {
    advanceAmount = String(Math.round((Number(amount) * Number(advPct[1])) / 100));
  }

  const paymentDueDate =
    extractDateNear(text, /(?:payment\s+due|pay\s+by)/) ||
    (publishDate
      ? new Date(
          new Date(publishDate).getTime() + Number(paymentTermsDay) * 86400000,
        )
          .toISOString()
          .slice(0, 10)
      : addDaysIso(Number(paymentTermsDay)));

  // Usage rights & exclusivity
  const usageMentioned =
    /\b(usage|rights|whitelist|whitelisting|spark\s*ad|paid\s*ads?|exclusiv)/i.test(
      text,
    );
  const usageDaysMatch = text.match(
    /(\d+)\s*(?:day|days|d\b)[^.\n]{0,25}(?:usage|organic|paid|ad|repost|whitelist)/i,
  ) || text.match(/(?:usage|rights)[^.\n]{0,25}(\d+)\s*(?:day|days|month|months)/i);
  const usageDays = usageDaysMatch ? usageDaysMatch[1] : '30';

  const exclMatch = text.match(
    /(\d+)\s*(?:day|days)[^.\n]{0,20}exclusiv|exclusiv[^.\n]{0,20}(\d+)\s*(?:day|days)/i,
  );
  const exclusivityDays = exclMatch ? exclMatch[1] || exclMatch[2] || '0' : '0';
  const whitelisting = /whitelist|spark\s*ad/i.test(text);
  const rightType: UsageRightRecord['type'] =
    /organic/i.test(text) && /paid\s*ad/i.test(text)
      ? 'BOTH'
      : whitelisting
        ? 'WHITELISTING'
        : /paid\s*ad|ads\b/i.test(text)
          ? 'PAID_ADS'
          : 'ORGANIC';

  // PR Tracking
  const trackingMatch = text.match(
    /(?:tracking|awb|bluedart|delhivery|order)\s*(?:#|id|no\.?|:|-)?\s*([A-Z0-9-]{5,20})/i,
  );
  const prProductName =
    (text.match(/product\s*[:\-]\s*([^\n,]+)/i)?.[1] || '').trim() ||
    `${brandName || 'Brand'} PR Box`;

  // Content Studio Item
  const createContent =
    isPureIdea ||
    Boolean(publishDate) ||
    Boolean(reelsCount) ||
    Boolean(ideaLine) ||
    Boolean(hookLine);
  const contentType: AiBuildPlan['contentType'] = lower.includes('short')
    ? 'SHORT'
    : lower.includes('carousel')
      ? 'CAROUSEL'
      : lower.includes('youtube')
        ? 'VIDEO'
        : lower.includes('ugc')
          ? 'UGC'
          : lower.includes('story') && !reelsCount
            ? 'STORY'
            : 'REEL';

  const contentCategory = lower.includes('skincare')
    ? 'Skincare'
    : lower.includes('fashion') || lower.includes('outfit')
      ? 'Fashion'
      : lower.includes('lifestyle') || lower.includes('vlog')
        ? 'Lifestyle'
        : lower.includes('yapping') || lower.includes('grwm')
          ? 'Yapping'
          : lower.includes('ugc')
            ? 'UGC'
            : 'Beauty';

  const contentTitle = ideaLine
    ? ideaLine[1].trim()
    : brandName
      ? `${brandName} — ${dealTitle}`
      : text.split('\n')[0].slice(0, 70);

  // Source detection
  const source = lower.includes('whatsapp')
    ? 'WhatsApp'
    : lower.includes('email') || emailMatch
      ? 'Email'
      : lower.includes('agency')
        ? 'PR Agency'
        : lower.includes('form')
          ? 'Brand Form'
          : 'Instagram DM';

  const createDeal = !isPureIdea && (Boolean(brandName) || Boolean(amount) || Boolean(delivLine));
  const createPayment =
    createDeal &&
    (dealType === 'PAID' || dealType === 'UGC') &&
    Number(amount) > 0;
  const createBrand = Boolean(brandName);
  const createPrProduct = isPrIntent;
  const createTask = Boolean(submissionDate || publishDate);
  const taskTitle = submissionDate
    ? `Submit ${brandName || 'campaign'} draft (${dealTitle})`
    : publishDate
      ? `Publish ${brandName ? `${brandName} ` : ''}${dealTitle}`
      : '';

  const plannedParts: string[] = [];
  if (createBrand) plannedParts.push(`Brand (${brandName})`);
  if (createDeal) plannedParts.push(`${dealType} Deal`);
  if (createPayment) plannedParts.push(`Payment Schedule (₹${Number(amount).toLocaleString('en-IN')})`);
  if (usageMentioned) plannedParts.push(`Usage Rights (${usageDays}d)`);
  if (createPrProduct) plannedParts.push(`PR Box`);
  if (createContent) plannedParts.push(`Content Item`);
  if (createTask) plannedParts.push(`Reminder Task`);

  return {
    summary:
      plannedParts.length > 0
        ? `Ready to create: ${plannedParts.join(' · ')}`
        : 'Add a brand name, deal amount, PR box, or content idea and I will auto-create it.',
    rawText: text,
    createBrand,
    brandName,
    brandCategory: contentCategory,
    brandContactName: contactMatch ? contactMatch[1].trim() : '',
    brandContactEmail: emailMatch ? emailMatch[0].trim() : '',
    brandInstagram: handleMatch ? `@${handleMatch[1]}` : '',
    createDeal,
    dealTitle,
    dealType,
    platform,
    amount,
    publishDate,
    submissionDate,
    reelsCount,
    storiesCount,
    source,
    createPayment,
    advanceAmount,
    paymentTermsDay,
    paymentDueDate,
    createUsageRight: createDeal && usageMentioned,
    rightType,
    usageDays,
    exclusivityDays,
    whitelisting,
    createPrProduct,
    prProductName,
    prCategory: dealType === 'BARTER' ? 'BARTER' : 'PR_PACKAGE',
    prEstimatedValue: amount,
    prTrackingNumber: trackingMatch ? trackingMatch[1] : '',
    prPostingObligation: /unbox|reel|story|post|due|deliverable/i.test(text),
    createContent,
    contentTitle,
    contentType,
    contentCategory,
    contentHook: hookLine ? hookLine[1].trim() : '',
    contentScheduledDate: publishDate || '',
    createTask,
    taskTitle,
  };
}

export async function executeAiBuildPlan(
  plan: AiBuildPlan,
  ctx: {
    activeWorkspaceId: string | null;
    isDemoMode: boolean;
    existingBrands: BrandRecord[];
    addDemoBrand: (b: BrandRecord) => void;
    addDemoDeal: (d: CollaborationRecord) => void;
    addDemoPayment: (p: PaymentRecord) => void;
    addDemoUsageRight: (u: UsageRightRecord) => void;
    addDemoProduct: (p: ProductRecord) => void;
    addDemoContent: (c: ContentItemRecord) => void;
    addTask: (title: string, due: string) => void;
  },
): Promise<CreatedItemSummary[]> {
  const created: CreatedItemSummary[] = [];
  let brandId = '';
  let brandObj: BrandRecord | undefined;

  // 1. Match or Create Brand
  if (plan.createBrand && plan.brandName.trim()) {
    const cleanName = plan.brandName.trim();
    const matched = ctx.existingBrands.find(
      (b) => b.name.toLowerCase() === cleanName.toLowerCase(),
    );

    if (matched) {
      brandId = matched.id;
      brandObj = matched;
    } else if (ctx.isDemoMode || !ctx.activeWorkspaceId) {
      const nb: BrandRecord = {
        id: `br-${Date.now()}`,
        name: cleanName,
        category: plan.brandCategory || undefined,
        instagramHandle: plan.brandInstagram || undefined,
        relationshipStatus: 'ACTIVE',
      };
      ctx.addDemoBrand(nb);
      brandId = nb.id;
      brandObj = nb;
      created.push({ kind: 'Brand', label: cleanName, route: '/brands' });
    } else {
      const nb = await apiFetch<BrandRecord>(
        `/workspaces/${ctx.activeWorkspaceId}/brands`,
        {
          method: 'POST',
          body: JSON.stringify({
            name: cleanName,
            category: plan.brandCategory || undefined,
            instagramHandle: plan.brandInstagram || undefined,
            relationshipStatus: 'ACTIVE',
            ...(plan.brandContactName || plan.brandContactEmail
              ? {
                  primaryContact: {
                    name: plan.brandContactName || `${cleanName} Team`,
                    email: plan.brandContactEmail || undefined,
                  },
                }
              : {}),
          }),
        },
      );
      brandId = nb.id;
      brandObj = nb;
      created.push({ kind: 'Brand', label: cleanName, route: '/brands' });
    }
  }

  // 2. Create Brand Deal / Collaboration
  let collaborationId = '';
  if (plan.createDeal && brandId) {
    const amt = plan.amount ? Number(plan.amount) : undefined;
    const isCash = plan.dealType === 'PAID' || plan.dealType === 'UGC';
    const dealPayload = {
      brandId,
      title: plan.dealTitle.trim() || `${plan.brandName} Campaign`,
      type: plan.dealType,
      platform: plan.platform,
      stage: 'CONFIRMED' as const,
      finalAmount: isCash ? amt : undefined,
      barterValue: !isCash ? amt : undefined,
      endDate: plan.publishDate
        ? new Date(plan.publishDate).toISOString()
        : undefined,
      brief: plan.rawText,
      trackerMeta: {
        source: plan.source || 'AI Auto-Create',
        reelsCount: plan.reelsCount ? Number(plan.reelsCount) : undefined,
        storiesCount: plan.storiesCount ? Number(plan.storiesCount) : undefined,
      },
    };

    if (ctx.isDemoMode || !ctx.activeWorkspaceId) {
      collaborationId = `col-${Date.now()}`;
      ctx.addDemoDeal({
        id: collaborationId,
        brandId,
        collabCode: `COL${String(Math.floor(10 + Math.random() * 89)).padStart(3, '0')}`,
        title: dealPayload.title,
        type: dealPayload.type,
        platform: dealPayload.platform,
        stage: dealPayload.stage,
        finalAmount: dealPayload.finalAmount,
        barterValue: dealPayload.barterValue,
        currency: 'INR',
        endDate: dealPayload.endDate,
        brief: dealPayload.brief,
        trackerMeta: dealPayload.trackerMeta,
        brand: {
          id: brandId,
          name: brandObj?.name || plan.brandName,
          category: brandObj?.category,
          instagramHandle: brandObj?.instagramHandle,
        },
        deliverables: [],
      });
    } else {
      const saved = await apiFetch<{ id: string; collabCode?: string }>(
        `/workspaces/${ctx.activeWorkspaceId}/collaborations`,
        {
          method: 'POST',
          body: JSON.stringify(dealPayload),
        },
      );
      collaborationId = saved.id;
    }

    created.push({
      kind: 'Brand Deal',
      label: `${plan.brandName} — ${dealPayload.title}`,
      route: '/collaborations',
    });
  }

  // 3. Create Linked Payment Schedule
  if (plan.createPayment && collaborationId && Number(plan.amount) > 0) {
    const totalAmount = Number(plan.amount);
    const adv = Number(plan.advanceAmount || 0);
    const dueIso = plan.paymentDueDate
      ? new Date(plan.paymentDueDate).toISOString()
      : new Date(Date.now() + 15 * 86400000).toISOString();

    if (ctx.isDemoMode || !ctx.activeWorkspaceId) {
      ctx.addDemoPayment({
        id: `pay-${Date.now()}`,
        collaborationId,
        totalAmount,
        tdsAmount: 0,
        gstAmount: 0,
        currency: 'INR',
        paymentTermsDay: Number(plan.paymentTermsDay) || 15,
        dueDate: dueIso,
        status: adv > 0 ? 'PARTIALLY_PAID' : 'PENDING',
        collaboration: {
          title: plan.dealTitle,
          brand: { name: plan.brandName },
        },
        transactions:
          adv > 0
            ? [
                {
                  id: `tx-${Date.now()}`,
                  amount: adv,
                  paidAt: new Date().toISOString(),
                  reference: 'ADVANCE',
                },
              ]
            : [],
      });
    } else {
      await apiFetch(`/workspaces/${ctx.activeWorkspaceId}/payments`, {
        method: 'POST',
        body: JSON.stringify({
          collaborationId,
          totalAmount,
          tdsAmount: 0,
          gstAmount: 0,
          currency: 'INR',
          paymentTermsDay: Number(plan.paymentTermsDay) || 15,
          dueDate: dueIso,
          advanceAmount: adv > 0 ? adv : undefined,
        }),
      });
    }

    created.push({
      kind: 'Payment',
      label: `₹${totalAmount.toLocaleString('en-IN')} (${adv > 0 ? `₹${adv.toLocaleString('en-IN')} advance` : `Net-${plan.paymentTermsDay || 15}`})`,
      route: '/finance',
    });
  }

  // 4. Create Usage Rights
  if (plan.createUsageRight && collaborationId) {
    const days = Math.max(1, Number(plan.usageDays) || 30);
    const startIso = new Date().toISOString();
    const expiryIso = new Date(Date.now() + days * 86400000).toISOString();

    if (ctx.isDemoMode || !ctx.activeWorkspaceId) {
      ctx.addDemoUsageRight({
        id: `ur-${Date.now()}`,
        collaborationId,
        type: plan.rightType,
        startDate: startIso,
        expiryDate: expiryIso,
        platforms: [plan.platform],
        whitelisting: plan.whitelisting,
        exclusivityDays: Number(plan.exclusivityDays) || 0,
        collaboration: {
          id: collaborationId,
          title: plan.dealTitle,
          brand: { name: plan.brandName },
        },
      });
    } else {
      await apiFetch(`/workspaces/${ctx.activeWorkspaceId}/usage-rights`, {
        method: 'POST',
        body: JSON.stringify({
          collaborationId,
          type: plan.rightType,
          startDate: startIso,
          expiryDate: expiryIso,
          platforms: [plan.platform],
          whitelisting: plan.whitelisting,
          exclusivityDays: Number(plan.exclusivityDays) || 0,
        }),
      });
    }

    created.push({
      kind: 'Usage Rights',
      label: `${plan.rightType.replace('_', ' ')} · ${days} days`,
      route: '/collaborations',
    });
  }

  // 5. Create PR / Barter Box
  if (plan.createPrProduct) {
    const prPayload = {
      name: plan.prProductName.trim() || `${plan.brandName || 'Brand'} PR Box`,
      category: plan.prCategory,
      brandId: brandId || undefined,
      collaborationId: collaborationId || undefined,
      estimatedValue: plan.prEstimatedValue
        ? Number(plan.prEstimatedValue)
        : undefined,
      trackingNumber: plan.prTrackingNumber || undefined,
      postingObligation: plan.prPostingObligation,
      trackerMeta: {
        postingDeadline: plan.publishDate || undefined,
      },
    };

    if (ctx.isDemoMode || !ctx.activeWorkspaceId) {
      ctx.addDemoProduct({
        id: `pr-${Date.now()}`,
        ...prPayload,
        deliveredAt: null,
        brand: brandObj ? { id: brandObj.id, name: brandObj.name } : null,
      });
    } else {
      await apiFetch(`/workspaces/${ctx.activeWorkspaceId}/products`, {
        method: 'POST',
        body: JSON.stringify(prPayload),
      });
    }

    created.push({
      kind: 'PR Box',
      label: prPayload.name,
      route: '/pr-products',
    });
  }

  // 6. Create Content Studio Item
  if (plan.createContent && plan.contentTitle.trim()) {
    const contentPayload = {
      title: plan.contentTitle.trim(),
      category: plan.contentCategory || 'Beauty',
      platform: plan.platform,
      contentType: plan.contentType,
      status: plan.contentScheduledDate ? ('SCHEDULED' as const) : ('IDEA' as const),
      hook: plan.contentHook || undefined,
      scheduledAt: plan.contentScheduledDate
        ? new Date(plan.contentScheduledDate).toISOString()
        : undefined,
      collaborationId: collaborationId || undefined,
      hashtags: [],
    };

    if (ctx.isDemoMode || !ctx.activeWorkspaceId) {
      ctx.addDemoContent({
        id: `cnt-${Date.now()}`,
        ...contentPayload,
      });
    } else {
      await apiFetch(`/workspaces/${ctx.activeWorkspaceId}/content`, {
        method: 'POST',
        body: JSON.stringify(contentPayload),
      });
    }

    created.push({
      kind: 'Content',
      label: contentPayload.title,
      route: '/content',
    });
  }

  // 7. Create Task / Reminder
  if (plan.createTask && plan.taskTitle.trim()) {
    ctx.addTask(
      plan.taskTitle.trim(),
      plan.submissionDate || plan.publishDate || 'Upcoming',
    );
    created.push({
      kind: 'Task',
      label: plan.taskTitle.trim(),
      route: '/tasks',
    });
  }

  return created;
}
