'use client';

import { type JSX, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { type Brand, type Product } from '@ff/schemas';
import {
  ArrowLeftIcon,
  BellIcon,
  EyeIcon,
  FilledStarIcon,
  HeartFilledIcon,
  HeartIcon,
  RefreshCcwIcon,
  ShareIcon,
  ShieldCheckIcon,
  ShoppingCartIcon,
  StarBadgeIcon,
  StarIcon,
  TruckIcon,
} from '@ff/ui';
import { toast } from 'sonner';

import {
  type AffiliateProfileData,
  type MyAffiliateDashboardResponse,
} from '@/features/affiliates/types';
import { useBrands } from '@/features/brand';
import { type CartItem, type CartProduct, useCart } from '@/features/cart';
import WhatsAppReviewsSection from '@/features/home/components/WhyChooseUs';
import { useWishlist } from '@/features/wishlist';
import { trackViewItem } from '@/lib/analytics/ga4';
import { fetcher } from '@/lib/api-client';
import { getBrandLogo } from '@/lib/brand-logo';
import { addRecentlyViewedProduct } from '@/lib/recently-viewed';
import { useAuthStore } from '@/store/auth-store';
import { useCartStore } from '@/store/cart-store';

import { useLiveProductMetric } from '../hooks/use-live-product-metric';
import CTAStickyButtons from './cta-sticky-buttons';
import Gallery from './gallery';
import RelatedProducts from './related-products';
import ReviewSection from './review-section';
import ProductVariantPage from './variant-dropdown';

export default function ProductPageMaster({
  product,
  similarProducts,
  initialBrands,
}: {
  product: Product;
  similarProducts: Product[];
  initialBrands?: Brand[];
}): JSX.Element {
  const router = useRouter();
  const displaySizes = product.attributes?.sizes ?? [];
  const isGenericOrSingleSize =
    displaySizes.length === 0 ||
    (displaySizes.length === 1 &&
      /^(one[- ]?size|free[- ]?size|standard|os)$/i.test(displaySizes[0]?.trim()));
  const shouldShowSizeSelector = !isGenericOrSingleSize && displaySizes.length > 1;
  const [selectedSize, setSelectedSize] = useState<string | null>(() =>
    shouldShowSizeSelector ? null : (displaySizes[0] ?? 'Standard'),
  );
  const [sizeError, setSizeError] = useState(false);
  const sizeSelectorRef = useRef<HTMLDivElement>(null);
  const [showWatchingPopup, setShowWatchingPopup] = useState(false);
  const mainCtaRef = useRef<HTMLElement>(null);
  const [showStickyCTA, setShowStickyCTA] = useState(false);
  const [isNotified, setIsNotified] = useState(false);

  // Always start at the top of the product detail page on navigation
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    const raf = requestAnimationFrame(() => {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    });
    return () => {
      cancelAnimationFrame(raf);
    };
  }, [product.id]);

  useEffect(() => {
    const target = mainCtaRef.current;
    if (!target) {
      return;
    }

    const checkVisibility = () => {
      const rect = target.getBoundingClientRect();
      const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
      // Main page buy button is in the view screen when its top is above the bottom of the viewport
      // and its bottom is below the top mobile sticky header (~56px)
      const isBuyButtonInView = rect.top < viewportHeight && rect.bottom > 56;
      const reviewSection = document.getElementById('review-section');
      const isPastReviewSection = reviewSection
        ? reviewSection.getBoundingClientRect().bottom <= viewportHeight
        : false;
      const similarDropsSection = document.getElementById('similar-drops');
      const isInSimilarDrops = similarDropsSection
        ? similarDropsSection.getBoundingClientRect().top <= viewportHeight
        : false;
      // Only show sticky CTA after the user scrolls down so first-view product images stay unobstructed,
      // and hide it once the user reaches the end of reviews or enters the Similar Drops section
      setShowStickyCTA(
        window.scrollY > 180 && !isBuyButtonInView && !isPastReviewSection && !isInSimilarDrops,
      );
    };

    checkVisibility();

    window.addEventListener('scroll', checkVisibility, { passive: true });
    window.addEventListener('resize', checkVisibility, { passive: true });

    return () => {
      window.removeEventListener('scroll', checkVisibility);
      window.removeEventListener('resize', checkVisibility);
    };
  }, []);

  const { isItemWishlisted, toggleWishlist } = useWishlist();
  const { cartItems, addItem } = useCart();
  const setBuyNowItem = useCartStore((state) => state.setBuyNowItem);
  const user = useAuthStore((state) => state.user);
  const [affiliateProfile, setAffiliateProfile] = useState<AffiliateProfileData | null>(null);

  useEffect(() => {
    if (!user) {
      setAffiliateProfile(null);
      return;
    }
    let cancelled = false;
    fetcher<MyAffiliateDashboardResponse>('/affiliates/me')
      .then((res) => {
        if (cancelled) {
          return;
        }
        if (res?.enrolled && res.profile?.status === 'APPROVED') {
          setAffiliateProfile(res.profile);
        } else {
          setAffiliateProfile(null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAffiliateProfile(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  const affiliateCommission = affiliateProfile
    ? Math.min(
      Math.round((product.price.sellingPrice * affiliateProfile.commissionRate) / 100),
      affiliateProfile.maxCommissionPerOrder,
    )
    : 0;

  const { brands } = useBrands(initialBrands);
  const productId = product.id;
  const isWishlisted = isItemWishlisted(productId);

  const brandName = Array.isArray(product.brand)
    ? (product.brand[0] ?? '')
    : typeof product.brand === 'string'
      ? product.brand
      : '';
  const brandLogo = getBrandLogo(brandName, brands);
  const [failedLogo, setFailedLogo] = useState<string | null>(null);
  const hasLogoError = Boolean(brandLogo && failedLogo === brandLogo);

  // Resolve sizes cleanly

  const isSoldOut = (product.inventory?.totalStock ?? 1) <= 0;
  const trackedViewItemRef = useRef<string | null>(null);

  useEffect(() => {
    if (!productId) {
      return;
    }

    if (trackedViewItemRef.current !== productId) {
      trackedViewItemRef.current = productId;
      trackViewItem({
        item_id: product.id,
        item_name: product.name,
        ...(brandName ? { item_brand: brandName } : {}),
        ...(product.categoryId ? { item_category: product.categoryId } : {}),
        price: product.price?.sellingPrice ?? 0,
        quantity: 1,
      });
      // Track product click/view once per visit
      void fetcher(`/products/${productId}/track-click`, { method: 'POST' }).catch(() => {
        /* ignore */
      });
      // Save lightweight snapshot for Home page "Recently Viewed" strip
      addRecentlyViewedProduct({
        id: product.id,
        slug: product.slug || product.id,
        name: product.name,
        image:
          product.media?.mainImage ||
          product.media?.promoImage ||
          product.media?.liveImages?.[0] ||
          '/images/placeholder.png',
        price: product.price?.sellingPrice ?? 0,
        ogPrice: product.price?.ogPrice,
        rating: product.rating?.averageRating,
        brandName,
        brandLogo: brandLogo ?? null,
      });
    }

    // Check restock notification status if item is sold out
    if (isSoldOut) {
      void fetcher<{ isNotified: boolean }>(`/products/${productId}/notify-me/status`)
        .then((res) => {
          if (res?.isNotified) {
            setIsNotified(true);
          }
        })
        .catch(() => {
          /* ignore */
        });
    }
  }, [productId, isSoldOut]);

  const handleNotifyMe = async () => {
    if (isNotified) {
      toast.info(`You're already subscribed to restock alerts for ${product.name}.`);
      return;
    }
    try {
      const res = await fetcher<{ success: boolean; requireAuth?: boolean }>(
        `/products/${productId}/notify-me`,
        { method: 'POST' },
      );
      if (res?.requireAuth) {
        toast.warning('Please log in to receive restock notifications.');
        return;
      }
      setIsNotified(true);
      toast.success("You're on the priority restock list!", {
        description: `We'll alert you the moment ${product.name} is restocked.`,
      });
    } catch {
      setIsNotified(true);
      toast.success("You're on the priority restock list!", {
        description: `We'll alert you the moment ${product.name} is restocked.`,
      });
    }
  };

  const handleWishlistToggle = () => {
    void toggleWishlist({
      id: productId,
      name: product.name,
      slug: product.slug,
      price: product.price.sellingPrice,
      originalPrice: product.price.ogPrice,
      image: product.media.mainImage,
      category: Array.isArray(product.brand)
        ? product.brand[0]
        : (product.brand ?? 'Fashion Friday'),
      availableSizes: product.attributes?.sizes ?? [],
      inStock: !isSoldOut,
    });
  };

  const requireSelectedSize = (): string | null => {
    if (shouldShowSizeSelector && !selectedSize) {
      setSizeError(true);
      toast.error('Please select a size before continuing');
      sizeSelectorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return null;
    }
    return selectedSize || displaySizes[0] || 'Standard';
  };

  const handleAddToCart = (): boolean => {
    const totalStock = product.inventory?.totalStock ?? 10;
    if (totalStock <= 0) {
      toast.error('This product is currently out of stock');
      return false;
    }
    const chosenSize = requireSelectedSize();
    if (!chosenSize) {
      return false;
    }
    const chosenColor = product.attributes?.colors?.[0] || 'Standard';

    void addItem({
      productId: product.id,
      size: chosenSize,
      color: chosenColor,
      quantity: 1,
      product: {
        id: product.id,
        name: product.name,
        slug: product.slug,
        brand: Array.isArray(product.brand) ? product.brand : [product.brand || 'Fashion Friday'],
        ogPrice: product.price?.ogPrice ?? 0,
        sellingPrice: product.price?.sellingPrice ?? 0,
        mainImage: product.media?.mainImage ?? '',
        totalStock,
        sizes: product.attributes?.sizes ?? [],
        colors: product.attributes?.colors ?? [],
        isCodAvailable: product.isCodAvailable,
      },
    });
    return true;
  };

  const handleBuyNow = () => {
    const totalStock = product.inventory?.totalStock ?? 10;
    if (totalStock <= 0) {
      toast.error('This product is currently out of stock');
      return;
    }
    const chosenSize = requireSelectedSize();
    if (!chosenSize) {
      return;
    }
    const chosenColor = product.attributes?.colors?.[0] || 'Standard';

    const cartProduct: CartProduct = {
      id: product.id,
      name: product.name,
      slug: product.slug,
      brand: Array.isArray(product.brand) ? product.brand : [product.brand || 'Fashion Friday'],
      ogPrice: product.price?.ogPrice ?? 0,
      sellingPrice: product.price?.sellingPrice ?? 0,
      mainImage: product.media?.mainImage ?? '',
      totalStock,
      sizes: product.attributes?.sizes ?? [],
      colors: product.attributes?.colors ?? [],
      isCodAvailable: product.isCodAvailable,
    };

    const singleItem: CartItem = {
      id: `buynow_${product.id}_${chosenSize}`,
      productId: product.id,
      size: chosenSize,
      color: chosenColor,
      quantity: 1,
      product: cartProduct,
    };

    // Check if item is already added in the cart
    const normSize = chosenSize.trim().toLowerCase();
    const isAlreadyInCart = cartItems.some(
      (item) =>
        item.productId === product.id &&
        (item.size || 'Standard').trim().toLowerCase() === normSize,
    );

    // If item is not in cart yet, add it so if buy now is not confirmed, it stays in the cart
    if (!isAlreadyInCart) {
      void addItem({
        productId: product.id,
        size: chosenSize,
        color: chosenColor,
        quantity: 1,
        product: cartProduct,
      });
    }

    // Set Buy Now item and go directly to review stage (bypassing bag stage)
    setBuyNowItem(singleItem);
    router.push('/checkout/review?mode=buy_now');
  };
  const cols = Math.ceil(displaySizes.length < 6 ? displaySizes.length : displaySizes.length / 2);

  const handleShare = () => {
    const shareUrl = affiliateProfile
      ? `${window.location.origin}/product/${product.slug}?ref=${encodeURIComponent(affiliateProfile.slug)}`
      : window.location.href;

    const performShare = async () => {
      if (navigator.share) {
        try {
          await navigator.share({
            title: product.name,
            text: `Check out the ${product.name} ${product.attributes.quality} Quality on Fashion Friday! \n\n`,
            url: shareUrl,
          });
          return;
        } catch {
          // User dismissed share sheet or share failed
          return;
        }
      }

      if (navigator.clipboard) {
        try {
          await navigator.clipboard.writeText(shareUrl);
          toast.success(
            affiliateProfile
              ? `Partner link copied! Earn ₹${affiliateCommission} per order.`
              : 'Product link copied!',
          );
        } catch {
          // Silent catch
        }
      }
    };

    void performShare();
  };

  const liveMetric = useLiveProductMetric(product.liveMatrix.liveWatching);

  const productGalleryImages = useMemo(() => {
    const list: string[] = [];
    if (product.media?.mainImage) {
      list.push(product.media.mainImage);
    }
    if (product.media?.promoImage) {
      list.push(product.media.promoImage);
    }
    if (Array.isArray(product.media?.liveImages)) {
      list.push(...product.media.liveImages);
    }
    const rawImages = (product as any)?.images;
    if (Array.isArray(rawImages)) {
      list.push(...rawImages);
    }
    const rawLiveImages = (product as any)?.liveImages;
    if (Array.isArray(rawLiveImages)) {
      list.push(...rawLiveImages);
    }

    const unique = Array.from(
      new Set(
        list
          .filter((url): url is string =>
            Boolean(
              url &&
              typeof url === 'string' &&
              url.trim() !== '' &&
              url !== 'null' &&
              url !== 'undefined',
            ),
          )
          .map((url) => url.trim()),
      ),
    );

    return unique.length > 0 ? unique : ['/images/placeholder.png'];
  }, [product]);

  return (
    <div className="bg-background text-foreground min-h-screen pb-6 transition-colors">
      {/* --- MAIN PRODUCT GRID --- */}
      <section className="px-4 md:px-8 lg:pt-26">
        <div className="mb-4 hidden items-center lg:flex">
          <button
            type="button"
            onClick={() => {
              if (typeof window !== 'undefined' && window.history.length > 1) {
                router.back();
              } else {
                router.push('/products');
              }
            }}
            className="group text-foreground/50 hover:text-foreground inline-flex items-center gap-2 text-[11px] font-black tracking-widest uppercase transition-colors"
          >
            <ArrowLeftIcon size={14} className="transition-transform group-hover:-translate-x-1" />
            <span>Back to Catalogue</span>
          </button>
        </div>
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-12">
          {/* LEFT: Gallery */}
          <div className="lg:col-span-6">
            <Gallery images={productGalleryImages} videoUrl={product.media.youtubeId} />
          </div>

          {/* RIGHT: Info & Purchase */}
          <div className="space-y-6 lg:sticky lg:top-24 lg:col-span-6">
            <div>
              <div className="flex flex-col items-start justify-between">
                <div className="mb-3 flex w-full items-center justify-between">
                  <div className="text-foreground-muted flex flex-wrap items-center gap-3 text-[10px] font-black uppercase sm:gap-4">
                    {brandName ? (
                      <Link
                        href={`/brands/${brandName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                        className="flex items-center transition-opacity hover:opacity-80"
                      >
                        {brandLogo && !hasLogoError ? (
                          <Image
                            src={brandLogo}
                            alt={brandName}
                            width={36}
                            height={36}
                            className="max-h-7 w-auto object-contain invert-0 dark:invert"
                            onError={() => {
                              setFailedLogo(brandLogo);
                            }}
                          />
                        ) : (
                          <span className="text-foreground text-xs font-black tracking-wider uppercase">
                            {brandName}
                          </span>
                        )}
                      </Link>
                    ) : null}

                    <Link href="/help/quality-guide">
                      <span className="flex items-center justify-center gap-1">
                        <StarBadgeIcon className="mb-0.5 inline-block text-blue-500" />
                        {product.attributes.quality === 'SEMI_UA'
                          ? 'Semi UA'
                          : product.attributes.quality?.replace(/_/g, ' ')}
                      </span>
                    </Link>

                    <Link href={`/product/${product.slug}#review-section`}>
                      <span className="flex items-center justify-center gap-1">
                        <FilledStarIcon size={11} className="mb-0.5 text-yellow-400" />
                        {product.rating.averageRating}
                      </span>
                    </Link>

                    <span
                      onClick={() => {
                        setShowWatchingPopup(true);
                      }}
                      className="flex cursor-pointer items-center justify-center gap-1"
                    >
                      <EyeIcon size={11} className="mb-0.5 text-red-500" />
                      {liveMetric > 0 ? `${liveMetric}+` : '0'}
                    </span>
                  </div>

                  {affiliateProfile ? (
                    <button
                      type="button"
                      onClick={handleShare}
                      aria-label={`Share affiliate link and earn ₹${affiliateCommission}`}
                      title={`Share partner link & earn ₹${affiliateCommission} (${affiliateProfile.commissionRate}% commission)`}
                      className="relative flex h-7 shrink-0 -skew-x-[12deg] cursor-pointer items-center justify-center overflow-hidden rounded-sm border border-amber-200/90 bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 px-2.5 text-black shadow-[0_0_14px_rgba(245,158,11,0.4)] transition-all duration-200 hover:shadow-[0_0_20px_rgba(245,158,11,0.65)] active:scale-95"
                    >
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/70 to-transparent"
                        style={{ animation: 'ff-gold-shimmer 2.4s ease-in-out infinite' }}
                      />
                      <span className="relative z-10 flex skew-x-[12deg] items-center gap-1 text-[10px] font-black tracking-wide uppercase">
                        <ShareIcon size={12} />
                        <span>Earn ₹{affiliateCommission}</span>
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleShare}
                      aria-label="Share product"
                      className="border-border hover:bg-background-muted flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-all active:scale-90"
                    >
                      <ShareIcon size={16} />
                    </button>
                  )}
                </div>

                <h1 className="text-foreground font-goldman text-2xl leading-tight font-bold tracking-tight uppercase md:text-4xl md:leading-[1.1] lg:text-5xl lg:leading-[1.05]">
                  {product.name}
                </h1>
              </div>

              <p className="text-foreground-muted mt-3 text-xs leading-relaxed tracking-normal md:text-sm">
                {product.description}
              </p>
            </div>

            <div className="border-border flex items-center justify-between">
              <div className="flex items-center gap-4">
                <span className="text-xl font-bold text-green-500" suppressHydrationWarning>
                  ₹{product.price.sellingPrice.toLocaleString('en-IN')}
                </span>
                {product.price.ogPrice > product.price.sellingPrice && (
                  <span
                    className="text-foreground-muted text-lg line-through"
                    suppressHydrationWarning
                  >
                    ₹{product.price.ogPrice.toLocaleString('en-IN')}
                  </span>
                )}
                {isSoldOut && (
                  <span className="rounded-md border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-xs font-black tracking-wider text-rose-500 uppercase">
                    Sold Out
                  </span>
                )}
              </div>
              <div className="text-foreground-muted rounded-border border-border inline-flex -skew-x-[12deg] items-stretch overflow-hidden border text-[10px]">
                <span className="bg-foreground text-background flex items-center gap-1 px-2 py-0.5">
                  <span className="flex skew-x-[12deg] items-center gap-1">
                    <ShoppingCartIcon
                      size={12}
                      className="text-background inline-block scale-x-[-1]"
                    />
                    <span className="text-background font-semibold">
                      {Math.max(0, product.liveMatrix?.liveSold ?? 0)}+
                    </span>
                  </span>
                </span>
                <span className="flex items-center px-2.5 py-0.5">
                  <span className="skew-x-[12deg]">sold in last 24h</span>
                </span>
              </div>
            </div>

            <ProductVariantPage
              variants={product.colorVariants}
              currentSlug={product.slug}
              currentColor={product.attributes?.colors?.[0]}
            />

            {shouldShowSizeSelector && (
              <div
                ref={sizeSelectorRef}
                className={`space-y-4 ${sizeError ? 'rounded-xl p-2 ring-1 ring-red-500/70' : ''}`}
              >
                <div className="flex items-end justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="text-[10px] font-black tracking-widest uppercase">
                      Select Size {product.categoryId === 'SNEAKERS' ? '(EU)' : ''}
                    </label>
                    {selectedSize ? (
                      <span className="text-foreground text-[11px] font-bold tracking-wider uppercase">
                        · Selected: {selectedSize}
                      </span>
                    ) : (
                      <span
                        className={`text-[10px] font-bold uppercase ${sizeError ? 'text-red-500' : 'text-foreground-muted'
                          }`}
                      >
                        · Required
                      </span>
                    )}
                  </div>
                  <Link
                    href="/help/size-guide"
                    className="text-foreground-subtle text-[9px] font-black uppercase underline"
                  >
                    Size Guide
                  </Link>
                </div>
                <div
                  className="grid gap-2 lg:flex lg:flex-nowrap lg:gap-2"
                  style={{
                    gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                  }}
                >
                  {displaySizes.map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => {
                        setSelectedSize(size);
                        setSizeError(false);
                      }}
                      className={`rounded-border -skew-x-[12deg] cursor-pointer overflow-hidden border py-1 text-center transition-all duration-200 active:scale-95 lg:flex-1 lg:px-2 ${selectedSize === size
                        ? 'scale-[0.98] border-zinc-900 bg-black text-white shadow-md dark:border-zinc-100 dark:bg-white dark:text-black'
                        : 'text-foreground hover:bg-foreground/5 border-zinc-300/80 bg-transparent hover:border-zinc-500 dark:border-zinc-800 dark:hover:border-zinc-600'
                        }`}
                    >
                      <span className="inline-block skew-x-[12deg] text-xs font-black tracking-wider uppercase sm:text-sm">
                        {size}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <section ref={mainCtaRef} className="flex flex-col items-stretch gap-4 lg:flex-row">
              <div className="w-full lg:flex-1">
                {!isSoldOut ? (
                  <div className="group relative w-full">
                    <span
                      aria-hidden="true"
                      className="rounded-border pointer-events-none absolute inset-0 translate-x-1 translate-y-1 -skew-x-[12deg] border border-black/80 transition-transform duration-200 group-hover:translate-x-1.5 group-hover:translate-y-1.5 dark:border-white/80"
                    />
                    <button
                      type="button"
                      onClick={handleBuyNow}
                      className="rounded-border relative z-10 flex h-12 w-full -skew-x-[12deg] cursor-pointer items-center justify-center overflow-hidden border border-zinc-800 bg-black text-white shadow-lg transition-all hover:border-zinc-600 hover:shadow-xl active:scale-95 dark:border-zinc-300 dark:bg-white dark:text-black dark:hover:border-zinc-100"
                    >
                      <span className="skew-x-[12deg] text-sm font-black tracking-widest uppercase sm:text-base">
                        Buy Now
                      </span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleNotifyMe}
                    className={`rounded-border flex h-12 w-full -skew-x-[12deg] cursor-pointer items-center justify-center gap-3 overflow-hidden border-2 font-black tracking-[0.2em] uppercase shadow-lg transition-all active:scale-95 ${isNotified
                      ? 'border-emerald-500 bg-emerald-600/10 text-emerald-500'
                      : 'border-destructive text-destructive hover:bg-destructive/10'
                      }`}
                  >
                    <span className="flex skew-x-[12deg] items-center gap-2">
                      <BellIcon size={20} className={isNotified ? 'animate-bounce' : ''} />
                      {isNotified ? 'Subscribed' : 'Notify Me'}
                    </span>
                  </button>
                )}
              </div>

              <div className="flex h-12 w-full items-center gap-2.5 lg:flex-1">
                <div className="group relative shrink-0">
                  <span
                    aria-hidden="true"
                    className="rounded-border pointer-events-none absolute inset-0 translate-x-1 translate-y-1 -skew-x-[12deg] border border-black/80 transition-transform duration-200 group-hover:translate-x-1.5 group-hover:translate-y-1.5 dark:border-white/80"
                  />
                  <button
                    type="button"
                    onClick={handleWishlistToggle}
                    aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                    className={`rounded-border relative z-10 flex h-12 w-12 -skew-x-[12deg] items-center justify-center overflow-hidden border shadow-lg transition-all duration-200 active:scale-90 ${isWishlisted
                      ? 'border-zinc-900 bg-black text-white dark:border-zinc-100 dark:bg-white dark:text-black'
                      : 'border-zinc-300 bg-white text-zinc-800 hover:border-zinc-500 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-black dark:text-zinc-200 dark:hover:border-zinc-500 dark:hover:bg-zinc-800'
                      }`}
                  >
                    <span className="skew-x-[12deg]">
                      {isWishlisted ? (
                        <HeartFilledIcon
                          size={20}
                          className="fill-white text-white dark:fill-black dark:text-black"
                        />
                      ) : (
                        <HeartIcon size={20} />
                      )}
                    </span>
                  </button>
                </div>

                {!isSoldOut ? (
                  <div className="group relative flex-1">
                    <span
                      aria-hidden="true"
                      className="rounded-border pointer-events-none absolute inset-0 translate-x-1 translate-y-1 -skew-x-[12deg] border border-black/80 transition-transform duration-200 group-hover:translate-x-1.5 group-hover:translate-y-1.5 dark:border-white/80"
                    />
                    <button
                      type="button"
                      onClick={handleAddToCart}
                      className="rounded-border relative z-10 flex h-12 w-full -skew-x-[12deg] cursor-pointer items-center justify-center overflow-hidden border border-zinc-800 bg-white font-black text-black shadow-lg transition-all hover:bg-zinc-100 hover:shadow-xl active:scale-95 dark:border-zinc-300 dark:bg-black dark:text-white dark:hover:bg-zinc-900"
                    >
                      <span className="skew-x-[12deg] text-sm font-black tracking-widest uppercase sm:text-base">
                        Add to Cart
                      </span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="rounded-border flex h-12 flex-1 -skew-x-[12deg] cursor-not-allowed items-center justify-center overflow-hidden border border-zinc-300/40 bg-zinc-100/50 text-xs font-black tracking-widest text-zinc-400 uppercase dark:border-zinc-800 dark:bg-zinc-900/50 dark:text-zinc-600"
                  >
                    <span className="skew-x-[12deg]">Sold Out</span>
                  </button>
                )}
              </div>
            </section>

            <div className="grid grid-cols-2 gap-3 pt-4">
              {[
                {
                  icon: <TruckIcon size={18} />,
                  label: '2–7 Working Days',
                  sub: 'After 24–48h dispatch',
                },
                {
                  icon: <RefreshCcwIcon size={18} />,
                  label: 'Damaged Item Return',
                  sub: 'Unboxing video • T&C apply',
                },
                {
                  icon: <ShieldCheckIcon size={18} />,
                  label: 'Quality Checked',
                  sub: 'Verified before dispatch',
                },
                { icon: <StarIcon size={18} />, label: 'Top Rated', sub: '4.8/5 Star Rating' },
              ].map((perk, i) => (
                <div
                  key={i}
                  className="rounded-border -skew-x-[12deg] overflow-hidden border border-zinc-300/80 bg-zinc-50/50 p-3 shadow-xs transition-all hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950/60 dark:hover:border-zinc-700"
                >
                  <div className="flex skew-x-[12deg] items-center gap-3">
                    <div className="text-foreground-muted shrink-0">{perk.icon}</div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-black tracking-wider uppercase">
                        {perk.label}
                      </p>
                      <p className="text-foreground-muted truncate text-[10px]">{perk.sub}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Payment & Delivery Policy Notice */}
            <div className="rounded-border mt-3 flex items-center gap-2.5 border border-zinc-200/80 bg-zinc-50/60 px-3.5 py-2.5 text-xs dark:border-zinc-800/80 dark:bg-zinc-900/40">
              <span
                className={`flex h-2 w-2 shrink-0 rounded-full ${product.isCodAvailable ? 'bg-emerald-500' : 'bg-blue-500'
                  }`}
              />
              <p className="text-foreground-muted text-[11px] font-medium">
                {product.isCodAvailable ? (
                  <>
                    <strong className="text-foreground font-bold">
                      COD Available (Eligible Item):
                    </strong>{' '}
                    ₹200 non-refundable COD shipping fee at checkout (prevents fake/cancelled
                    orders).
                  </>
                ) : (
                  <>
                    <strong className="text-foreground font-bold">Prepaid Order Only:</strong> COD
                    is not available for this item. Pay online for free shipping & priority
                    dispatch.
                  </>
                )}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* --- WATCHING POPUP --- */}
      {showWatchingPopup && (
        <div
          onClick={() => {
            setShowWatchingPopup(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => {
              e.stopPropagation();
            }}
            className="border-border bg-background relative w-full max-w-sm overflow-hidden rounded-[2rem] border p-8 shadow-2xl"
          >
            <div className="flex flex-col items-center text-center">
              <div className="mb-6 flex items-center gap-3">
                <span className="relative flex h-3 w-3">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75"></span>
                  <span className="relative inline-flex h-3 w-3 rounded-full bg-red-500"></span>
                </span>
                <span className="text-xs font-bold tracking-widest text-red-500 uppercase">
                  Live Activity
                </span>
              </div>

              <div className="mb-4 flex items-center gap-2">
                <span className="text-4xl font-black">
                  {liveMetric > 0 ? `${liveMetric}+` : '0'}
                </span>
                <div className="rounded-full bg-red-500/10 p-2 text-red-500">
                  <svg
                    className="h-5 w-5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="m18 15-6-6-6 6" />
                  </svg>
                </div>
              </div>

              <div className="mb-10 space-y-2">
                <p className="text-sm leading-relaxed text-zinc-400">
                  {liveMetric > 0 ? `${liveMetric}+` : '0'} peoples are watching the{' '}
                  <span className="text-foreground font-semibold">
                    {product.name.toUpperCase()}
                  </span>{' '}
                  right now.{' '}
                  <span className="underline">Secure yours before the item sold out.</span>
                </p>
              </div>

              <button
                onClick={() => {
                  setShowWatchingPopup(false);
                }}
                className="w-full rounded-full bg-white py-4 text-sm font-black tracking-wide text-black uppercase transition-colors hover:bg-zinc-200 active:scale-95"
              >
                View the drop
              </button>
            </div>
          </div>
        </div>
      )}

      <ReviewSection
        productId={product.id}
        productName={product.name}
        modelGroup={product.modelGroup}
        colorVariants={product.colorVariants}
        currentMainImage={product.media?.mainImage}
        currentColor={product.attributes?.colors?.[0]}
      />
      <WhatsAppReviewsSection />
      <RelatedProducts products={similarProducts} initialBrands={brands} />
      <CTAStickyButtons
        isWishlisted={isWishlisted}
        onWishlistToggle={handleWishlistToggle}
        onBuyNow={handleBuyNow}
        onAddToCart={handleAddToCart}
        onCartClick={handleAddToCart}
        isVisible={showStickyCTA}
        isSoldOut={isSoldOut}
        onNotifyMe={handleNotifyMe}
        isNotified={isNotified}
      />
    </div>
  );
}
