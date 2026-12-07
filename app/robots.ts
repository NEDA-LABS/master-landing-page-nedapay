import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/site';

/**
 * robots.txt. Before this the site served none, so visitors only saw Cloudflare's managed comment block, with no
 * rules and no sitemap line (Dec 2026 SEO review). Cloudflare still adds its content-signal comments above this.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/admin'] },
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
