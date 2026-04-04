import React, { useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator } from 'react-native';
import { useInquiryStore } from '../context/store';
import { colors, spacing, fontSize, borderRadius } from '../utils/theme';

export default function InquiryListScreen() {
  const { inquiries, isLoading, fetchInquiries } = useInquiryStore();

  useEffect(() => {
    fetchInquiries({});
  }, [fetchInquiries]);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.list}
      data={inquiries}
      keyExtractor={(item) => item._id}
      ListEmptyComponent={<Text style={styles.emptyText}>No inquiries found yet.</Text>}
      renderItem={({ item }) => (
        <View style={styles.card}>
          <Text style={styles.name}>{item.name}</Text>
          <Text style={styles.meta}>{item.inquiryType}</Text>
          <Text style={styles.meta}>{item.phone || item.email || 'No contact info'}</Text>
          <Text style={styles.message}>{item.message || 'No message provided.'}</Text>
          <Text style={styles.date}>{new Date(item.createdAt).toLocaleDateString()}</Text>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
  list: { padding: spacing.md },
  card: { backgroundColor: colors.surface, borderRadius: borderRadius.lg, padding: spacing.md, marginBottom: spacing.md },
  name: { fontSize: fontSize.md, fontWeight: '700', color: colors.text },
  meta: { fontSize: fontSize.sm, color: colors.textSecondary, marginTop: spacing.xs, textTransform: 'capitalize' },
  message: { fontSize: fontSize.sm, color: colors.text, marginTop: spacing.sm, lineHeight: 20 },
  date: { fontSize: fontSize.xs, color: colors.textSecondary, marginTop: spacing.sm },
  emptyText: { textAlign: 'center', color: colors.textSecondary, paddingTop: spacing.lg },
});
