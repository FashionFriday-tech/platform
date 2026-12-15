import React from 'react';
import type { Metadata } from 'next';

import { QualityGuidePage } from '@/features/help';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Materials & Care Guide',
  description:
    'Explore Fashion Friday’s product care tips, packaging standards, and pre-dispatch inspection across footwear, streetwear, and watches.',
  path: '/help/quality-guide',
});

export default function Page() {
  return <QualityGuidePage />;
}
