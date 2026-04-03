function normalizePhone(phone) {
  if (!phone) {
    return null;
  }

  const raw = String(phone).trim();
  if (!raw) {
    return null;
  }

  const cleaned = raw.replace(/[\s().-]/g, '');
  if (!cleaned) {
    return null;
  }

  // Accept international numbers entered with 00 prefix.
  const normalizedPrefix = cleaned.startsWith('00') ? `+${cleaned.slice(2)}` : cleaned;

  // Prefer strict E.164-like validation for explicit international input.
  if (normalizedPrefix.startsWith('+') && /^\+[1-9]\d{7,14}$/.test(normalizedPrefix)) {
    return normalizedPrefix;
  }

  const digitsOnly = normalizedPrefix.replace(/\D/g, '');
  if (!digitsOnly || !/^\d+$/.test(digitsOnly)) {
    return null;
  }

  // Ethiopian shortcuts for local UX.
  if (digitsOnly.startsWith('251') && digitsOnly.length === 12) {
    return `+${digitsOnly}`;
  }

  if (digitsOnly.startsWith('0') && digitsOnly.length === 10) {
    return `+251${digitsOnly.slice(1)}`;
  }

  // Global fallback: accept valid international-length numbers without plus.
  if (digitsOnly.length >= 8 && digitsOnly.length <= 15 && !digitsOnly.startsWith('0')) {
    return `+${digitsOnly}`;
  }

  return null;
}

module.exports = { normalizePhone };
