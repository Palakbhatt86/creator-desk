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
import {
  AiAnswerDto,
  formatCurrency,
  ProductCategory,
} from '@creator-desk/shared';
import { useAuth } from '../../src/context/AuthContext';
import { useCrm } from '../../src/context/CrmContext';
import { colors, radii } from '../../src/theme/tokens';

const AI_PROMPTS = [
  'Which brands owe me money?',
  'Draft a polite payment follow-up',
  'Which usage rights are expiring soon?',
  'Show my upcoming deadlines',
  'How much did I earn this month?',
];

const PRODUCT_CATEGORIES: ProductCategory[] = [
  'PR_PACKAGE',
  'GIFTED',
  'BARTER',
];

export default function MoreScreen() {
  const { user, workspaces, activeWorkspace, setActiveWorkspaceId, logout } =
    useAuth();
  const {
    brands,
    products,
    analytics,
    createProduct,
    toggleProductDelivered,
    askAssistant,
  } = useCrm();

  const currency = activeWorkspace?.currency || 'INR';
  const [section, setSection] = useState<'AI' | 'ANALYTICS' | 'PR' | 'WORKSPACE'>('AI');

  // AI state
  const [question, setQuestion] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<AiAnswerDto | null>(null);

  // New PR/Barter modal
  const [showNewProduct, setShowNewProduct] = useState(false);
  const [prodName, setProdName] = useState('');
  const [prodCat, setProdCat] = useState<ProductCategory>('PR_PACKAGE');
  const [prodBrandId, setProdBrandId] = useState('');
  const [prodValue, setProdValue] = useState('');
  const [prodTracking, setProdTracking] = useState('');
  const [prodObligation, setProdObligation] = useState(false);

  async function handleAsk(promptText?: string) {
    const q = (promptText ?? question).trim();
    if (!q) return;
    setQuestion(q);
    setAiLoading(true);
    try {
      const res = await askAssistant(q);
      setAiResult(res);
    } catch (err) {
      Alert.alert('Assistant error', err instanceof Error ? err.message : 'Unable to answer.');
    } finally {
      setAiLoading(false);
    }
  }

  async function handleSaveProduct() {
    if (!prodName.trim()) {
      Alert.alert('Product name required', 'Enter the PR/barter item name.');
      return;
    }
    try {
      await createProduct({
        name: prodName.trim(),
        category: prodCat,
        brandId: prodBrandId || brands[0]?.id,
        estimatedValue: prodValue ? Number(prodValue) : undefined,
        trackingNumber: prodTracking.trim() || undefined,
        postingObligation: prodObligation,
      });
      setProdName('');
      setProdValue('');
      setProdTracking('');
      setShowNewProduct(false);
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to save product.');
    }
  }

  const maxMonthly = Math.max(
    1,
    ...analytics.monthlyEarnings.map((m) => m.amount),
  );

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Creator Hub</Text>
        <Text style={styles.subtitle}>
          AI Assistant, Analytics, PR/Barter & Workspace
        </Text>

        {/* Sub-nav pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pillRow}
        >
          {(
            [
              { key: 'AI', label: 'AI Assistant' },
              { key: 'ANALYTICS', label: 'Analytics' },
              { key: 'PR', label: `PR & Barter (${products.length})` },
              { key: 'WORKSPACE', label: 'Workspace' },
            ] as const
          ).map((item) => {
            const active = section === item.key;
            return (
              <Pressable
                key={item.key}
                style={[styles.navPill, active && styles.navPillActive]}
                onPress={() => setSection(item.key)}
              >
                <Text
                  style={[
                    styles.navPillText,
                    active && styles.navPillTextActive,
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* 1. AI ASSISTANT */}
        {section === 'AI' && (
          <View>
            <View style={styles.aiHero}>
              <Text style={styles.aiHeroBadge}>WORKSPACE-SCOPED AI</Text>
              <Text style={styles.aiHeroTitle}>Ask your Creator Desk</Text>
              <Text style={styles.aiHeroSub}>
                Answers strictly from your active workspace deals, payments,
                deadlines, and usage rights.
              </Text>
            </View>

            <View style={styles.askRow}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="Ask e.g. Which brands owe me money?"
                placeholderTextColor={colors.inkMuted}
                value={question}
                onChangeText={setQuestion}
              />
              <Pressable
                style={styles.askBtn}
                onPress={() => handleAsk()}
                disabled={aiLoading}
              >
                <Ionicons name="sparkles" size={18} color="#FFFFFF" />
              </Pressable>
            </View>

            <View style={styles.chipWrap}>
              {AI_PROMPTS.map((p) => (
                <Pressable
                  key={p}
                  style={styles.promptChip}
                  onPress={() => handleAsk(p)}
                >
                  <Text style={styles.promptChipText}>{p}</Text>
                </Pressable>
              ))}
            </View>

            {aiResult && (
              <View style={styles.aiAnswerCard}>
                <Text style={styles.aiAnswerText}>{aiResult.answer}</Text>
                {aiResult.highlights.map((h, i) => (
                  <Text key={i} style={styles.aiBullet}>
                    • {h}
                  </Text>
                ))}
                {aiResult.draftMessage && (
                  <View style={styles.draftBox}>
                    <Text style={styles.draftLabel}>READY-TO-SEND DRAFT</Text>
                    <Text style={styles.draftText}>{aiResult.draftMessage}</Text>
                  </View>
                )}
              </View>
            )}
          </View>
        )}

        {/* 2. ANALYTICS */}
        {section === 'ANALYTICS' && (
          <View>
            <View style={styles.grid}>
              <View style={[styles.kpiCard, { backgroundColor: colors.violet }]}>
                <Text style={styles.kpiLabelLight}>Avg deal value</Text>
                <Text style={styles.kpiValueLight}>
                  {formatCurrency(analytics.averageDealValue, currency)}
                </Text>
                <Text style={styles.kpiMetaLight}>
                  {analytics.completedCampaigns} completed
                </Text>
              </View>

              <View style={[styles.kpiCard, { backgroundColor: colors.mint }]}>
                <Text style={styles.kpiLabelLight}>Negotiation uplift</Text>
                <Text style={styles.kpiValueLight}>
                  +{analytics.negotiationUpliftPercent}%
                </Text>
                <Text style={styles.kpiMetaLight}>
                  +{formatCurrency(analytics.negotiationUpliftTotal, currency)} earned
                </Text>
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardHeading}>Monthly Cash Revenue</Text>
              <View style={styles.barChart}>
                {analytics.monthlyEarnings.map((m) => {
                  const pct = Math.max(8, Math.round((m.amount / maxMonthly) * 100));
                  return (
                    <View key={m.month} style={styles.barCol}>
                      <View style={styles.barTrack}>
                        <View style={[styles.barFill, { height: `${pct}%` }]} />
                      </View>
                      <Text style={styles.barMonth}>{m.month}</Text>
                    </View>
                  );
                })}
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardHeading}>Top Profitable Brands</Text>
              {analytics.topBrands.length === 0 ? (
                <Text style={styles.cardSub}>Add deals to see top brands.</Text>
              ) : (
                analytics.topBrands.map((b) => (
                  <View key={b.brandId} style={styles.listRow}>
                    <View>
                      <Text style={styles.rowTitle}>{b.brandName}</Text>
                      <Text style={styles.cardSub}>{b.dealCount} deal(s)</Text>
                    </View>
                    <Text style={styles.rowValue}>
                      {formatCurrency(b.totalValue, currency)}
                    </Text>
                  </View>
                ))
              )}
            </View>

            <View style={styles.card}>
              <Text style={styles.cardHeading}>Payment Ageing</Text>
              <View style={styles.listRow}>
                <Text style={styles.cardSub}>Current (not yet due)</Text>
                <Text style={styles.rowValue}>
                  {formatCurrency(analytics.paymentAgeing.current, currency)}
                </Text>
              </View>
              <View style={styles.listRow}>
                <Text style={styles.cardSub}>1–15 days overdue</Text>
                <Text style={[styles.rowValue, { color: colors.amber }]}>
                  {formatCurrency(analytics.paymentAgeing.days1to15, currency)}
                </Text>
              </View>
              <View style={styles.listRow}>
                <Text style={styles.cardSub}>16+ days overdue</Text>
                <Text style={[styles.rowValue, { color: colors.danger }]}>
                  {formatCurrency(
                    analytics.paymentAgeing.days16to30 +
                      analytics.paymentAgeing.over30Days,
                    currency,
                  )}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* 3. PR & BARTER TRACKER */}
        {section === 'PR' && (
          <View>
            <View style={styles.prHeader}>
              <View>
                <Text style={styles.cardHeading}>
                  PR & Barter Value:{' '}
                  {formatCurrency(analytics.totalPrBarterValue, currency)}
                </Text>
                <Text style={styles.cardSub}>Tracked separately from cash income</Text>
              </View>
              <Pressable
                style={styles.addBtn}
                onPress={() => {
                  setProdBrandId(brands[0]?.id || '');
                  setShowNewProduct(true);
                }}
              >
                <Ionicons name="add" size={18} color="#FFFFFF" />
                <Text style={styles.addBtnText}>Add</Text>
              </Pressable>
            </View>

            {products.map((p) => {
              const delivered = Boolean(p.deliveredAt);
              return (
                <Pressable
                  key={p.id}
                  style={styles.card}
                  onPress={() => toggleProductDelivered(p.id)}
                >
                  <View style={styles.listRow}>
                    <View style={styles.typePill}>
                      <Text style={styles.typePillText}>
                        {p.category.replace(/_/g, ' ')}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.typePill,
                        {
                          backgroundColor: delivered
                            ? colors.mintSoft
                            : colors.amberSoft,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.typePillText,
                          { color: delivered ? colors.mint : colors.amber },
                        ]}
                      >
                        {delivered ? 'Delivered' : 'In Transit'}
                      </Text>
                    </View>
                  </View>
                  <Text style={[styles.rowTitle, { marginTop: 8 }]}>{p.name}</Text>
                  <Text style={styles.cardSub}>
                    {[
                      p.brandName,
                      p.estimatedValue
                        ? formatCurrency(p.estimatedValue, currency)
                        : null,
                      p.postingObligation ? 'Posting required' : 'Gifted (no post)',
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                  {p.trackingNumber && (
                    <Text style={styles.trackingText}>
                      Tracking: {p.trackingNumber} (tap card to toggle delivered)
                    </Text>
                  )}
                </Pressable>
              );
            })}
          </View>
        )}

        {/* 4. WORKSPACE & SETTINGS */}
        {section === 'WORKSPACE' && (
          <View>
            <Text style={styles.cardSub}>
              Signed in as {user?.name} ({user?.email})
            </Text>
            <View style={[styles.card, { marginTop: 12 }]}>
              <Text style={styles.cardHeading}>Switch Workspace</Text>
              {workspaces.map((ws) => {
                const selected = ws.id === activeWorkspace?.id;
                return (
                  <Pressable
                    key={ws.id}
                    style={[styles.wsRow, selected && styles.wsRowSelected]}
                    onPress={() => setActiveWorkspaceId(ws.id)}
                  >
                    <View>
                      <Text style={styles.rowTitle}>{ws.name}</Text>
                      <Text style={styles.cardSub}>
                        {ws.type} · {ws.role} · {ws.currency}
                      </Text>
                    </View>
                    {selected && <Text style={styles.activeTag}>Active</Text>}
                  </Pressable>
                );
              })}
            </View>

            <Pressable style={styles.logoutBtn} onPress={logout}>
              <Text style={styles.logoutText}>Sign out</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>

      {/* MODAL: New PR / Barter Product */}
      <Modal visible={showNewProduct} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Log PR / Barter Item</Text>
              <Pressable onPress={() => setShowNewProduct(false)}>
                <Ionicons name="close" size={24} color={colors.ink} />
              </Pressable>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={styles.fieldLabel}>Product / Package name *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Summer Skincare PR Box"
                value={prodName}
                onChangeText={setProdName}
              />

              <Text style={styles.fieldLabel}>Category</Text>
              <View style={styles.chipWrap}>
                {PRODUCT_CATEGORIES.map((c) => (
                  <Pressable
                    key={c}
                    style={[
                      styles.selectChip,
                      prodCat === c && styles.selectChipActive,
                    ]}
                    onPress={() => setProdCat(c)}
                  >
                    <Text
                      style={[
                        styles.selectChipText,
                        prodCat === c && styles.selectChipTextActive,
                      ]}
                    >
                      {c.replace(/_/g, ' ')}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={styles.fieldLabel}>Estimated value ({currency})</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                placeholder="4500"
                value={prodValue}
                onChangeText={setProdValue}
              />

              <Text style={styles.fieldLabel}>Tracking number (optional)</Text>
              <TextInput
                style={styles.input}
                placeholder="BLUEDART-88392"
                value={prodTracking}
                onChangeText={setProdTracking}
              />

              <Pressable
                style={[
                  styles.selectChip,
                  { marginTop: 12, alignSelf: 'flex-start' },
                  prodObligation && styles.selectChipActive,
                ]}
                onPress={() => setProdObligation((v) => !v)}
              >
                <Text
                  style={[
                    styles.selectChipText,
                    prodObligation && styles.selectChipTextActive,
                  ]}
                >
                  {prodObligation
                    ? '✓ Posting obligation required'
                    : 'No posting obligation (gifted)'}
                </Text>
              </Pressable>

              <Pressable style={styles.saveBtn} onPress={handleSaveProduct}>
                <Text style={styles.saveBtnText}>Save Product</Text>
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
  title: { fontSize: 26, fontWeight: '900', color: colors.ink },
  subtitle: { fontSize: 13, color: colors.inkMuted, marginTop: 3, marginBottom: 14 },
  pillRow: { gap: 8, paddingBottom: 16 },
  navPill: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
  },
  navPillActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  navPillText: { fontSize: 12, fontWeight: '800', color: colors.inkMuted },
  navPillTextActive: { color: '#FFFFFF' },
  aiHero: {
    backgroundColor: colors.violet,
    borderRadius: radii.lg,
    padding: 18,
    marginBottom: 14,
  },
  aiHeroBadge: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
  },
  aiHeroTitle: { color: '#FFFFFF', fontSize: 22, fontWeight: '900', marginTop: 4 },
  aiHeroSub: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 13,
    marginTop: 4,
    lineHeight: 19,
  },
  askRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  askBtn: {
    backgroundColor: colors.coral,
    borderRadius: radii.md,
    paddingHorizontal: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  promptChip: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  promptChipText: { fontSize: 12, fontWeight: '700', color: colors.ink },
  aiAnswerCard: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.violet,
    borderRadius: radii.lg,
    padding: 16,
  },
  aiAnswerText: { fontSize: 15, fontWeight: '800', color: colors.ink, marginBottom: 8 },
  aiBullet: { fontSize: 13, color: colors.inkMuted, marginTop: 4 },
  draftBox: {
    marginTop: 14,
    backgroundColor: colors.violetSoft,
    borderRadius: radii.md,
    padding: 12,
  },
  draftLabel: {
    fontSize: 10,
    fontWeight: '900',
    color: colors.violet,
    marginBottom: 6,
  },
  draftText: { fontSize: 13, color: colors.ink, lineHeight: 19 },
  grid: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  kpiCard: { flex: 1, borderRadius: radii.lg, padding: 16 },
  kpiLabelLight: { color: 'rgba(255,255,255,0.86)', fontSize: 12, fontWeight: '700' },
  kpiValueLight: { color: '#FFFFFF', fontSize: 24, fontWeight: '900', marginTop: 6 },
  kpiMetaLight: { color: 'rgba(255,255,255,0.82)', fontSize: 11, fontWeight: '600', marginTop: 6 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 12,
  },
  cardHeading: { fontSize: 15, fontWeight: '900', color: colors.ink, marginBottom: 10 },
  cardSub: { fontSize: 12, color: colors.inkMuted, marginTop: 2 },
  barChart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 110,
    gap: 10,
    paddingTop: 8,
  },
  barCol: { flex: 1, alignItems: 'center', height: '100%' },
  barTrack: {
    flex: 1,
    width: '70%',
    backgroundColor: colors.surfaceMuted,
    borderRadius: 8,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: { width: '100%', backgroundColor: colors.coral, borderRadius: 8 },
  barMonth: { fontSize: 11, fontWeight: '700', color: colors.inkMuted, marginTop: 6 },
  listRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  rowTitle: { fontSize: 15, fontWeight: '800', color: colors.ink },
  rowValue: { fontSize: 14, fontWeight: '900', color: colors.ink },
  prHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.coral,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: radii.pill,
  },
  addBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 },
  typePill: {
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  typePillText: { fontSize: 10, fontWeight: '800', color: colors.ink },
  trackingText: { fontSize: 11, color: colors.violet, fontWeight: '700', marginTop: 8 },
  wsRow: {
    padding: 12,
    borderRadius: radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  wsRowSelected: { backgroundColor: colors.coralSoft },
  activeTag: { fontSize: 12, fontWeight: '800', color: colors.coral },
  logoutBtn: {
    marginTop: 12,
    backgroundColor: colors.dangerSoft,
    borderRadius: radii.md,
    paddingVertical: 15,
    alignItems: 'center',
  },
  logoutText: { color: colors.danger, fontWeight: '800', fontSize: 15 },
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
