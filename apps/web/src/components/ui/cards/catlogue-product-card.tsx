'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';

import { type Product } from '@ff/schemas';
import { HeartFilledIcon, HeartIcon, StarBadgeIcon, StarsIcon } from '@ff/ui';

import { useBrands } from '@/features/brand';
import { getCatalogueKey, markNavigatingToProduct } from '@/features/catalogue';
import { useWishlist } from '@/features/wishlist';
import { fetcher } from '@/lib/api-client';

interface StoreProductCardProps {
  product: Product;
  onProductClick?: (productId: string) => void;
}

export function CatalogueProductCard({ product, onProductClick }: StoreProductCardProps) {
  const { brands } = useBrands();
  const { isItemWishlisted, toggleWishlist } = useWishlist();

  const [mounted, setMounted] = React.useState(false);
  const rawImage = product.media?.mainImage?.trim() || product.media?.liveImages?.[0]?.trim() || '';
  const [imgSrc, setImgSrc] = React.useState<string>(rawImage || '/images/placeholder.png');

  React.useEffect(() => {
    setMounted(true);
  }, []);

  React.useEffect(() => {
    setImgSrc(rawImage || '/images/placeholder.png');
  }, [rawImage]);

  const productId = product.id;
  const isWishlisted = mounted ? isItemWishlisted(productId) : false;

  const brandName = product.brand?.[0] || '';
  const brandLogo = brands.find((b) => b.name.toLowerCase() === brandName.toLowerCase())?.logo;

  // Helper to handle original price calculation safely
  const originalPrice = product.price.ogPrice || product.price.sellingPrice * 3;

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
      void fetcher(`/products/${productId}/track-click`, { method: 'POST' }).catch(() => {
        /* ignore */
      });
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
            className="fill-white text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.7)] transition-transform"
          />
        ) : (
          <HeartIcon
            size={24}
            className="text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.65)] transition-colors"
          />
        )}
      </button>

      <Link
        href={`/product/${product.slug}`}
        onClick={handleCardClick}
        className="block w-full cursor-pointer"
      >
        <div className="bg-background-muted relative aspect-4/5 w-full overflow-hidden rounded-xl lg:rounded-2xl">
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
              <span className="inline-flex -skew-x-[12deg] items-center rounded-md border border-white/20 bg-black/80 px-2.5 py-1 text-[9px] font-black tracking-widest text-white uppercase shadow-md backdrop-blur-md">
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
            <span className="border-border inline-flex -skew-x-[12deg] items-center justify-center border px-2 py-0.5 font-bold text-blue-500 uppercase">
              <span className="flex skew-x-[12deg] items-center gap-1">
                <StarBadgeIcon />{' '}
                {product.attributes.quality === 'SEMI_UA'
                  ? 'Semi UA'
                  : product.attributes.quality?.replace(/_/g, ' ')}
              </span>
            </span>
          </div>

          <h2 className="text-foreground line-clamp-1 truncate text-[14px] font-bold tracking-tight uppercase">
            {product.name}
          </h2>

          <div className="mt-1 flex items-center gap-2 text-[11px]">
            <div className="flex w-full items-center justify-between">
              <span className="flex items-center gap-2">
                <p className="text-foreground/50 font-medium line-through">₹{originalPrice}</p>
                <p className="font-black text-green-500">₹{product.price.sellingPrice}</p>
              </span>
              <span className="text-foreground-muted flex items-center gap-1 text-[10px]">
                <StarsIcon className="text-yellow-500" /> 4.5
              </span>
            </div>
          </div>
        </div>
      </Link>
    </div>
  );
}
