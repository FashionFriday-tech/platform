import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { ArrowUpRightIcon } from '@ff/ui';

import { GenderLanding } from '@/features/categories';

// Production standard: 24h ISR cache, invalidated on-demand when categories/campaigns change
export const revalidate = 86400;
export const dynamicParams = true;

export function generateStaticParams() {
  return [{ gender: 'men' }, { gender: 'women' }, { gender: 'kids' }];
}

interface Props {
  params: Promise<{ gender: string }>;
}

export default async function StoreLandingPage({ params }: Props) {
  const { gender } = await params;

  if (gender !== 'men' && gender !== 'women' && gender !== 'kids') {
    return notFound();
  }

  if (gender === 'kids') {
    return (
      <main className="bg-background text-foreground flex min-h-[calc(100dvh-5rem)] items-center justify-center px-4 py-16 lg:mt-20">
        <div className="mx-auto grid w-full max-w-4xl grid-cols-1 items-center gap-8 md:grid-cols-2">
          <div className="relative aspect-[3/4] w-full overflow-hidden border border-black/15 bg-zinc-900 dark:border-white/15">
            <Image
              src="/images/categories/kids.jpg"
              alt="Kids' Collection"
              fill
              sizes="(max-width: 768px) 100vw, 448px"
              className="object-cover object-top"
              priority
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
            <span className="absolute top-4 left-4 -skew-x-[12deg] bg-[#FF0000] px-3 py-1 text-[10px] font-black tracking-[0.2em] text-white uppercase">
              <span className="inline-block skew-x-[12deg]">Dropping Soon</span>
            </span>
          </div>

          <div className="flex flex-col items-start text-left">
            <span className="text-brand mb-2 text-xs font-black tracking-[0.25em] uppercase">
              Kids&apos; Collection
            </span>
            <h1 className="text-4xl font-black tracking-tighter uppercase italic sm:text-5xl">
              Coming Soon
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed font-medium text-zinc-600 dark:text-zinc-400">
              We&apos;re curating our upcoming Kids&apos; drop. Check back soon or explore our
              Men&apos;s and Women&apos;s collections in the meantime.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href="/category/men"
                className="group inline-flex -skew-x-[12deg] items-stretch overflow-hidden border border-zinc-800 bg-black shadow-lg transition-all hover:border-zinc-600 active:scale-95 dark:border-zinc-300 dark:bg-white"
              >
                <span className="flex skew-x-[12deg] items-center px-5 py-2.5 text-xs font-black tracking-widest text-white uppercase dark:text-black">
                  Shop Men
                </span>
                <span className="flex shrink-0 items-center justify-center self-stretch bg-white px-3.5 text-black dark:bg-black dark:text-white">
                  <span className="skew-x-[12deg]">
                    <ArrowUpRightIcon className="h-4 w-4" />
                  </span>
                </span>
              </Link>

              <Link
                href="/category/women"
                className="inline-flex -skew-x-[12deg] items-center border border-black/30 px-5 py-2.5 text-xs font-black tracking-widest uppercase transition-colors hover:border-black active:scale-95 dark:border-white/30 dark:hover:border-white"
              >
                <span className="skew-x-[12deg]">Shop Women</span>
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:3002';

  let initialCategories = [];
  let initialCampaigns = [];

  try {
    const [categoriesRes, campaignsRes] = await Promise.all([
      fetch(`${API_URL}/categories`, {
        next: { tags: ['home-categories'], revalidate: 86400 },
      }),
      fetch(`${API_URL}/campaigns`, {
        next: { tags: ['home-campaigns'], revalidate: 3600 },
      }),
    ]);

    if (categoriesRes.ok) {
      initialCategories = await categoriesRes.json();
    }
    if (campaignsRes.ok) {
      initialCampaigns = await campaignsRes.json();
    }
  } catch (err) {
    console.error('Failed to fetch initial category data on server:', err);
  }

  return (
    <GenderLanding initialCategories={initialCategories} initialCampaigns={initialCampaigns} />
  );
}
