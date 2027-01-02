'use client';

import React from 'react';

import { HamburgerMenuIcon, MenuIcon } from '@ff/ui';
import { AnimatePresence, motion } from 'motion/react';

import { useWishlist } from '../hooks/use-wishlist';
import { EmptyWishlist } from './empty-wishlist';
import { WishlistCard } from './wishlist-card';

export function WishlistPage() {
  const { wishlistItems, hasItems, itemCount, removeFromWishlist } = useWishlist();
  const [layoutMode, setLayoutMode] = React.useState<'list' | 'grid'>('list');

  return (
    <main className="bg-background text-foreground main-font min-h-screen pt-6 pb-28 md:pt-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        {/* Simple Header with Layout Toggle */}
        <div className="border-border/60 mb-6 flex items-center justify-between gap-4 border-b pb-4">
          <div className="flex items-baseline gap-3">
            <h1 className="text-xl font-black tracking-tighter uppercase italic sm:text-2xl">
              Favorites
            </h1>
            <span className="text-foreground-subtle text-xs font-bold tracking-widest uppercase">
              ({itemCount})
            </span>
          </div>

          {hasItems && (
            <div className="border-border/60 bg-background-muted/40 flex items-center gap-1 rounded-border border p-1">
              <button
                type="button"
                onClick={() => {
                  setLayoutMode('list');
                }}
                className={`rounded-border px-2.5 py-1.5 transition-colors ${
                  layoutMode === 'list'
                    ? 'bg-foreground text-background shadow-xs'
                    : 'text-foreground-subtle hover:text-foreground'
                }`}
                aria-label="List View"
              >
                <HamburgerMenuIcon size={15} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setLayoutMode('grid');
                }}
                className={`rounded-border px-2.5 py-1.5 transition-colors ${
                  layoutMode === 'grid'
                    ? 'bg-foreground text-background shadow-xs'
                    : 'text-foreground-subtle hover:text-foreground'
                }`}
                aria-label="Grid View"
              >
                <MenuIcon size={15} />
              </button>
            </div>
          )}
        </div>

        {/* Main Content */}
        <AnimatePresence mode="wait">
          {hasItems ? (
            <motion.div
              key={layoutMode}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.2 }}
              className={
                layoutMode === 'list'
                  ? 'grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3'
                  : 'grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-6'
              }
            >
              {wishlistItems.map((item) => (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.18 } }}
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
            <EmptyWishlist />
          )}
        </AnimatePresence>
      </div>
    </main>
  );
}
