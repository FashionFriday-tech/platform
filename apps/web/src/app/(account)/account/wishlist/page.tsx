import React from 'react';
import type { Metadata } from 'next';

import { WishlistPage } from '@/features/wishlist';

export const metadata: Metadata = {
  title: 'Wishlist',
  description: 'View and manage your saved wishlist items on Fashion Friday.',
};

export default function Page() {
  return <WishlistPage />;
}
