'use client'

/**
 * Amategeko AI — Lawyer workspace (redesign)
 *
 * What changed vs. the old panel
 *  - Home is now an inquiry inbox (master-detail), not a vanity-metrics dashboard.
 *  - Every open inquiry carries a "response rail": a thin bar that drains as the
 *    response window closes. This is the one signature element.
 *  - Citizen contact details stay locked until the lawyer accepts the inquiry.
 *  - No invented numbers. Stats come from loaded data; empty = honest empty state.
 *  - Light + dark theme (tokens are CSS variables — see lawyer-panel-setup.md).
 *  - Keyboard: J/K move · A accept · I ask for details · D decline · / search · T theme · Ctrl/⌘+K palette
 *  - Undo after every response, reply templates (EN/RW/FR), private notes per inquiry
 *
 * Expected tables (see lawyer-panel-setup.md for SQL):
 *   lawyer_profiles (including accepting_leads and linkedin_url)
 *   lead_requests   (new)
 *
 * Fonts (app/layout.tsx):
 *   import { Source_Serif_4, Inter } from 'next/font/google'
 *   const serif = Source_Serif_4({ subsets: ['latin'], variable: '--font-serif' })
 *   const sans  = Inter({ subsets: ['latin'], variable: '--font-sans' })
 *
 * Type scale (px): 11, 12, 13, 14, 15, 18, 22 — spacing on a 4px grid.
 */

import { useCallback, useEffect, useMemo, useRef, useState, FormEvent } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabaseClient'
import {
  getCurrentLawyerApplication,
  updateCurrentLawyerProfile,
  updateLawyerAvailability,
} from '@/lib/lawyerApplications'
import {
  AlertCircle,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  Clock,
  Copy,
  Globe,
  HelpCircle,
  Inbox,
  Lock,
  LogOut,
  MapPin,
  MessageSquare,
  Moon,
  Phone,
  Scale,
  Search,
  Send,
  Share2,
  ShieldCheck,
  Sun,
  UserCheck,
  X,
} from 'lucide-react'

/* ───────────────────────── Types ───────────────────────── */

type View = 'inbox' | 'profile'
type Theme = 'light' | 'dark'
type LeadStatus = 'NEW' | 'ACCEPTED' | 'INFO_REQUESTED' | 'DECLINED'
type InboxTab = 'new' | 'active' | 'all'

interface Citation {
  source: string
  note: string
}

interface Lead {
  id: string
  createdAt: string
  slaDueAt: string
  category: string
  district: string
  language: string
  citizenName: string
  summary: string
  phone: string
  confidence: number | null // 0..1, null = not scored
  citations: Citation[]
  status: LeadStatus
  notes: string
  isSample?: boolean
}

interface LawyerProfileData {
  full_name: string
  rba_number: string
  email: string
  phone: string
  district: string
  specialties: string[]
  languages: string[]
  bio: string
  experience_years: number
  cv_file_name: string
  linkedin_url: string
  accepting_leads: boolean
  status: 'PENDING' | 'APPROVED' | 'DENIED'
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>

/* ───────────────────────── Constants ───────────────────────── */

/** Flip to true locally to preview the design with clearly-labelled sample inquiries. */
const SHOW_SAMPLE_LEADS = false

const fontSerif = 'var(--font-serif), "Source Serif 4", Georgia, "Times New Roman", serif'
const fontSans = 'var(--font-sans), "Inter", -apple-system, "Segoe UI", sans-serif'

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-paper'

const SPECIALTY_OPTIONS = ['Land law', 'Succession / inheritance', 'Family law', 'Commercial law', 'Criminal law']
const LANGUAGE_OPTIONS = ['Kinyarwanda', 'English', 'Français']
const DISTRICT_OPTIONS = [
  'Kigali / Gasabo',
  'Kigali / Nyarugenge',
  'Kigali / Kicukiro',
  'Northern Province / Musanze',
  'Southern Province / Huye',
  'Eastern Province / Rwamagana',
  'Western Province / Rubavu',
]

const HOUR = 3_600_000

/* ───────────────────────── Helpers ───────────────────────── */

function mapLead(r: Row): Lead {
  const created = r.created_at || new Date().toISOString()
  const status: LeadStatus = ['NEW', 'ACCEPTED', 'INFO_REQUESTED', 'DECLINED'].includes(r.status)
    ? r.status
    : 'NEW'
  return {
    id: String(r.id),
    createdAt: created,
    slaDueAt: r.sla_due_at || new Date(new Date(created).getTime() + 24 * HOUR).toISOString(),
    category: r.category || 'General inquiry',
    district: r.district || 'District not given',
    language: r.language || 'Kinyarwanda',
    citizenName: r.citizen_first_name || 'Citizen',
    summary: r.summary || '',
    phone: status === 'ACCEPTED' ? r.phone || '' : '', // never hold the number client-side before accept
    confidence: typeof r.confidence === 'number' ? r.confidence : null,
    citations: Array.isArray(r.citations) ? r.citations : [],
    status,
    notes: r.lawyer_notes || '',
  }
}

function sampleLeads(): Lead[] {
  const now = Date.now()
  return [
    {
      id: 's1',
      createdAt: new Date(now - 2 * HOUR).toISOString(),
      slaDueAt: new Date(now + 3.5 * HOUR).toISOString(),
      category: 'Land law',
      district: 'Kigali / Gasabo',
      language: 'Kinyarwanda',
      citizenName: 'Claudine',
      summary:
        'Sample inquiry: a neighbour has built past the agreed boundary of my plot. I have the land title in my name and my husband is abroad. I want to know whether I need his consent before starting a case.',
      phone: '',
      confidence: 0.86,
      citations: [{ source: 'Sample citation · land law', note: 'Placeholder — real citations come from the intake pipeline.' }],
      status: 'NEW',
      notes: '',
      isSample: true,
    },
    {
      id: 's2',
      createdAt: new Date(now - 7 * HOUR).toISOString(),
      slaDueAt: new Date(now + 17 * HOUR).toISOString(),
      category: 'Succession / inheritance',
      district: 'Kigali / Kicukiro',
      language: 'English',
      citizenName: 'Eric',
      summary:
        'Sample inquiry: my father died without a written will. Three siblings disagree on how to divide the family house. We have tried a family meeting twice.',
      phone: '',
      confidence: 0.62,
      citations: [],
      status: 'NEW',
      notes: '',
      isSample: true,
    },
    {
      id: 's3',
      createdAt: new Date(now - 26 * HOUR).toISOString(),
      slaDueAt: new Date(now - 2 * HOUR).toISOString(),
      category: 'Commercial law',
      district: 'Kigali / Nyarugenge',
      language: 'Français',
      citizenName: 'Aline',
      summary: 'Sample inquiry: a supplier has not delivered goods I prepaid for. I need a demand letter.',
      phone: '',
      confidence: null,
      citations: [],
      status: 'NEW',
      notes: '',
      isSample: true,
    },
  ]
}

function slaState(lead: Lead, now: number) {
  const due = new Date(lead.slaDueAt).getTime()
  const start = new Date(lead.createdAt).getTime()
  const left = due - now
  const total = Math.max(due - start, 1)
  const frac = Math.min(Math.max(left / total, 0), 1)
  return { left, frac, overdue: left <= 0 }
}

function fmtLeft(ms: number) {
  if (ms <= 0) return 'Overdue'
  const m = Math.floor(ms / 60_000)
  const h = Math.floor(m / 60)
  if (h >= 24) return `${Math.floor(h / 24)}d ${h % 24}h left`
  if (h > 0) return `${h}h ${m % 60}m left`
  return `${Math.max(m, 1)}m left`
}

function fmtAgo(iso: string, now: number) {
  const m = Math.floor((now - new Date(iso).getTime()) / 60_000)
  if (m < 1) return 'Just now'
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

function confidenceBand(c: number | null) {
  if (c === null) return { label: 'Not scored', ring: 'stroke-muted', text: 'text-muted' }
  if (c >= 0.75) return { label: 'Strong match', ring: 'stroke-success', text: 'text-success-text' }
  if (c >= 0.5) return { label: 'Partial match', ring: 'stroke-warn', text: 'text-warn-text' }
  return { label: 'Weak match', ring: 'stroke-danger', text: 'text-danger' }
}

function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(t)
  }, [intervalMs])
  return now
}

function isTypingTarget(t: EventTarget | null) {
  const el = t as HTMLElement | null
  if (!el) return false
  const tag = el.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable
}

