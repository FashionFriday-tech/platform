/**
 * Centralized, verified official social profile URLs for Fashion Friday.
 * Unverified or placeholder profiles (X/Twitter)
 * are intentionally omitted until officially confirmed.
 */
export const SOCIAL_PROFILES = {
  instagram: 'https://instagram.com/fashionfriday.in',
  whatsapp: 'https://wa.me/917558969093',
  whatsappNumber: '917558969093',
  youtube: 'https://www.youtube.com/@fashionfriday-store',
  facebook: 'https://www.facebook.com/profile.php?id=61577401251591',
  linkedin: 'https://www.linkedin.com/company/fashionfriday/',
  pinterest: 'https://in.pinterest.com/fashionfridaycom/',
} as const;

export const SAME_AS_URLS: string[] = [
  SOCIAL_PROFILES.instagram,
  SOCIAL_PROFILES.whatsapp,
  SOCIAL_PROFILES.youtube,
  SOCIAL_PROFILES.facebook,
  SOCIAL_PROFILES.linkedin,
  SOCIAL_PROFILES.pinterest,
];
