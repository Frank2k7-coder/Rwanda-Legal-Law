'use client'

import { useEffect, useState, type CSSProperties, type FormEvent } from 'react'
import { supabase } from '@/lib/supabaseClient'
import { saveLawyerApplication, type LawyerApplicationInput } from '@/lib/lawyerApplications'

type Screen = 'login' | 'role' | 'signup_general' | 'signup_lawyer' | 'success_citizen' | 'success_lawyer'
type Role = 'citizen' | 'lawyer' | 'mediator' | 'ngo' | 'student' | 'professional'

const referenceImage =
  'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image-IfDZnpnSD2twEesnJYXHr7uD39dno3.png'

const roleDetails: Record<Role, { title: string; desc: string }> = {
  citizen: {
    title: 'Citizen',
    desc: 'Families & individuals needing statutory legal guidance',
  },
  lawyer: {
    title: 'Lawyer',
    desc: 'Licensed advocates, requires RBA verification',
  },
  mediator: {
    title: 'Abunzi Mediator',
    desc: 'Community mediators handling local disputes',
  },
  ngo: {
    title: 'NGO / Institution',
    desc: 'Organizations and legal aid agencies',
  },
  student: {
    title: 'Student',
    desc: 'Law students and academic researchers',
  },
  professional: {
    title: 'Land Professional',
    desc: 'Surveyors, valuers, and cadastre officers',
  },
}

const styles: Record<string, CSSProperties> = {
  page: {
    minHeight: '100vh',
    margin: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 'clamp(16px, 7vw, 90px) 24px',
    background: 'radial-gradient(circle at 10% 88%, rgba(132, 33, 119, .22), transparent 23%), radial-gradient(circle at 74% 25%, rgba(84, 89, 100, .16), transparent 35%), #17191b',
    color: '#f1f1f3',
    fontFamily: 'Arial, Helvetica, sans-serif',
  },
  shell: {
    width: 'min(1040px, 100%)',
    minHeight: 584,
    display: 'grid',
    gridTemplateColumns: '2fr 1fr',
    overflow: 'hidden',
    background: '#090a0c',
    border: '1px solid rgba(255,255,255,.025)',
    boxShadow: '0 18px 60px rgba(0,0,0,.58), 0 0 80px rgba(0,0,0,.28)',
  },
  visual: {
    minHeight: 584,
    backgroundImage: `linear-gradient(90deg, transparent 58%, rgba(4,5,6,.45)), url(${referenceImage})`,
    backgroundSize: '155% auto',
    backgroundPosition: 'left center',
    backgroundRepeat: 'no-repeat',
  },
  panel: {
    display: 'flex',
    alignItems: 'center',
    padding: '48px 34px 42px',
    background: 'rgba(3,4,5,.91)',
    overflowY: 'auto',
    maxHeight: '90vh',
  },
  inner: { width: '100%' },
  title: {
    margin: '0 0 12px',
    fontSize: 'clamp(28px, 2.5vw, 34px)',
    fontWeight: 400,
    letterSpacing: '-.04em',
    color: '#f1f1f3',
  },
  intro: { margin: 0, color: '#777a82', fontSize: 12, lineHeight: 1.4 },
  heading: { marginBottom: 32 },
  form: { display: 'flex', flexDirection: 'column' },
  label: { marginBottom: 6, color: '#888b93', fontSize: 11.5, display: 'block' },
  input: {
    width: '100%',
    height: 36,
    marginBottom: 16,
    padding: '0 12px',
    border: '1px solid #202226',
    outline: 'none',
    color: '#e9e9eb',
    background: '#202123',
    fontSize: 12,
    boxSizing: 'border-box',
  },
  select: {
    width: '100%',
    height: 36,
    marginBottom: 16,
    padding: '0 10px',
    border: '1px solid #202226',
    outline: 'none',
    color: '#e9e9eb',
    background: '#202123',
    fontSize: 12,
    boxSizing: 'border-box',
  },
  terms: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    margin: '8px 0 20px',
    color: '#777a82',
    fontSize: 11.5,
    cursor: 'pointer',
  },
  checkbox: { width: 13, height: 13, margin: 0, accentColor: '#5575e7' },
  submit: {
    width: '100%',
    height: 38,
    border: 0,
    color: '#e7ebff',
    background: '#5273ed',
    cursor: 'pointer',
    fontSize: 12,
    fontWeight: 500,
    transition: 'background 160ms ease',
  },
  socialButton: {
    width: '100%',
    height: 40,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 12,
    border: '1px solid #282a2f',
    color: '#e9e9eb',
    background: '#17181b',
    cursor: 'pointer',
    fontSize: 12.5,
    transition: 'border-color 150ms ease, background 150ms ease',
  },
  providerIcon: { width: 18, height: 18, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 },
  errorBanner: {
    padding: '9px 12px',
    marginBottom: 16,
    border: '1px solid rgba(239, 68, 68, 0.3)',
    background: 'rgba(239, 68, 68, 0.1)',
    color: '#fca5a5',
    fontSize: 11.5,
    borderRadius: 2,
  },
  signin: { margin: '36px 0 0', color: '#777a82', fontSize: 11.5, textAlign: 'center' },
  link: {
    border: 0,
    padding: 0,
    color: '#5778ec',
    background: 'transparent',
    cursor: 'pointer',
    fontSize: 11.5,
    textDecoration: 'underline',
  },
  roleGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 8,
    marginBottom: 18,
  },
  roleCard: {
    padding: '10px 12px',
    border: '1px solid #202226',
    background: '#17181b',
    color: '#e9e9eb',
    textAlign: 'left',
    cursor: 'pointer',
    fontSize: 11.5,
    transition: 'border-color 150ms ease',
  },
  roleCardSelected: {
    border: '1px solid #5273ed',
    background: 'rgba(82, 115, 237, 0.12)',
    color: '#fff',
  },
  backLink: {
    border: 0,
    padding: 0,
    color: '#777a82',
    background: 'transparent',
    cursor: 'pointer',
    fontSize: 11.5,
    marginBottom: 16,
    display: 'inline-block',
  },
}

