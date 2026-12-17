'use client'

/**
 * Redesign pass — same functionality and data flow as the previous version
 * (sessions, messages, streaming states, error handling), restyled with a
 * calmer, more moderate palette and more generous spacing so the page feels
 * comfortable to sit in for a while, not just visually "branded."
 *
 * Design notes:
 * - Warm paper background instead of stark white, one muted forest accent
 *   used sparingly (not on every element), gold reserved for a single
 *   small detail rather than spread across badges.
 * - Softer borders and shadows, bigger touch targets, calmer motion
 *   (transitions only respond to focus/hover, nothing animates on load).
 * - <ChatSidebar> and <ChatMessage> are separate components not shown
 *   here — restyle them with the same token set below so all three read
 *   as one product.
 */

import { useMemo, useState, useRef, useEffect, useCallback } from 'react'
import { ChatSidebar, ChatSession } from '@/components/chat-sidebar'
import { ChatMessage, Message } from '@/components/chat-message'
import {
  fetchSessions,
  createSession,
  deleteSession,
  fetchMessages,
  saveUserMessage,
  saveAssistantMessage,
  updateSession,
  DbMessage,
  DbSession,
} from '@/lib/chatDB'

import { Menu, Send, Loader2, Scale, BookOpen, Languages, Paperclip, FileText, X } from 'lucide-react'

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL ?? 'http://localhost:8000'
const CHAT_QUESTION_MAX_LENGTH = 1000
const MAX_UPLOAD_BYTES = 20 * 1024 * 1024
const ACCEPTED_UPLOAD_TYPES = '.pdf,.docx,.csv,.xlsx,.xls,.txt,.md'

type UploadedDocument = {
  filename: string
  summary: string
  file_type: string
  truncated: boolean
  text: string
}

const SUGGESTION_CHIPS = [
  { label: 'Land registration process', icon: '📋' },
  { label: 'Property inheritance rights', icon: '🏠' },
  { label: 'Abunzi mediation procedure', icon: '⚖️' },
  { label: 'Lease agreement requirements', icon: '📜' },
]

function dbToUiMessage(row: DbMessage): Message {
  return {
    id: row.id,
    role: row.role,
    content: row.content,
    sources: row.sources ?? [],
    timestamp: new Date(row.created_at),
  }
}

