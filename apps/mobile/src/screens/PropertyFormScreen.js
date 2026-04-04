import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { usePropertyStore } from '../context/store';
import { colors, spacing, fontSize, borderRadius } from '../utils/theme';

const Input = ({ label, value, onChangeText, multiline = false, keyboardType = 'default', placeholder }) => (
  <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>
    <TextInput
      value={value}
      onChangeText={onChangeText}
      style={[styles.input, multiline && styles.textarea]}
      multiline={multiline}
      keyboardType={keyboardType}
      placeholder={placeholder}
      placeholderTextColor={colors.textSecondary}
    />
  </View>
);

const SegmentedControl = ({ label, options, value, onChange }) => (
  <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>
    <View style={styles.segmentRow}>
      {options.map((option) => (
        <TouchableOpacity
          key={option.value}
          style={[styles.segment, value === option.value && styles.segmentActive]}
          onPress={() => onChange(option.value)}
        >
          <Text style={[styles.segmentText, value === option.value && styles.segmentTextActive]}>{option.label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  </View>
);

export default function PropertyFormScreen({ navigation }) {
  const { createProperty, isLoading } = usePropertyStore();
  const [form, setForm] = useState({
    title: '',
    description: '',
    propertyType: 'apartment',
    listingType: 'sale',
    price: '',
    area: '',
    city: '',
    street: '',
    bedrooms: '',
    bathrooms: '',
  });

  const setField = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const onSubmit = async () => {
    if (!form.title || !form.description || !form.price || !form.area || !form.city) {
      Alert.alert('Missing fields', 'Please complete the required property details.');
      return;
    }

    try {
      await createProperty({
        title: form.title.trim(),
        description: form.description.trim(),
        propertyType: form.propertyType,
        listingType: form.listingType,
        price: Number(form.price),
        area: Number(form.area),
        bedrooms: Number(form.bedrooms || 0),
        bathrooms: Number(form.bathrooms || 0),
        address: {
          city: form.city.trim(),
          street: form.street.trim(),
        },
      });

      Alert.alert('Property created', 'The new listing was saved successfully.');
      navigation.goBack();
    } catch (error) {
      Alert.alert('Create failed', error.response?.data?.error || error.message);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Create listing</Text>
      <Text style={styles.subtitle}>These fields match the backend schema so the merged mobile app stays production-safe.</Text>

      <Input label="Title" value={form.title} onChangeText={(value) => setField('title', value)} />
      <Input label="Description" value={form.description} onChangeText={(value) => setField('description', value)} multiline />

      <SegmentedControl
        label="Property type"
        value={form.propertyType}
        onChange={(value) => setField('propertyType', value)}
        options={[
          { label: 'Apartment', value: 'apartment' },
          { label: 'House', value: 'house' },
          { label: 'Land', value: 'land' },
          { label: 'Commercial', value: 'commercial' },
        ]}
      />

      <SegmentedControl
        label="Listing type"
        value={form.listingType}
        onChange={(value) => setField('listingType', value)}
        options={[
          { label: 'Sale', value: 'sale' },
          { label: 'Rent', value: 'rent' },
        ]}
      />

      <Input label="Price" value={form.price} onChangeText={(value) => setField('price', value)} keyboardType="numeric" placeholder="25000000" />
      <Input label="Area (sqm)" value={form.area} onChangeText={(value) => setField('area', value)} keyboardType="numeric" />
      <Input label="City" value={form.city} onChangeText={(value) => setField('city', value)} />
      <Input label="Street" value={form.street} onChangeText={(value) => setField('street', value)} />
      <Input label="Bedrooms" value={form.bedrooms} onChangeText={(value) => setField('bedrooms', value)} keyboardType="numeric" />
      <Input label="Bathrooms" value={form.bathrooms} onChangeText={(value) => setField('bathrooms', value)} keyboardType="numeric" />

      <TouchableOpacity style={styles.submitButton} onPress={onSubmit} disabled={isLoading}>
        {isLoading ? <ActivityIndicator color={colors.textLight} /> : <Text style={styles.submitButtonText}>Save property</Text>}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.md },
  title: { fontSize: fontSize.xxl, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: fontSize.sm, color: colors.textSecondary },
  field: { gap: spacing.xs },
  label: { fontSize: fontSize.sm, fontWeight: '600', color: colors.text },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.md, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, backgroundColor: colors.surface, color: colors.text },
  textarea: { minHeight: 120, textAlignVertical: 'top' },
  segmentRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  segment: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: borderRadius.round, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  segmentActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  segmentText: { color: colors.text, fontSize: fontSize.sm, fontWeight: '600' },
  segmentTextActive: { color: colors.textLight },
  submitButton: { backgroundColor: colors.primary, borderRadius: borderRadius.md, paddingVertical: spacing.md, alignItems: 'center', marginTop: spacing.sm },
  submitButtonText: { color: colors.textLight, fontWeight: '700', fontSize: fontSize.md },
});
