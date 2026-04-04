import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useTransactionStore } from '../context/store';
import { colors, spacing, fontSize, borderRadius } from '../utils/theme';

const STATUS_COLORS = {
  pending: colors.warning,
  negotiation: colors.info,
  documenting: colors.secondary,
  completed: colors.success,
  cancelled: colors.error,
  failed: colors.error,
};

export const TransactionsScreen = ({ navigation }) => {
  const { transactions, isLoading, fetchTransactions } = useTransactionStore();
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    fetchTransactions({});
  }, [fetchTransactions]);

  const filteredTransactions =
    filter === 'all' ? transactions : transactions.filter((transaction) => transaction.status === filter);

  const totalValue = filteredTransactions.reduce((sum, transaction) => sum + (transaction.agreedPrice || 0), 0);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Transactions</Text>
          <Text style={styles.headerSubtitle}>Monitor open deals and completed revenue</Text>
        </View>
        <TouchableOpacity style={styles.addButton} onPress={() => navigation.navigate('Commissions')}>
          <Text style={styles.addButtonText}>Commissions</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>Visible deal value</Text>
        <Text style={styles.summaryValue}>ETB {totalValue.toLocaleString()}</Text>
        <Text style={styles.summaryCount}>{filteredTransactions.length} transactions</Text>
      </View>

      <View style={styles.filterContainer}>
        {['all', 'pending', 'negotiation', 'documenting', 'completed'].map((status) => (
          <TouchableOpacity
            key={status}
            style={[styles.filterButton, filter === status && styles.filterActive]}
            onPress={() => setFilter(status)}
          >
            <Text style={[styles.filterText, filter === status && styles.filterTextActive]}>
              {status === 'all' ? 'All' : status}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {isLoading ? (
        <ActivityIndicator size="large" color={colors.primary} style={styles.loader} />
      ) : (
        <FlatList
          data={filteredTransactions}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Text style={styles.emptyText}>No transactions found yet.</Text>}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.card}>
              <View style={styles.cardHeader}>
                <View>
                  <Text style={styles.propertyTitle} numberOfLines={1}>
                    {item.propertyId?.title || 'Property'}
                  </Text>
                  <Text style={styles.type}>
                    {item.transactionType} | {item.status}
                  </Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: STATUS_COLORS[item.status] || colors.info }]}>
                  <Text style={styles.statusText}>{item.status}</Text>
                </View>
              </View>
              <View style={styles.cardBody}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Price</Text>
                  <Text style={styles.detailValue}>ETB {item.agreedPrice?.toLocaleString()}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Commission</Text>
                  <Text style={styles.detailValue}>ETB {item.commission?.toLocaleString() || 0}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Date</Text>
                  <Text style={styles.detailValue}>{item.createdAt ? new Date(item.createdAt).toLocaleDateString() : 'N/A'}</Text>
                </View>
              </View>
              <View style={styles.cardFooter}>
                {item.buyerId ? (
                  <Text style={styles.person}>
                    Buyer: {item.buyerId.firstName} {item.buyerId.lastName || ''}
                  </Text>
                ) : null}
                {item.agentId ? (
                  <Text style={styles.person}>
                    Agent: {item.agentId.firstName} {item.agentId.lastName || ''}
                  </Text>
                ) : null}
              </View>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
};

