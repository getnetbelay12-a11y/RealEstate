import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Modal, ActivityIndicator } from 'react-native';
import { useLeadStore } from '../context/store';
import { leadApi } from '../api/client';
import { colors, spacing, fontSize, borderRadius } from '../utils/theme';

const STATUS_COLORS = {
  new: colors.info,
  contacted: colors.warning,
  qualified: colors.primary,
  proposal: colors.secondary,
  negotiation: colors.primaryDark,
  closed_won: colors.success,
  closed_lost: colors.error,
};

export const LeadsScreen = ({ navigation }) => {
  const { leads, isLoading, fetchLeads } = useLeadStore();
  const [filter, setFilter] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [selectedLead, setSelectedLead] = useState(null);

  useEffect(() => {
    fetchLeads({});
  }, [fetchLeads]);

  const filteredLeads = filter === 'all' ? leads : leads.filter((lead) => lead.status === filter);

  const updateLeadStatus = async (leadId, newStatus) => {
    try {
      await leadApi.update(leadId, { status: newStatus });
      fetchLeads({});
      setShowModal(false);
    } catch (error) {
      console.error('Failed to update lead:', error);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Leads</Text>
          <Text style={styles.headerSubtitle}>Track buyer and renter follow-up</Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.secondaryButton} onPress={() => navigation.navigate('Inquiries')}>
            <Text style={styles.secondaryButtonText}>Inquiries</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.addButton} onPress={() => navigation.navigate('LeadForm')}>
            <Text style={styles.addButtonText}>Add lead</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.filterContainer}>
        {['all', 'new', 'contacted', 'qualified', 'proposal', 'closed_won'].map((status) => (
          <TouchableOpacity
            key={status}
            style={[styles.filterButton, filter === status && styles.filterActive]}
            onPress={() => setFilter(status)}
          >
            <Text style={[styles.filterText, filter === status && styles.filterTextActive]}>
              {status === 'all' ? 'All' : status.replace('_', ' ')}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {isLoading ? (
        <ActivityIndicator size="large" color={colors.primary} style={styles.loader} />
      ) : (
        <FlatList
          data={filteredLeads}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Text style={styles.emptyText}>No leads match this filter.</Text>}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.card}
              onPress={() => {
                setSelectedLead(item);
                setShowModal(true);
              }}
            >
              <View style={styles.cardHeader}>
                <View>
                  <Text style={styles.name}>{item.name}</Text>
                  <Text style={styles.phone}>{item.phone}</Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: STATUS_COLORS[item.status] || colors.info }]}>
                  <Text style={styles.statusText}>{item.status}</Text>
                </View>
              </View>
              <View style={styles.cardBody}>
                <Text style={styles.interest}>{item.interestType}</Text>
                {item.budgetMin ? (
                  <Text style={styles.budget}>
                    Budget: ETB {item.budgetMin?.toLocaleString()} - ETB {item.budgetMax?.toLocaleString()}
                  </Text>
                ) : null}
                <Text style={styles.date}>Created {new Date(item.createdAt).toLocaleDateString()}</Text>
              </View>
            </TouchableOpacity>
          )}
        />
      )}

      <Modal visible={showModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Update lead status</Text>
            <Text style={styles.modalName}>{selectedLead?.name}</Text>

            {['new', 'contacted', 'qualified', 'proposal', 'negotiation', 'closed_won', 'closed_lost'].map((status) => (
              <TouchableOpacity
                key={status}
                style={[styles.statusOption, selectedLead?.status === status && styles.statusOptionActive]}
                onPress={() => updateLeadStatus(selectedLead._id, status)}
              >
                <Text style={[styles.statusOptionText, selectedLead?.status === status && styles.statusOptionTextActive]}>
                  {status.replace('_', ' ')}
                </Text>
              </TouchableOpacity>
            ))}

            <TouchableOpacity style={styles.closeButton} onPress={() => setShowModal(false)}>
              <Text style={styles.closeButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { padding: spacing.md, backgroundColor: colors.surface, gap: spacing.md },
  headerTitle: { fontSize: fontSize.title, fontWeight: 'bold', color: colors.text },
  headerSubtitle: { fontSize: fontSize.sm, color: colors.textSecondary, marginTop: spacing.xs },
  headerActions: { flexDirection: 'row', gap: spacing.sm },
  addButton: { backgroundColor: colors.primary, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: borderRadius.md },
  addButtonText: { color: colors.textLight, fontWeight: '600' },
  secondaryButton: { backgroundColor: colors.background, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: borderRadius.md, borderWidth: 1, borderColor: colors.border },
  secondaryButtonText: { color: colors.text, fontWeight: '600' },
  filterContainer: { flexDirection: 'row', padding: spacing.sm, backgroundColor: colors.surface, flexWrap: 'wrap', gap: spacing.xs },
  filterButton: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: borderRadius.round, backgroundColor: colors.background },
  filterActive: { backgroundColor: colors.primary },
  filterText: { fontSize: fontSize.sm, color: colors.textSecondary, textTransform: 'capitalize' },
  filterTextActive: { color: colors.textLight },
  list: { padding: spacing.md },
  card: { backgroundColor: colors.surface, borderRadius: borderRadius.lg, padding: spacing.md, marginBottom: spacing.md },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.sm },
  name: { fontSize: fontSize.lg, fontWeight: '600', color: colors.text },
  phone: { fontSize: fontSize.sm, color: colors.textSecondary },
  statusBadge: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: borderRadius.sm },
  statusText: { color: colors.textLight, fontSize: fontSize.xs, fontWeight: '600', textTransform: 'capitalize' },
  cardBody: { gap: spacing.xs },
  interest: { fontSize: fontSize.sm, color: colors.text, textTransform: 'capitalize' },
  budget: { fontSize: fontSize.sm, color: colors.textSecondary },
  date: { fontSize: fontSize.xs, color: colors.textSecondary },
  loader: { flex: 1, justifyContent: 'center' },
  emptyText: { paddingTop: spacing.lg, textAlign: 'center', color: colors.textSecondary },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: colors.surface, borderTopLeftRadius: borderRadius.xl, borderTopRightRadius: borderRadius.xl, padding: spacing.lg, maxHeight: '70%' },
  modalTitle: { fontSize: fontSize.xl, fontWeight: 'bold', color: colors.text, marginBottom: spacing.xs },
  modalName: { fontSize: fontSize.md, color: colors.textSecondary, marginBottom: spacing.lg },
  statusOption: { padding: spacing.md, borderRadius: borderRadius.md, backgroundColor: colors.background, marginBottom: spacing.sm },
  statusOptionActive: { backgroundColor: colors.primary },
  statusOptionText: { fontSize: fontSize.md, color: colors.text, textTransform: 'capitalize', textAlign: 'center' },
  statusOptionTextActive: { color: colors.textLight },
  closeButton: { padding: spacing.md, alignItems: 'center', marginTop: spacing.md },
  closeButtonText: { fontSize: fontSize.md, color: colors.textSecondary },
});

export default LeadsScreen;
