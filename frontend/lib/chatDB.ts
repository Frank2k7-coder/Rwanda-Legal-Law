import { supabase } from '@/lib/supabaseClient'

export interface DbSession {
  id:         string
  user_id:    string
  title:      string
  language:   string
  category:   string
  created_at: string
  updated_at: string
}

export interface DbMessage {
  id:              string
  session_id:      string
  role:            'user' | 'assistant'
  content:         string
  confidence:      number | null
  confidence_band: string | null
  sources:         Source[]
  created_at:      string
}

export interface Source {
  title:    string
  article:  string
  year?:    string
  excerpt?: string
  category?: string
}

export async function fetchSessions(): Promise<DbSession[]> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const { data, error } = await supabase
    .from('chat_sessions')
    .select('*')
    .eq('user_id', user.id)
    .order('updated_at', { ascending: false })

  if (error) {
    console.error('[chatDb] fetchSessions:', error.message)
    return []
  }
  return data ?? []
}

/** Create a new session. Returns the created row. */
export async function createSession(
  firstQuestion: string,
  language: string = 'english',
  category: string = 'general'
): Promise<DbSession | null> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const title =
    firstQuestion.length > 50
      ? firstQuestion.slice(0, 50) + '…'
      : firstQuestion

  const { data, error } = await supabase
    .from('chat_sessions')
    .insert({ user_id: user.id, title, language, category })
    .select()
    .single()

  if (error) {
    console.error('[chatDb] createSession:', error.message)
    return null
  }
  return data
}

/** Update session title / language / category (e.g. after first AI response). */
export async function updateSession(
  sessionId: string,
  patch: Partial<Pick<DbSession, 'title' | 'language' | 'category'>>
): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return

  const { error } = await supabase
    .from('chat_sessions')
    .update(patch)
    .eq('id', sessionId)
    .eq('user_id', user.id)

  if (error) console.error('[chatDb] updateSession:', error.message)
}

/** Delete a session and all its messages (cascade handles messages). */
export async function deleteSession(sessionId: string): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return

  const { error } = await supabase
    .from('chat_sessions')
    .delete()
    .eq('id', sessionId)
    .eq('user_id', user.id)

  if (error) console.error('[chatDb] deleteSession:', error.message)
}


// ─────────────────────────────────────────────
// MESSAGES
// ─────────────────────────────────────────────

/** Load all messages for a session in chronological order. */
export async function fetchMessages(sessionId: string): Promise<DbMessage[]> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const { data: ownedSession, error: sessionError } = await supabase
    .from('chat_sessions')
    .select('id')
    .eq('id', sessionId)
    .eq('user_id', user.id)
    .maybeSingle()

  if (sessionError || !ownedSession) return []

  const { data, error } = await supabase
    .from('chat_messages')
    .select('*')
    .eq('session_id', sessionId)
    .order('created_at', { ascending: true })

  if (error) {
    console.error('[chatDb] fetchMessages:', error.message)
    return []
  }
  return data ?? []
}

/** Save the user's question. Returns the saved row's id. */
export async function saveUserMessage(
  sessionId: string,
  content:   string
): Promise<string | null> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: ownedSession } = await supabase
    .from('chat_sessions')
    .select('id')
    .eq('id', sessionId)
    .eq('user_id', user.id)
    .maybeSingle()

  if (!ownedSession) return null

  const { data, error } = await supabase
    .from('chat_messages')
    .insert({ session_id: sessionId, role: 'user', content })
    .select('id')
    .single()

  if (error) {
    console.error('[chatDb] saveUserMessage:', error.message)
    return null
  }
  return data?.id ?? null
}

/** Save the assistant's answer with confidence + sources. */
export async function saveAssistantMessage(
  sessionId:      string,
  content:        string,
  confidence:     number  = 0,
  confidenceBand: string  = 'LOW',
  sources:        Source[] = []
): Promise<string | null> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: ownedSession } = await supabase
    .from('chat_sessions')
    .select('id')
    .eq('id', sessionId)
    .eq('user_id', user.id)
    .maybeSingle()

  if (!ownedSession) return null

  const { data, error } = await supabase
    .from('chat_messages')
    .insert({
      session_id:      sessionId,
      role:            'assistant',
      content,
      confidence,
      confidence_band: confidenceBand,
      sources,
    })
    .select('id')
    .single()

  if (error) {
    console.error('[chatDb] saveAssistantMessage:', error.message)
    return null
  }
  return data?.id ?? null
}