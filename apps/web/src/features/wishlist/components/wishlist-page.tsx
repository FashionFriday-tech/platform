'use client';

import React from 'react';

import { HamburgerMenuIcon, HeartIcon, MenuIcon } from '@ff/ui';
import { AnimatePresence, motion } from 'motion/react';

import { useWishlist } from '../hooks/use-wishlist';
import { EmptyWishlist } from './empty-wishlist';
import { WishlistCard } from './wishlist-card';

export function WishlistPage() {
  const { wishlistItems, hasItems, itemCount, removeFromWishlist } = useWishlist();
  const [selectedCategory, setSelectedCategory] = React.useState<string>('All');
  const [layoutMode, setLayoutMode] = React.useState<'list' | 'grid'>('list');

  const categories = React.useMemo(() => {
    const cats = new Set<string>();
    wishlistItems.forEach((item) => {
      if (item.category) {
        cats.add(item.category);
      } else {
        cats.add('Apparel');
      }
    });
    return ['All', ...Array.from(cats).sort()];
  }, [wishlistItems]);

  const filteredItems = React.useMemo(() => {
    if (selectedCategory === 'All') {
      return wishlistItems;
    }
    return wishlistItems.filter((item) => (item.category || 'Apparel') === selectedCategory);
  }, [wishlistItems, selectedCategory]);

  return (
    <main className="bg-background text-foreground min-h-screen pt-4 pb-28 md:pt-24">
      {/* Sticky Editorial Header & Controls */}
      <div className="bg-background/90 sticky top-[3.5rem] z-40 border-b border-transparent backdrop-blur-xl md:top-[5rem]">
        <div className="mx-auto max-w-7xl px-4 py-3 sm:px-8">
          <header className="border-border/60 bg-background-muted/40 relative flex flex-wrap items-center justify-between gap-4 rounded-tl-3xl rounded-tr-md rounded-br-3xl rounded-bl-md border px-5 py-3.5 shadow-sm">
            {/* Corner Accent */}
            <span
              aria-hidden="true"
              className="bg-brand absolute top-2.5 left-2.5 h-1.5 w-1.5 rounded-full"
            />

            {/* Left: Title & Subtitle */}
            <div className="flex items-center gap-3 pl-2">
              <div className="border-border/60 bg-background flex h-9 w-9 -skew-x-[12deg] items-center justify-center rounded-tl-xl rounded-tr-xs rounded-br-xl rounded-bl-xs border">
                <HeartIcon size={16} className="text-brand skew-x-[12deg]" />
              </div>
              <div>
                <h1 className="text-lg font-black tracking-tighter uppercase italic sm:text-xl">
                  Saved Drops
                </h1>
                <p className="text-foreground-subtle text-[10px] font-bold tracking-widest uppercase">
                  Curated Favorites
                </p>
              </div>
            </div>

            {/* Right: Skewed Layout Toggle + Item Count */}
            <div className="flex items-center gap-3 sm:gap-4">
              <div className="border-border/60 bg-background flex -skew-x-[12deg] items-center rounded-tl-lg rounded-tr-xs rounded-br-lg rounded-bl-xs border p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setLayoutMode('list');
                  }}
                  className={`rounded-tl-md rounded-tr-xs rounded-br-md rounded-bl-xs px-2.5 py-1.5 transition-colors ${
                    layoutMode === 'list'
                      ? 'bg-foreground text-background shadow-sm'
                      : 'text-foreground-subtle hover:text-foreground'
                  }`}
                  aria-label="List View"
                >
                  <span className="block skew-x-[12deg]">
                    <HamburgerMenuIcon size={14} />
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLayoutMode('grid');
                  }}
                  className={`rounded-tl-md rounded-tr-xs rounded-br-md rounded-bl-xs px-2.5 py-1.5 transition-colors ${
                    layoutMode === 'grid'
                      ? 'bg-foreground text-background shadow-sm'
                      : 'text-foreground-subtle hover:text-foreground'
                  }`}
                  aria-label="Grid View"
                >
                  <span className="block skew-x-[12deg]">
                    <MenuIcon size={14} />
                  </span>
                </button>
              </div>

              <div className="border-border/60 bg-foreground text-background flex -skew-x-[12deg] items-baseline gap-1.5 rounded-tl-lg rounded-tr-xs rounded-br-lg rounded-bl-xs border px-3.5 py-1">
                <span className="skew-x-[12deg] text-lg font-black tracking-tight sm:text-xl">
                  {itemCount}
                </span>
                <span className="skew-x-[12deg] text-[10px] font-bold tracking-widest uppercase opacity-80">
                  {itemCount === 1 ? 'Item' : 'Items'}
                </span>
              </div>
            </div>
          </header>

          {/* Skewed Category Filter Pills */}
          {hasItems && (
            <div className="hide-scrollbar mt-3 flex gap-2 overflow-x-auto py-1">
              {categories.map((cat) => {
                const isActive = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat);
                    }}
                    className={`-skew-x-[12deg] rounded-tl-lg rounded-tr-xs rounded-br-lg rounded-bl-xs border px-4 py-1.5 text-[11px] font-black tracking-wider whitespace-nowrap uppercase transition-all ${
                      isActive
                        ? 'border-foreground bg-foreground text-background shadow-sm'
                        : 'border-border/60 bg-background-muted/50 text-foreground hover:border-foreground/50'
                    }`}
                  >
                    <span className="block skew-x-[12deg]">{cat}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-8">
        <AnimatePresence mode="wait">
          {hasItems ? (
            filteredItems.length > 0 ? (
              <motion.div
                key={layoutMode}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.25 }}
                className={
                  layoutMode === 'list'
                    ? 'grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3'
                    : 'grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-6'
                }
              >
                {filteredItems.map((item) => (
                  <motion.div
                    key={item.id}
                    layout
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.92, transition: { duration: 0.2 } }}
                  >
                    <WishlistCard
                      product={item}
                      layoutMode={layoutMode}
                      onRemove={(id) => {
                        void removeFromWishlist(id);
                      }}
                    />
                  </motion.div>
                ))}
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="border-border/50 bg-background-muted/20 mx-auto max-w-md rounded-tl-3xl rounded-tr-md rounded-br-3xl rounded-bl-md border py-16 text-center"
              >
                <p className="text-foreground-subtle text-xs font-black tracking-widest uppercase">
                  No saved items in this category.
                </p>
              </motion.div>
            )
          ) : (
            <EmptyWishlist />
          )}
        </AnimatePresence>
      </div>
    </main>
  );
}
