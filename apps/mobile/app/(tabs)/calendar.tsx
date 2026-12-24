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
  CalendarEventDto,
  formatCurrency,
  UsageRightType,
} from '@creator-desk/shared';
import { useAuth } from '../../src/context/AuthContext';
import { useCrm } from '../../src/context/CrmContext';
import { colors, radii } from '../../src/theme/tokens';

const FOLLOW_UP_PRESETS = [
  "Brand hasn't replied to quotation",
  "Brand hasn't shared brief",
  "Brand hasn't approved draft",
  "Brand hasn't made payment",
  'Ask for future collaborations',
];

const USAGE_TYPES: UsageRightType[] = ['ORGANIC', 'PAID_ADS', 'WHITELISTING', 'BOTH'];
const USAGE_DURATIONS = [1, 3, 6, 12];

function kindBadge(kind: CalendarEventDto['kind']) {
  switch (kind) {
    case 'DELIVERABLE':
      return { label: 'Content', bg: colors.violetSoft, fg: colors.violet };
    case 'PAYMENT':
      return { label: 'Payment', bg: colors.mintSoft, fg: colors.mint };
    case 'FOLLOW_UP':
      return { label: 'Follow-up', bg: colors.amberSoft, fg: colors.amber };
    case 'USAGE_EXPIRY':
      return { label: 'Usage Rights', bg: colors.coralSoft, fg: colors.coral };
  }
}

