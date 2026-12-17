import { supabase } from '@/lib/supabaseClient'


export type VerificationStatus = 'PENDING' | 'APPROVED' | 'DENIED'

export interface LawyerApplication {
  id: string
  userId: string

  fullName: string
  rbaNumber: string
  email: string
  phone: string
  district: string

  specialties: string[]
  languages: string[]

  bio: string
  experienceYears: number

  /**
   * Public/display rating.
   */
  rating: number

  /**
   * Number of cases handled by the lawyer.
   */
  totalCases: number

  /**
   * Extracted/plain-text content from the lawyer's CV.
   *
   * This is stored in `cv_text`.
   */
  cvText: string

  /**
   * Vector embedding generated from the CV text.
   *
   * This is stored in `cv_embedding`.
   *
   * It can be null when an embedding has not yet been generated.
   */
  cvEmbedding: number[] | null

  cvFileName: string
  linkedinUrl: string
  acceptingLeads: boolean

  submittedAt: string

  status: VerificationStatus

  reviewNotes?: string
  reviewedBy?: string
  reviewedAt?: string

  updatedAt?: string
}

/**
 * Data accepted when a lawyer submits or updates an application.
 */
export interface LawyerApplicationInput {
  fullName: string
  rbaNumber: string
  phone: string
  district: string

  /**
   * Supports both the old single-specialty form
   * and the newer multiple-specialties form.
   */
  specialty?: string
  specialties?: string[]

  languages: string[]

  bio: string
  experienceYears: number

  /**
   * Extracted CV text.
   */
  cvText?: string

  /**
   * Optional embedding generated from cvText.
   *
   * Example:
   * [0.0123, -0.0045, ...]
   */
  cvEmbedding?: number[]
  cvFileName?: string

  /**
   * Optional existing values.
   *
   * These are useful when editing an application without
   * replacing existing CV information.
   */
  rating?: number
  totalCases?: number
}

export interface LawyerProfileUpdateInput {
  fullName: string
  rbaNumber: string
  phone: string
  district: string
  specialties: string[]
  languages: string[]
  bio: string
  experienceYears: number
  cvFileName: string
  linkedinUrl: string
  cvText?: string
  cvEmbedding?: number[]
  rating?: number
  totalCases?: number
  acceptingLeads?: boolean
}

/**
 * Exact database representation of lawyer_profiles.
 *
 * The names here MUST match Supabase/PostgreSQL column names.
 */
type LawyerApplicationRow = {
  id: string
  user_id: string

  full_name: string
  rba_number: string

  email: string | null
  phone: string | null
  district: string | null

  specialties: string[] | null
  languages: string[] | null

  bio: string | null

  experience_years: number | null

  cv_text: string | null
  cv_embedding: number[] | null
  cv_file_name: string | null
  linkedin_url: string | null
  accepting_leads: boolean | null

  rating: number | null
  total_cases: number | null

  status: VerificationStatus

  review_notes: string | null
  reviewed_by: string | null
  reviewed_at: string | null

  created_at: string
  updated_at: string | null
}

/**
 * Converts a database row into the frontend/application format.
 */
function toApplication(row: LawyerApplicationRow): LawyerApplication {
  return {
    id: row.id,
    userId: row.user_id,

    fullName: row.full_name,
    rbaNumber: row.rba_number,

    email: row.email ?? '',
    phone: row.phone ?? '',
    district: row.district ?? '',

    specialties: row.specialties ?? [],
    languages: row.languages ?? [],

    bio: row.bio ?? '',

    experienceYears: row.experience_years ?? 0,

    rating: Number(row.rating ?? 5),
    totalCases: row.total_cases ?? 0,

    cvText: row.cv_text ?? '',
    cvEmbedding: row.cv_embedding ?? null,
    cvFileName: row.cv_file_name ?? '',
    linkedinUrl: row.linkedin_url ?? '',
    acceptingLeads: row.accepting_leads ?? true,

    submittedAt: row.created_at,

    status: row.status,

    reviewNotes: row.review_notes ?? undefined,
    reviewedBy: row.reviewed_by ?? undefined,
    reviewedAt: row.reviewed_at ?? undefined,

    updatedAt: row.updated_at ?? undefined,
  }
}

/**
 * Updates the authenticated lawyer's workspace profile without changing
 * verification status or application review details.
 */
