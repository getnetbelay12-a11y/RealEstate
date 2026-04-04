import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, ActivityIndicator } from 'react-native';
import { usePropertyStore } from '../context/store';
import { colors, spacing, fontSize, borderRadius } from '../utils/theme';

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=900&q=80';

const DetailRow = ({ label, value }) => (
  <View style={styles.detailRow}>
    <Text style={styles.detailLabel}>{label}</Text>
    <Text style={styles.detailValue}>{value || 'N/A'}</Text>
  </View>
);

export default function PropertyDetailScreen({ route }) {
  const { id } = route.params;
  const { selectedProperty, isLoading, fetchPropertyById } = usePropertyStore();

  useEffect(() => {
    fetchPropertyById(id);
  }, [fetchPropertyById, id]);

  if (isLoading && !selectedProperty) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!selectedProperty) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.emptyText}>Property not found.</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <Image source={{ uri: selectedProperty.images?.[0]?.url || FALLBACK_IMAGE }} style={styles.image} />
      <View style={styles.content}>
        <Text style={styles.title}>{selectedProperty.title}</Text>
        <Text style={styles.price}>ETB {selectedProperty.price?.toLocaleString()}</Text>
        <Text style={styles.subtitle}>
          {selectedProperty.propertyType} | {selectedProperty.listingType}
        </Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Overview</Text>
          <Text style={styles.description}>{selectedProperty.description}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Details</Text>
          <DetailRow label="City" value={selectedProperty.address?.city} />
          <DetailRow label="Street" value={selectedProperty.address?.street} />
          <DetailRow label="Area" value={`${selectedProperty.area} sqm`} />
          <DetailRow label="Bedrooms" value={String(selectedProperty.bedrooms || 0)} />
          <DetailRow label="Bathrooms" value={String(selectedProperty.bathrooms || 0)} />
          <DetailRow label="Status" value={selectedProperty.status} />
          <DetailRow label="Verification" value={selectedProperty.verificationStatus} />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
  image: { width: '100%', height: 240, backgroundColor: colors.border },
  content: { padding: spacing.md },
  title: { fontSize: fontSize.xxl, fontWeight: '700', color: colors.text },
  price: { fontSize: fontSize.xl, fontWeight: '700', color: colors.primary, marginTop: spacing.xs },
  subtitle: { fontSize: fontSize.sm, color: colors.textSecondary, marginTop: spacing.xs, textTransform: 'capitalize' },
  section: { backgroundColor: colors.surface, borderRadius: borderRadius.lg, padding: spacing.md, marginTop: spacing.md },
  sectionTitle: { fontSize: fontSize.lg, fontWeight: '600', color: colors.text, marginBottom: spacing.sm },
  description: { fontSize: fontSize.md, lineHeight: 22, color: colors.textSecondary },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  detailLabel: { fontSize: fontSize.sm, color: colors.textSecondary },
  detailValue: { fontSize: fontSize.sm, color: colors.text, fontWeight: '500', textTransform: 'capitalize' },
  emptyText: { color: colors.textSecondary },
});
