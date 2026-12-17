'use client'

import { useEffect, useState } from 'react'
import { getLawyerApplications, reviewLawyerApplication } from '@/lib/lawyerApplications'
import { supabase } from '@/lib/supabaseClient'
import {
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  Filter,
  ShieldCheck,
  FileText,
  ExternalLink,
  AlertCircle,
  Phone,
  Mail,
  MapPin,
  ChevronRight,
  Sparkles,
  Scale
} from 'lucide-react'

export type VerificationStatus = 'PENDING' | 'APPROVED' | 'DENIED'

export interface LawyerApplication {
  id: string
  fullName: string
  rbaNumber: string
  email: string
  phone: string
  district: string
  specialties: string[]
  languages: string[]
  bio: string
  cvFileName: string
  submittedAt: string
  status: VerificationStatus
  reviewNotes?: string
  reviewedBy?: string
  reviewedAt?: string
}

const mockApplications: LawyerApplication[] = [
  {
    id: 'app-001',
    fullName: 'Maître Marie Claire Uwase',
    rbaNumber: 'RBA/2018/0427',
    email: 'uwase.legal@amategeko.rw',
    phone: '+250 788 123 456',
    district: 'Kigali / Gasabo',
    specialties: ['Land law', 'Succession / inheritance'],
    languages: ['Kinyarwanda', 'English'],
    bio: 'Dedicated to resolving land title boundary ambiguities and matrimonial regime successions in accordance with Law N° 27/2021.',
    cvFileName: 'Uwase_RBA_Certificate_2026.pdf',
    submittedAt: '2 hours ago',
    status: 'PENDING'
  },
  {
    id: 'app-002',
    fullName: 'Maître Patrick Karekezi',
    rbaNumber: 'RBA/2014/0119',
    email: 'karekezi.advocate@gmail.com',
    phone: '+250 788 987 654',
    district: 'Northern Province / Musanze',
    specialties: ['Commercial law', 'Criminal law'],
    languages: ['Kinyarwanda', 'French', 'English'],
    bio: 'Commercial arbitrator and litigation advocate handling contract disputes and local administrative appeals.',
    cvFileName: 'Karekezi_Bar_Roll_Extract.pdf',
    submittedAt: 'Yesterday',
    status: 'PENDING'
  },
  {
    id: 'app-003',
    fullName: 'Maître Jean Niyonzima',
    rbaNumber: 'RBA/2016/0192',
    email: 'niyonzima.law@kigalibar.rw',
    phone: '+250 788 444 333',
    district: 'Kigali / Nyarugenge',
    specialties: ['Family law', 'Succession / inheritance'],
    languages: ['Kinyarwanda', 'French'],
    bio: 'Over 9 years of practice handling inheritance splits and civil mediation.',
    cvFileName: 'Jean_Niyonzima_CV.pdf',
    submittedAt: '3 days ago',
    status: 'APPROVED',
    reviewNotes: 'Verified against Rwanda Bar Association Table of the Order 2026.',
    reviewedBy: 'Supervisor Frank B.',
    reviewedAt: '2 days ago'
  }
]

