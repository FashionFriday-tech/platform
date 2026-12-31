'use client';

export interface ActiveAffiliatePartner {
  id: string;
  slug: string;
  displayName: string;
  logoType: 'TEXT' | 'IMAGE';
  logoText: string | null;
  logoImageUrl: string | null;
  savedAt: number;
}

const STORAGE_KEY = 'ff_active_affiliate';
const COOKIE_NAME = 'ff_aff';
const MAX_AGE_DAYS = 15;
const CHANGE_EVENT = 'ff-affiliate-change';
const PREVIEW_EVENT = 'ff-affiliate-preview';

let headerPreviewPartner: Omit<ActiveAffiliatePartner, 'savedAt'> | null = null;

/**
 * Temporarily overrides the top Header logo on /account/earn so partners see
 * their own store header live — WITHOUT setting any checkout cookie or storage.
 */
export function setHeaderPreviewPartner(
  partner: Omit<ActiveAffiliatePartner, 'savedAt'> | null,
) {
  headerPreviewPartner = partner;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(PREVIEW_EVENT, { detail: partner }));
  }
}

export function getHeaderPreviewPartner() {
  return headerPreviewPartner;
}

export function subscribeHeaderPreviewPartner(
  callback: (partner: Omit<ActiveAffiliatePartner, 'savedAt'> | null) => void,
) {
  if (typeof window === 'undefined') {
    return () => {};
  }
  const handler = (e: Event) => {
    callback((e as CustomEvent<Omit<ActiveAffiliatePartner, 'savedAt'> | null>).detail ?? null);
  };
  window.addEventListener(PREVIEW_EVENT, handler);
  return () => {
    window.removeEventListener(PREVIEW_EVENT, handler);
  };
}

export function getActiveAffiliate(): ActiveAffiliatePartner | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as ActiveAffiliatePartner;
    if (!parsed?.slug) {
      return null;
    }
    const ageMs = Date.now() - (parsed.savedAt || 0);
    if (ageMs > MAX_AGE_DAYS * 24 * 60 * 60 * 1000) {
      clearActiveAffiliate();
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function getActiveAffiliateSlug(): string | null {
  return getActiveAffiliate()?.slug ?? null;
}

export function saveActiveAffiliate(partner: Omit<ActiveAffiliatePartner, 'savedAt'>) {
  if (typeof window === 'undefined') {
    return;
  }
  const payload: ActiveAffiliatePartner = {
    ...partner,
    savedAt: Date.now(),
  };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    const maxAgeSec = MAX_AGE_DAYS * 24 * 60 * 60;
    document.cookie = `${COOKIE_NAME}=${encodeURIComponent(partner.slug)}; path=/; max-age=${maxAgeSec}; SameSite=Lax`;
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: payload }));
  } catch {
    // Ignore storage errors
  }
}

export function clearActiveAffiliate() {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    document.cookie = `${COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax`;
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: null }));
  } catch {
    // Ignore storage errors
  }
}

export function subscribeActiveAffiliate(
  callback: (partner: ActiveAffiliatePartner | null) => void,
) {
  if (typeof window === 'undefined') {
    return () => {};
  }
  const handler = (e: Event) => {
    const detail = (e as CustomEvent<ActiveAffiliatePartner | null>).detail;
    callback(detail ?? null);
  };
  const storageHandler = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      callback(getActiveAffiliate());
    }
  };
  window.addEventListener(CHANGE_EVENT, handler);
  window.addEventListener('storage', storageHandler);
  return () => {
    window.removeEventListener(CHANGE_EVENT, handler);
    window.removeEventListener('storage', storageHandler);
  };
}
