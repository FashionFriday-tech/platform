import React from 'react';
import Link from 'next/link';

import { buildFaqJsonLd } from '@/lib/seo';

interface SeoFaqItem {
  question: string;
  answer: string;
}

interface SeoCopyEntry {
  heading: string;
  paragraphs: string[];
  faqs: SeoFaqItem[];
  links: { label: string; href: string }[];
}

const SEO_CONTENT_MAP: Record<string, SeoCopyEntry> = {
  sneakers: {
    heading: 'Buy Trending Sneakers Online in India — Fashion Friday',
    paragraphs: [
      'Explore curated sneakers at Fashion Friday with COD on eligible items, free prepaid shipping, 24–48h dispatch, and 2–7 working day delivery across India.',
      'Every pair undergoes multi-point quality inspection before dispatch. Check your UK/EU/US fit in our Size Guide before ordering, and enjoy 7-day returns for damaged or wrong items with an uncut 360° unboxing video.',
    ],
    faqs: [
      {
        question: 'Is Cash on Delivery (COD) available on sneakers in India?',
        answer:
          'Yes, pan-India Cash on Delivery (COD) is available with a nominal advance shipping fee, while prepaid orders via UPI, cards, and netbanking receive free shipping.',
      },
      {
        question: 'How long does sneaker delivery take across India?',
        answer:
          'Orders are dispatched within 24–48 hours and delivered in 2–7 working days across India depending on your location and local courier serviceability.',
      },
      {
        question: 'What is the return policy for sneakers?',
        answer:
          'Returns are accepted within 7 days of delivery for damaged items or wrong products sent from our side, supported by a continuous, uncut 360° unboxing video via WhatsApp.',
      },
    ],
    links: [
      { label: 'Sneaker Size Guide', href: '/help/size-guide' },
      { label: 'Shipping Policy', href: '/help/shipping' },
      { label: 'Return & Exchange Policy', href: '/help/returns' },
      { label: 'Shop Men', href: '/category/men' },
    ],
  },
  clothing: {
    heading: 'Oversized Streetwear & Apparel Online India',
    paragraphs: [
      'Shop heavyweight oversized t-shirts, streetwear hoodies, cargos, and urban apparel curated for Indian weather and street style at Fashion Friday.',
      'We ship across India in 2–7 working days after 24–48h dispatch, with free shipping on prepaid orders and COD on eligible items.',
    ],
    faqs: [
      {
        question: 'How do I choose the right size for oversized streetwear?',
        answer:
          'Our oversized silhouettes are cut for a relaxed drop-shoulder fit. Check exact chest and length measurements in the Fashion Friday Size Guide before ordering.',
      },
      {
        question: 'Are exchanges available for streetwear apparel?',
        answer:
          'Exchanges are available on select products within 7 days of delivery, with the customer bearing full two-way return and resend shipping costs.',
      },
    ],
    links: [
      { label: 'Apparel Size Guide', href: '/help/size-guide' },
      { label: 'Quality & GSM Guide', href: '/help/quality-guide' },
      { label: 'Return Policy', href: '/help/returns' },
      { label: 'New Arrivals', href: '/new-arrivals' },
    ],
  },
  watches: {
    heading: 'Buy Trending Watches Online India — Fashion Friday',
    paragraphs: [
      'Discover statement digital, analog, and sport watches at Fashion Friday. Every watch is inspected and securely packed before dispatch.',
      'Enjoy free shipping on prepaid orders, COD on eligible items, 24–48h dispatch, and 2–7 working day delivery.',
    ],
    faqs: [
      {
        question: 'Do watches ship safely across India?',
        answer:
          'Yes, every watch is packed in protective cushioning and dispatched within 24–48 hours for 2–7 working day delivery across India.',
      },
      {
        question: 'What if I receive a damaged or wrong watch?',
        answer:
          'Contact us on WhatsApp (+91 75589 69093) within 7 days with a continuous, uncut 360° unboxing video starting from the sealed package.',
      },
    ],
    links: [
      { label: 'Quality Guide', href: '/help/quality-guide' },
      { label: 'Payments & COD', href: '/help/payments' },
      { label: 'All Accessories', href: '/categories/accessories' },
    ],
  },
  slippers: {
    heading: 'Clogs, Slides & Everyday Footwear India',
    paragraphs: [
      'Shop lightweight clogs, cushioned slides, and everyday street footwear at Fashion Friday with 24–48h dispatch and pan-India delivery in 2–7 working days.',
      'Prepaid orders ship free across India, and Cash on Delivery (COD) is available nationwide.',
    ],
    faqs: [
      {
        question: 'How do clogs and slides fit?',
        answer:
          'Refer to our UK/EU/CM Size Guide for exact foot-length measurements before placing your order.',
      },
    ],
    links: [
      { label: 'Footwear Size Guide', href: '/help/size-guide' },
      { label: 'Shop Sneakers', href: '/snkrs' },
      { label: 'Shipping Info', href: '/help/shipping' },
    ],
  },
  accessories: {
    heading: 'Streetwear Accessories, Eyewear & Essentials India',
    paragraphs: [
      'Complete your rotation with curated eyewear, caps, bags, and everyday essentials from Fashion Friday. 24–48h dispatch and 2–7 working day delivery across India with free prepaid shipping.',
    ],
    faqs: [
      {
        question: 'Are accessories eligible for Cash on Delivery?',
        answer:
          'Yes, COD is available across India with an advance shipping fee, and prepaid orders receive free shipping.',
      },
    ],
    links: [
      { label: 'Shop Watches', href: '/categories/watches' },
      { label: 'Shop Collections', href: '/collections' },
      { label: 'FAQ', href: '/help/faq' },
    ],
  },
};

