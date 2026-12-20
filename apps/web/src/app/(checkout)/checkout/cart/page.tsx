import React from 'react';
import type { Metadata } from 'next';

import { CartStep } from '@/features/checkout';

export const metadata: Metadata = {
  title: 'Shopping Bag',
  description: 'Review items in your shopping bag and proceed to checkout on Fashion Friday.',
};

export default function CartPage() {
  return <CartStep />;
}
