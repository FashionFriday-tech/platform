'use client';

import { useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

import {
  ArrowLeftIcon,
  CategoryIcon,
  SearchIcon,
  ShoppingBagIcon,
  UserIcon,
  WishlistIcon,
} from '@ff/ui';

import { AnimatedLogo } from '@/components/ui/animated-logo';
import { useCart } from '@/features/cart';
import { useNotifications } from '@/features/notifications/hooks/use-notifications';
import { useAuthStore } from '@/store/auth-store';

const MobileMenu = dynamic(() => import('./MobileMenu').then((m) => m.MobileMenu), {
  ssr: false,
});

// --- Helper Functions ---
const getInitials = (name: string) => {
  if (!name) {
    return '';
  }
  const parts = name.trim().split(' ');
  if (parts.length >= 2) {
    return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
  }
  return parts[0].substring(0, 2).toUpperCase();
};

export function Header() {
  const user = useAuthStore((state) => state.user);
  const { itemCount, isMounted } = useCart();
  const { unreadCount } = useNotifications();
  const pathname = usePathname();
  const isBottomNavHidden =
    pathname?.startsWith('/product/') || pathname?.startsWith('/checkout') || pathname === '/cart';
  const router = useRouter();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [hasLoadedMenu, setHasLoadedMenu] = useState(false);

  const handleOpenMobileMenu = useCallback(() => {
    setHasLoadedMenu(true);
    setIsMobileMenuOpen(true);
  }, []);

  const handleCloseMobileMenu = useCallback(() => {
    setIsMobileMenuOpen(false);
  }, []);

  const handleOpenSearch = useCallback(() => {
    router.push('/search');
  }, [router]);

  useEffect(() => {
    window.addEventListener('open-search', handleOpenSearch);
    window.addEventListener('open-menu', handleOpenMobileMenu);
    // Preload MobileMenu chunk on idle so first tap opens immediately
    const preloadTimer = setTimeout(() => {
      void import('./MobileMenu');
    }, 1500);
    return () => {
      clearTimeout(preloadTimer);
      window.removeEventListener('open-search', handleOpenSearch);
      window.removeEventListener('open-menu', handleOpenMobileMenu);
    };
  }, [handleOpenSearch, handleOpenMobileMenu]);

  const [redMarquee, setRedMarquee] = useState(
    'FREE SHIPPING ON PREPAID • COD ON ELIGIBLE ITEMS (₹200 NON-REFUNDABLE FEE)',
  );
  const [blueMarquee, setBlueMarquee] = useState(
    'NEW DROPS EVERY FRIDAY • QUALITY CHECKED • EXPRESS DELIVERY',
  );
  const [redLink, setRedLink] = useState<string | null>(null);
  const [blueLink, setBlueLink] = useState<string | null>(null);

  useEffect(() => {
    if (pathname !== '/') {
      return;
    }
    const fetchMarqueeCampaigns = async () => {
      try {
        const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:3002';
        const res = await fetch(`${API_URL}/campaigns`);
        if (res.ok) {
          const campaigns: {
            placement: string;
            title: string;
            linkUrl?: string;
            isActive: boolean;
          }[] = await res.json();
          const activeRed = campaigns.find((c) => c.placement === 'marquee-red' && c.isActive);
          const activeBlue = campaigns.find((c) => c.placement === 'marquee-blue' && c.isActive);
          if (activeRed?.title) {
            setRedMarquee(activeRed.title);
            setRedLink(activeRed.linkUrl || null);
          }
          if (activeBlue?.title) {
            setBlueMarquee(activeBlue.title);
            setBlueLink(activeBlue.linkUrl || null);
          }
        }
      } catch {
        // Silent fallback to defaults
      }
    };
    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      const idleId = window.requestIdleCallback(
        () => {
          void fetchMarqueeCampaigns();
        },
        { timeout: 1500 },
      );
      return () => {
        window.cancelIdleCallback(idleId);
      };
    }

    const timer = setTimeout(() => {
      void fetchMarqueeCampaigns();
    }, 1000);
    return () => {
      clearTimeout(timer);
    };
  }, [pathname]);

  // Hide header on login and signup pages
  if (pathname === '/login' || pathname === '/signup') {
    return null;
  }

  // Unified alternating segments: when red ends, electric blue starts next!
  const marqueeSegments = Array(8)
    .fill([
      { text: redMarquee, link: redLink, isRed: true },
      { text: blueMarquee, link: blueLink, isRed: false },
    ])
    .flat();

  return (
    <>
      <header className="bg-background fixed top-0 right-0 left-0 z-50 hidden lg:block">
        {/* DESKTOP TOP BAR */}
        <div className="text-foreground relative z-50 mx-auto flex h-14 items-center justify-between px-6 lg:px-12">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleOpenMobileMenu();
            }}
            className="text-foreground hover:bg-foreground/5 relative z-50 -ml-2 flex h-10 w-10 items-center justify-center rounded-lg transition-colors active:scale-95"
            aria-label="Open Navigation Menu"
          >
            <svg
              width="28"
              height="24"
              viewBox="0 0 28 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-6 w-7"
            >
              <line x1="1.5" y1="8" x2="26.5" y2="8" />
              <line x1="1.5" y1="16" x2="26.5" y2="16" />
            </svg>
          </button>

          <Link
            href="/"
            className="absolute top-1/2 left-1/2 z-50 flex h-8 -translate-x-1/2 -translate-y-1/2 items-center transition-transform active:scale-95"
          >
            <AnimatedLogo className="text-2xl font-black tracking-tighter uppercase lg:text-3xl" />
          </Link>

          <div className="text-foreground z-50 flex items-center gap-1 sm:gap-2">
            <Link
              href="/search"
              className="text-foreground hover:text-brand hidden h-10 w-10 items-center justify-center text-[10px] font-black tracking-widest uppercase transition-colors lg:flex"
              aria-label="Search"
            >
              <SearchIcon className="text-2xl" />
            </Link>
            <Link
              href="/account/wishlist"
              aria-label="Wishlist"
              className="flex h-10 w-10 items-center justify-center"
            >
              <WishlistIcon className="hover:text-brand text-2xl transition-colors" />
            </Link>
            <Link
              href="/checkout/cart"
              className="relative flex h-10 w-10 items-center justify-center"
              aria-label="Shopping Cart"
            >
              <ShoppingBagIcon className="hover:text-brand text-2xl transition-colors" />
              {isMounted && itemCount > 0 && (
                <span className="bg-brand text-brand-foreground absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full text-[8px] font-black">
                  {itemCount}
                </span>
              )}
            </Link>
            <Link
              href="/account"
              aria-label="My Account"
              className="hover:text-brand flex h-10 w-10 items-center justify-center transition-colors"
            >
              {user ? (
                user.avatarUrl && user.avatarUrl !== '' ? (
                  <div className="border-border relative h-8 w-8 overflow-hidden rounded-full border transition-transform hover:scale-110">
                    <Image src={user.avatarUrl} alt={user.name} fill className="object-cover" />
                  </div>
                ) : (
                  <div className="bg-foreground text-background flex h-8 w-8 items-center justify-center rounded-full text-[10px] font-black uppercase transition-transform hover:scale-110">
                    {getInitials(user.name)}
                  </div>
                )
              ) : (
                <UserIcon className="text-2xl" />
              )}
            </Link>
          </div>
        </div>

        {/* SINGLE ALTERNATING MARQUEE: RED SECTION THEN ELECTRIC BLUE SECTION (Desktop) */}
        {pathname === '/' && (
          <div className="bg-background relative z-40 hidden w-full overflow-hidden lg:block">
            <div className="animate-marquee flex w-max whitespace-nowrap">
              {[0, 1].map((set) => (
                <div key={set} className="flex items-center">
                  {marqueeSegments.map((item, i) => (
                    <div
                      key={i}
                      style={{
                        clipPath: 'polygon(26px 0%, 100% 0%, calc(100% - 26px) 100%, 0% 100%)',
                      }}
                      className={`mx-1 flex items-center gap-3 px-12 py-2 text-white transition-all ${
                        item.isRed ? 'bg-[#CC0000]' : 'bg-[#0052FF]'
                      }`}
                    >
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-white" />
                      <span className="text-[10px] font-black tracking-[0.25em] uppercase">
                        {item.link ? (
                          <Link href={item.link} className="hover:underline">
                            {item.text}
                          </Link>
                        ) : (
                          item.text
                        )}
                      </span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* MOBILE UI */}
      <div
        style={{ paddingTop: 'max(env(safe-area-inset-top, 0px), 0px)' }}
        className={`bg-background text-foreground sticky top-0 z-50 flex w-full flex-col transition-colors duration-200 lg:hidden ${
          pathname === '/' || pathname.startsWith('/categor') ? '' : 'border-border/20 border-b'
        }`}
      >
        <div className="relative flex h-14 w-full items-center justify-between px-4">
          {pathname?.startsWith('/product/') ? (
            <button
              type="button"
              onClick={() => {
                if (typeof window !== 'undefined' && window.history.length > 1) {
                  router.back();
                } else {
                  router.push('/products');
                }
              }}
              className="text-foreground hover:bg-foreground/5 -ml-1 flex h-10 w-10 items-center justify-center rounded-lg transition-colors active:scale-95"
              aria-label="Go Back to Catalogue"
            >
              <ArrowLeftIcon size={22} />
            </button>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleOpenMobileMenu();
              }}
              className="text-foreground hover:bg-foreground/5 -ml-1 flex h-10 w-10 items-center justify-center rounded-lg transition-colors active:scale-95"
              aria-label="Open Navigation Menu"
            >
              <svg
                width="28"
                height="24"
                viewBox="0 0 28 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-6 w-7"
              >
                <line x1="1.5" y1="8" x2="26.5" y2="8" />
                <line x1="1.5" y1="16" x2="26.5" y2="16" />
              </svg>
            </button>
          )}

          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
            <Link
              href="/"
              aria-label="Fashion Friday Home"
              className="flex items-center whitespace-nowrap transition-transform active:scale-95"
            >
              <AnimatedLogo className="text-xl font-black tracking-tighter uppercase sm:text-2xl" />
            </Link>
          </div>

          <div className="flex items-center gap-4">
            <Link href="/account/wishlist" aria-label="Wishlist">
              <WishlistIcon className="text-2xl" />
            </Link>
            <Link href="/checkout/cart" className="relative" aria-label="Cart">
              <ShoppingBagIcon className="text-2xl" />
              {isMounted && itemCount > 0 && (
                <span className="bg-brand text-brand-foreground absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full text-[8px] font-black">
                  {itemCount}
                </span>
              )}
            </Link>
          </div>
        </div>

        {/* MOBILE ALTERNATING MARQUEE: RED SECTION THEN ELECTRIC BLUE SECTION */}
        {pathname === '/' && (
          <div className="bg-background relative z-40 flex h-7 w-full items-center overflow-hidden">
            <div className="animate-marquee flex h-full w-max whitespace-nowrap">
              {[0, 1].map((set) => (
                <div key={set} className="flex h-full items-center">
                  {marqueeSegments.map((item, i) => (
                    <div
                      key={i}
                      style={{
                        clipPath: 'polygon(18px 0%, 100% 0%, calc(100% - 18px) 100%, 0% 100%)',
                      }}
                      className={`mx-1 flex h-full items-center gap-2 px-8 text-white ${
                        item.isRed ? 'bg-[#CC0000]' : 'bg-[#0052FF]'
                      }`}
                    >
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-white" />
                      <span className="text-[9px] font-black tracking-[0.22em] uppercase">
                        {item.link ? (
                          <Link href={item.link} className="hover:underline">
                            {item.text}
                          </Link>
                        ) : (
                          item.text
                        )}
                      </span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {!isBottomNavHidden && (
        <nav className="bg-background/95 border-border/40 fixed inset-x-0 bottom-0 z-[100] flex h-[calc(3.25rem+var(--bottom-nav-safe-pb))] items-center justify-between border-t px-4 pb-[var(--bottom-nav-safe-pb)] backdrop-blur-md lg:hidden">
          <Link
            href="/category/men"
            aria-label="Men's Category"
            className="flex h-11 min-w-11 items-center justify-center"
          >
            <CategoryIcon className="text-[25px]" />
          </Link>
          <Link
            href="/search"
            aria-label="Search"
            className="flex h-11 min-w-11 items-center justify-center"
          >
            <SearchIcon className="text-[25px]" />
          </Link>
          <Link
            href="/"
            aria-label="Fashion Friday Home"
            className="relative flex h-11 min-w-11 items-center justify-center"
          >
            {/* Santa Cap worn on the top of FF logo with gentle wind sway */}
            <style>{`
              @keyframes santaCapSway {
                0%, 100% { transform: rotate(-4deg) skewX(0deg); }
                50% { transform: rotate(5deg) skewX(3deg); }
              }
              .santa-cap-top-sway {
                transform-origin: 26px 32px;
                animation: santaCapSway 3.6s ease-in-out infinite;
              }
            `}</style>
            <svg
              aria-hidden="true"
              viewBox="0 0 64 44"
              className="pointer-events-none absolute -top-2.5 left-1/2 z-10 h-6.5 w-10 -translate-x-[41%] drop-shadow-sm"
            >
              {/* Animated top cone + pom-pom swaying in the wind */}
              <g className="santa-cap-top-sway">
                {/* Red hat cone */}
                <path
                  d="M12 31 C16 12, 34 4, 52 15 C46 18, 42 22, 41 31 Z"
                  fill="#dc2626"
                />
                {/* Hat highlight */}
                <path
                  d="M18 27 C22 14, 34 9, 44 14"
                  fill="none"
                  stroke="#ef4444"
                  strokeWidth="3"
                  strokeLinecap="round"
                  opacity="0.7"
                />
                {/* White pom-pom */}
                <circle cx="54" cy="17" r="6" fill="#ffffff" stroke="#e5e7eb" strokeWidth="1" />
              </g>
              {/* Centered white fur brim resting across the top edge of the FF logo */}
              <rect x="6" y="29" width="40" height="9.5" rx="4.75" fill="#ffffff" />
              <rect
                x="6"
                y="29"
                width="40"
                height="9.5"
                rx="4.75"
                fill="none"
                stroke="#e5e7eb"
                strokeWidth="1"
              />
            </svg>
            <Image
              src="https://pub-e317eed21d2a444d893320e08f2a283d.r2.dev/site/ff-logo.webp"
              width={44}
              height={44}
              alt="Fashion Friday"
              className="h-11 w-11 object-contain dark:invert"
            />
          </Link>
          <Link
            href="/checkout/cart"
            className="relative flex h-11 min-w-11 items-center justify-center"
            aria-label="Shopping Cart"
          >
            <ShoppingBagIcon className="text-[25px]" />
            {isMounted && itemCount > 0 && (
              <span className="bg-brand text-brand-foreground absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full text-[8px] font-black">
                {itemCount}
              </span>
            )}
          </Link>
          <Link
            href="/account"
            aria-label="My Account"
            className="flex h-11 min-w-11 items-center justify-center"
          >
            <UserIcon className="text-[25px]" />
          </Link>
        </nav>
      )}

      {hasLoadedMenu && (
        <MobileMenu
          isOpen={isMobileMenuOpen}
          onClose={handleCloseMobileMenu}
          onOpenSearch={handleOpenSearch}
          unreadCount={unreadCount}
        />
      )}
    </>
  );
}
