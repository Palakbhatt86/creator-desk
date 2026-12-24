import type {
  CollaborationRecord,
  PaymentRecord,
  ProductRecord,
} from '@/data/demoData';

export interface ExpenseRecord {
  id: string;
  title: string;
  category: string;
  amount: number;
  date: string;
}

export interface AffiliateRecord {
  id: string;
  platform: string;
  code: string;
  link: string;
  commission: number;
  status: 'ACTIVE' | 'PAUSED';
}

export function roundMoney(val: number): number {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

export function computePaymentTotals(p: PaymentRecord) {
  const gross = Number(p.totalAmount || 0);
  const gst = Number(p.gstAmount || 0);
  const tds = Number(p.tdsAmount || 0);
  const netReceivable = roundMoney(Math.max(0, gross + gst - tds));
  const received = roundMoney(
    (p.transactions || []).reduce((sum, t) => sum + Number(t.amount || 0), 0),
  );
  const balance = roundMoney(Math.max(0, netReceivable - received));
  const percentPaid =
    netReceivable > 0
      ? Math.min(100, Math.round((received / netReceivable) * 100))
      : received > 0
        ? 100
        : 0;
  const daysDiff = p.dueDate
    ? Math.ceil((new Date(p.dueDate).getTime() - Date.now()) / 86400000)
    : null;
  const isOverdue = balance > 0 && daysDiff !== null && daysDiff < 0;

  return {
    gross,
    gst,
    tds,
    netReceivable,
    received,
    balance,
    percentPaid,
    daysDiff,
    isOverdue,
  };
}

export function computeFinanceSummary(
  payments: PaymentRecord[],
  expenses: ExpenseRecord[],
  affiliates: AffiliateRecord[],
  products: ProductRecord[],
  collaborations: CollaborationRecord[],
) {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  let grossBooked = 0;
  let totalTds = 0;
  let totalGst = 0;
  let netReceivableTotal = 0;
  let dealCashReceived = 0;
  let monthlyDealCash = 0;
  let pendingPayments = 0;
  let overduePayments = 0;

  for (const p of payments) {
    const t = computePaymentTotals(p);
    grossBooked += t.gross;
    totalTds += t.tds;
    totalGst += t.gst;
    netReceivableTotal += t.netReceivable;
    dealCashReceived += t.received;
    pendingPayments += t.balance;
    if (t.isOverdue) {
      overduePayments += t.balance;
    }
    for (const tx of p.transactions || []) {
      if (new Date(tx.paidAt) >= monthStart) {
        monthlyDealCash += Number(tx.amount || 0);
      }
    }
  }

  const affiliateEarnings = roundMoney(
    affiliates.reduce((sum, a) => sum + Number(a.commission || 0), 0),
  );
  const totalExpenses = roundMoney(
    expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0),
  );

  const overallCashEarned = roundMoney(dealCashReceived + affiliateEarnings);
  const monthlyEarnings = roundMoney(monthlyDealCash + affiliateEarnings);
  const netProfit = roundMoney(overallCashEarned - totalExpenses);

  const prProductsValue = products.reduce(
    (sum, pr) => sum + Number(pr.estimatedValue || 0),
    0,
  );
  const dealBarterValue = collaborations.reduce(
    (sum, c) => sum + Number(c.barterValue || 0),
    0,
  );
  const totalPrBarterValue = roundMoney(prProductsValue + dealBarterValue);

  return {
    grossBooked: roundMoney(grossBooked),
    totalTds: roundMoney(totalTds),
    totalGst: roundMoney(totalGst),
    netReceivableTotal: roundMoney(netReceivableTotal),
    dealCashReceived: roundMoney(dealCashReceived),
    affiliateEarnings,
    overallCashEarned,
    monthlyEarnings,
    pendingPayments: roundMoney(pendingPayments),
    overduePayments: roundMoney(overduePayments),
    totalExpenses,
    netProfit,
    totalPrBarterValue,
    combinedTotalValue: roundMoney(overallCashEarned + totalPrBarterValue),
  };
}

