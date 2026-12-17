import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const error = searchParams.get('error')
  const errorDescription = searchParams.get('error_description')

  // Read params if forwarded through callback query
  const queryFlow = searchParams.get('flow')
  const signupStartedAt = Number(searchParams.get('signup_started_at'))
  const queryRole = searchParams.get('role')
  const queryFullName = searchParams.get('full_name')
  const queryRba = searchParams.get('rba_number')
  const queryDistrict = searchParams.get('district')
  const querySpecialty = searchParams.get('specialty')
  const queryBio = searchParams.get('bio')
  const queryLanguages = searchParams.get('languages')
  const queryPhone = searchParams.get('phone')
  const queryExperienceYears = searchParams.get('experience_years')
  const queryCvFileName = searchParams.get('cv_file_name')

  if (error || errorDescription) {
    const redirectUrl = new URL('/auth', origin)
    redirectUrl.searchParams.set('error', errorDescription || error || 'Authentication failed')
    return NextResponse.redirect(redirectUrl)
  }

  if (!code) {
    const redirectUrl = new URL('/auth', origin)
    redirectUrl.searchParams.set('error', 'No authorization code received')
    return NextResponse.redirect(redirectUrl)
  }

  try {
    const cookieStore = await cookies()

    // Default destination fallback
    let destinationUrl = new URL('/chat', origin)
    const response = NextResponse.redirect(destinationUrl)

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll()
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) => {
              response.cookies.set(name, value, options)
            })
          },
        },
      }
    )

    const { data: exchangeData, error: exchangeError } =
      await supabase.auth.exchangeCodeForSession(code)

    if (exchangeError || !exchangeData.session || !exchangeData.user) {
      console.error('Session exchange error:', exchangeError)
      const redirectUrl = new URL('/auth', origin)
      redirectUrl.searchParams.set('error', exchangeError?.message || 'Failed to exchange session')
      return NextResponse.redirect(redirectUrl)
    }

    const user = exchangeData.user
    const existingRole = user.user_metadata?.role
    const accountCreatedAt = Date.parse(user.created_at)
    const accountExistedBeforeSignup =
      existingRole ||
      (Number.isFinite(signupStartedAt) &&
        signupStartedAt > 0 &&
        accountCreatedAt < signupStartedAt - 5000)

    if (queryFlow === 'signup' && accountExistedBeforeSignup) {
      await supabase.auth.signOut()
      destinationUrl = new URL('/auth', origin)
      destinationUrl.searchParams.set(
        'error',
        'An account with this email already exists. Please sign in instead.'
      )
      response.headers.set('Location', destinationUrl.toString())
      return response
    }

    const role = existingRole || queryRole || 'citizen'

    // 1. Persist the role into user_metadata
    if (user.user_metadata?.role !== role) {
      await supabase.auth.updateUser({
        data: {
          ...user.user_metadata,
          role,
        },
      })
    }

    // 2. If the user is a lawyer, write directly to lawyer_profiles
    if (role === 'lawyer') {
      if (queryFlow === 'login') {
        const { data: existingProfile, error: profileLookupError } = await supabase
          .from('lawyer_profiles')
          .select('id')
          .eq('user_id', user.id)
          .maybeSingle()

        if (profileLookupError) {
          console.error('Could not check for an existing lawyer profile:', profileLookupError)
          await supabase.auth.signOut()
          destinationUrl = new URL('/auth', origin)
          destinationUrl.searchParams.set('error', 'We could not load your lawyer profile. Please try again.')
          response.headers.set('Location', destinationUrl.toString())
          return response
        }

        if (existingProfile) {
          destinationUrl = new URL('/lawyer_panel', origin)
          response.headers.set('Location', destinationUrl.toString())
          return response
        }
      }

      const fullName =
        queryFullName ||
        user.user_metadata?.full_name ||
        user.user_metadata?.name ||
        'Maître Applicant'

      const rbaNumber =
        queryRba ||
        user.user_metadata?.rba_number ||
        'PENDING_RBA'

      const district =
        queryDistrict ||
        user.user_metadata?.district ||
        'Kigali / Gasabo'

      const phone =
        queryPhone ||
        user.user_metadata?.phone ||
        null

      const specialties = querySpecialty
        ? [querySpecialty]
        : (user.user_metadata?.specialties || ['Land law'])

      const bio = queryBio || user.user_metadata?.bio || null
      let languages = ['Kinyarwanda', 'English']
      if (queryLanguages) {
        try {
          const parsedLanguages: unknown = JSON.parse(queryLanguages)
          if (Array.isArray(parsedLanguages) && parsedLanguages.every((language) => typeof language === 'string')) {
            languages = parsedLanguages
          }
        } catch (parseError) {
          console.error('Invalid lawyer languages in OAuth callback:', parseError)
        }
      } else if (Array.isArray(user.user_metadata?.languages)) {
        languages = user.user_metadata.languages.filter(
          (language: unknown): language is string => typeof language === 'string'
        )
      }
      const experienceYears = Number(queryExperienceYears) || Number(user.user_metadata?.experience_years) || 0
      const cvFileName = queryCvFileName || user.user_metadata?.cv_file_name || null

      // Save application directly to public.lawyer_profiles
      const { error: dbError } = await supabase
        .from('lawyer_profiles')
        .upsert(
          {
            user_id: user.id,
            full_name: fullName,
            rba_number: rbaNumber,
            email: user.email ?? '',
            phone: phone,
            district: district,
            specialties: specialties,
            languages,
            bio: bio,
            experience_years: experienceYears,
            cv_text: user.user_metadata?.cv_text || null,
            cv_embedding: null,
            cv_file_name: cvFileName,
            rating: Number(user.user_metadata?.rating) || 5,
            total_cases: Number(user.user_metadata?.total_cases) || 0,
            linkedin_url: user.user_metadata?.linkedin_url || null,
            accepting_leads: true,
            status: 'PENDING',
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id' }
        )

      if (dbError) {
        console.error('Database write error into lawyer_profiles:', dbError)
        await supabase.auth.signOut()
        destinationUrl = new URL('/auth', origin)
        destinationUrl.searchParams.set('error', 'We could not save your lawyer profile. Please verify the database schema and try again.')
        response.headers.set('Location', destinationUrl.toString())
        return response
      }

      // Redirect lawyer directly to their lawyer panel
      destinationUrl = new URL('/lawyer_panel', origin)
      response.headers.set('Location', destinationUrl.toString())
      return response
    }

    // 3. Citizens and others go to /chat
    destinationUrl = new URL('/chat', origin)
    response.headers.set('Location', destinationUrl.toString())
    return response

  } catch (err) {
    console.error('Unexpected error in /auth/callback:', err)
    const redirectUrl = new URL('/auth', origin)
    redirectUrl.searchParams.set('error', 'An unexpected error occurred during login')
    return NextResponse.redirect(redirectUrl)
  }
}