function maskPhone() {
  return '+250 7•• ••• •••'
}

/* ───────────────────────── Page ───────────────────────── */

export default function LawyerPanel() {
  const now = useNow()

  const [theme, setTheme] = useState<Theme>('light')
  const [view, setView] = useState<View>('inbox')
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null)
  const [askOpen, setAskOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)

  const [leads, setLeads] = useState<Lead[]>([])
  const [leadsError, setLeadsError] = useState<string | null>(null)
  const [tab, setTab] = useState<InboxTab>('new')
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [mobileDetail, setMobileDetail] = useState(false)

  const [profile, setProfile] = useState<LawyerProfileData>({
    full_name: '',
    rba_number: '',
    email: '',
    phone: '',
    district: DISTRICT_OPTIONS[0],
    specialties: [],
    languages: [],
    bio: '',
    experience_years: 0,
    cv_file_name: '',
    linkedin_url: '',
    accepting_leads: true,
    status: 'PENDING',
  })
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const searchRef = useRef<HTMLInputElement>(null)
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const flash = useCallback((msg: string, undo?: () => void) => {
    setToast({ msg, undo })
    if (toastTimer.current) clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(null), undo ? 6500 : 3200)
  }, [])

  /* Theme persistence — storage can fail (private mode), so guard it */
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem('lawyer-panel-theme') as Theme | null
      if (stored === 'light' || stored === 'dark') setTheme(stored)
      else if (window.matchMedia('(prefers-color-scheme: dark)').matches) setTheme('dark')
    } catch {
      /* keep default */
    }
  }, [])

  const toggleTheme = useCallback(() => {
    setTheme((t) => {
      const next: Theme = t === 'dark' ? 'light' : 'dark'
      try {
        window.localStorage.setItem('lawyer-panel-theme', next)
      } catch {
        /* ignore */
      }
      return next
    })
  }, [])

  /* Data */
  const loadLeads = useCallback(
    async (userId: string) => {
      setLeadsError(null)
      // Tip: point this at a view that omits `phone` until status = ACCEPTED (see setup notes).
      const { data, error } = await supabase
        .from('lawyer_profiles')
        .select('*')
        .eq('lawyer_user_id', userId)
        .order('created_at', { ascending: false })
        .limit(100)

      if (error) {
        setLeadsError("We couldn't load your inquiries.")
        setLeads(SHOW_SAMPLE_LEADS ? sampleLeads() : [])
        return
      }
      const mapped = (data || []).map(mapLead)
      setLeads(mapped.length === 0 && SHOW_SAMPLE_LEADS ? sampleLeads() : mapped)
    },
    []
  )

  useEffect(() => {
    async function init() {
      try {
        const { user, application, error } = await getCurrentLawyerApplication()
        if (error) throw error
        if (!user) {
          window.location.href = '/auth'
          return
        }

        if (application) {
          setProfile({
            full_name: application.fullName || '',
            rba_number: application.rbaNumber || 'PENDING_RBA',
            email: application.email || user.email || '',
            phone: application.phone || '',
            district: application.district || DISTRICT_OPTIONS[0],
            specialties: application.specialties,
            languages: application.languages,
            bio: application.bio,
            experience_years: application.experienceYears,
            cv_file_name: application.cvFileName || '',
            linkedin_url: application.linkedinUrl,
            accepting_leads: application.acceptingLeads,
            status: application.status,
          })
        }
        await loadLeads(user.id)
      } catch (err) {
        console.error('Workspace load failed:', err)
        setFormError(err instanceof Error ? err.message : 'We could not load your profile.')
      } finally {
        setLoading(false)
      }
    }
    init()
  }, [loadLeads])

  /* Derived lists */
  const counts = useMemo(() => {
    const open = leads.filter((l) => l.status === 'NEW')
    return {
      open: open.length,
      dueSoon: open.filter((l) => slaState(l, now).left < 6 * HOUR).length,
      responded: leads.filter((l) => l.status !== 'NEW').length,
    }
  }, [leads, now])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return leads
      .filter((l) =>
        tab === 'new' ? l.status === 'NEW' : tab === 'active' ? l.status === 'ACCEPTED' || l.status === 'INFO_REQUESTED' : true
      )
      .filter((l) => !q || `${l.category} ${l.district} ${l.summary} ${l.citizenName}`.toLowerCase().includes(q))
      .sort((a, b) =>
        a.status === 'NEW' && b.status === 'NEW'
          ? new Date(a.slaDueAt).getTime() - new Date(b.slaDueAt).getTime()
          : new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )
  }, [leads, tab, query])

  const selected = useMemo(() => leads.find((l) => l.id === selectedId) || null, [leads, selectedId])

  // keep a valid selection on desktop
  useEffect(() => {
    if (visible.length === 0) return
    if (!selectedId || !visible.some((l) => l.id === selectedId)) setSelectedId(visible[0].id)
  }, [visible, selectedId])

  /* Actions — optimistic, reverted on failure, undoable for a few seconds */
  const persistStatus = useCallback(async (id: string, status: LeadStatus, extra: Row = {}) => {
    return supabase
      .from('lawyer_profiles')
      .update({ status, responded_at: status === 'NEW' ? null : new Date().toISOString(), ...extra })
      .eq('id', id)
      .select('phone')
      .maybeSingle()
  }, [])

  const act = useCallback(
    async (id: string, status: Exclude<LeadStatus, 'NEW'>, message?: string) => {
      const target = leads.find((l) => l.id === id)
      if (!target || target.status === status) return
      const previous = target.status

      const undo = async () => {
        setLeads((ls) => ls.map((l) => (l.id === id ? { ...l, status: previous, phone: '' } : l)))
        if (target.isSample) return flash('Undone.')
        const { error } = await persistStatus(id, previous)
        flash(error ? "Couldn't undo that. Refresh to see the current status." : 'Undone.')
      }

      setLeads((ls) => ls.map((l) => (l.id === id ? { ...l, status } : l)))
      flash(
        status === 'ACCEPTED'
          ? 'Accepted. Contact details unlocked.'
          : status === 'INFO_REQUESTED'
            ? 'Details requested from the citizen.'
            : 'Declined. The inquiry was released to other advocates.',
        undo
      )
      if (target.isSample) return

      const { data, error } = await persistStatus(id, status, message ? { info_request_message: message } : {})
      if (error) {
        setLeads((ls) => ls.map((l) => (l.id === id ? { ...l, status: previous } : l)))
        flash("Couldn't save that. Your change was undone.")
        return
      }
      if (status === 'ACCEPTED' && data?.phone) {
        setLeads((ls) => ls.map((l) => (l.id === id ? { ...l, phone: data.phone } : l)))
      }
    },
    [leads, flash, persistStatus]
  )

  const saveNotes = useCallback(
    async (id: string, notes: string) => {
      const target = leads.find((l) => l.id === id)
      if (!target || target.notes === notes) return
      setLeads((ls) => ls.map((l) => (l.id === id ? { ...l, notes } : l)))
      if (target.isSample) return
      const { error } = await supabase.from('lawyer_profiles').update({ lawyer_notes: notes }).eq('id', id)
      flash(error ? "Couldn't save your note." : 'Note saved.')
    },
    [leads, flash]
  )

  const toggleAccepting = useCallback(async () => {
    const next = !profile.accepting_leads
    setProfile((p) => ({ ...p, accepting_leads: next }))
    try {
      const { application, error } = await updateLawyerAvailability(next)
      if (error) throw error
      if (!application) throw new Error('Availability update returned no lawyer application.')
      setProfile((p) => ({ ...p, accepting_leads: application.acceptingLeads }))
      flash(next ? 'You are accepting new inquiries.' : 'Paused. No new inquiries will be routed to you.')
    } catch (err) {
      console.error('Availability update failed:', err)
      setProfile((p) => ({ ...p, accepting_leads: !next }))
      flash("Couldn't change availability. Try again.")
    }
  }, [profile.accepting_leads, flash])

  /* Keyboard shortcuts */
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((o) => !o)
        return
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (askOpen || paletteOpen) return
      if (isTypingTarget(e.target)) {
        if (e.key === 'Escape') (e.target as HTMLElement).blur()
        return
      }
      const k = e.key.toLowerCase()
      if (k === 't') return toggleTheme()
      if (view !== 'inbox') return
      if (k === '/') {
        e.preventDefault()
        return searchRef.current?.focus()
      }
      if (k === 'j' || k === 'k') {
        const i = visible.findIndex((l) => l.id === selectedId)
        const next = visible[Math.min(Math.max(i + (k === 'j' ? 1 : -1), 0), visible.length - 1)]
        if (next) setSelectedId(next.id)
        return
      }
      if (selected && selected.status === 'NEW') {
        if (k === 'a') act(selected.id, 'ACCEPTED')
        if (k === 'i') {
          e.preventDefault()
          setAskOpen(true)
        }
        if (k === 'd') act(selected.id, 'DECLINED')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [view, visible, selected, selectedId, act, toggleTheme, askOpen, paletteOpen])

  /* Profile */
  function toggleFromList(field: 'specialties' | 'languages', value: string) {
    setProfile((p) => ({
      ...p,
      [field]: p[field].includes(value) ? p[field].filter((v) => v !== value) : [...p[field], value],
    }))
  }

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault()
    setFormError(null)
    setSaved(false)
    setSaving(true)
    try {
      const { application, error } = await updateCurrentLawyerProfile({
        fullName: profile.full_name,
        rbaNumber: profile.rba_number,
        phone: profile.phone,
        district: profile.district,
        specialties: profile.specialties,
        languages: profile.languages,
        bio: profile.bio,
        experienceYears: profile.experience_years,
        cvFileName: profile.cv_file_name,
        linkedinUrl: profile.linkedin_url,
      })
      if (error) throw error
      if (!application) throw new Error('Profile update returned no lawyer application.')
      setProfile((current) => ({
        ...current,
        status: application.status,
        accepting_leads: application.acceptingLeads,
      }))
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save changes')
    } finally {
      setSaving(false)
    }
  }

  function copyPublicLink() {
    navigator.clipboard
      .writeText(`${window.location.origin}/network?lawyer=${encodeURIComponent(profile.rba_number)}`)
      .then(() => {
        setCopied(true)
        setTimeout(() => setCopied(false), 2500)
      })
      .catch(() => flash("Couldn't copy the link."))
  }

  async function handleSignOut() {
    await supabase.auth.signOut()
    window.location.href = '/auth'
  }

  const nextDue = useMemo(
    () =>
      leads
        .filter((l) => l.status === 'NEW')
        .sort((a, b) => new Date(a.slaDueAt).getTime() - new Date(b.slaDueAt).getTime())[0] || null,
    [leads]
  )

  const greeting = useMemo(() => {
    const h = new Date(now).getHours()
    const part = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
    const first = profile.full_name.trim().split(' ')[0]
    return first ? `${part}, Maître ${first}` : part
  }, [now, profile.full_name])

  const commands: Cmd[] = [
    { id: 'c-inbox', group: 'Go to', label: 'Inquiries', icon: <Inbox className="h-4 w-4" />, run: () => { setView('inbox'); setMobileDetail(false) } },
    { id: 'c-profile', group: 'Go to', label: 'Public card & profile', icon: <UserCheck className="h-4 w-4" />, run: () => setView('profile') },
    { id: 'c-chat', group: 'Go to', label: 'Legal research chat', icon: <Scale className="h-4 w-4" />, run: () => { window.location.href = '/chat' } },
    { id: 'c-avail', group: 'Do', label: profile.accepting_leads ? 'Pause new inquiries' : 'Resume new inquiries', icon: <Clock className="h-4 w-4" />, run: toggleAccepting },
    { id: 'c-theme', group: 'Do', label: theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme', hint: 'T', icon: theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />, run: toggleTheme },
    { id: 'c-copy', group: 'Do', label: 'Copy my public profile link', icon: <Copy className="h-4 w-4" />, run: copyPublicLink },
  ]

  const completeness = useMemo(() => {
    const checks: { ok: boolean; todo: string }[] = [
      { ok: !!profile.full_name.trim(), todo: 'Add your full name' },
      { ok: !!profile.phone.trim(), todo: 'Add a phone / WhatsApp number' },
      { ok: profile.specialties.length > 0, todo: 'Pick at least one specialty' },
      { ok: profile.languages.length > 0, todo: 'Pick the languages you work in' },
      { ok: profile.bio.trim().length >= 40, todo: 'Write a practice summary (40+ characters)' },
      { ok: !!profile.cv_file_name, todo: 'Attach your CV' },
      { ok: !!profile.linkedin_url.trim(), todo: 'Add a professional profile link' },
    ]
    const done = checks.filter((c) => c.ok).length
    return { pct: Math.round((done / checks.length) * 100), todos: checks.filter((c) => !c.ok).map((c) => c.todo) }
  }, [profile])

  /* ── Loading ── */
  if (loading) {
    return (
      <div data-theme={theme} className="flex h-[100dvh] items-center justify-center bg-paper">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-brand motion-reduce:animate-none" />
          <p className="text-[12px] text-muted">Loading your workspace…</p>
        </div>
      </div>
    )
  }

  const verified = profile.status === 'APPROVED'

  return (
    <div data-theme={theme} style={{ fontFamily: fontSans }} className="flex h-[100dvh] overflow-hidden bg-paper text-ink">
      {/* ───────── Sidebar (desktop) ───────── */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-line bg-paper-raised lg:flex">
        <div>
          <div className="flex items-center gap-3 border-b border-line p-4">
            <div
              style={{ fontFamily: fontSerif }}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand text-[15px] text-white"
            >
              A
            </div>
            <div className="min-w-0">
              <div className="truncate text-[13px] font-semibold leading-none">Amategeko AI</div>
              <div className="mt-1.5 truncate text-[11px] leading-none text-muted">Lawyer workspace</div>
            </div>
          </div>

          <nav className="space-y-1 p-3" aria-label="Workspace">
            <NavButton active={view === 'inbox'} onClick={() => setView('inbox')} icon={<Inbox className="h-4 w-4 shrink-0" />}>
              Inquiries
              {counts.open > 0 && (
                <span className="ml-auto rounded-full bg-brand px-2 py-0.5 text-[11px] font-medium leading-none text-white">
                  {counts.open}
                </span>
              )}
            </NavButton>
            <NavButton active={view === 'profile'} onClick={() => setView('profile')} icon={<UserCheck className="h-4 w-4 shrink-0" />}>
              Public card &amp; profile
              {completeness.pct < 100 && (
                <span className="ml-auto text-[11px] font-normal text-brand-text">{completeness.pct}%</span>
              )}
            </NavButton>
            <Link
              href="/chat"
              className={`flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-[13px] font-medium text-muted transition hover:bg-paper-hover hover:text-ink ${FOCUS}`}
            >
              <Scale className="h-4 w-4 shrink-0" />
              Legal research chat
            </Link>
          </nav>
        </div>

        <div className="space-y-4 border-t border-line p-4">
          <div className="space-y-2 rounded-lg border border-line bg-paper-sunken p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] leading-none text-muted">Verification</span>
              <span
                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium leading-none ${
                  verified ? 'bg-success-tint text-success-text' : 'bg-warn-tint text-warn-text'
                }`}
              >
                {verified ? <ShieldCheck size={11} /> : <Clock size={11} />}
                {verified ? 'Verified & listed' : 'Pending review'}
              </span>
            </div>
            <p className="text-[11px] leading-[1.5] text-muted">
              {verified
                ? 'Citizens in your district can find and contact you.'
                : 'We are checking your number against the Rwanda Bar Association roll. You can still prepare your profile.'}
            </p>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-[13px] font-medium leading-tight">{profile.full_name || 'Your name'}</p>
              <p style={{ fontFamily: fontSerif }} className="mt-0.5 truncate text-[11px] leading-tight text-brand-text">
                {profile.rba_number || 'RBA number pending'}
              </p>
            </div>
            <button
              onClick={handleSignOut}
              title="Sign out"
              aria-label="Sign out"
              className={`shrink-0 rounded-md p-2 text-muted transition hover:bg-paper-hover hover:text-danger ${FOCUS}`}
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* ───────── Main column ───────── */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-line bg-paper/90 px-4 backdrop-blur sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            {view === 'inbox' && mobileDetail && (
              <button
                onClick={() => setMobileDetail(false)}
                aria-label="Back to inquiries"
                className={`rounded-md p-2 text-muted hover:bg-paper-hover lg:hidden ${FOCUS}`}
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            )}
            <div className="min-w-0">
              <h1 style={{ fontFamily: fontSerif }} className="truncate text-[18px] font-semibold leading-tight">
                {view === 'inbox' ? 'Inquiries' : 'Public card & profile'}
              </h1>
              <p className="mt-0.5 hidden truncate text-[12px] leading-tight text-muted sm:block">{greeting}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => setPaletteOpen(true)}
              aria-label="Open command palette"
              className={`hidden items-center gap-2 rounded-md border border-line bg-paper-sunken py-2 pl-3 pr-2 text-[12px] text-muted transition hover:border-line-hover hover:text-ink md:flex ${FOCUS}`}
            >
              <Search className="h-3.5 w-3.5" />
              Search or jump to…
              <kbd className="rounded border border-line px-1.5 py-0.5 text-[11px] leading-none">Ctrl K</kbd>
            </button>
            <button
              role="switch"
              aria-checked={profile.accepting_leads}
              onClick={toggleAccepting}
              className={`inline-flex items-center gap-2 rounded-full border border-line bg-paper-sunken py-1.5 pl-3 pr-1.5 text-[12px] font-medium leading-none transition hover:border-line-hover ${FOCUS}`}
            >
              <span className="hidden sm:inline">{profile.accepting_leads ? 'Accepting inquiries' : 'Paused'}</span>
              <span className="sm:hidden">{profile.accepting_leads ? 'On' : 'Off'}</span>
              <span
                className={`relative h-5 w-9 rounded-full transition ${profile.accepting_leads ? 'bg-brand' : 'bg-line-hover'}`}
              >
                <span
                  className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${
                    profile.accepting_leads ? 'left-[18px]' : 'left-0.5'
                  }`}
                />
              </span>
            </button>

            <button
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title="Toggle theme (T)"
              className={`rounded-md border border-line p-2 text-muted transition hover:border-line-hover hover:text-ink ${FOCUS}`}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {/* ───────── Inbox ───────── */}
        {view === 'inbox' && (
          <div className="flex min-h-0 flex-1 flex-col pb-14 lg:pb-0">
            {/* Honest summary strip */}
            <div className="grid shrink-0 grid-cols-2 border-b border-line bg-paper-raised sm:grid-cols-4">
              <Stat label="Waiting for you" value={String(counts.open)} />
              <Stat
                label="Due in under 6h"
                value={String(counts.dueSoon)}
                tone={counts.dueSoon > 0 ? 'text-warn-text' : 'text-ink'}
              />
              <Stat label="Responded" value={String(counts.responded)} />
              <button
                onClick={() => setView('profile')}
                className={`flex items-center gap-3 border-t border-line px-5 py-3 text-left transition hover:bg-paper-hover sm:border-t-0 sm:border-l ${FOCUS}`}
              >
                <Ring value={completeness.pct / 100} label={`Profile ${completeness.pct}% complete`} ringClass="stroke-brand">
                  <span className="text-[11px] font-medium">{completeness.pct}</span>
                </Ring>
                <span className="min-w-0">
                  <span className="block text-[11px] leading-none text-muted">Profile completeness</span>
                  <span className="mt-1.5 block truncate text-[12px] leading-none text-ink">
                    {completeness.todos[0] || 'Complete'}
                  </span>
                </span>
              </button>
            </div>

            {nextDue && (
              <button
                onClick={() => {
                  setTab('new')
                  setSelectedId(nextDue.id)
                  setMobileDetail(true)
                }}
                className={`group flex w-full shrink-0 items-center gap-3 border-b border-line bg-brand-tint px-5 py-2.5 text-left text-[13px] transition hover:brightness-95 ${FOCUS}`}
              >
                <Clock className="h-4 w-4 shrink-0 text-brand-text" />
                <span className="min-w-0 truncate text-ink">
                  <strong className="font-medium">Next due:</strong> {nextDue.category} from {nextDue.citizenName} ·{' '}
                  {fmtLeft(slaState(nextDue, now).left)}
                </span>
                <span className="ml-auto shrink-0 font-medium text-brand-text transition group-hover:translate-x-0.5">Open →</span>
              </button>
            )}

            {/* Master / detail */}
            <div className="grid min-h-0 flex-1 lg:grid-cols-[380px_1fr]">
              {/* List */}
              <section
                aria-label="Inquiry list"
                className={`min-h-0 flex-col border-r border-line bg-paper ${mobileDetail ? 'hidden lg:flex' : 'flex'}`}
              >
                <div className="space-y-3 border-b border-line p-3">
                  <label className="relative block">
                    <span className="sr-only">Search inquiries</span>
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
                    <input
                      ref={searchRef}
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search by topic, district, name"
                      className={`w-full rounded-md border border-line bg-paper-sunken py-2.5 pl-9 pr-9 text-[13px] text-ink outline-none transition placeholder:text-muted hover:border-line-hover ${FOCUS}`}
                    />
                    <kbd className="absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-line px-1.5 py-0.5 text-[11px] leading-none text-muted lg:block">
                      /
                    </kbd>
                  </label>

                  <div role="tablist" aria-label="Filter inquiries" className="flex gap-1">
                    {(
                      [
                        ['new', 'New'],
                        ['active', 'In progress'],
                        ['all', 'All'],
                      ] as [InboxTab, string][]
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        role="tab"
                        aria-selected={tab === id}
                        onClick={() => setTab(id)}
                        className={`rounded-md px-3 py-1.5 text-[12px] font-medium transition ${FOCUS} ${
                          tab === id ? 'bg-brand-tint text-brand-text' : 'text-muted hover:bg-paper-hover'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {leadsError && (
                  <div className="m-3 flex items-start gap-2.5 rounded-md border border-danger-border bg-danger-tint p-3 text-[12px] leading-[1.5] text-danger">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      {leadsError}{' '}
                      <button
                        className="font-medium underline"
                        onClick={async () => {
                          const {
                            data: { user },
                          } = await supabase.auth.getUser()
                          if (user) loadLeads(user.id)
                        }}
                      >
                        Try again
                      </button>
                    </span>
                  </div>
                )}

                <ul className="min-h-0 flex-1 overflow-y-auto">
                  {visible.map((l) => (
                    <LeadRow
                      key={l.id}
                      lead={l}
                      now={now}
                      active={l.id === selectedId}
                      onSelect={() => {
                        setSelectedId(l.id)
                        setMobileDetail(true)
                      }}
                    />
                  ))}
                  {visible.length === 0 && !leadsError && (
                    <li className="p-6 text-[13px] leading-[1.6] text-muted">
                      {leads.length > 0 && tab === 'new' && !query ? (
                        <div className="py-6 text-center">
                          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-success-tint text-success">
                            <CheckCircle2 className="h-6 w-6" />
                          </span>
                          <p className="mt-3 text-[14px] font-medium text-ink">You're all caught up</p>
                          <p className="mt-1">Every new inquiry has a response. Nice work.</p>
                        </div>
                      ) : leads.length === 0 ? (
                        <>
                          <p className="font-medium text-ink">No inquiries yet</p>
                          <p className="mt-1">
                            Citizens are matched by district, specialty and language. A complete profile is the fastest way
                            to start receiving them.
                          </p>
                          <button
                            onClick={() => setView('profile')}
                            className={`mt-3 rounded-md bg-brand px-4 py-2.5 text-[13px] font-medium text-white transition hover:bg-brand-hover ${FOCUS}`}
                          >
                            Complete your profile
                          </button>
                        </>
                      ) : (
                        <p>Nothing matches this filter.</p>
                      )}
                    </li>
                  )}
                </ul>
              </section>

              {/* Detail */}
              <section
                aria-label="Inquiry detail"
                className={`min-h-0 flex-col bg-paper ${mobileDetail ? 'flex' : 'hidden lg:flex'}`}
              >
                {selected ? (
                  <LeadDetail
                    key={selected.id}
                    lead={selected}
                    now={now}
                    profile={profile}
                    onAct={(s) => act(selected.id, s)}
                    onAsk={() => setAskOpen(true)}
                    onSaveNotes={(n) => saveNotes(selected.id, n)}
                    flash={flash}
                  />
                ) : (
                  <div className="grid flex-1 place-items-center p-8 text-center">
                    <div className="max-w-xs">
                      <Inbox className="mx-auto h-6 w-6 text-muted" />
                      <p className="mt-3 text-[14px] font-medium">Select an inquiry</p>
                      <p className="mt-1 text-[13px] leading-[1.6] text-muted">
                        Use J and K to move through the list, then A, I or D to respond.
                      </p>
                    </div>
                  </div>
                )}
              </section>
            </div>
          </div>
        )}

        {/* ───────── Profile ───────── */}
        {view === 'profile' && (
          <main className="min-h-0 flex-1 overflow-y-auto pb-14 lg:pb-0">
            <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-start gap-6 p-4 sm:p-8 lg:grid-cols-3">
              <div className="space-y-6 lg:col-span-2">
                {completeness.todos.length > 0 && (
                  <div className="flex items-center gap-4 rounded-lg border border-line bg-paper-raised p-5">
                    <Ring value={completeness.pct / 100} size={56} stroke={5} label={`Profile ${completeness.pct}% complete`} ringClass="stroke-brand">
                      <span className="text-[13px] font-semibold">{completeness.pct}%</span>
                    </Ring>
                    <div className="min-w-0">
                      <p className="text-[14px] font-medium leading-tight">Finish your card to get matched</p>
                      <p className="mt-1 text-[12px] leading-[1.5] text-muted">
                        Next: {completeness.todos.slice(0, 2).join(' · ')}
                      </p>
                    </div>
                  </div>
                )}

                <div className="rounded-lg border border-line bg-paper-raised p-5 sm:p-6">
                  <div className="mb-6 flex items-center justify-between gap-4 border-b border-line pb-5">
                    <div>
                      <h2 style={{ fontFamily: fontSerif }} className="text-[18px] font-semibold leading-tight">
                        Public advocate profile
                      </h2>
                      <p className="mt-1 text-[12px] leading-tight text-muted">
                        Citizens see this once your account is verified.
                      </p>
                    </div>
                    {saved && (
                      <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-success-tint px-3 py-1.5 text-[12px] font-medium leading-none text-success-text">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                        Saved
                      </span>
                    )}
                  </div>

                  {formError && (
                    <div
                      role="alert"
                      className="mb-5 flex items-start gap-2.5 rounded-md border border-danger-border bg-danger-tint p-3.5 text-[13px] leading-[1.5] text-danger"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      {formError}
                    </div>
                  )}

                  <form onSubmit={handleSaveProfile} className="space-y-5">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <FormField label="Full name" htmlFor="f-name">
                        <input
                          id="f-name"
                          value={profile.full_name}
                          onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                          className={inputCls}
                        />
                      </FormField>
                      <FormField label="RBA roll number" hint="Set during verification. Contact support to correct it." htmlFor="f-rba">
                        <input
                          id="f-rba"
                          disabled
                          value={profile.rba_number}
                          style={{ fontFamily: fontSerif }}
                          className="w-full cursor-not-allowed rounded-md border border-line bg-paper-disabled p-3 text-[13px] text-muted"
                        />
                      </FormField>
                      <FormField label="Office district" htmlFor="f-district">
                        <select
                          id="f-district"
                          value={profile.district}
                          onChange={(e) => setProfile({ ...profile, district: e.target.value })}
                          className={inputCls}
                        >
                          {DISTRICT_OPTIONS.map((d) => (
                            <option key={d} className="bg-paper-raised text-ink">
                              {d}
                            </option>
                          ))}
                        </select>
                      </FormField>
                      <FormField label="Direct call & WhatsApp" htmlFor="f-phone">
                        <input
                          id="f-phone"
                          value={profile.phone}
                          onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                          placeholder="+250 788 123 456"
                          className={inputCls}
                        />
                      </FormField>
                    </div>

                    <FormField label="Specialties">
                      <div className="flex flex-wrap gap-2">
                        {SPECIALTY_OPTIONS.map((s) => (
                          <ToggleChip key={s} label={s} active={profile.specialties.includes(s)} onClick={() => toggleFromList('specialties', s)} />
                        ))}
                      </div>
                    </FormField>

                    <FormField label="Languages">
                      <div className="flex flex-wrap gap-2">
                        {LANGUAGE_OPTIONS.map((l) => (
                          <ToggleChip key={l} label={l} active={profile.languages.includes(l)} onClick={() => toggleFromList('languages', l)} />
                        ))}
                      </div>
                    </FormField>

                    <FormField label="Professional profile link (optional)" htmlFor="f-link">
                      <input
                        id="f-link"
                        value={profile.linkedin_url}
                        onChange={(e) => setProfile({ ...profile, linkedin_url: e.target.value })}
                        placeholder="https://linkedin.com/in/…"
                        className={inputCls}
                      />
                    </FormField>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <FormField label="Years of experience" htmlFor="f-exp">
                        <input
                          id="f-exp"
                          type="number"
                          min={0}
                          max={60}
                          value={profile.experience_years}
                          onChange={(e) => setProfile({ ...profile, experience_years: Number(e.target.value) || 0 })}
                          className={inputCls}
                        />
                      </FormField>
                      <FormField label="CV / Resume" htmlFor="f-cv">
                        <input
                          id="f-cv"
                          type="file"
                          accept=".pdf,.doc,.docx"
                          onChange={(e) =>
                            setProfile({ ...profile, cv_file_name: e.target.files?.[0]?.name || profile.cv_file_name })
                          }
                          className={`w-full rounded-md border border-line bg-paper-sunken p-2.5 text-[12px] text-muted outline-none transition file:mr-3 file:rounded file:border-0 file:bg-brand file:px-2.5 file:py-1.5 file:text-[11px] file:font-medium file:text-white hover:border-line-hover ${FOCUS}`}
                        />
                      </FormField>
                    </div>

                    {profile.cv_file_name && (
                      <div className="rounded-md border border-line bg-success-tint px-3 py-2 text-[12px] leading-tight text-success-text">
                        Attached CV: {profile.cv_file_name}
                      </div>
                    )}

                    <FormField label="Practice summary" htmlFor="f-bio">
                      <textarea
                        id="f-bio"
                        rows={4}
                        value={profile.bio}
                        onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                        placeholder="The matters you take on, for example land title transfers, boundary disputes, succession."
                        className={`${inputCls} leading-[1.6]`}
                      />
                    </FormField>

                    <button
                      type="submit"
                      disabled={saving}
                      className={`rounded-md bg-brand px-6 py-3 text-[13px] font-medium text-white transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS}`}
                    >
                      {saving ? 'Saving…' : 'Save profile'}
                    </button>
                  </form>
                </div>
              </div>

              {/* Preview */}
              <div className="space-y-4 lg:sticky lg:top-6">
                <p className="text-[11px] font-medium leading-none text-muted">What citizens see</p>
                <div className="space-y-4 rounded-lg border border-line bg-paper-raised p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 style={{ fontFamily: fontSerif }} className="truncate text-[15px] font-semibold leading-tight">
                        {profile.full_name || 'Your name'}
                      </h3>
                      <p style={{ fontFamily: fontSerif }} className="mt-1 truncate text-[12px] leading-tight text-brand-text">
                        {profile.rba_number}
                      </p>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium leading-none ${
                        verified ? 'bg-success-tint text-success-text' : 'bg-warn-tint text-warn-text'
                      }`}
                    >
                      {verified ? <ShieldCheck className="h-3 w-3 shrink-0" /> : <Clock className="h-3 w-3 shrink-0" />}
                      {verified ? 'RBA registered' : 'Pending review'}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {profile.specialties.length ? (
                      profile.specialties.map((s) => (
                        <span key={s} className="rounded border border-line bg-paper-sunken px-2 py-1 text-[11px] leading-none text-ink">
                          {s}
                        </span>
                      ))
                    ) : (
                      <span className="text-[12px] leading-tight text-muted">No specialties selected yet</span>
                    )}
                  </div>

                  <div className="space-y-2 border-t border-line pt-3 text-[13px] text-muted">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-text" />
                      <span className="truncate">{profile.district}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Globe className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{profile.languages.join(', ') || 'No languages selected'}</span>
                    </div>
                  </div>

                  <p className="rounded-md border border-line bg-paper-sunken p-3 text-[13px] leading-[1.6] text-ink-body">
                    {profile.bio || 'Your practice summary will appear here.'}
                  </p>

                  <div className="flex gap-2 border-t border-line pt-3">
                    <button
                      onClick={copyPublicLink}
                      className={`flex flex-1 items-center justify-center gap-2 rounded-md bg-brand py-2.5 text-[12px] font-medium text-white transition hover:bg-brand-hover ${FOCUS}`}
                    >
                      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {copied ? 'Link copied' : 'Copy profile link'}
                    </button>
                    <span className="grid place-items-center rounded-md border border-line px-3 text-muted" aria-hidden>
                      <Share2 className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </main>
        )}
      </div>

      {/* ───────── Mobile bottom nav ───────── */}
      <nav
        aria-label="Workspace"
        className="fixed inset-x-0 bottom-0 z-20 grid h-14 grid-cols-3 border-t border-line bg-paper-raised lg:hidden"
      >
        <button
          onClick={() => {
            setView('inbox')
            setMobileDetail(false)
          }}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] ${view === 'inbox' ? 'text-brand-text' : 'text-muted'} ${FOCUS}`}
        >
          <Inbox className="h-4 w-4" />
          Inquiries{counts.open > 0 ? ` (${counts.open})` : ''}
        </button>
        <button
          onClick={() => setView('profile')}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] ${view === 'profile' ? 'text-brand-text' : 'text-muted'} ${FOCUS}`}
        >
          <UserCheck className="h-4 w-4" />
          Profile
        </button>
        <Link href="/chat" className={`flex flex-col items-center justify-center gap-1 text-[11px] text-muted ${FOCUS}`}>
          <Scale className="h-4 w-4" />
          Research
        </Link>
      </nav>

      {/* Toast */}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-30 flex justify-center px-4 lg:bottom-6">
        {toast && (
          <div className="pointer-events-auto flex items-center gap-3 rounded-md border border-line bg-paper-raised py-2.5 pl-4 pr-2.5 text-[13px] text-ink shadow-lg">
            {toast.msg}
            {toast.undo && (
              <button
                onClick={() => {
                  toast.undo?.()
                }}
                className={`rounded px-2.5 py-1 text-[12px] font-medium text-brand-text transition hover:bg-brand-tint ${FOCUS}`}
              >
                Undo
              </button>
            )}
          </div>
        )}

        {askOpen && selected && selected.status === 'NEW' && (
          <AskModal
            lead={selected}
            onClose={() => setAskOpen(false)}
            onSend={(m) => {
              setAskOpen(false)
              act(selected.id, 'INFO_REQUESTED', m)
            }}
          />
        )}
        {paletteOpen && (
          <CommandPalette
            commands={commands}
            leads={leads}
            now={now}
            onClose={() => setPaletteOpen(false)}
            onPickLead={(id) => {
              setView('inbox')
              setTab('all')
              setSelectedId(id)
              setMobileDetail(true)
            }}
          />
        )}
      </div>
    </div>
  )
}