export function computeAnalytics(
  collaborations: CollaborationRecord[],
  payments: PaymentRecord[],
  products: ProductRecord[],
) {
  const paidDeals = collaborations.filter(
    (c) => Number(c.finalAmount ?? c.offeredAmount ?? 0) > 0,
  );
  const totalDealSum = paidDeals.reduce(
    (sum, c) => sum + Number(c.finalAmount ?? c.offeredAmount ?? 0),
    0,
  );
  const averageDealValue =
    paidDeals.length > 0 ? Math.round(totalDealSum / paidDeals.length) : 0;

  let offeredSum = 0;
  let negotiatedSum = 0;
  for (const c of collaborations) {
    if (c.offeredAmount && c.finalAmount) {
      offeredSum += Number(c.offeredAmount);
      negotiatedSum += Number(c.finalAmount);
    }
  }
  const negotiationUpliftTotal = roundMoney(
    Math.max(0, negotiatedSum - offeredSum),
  );
  const negotiationUpliftPercent =
    offeredSum > 0
      ? Math.round((negotiationUpliftTotal / offeredSum) * 100)
      : 0;

  const completedCampaigns = collaborations.filter(
    (c) => c.stage === 'COMPLETED' || c.stage === 'PUBLISHED',
  ).length;

  const totalPrBarterValue = roundMoney(
    products.reduce((s, p) => s + Number(p.estimatedValue || 0), 0) +
      collaborations.reduce((s, c) => s + Number(c.barterValue || 0), 0),
  );

  // By type
  const typeMap = new Map<string, { count: number; value: number }>();
  for (const c of collaborations) {
    const cur = typeMap.get(c.type) ?? { count: 0, value: 0 };
    cur.count += 1;
    cur.value = roundMoney(
      cur.value + Number(c.finalAmount ?? c.offeredAmount ?? c.barterValue ?? 0),
    );
    typeMap.set(c.type, cur);
  }
  const byCollaborationType = Array.from(typeMap.entries()).map(
    ([type, stats]) => ({ type, ...stats }),
  );

  // Top brands
  const brandMap = new Map<
    string,
    { brandId: string; brandName: string; dealCount: number; totalValue: number }
  >();
  for (const c of collaborations) {
    const cur = brandMap.get(c.brandId) ?? {
      brandId: c.brandId,
      brandName: c.brand.name,
      dealCount: 0,
      totalValue: 0,
    };
    cur.dealCount += 1;
    cur.totalValue = roundMoney(
      cur.totalValue + Number(c.finalAmount ?? c.offeredAmount ?? 0),
    );
    brandMap.set(c.brandId, cur);
  }
  const topBrands = Array.from(brandMap.values())
    .sort((a, b) => b.totalValue - a.totalValue)
    .slice(0, 5);

  // Last 6 months earnings
  const now = new Date();
  const monthlyEarnings: { month: string; amount: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
    let amount = 0;
    for (const p of payments) {
      for (const tx of p.transactions || []) {
        const dt = new Date(tx.paidAt);
        if (dt >= start && dt < end) {
          amount += Number(tx.amount || 0);
        }
      }
    }
    monthlyEarnings.push({
      month: start.toLocaleDateString('en-US', { month: 'short' }),
      amount: roundMoney(amount),
    });
  }

  // Payment ageing buckets
  const paymentAgeing = {
    current: 0,
    days1to15: 0,
    days16to30: 0,
    over30Days: 0,
  };
  for (const p of payments) {
    const t = computePaymentTotals(p);
    if (t.balance <= 0) continue;
    if (t.daysDiff === null || t.daysDiff >= 0) {
      paymentAgeing.current = roundMoney(paymentAgeing.current + t.balance);
    } else {
      const overdue = Math.abs(t.daysDiff);
      if (overdue <= 15) {
        paymentAgeing.days1to15 = roundMoney(
          paymentAgeing.days1to15 + t.balance,
        );
      } else if (overdue <= 30) {
        paymentAgeing.days16to30 = roundMoney(
          paymentAgeing.days16to30 + t.balance,
        );
      } else {
        paymentAgeing.over30Days = roundMoney(
          paymentAgeing.over30Days + t.balance,
        );
      }
    }
  }

  return {
    averageDealValue,
    negotiationUpliftTotal,
    negotiationUpliftPercent,
    completedCampaigns,
    totalPrBarterValue,
    byCollaborationType,
    topBrands,
    monthlyEarnings,
    paymentAgeing,
  };
}
