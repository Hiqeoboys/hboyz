import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';

// Grup bernama menggantikan aturan `*`, jadi semua bot ditulis dalam satu grup.
const CRAWLERS = [
  '*',
  'Googlebot',
  'Bingbot',
  'Applebot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'GPTBot',
  'PerplexityBot',
  'Claude-SearchBot',
  'ClaudeBot',
  'CCBot',
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: CRAWLERS,
      allow: '/',
      disallow: ['/admin', '/api/', '/auth/', '/download/', '/monitoring'],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
