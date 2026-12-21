import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { isNewsroomEditor } from '@/lib/newsroomEditors';

/**
 * Refreshes the Supabase auth session on every request and guards the /admin area: only a signed-in user whose email
 * is on NEWSROOM_EDITOR_EMAILS gets in; everyone else is sent to /admin/login. Without Supabase settings the admin is
 * closed (it used to be skipped, leaving the pages unguarded).
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  const path = request.nextUrl.pathname;
  const isAdmin = path === '/admin' || path.startsWith('/admin/');

  // If Supabase isn't configured, the public site still works but the admin is closed.
  if (!url || !anon) {
    return isAdmin ? new NextResponse('Not found', { status: 404 }) : response;
  }

  const supabase = createServerClient(url, anon, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isLogin = path === '/admin/login';
  const editor = isNewsroomEditor(user?.email);

  if (isAdmin && !isLogin && !editor) {
    const redirect = request.nextUrl.clone();
    redirect.pathname = '/admin/login';
    redirect.search = '';
    redirect.searchParams.set('next', path);
    if (user) redirect.searchParams.set('denied', '1');
    return NextResponse.redirect(redirect);
  }

  // Already signed in as an editor → skip the login page.
  if (isLogin && editor) {
    const redirect = request.nextUrl.clone();
    redirect.pathname = '/admin';
    redirect.search = '';
    return NextResponse.redirect(redirect);
  }

  return response;
}