export async function updateCurrentLawyerProfile(
  input: LawyerProfileUpdateInput
) {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return {
      application: null,
      error: authError ?? new Error('You must be authenticated to update your profile.'),
    }
  }

  const payload: Record<string, unknown> = {
    user_id: user.id,
    full_name: input.fullName.trim(),
    rba_number: input.rbaNumber.trim(),
    email: user.email ?? '',
    phone: input.phone.trim() || null,
    district: input.district.trim() || null,
    specialties: input.specialties.filter(Boolean),
    languages: input.languages.filter(Boolean),
    bio: input.bio.trim() || null,
    experience_years: Number(input.experienceYears) || 0,
    cv_file_name: input.cvFileName.trim() || null,
    linkedin_url: input.linkedinUrl.trim() || null,
    updated_at: new Date().toISOString(),
  }

  if (input.cvText !== undefined) {
    payload.cv_text = input.cvText.trim() || null
  }
  if (input.cvEmbedding !== undefined) {
    payload.cv_embedding = input.cvEmbedding.length > 0
      ? input.cvEmbedding
      : null
  }
  if (input.rating !== undefined) {
    payload.rating = input.rating
  }
  if (input.totalCases !== undefined) {
    payload.total_cases = input.totalCases
  }
  if (input.acceptingLeads !== undefined) {
    payload.accepting_leads = input.acceptingLeads
  }

  const { data, error } = await supabase
    .from('lawyer_profiles')
    .update(payload)
    .eq('user_id', user.id)
    .select('*')
    .single()

  if (error) {
    console.error('Error updating lawyer workspace profile:', error?.message || error?.details || error);

  }
  

  return {
    application: data
      ? toApplication(data as LawyerApplicationRow)
      : null,
    error,
  }
}

/**
 * Updates whether the authenticated lawyer is accepting new inquiries.
 */
export async function updateLawyerAvailability(acceptingLeads: boolean) {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return {
      application: null,
      error: authError ?? new Error('You must be authenticated to change availability.'),
    }
  }

  const { data, error } = await supabase
    .from('lawyer_profiles')
    .update({
      accepting_leads: acceptingLeads,
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', user.id)
    .select('*')
    .single()

  if (error) {
    console.error('Error updating lawyer availability:', error)
  }

  return {
    application: data
      ? toApplication(data as LawyerApplicationRow)
      : null,
    error,
  }
}

/**
 * Saves or updates the currently authenticated lawyer's application.
 *
 * Uses user_id as the conflict target so one user has one
 * lawyer application/profile.
 */
export async function saveLawyerApplication(
  userId: string,
  email: string,
  input: LawyerApplicationInput
) {
  /**
   * Normalize specialties.
   */
  const resolvedSpecialties =
    input.specialties && input.specialties.length > 0
      ? input.specialties
      : input.specialty
        ? [input.specialty]
        : ['General']

  /**
   * Normalize languages.
   */
  const resolvedLanguages = Array.isArray(input.languages)
    ? input.languages.filter(Boolean)
    : []

  const {
    data: existingProfile,
    error: existingProfileError,
  } = await supabase
    .from('lawyer_profiles')
    .select('rating, total_cases')
    .eq('user_id', userId)
    .maybeSingle()

  if (existingProfileError) {
    console.error('Error checking existing lawyer profile:', existingProfileError)
    return {
      application: null,
      error: existingProfileError,
    }
  }

  /**
   * Build the database payload.
   *
   * IMPORTANT:
   * These names match the actual database schema.
   */
  const payload: Record<string, unknown> = {
    user_id: userId,

    full_name: input.fullName.trim(),
    rba_number: input.rbaNumber.trim(),

    email: email.trim(),

    phone: input.phone.trim() || null,

    district: input.district.trim() || null,

    specialties: resolvedSpecialties,
    languages: resolvedLanguages,

    bio: input.bio.trim() || null,

    experience_years: Number(input.experienceYears) || 0,
    rating: typeof input.rating === 'number'
      ? input.rating
      : existingProfile?.rating ?? 5,
    total_cases: typeof input.totalCases === 'number'
      ? input.totalCases
      : existingProfile?.total_cases ?? 0,

    /**
     * A new submission goes through verification again.
     */
    status: 'PENDING' as VerificationStatus,

    updated_at: new Date().toISOString(),
  }

  if (input.cvFileName !== undefined) {
    payload.cv_file_name = input.cvFileName.trim() || null
  }
  if (input.cvText !== undefined) {
    payload.cv_text = input.cvText.trim() || null
  }
  if (input.cvEmbedding !== undefined) {
    payload.cv_embedding = input.cvEmbedding.length > 0
      ? input.cvEmbedding
      : null
  }

  const { data, error } = await supabase
    .from('lawyer_profiles')
    .upsert(payload, {
      onConflict: 'user_id',
    })
    .select('*')
    .single()

  if (error) {
    console.error(
      'Error saving lawyer application:',
      error
    )
  }

  return {
    application: data
      ? toApplication(data as LawyerApplicationRow)
      : null,

    error,
  }
}

/**
 * Retrieves the authenticated user's lawyer application.
 */
export async function getCurrentLawyerApplication() {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return {
      user: null,
      application: null,
      error: authError,
    }
  }

  const { data, error } = await supabase
    .from('lawyer_profiles')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle()

  if (error) {
    console.error(
      'Error fetching current lawyer application:',
      error
    )
  }

  return {
    user,

    application: data
      ? toApplication(data as LawyerApplicationRow)
      : null,

    error,
  }
}

