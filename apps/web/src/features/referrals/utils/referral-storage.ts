const REFERRAL_STORAGE_KEY = 'ff_referral_code';
const REFERRAL_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

interface StoredReferral {
  code: string;
  expiresAt: number;
}

export function savePendingReferralCode(code: string): void {
  if (typeof window === 'undefined') {
    return;
  }
  const trimmed = code.trim().toUpperCase();
  if (!trimmed) {
    return;
  }
  const payload: StoredReferral = {
    code: trimmed,
    expiresAt: Date.now() + REFERRAL_TTL_MS,
  };
  localStorage.setItem(REFERRAL_STORAGE_KEY, JSON.stringify(payload));
}

export function getPendingReferralCode(): string | undefined {
  if (typeof window === 'undefined') {
    return undefined;
  }
  try {
    const raw = localStorage.getItem(REFERRAL_STORAGE_KEY);
    if (!raw) {
      return undefined;
    }
    const parsed = JSON.parse(raw) as StoredReferral;
    if (!parsed?.code || Date.now() > parsed.expiresAt) {
      localStorage.removeItem(REFERRAL_STORAGE_KEY);
      return undefined;
    }
    return parsed.code;
  } catch {
    localStorage.removeItem(REFERRAL_STORAGE_KEY);
    return undefined;
  }
}

export function clearPendingReferralCode(): void {
  if (typeof window === 'undefined') {
    return;
  }
  localStorage.removeItem(REFERRAL_STORAGE_KEY);
}
