import React, { useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatCurrency, PaymentDto, PaymentStatus } from '@creator-desk/shared';
import { useAuth } from '../../src/context/AuthContext';
import { useCrm } from '../../src/context/CrmContext';
import { colors, radii } from '../../src/theme/tokens';

const PAYMENT_TERMS = [15, 30, 45, 60];

function statusStyle(status: PaymentStatus | string) {
  switch (status) {
    case 'PAID':
      return { bg: colors.mintSoft, fg: colors.mint };
    case 'PARTIALLY_PAID':
      return { bg: colors.amberSoft, fg: colors.amber };
    case 'OVERDUE':
      return { bg: colors.dangerSoft, fg: colors.danger };
    case 'INVOICE_SENT':
    case 'SENT':
      return { bg: colors.violetSoft, fg: colors.violet };
    default:
      return { bg: colors.surfaceMuted, fg: colors.inkMuted };
  }
}

export default function FinanceScreen() {
  const { activeWorkspace } = useAuth();
  const {
    collaborations,
    payments,
    invoices,
    financeSummary,
    createPayment,
    recordTransaction,
    createInvoice,
  } = useCrm();

  const currency = activeWorkspace?.currency || 'INR';

  const [tab, setTab] = useState<'PAYMENTS' | 'INVOICES'>('PAYMENTS');
  const [showNewPayment, setShowNewPayment] = useState(false);
  const [showNewInvoice, setShowNewInvoice] = useState(false);
  const [txTarget, setTxTarget] = useState<PaymentDto | null>(null);

  // New Payment state
  const [dealId, setDealId] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [tdsAmount, setTdsAmount] = useState('');
  const [advanceAmount, setAdvanceAmount] = useState('');
  const [termsDays, setTermsDays] = useState(30);

  // Record Transaction state
  const [txAmount, setTxAmount] = useState('');
  const [txRef, setTxRef] = useState('');

  // New Invoice state
  const [invDealId, setInvDealId] = useState('');
  const [invDesc, setInvDesc] = useState('');
  const [invAmount, setInvAmount] = useState('');
  const [invTds, setInvTds] = useState('');

  async function handleCreatePayment() {
    const resolvedDealId = dealId || collaborations[0]?.id;
    const total = Number(totalAmount);
    if (!resolvedDealId || !total || total <= 0) {
      Alert.alert('Check details', 'Select a deal and enter a valid total amount.');
      return;
    }
    try {
      await createPayment({
        collaborationId: resolvedDealId,
        totalAmount: total,
        tdsAmount: tdsAmount ? Number(tdsAmount) : 0,
        advanceAmount: advanceAmount ? Number(advanceAmount) : 0,
        paymentTermsDay: termsDays,
      });
      setTotalAmount('');
      setTdsAmount('');
      setAdvanceAmount('');
      setShowNewPayment(false);
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to create payment.');
    }
  }

  async function handleRecordTx() {
    if (!txTarget) return;
    const amt = Number(txAmount);
    if (!amt || amt <= 0) {
      Alert.alert('Invalid amount', 'Enter a positive payment amount.');
      return;
    }
    try {
      await recordTransaction(txTarget.id, {
        amount: amt,
        reference: txRef.trim() || undefined,
      });
      setTxAmount('');
      setTxRef('');
      setTxTarget(null);
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to record payment.');
    }
  }

  async function handleCreateInvoice() {
    const resolvedDealId = invDealId || collaborations[0]?.id;
    const amt = Number(invAmount);
    if (!resolvedDealId || !invDesc.trim() || !amt || amt <= 0) {
      Alert.alert('Check details', 'Select a deal, description, and amount.');
      return;
    }
    try {
      const dueDate = new Date(Date.now() + 30 * 86400000).toISOString();
      await createInvoice({
        collaborationId: resolvedDealId,
        dueDate,
        description: invDesc.trim(),
        amount: amt,
        tdsAmount: invTds ? Number(invTds) : 0,
      });
      setInvDesc('');
      setInvAmount('');
      setInvTds('');
      setShowNewInvoice(false);
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to create invoice.');
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Finance & Invoices</Text>
            <Text style={styles.subtitle}>Cash revenue & barter tracked separately</Text>
          </View>
          <Pressable
            style={styles.addBtn}
            onPress={() => {
              if (tab === 'PAYMENTS') {
                const first = collaborations[0];
                setDealId(first?.id || '');
                setTotalAmount(
                  first?.finalAmount ? String(first.finalAmount) : '',
                );
                setShowNewPayment(true);
              } else {
                const first = collaborations[0];
                setInvDealId(first?.id || '');
                setInvDesc(first ? `${first.title} deliverables` : '');
                setInvAmount(first?.finalAmount ? String(first.finalAmount) : '');
                setShowNewInvoice(true);
              }
            }}
          >
            <Ionicons name="add" size={20} color="#FFFFFF" />
            <Text style={styles.addBtnText}>
              {tab === 'PAYMENTS' ? 'Payment' : 'Invoice'}
            </Text>
          </Pressable>
        </View>

        {/* 4 Financial KPI Cards */}
        <View style={styles.grid}>
          <View style={[styles.kpiCard, { backgroundColor: colors.mint }]}>
            <Text style={styles.kpiLabelLight}>Cash received</Text>
            <Text style={styles.kpiValueLight}>
              {formatCurrency(financeSummary.receivedRevenue, currency)}
            </Text>
            <Text style={styles.kpiMetaLight}>
              This month: {formatCurrency(financeSummary.monthlyRevenue, currency)}
            </Text>
          </View>

          <View style={[styles.kpiCard, { backgroundColor: colors.coral }]}>
            <Text style={styles.kpiLabelLight}>Outstanding</Text>
            <Text style={styles.kpiValueLight}>
              {formatCurrency(financeSummary.outstandingRevenue, currency)}
            </Text>
            <Text style={styles.kpiMetaLight}>
              {financeSummary.overdueCount} overdue
            </Text>
          </View>

          <View
            style={[
              styles.kpiCard,
              { backgroundColor: colors.violetSoft, borderColor: colors.violet },
            ]}
          >
            <Text style={styles.kpiLabelDark}>Booked cash</Text>
            <Text style={styles.kpiValueDark}>
              {formatCurrency(financeSummary.bookedRevenue, currency)}
            </Text>
            <Text style={styles.kpiMetaDark}>Confirmed paid deals</Text>
          </View>

          <View
            style={[
              styles.kpiCard,
              { backgroundColor: colors.amberSoft, borderColor: colors.amber },
            ]}
          >
            <Text style={styles.kpiLabelDark}>Barter / PR value</Text>
            <Text style={styles.kpiValueDark}>
              {formatCurrency(financeSummary.barterValue, currency)}
            </Text>
            <Text style={styles.kpiMetaDark}>Separate from cash</Text>
          </View>
        </View>

        {/* Segmented Switch */}
        <View style={styles.segmentWrap}>
          <Pressable
            style={[styles.segmentBtn, tab === 'PAYMENTS' && styles.segmentBtnActive]}
            onPress={() => setTab('PAYMENTS')}
          >
            <Text
              style={[
                styles.segmentText,
                tab === 'PAYMENTS' && styles.segmentTextActive,
              ]}
            >
              Payments ({payments.length})
            </Text>
          </Pressable>
          <Pressable
            style={[styles.segmentBtn, tab === 'INVOICES' && styles.segmentBtnActive]}
            onPress={() => setTab('INVOICES')}
          >
            <Text
              style={[
                styles.segmentText,
                tab === 'INVOICES' && styles.segmentTextActive,
              ]}
            >
              Invoices ({invoices.length})
            </Text>
          </Pressable>
        </View>

        {/* List */}
        {tab === 'PAYMENTS' ? (
          payments.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>No payment records yet</Text>
              <Text style={styles.emptyBody}>
                Tap &quot;+ Payment&quot; to track advances, TDS, and remaining payouts.
              </Text>
            </View>
          ) : (
            payments.map((p) => {
              const st = statusStyle(p.status);
              const net = Math.max(1, p.totalAmount - p.tdsAmount);
              const pct = Math.min(100, Math.round((p.receivedAmount / net) * 100));
              return (
                <View key={p.id} style={styles.card}>
                  <View style={styles.cardTopRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cardTitle}>{p.collaborationTitle}</Text>
                      <Text style={styles.cardSub}>
                        {p.brandName}
                        {p.tdsAmount > 0
                          ? ` · TDS ${formatCurrency(p.tdsAmount, p.currency)}`
                          : ''}
                      </Text>
                    </View>
                    <View style={[styles.statusPill, { backgroundColor: st.bg }]}>
                      <Text style={[styles.statusPillText, { color: st.fg }]}>
                        {p.status.replace(/_/g, ' ')}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.progressTrack}>
                    <View style={[styles.progressFill, { width: `${pct}%` }]} />
                  </View>

                  <View style={styles.moneyRow}>
                    <Text style={styles.moneyMuted}>
                      Received:{' '}
                      <Text style={styles.moneyStrong}>
                        {formatCurrency(p.receivedAmount, p.currency)}
                      </Text>
                    </Text>
                    <Text style={styles.moneyMuted}>
                      Owed:{' '}
                      <Text
                        style={[
                          styles.moneyStrong,
                          p.outstandingAmount > 0 && { color: colors.coral },
                        ]}
                      >
                        {formatCurrency(p.outstandingAmount, p.currency)}
                      </Text>
                    </Text>
                  </View>

                  {p.outstandingAmount > 0 && (
                    <Pressable
                      style={styles.recordBtn}
                      onPress={() => {
                        setTxTarget(p);
                        setTxAmount(String(p.outstandingAmount));
                        setTxRef('');
                      }}
                    >
                      <Text style={styles.recordBtnText}>Record Payout</Text>
                    </Pressable>
                  )}
                </View>
              );
            })
          )
        ) : invoices.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No invoices generated yet</Text>
            <Text style={styles.emptyBody}>
              Tap &quot;+ Invoice&quot; to generate a numbered invoice for a brand deal.
            </Text>
          </View>
        ) : (
          invoices.map((inv) => {
            const st = statusStyle(inv.status);
            return (
              <View key={inv.id} style={styles.card}>
                <View style={styles.cardTopRow}>
                  <View>
                    <Text style={styles.invNumber}>{inv.invoiceNumber}</Text>
                    <Text style={styles.cardTitle}>{inv.brandName}</Text>
                    <Text style={styles.cardSub}>{inv.collaborationTitle}</Text>
                  </View>
                  <View style={[styles.statusPill, { backgroundColor: st.bg }]}>
                    <Text style={[styles.statusPillText, { color: st.fg }]}>
                      {inv.status}
                    </Text>
                  </View>
                </View>
                <View style={styles.moneyRow}>
                  <Text style={styles.moneyMuted}>
                    Total:{' '}
                    <Text style={styles.moneyStrong}>
                      {formatCurrency(inv.totalAmount, inv.currency)}
                    </Text>
                  </Text>
                  <Text style={styles.moneyMuted}>
                    Due {new Date(inv.dueDate).toLocaleDateString()}
                  </Text>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* MODAL: New Payment */}
      <Modal visible={showNewPayment} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Track Deal Payment</Text>
              <Pressable onPress={() => setShowNewPayment(false)}>
                <Ionicons name="close" size={24} color={colors.ink} />
              </Pressable>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={styles.fieldLabel}>Select Collaboration *</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipRow}
              >
                {collaborations.map((c) => {
                  const active = (dealId || collaborations[0]?.id) === c.id;
                  return (
                    <Pressable
                      key={c.id}
                      style={[styles.selectChip, active && styles.selectChipActive]}
                      onPress={() => {
                        setDealId(c.id);
                        if (c.finalAmount) setTotalAmount(String(c.finalAmount));
                      }}
                    >
                      <Text
                        style={[
                          styles.selectChipText,
                          active && styles.selectChipTextActive,
                        ]}
                      >
                        {c.title}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <Text style={styles.fieldLabel}>Total deal value ({currency}) *</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                placeholder="15000"
                value={totalAmount}
                onChangeText={setTotalAmount}
              />

              <Text style={styles.fieldLabel}>Upfront advance received (optional)</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                placeholder="5000"
                value={advanceAmount}
                onChangeText={setAdvanceAmount}
              />

              <Text style={styles.fieldLabel}>TDS deduction (optional)</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                placeholder="1500"
                value={tdsAmount}
                onChangeText={setTdsAmount}
              />

              <Text style={styles.fieldLabel}>Payment terms (days)</Text>
              <View style={styles.chipWrap}>
                {PAYMENT_TERMS.map((d) => (
                  <Pressable
                    key={d}
                    style={[
                      styles.selectChip,
                      termsDays === d && styles.selectChipActive,
                    ]}
                    onPress={() => setTermsDays(d)}
                  >
                    <Text
                      style={[
                        styles.selectChipText,
                        termsDays === d && styles.selectChipTextActive,
                      ]}
                    >
                      {d} days
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Pressable style={styles.saveBtn} onPress={handleCreatePayment}>
                <Text style={styles.saveBtnText}>Save Payment Record</Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* MODAL: Record Partial/Full Transaction */}
      <Modal visible={Boolean(txTarget)} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            {txTarget && (
              <>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Record Payout</Text>
                  <Pressable onPress={() => setTxTarget(null)}>
                    <Ionicons name="close" size={24} color={colors.ink} />
                  </Pressable>
                </View>
                <Text style={styles.cardSub}>
                  {txTarget.brandName} · {txTarget.collaborationTitle}
                </Text>
                <Text style={styles.fieldLabel}>
                  Amount received ({txTarget.currency}) *
                </Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  value={txAmount}
                  onChangeText={setTxAmount}
                />
                <Text style={styles.fieldLabel}>UTR / UPI Reference (optional)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="UTR123456789"
                  value={txRef}
                  onChangeText={setTxRef}
                />
                <Pressable style={styles.saveBtn} onPress={handleRecordTx}>
                  <Text style={styles.saveBtnText}>Confirm Payment Received</Text>
                </Pressable>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* MODAL: New Invoice */}
      <Modal visible={showNewInvoice} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Generate Invoice</Text>
              <Pressable onPress={() => setShowNewInvoice(false)}>
                <Ionicons name="close" size={24} color={colors.ink} />
              </Pressable>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={styles.fieldLabel}>Select Collaboration *</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipRow}
              >
                {collaborations.map((c) => {
                  const active = (invDealId || collaborations[0]?.id) === c.id;
                  return (
                    <Pressable
                      key={c.id}
                      style={[styles.selectChip, active && styles.selectChipActive]}
                      onPress={() => {
                        setInvDealId(c.id);
                        setInvDesc(`${c.title} deliverables`);
                        if (c.finalAmount) setInvAmount(String(c.finalAmount));
                      }}
                    >
                      <Text
                        style={[
                          styles.selectChipText,
                          active && styles.selectChipTextActive,
                        ]}
                      >
                        {c.title}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <Text style={styles.fieldLabel}>Line item description *</Text>
              <TextInput
                style={styles.input}
                placeholder="1x Instagram Collab Reel + 2 Stories"
                value={invDesc}
                onChangeText={setInvDesc}
              />

              <Text style={styles.fieldLabel}>Amount ({currency}) *</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                placeholder="15000"
                value={invAmount}
                onChangeText={setInvAmount}
              />

              <Text style={styles.fieldLabel}>TDS deduction (optional)</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                placeholder="0"
                value={invTds}
                onChangeText={setInvTds}
              />

              <Pressable style={styles.saveBtn} onPress={handleCreateInvoice}>
                <Text style={styles.saveBtnText}>Generate Invoice</Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: { padding: 20, paddingBottom: 36 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  title: { fontSize: 26, fontWeight: '900', color: colors.ink },
  subtitle: { fontSize: 12, color: colors.inkMuted, marginTop: 2 },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.violet,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radii.pill,
  },
  addBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 20,
  },
  kpiCard: {
    width: '48%',
    borderRadius: radii.lg,
    padding: 15,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  kpiLabelLight: {
    color: 'rgba(255,255,255,0.86)',
    fontSize: 12,
    fontWeight: '700',
  },
  kpiValueLight: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '900',
    marginTop: 6,
  },
  kpiMetaLight: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 6,
  },
  kpiLabelDark: { fontSize: 12, fontWeight: '700', color: colors.ink },
  kpiValueDark: { fontSize: 22, fontWeight: '900', color: colors.ink, marginTop: 6 },
  kpiMetaDark: { fontSize: 11, fontWeight: '600', color: colors.inkMuted, marginTop: 6 },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.md,
    padding: 4,
    marginBottom: 14,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: radii.sm,
    alignItems: 'center',
  },
  segmentBtnActive: { backgroundColor: colors.surface },
  segmentText: { fontSize: 13, fontWeight: '700', color: colors.inkMuted },
  segmentTextActive: { color: colors.ink, fontWeight: '800' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 12,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  invNumber: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.violet,
    marginBottom: 2,
  },
  cardTitle: { fontSize: 16, fontWeight: '800', color: colors.ink },
  cardSub: { fontSize: 12, color: colors.inkMuted, marginTop: 2 },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  statusPillText: { fontSize: 10, fontWeight: '800' },
  progressTrack: {
    height: 8,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.pill,
    overflow: 'hidden',
    marginTop: 12,
    marginBottom: 10,
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.mint,
    borderRadius: radii.pill,
  },
  moneyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  moneyMuted: { fontSize: 13, color: colors.inkMuted },
  moneyStrong: { fontWeight: '900', color: colors.ink },
  recordBtn: {
    marginTop: 12,
    backgroundColor: colors.mintSoft,
    borderRadius: radii.md,
    paddingVertical: 10,
    alignItems: 'center',
  },
  recordBtnText: { color: colors.mint, fontWeight: '800', fontSize: 13 },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: 24,
    alignItems: 'center',
  },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: colors.ink },
  emptyBody: {
    fontSize: 13,
    color: colors.inkMuted,
    marginTop: 6,
    textAlign: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(20,17,31,0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalTitle: { fontSize: 20, fontWeight: '900', color: colors.ink },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.ink,
    marginTop: 10,
    marginBottom: 6,
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    color: colors.ink,
  },
  chipRow: { gap: 8, paddingVertical: 4 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  selectChip: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  selectChipActive: {
    backgroundColor: colors.violetSoft,
    borderColor: colors.violet,
  },
  selectChipText: { fontSize: 12, fontWeight: '700', color: colors.inkMuted },
  selectChipTextActive: { color: colors.violet, fontWeight: '800' },
  saveBtn: {
    backgroundColor: colors.coral,
    borderRadius: radii.md,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 18,
    marginBottom: 12,
  },
  saveBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 15 },
});