/**
 * Retrieves ALL lawyer applications.
 *
 * Intended for the supervisor/admin verification desk.
 *
 * RLS must allow the authenticated supervisor/admin
 * to read lawyer_profiles.
 */
export async function getLawyerApplications() {
  const { data, error } = await supabase
    .from('lawyer_profiles')
    .select('*')
    .order('created_at', {
      ascending: false,
    })

  if (error) {
    console.error(
      'Error fetching lawyer applications:',
      error
    )
  }

  return {
    applications: (data ?? []).map((row) =>
      toApplication(row as LawyerApplicationRow)
    ),

    error,
  }
}

/**
 * Retrieves applications by verification status.
 *
 * Useful for supervisor tabs such as:
 *
 *   Pending
 *   Approved
 *   Denied
 */
export async function getLawyerApplicationsByStatus(
  status: VerificationStatus
) {
  const { data, error } = await supabase
    .from('lawyer_profiles')
    .select('*')
    .eq('status', status)
    .order('created_at', {
      ascending: false,
    })

  if (error) {
    console.error(
      `Error fetching ${status} lawyer applications:`,
      error
    )
  }

  return {
    applications: (data ?? []).map((row) =>
      toApplication(row as LawyerApplicationRow)
    ),

    error,
  }
}

/**
 * Approves or denies a lawyer application.
 *
 * The reviewer is automatically taken from the
 * currently authenticated Supabase user.
 */
export async function reviewLawyerApplication(
  id: string,
  status: Exclude<VerificationStatus, 'PENDING'>,
  reviewNotes: string
) {
  /**
   * Make sure there is an authenticated reviewer.
   */
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError) {
    return {
      application: null,
      error: authError,
    }
  }

  if (!user) {
    return {
      application: null,
      error: new Error(
        'You must be authenticated to review a lawyer application.'
      ),
    }
  }

  /**
   * Build review update.
   */
  const payload = {
    status,

    review_notes:
      reviewNotes.trim() || null,

    reviewed_by: user.id,

    reviewed_at: new Date().toISOString(),

    updated_at: new Date().toISOString(),
  }

  const { data, error } = await supabase
    .from('lawyer_profiles')
    .update(payload)
    .eq('id', id)
    .select('*')
    .single()

  if (error) {
    console.error(
      'Error reviewing lawyer application:',
      error
    )
  }

  return {
    application: data
      ? toApplication(data as LawyerApplicationRow)
      : null,

    error,
  }
}

/**
 * Approve a lawyer application.
 *
 * Convenience wrapper around reviewLawyerApplication().
 */
export async function approveLawyerApplication(
  id: string,
  reviewNotes = ''
) {
  return reviewLawyerApplication(
    id,
    'APPROVED',
    reviewNotes
  )
}

/**
 * Deny a lawyer application.
 *
 * Convenience wrapper around reviewLawyerApplication().
 */
export async function denyLawyerApplication(
  id: string,
  reviewNotes: string
) {
  return reviewLawyerApplication(
    id,
    'DENIED',
    reviewNotes
  )
}

