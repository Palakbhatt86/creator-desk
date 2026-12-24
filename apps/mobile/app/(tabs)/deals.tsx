import React, { useMemo, useState } from 'react';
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
  CollaborationDto,
  CollaborationStage,
  CollaborationType,
  DELIVERABLE_TYPE_LABELS,
  DeliverableStatus,
  DeliverableType,
  formatCurrency,
  PIPELINE_STAGES,
} from '@creator-desk/shared';
import { useAuth } from '../../src/context/AuthContext';
import { useCrm } from '../../src/context/CrmContext';
import { colors, radii } from '../../src/theme/tokens';

const DEAL_TYPES: CollaborationType[] = ['PAID', 'BARTER', 'PR', 'UGC', 'AFFILIATE'];

const DELIVERABLE_TYPES: DeliverableType[] = [
  'INSTAGRAM_REEL',
  'INSTAGRAM_STORY',
  'INSTAGRAM_POST',
  'UGC_VIDEO',
  'YOUTUBE_SHORTS',
];

const DELIVERABLE_STATUS_FLOW: DeliverableStatus[] = [
  'PENDING',
  'SCRIPTING',
  'SHOOTING',
  'EDITING',
  'DRAFT_SUBMITTED',
  'APPROVED',
  'PUBLISHED',
];

function getStageColors(stage: CollaborationStage) {
  switch (stage) {
    case 'INQUIRY':
      return { bg: colors.skySoft, fg: colors.sky };
    case 'NEGOTIATION':
      return { bg: colors.amberSoft, fg: colors.amber };
    case 'CONFIRMED':
    case 'IN_PROGRESS':
    case 'DRAFT_SUBMITTED':
    case 'APPROVAL':
      return { bg: colors.violetSoft, fg: colors.violet };
    case 'PAYMENT_PENDING':
      return { bg: colors.coralSoft, fg: colors.coral };
    case 'PUBLISHED':
    case 'COMPLETED':
      return { bg: colors.mintSoft, fg: colors.mint };
    default:
      return { bg: colors.surfaceMuted, fg: colors.inkMuted };
  }
}