export const CommissionsScreen = () => {
  const { commissions, isLoading, fetchCommissions } = useTransactionStore();
  const [period, setPeriod] = useState('month');

  useEffect(() => {
    fetchCommissions({});
  }, [fetchCommissions]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Commissions</Text>
          <Text style={styles.headerSubtitle}>Completed deal earnings across the office</Text>
        </View>
      </View>

      <View style={styles.periodSelector}>
        {['week', 'month', 'year', 'all'].map((value) => (
          <TouchableOpacity
            key={value}
            style={[styles.periodButton, period === value && styles.periodActive]}
            onPress={() => setPeriod(value)}
          >
            <Text style={[styles.periodText, period === value && styles.periodTextActive]}>{value}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {commissions?.summary ? (
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Total commission</Text>
          <Text style={styles.summaryValue}>ETB {commissions.summary.totalCommission?.toLocaleString()}</Text>
          <Text style={styles.summaryCount}>{commissions.summary.totalTransactions} completed transactions</Text>
        </View>
      ) : null}

      {isLoading ? (
        <ActivityIndicator size="large" color={colors.primary} style={styles.loader} />
      ) : (
        <FlatList
          data={commissions?.commissions || []}
          keyExtractor={(item) => item.transactionId}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Text style={styles.emptyText}>No commission data yet.</Text>}
          renderItem={({ item }) => (
            <View style={styles.commissionCard}>
              <View style={styles.commissionHeader}>
                <Text style={styles.commissionProperty}>{item.property}</Text>
                <Text style={styles.commissionAmount}>ETB {item.commission?.toLocaleString()}</Text>
              </View>
              <View style={styles.commissionBody}>
                <Text style={styles.commissionAgent}>{item.agent}</Text>
                <Text style={styles.commissionDate}>{item.completedAt ? new Date(item.completedAt).toLocaleDateString() : 'N/A'}</Text>
              </View>
            </View>
          )}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.md, backgroundColor: colors.surface },
  headerTitle: { fontSize: fontSize.title, fontWeight: 'bold', color: colors.text },
  headerSubtitle: { fontSize: fontSize.sm, color: colors.textSecondary, marginTop: spacing.xs },
  addButton: { backgroundColor: colors.primary, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: borderRadius.md },
  addButtonText: { color: colors.textLight, fontWeight: '600' },
  summaryCard: { backgroundColor: colors.primary, margin: spacing.md, padding: spacing.lg, borderRadius: borderRadius.lg, alignItems: 'center' },
  summaryLabel: { fontSize: fontSize.sm, color: colors.textLight, opacity: 0.8 },
  summaryValue: { fontSize: fontSize.header, fontWeight: 'bold', color: colors.textLight, marginVertical: spacing.xs },
  summaryCount: { fontSize: fontSize.sm, color: colors.textLight, opacity: 0.8 },
  filterContainer: { flexDirection: 'row', paddingHorizontal: spacing.md, paddingBottom: spacing.md, gap: spacing.xs },
  filterButton: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: borderRadius.round, backgroundColor: colors.surface },
  filterActive: { backgroundColor: colors.primary },
  filterText: { fontSize: fontSize.sm, color: colors.textSecondary, textTransform: 'capitalize' },
  filterTextActive: { color: colors.textLight },
  periodSelector: { flexDirection: 'row', padding: spacing.md, backgroundColor: colors.surface, gap: spacing.sm },
  periodButton: { flex: 1, padding: spacing.sm, borderRadius: borderRadius.md, backgroundColor: colors.background, alignItems: 'center' },
  periodActive: { backgroundColor: colors.primary },
  periodText: { fontSize: fontSize.sm, color: colors.textSecondary, textTransform: 'capitalize' },
  periodTextActive: { color: colors.textLight },
  list: { padding: spacing.md },
  card: { backgroundColor: colors.surface, borderRadius: borderRadius.lg, padding: spacing.md, marginBottom: spacing.md },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.sm },
  propertyTitle: { fontSize: fontSize.md, fontWeight: '600', color: colors.text, maxWidth: 200 },
  type: { fontSize: fontSize.sm, color: colors.textSecondary, textTransform: 'capitalize' },
  statusBadge: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: borderRadius.sm },
  statusText: { color: colors.textLight, fontSize: fontSize.xs, fontWeight: '600', textTransform: 'capitalize' },
  cardBody: { gap: spacing.xs },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between' },
  detailLabel: { fontSize: fontSize.sm, color: colors.textSecondary },
  detailValue: { fontSize: fontSize.sm, color: colors.text, fontWeight: '500' },
  cardFooter: { gap: spacing.xs, marginTop: spacing.sm, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
  person: { fontSize: fontSize.xs, color: colors.textSecondary },
  commissionCard: { backgroundColor: colors.surface, borderRadius: borderRadius.lg, padding: spacing.md, marginBottom: spacing.md },
  commissionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm, gap: spacing.sm },
  commissionProperty: { fontSize: fontSize.md, fontWeight: '600', color: colors.text, flex: 1 },
  commissionAmount: { fontSize: fontSize.lg, fontWeight: 'bold', color: colors.success },
  commissionBody: { flexDirection: 'row', justifyContent: 'space-between' },
  commissionAgent: { fontSize: fontSize.sm, color: colors.textSecondary },
  commissionDate: { fontSize: fontSize.sm, color: colors.textSecondary },
  loader: { flex: 1, justifyContent: 'center' },
  emptyText: { paddingTop: spacing.lg, textAlign: 'center', color: colors.textSecondary },
});

export default TransactionsScreen;
