import { type ReactNode } from 'react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: {
    default: 'Shop Streetwear, Sneakers & Accessories Online',
    template: '%s | Fashion Friday',
  },
  description:
    'Discover hype sneakers, streetwear, watches, and clogs at Fashion Friday. Pan-India Cash on Delivery (COD), express dispatch, and 7-day returns.',
};

export default function ShopLayout({ children }: { children: ReactNode }) {
  return <main>{children}</main>;
}
