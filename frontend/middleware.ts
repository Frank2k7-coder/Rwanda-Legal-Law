import { createServerClient } from '@supabase/ssr'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  // Start with a "pass-through" response that forwards the original request
  // headers.  We hand this to Supabase's cookie helpers so it can mutate it.
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          // Read cookies from the *incoming* request
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          // Step 1 – write cookies onto the *request* object so that any
          // subsequent server code in this request sees them.
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value)
          })

          // Step 2 – rebuild the response with the updated request headers so
          // the refreshed session cookie is forwarded to the browser.
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          })

          // Step 3 – also write the cookies onto the response so the browser
          // stores the refreshed tokens.
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options)
          })
        },
      },
    }
  )

  // IMPORTANT: always call getUser() (not getSession()) in middleware.
  // getUser() re-validates the token against the Supabase auth server, so it
  // cannot be forged by a tampered cookie.
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const pathname = request.nextUrl.pathname
  const role = user?.user_metadata?.role

  // ── Route protection ──────────────────────────────────────────────────────

  // Unauthenticated users trying to reach /chat (or any /chat/* route) → login
  if (!user && (pathname.startsWith('/chat') || pathname.startsWith('/admin') || pathname.startsWith('/lawyer_panel'))) {
    return NextResponse.redirect(new URL('/auth', request.url))
  }

  if (user && pathname.startsWith('/admin') && role !== 'admin') {
    return NextResponse.redirect(new URL('/chat', request.url))
  }

  if (user && pathname.startsWith('/lawyer_panel') && role !== 'lawyer') {
    return NextResponse.redirect(new URL('/chat', request.url))
  }

  // Authenticated users hitting /auth → send straight to /chat so they don't
  // see the auth page again.
  if (user && request.nextUrl.pathname === '/auth') {
    return NextResponse.redirect(new URL(role === 'admin' ? '/admin' : role === 'lawyer' ? '/lawyer_panel' : '/chat', request.url))
  }

  return response
}

export const config = {
  matcher: [
    /*
     * Match all request paths EXCEPT:
     *  - _next/static  (static files)
     *  - _next/image   (image optimisation)
     *  - favicon.ico
     *  - Any file with an image/font extension
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2?)$).*)',
  ],
}