/**
 * Retrieves approved lawyers for the citizen directory.
 *
 * Optional filters:
 *
 *   district
 *   specialty
 *
 * Only APPROVED lawyers are returned.
 */
export async function getApprovedLawyers(
  district?: string,
  specialty?: string
) {
  let query = supabase
    .from('lawyer_profiles')
    .select('*')
    .eq('status', 'APPROVED')

  /**
   * District filter.
   */
  if (district && district !== 'All') {
    query = query.ilike(
      'district',
      `%${district}%`
    )
  }

  /**
   * Specialty filter.
   *
   * `specialties` is a PostgreSQL array column.
   */
  if (specialty && specialty !== 'All') {
    query = query.contains(
      'specialties',
      [specialty]
    )
  }

  /**
   * IMPORTANT:
   * Actual database column is experience_years.
   */
  const { data, error } = await query
    .order('experience_years', {
      ascending: false,
    })
    .order('full_name', {
      ascending: true,
    })

  if (error) {
    console.error(
      'Error fetching approved lawyers:',
      error
    )
  }

  return {
    lawyers: (data ?? []).map((row) =>
      toApplication(row as LawyerApplicationRow)
    ),

    error,
  }
}

/**
 * Retrieves one approved lawyer by ID.
 *
 * Useful when opening a lawyer's profile/details page.
 */
export async function getApprovedLawyerById(
  id: string
) {
  const { data, error } = await supabase
    .from('lawyer_profiles')
    .select('*')
    .eq('id', id)
    .eq('status', 'APPROVED')
    .maybeSingle()

  if (error) {
    console.error(
      'Error fetching approved lawyer:',
      error
    )
  }

  return {
    lawyer: data
      ? toApplication(data as LawyerApplicationRow)
      : null,

    error,
  }
}

/**
 * Searches approved lawyers by name, RBA number,
 * district, bio or specialty.
 *
 * This is a simple PostgreSQL text search helper.
 */
export async function searchApprovedLawyers(
  searchTerm: string
) {
  const term = searchTerm.trim()

  /**
   * If there is no search term, return all approved lawyers.
   */
  if (!term) {
    return getApprovedLawyers()
  }

  const { data, error } = await supabase
    .from('lawyer_profiles')
    .select('*')
    .eq('status', 'APPROVED')
    .or(
      [
        `full_name.ilike.%${term}%`,
        `rba_number.ilike.%${term}%`,
        `district.ilike.%${term}%`,
        `bio.ilike.%${term}%`,
      ].join(',')
    )
    .order('experience_years', {
      ascending: false,
    })
    .order('full_name', {
      ascending: true,
    })

  if (error) {
    console.error(
      'Error searching approved lawyers:',
      error
    )
  }

  return {
    lawyers: (data ?? []).map((row) =>
      toApplication(row as LawyerApplicationRow)
    ),

    error,
  }
}

/**
 * Updates the CV text and/or embedding for an existing lawyer.
 *
 * Useful if CV processing happens separately from
 * the application form.
 */
export async function updateLawyerCV(
  userId: string,
  cvText?: string,
  cvEmbedding?: number[]
) {
  const payload: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  }

  if (cvText !== undefined) {
    payload.cv_text =
      cvText.trim() || null
  }

  if (cvEmbedding !== undefined) {
    payload.cv_embedding =
      cvEmbedding.length > 0
        ? cvEmbedding
        : null
  }

  const { data, error } = await supabase
    .from('lawyer_profiles')
    .update(payload)
    .eq('user_id', userId)
    .select('*')
    .single()

  if (error) {
    console.error(
      'Error updating lawyer CV:',
      error
    )
  }

  return {
    application: data
      ? toApplication(data as LawyerApplicationRow)
      : null,

    error,
  }
}

/**
 * Clears CV embedding for a lawyer.
 *
 * Useful when the CV text changes and the old
 * embedding should no longer be used.
 */
export async function clearLawyerCVEmbedding(
  userId: string
) {
  const { data, error } = await supabase
    .from('lawyer_profiles')
    .update({
      cv_embedding: null,
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', userId)
    .select('*')
    .single()

  if (error) {
    console.error(
      'Error clearing lawyer CV embedding:',
      error
    )
  }

  return {
    application: data
      ? toApplication(data as LawyerApplicationRow)
      : null,

    error,
  }
}
