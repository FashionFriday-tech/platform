import { type Metadata } from 'next';

import { BrandDetailsFeature } from '../../../features/brands';

export const metadata: Metadata = {
  title: 'Brand Details | Fashion Friday Admin',
  description: 'View and manage products under this brand',
};

export default async function BrandDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden p-3 sm:p-4 md:p-6">
      <BrandDetailsFeature slug={slug} />
    </div>
  );
}
