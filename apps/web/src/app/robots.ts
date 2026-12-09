import type { MetadataRoute } from 'next';

import { SITE_URL } from '@/lib/seo';

const DISALLOWED_PATHS = [
  '/account/',
  '/checkout/',
  '/api/',
  '/search',
  '/login',
  '/register',
  '/~offline',
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        // Allow major search & AI answer/citation crawlers for SEO and GEO visibility
        userAgent: [
          'Googlebot',
          'Google-Extended',
          'Bingbot',
          'GPTBot',
          'OAI-SearchBot',
          'ChatGPT-User',
          'ClaudeBot',
          'Claude-Web',
          'PerplexityBot',
          'Applebot',
          'Applebot-Extended',
        ],
        allow: '/',
        disallow: DISALLOWED_PATHS,
      },
      {
        // Block aggressive scraper bots that do not drive search/GEO traffic
        userAgent: [
          'Bytespider',
          'CCBot',
          'PetalBot',
          'SemrushBot',
          'AhrefsBot',
          'MJ12bot',
          'DotBot',
        ],
        disallow: ['/'],
      },
      {
        userAgent: '*',
        allow: '/',
        disallow: DISALLOWED_PATHS,
      },
      {
        userAgent: 'Googlebot-Image',
        allow: ['/', '/icons/', '/images/', '/favicon*'],
        disallow: ['/account/', '/checkout/', '/api/'],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: new URL(SITE_URL).host,
  };
}
