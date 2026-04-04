import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, ScrollView } from 'react-native';
import { useAuthStore } from '../context/store';
import { colors, spacing, fontSize, borderRadius } from '../utils/theme';

const ROLE_OPTIONS = [
  { label: 'Seller', value: 'seller' },
  { label: 'Agent', value: 'agent' },
  { label: 'Landlord', value: 'landlord' },
  { label: 'Admin', value: 'admin' },
];

export default function AuthScreen() {
  const { requestOtp, verifyOtp, isLoading, otpPhone } = useAuthStore();
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [role, setRole] = useState('seller');
  const [otpRequested, setOtpRequested] = useState(false);

  const activePhone = useMemo(() => otpPhone || phone, [otpPhone, phone]);

  const onRequestOtp = async () => {
    if (!phone.trim()) {
      Alert.alert('Phone required', 'Enter the phone number you use for this account.');
      return;
    }

    try {
      const response = await requestOtp({ phone: phone.trim(), role });
      setOtpRequested(true);
      if (response.otpCode) {
        Alert.alert('OTP sent', `Dev/test code: ${response.otpCode}`);
      } else {
        Alert.alert('OTP sent', 'Check your phone for the verification code.');
      }
    } catch (error) {
      Alert.alert('Request failed', error.response?.data?.error || error.response?.data?.message || error.message);
    }
  };

  const onVerifyOtp = async () => {
    if (!code.trim()) {
      Alert.alert('Code required', 'Enter the OTP you received.');
      return;
    }

    try {
      await verifyOtp({ phone: activePhone.trim(), code: code.trim(), role });
    } catch (error) {
      Alert.alert('Verification failed', error.response?.data?.error || error.response?.data?.message || error.message);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>RealEstate mobile</Text>
        <Text style={styles.title}>Secure broker access</Text>
        <Text style={styles.subtitle}>
          Sign in with OTP so the mobile app can use bearer-token auth instead of a bundled API key.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Choose your role</Text>
        <View style={styles.roleRow}>
          {ROLE_OPTIONS.map((option) => (
            <TouchableOpacity
              key={option.value}
              style={[styles.roleChip, role === option.value && styles.roleChipActive]}
              onPress={() => setRole(option.value)}
            >
              <Text style={[styles.roleChipText, role === option.value && styles.roleChipTextActive]}>
                {option.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Phone number</Text>
        <TextInput
          style={styles.input}
          value={phone}
          onChangeText={setPhone}
          placeholder="+2519XXXXXXXX"
          placeholderTextColor={colors.textSecondary}
          keyboardType="phone-pad"
          autoCapitalize="none"
        />

        <TouchableOpacity style={styles.primaryButton} onPress={onRequestOtp} disabled={isLoading}>
          <Text style={styles.primaryButtonText}>{isLoading && !otpRequested ? 'Sending...' : 'Request OTP'}</Text>
        </TouchableOpacity>
      </View>

      {otpRequested ? (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Enter verification code</Text>
          <Text style={styles.helperText}>Verifying {activePhone}</Text>
          <TextInput
            style={styles.input}
            value={code}
            onChangeText={setCode}
            placeholder="123456"
            placeholderTextColor={colors.textSecondary}
            keyboardType="number-pad"
          />

          <TouchableOpacity style={styles.primaryButton} onPress={onVerifyOtp} disabled={isLoading}>
            <Text style={styles.primaryButtonText}>{isLoading ? 'Verifying...' : 'Verify and sign in'}</Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
    justifyContent: 'center',
    flexGrow: 1,
  },
  hero: {
    gap: spacing.sm,
  },
  eyebrow: {
    fontSize: fontSize.sm,
    textTransform: 'uppercase',
    letterSpacing: 1,
    color: colors.primary,
    fontWeight: '700',
  },
  title: {
    fontSize: fontSize.header,
    fontWeight: '700',
    color: colors.text,
  },
  subtitle: {
    fontSize: fontSize.md,
    color: colors.textSecondary,
    lineHeight: 22,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    gap: spacing.md,
  },
  sectionTitle: {
    fontSize: fontSize.lg,
    fontWeight: '700',
    color: colors.text,
  },
  roleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  roleChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.round,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  roleChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  roleChipText: {
    color: colors.text,
    fontWeight: '600',
    fontSize: fontSize.sm,
  },
  roleChipTextActive: {
    color: colors.textLight,
  },
  label: {
    fontSize: fontSize.sm,
    fontWeight: '600',
    color: colors.text,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    backgroundColor: colors.background,
    color: colors.text,
    fontSize: fontSize.md,
  },
  helperText: {
    color: colors.textSecondary,
    fontSize: fontSize.sm,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: colors.textLight,
    fontWeight: '700',
    fontSize: fontSize.md,
  },
});
