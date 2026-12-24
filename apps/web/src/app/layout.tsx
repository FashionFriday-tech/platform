import type { Metadata, Viewport } from 'next';
import { Cairo, Geist, Geist_Mono, Hind } from 'next/font/google';

import { Toaster } from 'sonner';

import { GoogleAnalytics } from '@/components/analytics/GoogleAnalytics';
import { MicrosoftClarity } from '@/components/analytics/MicrosoftClarity';
import { AppErrorBoundary } from '@/components/error-boundary';
import { Header } from '@/components/layout/Header';
import { MaintenanceGuard } from '@/components/layout/MaintenanceGuard';
import { StoreInitializer } from '@/components/layout/StoreInitializer';
import ServiceWorkerRegister from '@/components/ServiceWorkerRegister';
import { ChristmasAudio } from '@/components/ui/christmas-audio';
import { ChristmasSnow } from '@/components/ui/christmas-snow';
import { SAME_AS_URLS } from '@/config/social';

import { SmoothScrollProvider } from './providers/smooth-scroll-provider';
import { ThemeProvider } from './providers/theme-provider';

import './globals.css';

const geistSans = Geist({
  subsets: ['latin'],
  variable: '--font-geist-sans',
  display: 'swap',
});

const geistMono = Geist_Mono({
  subsets: ['latin'],
  variable: '--font-geist-mono',
  display: 'swap',
  preload: false,
});

const cairo = Cairo({
  subsets: ['arabic', 'latin'],
  weight: ['800', '900'],
  variable: '--font-cairo',
  display: 'swap',
  preload: false,
});