function dbToUiSession(row: DbSession): ChatSession {
  return {
    id: row.id,
    title: row.title,
    createdAt: new Date(row.created_at),
  }
}

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([])
  const [sessions, setSessions] = useState<ChatSession[]>([])
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null)
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isFetchingMsgs, setIsFetchingMsgs] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [isOnline, setIsOnline] = useState(true)
  const [inputFocused, setInputFocused] = useState(false)
  const [attachedFile, setAttachedFile] = useState<File | null>(null)
  const [uploadedDocument, setUploadedDocument] = useState<UploadedDocument | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')

  // ── Shared design tokens ──────────────────────────────────────────
  // A quieter palette: warm paper background, one muted forest accent,
  // gold used once as a small detail rather than a repeated badge color.
  const palette = useMemo(
    () => ({
      pageBg: '#FAF8F3',
      surface: '#FFFFFF',
      surfaceAlt: '#F4F1E7',
      surfaceSunken: '#EFECE0',
      border: '#E7E2D3',
      borderHover: '#D6CFB9',
      borderActive: '#8FA695',
      forest: '#3B5D4F',
      forestDeep: '#2E4A3F',
      forestSoft: '#EDF1ED',
      gold: '#A9832F',
      goldSoft: '#F6EFDD',
      clay: '#A85A3B',
      claySoft: '#F5E9E1',
      textPrimary: '#2A2924',
      textSecondary: '#6F6B5E',
      textMuted: '#9D9884',
      focusRing: 'rgba(59, 93, 79, 0.16)',
      fontSerif: "'Source Serif 4', Georgia, 'Times New Roman', serif",
      fontSans: "'Inter', -apple-system, 'Segoe UI', sans-serif",
    }),
    []
  )

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    fetchSessions().then((rows) => setSessions(rows.map(dbToUiSession)))
  }, [])

  useEffect(() => {
    if (!activeSessionId) return
    setIsFetchingMsgs(true)
    fetchMessages(activeSessionId)
      .then((rows) => setMessages(rows.map(dbToUiMessage)))
      .finally(() => setIsFetchingMsgs(false))
  }, [activeSessionId])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isLoading])

  const handleNewChat = useCallback(() => {
    setMessages([])
    setActiveSessionId(null)
    setAttachedFile(null)
    setUploadedDocument(null)
    setUploadError('')
    setSidebarOpen(false)
    setTimeout(() => inputRef.current?.focus(), 100)
  }, [])

  const handleSelectSession = useCallback((sessionId: string) => {
    setActiveSessionId(sessionId)
    setAttachedFile(null)
    setUploadedDocument(null)
    setUploadError('')
    setSidebarOpen(false)
  }, [])

  const handleFileSelection = async (file: File) => {
    setUploadError('')
    setAttachedFile(file)
    setUploadedDocument(null)

    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadError('Files must be 20 MB or smaller.')
      setAttachedFile(null)
      return
    }

    setIsUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const response = await fetch(`${BACKEND_URL}/api/upload`, {
        method: 'POST',
        body: formData,
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.detail || `Upload failed (${response.status}).`)
      }
      setUploadedDocument(data as UploadedDocument)
      setIsOnline(true)
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'Could not upload this file.')
      setAttachedFile(null)
    } finally {
      setIsUploading(false)
    }
  }

  const handleRemoveFile = () => {
    setAttachedFile(null)
    setUploadedDocument(null)
    setUploadError('')
  }

  const handleDeleteSession = useCallback(
    async (sessionId: string) => {
      await deleteSession(sessionId)
      setSessions((prev) => prev.filter((s) => s.id !== sessionId))
      if (activeSessionId === sessionId) handleNewChat()
    },
    [activeSessionId, handleNewChat]
  )

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value)
    e.target.style.height = 'auto'
    e.target.style.height = Math.min(e.target.scrollHeight, 160) + 'px'
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  const handleChipClick = (label: string) => {
    setInput(label)
    inputRef.current?.focus()
  }

  const handleSubmit = async () => {
    const userQuery = input.trim() || (uploadedDocument
      ? 'Analyze the attached document and explain its key points, legal issues, risks, and recommended next steps.'
      : '')
    if (!userQuery || isLoading || isUploading) return

    setInput('')
    if (inputRef.current) inputRef.current.style.height = 'auto'
    setIsLoading(true)

    let sessionId = activeSessionId

    if (!sessionId) {
      const newSession = await createSession(userQuery)
      if (!newSession) {
        setIsLoading(false)
        return
      }
      sessionId = newSession.id
      setActiveSessionId(sessionId)
      setSessions((prev) => [dbToUiSession(newSession), ...prev])
    }

    const optimisticUserMsg: Message = {
      id: `tmp-${Date.now()}`,
      role: 'user',
      content: uploadedDocument ? `${userQuery}\n\nAttached document: ${uploadedDocument.filename}` : userQuery,
      timestamp: new Date(),
    }
    setMessages((prev) => [...prev, optimisticUserMsg])

    const savedUserText = uploadedDocument
      ? `${userQuery}\n\nAttached document: ${uploadedDocument.filename}`
      : userQuery
    const userMsgId = await saveUserMessage(sessionId, savedUserText)

    if (userMsgId) {
      setMessages((prev) => prev.map((m) => (m.id === optimisticUserMsg.id ? { ...m, id: userMsgId } : m)))
    }

    try {
      const payload = {
        question: userQuery,
        session_id: sessionId,
        file_context: uploadedDocument?.text,
        file_summary: uploadedDocument?.summary,
      }
      const response = await fetch(`${BACKEND_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!response.ok) throw new Error(`Backend ${response.status}`)

      const data = await response.json()
      setIsOnline(true)

      const {
        response: answerText,
        sources = [],
        confidence = 0,
        confidence_band = 'LOW',
        language = 'english',
        category = 'general',
        recommendedLawyers = [],
      } = data

      const assistantMsgId = await saveAssistantMessage(sessionId, answerText, confidence, confidence_band, sources)

      await updateSession(sessionId, { language, category })

      const assistantMsg: Message = {
        id: assistantMsgId ?? `ai-${Date.now()}`,
        role: 'assistant',
        content: answerText,
        sources,
        recommendedLawyers,
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, assistantMsg])

      fetchSessions().then((rows) => setSessions(rows.map(dbToUiSession)))
    } catch (error) {
      setIsOnline(false)
      console.error('Chat Error:', error)

      const errorMsg: Message = {
        id: `err-${Date.now()}`,
        role: 'assistant',
        content:
          "I'm having trouble reaching the Land Law database right now. Please make sure the backend service is running on port 8000 and try again.",
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, errorMsg])

      await saveAssistantMessage(sessionId, errorMsg.content)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div
      style={{
        display: 'flex',
        height: '100vh',
        background: palette.pageBg,
        color: palette.textPrimary,
        overflow: 'hidden',
        fontFamily: palette.fontSans,
      }}
    >
      <ChatSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onNewChat={handleNewChat}
        sessions={sessions}
        activeSessionId={activeSessionId}
        onSelectSession={handleSelectSession}
        onDeleteSession={handleDeleteSession}
      />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, overflow: 'hidden' }}>
        {/* Header */}
        <header
          style={{
            height: 68,
            background: palette.surface,
            borderBottom: `1px solid ${palette.border}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 24px',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden"
              aria-label="Open menu"
              style={{
                padding: 8,
                borderRadius: 8,
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
                color: palette.textSecondary,
                display: 'flex',
              }}
            >
              <Menu style={{ width: 20, height: 20 }} />
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 9,
                  background: palette.forestSoft,
                  border: `1px solid ${palette.border}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Scale style={{ width: 16, height: 16, color: palette.forestDeep }} />
              </div>
              <div>
                <div
                  style={{
                    fontFamily: palette.fontSerif,
                    fontWeight: 600,
                    fontSize: 15,
                    color: palette.textPrimary,
                    lineHeight: 1.2,
                  }}
                >
                  Amategeko AI
                </div>
                <div style={{ fontSize: 11.5, color: palette.textMuted, marginTop: 1 }}>
                  Grounded in the Official Gazette
                </div>
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 11.5,
              color: isOnline ? palette.textSecondary : palette.clay,
            }}
          >
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                background: isOnline ? palette.forest : palette.clay,
                display: 'inline-block',
              }}
            />
            {isOnline ? 'Online' : 'Offline'}
          </div>
        </header>

        {/* Messages */}
        <main style={{ flex: 1, overflowY: 'auto', padding: '32px 20px' }}>
          <div style={{ maxWidth: 680, width: '100%', margin: '0 auto', minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
            {isFetchingMsgs && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, padding: '64px 0', color: palette.textMuted }}>
                <Loader2 style={{ width: 16, height: 16, animation: 'spin 1s linear infinite' }} />
                <span style={{ fontSize: 13 }}>Loading conversation…</span>
              </div>
            )}

            {!isFetchingMsgs && messages.length === 0 && (
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', paddingBottom: 40 }}>
                <div style={{ textAlign: 'center', marginBottom: 40 }}>
                  <div
                    style={{
                      width: 52,
                      height: 52,
                      borderRadius: 13,
                      background: palette.forestSoft,
                      border: `1px solid ${palette.border}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      margin: '0 auto 20px',
                    }}
                  >
                    <Scale style={{ width: 23, height: 23, color: palette.forestDeep }} />
                  </div>
                  <h1
                    style={{
                      fontFamily: palette.fontSerif,
                      fontSize: 26,
                      fontWeight: 600,
                      color: palette.textPrimary,
                      margin: '0 0 10px',
                      letterSpacing: '-0.01em',
                    }}
                  >
                    How can I help with Rwandan law?
                  </h1>
                  <p style={{ fontSize: 14, color: palette.textSecondary, lineHeight: 1.65, maxWidth: 420, margin: '0 auto' }}>
                    Ask about property law, land registration, or inheritance transfers.
                    Every answer is grounded in the Official Gazette.
                  </p>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'center',
                      gap: 18,
                      marginTop: 20,
                      fontSize: 12,
                      color: palette.textMuted,
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <BookOpen style={{ width: 13, height: 13 }} />
                      Gazette-verified
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <Languages style={{ width: 13, height: 13 }} />
                      Kinyarwanda, EN, FR
                    </span>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  {SUGGESTION_CHIPS.map((chip) => (
                    <button
                      key={chip.label}
                      onClick={() => handleChipClick(chip.label)}
                      style={{
                        padding: '14px 16px',
                        borderRadius: 10,
                        border: `1px solid ${palette.border}`,
                        background: palette.surface,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 11,
                        textAlign: 'left',
                        transition: 'border-color 0.15s ease, background 0.15s ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = palette.borderHover
                        e.currentTarget.style.background = palette.surfaceAlt
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = palette.border
                        e.currentTarget.style.background = palette.surface
                      }}
                    >
                      <span style={{ fontSize: 17 }}>{chip.icon}</span>
                      <span style={{ fontSize: 13, fontWeight: 500, color: palette.textPrimary, lineHeight: 1.4 }}>
                        {chip.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div style={{ flex: 1 }}>
              {messages.map((m) => (
                <ChatMessage key={m.id} message={m} />
              ))}

              {isLoading && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 0', marginBottom: 8 }}>
                  <div
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: 8,
                      background: palette.forestSoft,
                      border: `1px solid ${palette.border}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Scale style={{ width: 14, height: 14, color: palette.forestDeep }} />
                  </div>
                  <div
                    style={{
                      padding: '11px 16px',
                      borderRadius: '4px 14px 14px 14px',
                      background: palette.surfaceAlt,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <Loader2 style={{ width: 13, height: 13, color: palette.forest, animation: 'spin 1s linear infinite' }} />
                    <span style={{ fontSize: 12.5, color: palette.textSecondary }}>Consulting the Official Gazette…</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          </div>
        </main>

        {/* Input bar */}
        <div style={{ padding: '0 20px 20px', flexShrink: 0 }}>
          <div style={{ maxWidth: 680, margin: '0 auto' }}>
            <div
              style={{
                display: 'flex',
                gap: 10,
                alignItems: 'flex-end',
                padding: '12px 14px',
                borderRadius: 16,
                border: `1px solid ${inputFocused ? palette.borderActive : palette.border}`,
                background: palette.surface,
                boxShadow: inputFocused ? `0 0 0 4px ${palette.focusRing}` : '0 1px 2px rgba(42,41,36,0.04)',
                transition: 'box-shadow 0.15s ease, border-color 0.15s ease',
              }}
            >
              <textarea
                ref={inputRef}
                value={input}
                onChange={handleTextareaChange}
                onKeyDown={handleKeyDown}
                onFocus={() => setInputFocused(true)}
                onBlur={() => setInputFocused(false)}
                disabled={isLoading || isUploading}
                maxLength={CHAT_QUESTION_MAX_LENGTH}
                placeholder={uploadedDocument ? 'Ask a question about this document…' : "Ask about Rwanda's land, succession, or mediation law…"}
                rows={1}
                style={{
                  flex: 1,
                  border: 'none',
                  background: 'transparent',
                  resize: 'none',
                  outline: 'none',
                  fontSize: 14.5,
                  color: palette.textPrimary,
                  lineHeight: 1.6,
                  fontFamily: 'inherit',
                  minHeight: 24,
                  maxHeight: 160,
                  overflow: 'auto',
                  padding: '2px 0',
                }}
              />
              <input
                ref={fileInputRef}
                type="file"
                accept={ACCEPTED_UPLOAD_TYPES}
                disabled={isLoading || isUploading}
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  if (file) void handleFileSelection(file)
                  event.target.value = ''
                }}
                style={{ display: 'none' }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isLoading || isUploading}
                aria-label="Attach a document"
                title="Attach a document"
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  border: 'none',
                  background: palette.surfaceAlt,
                  color: palette.forestDeep,
                  cursor: isLoading || isUploading ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Paperclip style={{ width: 16, height: 16 }} />
              </button>
              <button
                onClick={handleSubmit}
                disabled={isLoading || isUploading || (!input.trim() && !uploadedDocument)}
                aria-label="Send message"
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  border: 'none',
                  background: isLoading || isUploading || (!input.trim() && !uploadedDocument) ? palette.surfaceSunken : palette.forestDeep,
                  cursor: isLoading || isUploading || (!input.trim() && !uploadedDocument) ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  transition: 'background 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  if (!isLoading && !isUploading && (input.trim() || uploadedDocument)) e.currentTarget.style.background = palette.forest
                }}
                onMouseLeave={(e) => {
                  if (!isLoading && !isUploading && (input.trim() || uploadedDocument)) e.currentTarget.style.background = palette.forestDeep
                }}
              >
                {isLoading || isUploading ? (
                  <Loader2 style={{ width: 15, height: 15, color: palette.textMuted, animation: 'spin 1s linear infinite' }} />
                ) : (
                  <Send style={{ width: 15, height: 15, color: !input.trim() && !uploadedDocument ? palette.textMuted : '#FFFFFF' }} />
                )}
              </button>
            </div>
            {attachedFile && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 4px 0', color: palette.textSecondary }}>
                <FileText style={{ width: 15, height: 15, flexShrink: 0, color: palette.forest }} />
                <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 12 }}>
                  {attachedFile.name}
                  <span style={{ color: palette.textMuted }}> · {isUploading ? 'Reading document…' : uploadedDocument?.summary}</span>
                </span>
                <button
                  type="button"
                  onClick={handleRemoveFile}
                  disabled={isUploading || isLoading}
                  aria-label="Remove attached document"
                  title="Remove attached document"
                  style={{ border: 0, background: 'transparent', color: palette.textMuted, cursor: 'pointer', display: 'flex', padding: 3, marginLeft: 'auto' }}
                >
                  <X style={{ width: 15, height: 15 }} />
                </button>
              </div>
            )}
            {uploadError && <p role="alert" style={{ margin: '8px 4px 0', color: palette.clay, fontSize: 12 }}>{uploadError}</p>}
            <p style={{ fontSize: 10.5, textAlign: 'center', marginTop: 10, color: palette.textMuted }}>
              Amategeko AI can make mistakes. Confirm anything important with a licensed advocate.
            </p>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        ::-webkit-scrollbar { width: 5px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(42,41,36,0.12); border-radius: 10px; }
        ::-webkit-scrollbar-thumb:hover { background: rgba(42,41,36,0.22); }
        textarea::placeholder { color: ${palette.textMuted}; }
      `}</style>
    </div>
  )
}