export default function SupervisorLawyerPanel() {
  const [applications, setApplications] = useState<LawyerApplication[]>([])
  const [selectedAppId, setSelectedAppId] = useState<string>('')
  const [filterTab, setFilterTab] = useState<'ALL' | VerificationStatus>('PENDING')
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  // Modal / Review action state
  const [actionModal, setActionModal] = useState<{
    open: boolean
    type: 'APPROVE' | 'DENY' | null
    app: LawyerApplication | null
  }>({ open: false, type: null, app: null })
  
  const [reason, setReason] = useState('')

  useEffect(() => {
    async function loadApplications() {
      const { applications: storedApplications, error } = await getLawyerApplications()
      if (error) {
        setLoadError(error.message)
      } else {
        setApplications(storedApplications)
        setSelectedAppId(storedApplications[0]?.id ?? '')
      }
      setLoading(false)
    }
    loadApplications()
  }, [])

  const activeApp = applications.find((a) => a.id === selectedAppId) || applications[0]

  const filteredApps = applications.filter((app) => {
    const matchesTab = filterTab === 'ALL' || app.status === filterTab
    const matchesSearch =
      app.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.rbaNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.district.toLowerCase().includes(searchQuery.toLowerCase())
    return matchesTab && matchesSearch
  })

  async function handleProcessAction() {
    if (!actionModal.app || !actionModal.type) return

    const newStatus: VerificationStatus = actionModal.type === 'APPROVE' ? 'APPROVED' : 'DENIED'

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { application, error } = await reviewLawyerApplication(
      actionModal.app.id,
      newStatus,
      reason || (actionModal.type === 'APPROVE' ? 'Validated with Bar registry.' : 'Unspecified rejection.'),
    )
    if (error) {
      setLoadError(error.message)
      return
    }
    if (application) setApplications((prev) => prev.map((item) => item.id === application.id ? application : item))

    setActionModal({ open: false, type: null, app: null })
    setReason('')
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans antialiased">
      {loading && <div className="fixed inset-0 z-40 grid place-items-center bg-white/80 text-sm font-semibold dark:bg-zinc-950/80">Loading applications...</div>}
      {loadError && <div className="mx-auto mt-4 w-full max-w-3xl rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">{loadError}</div>}
      {/* Top Banner */}
      <header className="h-16 px-8 bg-white dark:bg-zinc-900 border-b border-slate-200 dark:border-zinc-800 flex items-center justify-between sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-800 text-white flex items-center justify-center font-bold">
            <Scale className="w-5 h-5" />
          </div>
          <div>
            <span className="font-bold text-sm tracking-tight text-slate-900 dark:text-white block">
              Rwanda Legal AI · Compliance Supervisor
            </span>
            <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold tracking-wider uppercase">
              RBA Credential & Practitioner Review Desk
            </span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <a
            href="https://rwandabar.org.rw"
            target="_blank"
            rel="noreferrer"
            className="text-xs text-slate-500 hover:text-emerald-700 flex items-center gap-1 font-medium"
          >
            <span>Rwanda Bar Association Registry</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <div className="h-4 w-px bg-slate-200 dark:bg-zinc-800" />
          <div className="flex items-center gap-2 text-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-medium text-slate-600 dark:text-slate-300">Supervisor Mode</span>
          </div>
        </div>
      </header>

      {/* Main Multi-Column Review Layout */}
      <div className="flex-1 flex max-w-7xl w-full mx-auto p-6 gap-6 min-h-0">
        {/* Left Column: Applicants Queue */}
        <aside className="w-96 flex flex-col bg-white dark:bg-zinc-900 rounded-xl border border-slate-200 dark:border-zinc-800 overflow-hidden shadow-sm">
          <div className="p-4 border-b border-slate-200 dark:border-zinc-800 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-sm">Practitioner Queue</h2>
              <span className="text-[11px] font-semibold bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 px-2 py-0.5 rounded-full">
                {applications.filter((a) => a.status === 'PENDING').length} Pending
              </span>
            </div>

            {/* Filter Tabs */}
            <div className="flex bg-slate-100 dark:bg-zinc-800 p-1 rounded-lg text-xs font-semibold">
              {(['PENDING', 'APPROVED', 'DENIED', 'ALL'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setFilterTab(tab)}
                  className={`flex-1 py-1 rounded-md transition-all text-[11px] ${
                    filterTab === tab
                      ? 'bg-white dark:bg-zinc-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  {tab === 'PENDING' ? 'Pending' : tab === 'APPROVED' ? 'Active' : tab === 'DENIED' ? 'Rejected' : 'All'}
                </button>
              ))}
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, RBA #, district..."
                className="w-full text-xs pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-600"
              />
            </div>
          </div>

          {/* Queue List */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-zinc-800">
            {filteredApps.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">No applicants match this criteria.</div>
            ) : (
              filteredApps.map((app) => {
                const isSelected = app.id === selectedAppId
                return (
                  <div
                    key={app.id}
                    onClick={() => setSelectedAppId(app.id)}
                    className={`p-4 cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-l-4 border-emerald-700'
                        : 'hover:bg-slate-50 dark:hover:bg-zinc-800/50'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="text-xs font-bold text-slate-900 dark:text-white">{app.fullName}</h3>
                        <p className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400 font-medium">
                          {app.rbaNumber}
                        </p>
                      </div>
                      <StatusBadge status={app.status} />
                    </div>

                    <div className="mt-2 text-[11px] text-slate-500 flex items-center justify-between">
                      <span>{app.district}</span>
                      <span>{app.submittedAt}</span>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </aside>

        {/* Right Column: Detailed Candidate Verification File */}
        <main className="flex-1 bg-white dark:bg-zinc-900 rounded-xl border border-slate-200 dark:border-zinc-800 p-6 flex flex-col justify-between overflow-y-auto shadow-sm">
          {activeApp ? (
            <div className="space-y-6">
              {/* Header Info */}
              <div className="flex items-start justify-between border-b border-slate-100 dark:border-zinc-800 pb-5">
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="text-xl font-bold text-slate-900 dark:text-white">{activeApp.fullName}</h1>
                    <StatusBadge status={activeApp.status} />
                  </div>
                  <p className="text-xs text-slate-500 mt-1 flex items-center gap-2">
                    <span>Submitted: {activeApp.submittedAt}</span>
                    <span>•</span>
                    <span>Application ID: {activeApp.id}</span>
                  </p>
                </div>

                {/* Direct verification shortcut */}
                <a
                  href={`https://www.google.com/search?q=${encodeURIComponent(`site:rwandabar.org.rw "${activeApp.rbaNumber}" OR "${activeApp.fullName}"`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs px-3 py-1.5 border border-slate-200 dark:border-zinc-700 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-zinc-800 flex items-center gap-1.5 font-semibold transition-colors"
                >
                  <Search className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Cross-Check Bar Roll</span>
                  <ExternalLink className="w-3 h-3 text-slate-400" />
                </a>
              </div>

              {/* Status Audit Notice (if already reviewed) */}
              {activeApp.status !== 'PENDING' && (
                <div
                  className={`p-4 rounded-xl border text-xs leading-relaxed ${
                    activeApp.status === 'APPROVED'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-200'
                      : 'bg-rose-50 border-rose-200 text-rose-900 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-200'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold mb-1">
                    {activeApp.status === 'APPROVED' ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <XCircle className="w-4 h-4 text-rose-600" />}
                    <span>Decision Recorded: {activeApp.status}</span>
                  </div>
                  <p><strong>Reason / Audit Note:</strong> {activeApp.reviewNotes}</p>
                  <p className="text-[11px] opacity-75 mt-1">
                    Processed by {activeApp.reviewedBy} • {activeApp.reviewedAt}
                  </p>
                </div>
              )}

              {/* Credential Data Grid */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3.5 bg-slate-50 dark:bg-zinc-800/60 rounded-xl border border-slate-100 dark:border-zinc-800">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    Rwanda Bar Association (RBA) Roll #
                  </span>
                  <span className="text-sm font-mono font-bold text-emerald-700 dark:text-emerald-400">
                    {activeApp.rbaNumber}
                  </span>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-zinc-800/60 rounded-xl border border-slate-100 dark:border-zinc-800">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    District & Jurisdictional Base
                  </span>
                  <span className="text-sm font-semibold flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    {activeApp.district}
                  </span>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-zinc-800/60 rounded-xl border border-slate-100 dark:border-zinc-800">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    Contact Channels
                  </span>
                  <div className="text-xs space-y-1 mt-1">
                    <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                      <Phone className="w-3 h-3 text-slate-400" /> {activeApp.phone}
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                      <Mail className="w-3 h-3 text-slate-400" /> {activeApp.email}
                    </div>
                  </div>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-zinc-800/60 rounded-xl border border-slate-100 dark:border-zinc-800">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    Languages Spoken
                  </span>
                  <div className="flex gap-1.5 flex-wrap mt-1">
                    {activeApp.languages.map((l) => (
                      <span key={l} className="text-xs px-2 py-0.5 bg-white dark:bg-zinc-900 rounded border border-slate-200 dark:border-zinc-700 font-medium">
                        {l}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Specialties */}
              <div>
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                  Stated Practice Competencies
                </span>
                <div className="flex gap-2 flex-wrap">
                  {activeApp.specialties.map((s) => (
                    <span key={s} className="text-xs px-3 py-1 bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-medium rounded-lg border border-emerald-200 dark:border-emerald-800">
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              {/* Bio Statement */}
              <div>
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Practitioner Biography / Representation Scope
                </span>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-zinc-800/40 p-3 rounded-lg border border-slate-100 dark:border-zinc-800">
                  {activeApp.bio}
                </p>
              </div>

              {/* Attached Credential / CV Document */}
              <div className="p-4 border border-slate-200 dark:border-zinc-800 rounded-xl flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-red-50 text-red-600 flex items-center justify-center font-bold">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white">{activeApp.cvFileName}</h4>
                    <p className="text-[11px] text-slate-400">Attached Bar Admission / ID Certificate</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => alert(`Simulating download of ${activeApp.cvFileName}`)}
                  className="text-xs text-emerald-700 hover:underline flex items-center gap-1 font-semibold"
                >
                  <span>Download & Inspect</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : null}

          {/* Supervisor Action Footer */}
          {activeApp && (
            <div className="pt-6 border-t border-slate-200 dark:border-zinc-800 flex items-center justify-between mt-6">
              <div className="text-xs text-slate-500">
                Supervisor decisions are logged with timestamps and sent to the applicant.
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setActionModal({ open: true, type: 'DENY', app: activeApp })
                    setReason('RBA registration number could not be validated against official 2026 Table of the Order.')
                  }}
                  className="px-4 py-2 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-300 text-xs font-bold rounded-lg border border-rose-200 dark:border-rose-900 flex items-center gap-1.5 transition-colors"
                >
                  <XCircle className="w-4 h-4" /> Reject & Give Reason
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActionModal({ open: true, type: 'APPROVE', app: activeApp })
                    setReason('Verified against active Rwanda Bar Association roster. Qualified for land/succession referral intake.')
                  }}
                  className="px-5 py-2 bg-emerald-700 text-white hover:bg-emerald-800 text-xs font-bold rounded-lg flex items-center gap-1.5 transition-colors shadow-sm"
                >
                  <CheckCircle2 className="w-4 h-4" /> Approve & Activate Profile
                </button>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Decision / Reason Modal */}
      {actionModal.open && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 w-full max-w-md rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-2.5">
              {actionModal.type === 'APPROVE' ? (
                <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
              ) : (
                <div className="w-8 h-8 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center">
                  <AlertCircle className="w-5 h-5" />
                </div>
              )}
              <div>
                <h3 className="font-bold text-sm">
                  {actionModal.type === 'APPROVE' ? 'Confirm Advocate Approval' : 'Confirm Application Denial'}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Applicant: {actionModal.app?.fullName} ({actionModal.app?.rbaNumber})
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Audit Reason / Notice to Advocate:
              </label>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Specify the reason for audit compliance..."
                className="w-full text-xs p-3 rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:ring-emerald-600 leading-relaxed"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActionModal({ open: false, type: null, app: null })}
                className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleProcessAction}
                className={`px-4 py-2 text-xs font-bold text-white rounded-lg transition-colors ${
                  actionModal.type === 'APPROVE' ? 'bg-emerald-700 hover:bg-emerald-800' : 'bg-rose-700 hover:bg-rose-800'
                }`}
              >
                Confirm {actionModal.type === 'APPROVE' ? 'Approval' : 'Denial'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function StatusBadge({ status }: { status: VerificationStatus }) {
  if (status === 'APPROVED') {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 px-2.5 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
        <CheckCircle2 className="w-3 h-3" /> Approved
      </span>
    )
  }
  if (status === 'DENIED') {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-rose-50 text-rose-800 dark:bg-rose-950 dark:text-rose-300 px-2.5 py-0.5 rounded-full border border-rose-200 dark:border-rose-800">
        <XCircle className="w-3 h-3" /> Denied
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-300 px-2.5 py-0.5 rounded-full border border-amber-200 dark:border-amber-800">
      <Clock className="w-3 h-3" /> Pending Review
    </span>
  )
}