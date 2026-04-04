import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, Alert } from 'react-native';
import { leadApi } from '../api/client';
import { colors, spacing, fontSize, borderRadius } from '../utils/theme';

const Input = ({ label, value, onChangeText, keyboardType = 'default', multiline = false }) => (
  <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>
    <TextInput value={value} onChangeText={onChangeText} keyboardType={keyboardType} multiline={multiline} style={[styles.input, multiline && styles.textarea]} placeholderTextColor={colors.textSecondary} />
  </View>
);

const ChoiceGroup = ({ label, value, onChange, options }) => (
  <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>
    <View style={styles.choiceRow}>
      {options.map((option) => (
        <TouchableOpacity
          key={option.value}
          style={[styles.choice, value === option.value && styles.choiceActive]}
          onPress={() => onChange(option.value)}
        >
          <Text style={[styles.choiceText, value === option.value && styles.choiceTextActive]}>{option.label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  </View>
);

export default function LeadFormScreen({ navigation }) {
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    interestType: 'buy',
    propertyType: 'any',
    budgetMin: '',
    budgetMax: '',
    location: '',
    message: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const setField = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const onSubmit = async () => {
    if (!form.name || !form.phone || !form.interestType) {
      Alert.alert('Missing fields', 'Name, phone, and interest type are required.');
      return;
    }

    setIsSubmitting(true);
    try {
      await leadApi.create({
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || undefined,
        interestType: form.interestType,
        propertyType: form.propertyType,
        budgetMin: form.budgetMin ? Number(form.budgetMin) : undefined,
        budgetMax: form.budgetMax ? Number(form.budgetMax) : undefined,
        location: form.location.trim() || undefined,
        message: form.message.trim() || undefined,
      });

      Alert.alert('Lead created', 'The lead was saved successfully.');
      navigation.goBack();
    } catch (error) {
      Alert.alert('Save failed', error.response?.data?.error || error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Add lead</Text>
      <Text style={styles.subtitle}>Capture enough detail for the sales team without inventing fields the backend does not support.</Text>

      <Input label="Name" value={form.name} onChangeText={(value) => setField('name', value)} />
      <Input label="Phone" value={form.phone} onChangeText={(value) => setField('phone', value)} />
      <Input label="Email" value={form.email} onChangeText={(value) => setField('email', value)} />

      <ChoiceGroup
        label="Interest"
        value={form.interestType}
        onChange={(value) => setField('interestType', value)}
        options={[
          { label: 'Buy', value: 'buy' },
          { label: 'Rent', value: 'rent' },
          { label: 'Sell', value: 'sell' },
          { label: 'Invest', value: 'invest' },
        ]}
      />

      <ChoiceGroup
        label="Property type"
        value={form.propertyType}
        onChange={(value) => setField('propertyType', value)}
        options={[
          { label: 'Any', value: 'any' },
          { label: 'Apartment', value: 'apartment' },
          { label: 'House', value: 'house' },
          { label: 'Land', value: 'land' },
        ]}
      />

      <Input label="Budget min" value={form.budgetMin} onChangeText={(value) => setField('budgetMin', value)} keyboardType="numeric" />
      <Input label="Budget max" value={form.budgetMax} onChangeText={(value) => setField('budgetMax', value)} keyboardType="numeric" />
      <Input label="Preferred location" value={form.location} onChangeText={(value) => setField('location', value)} />
      <Input label="Notes" value={form.message} onChangeText={(value) => setField('message', value)} multiline />

      <TouchableOpacity style={styles.submitButton} onPress={onSubmit} disabled={isSubmitting}>
        <Text style={styles.submitButtonText}>{isSubmitting ? 'Saving...' : 'Save lead'}</Text>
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
  textarea: { minHeight: 100, textAlignVertical: 'top' },
  choiceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  choice: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: borderRadius.round, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  choiceActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  choiceText: { color: colors.text, fontSize: fontSize.sm, fontWeight: '600' },
  choiceTextActive: { color: colors.textLight },
  submitButton: { backgroundColor: colors.primary, borderRadius: borderRadius.md, paddingVertical: spacing.md, alignItems: 'center', marginTop: spacing.sm },
  submitButtonText: { color: colors.textLight, fontWeight: '700', fontSize: fontSize.md },
});
