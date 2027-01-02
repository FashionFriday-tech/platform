'use client';

import React from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import Link from 'next/link';
import { toast } from 'sonner';

import { type Product } from '@ff/schemas';
import { CloseIcon, HeartFilledIcon, HeartIcon, PlusIcon, StarBadgeIcon } from '@ff/ui';

import { useBrands } from '@/features/brand';
import { useCart } from '@/features/cart';
import { getCatalogueKey, markNavigatingToProduct } from '@/features/catalogue';
import { useWishlist } from '@/features/wishlist';

interface StoreProductCardProps {
  product: Product;
  onProductClick?: (productId: string) => void;
}

export function CatalogueProductCard({ product, onProductClick }: StoreProductCardProps) {
  const { brands } = useBrands();
  const { isItemWishlisted, toggleWishlist } = useWishlist();
  const { addItem } = useCart();

  const [mounted, setMounted] = React.useState(false);
  const [isSizePickerOpen, setIsSizePickerOpen] = React.useState(false);
  const [selectedSize, setSelectedSize] = React.useState<string>('');
  const rawImage = product.media?.mainImage?.trim() || product.media?.liveImages?.[0]?.trim() || '';
  const [imgSrc, setImgSrc] = React.useState<string>(rawImage || '/images/placeholder.png');

  React.useEffect(() => {
    setMounted(true);
  }, []);

  React.useEffect(() => {
    setImgSrc(rawImage || '/images/placeholder.png');
  }, [rawImage]);

  React.useEffect(() => {
    if (!isSizePickerOpen) {
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsSizePickerOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isSizePickerOpen]);

  const productId = product.id;
  const isWishlisted = mounted ? isItemWishlisted(productId) : false;
  const totalStock = product.inventory?.totalStock ?? 1;
  const isOutOfStock = totalStock <= 0;
  const availableSizes = React.useMemo(
    () => (product.attributes?.sizes ?? []).filter(Boolean),
    [product.attributes?.sizes],
  );

  const brandName = product.brand?.[0] || '';
  const brandLogo = brands.find((b) => b.name.toLowerCase() === brandName.toLowerCase())?.logo;

  // Helper to handle original price calculation safely
  const originalPrice = product.price.ogPrice || product.price.sellingPrice * 3;

  const handleOpenSizePicker = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock) {
      toast.error('This product is currently out of stock');
      return;
    }
    if (availableSizes.length === 0) {
      void addItem({
        productId: product.id,
        size: 'Standard',
        color: product.attributes?.colors?.[0] || 'Standard',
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
          sizes: [],
          colors: product.attributes?.colors ?? [],
          isCodAvailable: product.isCodAvailable,
        },
      });
      toast.success(`Added ${product.name} to bag`);
      return;
    }
    setSelectedSize('');
    setIsSizePickerOpen(true);
  };

  const handleConfirmAddToCart = () => {
    if (!selectedSize) {
      toast.error('Please select a size before adding');
      return;
    }
    void addItem({
      productId: product.id,
      size: selectedSize,
      color: product.attributes?.colors?.[0] || 'Standard',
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
        sizes: availableSizes,
        colors: product.attributes?.colors ?? [],
        isCodAvailable: product.isCodAvailable,
      },
    });
    toast.success(`Added ${product.name} (${selectedSize}) to bag`);
    setIsSizePickerOpen(false);
    setSelectedSize('');
  };

  const handleWishlistToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    void toggleWishlist({
      id: productId,
      name: product.name,
      slug: product.slug,
      price: product.price.sellingPrice,
      originalPrice: product.price.ogPrice,
      image: product.media.mainImage || '/images/placeholder.png',
      category: brandName,
      availableSizes: product.attributes?.sizes ?? [],
      inStock: (product.inventory?.totalStock ?? 1) > 0,
    });
  };

  const handleCardClick = () => {
    if (productId) {
      // Synchronously record catalogue click for scroll restoration
      markNavigatingToProduct(
        getCatalogueKey(),
        productId,
        typeof window !== 'undefined' ? window.scrollY : 0,
      );
      onProductClick?.(productId);
    }
  };

  return (
    <div className="group relative cursor-pointer">
      {/* Favorite Button (sibling to Link, never nested inside <a>) */}
      <button
        type="button"
        suppressHydrationWarning
        onClick={handleWishlistToggle}
        aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
        className="absolute top-2.5 right-2.5 z-10 flex h-9 w-9 cursor-pointer items-center justify-center border-0 bg-transparent transition-transform duration-200 hover:scale-110 active:scale-90 sm:top-3 sm:right-3 sm:h-10 sm:w-10"
      >
        {isWishlisted ? (
          <HeartFilledIcon
            size={24}
            className="fill-black text-black transition-transform"
          />
        ) : (
          <HeartIcon
            size={24}
            className="text-black transition-colors"
          />
        )}
      </button>

      <Link
        href={`/product/${product.slug}`}
        onClick={handleCardClick}
        className="block w-full cursor-pointer"
      >
        <div className="bg-background-muted rounded-border relative aspect-4/5 w-full overflow-hidden">
          <Image
            src={imgSrc}
            alt={product.name}
            fill
            onError={() => {
              if (imgSrc !== '/images/placeholder.png') {
                setImgSrc('/images/placeholder.png');
              }
            }}
            className={`object-cover transition-transform duration-700 group-hover:scale-105 ${
              (product.inventory?.totalStock ?? 1) <= 0 ? 'opacity-80 grayscale-[25%]' : ''
            }`}
            sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
          />

          {/* Sold Out Badge */}
          {(product.inventory?.totalStock ?? 1) <= 0 && (
            <div className="absolute top-3.5 left-3.5 z-10 sm:top-4 sm:left-4">
              <span className="inline-flex -skew-x-[12deg] items-center rounded-sm border border-white/20 bg-black/80 px-2.5 py-1 text-[9px] font-black tracking-widest text-white uppercase shadow-md backdrop-blur-md">
                <span className="skew-x-[12deg]">Sold Out</span>
              </span>
            </div>
          )}
        </div>

        <div className="mt-1 px-1">
          <div className="flex h-6 items-center justify-between text-[8px] sm:h-7 md:text-[10px]">
            {brandLogo ? (
              <div className="relative flex h-5 w-16 items-center justify-start sm:h-6 sm:w-20">
                <Image
                  src={brandLogo}
                  alt={brandName}
                  fill
                  sizes="80px"
                  className="object-contain object-left invert-0 dark:invert"
                />
              </div>
            ) : (
              <span className="text-muted-foreground font-bold tracking-wider uppercase">
                {brandName}
              </span>
            )}
            <span className="border-border inline-flex -skew-x-[12deg] items-center justify-center rounded-sm border px-2 py-0.5 font-bold text-blue-500 uppercase">
              <span className="flex skew-x-[12deg] items-center gap-1">
                <StarBadgeIcon />{' '}
                {product.attributes.quality === 'SEMI_UA'
                  ? 'Semi UA'
                  : product.attributes.quality?.replace(/_/g, ' ')}
              </span>
            </span>
          </div>

          <h2 className="text-foreground font-goldman overflow-hidden text-[14px] font-normal tracking-tight whitespace-nowrap uppercase">
            {product.name}
          </h2>
        </div>
      </Link>

      {/* Price & Quick Add Row (outside <Link> so Add button never navigates) */}
      <div className="mt-1 flex items-center justify-between gap-2 px-1">
        <Link
          href={`/product/${product.slug}`}
          onClick={handleCardClick}
          className="flex min-w-0 items-center gap-2 text-[11px]"
        >
          <p className="text-foreground/50 font-medium line-through">₹{originalPrice}</p>
          <p className="font-black text-green-500">₹{product.price.sellingPrice}</p>
        </Link>

        <button
          type="button"
          disabled={isOutOfStock}
          onClick={handleOpenSizePicker}
          aria-label={isOutOfStock ? 'Out of stock' : `Select size and add ${product.name} to bag`}
          className="border-border bg-foreground text-background inline-flex shrink-0 -skew-x-[12deg] cursor-pointer items-center justify-center rounded-sm border px-2 py-0.5 text-[9px] font-black tracking-wider uppercase transition-transform duration-150 hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 sm:px-2.5 sm:text-[10px]"
        >
          <span className="flex skew-x-[12deg] items-center gap-0.5">
            <PlusIcon className="h-3 w-3" />
            <span>Add</span>
          </span>
        </button>
      </div>

      {/* Size Selector Sheet / Modal */}
      {mounted &&
        isSizePickerOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[210] flex items-end justify-center bg-black/60 backdrop-blur-xs sm:items-center sm:p-4"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setIsSizePickerOpen(false);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`Select size for ${product.name}`}
              onClick={(e) => e.stopPropagation()}
              className="bg-background border-border w-full max-w-md rounded-t-2xl border p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-2xl sm:p-5"
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="bg-background-muted relative aspect-4/5 w-12 shrink-0 overflow-hidden rounded-md">
                    <Image
                      src={imgSrc}
                      alt={product.name}
                      fill
                      sizes="48px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-foreground overflow-hidden text-xs font-semibold tracking-tight whitespace-nowrap uppercase sm:text-sm">
                      {product.name}
                    </p>
                    <div className="mt-0.5 flex items-center gap-2 text-xs">
                      <span className="text-foreground/50 font-medium line-through">
                        ₹{originalPrice}
                      </span>
                      <span className="font-black text-green-500">
                        ₹{product.price.sellingPrice}
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsSizePickerOpen(false)}
                  aria-label="Close size selector"
                  className="text-foreground/70 hover:text-foreground hover:bg-background-muted flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors"
                >
                  <CloseIcon className="h-4 w-4" />
                </button>
              </div>

              {/* Sizes */}
              <div className="mt-4">
                <p className="text-foreground/70 mb-2.5 text-[10px] font-black tracking-widest uppercase">
                  Select Size
                </p>
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
                  {availableSizes.map((size) => {
                    const isSelected = selectedSize === size;
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setSelectedSize(size)}
                        className={`inline-flex -skew-x-[12deg] cursor-pointer items-center justify-center rounded-sm border px-2 py-2 text-[11px] font-bold tracking-wider uppercase transition-all active:scale-95 ${
                          isSelected
                            ? 'border-foreground bg-foreground text-background shadow-sm'
                            : 'border-border bg-background text-foreground hover:border-foreground/50'
                        }`}
                      >
                        <span className="skew-x-[12deg]">{size}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Confirm CTA */}
              <button
                type="button"
                disabled={!selectedSize}
                onClick={handleConfirmAddToCart}
                className="bg-foreground text-background mt-5 flex w-full -skew-x-[12deg] cursor-pointer items-center justify-center rounded-sm py-3 text-xs font-black tracking-widest uppercase transition-transform hover:scale-[1.01] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span className="flex skew-x-[12deg] items-center gap-1.5">
                  <PlusIcon className="h-4 w-4" />
                  <span>{selectedSize ? `Add to Bag • ${selectedSize}` : 'Select a Size'}</span>
                </span>
              </button>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