export default function Page() {
  const [screen, setScreen] = useState<Screen>('login')
  const [selectedRole, setSelectedRole] = useState<Role | null>(null)
  const [roleError, setRoleError] = useState(false)
  const [loadingProvider, setLoadingProvider] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [agreeTerms, setAgreeTerms] = useState(true)

  // Lawyer Profile form state
  const [lawyerName, setLawyerName] = useState('')
  const [rbaNumber, setRbaNumber] = useState('')
  const [specialty, setSpecialty] = useState('Land law')
  const [district, setDistrict] = useState('Kigali / Gasabo')
  const [languages, setLanguages] = useState<string[]>(['Kinyarwanda', 'English'])
  const [phone, setPhone] = useState('')
  const [bio, setBio] = useState('')
  const [experienceYears, setExperienceYears] = useState('3')
  const [cv_file_name, setCvFileName] = useState('')
  const [cvFile, setCvFile] = useState<File | null>(null)
  const [lawyerFormError, setLawyerFormError] = useState(false)

  const pendingRegistrationKey = 'rwanda-legal-ai-pending-registration'

  // Session check on mount
  useEffect(() => {
    const checkUser = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const pending = window.localStorage.getItem(pendingRegistrationKey)
      if (!pending) {
        const role = user.user_metadata?.role
        window.location.href = role === 'admin' ? '/admin' : role === 'lawyer' ? '/lawyer_panel' : '/chat'
        return
      }

      try {
        const registration = JSON.parse(pending) as { role: Role; lawyer?: LawyerApplicationInput }
        await supabase.auth.updateUser({ data: { role: registration.role } })

        if (registration.role === 'lawyer' && registration.lawyer) {
          const { error } = await saveLawyerApplication(user.id, user.email ?? '', registration.lawyer)
          if (error) {
            setErrorMsg(error.message)
            return
          }
          window.localStorage.removeItem(pendingRegistrationKey)
          setSelectedRole('lawyer')
          setScreen('success_lawyer')
        } else {
          window.localStorage.removeItem(pendingRegistrationKey)
          window.location.href = '/chat'
        }
      } catch {
        setErrorMsg('We could not finish setting up your account. Please try again.')
      }
    }
    checkUser()
  }, [])

  // Read error parameter in URL if redirected from failed OAuth
  useEffect(() => {
    const params = new URL(window.location.href).searchParams
    const err = params.get('error')
    if (err) {
      setErrorMsg(decodeURIComponent(err))
      window.history.replaceState({}, '', window.location.pathname)
    }
  }, [])

  const handleOAuth = async (provider: 'google' | 'linkedin_oidc' | 'apple') => {
    if (!agreeTerms && screen !== 'login') {
      setErrorMsg('Please agree to the terms of Service to continue.')
      return
    }

    setLoadingProvider(provider)
    setErrorMsg(null)

    const isLawyer = selectedRole === 'lawyer'
    const redirectParams = new URLSearchParams({
      flow: screen === 'login' ? 'login' : 'signup',
      ...(screen !== 'login' && { signup_started_at: String(Date.now()) }),
      role: selectedRole || 'citizen',
      ...(isLawyer && {
        full_name: lawyerName.trim(),
        rba_number: rbaNumber.trim(),
        district,
        specialty,
        bio,
        languages: JSON.stringify(languages),
        phone: phone.trim(),
        experience_years: String(Number(experienceYears) || 0),
        ...(cv_file_name ? { cv_file_name } : {}),
      }),
    })

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}/auth/callback?${redirectParams.toString()}`,
          ...(provider === 'linkedin_oidc' && { scopes: 'openid email profile' }),
        },
      })

      if (error) {
        setErrorMsg(error.message)
        setLoadingProvider(null)
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'An unexpected error occurred')
      setLoadingProvider(null)
    }
  }

  function handleRoleContinue() {
    if (!selectedRole) {
      setRoleError(true)
      return
    }
    setRoleError(false)
    setScreen(selectedRole === 'lawyer' ? 'signup_lawyer' : 'signup_general')
  }

  async function handleLawyerSubmit(e: FormEvent) {
    e.preventDefault()
    if (!lawyerName.trim() || !rbaNumber.trim()) {
      setLawyerFormError(true)
      return
    }
    const parsedExperienceYears = Number(experienceYears) || 0
    setLawyerFormError(false)

    const { data: { user } } = await supabase.auth.getUser()
    const input: LawyerApplicationInput = {
      fullName: lawyerName,
      rbaNumber,
      phone,
      district,
      specialty,
      languages,
      bio,
      experienceYears: parsedExperienceYears,
      cvFileName: cv_file_name || undefined,
    }

    if (!user) {
      window.localStorage.setItem(pendingRegistrationKey, JSON.stringify({ role: 'lawyer', lawyer: input }))
      setErrorMsg('Profile draft saved. Select Google below to authenticate and submit your verification.')
      return
    }

    if (cvFile) {
      const fileName = `${user.id}-${Date.now()}-${cvFile.name.replace(/\s+/g, '-')}`
      const { error: uploadError } = await supabase.storage
        .from('lawyer-cvs')
        .upload(fileName, cvFile, { upsert: true })

      if (uploadError) {
        console.warn('CV upload failed:', uploadError)
      } else {
        input.cvFileName = fileName
      }
    }

    const { error } = await saveLawyerApplication(user.id, user.email ?? '', input)
    if (error) {
      setErrorMsg(error.message)
      return
    }
    window.localStorage.removeItem(pendingRegistrationKey)
    setScreen('success_lawyer')
  }

  function toggleLanguage(lang: string) {
    setLanguages((prev) => (prev.includes(lang) ? prev.filter((l) => l !== lang) : [...prev, lang]))
  }

  return (
    <main style={styles.page}>
      <div style={styles.shell}>
        {/* ── Visual Left Panel ── */}
        <section style={styles.visual} aria-label="Abstract 3D technology illustration" />

        {/* ── Interactive Right Panel ── */}
        <section style={styles.panel}>
          <div style={styles.inner}>

            {screen !== 'login' && screen !== 'success_citizen' && screen !== 'success_lawyer' && (
              <button
                type="button"
                style={styles.backLink}
                onClick={() => setScreen(screen === 'signup_general' || screen === 'signup_lawyer' ? 'role' : 'login')}
              >
                ← Back
              </button>
            )}

            {errorMsg && (
              <div style={styles.errorBanner} role="alert">
                {errorMsg}
              </div>
            )}

            {/* ── 1. SIGN IN SCREEN ── */}
            {screen === 'login' && (
              <div>
                <div style={styles.heading}>
                  <h1 style={styles.title}>Sign in</h1>
                  <p style={styles.intro}>
                    Welcome to Amategeko AI.<br />
                    Sign in to access your legal workspace.
                  </p>
                </div>

                <div aria-label="Social sign-in options">
                  <button
                    style={styles.socialButton}
                    type="button"
                    disabled={loadingProvider === 'google'}
                    onClick={() => handleOAuth('google')}
                  >
                    <span style={{ ...styles.providerIcon, color: '#4285f4' }}>G</span>
                    {loadingProvider === 'google' ? 'Connecting to Google...' : 'Continue with Google'}
                  </button>

                  <button
                    style={styles.socialButton}
                    type="button"
                    disabled={loadingProvider === 'linkedin_oidc'}
                    onClick={() => handleOAuth('linkedin_oidc')}
                  >
                    <span style={{ ...styles.providerIcon, color: '#0a66c2' }}>in</span>
                    {loadingProvider === 'linkedin_oidc' ? 'Connecting...' : 'Continue with LinkedIn'}
                  </button>

                  <button
                    style={styles.socialButton}
                    type="button"
                    disabled={loadingProvider === 'apple'}
                    onClick={() => handleOAuth('apple')}
                  >
                    <span style={{ ...styles.providerIcon, color: '#fff' }}>●</span>
                    {loadingProvider === 'apple' ? 'Connecting...' : 'Continue with Apple'}
                  </button>
                </div>

                <p style={styles.signin}>
                  Don't have an account?{' '}
                  <button style={styles.link} type="button" onClick={() => setScreen('role')}>
                    Sign up
                  </button>
                </p>
              </div>
            )}

            {/* ── 2. ROLE SELECTION SCREEN ── */}
            {screen === 'role' && (
              <div>
                <div style={styles.heading}>
                  <h1 style={styles.title}>Select role</h1>
                  <p style={styles.intro}>
                    Choose your account type to personalize your experience.
                  </p>
                </div>

                {roleError && (
                  <p style={{ color: '#fca5a5', fontSize: 11.5, margin: '-10px 0 12px' }}>
                    Please select a role to continue.
                  </p>
                )}

                <div style={styles.roleGrid}>
                  {(Object.keys(roleDetails) as Role[]).map((r) => {
                    const item = roleDetails[r]
                    const isSelected = selectedRole === r

                    return (
                      <button
                        key={r}
                        type="button"
                        style={{
                          ...styles.roleCard,
                          ...(isSelected ? styles.roleCardSelected : {}),
                        }}
                        onClick={() => {
                          setSelectedRole(r)
                          setRoleError(false)
                        }}
                      >
                        <strong style={{ display: 'block', marginBottom: 2 }}>{item.title}</strong>
                        <span style={{ fontSize: 10.5, color: '#777a82', lineHeight: 1.2, display: 'block' }}>
                          {item.desc}
                        </span>
                      </button>
                    )
                  })}
                </div>

                {selectedRole === 'lawyer' && (
                  <p style={{ ...styles.intro, color: '#e6cd83', marginBottom: 14 }}>
                    <strong>Notice:</strong> Advocates must provide an RBA registration number for compliance verification.
                  </p>
                )}

                <button style={styles.submit} type="button" onClick={handleRoleContinue}>
                  Continue →
                </button>

                <p style={styles.signin}>
                  Already a member?{' '}
                  <button style={styles.link} type="button" onClick={() => setScreen('login')}>
                    Sign in
                  </button>
                </p>
              </div>
            )}

            {/* ── 3. GENERAL SIGN UP SCREEN ── */}
            {screen === 'signup_general' && selectedRole && (
              <div>
                <div style={styles.heading}>
                  <h1 style={styles.title}>Sign up</h1>
                  <p style={styles.intro}>
                    Welcome to ICOS.<br />
                    Register as a {roleDetails[selectedRole].title} and start your experience.
                  </p>
                </div>

                <div aria-label="Social sign-in options">
                  <button
                    style={styles.socialButton}
                    type="button"
                    disabled={loadingProvider === 'google'}
                    onClick={() => handleOAuth('google')}
                  >
                    <span style={{ ...styles.providerIcon, color: '#4285f4' }}>G</span>
                    {loadingProvider === 'google' ? 'Connecting to Google...' : 'Continue with Google'}
                  </button>

                  <button
                    style={styles.socialButton}
                    type="button"
                    disabled={loadingProvider === 'linkedin_oidc'}
                    onClick={() => handleOAuth('linkedin_oidc')}
                  >
                    <span style={{ ...styles.providerIcon, color: '#0a66c2' }}>in</span>
                    {loadingProvider === 'linkedin_oidc' ? 'Connecting...' : 'Continue with LinkedIn'}
                  </button>

                  <button
                    style={styles.socialButton}
                    type="button"
                    disabled={loadingProvider === 'apple'}
                    onClick={() => handleOAuth('apple')}
                  >
                    <span style={{ ...styles.providerIcon, color: '#fff' }}>●</span>
                    {loadingProvider === 'apple' ? 'Connecting...' : 'Continue with Apple'}
                  </button>
                </div>

                <label style={styles.terms}>
                  <input
                    style={styles.checkbox}
                    type="checkbox"
                    checked={agreeTerms}
                    onChange={(e) => setAgreeTerms(e.target.checked)}
                    required
                  />
                  <span>I agree to the terms of Service</span>
                </label>

                <p style={styles.signin}>
                  Already a member?{' '}
                  <button style={styles.link} type="button" onClick={() => setScreen('login')}>
                    Sign in
                  </button>
                </p>
              </div>
            )}

            {/* ── 4. LAWYER FORM SCREEN ── */}
            {screen === 'signup_lawyer' && (
              <form style={styles.form} onSubmit={handleLawyerSubmit}>
                <div style={styles.heading}>
                  <h1 style={{ ...styles.title, fontSize: 24 }}>Lawyer Profile</h1>
                  <p style={styles.intro}>Submit your credentials for RBA roll verification.</p>
                </div>

                <label style={styles.label}>Full Name (as registered with RBA)</label>
                <input
                  style={styles.input}
                  required
                  value={lawyerName}
                  onChange={(e) => setLawyerName(e.target.value)}
                  placeholder="Uwase Marie Claire"
                />

                <label style={styles.label}>RBA Registration Number</label>
                <input
                  style={styles.input}
                  required
                  value={rbaNumber}
                  onChange={(e) => setRbaNumber(e.target.value)}
                  placeholder="RBA/2018/0427"
                />

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <div>
                    <label style={styles.label}>Primary Specialty</label>
                    <select
                      style={styles.select}
                      value={specialty}
                      onChange={(e) => setSpecialty(e.target.value)}
                    >
                      <option>Land law</option>
                      <option>Succession / inheritance</option>
                      <option>Family law</option>
                      <option>Commercial law</option>
                      <option>Criminal law</option>
                    </select>
                  </div>
                  <div>
                    <label style={styles.label}>District</label>
                    <select
                      style={styles.select}
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                    >
                      <option>Kigali / Gasabo</option>
                      <option>Kigali / Kicukiro</option>
                      <option>Kigali / Nyarugenge</option>
                      <option>Northern Province</option>
                      <option>Southern Province</option>
                      <option>Eastern Province</option>
                      <option>Western Province</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <div>
                    <label style={styles.label}>Years of Experience</label>
                    <input
                      style={styles.input}
                      type="number"
                      min={0}
                      max={60}
                      value={experienceYears}
                      onChange={(e) => setExperienceYears(e.target.value)}
                    />
                  </div>
                  <div>
                    <label style={styles.label}>WhatsApp / Phone</label>
                    <input
                      style={styles.input}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+250 7XX XXX XXX"
                    />
                  </div>
                </div>

                <label style={styles.label}>CV / Roll Certificate (PDF)</label>
                <input
                  style={styles.input}
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null
                    setCvFile(file)
                    setCvFileName(file?.name || '')
                  }}
                />

                {lawyerFormError && (
                  <p style={{ color: '#fca5a5', fontSize: 11.5, margin: '-8px 0 12px' }}>
                    Full name and RBA registration number are required.
                  </p>
                )}

                <button style={styles.submit} type="submit">
                  Submit Profile
                </button>

                <div style={{ textAlign: 'center', marginTop: 12 }}>
                  <button
                    type="button"
                    style={{ ...styles.link, fontSize: 11 }}
                    onClick={() => handleOAuth('google')}
                  >
                    Authenticate with Google & submit profile
                  </button>
                </div>
              </form>
            )}

            {/* ── 5. SUCCESS SCREENS ── */}
            {screen === 'success_citizen' && (
              <div style={{ textAlign: 'center', padding: '24px 0' }}>
                <h1 style={styles.title}>You're in!</h1>
                <p style={styles.intro}>Your account is ready to query Rwandan statutory legal information.</p>
                <button
                  style={{ ...styles.submit, marginTop: 24 }}
                  type="button"
                  onClick={() => (window.location.href = '/chat')}
                >
                  Start your first query →
                </button>
              </div>
            )}

            {screen === 'success_lawyer' && (
              <div style={{ textAlign: 'center', padding: '24px 0' }}>
                <h1 style={styles.title}>Profile Submitted</h1>
                <p style={styles.intro}>
                  Your submission has been queued. Our compliance desk validates RBA roll details within 24–48 hours.
                </p>
                <button
                  style={{ ...styles.submit, marginTop: 24, background: '#282a2f' }}
                  type="button"
                  onClick={() => setScreen('login')}
                >
                  Back to Sign in
                </button>
              </div>
            )}

          </div>
        </section>
      </div>

      <style jsx>{`
        @media (max-width: 720px) {
          main { padding: 16px !important; align-items: flex-start !important; }
          main > div { display: block !important; margin-top: 0; }
          main > div > section:first-child { min-height: 260px !important; background-size: 155% auto !important; }
          main > div > section:last-child { min-height: 470px; padding: 42px 28px 36px !important; }
          main > div > section:last-child p:last-child { margin-top: 54px !important; }
        }
        input:focus, select:focus { border-color: #5478ff !important; box-shadow: 0 0 0 2px rgba(84,120,255,.2); }
        input::placeholder { color: #8b8d91; }
        button:hover:not(:disabled) { opacity: 0.94; }
      `}</style>
    </main>
  )
}