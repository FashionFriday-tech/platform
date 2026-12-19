'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';

import { BellIcon, CloseIcon, ShoppingBagIcon } from '@ff/ui';
import { Trash2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { toast } from 'sonner';

import { useCart } from '@/features/cart';
import { type WishlistProductItem } from '@/store/wishlist-store';

import { type Product } from '../types';

interface WishlistCardProps {
  product: Product | WishlistProductItem;
  layoutMode?: 'list' | 'grid';
  onRemove?: (id: string) => void;
}

export function WishlistCard({ product, layoutMode = 'list', onRemove }: WishlistCardProps) {
  const { addItem } = useCart();
  const [isSelectingSize, setIsSelectingSize] = useState(false);

  const isInStock = product.inStock !== false;
  const productSizes = (product as WishlistProductItem).availableSizes || ['Standard'];

  const discount =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;

  const handleAddToCartClick = () => {
    if (!isInStock) {
      toast.error('This product is currently out of stock');
      return;
    }

    if (productSizes.length > 1) {
      setIsSelectingSize(true);
    } else {
      addToCartWithSize(productSizes[0] || 'Standard');
    }
  };

  const addToCartWithSize = (selectedSize: string) => {
    void addItem({
      productId: product.id,
      size: selectedSize,
      color: product.color || 'Standard',
      quantity: 1,
      product: {
        id: product.id,
        name: product.name,
        slug: product.slug,
        brand: product.category ? [product.category] : ['Fashion Friday'],
        ogPrice: product.originalPrice || product.price,
        sellingPrice: product.price,
        mainImage: product.image,
        totalStock: isInStock ? 10 : 0,
      },
    });

    setIsSelectingSize(false);
  };

  if (layoutMode === 'grid') {
    return (
      <article className="border-border/60 bg-background-muted/20 hover:border-foreground/40 group relative flex flex-col overflow-hidden rounded-xl border transition-colors duration-200">
        {/* Image Frame */}
        <div className="bg-background-muted relative aspect-[4/5] w-full overflow-hidden">
          <Link href={`/product/${product.slug}`} className="relative block h-full w-full">
            <Image
              src={product.image || '/images/placeholder.png'}
              alt={product.name}
              fill
              className="object-cover transition-transform duration-500 group-hover:scale-105"
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            />
          </Link>

          {/* Top Badges & Delete */}
          <div className="pointer-events-none absolute inset-x-2.5 top-2.5 z-10 flex items-start justify-between">
            {!isInStock ? (
              <span className="bg-background/90 text-foreground rounded-md px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase backdrop-blur-sm">
                Sold Out
              </span>
            ) : discount > 0 ? (
              <span className="bg-brand text-brand-foreground rounded-md px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase shadow-xs">
                {discount}% OFF
              </span>
            ) : (
              <span />
            )}

            <button
              type="button"
              onClick={() => onRemove?.(product.id)}
              className="bg-background/90 text-foreground-subtle border-border/60 pointer-events-auto flex h-8 w-8 items-center justify-center rounded-full border shadow-sm backdrop-blur-sm transition-colors hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-500"
              aria-label="Remove from favorites"
              title="Remove from favorites"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Bottom Info & CTA */}
        <div className="flex flex-1 flex-col justify-between gap-3 p-3.5">
          <div>
            <Link href={`/product/${product.slug}`}>
              <h3 className="text-foreground hover:text-brand line-clamp-1 text-xs font-bold tracking-tight uppercase transition-colors sm:text-sm">
                {product.name}
              </h3>
            </Link>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-foreground text-xs font-black sm:text-sm">
                ₹{product.price.toLocaleString()}
              </span>
              {product.originalPrice && product.originalPrice > product.price && (
                <span className="text-foreground-subtle text-[10px] line-through">
                  ₹{product.originalPrice.toLocaleString()}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={!isInStock}
            onClick={handleAddToCartClick}
            className="bg-foreground text-background hover:bg-foreground/90 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-[10px] font-black tracking-widest uppercase transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isInStock ? <ShoppingBagIcon size={12} /> : <BellIcon size={12} />}
            <span>{isInStock ? 'Add to Cart' : 'Notify Me'}</span>
          </button>
        </div>

        {/* Size Selection Overlay (Grid Mode) */}
        <AnimatePresence>
          {isSelectingSize && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="bg-background/95 absolute inset-0 z-20 flex flex-col items-center justify-center rounded-xl p-4 backdrop-blur-md"
            >
              <button
                type="button"
                onClick={() => {
                  setIsSelectingSize(false);
                }}
                className="text-foreground-subtle hover:text-foreground absolute top-3 right-3"
                aria-label="Close size selector"
              >
                <CloseIcon size={18} />
              </button>
              <span className="text-foreground-subtle mb-3 text-[10px] font-black tracking-widest uppercase">
                Select Size
              </span>
              <div className="flex flex-wrap justify-center gap-2">
                {productSizes.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => {
                      addToCartWithSize(size);
                    }}
                    className="border-border bg-background hover:bg-foreground hover:text-background h-8 min-w-9 rounded-md border px-2.5 text-xs font-bold transition-colors"
                  >
                    {size}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </article>
    );
  }

  // --- LIST MODE ---
  return (
    <article className="border-border/60 bg-background-muted/20 hover:border-foreground/40 group relative flex w-full items-stretch gap-4 rounded-xl border p-3.5 transition-colors duration-200">
      {/* Left: Clean Rounded Image Container */}
      <div className="bg-background-muted relative aspect-square w-28 shrink-0 overflow-hidden rounded-lg sm:w-32">
        <Link href={`/product/${product.slug}`} className="relative block h-full w-full">
          <Image
            src={product.image || '/images/placeholder.png'}
            alt={product.name}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            sizes="(max-width: 640px) 112px, 128px"
          />
        </Link>

        {discount > 0 && isInStock && (
          <div className="bg-brand text-brand-foreground absolute top-2 left-2 z-10 rounded-md px-1.5 py-0.5 text-[9px] font-bold tracking-wider uppercase shadow-xs">
            {discount}% OFF
          </div>
        )}

        {!isInStock && (
          <div className="bg-background/70 absolute inset-0 z-10 flex items-center justify-center backdrop-blur-[1px]">
            <span className="bg-background text-foreground rounded-md px-2 py-0.5 text-[9px] font-bold tracking-wider uppercase">
              Sold Out
            </span>
          </div>
        )}
      </div>

      {/* Right: Product Details & CTA */}
      <div className="relative flex min-w-0 flex-1 flex-col justify-between py-0.5">
        <div>
          <div className="flex items-start justify-between gap-2">
            <Link href={`/product/${product.slug}`} className="min-w-0 flex-1">
              <h3 className="text-foreground hover:text-brand line-clamp-2 text-sm font-bold tracking-tight uppercase transition-colors sm:text-base">
                {product.name}
              </h3>
            </Link>
            <button
              type="button"
              onClick={() => onRemove?.(product.id)}
              className="text-foreground-subtle border-border/60 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-500"
              aria-label="Remove from favorites"
              title="Remove from favorites"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-foreground text-sm font-black tracking-tight sm:text-base">
              ₹{product.price.toLocaleString()}
            </span>
            {product.originalPrice && product.originalPrice > product.price && (
              <span className="text-foreground-subtle text-[11px] line-through">
                ₹{product.originalPrice.toLocaleString()}
              </span>
            )}
          </div>
        </div>

        {/* Clean Rounded CTA */}
        <div className="mt-3">
          <button
            type="button"
            disabled={!isInStock}
            onClick={handleAddToCartClick}
            className="bg-foreground text-background hover:bg-foreground/90 flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg py-2 text-[10px] font-black tracking-widest uppercase transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 sm:text-[11px]"
          >
            {isInStock ? (
              <>
                <ShoppingBagIcon size={13} />
                Add to Cart
              </>
            ) : (
              <>
                <BellIcon size={13} />
                Notify Me
              </>
            )}
          </button>
        </div>

        {/* Size Selection Overlay (List Mode) */}
        <AnimatePresence>
          {isSelectingSize && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-background/95 absolute inset-0 z-20 flex flex-col items-center justify-center rounded-lg backdrop-blur-md"
            >
              <button
                type="button"
                onClick={() => {
                  setIsSelectingSize(false);
                }}
                className="text-foreground-subtle hover:text-foreground absolute top-1.5 right-1.5 p-1"
                aria-label="Close size selector"
              >
                <CloseIcon size={16} />
              </button>
              <span className="text-foreground-subtle mb-2 text-[10px] font-black tracking-widest uppercase">
                Select Size
              </span>
              <div className="flex flex-wrap justify-center gap-1.5 px-3">
                {productSizes.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => {
                      addToCartWithSize(size);
                    }}
                    className="border-border bg-background hover:bg-foreground hover:text-background h-7 min-w-8 rounded-md border px-2 text-[11px] font-bold transition-colors"
                  >
                    {size}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </article>
  );
}
