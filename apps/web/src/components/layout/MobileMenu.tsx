'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';

import {
  BellIcon,
  ChevronLeftIcon,
  FacebookIcon,
  InstagramIcon,
  UserIcon,
  WhatsAppIcon,
  YoutubeIcon,
} from '@ff/ui';
import { AnimatePresence, motion } from 'motion/react';

import { updateStatusThemeColor } from '@/app/providers/theme-provider';
import { AffiliateBrandLogo } from '@/features/affiliates/components/affiliate-brand-logo';
import { SearchBox } from '@/components/ui/search-box';
import { SOCIAL_PROFILES } from '@/config/social';
import { fetcher } from '@/lib/api-client';
import { usePwaInstall } from '@/lib/pwa/usePwaInstall';
import { useAuthStore } from '@/store/auth-store';

interface MobileMenuProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenSearch?: () => void;
  unreadCount?: number;
}

const CATEGORY_CARDS = [
  { key: 'men', label: 'Men', href: '/category/men', fallbackImage: '' },
  { key: 'women', label: 'Women', href: '/category/women', fallbackImage: '' },
  { key: 'kids', label: 'Kids', href: '/category/kids', fallbackImage: '/images/categories/kids.jpg' },
];

const MAIN_NAV_ITEMS = [
  { label: 'New Arrivals', href: '/new-arrivals', blinkPrefix: 'New' },
  { label: 'SNKRS', href: '/snkrs' },
  { label: 'Brands', href: '/brands' },
  { label: 'Trending', href: '/new-arrivals' },
];

const ACCOUNT_LINKS = [
  { label: 'My Orders', href: '/account/orders' },
  { label: 'Wishlist', href: '/account/wishlist' },
  { label: 'Notifications', href: '/account/notifications' },
  { label: 'Customer Care & FAQ', href: '/help' },
];

