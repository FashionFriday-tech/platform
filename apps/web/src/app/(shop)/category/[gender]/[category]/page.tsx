import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { SeoContentBlock } from '@/components/seo/seo-content-block';
import { CategoryPage } from '@/features/categories';
import { buildBreadcrumbJsonLd, buildCollectionJsonLd, buildPageMetadata } from '@/lib/seo';

interface Props {
  params: Promise<{ gender: string; category: string }>;
}

export const dynamicParams = true;

function formatLabel(slug: string) {
  return decodeURIComponent(slug)
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export function generateStaticParams() {
  const categories = ['watches', 'clothing', 'accessories', 'sneakers', 'slippers'];
  const genders = ['men', 'women'];
  const params = [];
  for (const gender of genders) {
    for (const category of categories) {
      params.push({ gender, category });
    }
  }
  return params;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { gender, category } = await params;
  const genderLabel = formatLabel(gender);
  const categoryLabel = formatLabel(category);

  return buildPageMetadata({
    title: `${genderLabel}'s ${categoryLabel} Online India`,
    description: `Shop ${genderLabel.toLowerCase()}'s ${categoryLabel.toLowerCase()} at Fashion Friday. Pan-India Cash on Delivery (COD), express dispatch & 7-day hassle-free returns.`,
    path: `/category/${gender}/${category}`,
    keywords: [
      `${genderLabel} ${categoryLabel} India`,
      `Buy ${genderLabel} ${categoryLabel} online`,
      'Fashion Friday',
    ],
  });
}

export default async function Page({ params }: Props) {
  const { gender, category } = await params;

  if (gender !== 'men' && gender !== 'women') {
    return notFound();
  }

  const genderLabel = formatLabel(gender);
  const categoryLabel = formatLabel(category);

  const collectionJsonLd = buildCollectionJsonLd({
    name: `${genderLabel}'s ${categoryLabel}`,
    description: `Shop ${genderLabel.toLowerCase()}'s ${categoryLabel.toLowerCase()} at Fashion Friday.`,
    path: `/category/${gender}/${category}`,
  });

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: genderLabel, path: `/category/${gender}` },
    { name: categoryLabel, path: `/category/${gender}/${category}` },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <h1 className="sr-only">
        {genderLabel}&apos;s {categoryLabel}
      </h1>
      <CategoryPage gender={gender} category={category} />
      <SeoContentBlock topic={category} displayName={`${genderLabel}'s ${categoryLabel}`} />
    </>
  );
}
