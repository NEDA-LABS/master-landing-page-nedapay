import { createClient, supabaseConfigured } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { isNewsroomEditor } from '@/lib/newsroomEditors';

export type Article = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  cover_image: string | null;
  body: string;
  author: string | null;
  tags: string[];
  published: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

/** Published articles, newest first — for the public site. Never throws. */
export async function getPublishedArticles(limit?: number): Promise<Article[]> {
  if (!supabaseConfigured()) return [];
  try {
    const supabase = await createClient();
    let query = supabase
      .from('articles')
      .select('*')
      .eq('published', true)
      .order('published_at', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false });
    if (limit) query = query.limit(limit);
    const { data, error } = await query;
    if (error) return [];
    return (data as Article[]) ?? [];
  } catch {
    return [];
  }
}

/** A single published article by slug (or null). Never throws. */
export async function getArticleBySlug(slug: string): Promise<Article | null> {
  if (!supabaseConfigured()) return null;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('articles')
      .select('*')
      .eq('slug', slug)
      .eq('published', true)
      .maybeSingle();
    if (error) return null;
    return (data as Article) ?? null;
  } catch {
    return null;
  }
}

/**
 * Drafts are read on the server with the service-role key, and only after checking the signed-in user is an editor.
 * The database no longer lets every signed-in account read drafts directly (supabase/schema.sql).
 */
async function editorReadClient() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!isNewsroomEditor(user?.email)) throw new Error('Not allowed');
  return createAdminClient();
}

/** ALL articles incl. drafts — admin only (RLS requires an authed session). */
export async function getAllArticlesForAdmin(): Promise<Article[]> {
  if (!supabaseConfigured()) return [];
  const supabase = await editorReadClient();
  const { data, error } = await supabase
    .from('articles')
    .select('*')
    .order('updated_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data as Article[]) ?? [];
}

/** One article by id — admin edit view. */
export async function getArticleById(id: string): Promise<Article | null> {
  if (!supabaseConfigured()) return null;
  const supabase = await editorReadClient();
  const { data, error } = await supabase
    .from('articles')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as Article) ?? null;
}

/** URL-safe slug from a title. */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

/** Estimated read time in minutes from the markdown body (~220 wpm). */
export function readingTime(body: string): number {
  const words = (body || '')
    .replace(/```[\s\S]*?```/g, ' ') // drop code blocks
    .replace(/[#>*_`~\-!\[\]()]/g, ' ') // strip common markdown chars
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

export function formatDate(iso: string | null): string {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}
