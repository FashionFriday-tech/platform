import Link from 'next/link';

import { ArrowLeft, ArrowRight, CheckCircle2, Clock } from 'lucide-react';

import { BUYING_GUIDES, type BuyingGuide } from '../data/guides';

interface GuideDetailProps {
  guide: BuyingGuide;
}

export function GuideDetail({ guide }: GuideDetailProps) {
  const otherGuides = BUYING_GUIDES.filter((item) => item.slug !== guide.slug).slice(0, 3);

  return (
    <article className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <nav
        aria-label="Breadcrumb"
        className="text-muted-foreground mb-8 flex flex-wrap items-center gap-2 text-xs font-medium"
      >
        <Link href="/" className="hover:text-foreground transition-colors">
          Home
        </Link>
        <span>/</span>
        <Link href="/guides" className="hover:text-foreground transition-colors">
          Buying Guides
        </Link>
        <span>/</span>
        <span className="text-foreground">{guide.shortTitle}</span>
      </nav>

      <header className="border-border border-b pb-8">
        <div className="text-muted-foreground mb-4 flex flex-wrap items-center gap-3 text-xs font-semibold tracking-widest uppercase">
          <span className="border-border text-foreground rounded-full border px-3 py-1">
            {guide.category}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" />
            {guide.readTime}
          </span>
          <span>Updated {guide.updatedAt}</span>
        </div>

        <h1 className="text-foreground text-3xl font-black tracking-tighter uppercase italic sm:text-5xl">
          {guide.title}
        </h1>
        <p className="text-muted-foreground mt-5 text-base leading-relaxed sm:text-lg">
          {guide.intro}
        </p>
      </header>

      <section className="border-border bg-muted/30 my-10 rounded-4xl border p-6 sm:p-8">
        <h2 className="text-foreground text-sm font-black tracking-widest uppercase italic">
          Key Takeaways
        </h2>
        <ul className="mt-4 space-y-3">
          {guide.keyTakeaways.map((point) => (
            <li
              key={point}
              className="text-foreground flex items-start gap-3 text-sm leading-relaxed sm:text-base"
            >
              <CheckCircle2 className="text-foreground mt-0.5 h-4 w-4 shrink-0" />
              <span>{point}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="space-y-10">
        {guide.sections.map((section) => (
          <section key={section.id} id={section.id} className="scroll-mt-24">
            <h2 className="text-foreground text-xl font-black tracking-tighter uppercase italic sm:text-2xl">
              {section.heading}
            </h2>
            <div className="mt-4 space-y-4">
              {section.paragraphs.map((paragraph) => (
                <p
                  key={paragraph}
                  className="text-muted-foreground text-sm leading-relaxed sm:text-base"
                >
                  {paragraph}
                </p>
              ))}
            </div>
            {section.bullets && section.bullets.length > 0 && (
              <ul className="text-muted-foreground mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed sm:text-base">
                {section.bullets.map((bullet) => (
                  <li key={bullet}>{bullet}</li>
                ))}
              </ul>
            )}
            {section.callout && (
              <div className="border-border bg-muted/20 mt-5 rounded-3xl border p-5">
                <p className="text-foreground text-xs font-bold tracking-widest uppercase">
                  {section.callout.title}
                </p>
                <p className="text-muted-foreground mt-1.5 text-sm">{section.callout.body}</p>
              </div>
            )}
          </section>
        ))}
      </div>

      {guide.faqs.length > 0 && (
        <section className="border-border mt-12 border-t pt-10">
          <h2 className="text-foreground text-xl font-black tracking-tighter uppercase italic sm:text-2xl">
            Frequently Asked Questions
          </h2>
          <div className="mt-6 space-y-4">
            {guide.faqs.map((faq) => (
              <div
                key={faq.question}
                className="border-border bg-background rounded-3xl border p-6"
              >
                <h3 className="text-foreground text-sm font-bold sm:text-base">{faq.question}</h3>
                <p className="text-muted-foreground mt-2 text-sm leading-relaxed">{faq.answer}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="border-border bg-muted/30 mt-12 rounded-4xl border p-6 sm:p-8">
        <h2 className="text-foreground text-lg font-black tracking-tighter uppercase italic">
          Shop & Explore Next
        </h2>
        <div className="mt-4 flex flex-wrap gap-3">
          {guide.relatedLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="border-border bg-background text-foreground hover:border-foreground inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-bold tracking-widest uppercase transition-colors"
            >
              <span>{link.label}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ))}
        </div>
      </section>

      <section className="border-border mt-12 border-t pt-10">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-foreground text-lg font-black tracking-tighter uppercase italic sm:text-xl">
            More Buying Guides
          </h2>
          <Link
            href="/guides"
            className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-xs font-bold tracking-widest uppercase transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Guides
          </Link>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {otherGuides.map((item) => (
            <Link
              key={item.slug}
              href={`/guides/${item.slug}`}
              className="border-border bg-background hover:border-foreground/40 hover:bg-muted/20 rounded-3xl border p-5 transition-colors"
            >
              <span className="text-muted-foreground text-[11px] font-semibold tracking-widest uppercase">
                {item.category}
              </span>
              <h3 className="text-foreground mt-2 text-base font-black tracking-tighter uppercase italic">
                {item.shortTitle}
              </h3>
              <p className="text-muted-foreground mt-1.5 text-xs">{item.readTime}</p>
            </Link>
          ))}
        </div>
      </section>
    </article>
  );
}
