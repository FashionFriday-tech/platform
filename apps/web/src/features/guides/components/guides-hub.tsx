import Link from 'next/link';

import { ArrowRight, BookOpen, Clock } from 'lucide-react';

import { BUYING_GUIDES } from '../data/guides';

export function GuidesHub() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <nav
        aria-label="Breadcrumb"
        className="text-muted-foreground mb-8 flex items-center gap-2 text-xs font-medium"
      >
        <Link href="/" className="hover:text-foreground transition-colors">
          Home
        </Link>
        <span>/</span>
        <span className="text-foreground">Buying Guides</span>
      </nav>

      <header className="border-border mb-12 border-b pb-10">
        <div className="border-border bg-muted/40 text-foreground mb-4 inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold tracking-widest uppercase">
          <BookOpen className="h-3.5 w-3.5" />
          Editorial Guides
        </div>
        <h1 className="text-foreground text-3xl font-black tracking-tighter uppercase italic sm:text-5xl">
          Buying Guides
        </h1>
        <p className="text-muted-foreground mt-4 max-w-2xl text-base leading-relaxed sm:text-lg">
          Sizing, fabric weight, material construction, and daily care tips—built to help you pick
          the right sneakers, streetwear, watches, and slides from Fashion Friday.
        </p>
      </header>

      <div className="grid gap-6 md:grid-cols-2">
        {BUYING_GUIDES.map((guide) => (
          <Link
            key={guide.slug}
            href={`/guides/${guide.slug}`}
            className="group border-border bg-background hover:border-foreground/40 hover:bg-muted/20 flex flex-col justify-between rounded-4xl border p-7 transition-all sm:p-8"
          >
            <div>
              <div className="text-muted-foreground mb-4 flex items-center justify-between gap-3 text-xs font-semibold tracking-widest uppercase">
                <span className="border-border text-foreground rounded-full border px-3 py-1">
                  {guide.category}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" />
                  {guide.readTime}
                </span>
              </div>

              <h2 className="text-foreground group-hover:text-foreground/80 text-xl font-black tracking-tighter uppercase italic transition-colors sm:text-2xl">
                {guide.title}
              </h2>
              <p className="text-muted-foreground mt-3 text-sm leading-relaxed sm:text-base">
                {guide.description}
              </p>
            </div>

            <div className="text-foreground mt-6 flex items-center gap-2 text-xs font-bold tracking-widest uppercase">
              <span>Read Guide</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </div>
          </Link>
        ))}
      </div>

      <section className="border-border bg-muted/30 mt-14 rounded-4xl border p-7 sm:p-10">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-foreground text-xl font-black tracking-tighter uppercase italic sm:text-2xl">
              Need Sizing Charts or Policy Details?
            </h2>
            <p className="text-muted-foreground mt-2 max-w-xl text-sm sm:text-base">
              Check UK/EU/CM conversion charts, fabric quality standards, or pan-India shipping and
              return rules.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/help/size-guide"
              className="border-border bg-background text-foreground hover:border-foreground rounded-full border px-5 py-2.5 text-xs font-bold tracking-widest uppercase transition-colors"
            >
              Size Guide
            </Link>
            <Link
              href="/help/quality-guide"
              className="border-border bg-background text-foreground hover:border-foreground rounded-full border px-5 py-2.5 text-xs font-bold tracking-widest uppercase transition-colors"
            >
              Quality Guide
            </Link>
            <Link
              href="/products"
              className="bg-foreground text-background rounded-full px-5 py-2.5 text-xs font-bold tracking-widest uppercase transition-opacity hover:opacity-90"
            >
              Shop Catalogue
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
