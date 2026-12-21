/**
 * Who may use the newsroom admin (/admin). Signing in to the Supabase project is not enough: anyone can create an
 * account there if sign-up is on, so the email must also be on this list.
 *
 * NEWSROOM_EDITOR_EMAILS (server-only): comma-separated emails. When it is unset or empty, NOBODY can edit: the admin
 * fails closed rather than open.
 */
export function newsroomEditorEmails(env: Record<string, string | undefined> = process.env): Set<string> {
  return new Set(
    (env.NEWSROOM_EDITOR_EMAILS ?? '')
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
  );
}

export function isNewsroomEditor(email: string | null | undefined, env?: Record<string, string | undefined>): boolean {
  if (!email) return false;
  return newsroomEditorEmails(env).has(email.trim().toLowerCase());
}

const IMAGE_TYPES: Array<{ type: string; ext: string; test: (b: Uint8Array) => boolean }> = [
  { type: 'image/jpeg', ext: 'jpg', test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { type: 'image/png', ext: 'png', test: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  { type: 'image/gif', ext: 'gif', test: (b) => b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38 },
  {
    type: 'image/webp',
    ext: 'webp',
    test: (b) => b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50,
  },
];

/**
 * The image type from the file's first bytes, ignoring the name and the type the browser claims. HTML, SVG and
 * anything else answer null, so they are never stored in the public bucket.
 */
export function sniffImage(bytes: Uint8Array): { type: string; ext: string } | null {
  if (bytes.length < 12) return null;
  const hit = IMAGE_TYPES.find((t) => t.test(bytes));
  return hit ? { type: hit.type, ext: hit.ext } : null;
}
