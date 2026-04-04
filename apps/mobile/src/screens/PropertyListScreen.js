import React, { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, Image, ActivityIndicator } from 'react-native';
import { usePropertyStore } from '../context/store';
import { colors, spacing, fontSize, borderRadius } from '../utils/theme';

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=900&q=80';

const PropertyCard = ({ property, onPress }) => (
  <TouchableOpacity style={styles.card} onPress={onPress}>
    <Image source={{ uri: property.images?.[0]?.url || FALLBACK_IMAGE }} style={styles.image} />
    <View style={styles.cardContent}>
      <View style={styles.priceRow}>
        <Text style={styles.price}>ETB {property.price?.toLocaleString()}</Text>
        <View style={[styles.badge, property.listingType === 'sale' ? styles.saleBadge : styles.rentBadge]}>
          <Text style={styles.badgeText}>{property.listingType === 'sale' ? 'For sale' : 'For rent'}</Text>
        </View>
      </View>
      <Text style={styles.title} numberOfLines={1}>{property.title}</Text>
      <Text style={styles.location}>{property.address?.city || 'City not set'}</Text>
      <View style={styles.details}>
        {property.bedrooms > 0 ? <Text style={styles.detail}>{property.bedrooms} bed</Text> : null}
        {property.bathrooms > 0 ? <Text style={styles.detail}>{property.bathrooms} bath</Text> : null}
        <Text style={styles.detail}>{property.area} sqm</Text>
      </View>
    </View>
  </TouchableOpacity>
);

export const PropertyListScreen = ({ navigation }) => {
  const { properties, isLoading, fetchProperties } = usePropertyStore();

  useEffect(() => {
    fetchProperties({ status: 'available' });
  }, [fetchProperties]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Properties</Text>
          <Text style={styles.headerSubtitle}>Live inventory from the shared backend</Text>
        </View>
        <TouchableOpacity style={styles.addButton} onPress={() => navigation.navigate('PropertyForm')}>
          <Text style={styles.addButtonText}>Add property</Text>
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <ActivityIndicator size="large" color={colors.primary} style={styles.loader} />
      ) : (
        <FlatList
          data={properties}
          renderItem={({ item }) => (
            <PropertyCard property={item} onPress={() => navigation.navigate('PropertyDetail', { id: item._id })} />
          )}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={<Text style={styles.emptyText}>No properties found yet.</Text>}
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
  list: { padding: spacing.md },
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  image: { width: '100%', height: 180, borderTopLeftRadius: borderRadius.lg, borderTopRightRadius: borderRadius.lg, backgroundColor: colors.border },
  cardContent: { padding: spacing.md },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.xs },
  price: { fontSize: fontSize.lg, fontWeight: 'bold', color: colors.primary },
  badge: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: borderRadius.sm },
  saleBadge: { backgroundColor: colors.primaryLight },
  rentBadge: { backgroundColor: colors.secondary },
  badgeText: { color: colors.textLight, fontSize: fontSize.xs, fontWeight: '600' },
  title: { fontSize: fontSize.md, fontWeight: '600', color: colors.text, marginBottom: spacing.xs },
  location: { fontSize: fontSize.sm, color: colors.textSecondary, marginBottom: spacing.sm },
  details: { flexDirection: 'row', gap: spacing.md },
  detail: { fontSize: fontSize.sm, color: colors.textSecondary },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { paddingTop: spacing.lg, textAlign: 'center', color: colors.textSecondary },
});

export default PropertyListScreen;
