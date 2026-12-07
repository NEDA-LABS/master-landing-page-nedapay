import type { MetadataRoute } from 'next';
import { createClient } from '@supabase/supabase-js';
import { supabaseConfigured } from '@/lib/supabase/server';
import { siteUrl } from '@/lib/site';

// Rebuilt at most once an hour, so a newly published article shows up without a deploy.
export const revalidate = 3600;

type SitemapArticle = { slug: string; published_at: string | null; created_at: string; updated_at: string };

/**
 * Published articles for the sitemap. A plain anon client, not lib/supabase/server's cookie-based one: the sitemap
 * needs no visitor session, and reading cookies would make Next render it on every request instead of hourly.
 * Same rule as the public pages (published only, anon key + RLS). Never throws.
 */
async function publishedArticles(): Promise<SitemapArticle[]> {
  if (!supabaseConfigured()) return [];
  try {
    const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await supabase
      .from('articles')
      .select('slug, published_at, created_at, updated_at')
      .eq('published', true)
      .order('updated_at', { ascending: false });
    if (error) return [];
    return (data as SitemapArticle[]) ?? [];
  } catch {
    return [];
  }
}

/**
 * sitemap.xml: the public pages plus every published article, so search engines get the full list (Dec 2026 SEO
 * review: the site had none). If the articles cannot be read, the fixed pages are still listed.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const articles = await publishedArticles();
  const newest = articles[0] ? new Date(articles[0].updated_at) : undefined;

  const pages: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, changeFrequency: 'weekly', priority: 1 },
    { url: `${siteUrl}/articles`, lastModified: newest, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${siteUrl}/terms-of-service`, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${siteUrl}/privacy-policy`, changeFrequency: 'yearly', priority: 0.3 },
  ];

  return [
    ...pages,
    ...articles.map((a) => ({
      url: `${siteUrl}/articles/${encodeURIComponent(a.slug)}`,
      lastModified: new Date(a.updated_at || a.published_at || a.created_at),
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    })),
  ];
}