export default function CalendarScreen() {
  const { activeWorkspace } = useAuth();
  const {
    collaborations,
    calendarEvents,
    followUps,
    usageRights,
    createFollowUp,
    completeFollowUp,
    createUsageRight,
  } = useCrm();

  const currency = activeWorkspace?.currency || 'INR';
  const [tab, setTab] = useState<'SCHEDULE' | 'FOLLOWUPS' | 'RIGHTS'>('SCHEDULE');

  // Modals
  const [showNewFollowUp, setShowNewFollowUp] = useState(false);
  const [showNewRight, setShowNewRight] = useState(false);

  // Follow-up form
  const [fuDealId, setFuDealId] = useState('');
  const [fuReason, setFuReason] = useState(FOLLOW_UP_PRESETS[0]);
  const [fuNotes, setFuNotes] = useState('');
  const [fuDaysFromNow, setFuDaysFromNow] = useState(1);

  // Usage Right form
  const [urDealId, setUrDealId] = useState('');
  const [urType, setUrType] = useState<UsageRightType>('PAID_ADS');
  const [urMonths, setUrMonths] = useState(3);
  const [urRenewalFee, setUrRenewalFee] = useState('');

  async function handleSaveFollowUp() {
    const resolvedDealId = fuDealId || collaborations[0]?.id;
    if (!resolvedDealId || !fuReason.trim()) {
      Alert.alert('Check details', 'Select a deal and enter a follow-up reason.');
      return;
    }
    try {
      const scheduledAt = new Date(
        Date.now() + fuDaysFromNow * 86400000,
      ).toISOString();
      await createFollowUp({
        collaborationId: resolvedDealId,
        reason: fuReason.trim(),
        notes: fuNotes.trim() || undefined,
        scheduledAt,
      });
      setFuNotes('');
      setShowNewFollowUp(false);
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to create follow-up.');
    }
  }

  async function handleSaveUsageRight() {
    const resolvedDealId = urDealId || collaborations[0]?.id;
    if (!resolvedDealId) {
      Alert.alert('Select a deal', 'Create a deal first before adding usage rights.');
      return;
    }
    try {
      await createUsageRight({
        collaborationId: resolvedDealId,
        type: urType,
        durationMonths: urMonths,
        whitelisting: urType === 'WHITELISTING' || urType === 'BOTH',
        renewalFee: urRenewalFee ? Number(urRenewalFee) : undefined,
      });
      setUrRenewalFee('');
      setShowNewRight(false);
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to save usage right.');
    }
  }

  const pendingFollowUps = followUps.filter((f) => f.status !== 'COMPLETED');

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Calendar & Alerts</Text>
          <Text style={styles.subtitle}>
            Deadlines, brand follow-ups & ad usage rights
          </Text>
        </View>
        <Pressable
          style={styles.addBtn}
          onPress={() => {
            if (tab === 'RIGHTS') {
              setUrDealId(collaborations[0]?.id || '');
              setShowNewRight(true);
            } else {
              setFuDealId(collaborations[0]?.id || '');
              setShowNewFollowUp(true);
            }
          }}
        >
          <Ionicons name="add" size={20} color="#FFFFFF" />
          <Text style={styles.addBtnText}>
            {tab === 'RIGHTS' ? 'Rights' : 'Follow-up'}
          </Text>
        </Pressable>
      </View>

      {/* Segmented Switch */}
      <View style={styles.segmentWrap}>
        <Pressable
          style={[styles.segmentBtn, tab === 'SCHEDULE' && styles.segmentBtnActive]}
          onPress={() => setTab('SCHEDULE')}
        >
          <Text
            style={[
              styles.segmentText,
              tab === 'SCHEDULE' && styles.segmentTextActive,
            ]}
          >
            Schedule ({calendarEvents.length})
          </Text>
        </Pressable>
        <Pressable
          style={[styles.segmentBtn, tab === 'FOLLOWUPS' && styles.segmentBtnActive]}
          onPress={() => setTab('FOLLOWUPS')}
        >
          <Text
            style={[
              styles.segmentText,
              tab === 'FOLLOWUPS' && styles.segmentTextActive,
            ]}
          >
            Follow-ups ({pendingFollowUps.length})
          </Text>
        </Pressable>
        <Pressable
          style={[styles.segmentBtn, tab === 'RIGHTS' && styles.segmentBtnActive]}
          onPress={() => setTab('RIGHTS')}
        >
          <Text
            style={[
              styles.segmentText,
              tab === 'RIGHTS' && styles.segmentTextActive,
            ]}
          >
            Rights ({usageRights.length})
          </Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.listContent}>
        {tab === 'SCHEDULE' &&
          (calendarEvents.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>Schedule is clear</Text>
              <Text style={styles.emptyBody}>
                Deliverable deadlines, payment due dates, follow-ups, and usage
                rights expiries automatically appear here.
              </Text>
            </View>
          ) : (
            calendarEvents.map((ev) => {
              const badge = kindBadge(ev.kind);
              const dt = new Date(ev.date);
              return (
                <View
                  key={ev.id}
                  style={[styles.card, ev.urgent && styles.cardUrgent]}
                >
                  <View style={styles.cardTopRow}>
                    <View style={[styles.pill, { backgroundColor: badge.bg }]}>
                      <Text style={[styles.pillText, { color: badge.fg }]}>
                        {badge.label}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.dateText,
                        ev.urgent && { color: colors.danger },
                      ]}
                    >
                      {dt.toLocaleDateString(undefined, {
                        day: 'numeric',
                        month: 'short',
                      })}
                    </Text>
                  </View>
                  <Text style={styles.cardTitle}>{ev.title}</Text>
                  <Text style={styles.cardSub}>{ev.subtitle}</Text>
                </View>
              );
            })
          ))}

        {tab === 'FOLLOWUPS' &&
          (followUps.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>No follow-ups scheduled</Text>
              <Text style={styles.emptyBody}>
                Tap &quot;+ Follow-up&quot; so you never forget to chase a brand
                reply, approval, or payment.
              </Text>
            </View>
          ) : (
            followUps.map((f) => {
              const done = f.status === 'COMPLETED';
              return (
                <View
                  key={f.id}
                  style={[styles.card, done && { opacity: 0.55 }]}
                >
                  <View style={styles.cardTopRow}>
                    <Text style={styles.brandTag}>{f.brandName}</Text>
                    <Text style={styles.dateText}>
                      {new Date(f.scheduledAt).toLocaleDateString()}
                    </Text>
                  </View>
                  <Text style={styles.cardTitle}>{f.reason}</Text>
                  <Text style={styles.cardSub}>{f.collaborationTitle}</Text>
                  {!done && (
                    <Pressable
                      style={styles.doneBtn}
                      onPress={() => completeFollowUp(f.id)}
                    >
                      <Text style={styles.doneBtnText}>Mark Follow-up Done</Text>
                    </Pressable>
                  )}
                </View>
              );
            })
          ))}

        {tab === 'RIGHTS' &&
          (usageRights.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>No usage rights tracked</Text>
              <Text style={styles.emptyBody}>
                Track paid ad usage and whitelisting periods to get automatic
                7-day and 1-day renewal alerts.
              </Text>
            </View>
          ) : (
            usageRights.map((u) => (
              <View
                key={u.id}
                style={[styles.card, u.expiringSoon && styles.cardUrgent]}
              >
                <View style={styles.cardTopRow}>
                  <View style={[styles.pill, { backgroundColor: colors.violetSoft }]}>
                    <Text style={[styles.pillText, { color: colors.violet }]}>
                      {u.type.replace(/_/g, ' ')}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.pill,
                      {
                        backgroundColor: u.expiringSoon
                          ? colors.dangerSoft
                          : colors.mintSoft,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.pillText,
                        { color: u.expiringSoon ? colors.danger : colors.mint },
                      ]}
                    >
                      {u.daysUntilExpiry <= 0
                        ? 'Expired'
                        : `Expires in ${u.daysUntilExpiry}d`}
                    </Text>
                  </View>
                </View>
                <Text style={styles.cardTitle}>{u.brandName}</Text>
                <Text style={styles.cardSub}>
                  {u.collaborationTitle} · Ends{' '}
                  {new Date(u.expiryDate).toLocaleDateString()}
                </Text>
                {u.renewalFee !== null && (
                  <Text style={styles.renewalText}>
                    Suggested renewal fee:{' '}
                    {formatCurrency(u.renewalFee, currency)}
                  </Text>
                )}
              </View>
            ))
          ))}
      </ScrollView>

      {/* MODAL: New Follow-up */}
      <Modal visible={showNewFollowUp} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Schedule Follow-up</Text>
              <Pressable onPress={() => setShowNewFollowUp(false)}>
                <Ionicons name="close" size={24} color={colors.ink} />
              </Pressable>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={styles.fieldLabel}>Select Deal *</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipRow}
              >
                {collaborations.map((c) => {
                  const active = (fuDealId || collaborations[0]?.id) === c.id;
                  return (
                    <Pressable
                      key={c.id}
                      style={[styles.selectChip, active && styles.selectChipActive]}
                      onPress={() => setFuDealId(c.id)}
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

              <Text style={styles.fieldLabel}>Quick reason</Text>
              <View style={styles.chipWrap}>
                {FOLLOW_UP_PRESETS.map((preset) => (
                  <Pressable
                    key={preset}
                    style={[
                      styles.selectChip,
                      fuReason === preset && styles.selectChipActive,
                    ]}
                    onPress={() => setFuReason(preset)}
                  >
                    <Text
                      style={[
                        styles.selectChipText,
                        fuReason === preset && styles.selectChipTextActive,
                      ]}
                    >
                      {preset}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={styles.fieldLabel}>Remind in</Text>
              <View style={styles.chipWrap}>
                {[1, 2, 3, 7].map((days) => (
                  <Pressable
                    key={days}
                    style={[
                      styles.selectChip,
                      fuDaysFromNow === days && styles.selectChipActive,
                    ]}
                    onPress={() => setFuDaysFromNow(days)}
                  >
                    <Text
                      style={[
                        styles.selectChipText,
                        fuDaysFromNow === days && styles.selectChipTextActive,
                      ]}
                    >
                      {days === 1 ? 'Tomorrow' : `${days} days`}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={styles.fieldLabel}>Notes (optional)</Text>
              <TextInput
                style={styles.input}
                placeholder="WhatsApp or email thread details"
                value={fuNotes}
                onChangeText={setFuNotes}
              />

              <Pressable style={styles.saveBtn} onPress={handleSaveFollowUp}>
                <Text style={styles.saveBtnText}>Schedule + Auto-Remind</Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* MODAL: New Usage Right */}
      <Modal visible={showNewRight} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Track Usage Rights</Text>
              <Pressable onPress={() => setShowNewRight(false)}>
                <Ionicons name="close" size={24} color={colors.ink} />
              </Pressable>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={styles.fieldLabel}>Select Deal *</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipRow}
              >
                {collaborations.map((c) => {
                  const active = (urDealId || collaborations[0]?.id) === c.id;
                  return (
                    <Pressable
                      key={c.id}
                      style={[styles.selectChip, active && styles.selectChipActive]}
                      onPress={() => setUrDealId(c.id)}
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

              <Text style={styles.fieldLabel}>Usage type</Text>
              <View style={styles.chipWrap}>
                {USAGE_TYPES.map((t) => (
                  <Pressable
                    key={t}
                    style={[
                      styles.selectChip,
                      urType === t && styles.selectChipActive,
                    ]}
                    onPress={() => setUrType(t)}
                  >
                    <Text
                      style={[
                        styles.selectChipText,
                        urType === t && styles.selectChipTextActive,
                      ]}
                    >
                      {t.replace(/_/g, ' ')}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={styles.fieldLabel}>Duration</Text>
              <View style={styles.chipWrap}>
                {USAGE_DURATIONS.map((m) => (
                  <Pressable
                    key={m}
                    style={[
                      styles.selectChip,
                      urMonths === m && styles.selectChipActive,
                    ]}
                    onPress={() => setUrMonths(m)}
                  >
                    <Text
                      style={[
                        styles.selectChipText,
                        urMonths === m && styles.selectChipTextActive,
                      ]}
                    >
                      {m} {m === 1 ? 'month' : 'months'}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={styles.fieldLabel}>
                Extension / renewal fee ({currency}, optional)
              </Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                placeholder="8000"
                value={urRenewalFee}
                onChangeText={setUrRenewalFee}
              />

              <Pressable style={styles.saveBtn} onPress={handleSaveUsageRight}>
                <Text style={styles.saveBtnText}>
                  Save + Schedule Expiry Alerts
                </Text>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 12,
  },
  title: { fontSize: 26, fontWeight: '900', color: colors.ink },
  subtitle: { fontSize: 12, color: colors.inkMuted, marginTop: 2 },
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
    marginBottom: 14,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: radii.sm,
    alignItems: 'center',
  },
  segmentBtnActive: { backgroundColor: colors.surface },
  segmentText: { fontSize: 12, fontWeight: '700', color: colors.inkMuted },
  segmentTextActive: { color: colors.ink, fontWeight: '800' },
  listContent: { paddingHorizontal: 20, paddingBottom: 32, gap: 12 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: 16,
  },
  cardUrgent: {
    borderColor: colors.coral,
    backgroundColor: '#FFF7FA',
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  pillText: { fontSize: 11, fontWeight: '800' },
  brandTag: { fontSize: 12, fontWeight: '800', color: colors.violet },
  dateText: { fontSize: 12, fontWeight: '800', color: colors.inkMuted },
  cardTitle: { fontSize: 16, fontWeight: '800', color: colors.ink },
  cardSub: { fontSize: 13, color: colors.inkMuted, marginTop: 3 },
  renewalText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.mint,
    marginTop: 8,
  },
  doneBtn: {
    marginTop: 12,
    backgroundColor: colors.mintSoft,
    borderRadius: radii.md,
    paddingVertical: 10,
    alignItems: 'center',
  },
  doneBtnText: { color: colors.mint, fontWeight: '800', fontSize: 13 },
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