/* ───────────────────────── Inquiry pieces ───────────────────────── */

function LeadRow({
  lead,
  now,
  active,
  onSelect,
}: {
  lead: Lead
  now: number
  active: boolean
  onSelect: () => void
}) {
  const open = lead.status === 'NEW'
  const sla = slaState(lead, now)
  const railTone = sla.overdue || sla.frac < 0.2 ? 'bg-danger' : sla.frac < 0.5 ? 'bg-warn' : 'bg-success'
  const chipTone = !open
    ? 'text-muted'
    : sla.overdue
      ? 'text-danger'
      : sla.frac < 0.5
        ? 'text-warn-text'
        : 'text-success-text'

  return (
    <li>
      <button
        onClick={onSelect}
        aria-current={active ? 'true' : undefined}
        className={`relative flex w-full flex-col gap-2 border-b border-line py-4 pl-5 pr-4 text-left transition hover:bg-paper-hover ${FOCUS} ${
          active ? 'bg-paper-sunken' : ''
        }`}
      >
        {/* Response rail: drains as the response window closes */}
        {open && (
          <span aria-hidden className="absolute bottom-0 left-0 top-0 w-[3px] bg-line">
            <span
              className={`absolute bottom-0 left-0 w-full transition-all duration-1000 ${railTone}`}
              style={{ height: `${Math.max(sla.frac, 0.04) * 100}%` }}
            />
          </span>
        )}

        <div className="flex items-center justify-between gap-3">
          <span className="truncate text-[13px] font-medium leading-tight">{lead.category}</span>
          <span className={`flex shrink-0 items-center gap-1 text-[11px] font-medium leading-none ${chipTone}`}>
            {open ? <Clock className="h-3 w-3" /> : <StatusIcon status={lead.status} />}
            {open ? fmtLeft(sla.left) : statusLabel(lead.status)}
          </span>
        </div>
        <p className="line-clamp-2 text-[13px] leading-[1.5] text-muted">{lead.summary || 'No description provided.'}</p>
        <div className="flex items-center gap-2 text-[11px] leading-none text-muted">
          <span>{lead.citizenName}</span>
          <span aria-hidden>·</span>
          <span className="truncate">{lead.district}</span>
          <span className="ml-auto shrink-0">{fmtAgo(lead.createdAt, now)}</span>
        </div>
        {lead.isSample && <span className="text-[11px] leading-none text-warn-text">Sample data</span>}
      </button>
    </li>
  )
}