export function MobileMenu({ isOpen, onClose, unreadCount = 0 }: MobileMenuProps) {
  const pathname = usePathname();
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const { setTheme, resolvedTheme } = useTheme();
  const { isInstalled, install, platform } = usePwaInstall();
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [selectedPlatformTab, setSelectedPlatformTab] = useState<'ios' | 'android' | 'desktop'>(
    platform,
  );
  const [mounted, setMounted] = useState(false);
  const [categoryImages, setCategoryImages] = useState<Record<string, string>>({});
  const prevPathname = useRef(pathname);

  useEffect(() => {
    let active = true;
    fetcher<Array<{ placement?: string; isActive?: boolean; title?: string; linkUrl?: string; mediaUrl?: string; image?: string }>>('/campaigns')
      .then((data) => {
        if (!active || !Array.isArray(data)) {
          return;
        }
        const map: Record<string, string> = {};
        data
          .filter((b) => b.placement === 'home-categories' && b.isActive)
          .forEach((b) => {
            const lowerTitle = b.title?.toLowerCase() ?? '';
            const lowerUrl = b.linkUrl?.toLowerCase() ?? '';
            const isKids = lowerTitle.includes('kid') || lowerUrl.includes('kid');
            const isWomen = !isKids && (lowerTitle.includes('women') || lowerUrl.includes('women'));
            const key = isKids ? 'kids' : isWomen ? 'women' : 'men';
            const url = b.mediaUrl ?? b.image ?? '';
            if (url && !map[key]) {
              map[key] = url;
            }
          });
        setCategoryImages(map);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleSearchSubmit = (term: string) => {
    const clean = term.trim();
    onClose();
    if (clean) {
      router.push(`/products?q=${encodeURIComponent(clean)}`);
    } else {
      router.push('/products');
    }
  };

  // Swipe to close gesture tracking (swipe right to left anywhere on the drawer to close)
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0].clientX;
    touchStartYRef.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current !== null && touchStartYRef.current !== null) {
      const diffX = e.changedTouches[0].clientX - touchStartXRef.current;
      const diffY = e.changedTouches[0].clientY - touchStartYRef.current;
      // Trigger close when swiped left (diffX < -30) and movement is predominantly horizontal
      if (diffX < -30 && Math.abs(diffX) > Math.abs(diffY)) {
        onClose();
      }
    }
    touchStartXRef.current = null;
    touchStartYRef.current = null;
  };

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setSelectedPlatformTab(platform);
  }, [platform]);

  useEffect(() => {
    if (!isOpen) {
      setShowInstallGuide(false);
    }
  }, [isOpen]);

  const handleInstallClick = async () => {
    const prompted = await install();
    if (!prompted) {
      setShowInstallGuide((prev) => !prev);
    }
  };

  // Instantaneous theme toggling inside the mobile side menu drawer:
  // Updates status bar, Safari chrome, PWA header and DOM classes instantly with zero animation lag
  const toggleTheme = useCallback(() => {
    const isDark = resolvedTheme === 'dark';
    const nextTheme = isDark ? 'light' : 'dark';

    // 1. Immediately update status bar & browser chrome for Safari / Chrome / PWA
    updateStatusThemeColor(nextTheme === 'dark');

    // 2. Set next theme in next-themes
    setTheme(nextTheme);
  }, [resolvedTheme, setTheme]);

  // Lock body scroll and pause Lenis when mobile menu is open
  useEffect(() => {
    const lenis = (window as unknown as { lenis?: { stop: () => void; start: () => void } }).lenis;
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      lenis?.stop();
    } else {
      document.body.style.overflow = '';
      lenis?.start();
    }
    return () => {
      document.body.style.overflow = '';
      lenis?.start();
    };
  }, [isOpen]);

  // Close menu automatically ONLY when route actually changes
  useEffect(() => {
    if (prevPathname.current !== pathname) {
      prevPathname.current = pathname;
      onClose();
    }
  }, [pathname, onClose]);

  // Close menu on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!mounted || typeof document === 'undefined' || !document.body) {
    return null;
  }

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[99999] flex"
          role="dialog"
          aria-modal="true"
          data-lenis-prevent="true"
          data-lenis-prevent-wheel="true"
          data-lenis-prevent-touch="true"
        >
          {/* Backdrop Blur Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
            data-lenis-prevent="true"
            data-lenis-prevent-wheel="true"
            data-lenis-prevent-touch="true"
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            aria-hidden="true"
            onTouchMove={(e) => {
              e.preventDefault();
            }}
          />

          {/* Slide-over Drawer Panel */}
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'tween', duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            onTouchCancel={handleTouchEnd}
            data-lenis-prevent="true"
            data-lenis-prevent-wheel="true"
            data-lenis-prevent-touch="true"
            style={{ paddingTop: 'max(env(safe-area-inset-top, 0px), 0px)' }}
            className="bg-background text-foreground main-font relative z-10 flex h-[100dvh] w-full flex-col overscroll-contain shadow-2xl transition-colors duration-200 lg:max-w-md"
          >
            {/* Top Bar with Brand Centered & Close Button on Left */}
            <div className="border-border/30 bg-background relative flex min-h-[64px] shrink-0 items-center justify-center border-b px-5 py-4 transition-colors duration-200">
              <div className="absolute top-1/2 left-4 flex -translate-y-1/2 items-center gap-0.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="text-foreground/80 hover:text-foreground flex h-9 w-9 items-center justify-center transition-all active:scale-90"
                  aria-label="Back / Close Menu"
                >
                  <ChevronLeftIcon className="h-6 w-6 -translate-x-0.5" />
                </button>
              </div>

              <Link
                href="/"
                onClick={onClose}
                aria-label="Fashion Friday Home"
                className="flex items-center justify-center"
              >
                <AffiliateBrandLogo className="text-center text-xl font-black tracking-tighter uppercase" />
              </Link>

              {/* Top-Right: Notification & Theme Toggle */}
              <div className="absolute top-1/2 right-4 flex -translate-y-1/2 items-center gap-0.5">
                <Link
                  href="/account/notifications"
                  onClick={onClose}
                  className="text-foreground/80 hover:text-foreground relative flex h-9 w-9 items-center justify-center transition-all active:scale-90"
                  aria-label="Notifications"
                >
                  <BellIcon className="text-xl" />
                  {unreadCount > 0 && (
                    <span className="bg-destructive absolute top-1.5 right-1.5 h-2 w-2 rounded-full" />
                  )}
                </Link>

                {mounted && (
                  <button
                    type="button"
                    onClick={() => {
                      toggleTheme();
                    }}
                    className="text-foreground/80 hover:text-foreground flex h-9 w-9 items-center justify-center transition-all active:scale-90"
                    aria-label={
                      resolvedTheme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'
                    }
                    title={
                      resolvedTheme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'
                    }
                  >
                    {resolvedTheme === 'dark' ? (
                      <svg
                        className="h-4.5 w-4.5"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <circle cx="12" cy="12" r="5" />
                        <line x1="12" y1="1" x2="12" y2="3" />
                        <line x1="12" y1="21" x2="12" y2="23" />
                        <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                        <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                        <line x1="1" y1="12" x2="3" y2="12" />
                        <line x1="21" y1="12" x2="23" y2="12" />
                        <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                        <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
                      </svg>
                    ) : (
                      <svg
                        className="h-4.5 w-4.5"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                      </svg>
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* Mobile Search Input */}
            <div className="border-border/20 shrink-0 border-b px-3 py-3">
              <SearchBox interactive onSubmit={handleSearchSubmit} />

              {/* Compact Men / Women / Kids Cards in a single row */}
              <div className="mt-3 grid grid-cols-3 gap-2">
                {CATEGORY_CARDS.map((cat) => {
                  const bgImage = categoryImages[cat.key] || cat.fallbackImage;
                  return (
                    <Link
                      key={cat.key}
                      href={cat.href}
                      onClick={onClose}
                      className="rounded-border group relative flex aspect-[3/4] items-end justify-center overflow-hidden bg-zinc-900 pb-2.5 text-xs font-normal tracking-wider text-white uppercase shadow-sm transition-all active:scale-95"
                    >
                      {bgImage && (
                        <Image
                          src={bgImage}
                          alt={cat.label}
                          fill
                          sizes="120px"
                          className="object-cover object-top transition-transform duration-300 group-hover:scale-105"
                        />
                      )}
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent"
                      />
                      <span className="relative z-10 drop-shadow-sm">{cat.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Scrollable Content */}
            <div
              data-lenis-prevent="true"
              data-lenis-prevent-wheel="true"
              data-lenis-prevent-touch="true"
              className="scrollbar-none flex-1 [touch-action:pan-y] overflow-y-auto overscroll-contain px-5 py-4 [-webkit-overflow-scrolling:touch]"
            >
              <style>{`
                @keyframes electric-blink {
                  0%, 18%, 22%, 25%, 53%, 57%, 100% {
                    opacity: 1;
                    filter: drop-shadow(0 0 1px currentColor);
                  }
                  19%, 21% {
                    opacity: 0.15;
                    filter: none;
                  }
                  23%, 24% {
                    opacity: 0.4;
                    filter: none;
                  }
                  54%, 56% {
                    opacity: 0.2;
                    filter: none;
                  }
                }
                .animate-electric-blink {
                  animation: electric-blink 2.2s infinite;
                  display: inline-block;
                }
                .dark .animate-electric-blink {
                  text-shadow: 0 0 2px rgba(255, 255, 255, 0.7);
                }
              `}</style>

              {/* Navigation Links: Categories & Account seamlessly unified with arrows and zero extra gap */}
              <div className="mb-4 flex flex-col">
                {MAIN_NAV_ITEMS.map((item) => (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={onClose}
                    className="group hover:bg-foreground/5 text-foreground flex items-center justify-between border-b border-black/20 px-3 py-3 text-sm font-normal tracking-wide uppercase transition-all active:scale-98 dark:border-white/20"
                  >
                    <span>
                      {item.blinkPrefix ? (
                        <>
                          <span className="animate-electric-blink">{item.blinkPrefix}</span>
                          {item.label.slice(item.blinkPrefix.length)}
                        </>
                      ) : (
                        item.label
                      )}
                    </span>
                    <div className="flex items-center gap-2">
                      <svg
                        className="text-foreground/40 group-hover:text-foreground h-4 w-4 transition-all group-hover:translate-x-0.5"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth="2.2"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                  </Link>
                ))}

                {ACCOUNT_LINKS.map((item) => (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={onClose}
                    className="group hover:bg-foreground/5 text-foreground flex items-center justify-between border-b border-black/20 px-3 py-3 text-sm font-normal tracking-wide uppercase transition-all last:border-b-0 active:scale-98 dark:border-white/20"
                  >
                    <span>{item.label}</span>
                    <svg
                      className="text-foreground/40 group-hover:text-foreground h-4 w-4 transition-all group-hover:translate-x-0.5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth="2.2"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                    </svg>
                  </Link>
                ))}
              </div>
            </div>

            {/* Bottom Sticky Utility Bar */}
            <div className="border-border/30 bg-background/95 flex shrink-0 flex-col gap-3.5 border-t p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] backdrop-blur-sm">
              {/* Social Icons with brand colors - centered above action buttons */}
              <div className="flex items-center justify-center gap-2.5">
                <a
                  href={SOCIAL_PROFILES.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-border flex h-9 w-9 -skew-x-[12deg] items-center justify-center overflow-hidden border border-[#25D366]/30 bg-[#25D366]/10 text-[#25D366] transition-all hover:scale-105 hover:border-[#25D366]/60 hover:bg-[#25D366]/20 active:scale-95"
                  aria-label="Chat on WhatsApp"
                  title="WhatsApp"
                >
                  <span className="skew-x-[12deg]">
                    <WhatsAppIcon className="h-4.5 w-4.5" />
                  </span>
                </a>
                <a
                  href={SOCIAL_PROFILES.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-border flex h-9 w-9 -skew-x-[12deg] items-center justify-center overflow-hidden border border-[#E1306C]/30 bg-[#E1306C]/10 text-[#E1306C] transition-all hover:scale-105 hover:border-[#E1306C]/60 hover:bg-[#E1306C]/20 active:scale-95"
                  aria-label="Follow on Instagram"
                  title="Instagram"
                >
                  <span className="skew-x-[12deg]">
                    <InstagramIcon className="h-4 w-4" />
                  </span>
                </a>
                <a
                  href={SOCIAL_PROFILES.youtube}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-border flex h-9 w-9 -skew-x-[12deg] items-center justify-center overflow-hidden border border-[#FF0000]/30 bg-[#FF0000]/10 text-[#FF0000] transition-all hover:scale-105 hover:border-[#FF0000]/60 hover:bg-[#FF0000]/20 active:scale-95"
                  aria-label="Watch on YouTube"
                  title="YouTube"
                >
                  <span className="skew-x-[12deg]">
                    <YoutubeIcon className="h-4.5 w-4.5" />
                  </span>
                </a>
                <a
                  href={SOCIAL_PROFILES.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-border flex h-9 w-9 -skew-x-[12deg] items-center justify-center overflow-hidden border border-[#1877F2]/30 bg-[#1877F2]/10 text-[#1877F2] transition-all hover:scale-105 hover:border-[#1877F2]/60 hover:bg-[#1877F2]/20 active:scale-95"
                  aria-label="Follow on Facebook"
                  title="Facebook"
                >
                  <span className="skew-x-[12deg]">
                    <FacebookIcon className="h-4 w-4" />
                  </span>
                </a>
              </div>

              {/* In-drawer installation guide for iOS Safari or manual browser install */}
              <AnimatePresence>
                {showInstallGuide && !isInstalled && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="border-border/60 bg-foreground/[0.04] rounded-border relative border p-3.5 shadow-sm dark:bg-white/[0.05]">
                      <div className="border-border/20 mb-2.5 flex items-center justify-between border-b pb-2">
                        <div className="flex items-center gap-2">
                          <svg
                            className="text-foreground h-4 w-4"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                            <polyline points="7 10 12 15 17 10" />
                            <line x1="12" y1="15" x2="12" y2="3" />
                          </svg>
                          <h4 className="text-foreground text-xs font-black tracking-wider uppercase">
                            How to Install App
                          </h4>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setShowInstallGuide(false);
                          }}
                          className="text-foreground/50 hover:text-foreground rounded-full p-1 transition-colors"
                          aria-label="Close guide"
                        >
                          <svg
                            className="h-3.5 w-3.5"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.5"
                          >
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                          </svg>
                        </button>
                      </div>

                      {/* Device Tabs: Allows user to toggle between Android, iPhone/iPad, and Computer */}
                      <div className="bg-foreground/5 rounded-border mb-3 flex items-center gap-1 p-1">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedPlatformTab('android');
                          }}
                          className={`rounded-border flex-1 py-1 text-[11px] font-bold transition-all ${
                            selectedPlatformTab === 'android'
                              ? 'bg-foreground text-background shadow-xs'
                              : 'text-foreground/60 hover:text-foreground'
                          }`}
                        >
                          Android
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedPlatformTab('ios');
                          }}
                          className={`rounded-border flex-1 py-1 text-[11px] font-bold transition-all ${
                            selectedPlatformTab === 'ios'
                              ? 'bg-foreground text-background shadow-xs'
                              : 'text-foreground/60 hover:text-foreground'
                          }`}
                        >
                          iPhone / iPad
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedPlatformTab('desktop');
                          }}
                          className={`rounded-border flex-1 py-1 text-[11px] font-bold transition-all ${
                            selectedPlatformTab === 'desktop'
                              ? 'bg-foreground text-background shadow-xs'
                              : 'text-foreground/60 hover:text-foreground'
                          }`}
                        >
                          Computer
                        </button>
                      </div>

                      {selectedPlatformTab === 'ios' ? (
                        <div className="text-foreground/80 flex flex-col gap-2 text-xs">
                          <p className="text-foreground font-semibold">
                            On iPhone / iPad (Safari):
                          </p>
                          <div className="flex items-start gap-2">
                            <span className="bg-foreground/10 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold">
                              1
                            </span>
                            <p>
                              Tap the <span className="text-foreground font-bold">Share (⎋)</span>{' '}
                              button at the bottom of Safari.
                            </p>
                          </div>
                          <div className="flex items-start gap-2">
                            <span className="bg-foreground/10 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold">
                              2
                            </span>
                            <p>
                              Scroll down and tap{' '}
                              <span className="text-foreground font-bold">
                                "Add to Home Screen"
                              </span>
                              .
                            </p>
                          </div>
                          <div className="flex items-start gap-2">
                            <span className="bg-foreground/10 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold">
                              3
                            </span>
                            <p>
                              Tap <span className="text-foreground font-bold">"Add"</span> in the
                              top-right corner.
                            </p>
                          </div>
                        </div>
                      ) : selectedPlatformTab === 'android' ? (
                        <div className="text-foreground/80 flex flex-col gap-2 text-xs">
                          <p className="text-foreground font-semibold">
                            On Android (Chrome / Browser):
                          </p>
                          <div className="flex items-start gap-2">
                            <span className="bg-foreground/10 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold">
                              1
                            </span>
                            <p>
                              Tap the{' '}
                              <span className="text-foreground font-bold">three dots (⋮)</span> in
                              the top-right of Chrome.
                            </p>
                          </div>
                          <div className="flex items-start gap-2">
                            <span className="bg-foreground/10 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold">
                              2
                            </span>
                            <p>
                              Tap <span className="text-foreground font-bold">"Install app"</span>{' '}
                              or{' '}
                              <span className="text-foreground font-bold">
                                "Add to Home screen"
                              </span>
                              .
                            </p>
                          </div>
                          <div className="flex items-start gap-2">
                            <span className="bg-foreground/10 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold">
                              3
                            </span>
                            <p>Confirm to add Fashion Friday to your apps.</p>
                          </div>
                        </div>
                      ) : (
                        <div className="text-foreground/80 flex flex-col gap-2 text-xs">
                          <p className="text-foreground font-semibold">
                            On Computer (Chrome / Edge):
                          </p>
                          <div className="flex items-start gap-2">
                            <span className="bg-foreground/10 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold">
                              1
                            </span>
                            <p>
                              Look for the{' '}
                              <span className="text-foreground font-bold">
                                Install icon (⊕ or ⬇)
                              </span>{' '}
                              in your browser address bar on the right.
                            </p>
                          </div>
                          <div className="flex items-start gap-2">
                            <span className="bg-foreground/10 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold">
                              2
                            </span>
                            <p>
                              Click it and choose{' '}
                              <span className="text-foreground font-bold">"Install"</span>.
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Action Buttons: Sign In and Install App in a Single Row */}
              {(!user || !isInstalled) && (
                <div className="flex w-full items-center gap-2.5 sm:gap-3">
                  {!user && (
                    <Link
                      href="/login"
                      onClick={onClose}
                      className="group rounded-border flex flex-1 -skew-x-[12deg] items-stretch overflow-hidden border border-zinc-800 bg-black shadow-lg transition-all hover:border-zinc-600 hover:shadow-xl active:scale-95 dark:border-zinc-300 dark:bg-white"
                    >
                      <span className="flex flex-1 skew-x-[12deg] items-center justify-center truncate px-2.5 py-3 text-center text-xs font-black tracking-wider text-white uppercase transition-colors sm:px-4 sm:tracking-widest dark:text-black">
                        Sign In
                      </span>
                      <span className="flex shrink-0 items-center justify-center self-stretch bg-white px-3 text-black transition-all group-hover:bg-zinc-200 sm:px-3.5 dark:bg-black dark:text-white dark:group-hover:bg-zinc-800">
                        <span className="skew-x-[12deg]">
                          <UserIcon className="h-4 w-4 transition-transform duration-300 group-hover:scale-110" />
                        </span>
                      </span>
                    </Link>
                  )}

                  {!isInstalled && (
                    <button
                      type="button"
                      onClick={handleInstallClick}
                      className="group rounded-border flex flex-1 -skew-x-[12deg] items-stretch overflow-hidden border border-zinc-800 bg-black shadow-lg transition-all hover:border-zinc-600 hover:shadow-xl active:scale-95 dark:border-zinc-300 dark:bg-white"
                    >
                      <span className="flex flex-1 skew-x-[12deg] items-center justify-center truncate px-2.5 py-3 text-center text-xs font-black tracking-wider text-white uppercase transition-colors sm:px-4 sm:tracking-widest dark:text-black">
                        Install App
                      </span>
                      <span className="flex shrink-0 items-center justify-center self-stretch bg-white px-3 text-black transition-all group-hover:bg-zinc-200 sm:px-3.5 dark:bg-black dark:text-white dark:group-hover:bg-zinc-800">
                        <span className="skew-x-[12deg]">
                          <svg
                            className="h-4 w-4 transition-transform duration-300 group-hover:translate-y-0.5"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                            <polyline points="7 10 12 15 17 10" />
                            <line x1="12" y1="15" x2="12" y2="3" />
                          </svg>
                        </span>
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
