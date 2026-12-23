import { PromoDetailsFeature } from '@/features/promos/components/PromoDetailsFeature';

export default async function PromoDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PromoDetailsFeature promoId={id} />;
}
