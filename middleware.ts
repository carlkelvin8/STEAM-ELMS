import { createServerClient } from '@supabase/auth-helpers-nextjs';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/sessionToken';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const useSqlite = process.env.USE_SQLITE === 'true' || !supabaseUrl || !supabaseAnonKey;

export async function middleware(req: NextRequest) {
  const pathname = req.nextUrl.pathname;

  if (useSqlite) {
    const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    const session = await verifySessionToken(token);

    if (!session) {
      return NextResponse.redirect(new URL('/login', req.url));
    }

    const role = session.role;
    if (pathname.startsWith('/admin') && role !== 'administrator') {
      return NextResponse.redirect(new URL('/unauthorized', req.url));
    }

    if (pathname.startsWith('/instructor') && role !== 'instructor' && role !== 'administrator') {
      return NextResponse.redirect(new URL('/unauthorized', req.url));
    }

    return NextResponse.next();
  }

  let res = NextResponse.next({
    request: req
  });

  const supabase = createServerClient(supabaseUrl!, supabaseAnonKey!, {
    cookies: {
      getAll: async () =>
        req.cookies.getAll().map((cookie) => ({
          name: cookie.name,
          value: cookie.value
        })),
      setAll: async (cookiesToSet) => {
        cookiesToSet.forEach(({ name, value }) => {
          req.cookies.set(name, value);
        });
        res = NextResponse.next({
          request: req
        });
        cookiesToSet.forEach(({ name, value, options }) => {
          res.cookies.set(name, value, options);
        });
      }
    }
  });

  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    const loginUrl = new URL('/login', req.url);
    return NextResponse.redirect(loginUrl);
  }

  const { data: profileData } = await supabase
    .from('profiles')
    .select('role')
    .eq('user_id', user.id)
    .maybeSingle();

  const role = profileData?.role as string | undefined;

  if (pathname.startsWith('/admin') && role !== 'administrator') {
    return NextResponse.redirect(new URL('/unauthorized', req.url));
  }

  if (pathname.startsWith('/instructor') && role !== 'instructor' && role !== 'administrator') {
    return NextResponse.redirect(new URL('/unauthorized', req.url));
  }

  return res;
}

export const config = {
  matcher: ['/dashboard/:path*', '/admin/:path*', '/instructor/:path*']
};