function LeadDetail({
  lead,
  now,
  profile,
  onAct,
  onAsk,
  onSaveNotes,
  flash,
}: {
  lead: Lead
  now: number
  profile: LawyerProfileData
  onAct: (s: Exclude<LeadStatus, 'NEW'>) => void
  onAsk: () => void
  onSaveNotes: (notes: string) => void
  flash: (msg: string) => void
}) {
  const [note, setNote] = useState(lead.notes)
  const open = lead.status === 'NEW'
  const unlocked = lead.status === 'ACCEPTED'
  const sla = slaState(lead, now)
  const band = confidenceBand(lead.confidence)
  const digits = lead.phone.replace(/[^0-9]/g, '')

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-3xl space-y-6 p-5 sm:p-8">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-brand-tint px-2.5 py-1 text-[11px] font-medium leading-none text-brand-text">
                {lead.category}
              </span>
              <span className="flex items-center gap-1 text-[12px] text-muted">
                <MapPin className="h-3.5 w-3.5 text-brand-text" />
                {lead.district}
              </span>
              <span className="flex items-center gap-1 text-[12px] text-muted">
                <Globe className="h-3.5 w-3.5" />
                {lead.language}
              </span>
            </div>
            <h2 style={{ fontFamily: fontSerif }} className="mt-3 text-[22px] font-semibold leading-tight">
              Inquiry from {lead.citizenName}
            </h2>
            <p className="mt-1.5 flex items-center gap-1.5 text-[12px] text-muted">
              Received {fmtAgo(lead.createdAt, now)}
              {open && (
                <>
                  <span aria-hidden>·</span>
                  <span className={sla.overdue ? 'font-medium text-danger' : sla.frac < 0.5 ? 'font-medium text-warn-text' : ''}>
                    {fmtLeft(sla.left)}
                  </span>
                </>
              )}
              {!open && (
                <>
                  <span aria-hidden>·</span>
                  <span>{statusLabel(lead.status)}</span>
                </>
              )}
            </p>
            {lead.isSample && (
              <p className="mt-3 rounded-md border border-line bg-warn-tint px-3 py-2 text-[12px] leading-[1.5] text-warn-text">
                Sample data for design preview. Turn off SHOW_SAMPLE_LEADS to remove it.
              </p>
            )}
          </div>

          <Block
            title="In the citizen's words"
            action={
              <button
                onClick={() =>
                  navigator.clipboard
                    .writeText(`${lead.category} · ${lead.district} · ${lead.language}\n\n${lead.summary}`)
                    .then(() => flash('Summary copied.'))
                    .catch(() => flash("Couldn't copy."))
                }
                className={`flex items-center gap-1.5 rounded px-2 py-1 text-[11px] font-medium text-muted transition hover:bg-paper-hover hover:text-brand-text ${FOCUS}`}
              >
                <Copy className="h-3 w-3" />
                Copy
              </button>
            }
          >
            <p style={{ fontFamily: fontSerif }} className="text-[15px] leading-[1.75] text-ink-body">
              {lead.summary || 'The citizen did not leave a description.'}
            </p>
          </Block>

          <Block title="Fit with your practice">
            <div className="flex items-center gap-4 rounded-md border border-line bg-paper-raised p-4">
              <Ring value={lead.confidence ?? 0} size={52} stroke={5} label={`Match confidence ${Math.round((lead.confidence ?? 0) * 100)} percent`} ringClass={band.ring}>
                <span className="text-[12px] font-semibold">{lead.confidence === null ? '–' : Math.round(lead.confidence * 100)}</span>
              </Ring>
              <div className="min-w-0">
                <p className={`text-[14px] font-medium leading-tight ${band.text}`}>{band.label}</p>
                <p className="mt-1 text-[12px] leading-[1.5] text-muted">
                  {lead.confidence === null
                    ? 'This inquiry has not been scored yet. Read the description before you respond.'
                    : `Scored against your specialties (${profile.specialties.join(', ') || 'none set'}) and your district. A guide, not a verdict.`}
                </p>
              </div>
            </div>
          </Block>

          <Block title="Statutory references">
            {lead.citations.length > 0 ? (
              <ul className="space-y-2">
                {lead.citations.map((c, i) => (
                  <li key={i} className="flex gap-3 rounded-md border border-line bg-paper-sunken p-3.5">
                    <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-brand-text" />
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium leading-tight">{c.source}</p>
                      <p className="mt-1 text-[12px] leading-[1.5] text-muted">{c.note}</p>
                    </div>
                  </li>
                ))}
                <li className="px-1 text-[11px] leading-[1.5] text-muted">
                  Drafted by the intake assistant. Check each reference against the Official Gazette before relying on it.
                </li>
              </ul>
            ) : (
              <p className="text-[13px] leading-[1.6] text-muted">No references were attached to this inquiry.</p>
            )}
          </Block>

          <Block title="Your private notes">
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              onBlur={() => onSaveNotes(note)}
              rows={3}
              placeholder="Jot down ideas, deadlines, what to ask on the first call. Only you can see this."
              className={`${inputCls} leading-[1.6]`}
            />
            <p className="flex items-center gap-1.5 text-[11px] leading-none text-muted">
              <Lock className="h-3 w-3" />
              Saved automatically when you click away
            </p>
          </Block>

          <Block title="Contact">
            {unlocked && digits ? (
              <div className="space-y-2 rounded-md border border-line bg-paper-raised p-4">
                <p style={{ fontFamily: fontSerif }} className="text-[18px] font-semibold leading-tight">
                  {lead.phone}
                </p>
                <div className="flex flex-col gap-2 pt-1 sm:flex-row">
                  <a
                    href={`https://wa.me/${digits}?text=${encodeURIComponent(
                      `Hello ${lead.citizenName}, this is ${profile.full_name || 'your advocate'} from Amategeko AI about your inquiry.`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className={`flex flex-1 items-center justify-center gap-2 rounded-md bg-brand py-2.5 text-[13px] font-medium text-white transition hover:bg-brand-hover ${FOCUS}`}
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    WhatsApp
                  </a>
                  <a
                    href={`tel:${lead.phone}`}
                    className={`flex flex-1 items-center justify-center gap-2 rounded-md border border-line py-2.5 text-[13px] font-medium transition hover:border-line-hover hover:bg-paper-hover ${FOCUS}`}
                  >
                    <Phone className="h-3.5 w-3.5 text-muted" />
                    Call
                  </a>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-3 rounded-md border border-dashed border-line-hover bg-paper-sunken p-4">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
                <div>
                  <p style={{ fontFamily: fontSerif }} className="text-[15px] leading-tight text-muted">
                    {maskPhone()}
                  </p>
                  <p className="mt-1.5 text-[12px] leading-[1.5] text-muted">
                    {lead.status === 'DECLINED'
                      ? 'You declined this inquiry, so contact details stay private.'
                      : 'Phone and WhatsApp unlock when you accept. Citizens only share them with advocates who commit to respond.'}
                  </p>
                </div>
              </div>
            )}
          </Block>
        </div>
      </div>

      {/* Action bar */}
      {open ? (
        <div className="shrink-0 border-t border-line bg-paper-raised px-4 py-3 sm:px-8">
          <div className="mx-auto flex w-full max-w-3xl flex-wrap items-center gap-2">
            <button
              onClick={() => onAct('ACCEPTED')}
              className={`flex items-center gap-2 rounded-md bg-brand px-5 py-2.5 text-[13px] font-medium text-white shadow-sm transition hover:bg-brand-hover active:scale-[0.97] motion-reduce:active:scale-100 ${FOCUS}`}
            >
              <Check className="h-4 w-4" />
              Accept
              <Kbd>A</Kbd>
            </button>
            <button
              onClick={onAsk}
              className={`flex items-center gap-2 rounded-md border border-line px-4 py-2.5 text-[13px] font-medium transition hover:border-line-hover hover:bg-paper-hover ${FOCUS}`}
            >
              <HelpCircle className="h-4 w-4 text-muted" />
              Ask for details
              <Kbd>I</Kbd>
            </button>
            <button
              onClick={() => onAct('DECLINED')}
              className={`ml-auto flex items-center gap-2 rounded-md px-4 py-2.5 text-[13px] font-medium text-muted transition hover:bg-paper-hover hover:text-danger ${FOCUS}`}
            >
              <X className="h-4 w-4" />
              Decline
              <Kbd>D</Kbd>
            </button>
          </div>
        </div>
      ) : (
        <div className="shrink-0 border-t border-line bg-paper-raised px-4 py-3 text-[12px] text-muted sm:px-8">
          <div className="mx-auto flex w-full max-w-3xl items-center gap-2">
            <StatusIcon status={lead.status} />
            {statusLabel(lead.status)}
          </div>
        </div>
      )}
    </>
  )
}

function statusLabel(s: LeadStatus) {
  return s === 'ACCEPTED' ? 'Accepted' : s === 'INFO_REQUESTED' ? 'Waiting on citizen' : s === 'DECLINED' ? 'Declined' : 'New'
}

function StatusIcon({ status }: { status: LeadStatus }) {
  if (status === 'ACCEPTED') return <CheckCircle2 className="h-3 w-3 text-success" />
  if (status === 'INFO_REQUESTED') return <HelpCircle className="h-3 w-3 text-warn" />
  if (status === 'DECLINED') return <X className="h-3 w-3" />
  return <Clock className="h-3 w-3" />
}

/* ───────────────────────── Shared pieces ───────────────────────── */

const inputCls = `w-full rounded-md border border-line bg-paper-sunken p-3 text-[13px] text-ink outline-none transition placeholder:text-muted hover:border-line-hover ${FOCUS}`

function NavButton({
  active,
  onClick,
  icon,
  children,
}: {
  active: boolean
  onClick: () => void
  icon: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={`flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-[13px] font-medium transition hover:bg-paper-hover ${FOCUS} ${
        active ? 'bg-brand-tint text-brand-text' : 'text-muted'
      }`}
    >
      {icon}
      {children}
    </button>
  )
}

function Stat({ label, value, tone = 'text-ink' }: { label: string; value: string; tone?: string }) {
  return (
    <div className="border-t border-line px-5 py-3 first:border-t-0 sm:border-t-0 sm:border-l sm:first:border-l-0 [&:nth-child(2)]:border-t-0 sm:[&:nth-child(2)]:border-l">
      <span className="block text-[11px] leading-none text-muted">{label}</span>
      <span style={{ fontFamily: fontSerif }} className={`mt-1.5 block text-[22px] font-semibold leading-none ${tone}`}>
        {value}
      </span>
    </div>
  )
}

function Ring({
  value,
  size = 36,
  stroke = 4,
  label,
  ringClass,
  children,
}: {
  value: number
  size?: number
  stroke?: number
  label: string
  ringClass: string
  children?: React.ReactNode
}) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const v = Math.min(Math.max(value, 0), 1)
  return (
    <span className="relative inline-grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-line" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v)}
          className={`${ringClass} transition-[stroke-dashoffset] duration-700 ease-out motion-reduce:transition-none`}
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center text-ink">{children}</span>
    </span>
  )
}

function Block({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[13px] font-medium leading-none text-muted">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  )
}

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="ml-1 hidden rounded border border-white/25 px-1.5 py-0.5 text-[11px] font-medium leading-none opacity-80 lg:inline [button:not(.bg-brand)_&]:border-line [button:not(.bg-brand)_&]:text-muted">
      {children}
    </kbd>
  )
}

function FormField({
  label,
  hint,
  htmlFor,
  children,
}: {
  label: string
  hint?: string
  htmlFor?: string
  children: React.ReactNode
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-2 block text-[11px] font-medium leading-none text-muted">
        {label}
        {hint && <span className="ml-1.5 font-normal opacity-80">· {hint}</span>}
      </label>
      {children}
    </div>
  )
}

function ToggleChip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full border px-3.5 py-1.5 text-[12px] font-medium transition hover:border-line-hover active:scale-95 motion-reduce:active:scale-100 ${FOCUS} ${
        active ? 'border-brand bg-brand text-white' : 'border-line bg-paper-sunken text-muted'
      }`}
    >
      {label}
    </button>
  )
}

/* ───────────────────────── Interactive pieces ───────────────────────── */

interface Cmd {
  id: string
  group: string
  label: string
  hint?: string
  icon: React.ReactNode
  run: () => void
}

const ASK_TEMPLATES: Record<string, { greet: (n: string) => string; items: { id: string; label: string; text: string }[] }> = {
  English: {
    greet: (n) => `Hello ${n}, thank you for reaching out. To assess your matter properly I need a little more information:`,
    items: [
      { id: 'docs', label: 'Documents', text: 'Could you share a copy of any documents related to this matter (for example a land title, contract or court notice)?' },
      { id: 'time', label: 'Timeline', text: 'When did this situation begin, and what steps have you already taken?' },
      { id: 'party', label: 'Other party', text: 'Who is the other party, and is there any written agreement between you?' },
    ],
  },
  Kinyarwanda: {
    greet: (n) => `Muraho ${n}, murakoze kutwandikira. Kugira ngo mbashe gusobanukirwa neza ikibazo cyanyu, nkeneye andi makuru:`,
    items: [
      { id: 'docs', label: 'Inyandiko', text: "Mwanyoherereza kopi y'inyandiko zifitanye isano n'iki kibazo (urugero: icyangombwa cy'ubutaka, amasezerano)?" },
      { id: 'time', label: 'Igihe', text: 'Iki kibazo cyatangiye ryari, kandi ni izihe ntambwe mwamaze gutera?' },
      { id: 'party', label: 'Undi muntu', text: 'Ni nde mutavuga rumwe, kandi hari amasezerano yanditse mwagiranye?' },
    ],
  },
  'Français': {
    greet: (n) => `Bonjour ${n}, merci de nous avoir contactés. Pour bien évaluer votre dossier, j'ai besoin de quelques précisions :`,
    items: [
      { id: 'docs', label: 'Documents', text: 'Pourriez-vous m\'envoyer une copie des documents liés à cette affaire (titre foncier, contrat, convocation) ?' },
      { id: 'time', label: 'Chronologie', text: 'Quand cette situation a-t-elle commencé, et quelles démarches avez-vous déjà entreprises ?' },
      { id: 'party', label: 'Autre partie', text: 'Qui est la partie adverse, et existe-t-il un accord écrit entre vous ?' },
    ],
  },
}

function AskModal({ lead, onClose, onSend }: { lead: Lead; onClose: () => void; onSend: (message: string) => void }) {
  const [lang, setLang] = useState(ASK_TEMPLATES[lead.language] ? lead.language : 'English')
  const t = ASK_TEMPLATES[lang]
  const [text, setText] = useState(() => (ASK_TEMPLATES[lead.language] || ASK_TEMPLATES.English).greet(lead.citizenName))
  const [used, setUsed] = useState<string[]>([])
  const taRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    taRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') document.getElementById('ask-send')?.click()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-40 grid place-items-center bg-black/50 p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div role="dialog" aria-modal="true" aria-label="Ask the citizen for details" className="w-full max-w-lg rounded-xl border border-line bg-paper-raised p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 style={{ fontFamily: fontSerif }} className="text-[18px] font-semibold leading-tight">
              Ask {lead.citizenName} for details
            </h2>
            <p className="mt-1 text-[12px] leading-[1.5] text-muted">Tap a topic to add a question. Everything stays editable.</p>
          </div>
          <button onClick={onClose} aria-label="Close" className={`rounded-md p-1.5 text-muted transition hover:bg-paper-hover ${FOCUS}`}>
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-1.5" role="group" aria-label="Template language">
          {Object.keys(ASK_TEMPLATES).map((l) => (
            <button
              key={l}
              onClick={() => setLang(l)}
              aria-pressed={lang === l}
              className={`rounded-full px-3 py-1 text-[12px] font-medium transition ${FOCUS} ${lang === l ? 'bg-brand-tint text-brand-text' : 'text-muted hover:bg-paper-hover'}`}
            >
              {l}
            </button>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {t.items.map((it) => (
            <button
              key={it.id}
              onClick={() => {
                setText((x) => `${x.trimEnd()}\n- ${it.text}`)
                setUsed((u) => (u.includes(it.id) ? u : [...u, it.id]))
                taRef.current?.focus()
              }}
              className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-medium transition active:scale-95 motion-reduce:active:scale-100 ${FOCUS} ${
                used.includes(it.id) ? 'border-success bg-success-tint text-success-text' : 'border-line bg-paper-sunken text-ink hover:border-line-hover'
              }`}
            >
              {used.includes(it.id) ? <Check className="h-3 w-3" /> : <span aria-hidden>+</span>}
              {it.label}
            </button>
          ))}
        </div>

        <textarea
          ref={taRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={7}
          aria-label="Message to the citizen"
          className={`${inputCls} mt-3 leading-[1.6]`}
        />
        <p className="mt-2 text-[11px] leading-[1.5] text-muted">Read the template in your chosen language before sending.</p>

        <div className="mt-4 flex items-center justify-end gap-2">
          <button onClick={onClose} className={`rounded-md px-4 py-2.5 text-[13px] font-medium text-muted transition hover:bg-paper-hover ${FOCUS}`}>
            Cancel
          </button>
          <button
            id="ask-send"
            disabled={text.trim().length < 20}
            onClick={() => onSend(text.trim())}
            className={`flex items-center gap-2 rounded-md bg-brand px-5 py-2.5 text-[13px] font-medium text-white transition hover:bg-brand-hover active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:active:scale-100 ${FOCUS}`}
          >
            <Send className="h-3.5 w-3.5" />
            Send request
          </button>
        </div>
      </div>
    </div>
  )
}

function CommandPalette({
  commands,
  leads,
  now,
  onClose,
  onPickLead,
}: {
  commands: Cmd[]
  leads: Lead[]
  now: number
  onClose: () => void
  onPickLead: (id: string) => void
}) {
  const [q, setQ] = useState('')
  const [idx, setIdx] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => inputRef.current?.focus(), [])

  const items: Cmd[] = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const cmds = commands.filter((c) => !needle || c.label.toLowerCase().includes(needle))
    const found = leads
      .filter((l) => !needle || `${l.category} ${l.citizenName} ${l.district} ${l.summary}`.toLowerCase().includes(needle))
      .slice(0, 6)
      .map<Cmd>((l) => ({
        id: `lead-${l.id}`,
        group: 'Inquiries',
        label: `${l.category} · ${l.citizenName}`,
        hint: l.status === 'NEW' ? fmtLeft(slaState(l, now).left) : statusLabel(l.status),
        icon: <Inbox className="h-4 w-4" />,
        run: () => onPickLead(l.id),
      }))
    return [...cmds, ...found]
  }, [q, commands, leads, now, onPickLead])

  useEffect(() => setIdx(0), [q])

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Escape') return onClose()
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setIdx((i) => Math.min(i + 1, items.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setIdx((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter' && items[idx]) {
      items[idx].run()
      onClose()
    }
  }

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-40 flex items-start justify-center bg-black/50 p-4 pt-[12vh]"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div role="dialog" aria-modal="true" aria-label="Command palette" className="w-full max-w-xl overflow-hidden rounded-xl border border-line bg-paper-raised shadow-2xl">
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search className="h-4 w-4 shrink-0 text-muted" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Type a command or search inquiries"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            aria-activedescendant={items[idx] ? `pal-${items[idx].id}` : undefined}
            className="w-full bg-transparent py-4 text-[14px] text-ink outline-none placeholder:text-muted"
          />
          <kbd className="rounded border border-line px-1.5 py-0.5 text-[11px] leading-none text-muted">Esc</kbd>
        </div>
        <ul id="palette-list" role="listbox" className="max-h-80 overflow-y-auto p-2">
          {items.map((it, i) => (
            <li key={it.id} role="presentation">
              {(i === 0 || items[i - 1].group !== it.group) && (
                <p className="px-3 pb-1 pt-2 text-[11px] font-medium leading-none text-muted">{it.group}</p>
              )}
              <button
                id={`pal-${it.id}`}
                role="option"
                aria-selected={i === idx}
                onMouseEnter={() => setIdx(i)}
                onClick={() => {
                  it.run()
                  onClose()
                }}
                className={`flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-[13px] transition ${i === idx ? 'bg-brand-tint text-brand-text' : 'text-ink'}`}
              >
                <span className="shrink-0 text-muted">{it.icon}</span>
                <span className="min-w-0 truncate">{it.label}</span>
                {it.hint && <span className="ml-auto shrink-0 text-[11px] text-muted">{it.hint}</span>}
              </button>
            </li>
          ))}
          {items.length === 0 && <li className="px-3 py-6 text-center text-[13px] text-muted">Nothing matches "{q}".</li>}
        </ul>
      </div>
    </div>
  )
}