function getSeoContent(topic: string, displayName: string): SeoCopyEntry {
  const key = topic.toLowerCase();
  if (SEO_CONTENT_MAP[key]) {
    return SEO_CONTENT_MAP[key];
  }

  return {
    heading: `Shop ${displayName} Online in India — Fashion Friday`,
    paragraphs: [
      `Explore ${displayName} at Fashion Friday — India’s destination for hype sneakers, oversized streetwear, watches, clogs, and urban accessories.`,
      'Enjoy free shipping on prepaid orders, COD on eligible items (₹200 non-refundable fee), 2–7 working day delivery after 24–48h dispatch, and 7-day returns for damaged or wrong items with an uncut 360° unboxing video (T&C apply).',
    ],
    faqs: [
      {
        question: `Does Fashion Friday deliver ${displayName} across India?`,
        answer:
          'Yes, we ship pan-India within 2–7 working days after 24–48h dispatch. Prepaid orders get free shipping, and Cash on Delivery (COD) is available on eligible items.',
      },
      {
        question: 'How do returns and exchanges work?',
        answer:
          'Returns are accepted within 7 days for damaged or wrong items sent from our side (with a continuous, uncut 360° unboxing video via WhatsApp). Select-product exchanges are available with customer-paid two-way shipping.',
      },
    ],
    links: [
      { label: 'All Products', href: '/products' },
      { label: 'Size Guide', href: '/help/size-guide' },
      { label: 'Shipping Policy', href: '/help/shipping' },
      { label: 'Return Policy', href: '/help/returns' },
    ],
  };
}

export function SeoContentBlock({ topic, displayName }: { topic: string; displayName: string }) {
  const entry = getSeoContent(topic, displayName);
  const faqJsonLd = buildFaqJsonLd(entry.faqs);

  return (
    <section
      aria-label={`${displayName} Guide & FAQs`}
      className="border-border/20 bg-background mx-auto mt-12 w-full max-w-7xl border-t px-4 py-12 md:px-8"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <div className="grid gap-10 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-6">
          <h2 className="text-foreground text-lg font-bold tracking-tight md:text-xl">
            {entry.heading}
          </h2>
          {entry.paragraphs.map((p, idx) => (
            <p key={idx} className="text-muted-foreground text-sm leading-relaxed">
              {p}
            </p>
          ))}
          <div className="flex flex-wrap gap-2 pt-2">
            {entry.links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="border-border/40 text-foreground hover:border-foreground/60 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>

        <div className="space-y-3 lg:col-span-6">
          <h3 className="text-foreground text-sm font-semibold tracking-wider uppercase">
            Frequently Asked Questions
          </h3>
          <div className="divide-border/20 divide-y">
            {entry.faqs.map((faq) => (
              <details key={faq.question} className="group py-3">
                <summary className="text-foreground cursor-pointer list-none text-sm font-medium">
                  {faq.question}
                </summary>
                <p className="text-muted-foreground mt-2 text-sm leading-relaxed">{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
