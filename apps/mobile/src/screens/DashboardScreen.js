import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuthStore, useDashboardStore, useLeadStore, useInquiryStore, useTransactionStore } from '../context/store';
import { colors, spacing, fontSize, borderRadius } from '../utils/theme';

const StatCard = ({ title, value, subtitle, accent }) => (
  <View style={[styles.statCard, { borderLeftColor: accent }]}>
    <View style={styles.statContent}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statTitle}>{title}</Text>
      {subtitle ? <Text style={styles.statSubtitle}>{subtitle}</Text> : null}
    </View>
  </View>
);

const ActionCard = ({ title, body, onPress }) => (
  <TouchableOpacity style={styles.actionButton} onPress={onPress}>
    <Text style={styles.actionTitle}>{title}</Text>
    <Text style={styles.actionText}>{body}</Text>
  </TouchableOpacity>
);

export const DashboardScreen = () => {
  const navigation = useNavigation();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const { stats, isLoading, fetchDashboardStats } = useDashboardStore();
  const { leads, fetchLeads } = useLeadStore();
  const { inquiries, fetchInquiries } = useInquiryStore();
  const { transactions, fetchTransactions } = useTransactionStore();

  useEffect(() => {
    fetchDashboardStats();
    fetchLeads({ status: 'new' });
    fetchInquiries({ status: 'new' });
    fetchTransactions({ status: 'pending' });
  }, [fetchDashboardStats, fetchLeads, fetchInquiries, fetchTransactions]);

  if (isLoading && !stats) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.headerEyebrow}>RealEstate mobile</Text>
        <Text style={styles.headerTitle}>Broker control center</Text>
        <Text style={styles.headerSubtitle}>
          Signed in as {user?.phone || 'staff user'}.
        </Text>
        <TouchableOpacity style={styles.logoutButton} onPress={logout}>
          <Text style={styles.logoutText}>Sign out</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsGrid}>
        <StatCard title="Total properties" value={stats?.totalProperties || 0} accent={colors.primary} />
        <StatCard title="New leads" value={leads.length || 0} subtitle="Ready for follow-up" accent={colors.info} />
        <StatCard title="Open deals" value={transactions.length || 0} subtitle="Pending or negotiating" accent={colors.warning} />
        <StatCard title="Sales volume" value={`ETB ${((stats?.totalSales || 0) / 1000000).toFixed(1)}M`} accent={colors.success} />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quick actions</Text>
        <View style={styles.actionsGrid}>
          <ActionCard
            title="Add property"
            body="Create a listing with the fields your backend requires."
            onPress={() => navigation.navigate('Properties', { screen: 'PropertyForm' })}
          />
          <ActionCard
            title="Add lead"
            body="Capture a new buyer, renter, seller, or investor lead."
            onPress={() => navigation.navigate('Leads', { screen: 'LeadForm' })}
          />
          <ActionCard
            title="Review inquiries"
            body="Check recent inbound conversations and assign follow-up."
            onPress={() => navigation.navigate('Leads', { screen: 'Inquiries' })}
          />
          <ActionCard
            title="View commissions"
            body="See completed deals and commission totals."
            onPress={() => navigation.navigate('Transactions', { screen: 'Commissions' })}
          />
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent leads</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Leads')}>
            <Text style={styles.seeAll}>Open leads</Text>
          </TouchableOpacity>
        </View>
        {leads.slice(0, 5).map((lead) => (
          <View key={lead._id} style={styles.listCard}>
            <View style={styles.listBody}>
              <Text style={styles.listTitle}>{lead.name}</Text>
              <Text style={styles.listText}>{lead.phone}</Text>
              <Text style={styles.listMuted}>{lead.interestType}</Text>
            </View>
            <View style={[styles.statusBadge, { backgroundColor: colors.info }]}>
              <Text style={styles.statusText}>{lead.status}</Text>
            </View>
          </View>
        ))}
        {leads.length === 0 ? <Text style={styles.emptyText}>No new leads yet.</Text> : null}
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent inquiries</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Leads', { screen: 'Inquiries' })}>
            <Text style={styles.seeAll}>Open inbox</Text>
          </TouchableOpacity>
        </View>
        {inquiries.slice(0, 5).map((inquiry) => (
          <View key={inquiry._id} style={styles.listCard}>
            <View style={styles.listBody}>
              <Text style={styles.listTitle}>{inquiry.name}</Text>
              <Text style={styles.listText}>{inquiry.inquiryType}</Text>
              <Text style={styles.listMuted}>{new Date(inquiry.createdAt).toLocaleDateString()}</Text>
            </View>
          </View>
        ))}
        {inquiries.length === 0 ? <Text style={styles.emptyText}>No new inquiries right now.</Text> : null}
      </View>

      <View style={styles.bottomPadding} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
  header: { backgroundColor: colors.primary, padding: spacing.lg, paddingTop: spacing.xl },
  headerEyebrow: {
    fontSize: fontSize.sm,
    textTransform: 'uppercase',
    letterSpacing: 1,
    color: colors.textLight,
    opacity: 0.8,
    marginBottom: spacing.xs,
  },
  headerTitle: { fontSize: fontSize.header, fontWeight: 'bold', color: colors.textLight },
  headerSubtitle: { fontSize: fontSize.md, color: colors.textLight, opacity: 0.9, marginTop: spacing.xs },
  logoutButton: {
    alignSelf: 'flex-start',
    marginTop: spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
    borderRadius: borderRadius.round,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  logoutText: {
    color: colors.textLight,
    fontWeight: '600',
    fontSize: fontSize.sm,
  },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', padding: spacing.md, gap: spacing.md },
  statCard: {
    width: '47%',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  statContent: { flex: 1 },
  statValue: { fontSize: fontSize.xl, fontWeight: 'bold', color: colors.text },
  statTitle: { fontSize: fontSize.sm, color: colors.textSecondary },
  statSubtitle: { fontSize: fontSize.xs, color: colors.textSecondary },
  section: { padding: spacing.md },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  sectionTitle: { fontSize: fontSize.lg, fontWeight: '600', color: colors.text, marginBottom: spacing.md },
  seeAll: { fontSize: fontSize.sm, color: colors.primary, fontWeight: '600' },
  actionsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  actionButton: {
    width: '47%',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    minHeight: 110,
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  actionTitle: { fontSize: fontSize.md, fontWeight: '700', color: colors.text },
  actionText: { fontSize: fontSize.sm, color: colors.textSecondary, lineHeight: 18 },
  listCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  listBody: { flex: 1 },
  listTitle: { fontSize: fontSize.md, fontWeight: '600', color: colors.text },
  listText: { fontSize: fontSize.sm, color: colors.textSecondary },
  listMuted: { fontSize: fontSize.xs, color: colors.textSecondary, textTransform: 'capitalize' },
  statusBadge: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: borderRadius.sm },
  statusText: { color: colors.textLight, fontSize: fontSize.xs, fontWeight: '600', textTransform: 'capitalize' },
  emptyText: { fontSize: fontSize.sm, color: colors.textSecondary },
  bottomPadding: { height: spacing.xl },
});

export default DashboardScreen;