const hind = Hind({
  subsets: ['devanagari', 'latin'],
  weight: ['700'],
  variable: '--font-hind',
  display: 'swap',
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL('https://www.fashionfriday.in'),
  title: {
    default: 'Fashion Friday | Streetwear, Sneakers & Watches India',
    template: '%s | Fashion Friday',
  },
  description:
    'Shop India’s hottest streetwear, hype sneakers, oversized fits, statement watches & clogs at Fashion Friday. Cop the drop.',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  keywords: [
    'Fashion Friday',
    'Fashion Friday India',
    'Streetwear India',
    'Buy Sneakers Online India',
    'Trending Sneakers',
    'Oversized T-Shirts',
    'Streetwear Hoodies',
    'Clogs and Slides',
    'Hype Shoes India',
    'Urban Fashion Store',
    'Men Streetwear Online',
    'Women Streetwear Online',
    'Cash On Delivery Clothing India',
    'Sneaker Drops India',
  ],
  authors: [{ name: 'Fashion Friday' }],
  creator: 'Fashion Friday',
  publisher: 'Fashion Friday',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: 'https://www.fashionfriday.in',
    siteName: 'Fashion Friday',
    title: 'Fashion Friday | Streetwear, Sneakers & Watches India',
    description:
      'Shop India’s hottest streetwear, hype sneakers, oversized fits, statement watches & clogs at Fashion Friday. Cop the drop.',
    images: [
      {
        url: '/bg-hero.png',
        width: 1200,
        height: 630,
        alt: 'Fashion Friday — Streetwear, Sneakers & Watches India',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Fashion Friday | Streetwear, Sneakers & Watches India',
    description:
      'Shop India’s hottest streetwear, hype sneakers, oversized fits, statement watches & clogs at Fashion Friday. Cop the drop.',
    images: ['/bg-hero.png'],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Fashion Friday',
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '48x48 32x32 16x16', type: 'image/x-icon' },
      { url: '/favicon-48x48.png', sizes: '48x48', type: 'image/png' },
      { url: '/favicon-96x96.png', sizes: '96x96', type: 'image/png' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    shortcut: ['/favicon.ico'],
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
      { url: '/apple-touch-icon-precomposed.png', sizes: '180x180', type: 'image/png' },
    ],
  },
  other: {
    'p:domain_verify': 'cbca4fff740cc23937f8cc9aae2bb180',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#000000',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" translate="no" className="dark notranslate" suppressHydrationWarning>
      <head>
        {/* Dynamic theme & status bar color initialization for iOS Safari & PWAs */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('theme');var d=t!=='light';var c=d?'#000000':'#ffffff';var r=document.documentElement;r.classList.toggle('dark',d);r.style.backgroundColor=c;r.style.colorScheme=d?'dark':'light';var m=document.querySelector('meta[name="theme-color"]');if(m){m.setAttribute('content',c);}else{var n=document.createElement('meta');n.setAttribute('name','theme-color');n.setAttribute('content',c);document.head.appendChild(n);}}catch(e){}})()`,
          }}
        />

        {/* Preconnect to API origin to avoid DNS/TLS handshake delay on initial requests */}
        <link rel="preconnect" href="https://api.fashionfriday.in" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://api.fashionfriday.in" />

        {/* Google Search Favicon Standards (multiples of 48px square + ICO) */}
        <link rel="icon" href="/favicon.ico" sizes="48x48 32x32 16x16" />
        <link rel="icon" type="image/png" sizes="48x48" href="/favicon-48x48.png" />
        <link rel="icon" type="image/png" sizes="96x96" href="/favicon-96x96.png" />
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
        <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
        <link rel="shortcut icon" href="/favicon.ico" />
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
        <link rel="apple-touch-icon-precomposed" href="/apple-touch-icon-precomposed.png" />

        {/* Structured Data (JSON-LD) for Google Brand Knowledge Graph & Logo */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@graph': [
                {
                  '@type': ['Organization', 'OnlineStore'],
                  '@id': 'https://www.fashionfriday.in/#organization',
                  name: 'Fashion Friday',
                  url: 'https://www.fashionfriday.in',
                  description:
                    'Indian online streetwear, hype sneakers, oversized apparel, watches, and luxury clogs store with pan-India Cash on Delivery (COD), express dispatch, and 7-day returns.',
                  areaServed: {
                    '@type': 'Country',
                    name: 'India',
                  },
                  paymentAccepted: [
                    'Cash on Delivery',
                    'UPI',
                    'Credit Card',
                    'Debit Card',
                    'Net Banking',
                  ],
                  currenciesAccepted: 'INR',
                  email: 'support@fashionfriday.in',
                  address: {
                    '@type': 'PostalAddress',
                    streetAddress: 'Forza Mall, Chembra Road, Near Tirur Bus Stand',
                    addressLocality: 'Tirur',
                    addressRegion: 'Kerala',
                    postalCode: '676101',
                    addressCountry: 'IN',
                  },
                  contactPoint: {
                    '@type': 'ContactPoint',
                    telephone: '+91-7558969093',
                    contactType: 'customer service',
                    areaServed: 'IN',
                    availableLanguage: ['English', 'Hindi'],
                  },
                  hasMerchantReturnPolicy: {
                    '@type': 'MerchantReturnPolicy',
                    applicableCountry: 'IN',
                    returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
                    merchantReturnDays: 7,
                    returnMethod: 'https://schema.org/ReturnByMail',
                    returnFees: 'https://schema.org/FreeReturn',
                  },
                  logo: {
                    '@type': 'ImageObject',
                    '@id': 'https://www.fashionfriday.in/#logo',
                    url: 'https://www.fashionfriday.in/favicon-96x96.png',
                    contentUrl: 'https://www.fashionfriday.in/favicon-96x96.png',
                    caption: 'Fashion Friday Logo',
                    width: '96',
                    height: '96',
                  },
                  image: 'https://www.fashionfriday.in/images/logos/ff-app-icon.png',
                  sameAs: SAME_AS_URLS,
                },
                {
                  '@type': 'WebSite',
                  '@id': 'https://www.fashionfriday.in/#website',
                  url: 'https://www.fashionfriday.in',
                  name: 'Fashion Friday',
                  alternateName: ['Fashion Friday India', 'fashionfriday.in'],
                  publisher: {
                    '@id': 'https://www.fashionfriday.in/#organization',
                  },
                  potentialAction: {
                    '@type': 'SearchAction',
                    target: {
                      '@type': 'EntryPoint',
                      urlTemplate:
                        'https://www.fashionfriday.in/products?search={search_term_string}',
                    },
                    'query-input': 'required name=search_term_string',
                  },
                },
              ],
            }),
          }}
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${cairo.variable} ${hind.variable} bg-background text-foreground min-h-screen font-sans antialiased`}
        suppressHydrationWarning
      >
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
          <SmoothScrollProvider>
            <GoogleAnalytics />
            <MicrosoftClarity />
            <StoreInitializer />
            <ServiceWorkerRegister />
            <ChristmasSnow />
            <ChristmasAudio />
            <MaintenanceGuard>
              <Header />
              <AppErrorBoundary name="root-content">{children}</AppErrorBoundary>
            </MaintenanceGuard>
            <Toaster
              position="bottom-center"
              closeButton
              toastOptions={{
                style: {
                  background: '#0a0a0a',
                  color: '#ffffff',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  borderRadius: '1rem',
                  boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5)',
                },
                classNames: {
                  toast: '!bg-[#0a0a0a] !text-white !border !border-white/15 !rounded-2xl !p-4',
                  title: '!text-white !font-bold',
                  description: '!text-white/70',
                  actionButton: '!bg-white !text-black !font-bold',
                  cancelButton: '!bg-white/10 !text-white',
                  success: '!border-l-4 !border-l-emerald-500 [&_[data-icon]]:!text-emerald-400',
                  error: '!border-l-4 !border-l-red-500 [&_[data-icon]]:!text-red-400',
                  warning: '!border-l-4 !border-l-amber-500 [&_[data-icon]]:!text-amber-400',
                  info: '!border-l-4 !border-l-blue-500 [&_[data-icon]]:!text-blue-400',
                },
              }}
            />
          </SmoothScrollProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
