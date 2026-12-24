import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { DELIVERABLE_TYPE_LABELS, formatCurrency } from '@creator-desk/shared';
import { useAuth } from '../../src/context/AuthContext';
import { useCrm } from '../../src/context/CrmContext';
import { colors, radii } from '../../src/theme/tokens';

export default function DashboardScreen() {
  const router = useRouter();
  const { user, activeWorkspace, workspaces, setActiveWorkspaceId, isDemoMode } =
    useAuth();
  const {
    dashboard,
    reminders,
    snoozeReminder,
    completeReminder,
    updateDeliverableStatus,
  } = useCrm();
  const [showReminders, setShowReminders] = useState(false);

  const currency = activeWorkspace?.currency || 'INR';

  function cycleWorkspace() {
    if (workspaces.length <= 1 || !activeWorkspace) return;
    const idx = workspaces.findIndex((w) => w.id === activeWorkspace.id);
    const next = workspaces[(idx + 1) % workspaces.length];
    setActiveWorkspaceId(next.id);
  }

  const pipelineCards = [
    {
      label: 'Inquiry',
      count: dashboard.pipelineCounts['INQUIRY'] || 0,
      bg: colors.skySoft,
      fg: colors.sky,
    },
    {
      label: 'Negotiating',
      count: dashboard.pipelineCounts['NEGOTIATION'] || 0,
      bg: colors.amberSoft,
      fg: colors.amber,
    },
    {
      label: 'Creating',
      count:
        (dashboard.pipelineCounts['CONFIRMED'] || 0) +
        (dashboard.pipelineCounts['IN_PROGRESS'] || 0) +
        (dashboard.pipelineCounts['DRAFT_SUBMITTED'] || 0),
      bg: colors.violetSoft,
      fg: colors.violet,
    },
    {
      label: 'Pay Due',
      count: dashboard.pipelineCounts['PAYMENT_PENDING'] || 0,
      bg: colors.coralSoft,
      fg: colors.coral,
    },
  ];

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        {/* Top bar */}
        <View style={styles.topRow}>
          <Pressable style={styles.workspacePill} onPress={cycleWorkspace}>
            <View
              style={[
                styles.workspaceDot,
                {
                  backgroundColor:
                    activeWorkspace?.type === 'AGENCY'
                      ? colors.violet
                      : colors.coral,
                },
              ]}
            />
            <Text style={styles.workspacePillText} numberOfLines={1}>
              {activeWorkspace?.name || 'Creator Desk'}
            </Text>
            {workspaces.length > 1 && (
              <Ionicons
                name="swap-horizontal"
                size={14}
                color={colors.inkMuted}
              />
            )}
          </Pressable>

          <Pressable
            style={styles.bellBtn}
            onPress={() => setShowReminders(true)}
          >
            <Ionicons name="notifications" size={20} color={colors.ink} />
            {reminders.length > 0 && <View style={styles.bellDot} />}
          </Pressable>
        </View>

        {isDemoMode && (
          <View style={styles.demoBanner}>
            <Text style={styles.demoBannerText}>
              Demo Preview · Interactive CRM active (changes update live)
            </Text>
          </View>
        )}

        {/* Smart Reminder Spotlight */}
        {reminders.length > 0 && (
          <Pressable
            style={styles.reminderBanner}
            onPress={() => setShowReminders(true)}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.reminderBannerLabel}>
                {reminders[0].isOverdue ? 'OVERDUE REMINDER' : 'SMART REMINDER'}
              </Text>
              <Text style={styles.reminderBannerTitle}>
                {reminders[0].title}
              </Text>
              {reminders[0].message && (
                <Text style={styles.reminderBannerSub} numberOfLines={1}>
                  {reminders[0].message}
                </Text>
              )}
            </View>
            <Text style={styles.reminderBannerAction}>View ({reminders.length})</Text>
          </Pressable>
        )}

        {/* Greeting */}
        <Text style={styles.greeting}>
          Hey {user?.name?.split(' ')[0] || 'Creator'} ✨
        </Text>
        <Text style={styles.subGreeting}>
          Here is your live creator command centre.
        </Text>

        {/* Bold KPI Bento Grid */}
        <View style={styles.grid}>
          <Pressable
            style={[styles.kpiCard, { backgroundColor: colors.coral }]}
            onPress={() => router.push('/(tabs)/deals')}
          >
            <Text style={styles.kpiLabelLight}>Active deals</Text>
            <Text style={styles.kpiValueLight}>
              {String(dashboard.activeDeals).padStart(2, '0')}
            </Text>
            <Text style={styles.kpiMetaLight}>
              {dashboard.totalDeals} total deals
            </Text>
          </Pressable>

          <Pressable
            style={[styles.kpiCard, { backgroundColor: colors.violet }]}
            onPress={() => router.push('/(tabs)/finance')}
          >
            <Text style={styles.kpiLabelLight}>Pending payments</Text>
            <Text style={styles.kpiValueLight}>
              {formatCurrency(dashboard.pendingPayments, currency)}
            </Text>
            <Text style={styles.kpiMetaLight}>
              Received: {formatCurrency(dashboard.receivedRevenue, currency)}
            </Text>
          </Pressable>

          <View
            style={[
              styles.kpiCard,
              { backgroundColor: colors.amberSoft, borderColor: colors.amber },
            ]}
          >
            <Text style={[styles.kpiLabelDark, { color: colors.ink }]}>
              Content to deliver
            </Text>
            <Text style={[styles.kpiValueDark, { color: colors.ink }]}>
              {String(dashboard.pendingDeliverables).padStart(2, '0')}
            </Text>
            <Text style={styles.kpiMetaDark}>Pending deliverables</Text>
          </View>

          <Pressable
            style={[
              styles.kpiCard,
              { backgroundColor: colors.mintSoft, borderColor: colors.mint },
            ]}
            onPress={() => router.push('/(tabs)/finance')}
          >
            <Text style={[styles.kpiLabelDark, { color: colors.ink }]}>
              Monthly earnings
            </Text>
            <Text style={[styles.kpiValueDark, { color: colors.ink }]}>
              {formatCurrency(dashboard.monthlyEarnings, currency)}
            </Text>
            <Text style={styles.kpiMetaDark}>
              {dashboard.totalBrands} brands in CRM →
            </Text>
          </Pressable>
        </View>

        {/* Pipeline Snapshot */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Pipeline snapshot</Text>
          <Pressable onPress={() => router.push('/(tabs)/deals')}>
            <Text style={styles.linkText}>Open pipeline →</Text>
          </Pressable>
        </View>
        <View style={styles.pipelineRow}>
          {pipelineCards.map((stage) => (
            <Pressable
              key={stage.label}
              style={[styles.stagePill, { backgroundColor: stage.bg }]}
              onPress={() => router.push('/(tabs)/deals')}
            >
              <Text style={[styles.stageCount, { color: stage.fg }]}>
                {stage.count}
              </Text>
              <Text style={styles.stageLabel}>{stage.label}</Text>
            </Pressable>
          ))}
        </View>

        {/* Upcoming Deliverables */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Upcoming deliverables</Text>
          <Text style={styles.pendingPill}>
            {dashboard.upcomingDeliverables.length} open
          </Text>
        </View>

        <View style={styles.reminderList}>
          {dashboard.upcomingDeliverables.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                All caught up! No pending deliverables right now.
              </Text>
            </View>
          ) : (
            dashboard.upcomingDeliverables.map((item) => (
              <Pressable
                key={item.id}
                onPress={() =>
                  updateDeliverableStatus(
                    item.collaborationId,
                    item.id,
                    'PUBLISHED',
                  ).catch(() => {})
                }
                style={styles.reminderCard}
              >
                <View style={styles.reminderLeft}>
                  <View style={styles.checkCircle} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.reminderTitle}>{item.title}</Text>
                    <Text style={styles.reminderSubtitle}>
                      {item.brandName} · {DELIVERABLE_TYPE_LABELS[item.type]}
                    </Text>
                  </View>
                </View>
                <View style={styles.tag}>
                  <Text style={styles.tagText}>
                    {item.status.replace(/_/g, ' ')}
                  </Text>
                </View>
              </Pressable>
            ))
          )}
        </View>
      </ScrollView>

      {/* Smart Reminder Popup Modal */}
      <Modal visible={showReminders} animationType="fade" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.popupCard}>
            <View style={styles.popupHeader}>
              <View>
                <Text style={styles.popupBadge}>CREATOR DESK REMINDERS</Text>
                <Text style={styles.popupTitle}>
                  {reminders.length} active reminder
                  {reminders.length === 1 ? '' : 's'}
                </Text>
              </View>
              <Pressable onPress={() => setShowReminders(false)}>
                <Ionicons name="close" size={24} color={colors.ink} />
              </Pressable>
            </View>

            <ScrollView style={{ maxHeight: 360 }}>
              {reminders.length === 0 ? (
                <Text style={styles.emptyText}>
                  You&apos;re all caught up! No pending reminders.
                </Text>
              ) : (
                reminders.map((r) => (
                  <View
                    key={r.id}
                    style={[
                      styles.popupItem,
                      r.isOverdue && styles.popupItemOverdue,
                    ]}
                  >
                    <Text style={styles.popupItemTitle}>{r.title}</Text>
                    {r.message && (
                      <Text style={styles.popupItemMsg}>{r.message}</Text>
                    )}
                    <View style={styles.popupActions}>
                      <Pressable
                        style={styles.snoozeBtn}
                        onPress={() => snoozeReminder(r.id, 60)}
                      >
                        <Text style={styles.snoozeBtnText}>Snooze 1h</Text>
                      </Pressable>
                      <Pressable
                        style={styles.snoozeBtn}
                        onPress={() => snoozeReminder(r.id, 1440)}
                      >
                        <Text style={styles.snoozeBtnText}>Tomorrow</Text>
                      </Pressable>
                      <Pressable
                        style={styles.completeBtn}
                        onPress={() => completeReminder(r.id)}
                      >
                        <Text style={styles.completeBtnText}>Done</Text>
                      </Pressable>
                    </View>
                  </View>
                ))
              )}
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
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  workspacePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
    maxWidth: '75%',
  },
  workspaceDot: { width: 9, height: 9, borderRadius: 99 },
  workspacePillText: {
    fontWeight: '800',
    fontSize: 13,
    color: colors.ink,
  },
  bellBtn: {
    width: 42,
    height: 42,
    borderRadius: 99,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellDot: {
    position: 'absolute',
    top: 9,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 99,
    backgroundColor: colors.coral,
  },
  demoBanner: {
    backgroundColor: colors.violetSoft,
    borderRadius: radii.md,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginBottom: 14,
  },
  demoBannerText: {
    color: colors.violet,
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  greeting: {
    fontSize: 28,
    fontWeight: '900',
    color: colors.ink,
  },
  subGreeting: {
    fontSize: 14,
    color: colors.inkMuted,
    marginTop: 4,
    marginBottom: 18,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  kpiCard: {
    width: '48%',
    borderRadius: radii.lg,
    padding: 16,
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
    fontSize: 24,
    fontWeight: '900',
    marginTop: 6,
  },
  kpiMetaLight: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 6,
  },
  kpiLabelDark: { fontSize: 12, fontWeight: '700' },
  kpiValueDark: { fontSize: 24, fontWeight: '900', marginTop: 6 },
  kpiMetaDark: {
    color: colors.inkMuted,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 6,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 18, fontWeight: '900', color: colors.ink },
  linkText: { fontSize: 13, fontWeight: '800', color: colors.coral },
  pendingPill: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.coral,
    backgroundColor: colors.coralSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  pipelineRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 24,
  },
  stagePill: {
    flex: 1,
    borderRadius: radii.md,
    paddingVertical: 12,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  stageCount: { fontSize: 20, fontWeight: '900' },
  stageLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.ink,
    marginTop: 2,
    textAlign: 'center',
  },
  reminderList: { gap: 10 },
  reminderCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    padding: 14,
    borderWidth: 1.5,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  reminderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  checkCircle: {
    width: 22,
    height: 22,
    borderRadius: 99,
    borderWidth: 2,
    borderColor: colors.coral,
  },
  reminderTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.ink,
  },
  reminderSubtitle: {
    fontSize: 12,
    color: colors.inkMuted,
    marginTop: 2,
  },
  tag: {
    backgroundColor: colors.violetSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  tagText: { fontSize: 10, fontWeight: '800', color: colors.violet },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: 18,
    alignItems: 'center',
  },
  emptyText: { fontSize: 13, color: colors.inkMuted, fontWeight: '600' },
  reminderBanner: {
    backgroundColor: '#FFF0F5',
    borderWidth: 1.5,
    borderColor: colors.coral,
    borderRadius: radii.lg,
    padding: 14,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  reminderBannerLabel: {
    fontSize: 10,
    fontWeight: '900',
    color: colors.coral,
    letterSpacing: 0.8,
  },
  reminderBannerTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.ink,
    marginTop: 2,
  },
  reminderBannerSub: { fontSize: 12, color: colors.inkMuted, marginTop: 2 },
  reminderBannerAction: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.coral,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(20,17,31,0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  popupCard: {
    backgroundColor: colors.background,
    borderRadius: 24,
    padding: 20,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  popupHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  popupBadge: {
    fontSize: 10,
    fontWeight: '900',
    color: colors.coral,
    letterSpacing: 1,
  },
  popupTitle: { fontSize: 20, fontWeight: '900', color: colors.ink, marginTop: 2 },
  popupItem: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: 14,
    marginBottom: 10,
  },
  popupItemOverdue: { borderColor: colors.coral, backgroundColor: '#FFF7FA' },
  popupItemTitle: { fontSize: 15, fontWeight: '800', color: colors.ink },
  popupItemMsg: { fontSize: 12, color: colors.inkMuted, marginTop: 4 },
  popupActions: { flexDirection: 'row', gap: 8, marginTop: 12 },
  snoozeBtn: {
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: radii.pill,
  },
  snoozeBtnText: { fontSize: 11, fontWeight: '800', color: colors.ink },
  completeBtn: {
    backgroundColor: colors.mint,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radii.pill,
    marginLeft: 'auto',
  },
  completeBtnText: { fontSize: 11, fontWeight: '800', color: '#FFFFFF' },
});
