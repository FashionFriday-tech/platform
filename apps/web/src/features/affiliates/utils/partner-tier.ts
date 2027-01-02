import { type AffiliateTier } from '../types';

export type PartnerTierKey = AffiliateTier;

export interface PartnerTierTheme {
  key: PartnerTierKey;
  label: string;
  cardBg: string;
  borderClass: string;
  shadowClass: string;
  badgeClass: string;
  accentText: string;
  stripeColor: string;
  glowTop: string;
  glowBottom: string;
  glareRgba: string;
  chipStops: [string, string, string];
  logoFilter: string;
  shareBtnClass: string;
  iconColor: string;
  uiAccentText: string;
  uiHoverBorder: string;
  uiActionBorder: string;
  uiFocusBorder: string;
  uiHighlightCard: string;
  chartHex: string;
  avatarClass: string;
  verifiedBadgeClass: string;
  dotBgClass: string;
}

export function getPartnerTier(
  totalOrders = 0,
  overrideTier?: PartnerTierKey | null,
): PartnerTierTheme {
  const resolved: PartnerTierKey =
    overrideTier ||
    (totalOrders >= 75
      ? 'ELITE'
      : totalOrders >= 30
        ? 'PLATINUM'
        : totalOrders >= 10
          ? 'GOLD'
          : 'SILVER');

  if (resolved === 'ELITE') {
    return {
      key: 'ELITE',
      label: 'Elite',
      cardBg: 'linear-gradient(135deg, #09090b 0%, #1c1917 48%, #050507 100%)',
      borderClass: 'border-violet-300/45',
      shadowClass: 'shadow-[0_24px_60px_-18px_rgba(0,0,0,0.75),0_0_40px_-14px_rgba(167,139,250,0.35)]',
      badgeClass: 'border-violet-300/40 bg-black/45 text-violet-200',
      accentText: 'text-violet-200',
      stripeColor: '#c4b5fd',
      glowTop: 'bg-violet-400/20',
      glowBottom: 'bg-fuchsia-400/12',
      glareRgba: '196,181,253',
      chipStops: ['#f5f3ff', '#a78bfa', '#5b21b6'],
      logoFilter:
        'brightness(0) saturate(100%) invert(88%) sepia(14%) saturate(900%) hue-rotate(210deg) brightness(105%) contrast(96%)',
      shareBtnClass: 'bg-gradient-to-r from-violet-400 via-violet-200 to-violet-400 text-zinc-950',
      iconColor: 'text-violet-300',
      uiAccentText: 'text-violet-600 dark:text-violet-300',
      uiHoverBorder: 'hover:border-violet-400/60',
      uiActionBorder:
        'border-violet-300/60 hover:border-violet-400 dark:border-violet-300/30 dark:hover:border-violet-300/60',
      uiFocusBorder: 'focus:border-violet-400',
      uiHighlightCard:
        'border-violet-400/40 bg-gradient-to-br from-violet-950 via-zinc-950 to-zinc-900 text-white',
      chartHex: '#a78bfa',
      avatarClass:
        'border border-violet-300/70 bg-gradient-to-br from-violet-300 via-purple-400 to-violet-600 text-white shadow-[0_0_20px_rgba(167,139,250,0.4)]',
      verifiedBadgeClass: 'text-violet-400 drop-shadow-[0_0_6px_rgba(167,139,250,0.55)]',
      dotBgClass: 'bg-violet-400',
    };
  }

  if (resolved === 'PLATINUM') {
    return {
      key: 'PLATINUM',
      label: 'Platinum',
      cardBg: 'linear-gradient(135deg, #111827 0%, #334155 48%, #0f172a 100%)',
      borderClass: 'border-slate-200/50',
      shadowClass: 'shadow-[0_24px_60px_-18px_rgba(0,0,0,0.7),0_0_40px_-14px_rgba(203,213,225,0.3)]',
      badgeClass: 'border-slate-200/45 bg-black/40 text-slate-100',
      accentText: 'text-slate-100',
      stripeColor: '#e2e8f0',
      glowTop: 'bg-sky-200/20',
      glowBottom: 'bg-slate-200/12',
      glareRgba: '226,232,240',
      chipStops: ['#f8fafc', '#94a3b8', '#475569'],
      logoFilter:
        'brightness(0) saturate(100%) invert(94%) sepia(8%) saturate(220%) hue-rotate(180deg) brightness(104%) contrast(96%)',
      shareBtnClass: 'bg-gradient-to-r from-slate-300 via-white to-slate-300 text-zinc-950',
      iconColor: 'text-slate-200',
      uiAccentText: 'text-slate-600 dark:text-slate-200',
      uiHoverBorder: 'hover:border-slate-400/70',
      uiActionBorder:
        'border-slate-300/80 hover:border-slate-500 dark:border-slate-200/30 dark:hover:border-slate-200/60',
      uiFocusBorder: 'focus:border-slate-400',
      uiHighlightCard:
        'border-slate-300/40 bg-gradient-to-br from-slate-800 via-slate-900 to-zinc-950 text-white',
      chartHex: '#94a3b8',
      avatarClass:
        'border border-slate-200/80 bg-gradient-to-br from-slate-200 via-slate-300 to-slate-500 text-zinc-950 shadow-[0_0_20px_rgba(203,213,225,0.4)]',
      verifiedBadgeClass: 'text-slate-300 drop-shadow-[0_0_6px_rgba(203,213,225,0.55)]',
      dotBgClass: 'bg-slate-300',
    };
  }

  if (resolved === 'GOLD') {
    return {
      key: 'GOLD',
      label: 'Gold',
      cardBg: 'linear-gradient(135deg, #0b0b0c 0%, #1c1608 48%, #0b0b0c 100%)',
      borderClass: 'border-[#d4a238]/55',
      shadowClass: 'shadow-[0_24px_60px_-18px_rgba(0,0,0,0.65),0_0_40px_-12px_rgba(212,162,56,0.35)]',
      badgeClass: 'border-[#d4a238]/40 bg-black/40 text-[#f5d68a]',
      accentText: 'text-[#f5d68a]',
      stripeColor: '#f5d68a',
      glowTop: 'bg-[#d4a238]/20',
      glowBottom: 'bg-[#f5d68a]/10',
      glareRgba: '245,214,138',
      chipStops: ['#f8e3a8', '#c9972c', '#8c6213'],
      logoFilter:
        'brightness(0) saturate(100%) invert(89%) sepia(28%) saturate(500%) hue-rotate(6deg) brightness(106%) contrast(94%)',
      shareBtnClass: 'bg-gradient-to-r from-[#c8962e] via-[#f5d68a] to-[#c8962e] text-zinc-950',
      iconColor: 'text-[#f5d68a]',
      uiAccentText: 'text-[#9a6b10] dark:text-[#f5d68a]',
      uiHoverBorder: 'hover:border-[#d4a238]/60',
      uiActionBorder:
        'border-[#d4a238]/50 hover:border-[#b8860b] dark:border-[#d4a238]/35 dark:hover:border-[#f5d68a]/60',
      uiFocusBorder: 'focus:border-[#d4a238]',
      uiHighlightCard:
        'border-[#d4a238]/45 bg-gradient-to-br from-[#231a08] via-zinc-950 to-[#140f05] text-white',
      chartHex: '#d4a238',
      avatarClass:
        'border border-amber-200/80 bg-gradient-to-br from-amber-300 via-yellow-400 to-amber-500 text-black shadow-[0_0_20px_rgba(245,158,11,0.35)]',
      verifiedBadgeClass: 'text-amber-400 drop-shadow-[0_0_6px_rgba(245,158,11,0.5)]',
      dotBgClass: 'bg-[#d4a238]',
    };
  }

  return {
    key: 'SILVER',
    label: 'Silver',
    cardBg: 'linear-gradient(135deg, #18181b 0%, #3f3f46 50%, #18181b 100%)',
    borderClass: 'border-zinc-300/45',
    shadowClass: 'shadow-[0_24px_60px_-18px_rgba(0,0,0,0.65),0_0_36px_-14px_rgba(212,212,216,0.28)]',
    badgeClass: 'border-zinc-300/40 bg-black/35 text-zinc-200',
    accentText: 'text-zinc-200',
    stripeColor: '#d4d4d8',
    glowTop: 'bg-zinc-200/18',
    glowBottom: 'bg-zinc-400/10',
    glareRgba: '228,228,231',
    chipStops: ['#fafafa', '#a1a1aa', '#52525b'],
    logoFilter:
      'brightness(0) saturate(100%) invert(90%) sepia(0%) saturate(0%) brightness(102%) contrast(94%)',
    shareBtnClass: 'bg-gradient-to-r from-zinc-300 via-zinc-100 to-zinc-300 text-zinc-950',
    iconColor: 'text-zinc-200',
    uiAccentText: 'text-zinc-600 dark:text-zinc-300',
    uiHoverBorder: 'hover:border-zinc-400/70',
    uiActionBorder:
      'border-zinc-300 hover:border-zinc-500 dark:border-zinc-400/30 dark:hover:border-zinc-300/60',
    uiFocusBorder: 'focus:border-zinc-400',
    uiHighlightCard:
      'border-zinc-300/40 bg-gradient-to-br from-zinc-800 via-zinc-900 to-zinc-950 text-white',
    chartHex: '#a1a1aa',
    avatarClass:
      'border border-zinc-200/80 bg-gradient-to-br from-zinc-200 via-zinc-300 to-zinc-500 text-zinc-950 shadow-[0_0_18px_rgba(212,212,216,0.35)]',
    verifiedBadgeClass: 'text-zinc-400 drop-shadow-[0_0_6px_rgba(212,212,216,0.5)]',
    dotBgClass: 'bg-zinc-400',
  };
}