export default function DealsScreen() {
  const { activeWorkspace } = useAuth();
  const {
    brands,
    collaborations,
    createBrand,
    createCollaboration,
    moveCollaborationStage,
    addDeliverable,
    updateDeliverableStatus,
  } = useCrm();

  const currency = activeWorkspace?.currency || 'INR';

  const [tab, setTab] = useState<'DEALS' | 'BRANDS'>('DEALS');
  const [stageFilter, setStageFilter] = useState<CollaborationStage | 'ALL'>('ALL');
  const [search, setSearch] = useState('');

  // Modals
  const [showNewBrand, setShowNewBrand] = useState(false);
  const [showNewDeal, setShowNewDeal] = useState(false);
  const [selectedDealId, setSelectedDealId] = useState<string | null>(null);

  // New Brand form
  const [brandName, setBrandName] = useState('');
  const [brandCategory, setBrandCategory] = useState('');
  const [brandIg, setBrandIg] = useState('');
  const [brandAgency, setBrandAgency] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');

  // New Deal form
  const [dealBrandId, setDealBrandId] = useState<string>('');
  const [dealTitle, setDealTitle] = useState('');
  const [dealType, setDealType] = useState<CollaborationType>('PAID');
  const [dealAmount, setDealAmount] = useState('');
  const [dealNotes, setDealNotes] = useState('');

  // New Deliverable form inside Deal Detail
  const [delTitle, setDelTitle] = useState('');
  const [delType, setDelType] = useState<DeliverableType>('INSTAGRAM_REEL');

  const selectedDeal: CollaborationDto | null = useMemo(
    () => collaborations.find((c) => c.id === selectedDealId) ?? null,
    [collaborations, selectedDealId],
  );

  const filteredDeals = useMemo(() => {
    return collaborations.filter((c) => {
      if (stageFilter !== 'ALL' && c.stage !== stageFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const matchesTitle = c.title.toLowerCase().includes(q);
        const matchesBrand = c.brand?.name.toLowerCase().includes(q);
        if (!matchesTitle && !matchesBrand) return false;
      }
      return true;
    });
  }, [collaborations, stageFilter, search]);

  const filteredBrands = useMemo(() => {
    if (!search.trim()) return brands;
    const q = search.trim().toLowerCase();
    return brands.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.category?.toLowerCase().includes(q) ||
        b.instagramHandle?.toLowerCase().includes(q),
    );
  }, [brands, search]);

  async function handleSaveBrand() {
    if (!brandName.trim()) {
      Alert.alert('Brand name required', 'Enter the brand name to continue.');
      return;
    }
    try {
      await createBrand({
        name: brandName.trim(),
        category: brandCategory.trim() || undefined,
        instagramHandle: brandIg.trim() || undefined,
        agencyName: brandAgency.trim() || undefined,
        contactName: contactName.trim() || undefined,
        contactEmail: contactEmail.trim() || undefined,
      });
      setBrandName('');
      setBrandCategory('');
      setBrandIg('');
      setBrandAgency('');
      setContactName('');
      setContactEmail('');
      setShowNewBrand(false);
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to create brand.');
    }
  }

  async function handleSaveDeal() {
    const resolvedBrandId = dealBrandId || brands[0]?.id;
    if (!resolvedBrandId) {
      Alert.alert('Add a brand first', 'Create a brand in Brands CRM before adding a deal.');
      return;
    }
    if (!dealTitle.trim()) {
      Alert.alert('Campaign title required', 'Enter a campaign title.');
      return;
    }
    const parsedAmount = dealAmount ? Number(dealAmount) : undefined;
    try {
      await createCollaboration({
        brandId: resolvedBrandId,
        title: dealTitle.trim(),
        type: dealType,
        platform: 'INSTAGRAM',
        stage: 'INQUIRY',
        finalAmount: dealType === 'PAID' || dealType === 'UGC' ? parsedAmount : undefined,
        barterValue: dealType === 'BARTER' || dealType === 'PR' ? parsedAmount : undefined,
        notes: dealNotes.trim() || undefined,
      });
      setDealTitle('');
      setDealAmount('');
      setDealNotes('');
      setShowNewDeal(false);
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to create deal.');
    }
  }

  async function handleAddDeliverable() {
    if (!selectedDeal || !delTitle.trim()) return;
    try {
      await addDeliverable(selectedDeal.id, {
        title: delTitle.trim(),
        type: delType,
        quantity: 1,
      });
      setDelTitle('');
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to add deliverable.');
    }
  }

  function cycleDeliverableStatus(dealId: string, delId: string, current: DeliverableStatus) {
    const idx = DELIVERABLE_STATUS_FLOW.indexOf(current);
    const next = DELIVERABLE_STATUS_FLOW[(idx + 1) % DELIVERABLE_STATUS_FLOW.length];
    updateDeliverableStatus(dealId, delId, next).catch(() => {});
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>
            {tab === 'DEALS' ? 'Deals Pipeline' : 'Brands CRM'}
          </Text>
          <Text style={styles.subtitle}>
            {tab === 'DEALS'
              ? `${collaborations.length} collaborations tracked`
              : `${brands.length} brands in your directory`}
          </Text>
        </View>
        <Pressable
          style={styles.addBtn}
          onPress={() => {
            if (tab === 'DEALS') {
              setDealBrandId(brands[0]?.id || '');
              setShowNewDeal(true);
            } else {
              setShowNewBrand(true);
            }
          }}
        >
          <Ionicons name="add" size={20} color="#FFFFFF" />
          <Text style={styles.addBtnText}>
            {tab === 'DEALS' ? 'New Deal' : 'New Brand'}
          </Text>
        </Pressable>
      </View>

      {/* Segmented switch */}
      <View style={styles.segmentWrap}>
        <Pressable
          style={[styles.segmentBtn, tab === 'DEALS' && styles.segmentBtnActive]}
          onPress={() => setTab('DEALS')}
        >
          <Text
            style={[
              styles.segmentText,
              tab === 'DEALS' && styles.segmentTextActive,
            ]}
          >
            Deals ({collaborations.length})
          </Text>
        </Pressable>
        <Pressable
          style={[styles.segmentBtn, tab === 'BRANDS' && styles.segmentBtnActive]}
          onPress={() => setTab('BRANDS')}
        >
          <Text
            style={[
              styles.segmentText,
              tab === 'BRANDS' && styles.segmentTextActive,
            ]}
          >
            Brands ({brands.length})
          </Text>
        </Pressable>
      </View>

      {/* Search */}
      <View style={styles.searchWrap}>
        <Ionicons name="search" size={16} color={colors.inkMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder={
            tab === 'DEALS'
              ? 'Search campaigns or brands...'
              : 'Search brands, category, @handle...'
          }
          placeholderTextColor={colors.inkMuted}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      {/* Stage filter pills (Deals tab only) */}
      {tab === 'DEALS' && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          <Pressable
            style={[
              styles.filterChip,
              stageFilter === 'ALL' && styles.filterChipActive,
            ]}
            onPress={() => setStageFilter('ALL')}
          >
            <Text
              style={[
                styles.filterChipText,
                stageFilter === 'ALL' && styles.filterChipTextActive,
              ]}
            >
              All ({collaborations.length})
            </Text>
          </Pressable>
          {PIPELINE_STAGES.map((stage) => {
            const count = collaborations.filter((c) => c.stage === stage.key).length;
            const active = stageFilter === stage.key;
            return (
              <Pressable
                key={stage.key}
                style={[styles.filterChip, active && styles.filterChipActive]}
                onPress={() => setStageFilter(stage.key)}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    active && styles.filterChipTextActive,
                  ]}
                >
                  {stage.shortLabel} ({count})
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      {/* Main list */}
      <ScrollView contentContainerStyle={styles.listContent}>
        {tab === 'DEALS' ? (
          filteredDeals.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>No deals here yet</Text>
              <Text style={styles.emptyBody}>
                Tap &quot;+ New Deal&quot; to log your next brand collaboration.
              </Text>
            </View>
          ) : (
            filteredDeals.map((deal) => {
              const stageColor = getStageColors(deal.stage);
              const amount = deal.finalAmount ?? deal.offeredAmount ?? deal.barterValue;
              return (
                <Pressable
                  key={deal.id}
                  style={styles.card}
                  onPress={() => setSelectedDealId(deal.id)}
                >
                  <View style={styles.cardTopRow}>
                    <View style={styles.typePill}>
                      <Text style={styles.typePillText}>{deal.type}</Text>
                    </View>
                    <View
                      style={[styles.stagePill, { backgroundColor: stageColor.bg }]}
                    >
                      <Text style={[styles.stagePillText, { color: stageColor.fg }]}>
                        {deal.stage.replace(/_/g, ' ')}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.cardTitle}>{deal.title}</Text>
                  <Text style={styles.cardSub}>
                    {deal.brand?.name || 'Brand'} · {deal.platform}
                  </Text>

                  <View style={styles.cardBottomRow}>
                    <Text style={styles.amountText}>
                      {amount ? formatCurrency(amount, deal.currency || currency) : 'TBD'}
                    </Text>
                    <Text style={styles.metaText}>
                      {deal.deliverables?.length ?? deal.deliverableCount ?? 0}{' '}
                      deliverables →
                    </Text>
                  </View>
                </Pressable>
              );
            })
          )
        ) : filteredBrands.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No brands found</Text>
            <Text style={styles.emptyBody}>
              Tap &quot;+ New Brand&quot; to add a brand and its contact person.
            </Text>
          </View>
        ) : (
          filteredBrands.map((brand) => {
            const primary = brand.contacts[0];
            return (
              <View key={brand.id} style={styles.card}>
                <View style={styles.cardTopRow}>
                  <Text style={styles.cardTitle}>{brand.name}</Text>
                  <View style={styles.brandBadge}>
                    <Text style={styles.brandBadgeText}>
                      {brand.collaborationCount ?? 0} deals
                    </Text>
                  </View>
                </View>
                <Text style={styles.cardSub}>
                  {[brand.category, brand.instagramHandle, brand.agencyName]
                    .filter(Boolean)
                    .join(' · ') || 'Brand profile'}
                </Text>
                {primary && (
                  <Text style={styles.contactLine}>
                    Contact: {primary.name}
                    {primary.email ? ` (${primary.email})` : ''}
                  </Text>
                )}
              </View>
            );
          })
        )}
      </ScrollView>

      {/* MODAL: New Brand */}
      <Modal visible={showNewBrand} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Brand</Text>
              <Pressable onPress={() => setShowNewBrand(false)}>
                <Ionicons name="close" size={24} color={colors.ink} />
              </Pressable>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={styles.fieldLabel}>Brand name *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Mamaearth"
                value={brandName}
                onChangeText={setBrandName}
              />
              <Text style={styles.fieldLabel}>Category</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Skincare, Fashion, Tech"
                value={brandCategory}
                onChangeText={setBrandCategory}
              />
              <Text style={styles.fieldLabel}>Instagram handle</Text>
              <TextInput
                style={styles.input}
                placeholder="@brand"
                autoCapitalize="none"
                value={brandIg}
                onChangeText={setBrandIg}
              />
              <Text style={styles.fieldLabel}>Agency (optional)</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. XYZ Media"
                value={brandAgency}
                onChangeText={setBrandAgency}
              />
              <Text style={styles.fieldLabel}>Contact person</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Riya Mehta"
                value={contactName}
                onChangeText={setContactName}
              />
              <Text style={styles.fieldLabel}>Contact email</Text>
              <TextInput
                style={styles.input}
                placeholder="riya@brand.com"
                autoCapitalize="none"
                keyboardType="email-address"
                value={contactEmail}
                onChangeText={setContactEmail}
              />
              <Pressable style={styles.saveBtn} onPress={handleSaveBrand}>
                <Text style={styles.saveBtnText}>Save Brand</Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* MODAL: New Deal */}
      <Modal visible={showNewDeal} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>New Collaboration</Text>
              <Pressable onPress={() => setShowNewDeal(false)}>
                <Ionicons name="close" size={24} color={colors.ink} />
              </Pressable>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={styles.fieldLabel}>Select Brand *</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipRow}
              >
                {brands.map((b) => {
                  const active = (dealBrandId || brands[0]?.id) === b.id;
                  return (
                    <Pressable
                      key={b.id}
                      style={[styles.selectChip, active && styles.selectChipActive]}
                      onPress={() => setDealBrandId(b.id)}
                    >
                      <Text
                        style={[
                          styles.selectChipText,
                          active && styles.selectChipTextActive,
                        ]}
                      >
                        {b.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <Text style={styles.fieldLabel}>Campaign title *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Summer Skincare Reel"
                value={dealTitle}
                onChangeText={setDealTitle}
              />

              <Text style={styles.fieldLabel}>Collaboration type</Text>
              <View style={styles.chipWrap}>
                {DEAL_TYPES.map((t) => {
                  const active = dealType === t;
                  return (
                    <Pressable
                      key={t}
                      style={[styles.selectChip, active && styles.selectChipActive]}
                      onPress={() => setDealType(t)}
                    >
                      <Text
                        style={[
                          styles.selectChipText,
                          active && styles.selectChipTextActive,
                        ]}
                      >
                        {t}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.fieldLabel}>
                {dealType === 'BARTER' || dealType === 'PR'
                  ? `Estimated product value (${currency})`
                  : `Deal amount (${currency})`}
              </Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 15000"
                keyboardType="numeric"
                value={dealAmount}
                onChangeText={setDealAmount}
              />

              <Text style={styles.fieldLabel}>Notes</Text>
              <TextInput
                style={styles.input}
                placeholder="Requested 1 reel + 2 stories"
                value={dealNotes}
                onChangeText={setDealNotes}
              />

              <Pressable style={styles.saveBtn} onPress={handleSaveDeal}>
                <Text style={styles.saveBtnText}>Create Deal</Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* MODAL: Deal Detail (Move Pipeline Stage + Manage Deliverables) */}
      <Modal visible={Boolean(selectedDeal)} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            {selectedDeal && (
              <>
                <View style={styles.modalHeader}>
                  <View style={{ flex: 1, paddingRight: 12 }}>
                    <Text style={styles.modalTitle} numberOfLines={1}>
                      {selectedDeal.title}
                    </Text>
                    <Text style={styles.cardSub}>
                      {selectedDeal.brand?.name} · {selectedDeal.type} ·{' '}
                      {selectedDeal.finalAmount || selectedDeal.offeredAmount
                        ? formatCurrency(
                            selectedDeal.finalAmount ??
                              selectedDeal.offeredAmount ??
                              0,
                            selectedDeal.currency || currency,
                          )
                        : 'Value TBD'}
                    </Text>
                  </View>
                  <Pressable onPress={() => setSelectedDealId(null)}>
                    <Ionicons name="close" size={24} color={colors.ink} />
                  </Pressable>
                </View>

                <ScrollView keyboardShouldPersistTaps="handled">
                  <Text style={styles.fieldLabel}>Move pipeline stage</Text>
                  <View style={styles.chipWrap}>
                    {PIPELINE_STAGES.map((stage) => {
                      const active = selectedDeal.stage === stage.key;
                      return (
                        <Pressable
                          key={stage.key}
                          style={[
                            styles.selectChip,
                            active && styles.selectChipActive,
                          ]}
                          onPress={() =>
                            moveCollaborationStage(selectedDeal.id, stage.key)
                          }
                        >
                          <Text
                            style={[
                              styles.selectChipText,
                              active && styles.selectChipTextActive,
                            ]}
                          >
                            {stage.shortLabel}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  <Text style={[styles.fieldLabel, { marginTop: 18 }]}>
                    Deliverables ({selectedDeal.deliverables?.length ?? 0}) — tap
                    status to advance
                  </Text>
                  {(selectedDeal.deliverables || []).map((del) => (
                    <Pressable
                      key={del.id}
                      style={styles.delCard}
                      onPress={() =>
                        cycleDeliverableStatus(selectedDeal.id, del.id, del.status)
                      }
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={styles.delTitle}>{del.title}</Text>
                        <Text style={styles.delMeta}>
                          {DELIVERABLE_TYPE_LABELS[del.type]} · Qty {del.quantity}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.stagePill,
                          {
                            backgroundColor:
                              del.status === 'PUBLISHED'
                                ? colors.mintSoft
                                : colors.violetSoft,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.stagePillText,
                            {
                              color:
                                del.status === 'PUBLISHED'
                                  ? colors.mint
                                  : colors.violet,
                            },
                          ]}
                        >
                          {del.status.replace(/_/g, ' ')}
                        </Text>
                      </View>
                    </Pressable>
                  ))}

                  <Text style={[styles.fieldLabel, { marginTop: 16 }]}>
                    Add deliverable
                  </Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.chipRow}
                  >
                    {DELIVERABLE_TYPES.map((dt) => {
                      const active = delType === dt;
                      return (
                        <Pressable
                          key={dt}
                          style={[
                            styles.selectChip,
                            active && styles.selectChipActive,
                          ]}
                          onPress={() => setDelType(dt)}
                        >
                          <Text
                            style={[
                              styles.selectChipText,
                              active && styles.selectChipTextActive,
                            ]}
                          >
                            {DELIVERABLE_TYPE_LABELS[dt]}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                  <View style={styles.inlineRow}>
                    <TextInput
                      style={[styles.input, { flex: 1 }]}
                      placeholder="e.g. 1x Skincare Collab Reel"
                      value={delTitle}
                      onChangeText={setDelTitle}
                    />
                    <Pressable
                      style={styles.inlineAddBtn}
                      onPress={handleAddDeliverable}
                    >
                      <Text style={styles.saveBtnText}>Add</Text>
                    </Pressable>
                  </View>
                </ScrollView>
              </>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 12,
  },
  title: { fontSize: 26, fontWeight: '900', color: colors.ink },
  subtitle: { fontSize: 13, color: colors.inkMuted, marginTop: 2 },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.coral,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radii.pill,
  },
  addBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 },
  segmentWrap: {
    flexDirection: 'row',
    marginHorizontal: 20,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.md,
    padding: 4,
    marginBottom: 12,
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
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 20,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  searchInput: { flex: 1, fontSize: 14, color: colors.ink },
  filterRow: { paddingHorizontal: 20, gap: 8, paddingBottom: 12 },
  filterChip: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.pill,
    height: 34,
    justifyContent: 'center',
  },
  filterChipActive: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  filterChipText: { fontSize: 12, fontWeight: '700', color: colors.inkMuted },
  filterChipTextActive: { color: '#FFFFFF' },
  listContent: { paddingHorizontal: 20, paddingBottom: 32, gap: 12 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: 16,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  typePill: {
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  typePillText: { fontSize: 11, fontWeight: '800', color: colors.ink },
  stagePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  stagePillText: { fontSize: 11, fontWeight: '800' },
  cardTitle: { fontSize: 17, fontWeight: '800', color: colors.ink },
  cardSub: { fontSize: 13, color: colors.inkMuted, marginTop: 3 },
  cardBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceMuted,
  },
  amountText: { fontSize: 16, fontWeight: '900', color: colors.ink },
  metaText: { fontSize: 12, fontWeight: '700', color: colors.violet },
  brandBadge: {
    backgroundColor: colors.violetSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  brandBadgeText: { fontSize: 11, fontWeight: '800', color: colors.violet },
  contactLine: {
    fontSize: 12,
    color: colors.ink,
    fontWeight: '600',
    marginTop: 8,
  },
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
    marginBottom: 14,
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
  delCard: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: 12,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  delTitle: { fontSize: 14, fontWeight: '800', color: colors.ink },
  delMeta: { fontSize: 12, color: colors.inkMuted, marginTop: 2 },
  inlineRow: { flexDirection: 'row', gap: 8, marginTop: 8, marginBottom: 16 },
  inlineAddBtn: {
    backgroundColor: colors.violet,
    borderRadius: radii.md,
    paddingHorizontal: 18,
    justifyContent: 'center',
  },
});
