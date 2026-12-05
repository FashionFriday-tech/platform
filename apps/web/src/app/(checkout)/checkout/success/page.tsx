import React, { Suspense } from 'react';
import type { Metadata } from 'next';

import { SuccessStep } from '@/features/checkout';

export const metadata: Metadata = {
  title: 'Order Confirmed',
  description: 'Your Fashion Friday order has been confirmed.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function CheckoutSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-background flex min-h-screen items-center justify-center">
          <div className="border-foreground h-8 w-8 animate-spin rounded-full border-2 border-t-transparent" />
        </div>
      }
    >
      <SuccessStep />
    </Suspense>
  );
}
