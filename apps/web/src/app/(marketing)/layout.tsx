import type { Metadata } from 'next';

import '@/app/globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Help & Policies | Fashion Friday',
    template: '%s | Fashion Friday',
  },
  description:
    'Fashion Friday help center, shipping policy, 7-day returns, COD payments, size guide, and customer support across India.',
  openGraph: {
    siteName: 'Fashion Friday',
    type: 'website',
    locale: 'en_IN',
  },
};

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return <main>{children}</main>;
}
