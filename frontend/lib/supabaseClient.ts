import { createBrowserClient } from '@supabase/ssr'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'

// Fallback directly to your verified credentials if the environment parser lags
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://vigjjzeszcutpixkkqla.supabase.co'
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZpZ2pqemVzemN1dHBpeGtrcWxhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njg4NjkzNDgsImV4cCI6MjA4NDQ0NTM0OH0.uAkda5nzDKeisIj9mwiDWzZe-DtkXR6giwPsm0kwvfg'

if (!supabaseUrl || supabaseUrl.includes('YOUR_SUPABASE_URL')) {
  console.error("⚠️ Supabase Client Warning: Missing URL target configuration.")
}

export const supabase = typeof window === 'undefined'
  ? createSupabaseClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })
  : createBrowserClient(supabaseUrl, supabaseAnonKey)