'use client'

import { useState, useEffect, useRef, type ReactNode, type MouseEvent as ReactMouseEvent } from "react"
import { Inter, Space_Grotesk } from "next/font/google"

// ── Fonts ─────────────────────────────────────────────────────────────────────
const inter   = Inter({ subsets: ["latin"], variable: "--font-inter",   display: "swap" })
const grotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-grotesk", display: "swap" })

// ═════════════════════════════════════════════════════════════════════════════
// DESIGN TOKENS — one source of truth
// Premium dark-legal palette: deep black base, emerald accent, gold highlight
// ═════════════════════════════════════════════════════════════════════════════
const C = {
  // ── Backgrounds ─────────────────────────────────────────────────────────
  bg:         "#080E0C",   // true near-black with the faintest green undertone
  bgMid:      "#0C1612",   // cards, sections
  surface:    "#101E18",   // elevated card
  surfaceHi:  "#162820",   // most elevated (hovered card)
  glass:      "rgba(16,30,24,0.72)",   // frosted-glass nav

  // ── Borders ───────────────────────────────────────────────────────────
  line:       "rgba(0,255,160,0.07)",
  lineHi:     "rgba(0,255,160,0.14)",
  lineFocus:  "rgba(0,255,160,0.35)",

  // ── Emerald system (primary accent) ──────────────────────────────────
  em:         "#00D68F",   // pure emerald — the main accent
  emDim:      "#00A66D",   // hover state
  emDeep:     "#004D33",   // deep forest — used in gradients
  emGlow:     "rgba(0,214,143,0.18)",   // glow halos
  emGlowSoft: "rgba(0,214,143,0.08)",   // very soft glow

  // ── Gold (premium detail, law iconography) ───────────────────────────
  gold:       "#C9A227",   // burnished gold
  goldSoft:   "rgba(201,162,39,0.15)",

  // ── Text ─────────────────────────────────────────────────────────────
  textPrimary:   "#E8F4F0",   // near-white with green warmth — NOT pure white
  textSecondary: "#7A9E94",   // muted teal — secondary labels
  textDim:       "#4A6860",   // dimmed — captions, meta

  // ── Semantic extras ───────────────────────────────────────────────────
  amber: "#E8A24A",
  clay:  "#8F5758",
  teal:  "#7ECDC4",
} as const

const fontSans    = "var(--font-inter), -apple-system, 'Segoe UI', sans-serif"
const fontDisplay = "var(--font-grotesk), var(--font-inter), sans-serif"

// ═════════════════════════════════════════════════════════════════════════════
// TYPEWRITER HOOK
// ═════════════════════════════════════════════════════════════════════════════
const typewriterPhrases = [
  { lang: "Kinyarwanda", text: "Amategeko ku mutungo wawe" },
  { lang: "English",     text: "Legal clarity for your land" },
  { lang: "Français",    text: "Clarté juridique pour tous" },
]

function useTypewriter(phrases: typeof typewriterPhrases, speed = 60, pause = 2200) {
  const [display, setDisplay]     = useState("")
  const [phraseIdx, setPhraseIdx] = useState(0)
  const [charIdx, setCharIdx]     = useState(0)
  const [deleting, setDeleting]   = useState(false)

  useEffect(() => {
    const current = phrases[phraseIdx].text
    const t = setTimeout(() => {
      if (!deleting) {
        if (charIdx < current.length) {
          setDisplay(current.slice(0, charIdx + 1)); setCharIdx(c => c + 1)
        } else { setTimeout(() => setDeleting(true), pause) }
      } else {
        if (charIdx > 0) {
          setDisplay(current.slice(0, charIdx - 1)); setCharIdx(c => c - 1)
        } else { setDeleting(false); setPhraseIdx(i => (i + 1) % phrases.length) }
      }
    }, deleting ? speed / 2 : speed)
    return () => clearTimeout(t)
  }, [charIdx, deleting, phraseIdx, phrases, speed, pause])

  return { display, lang: phrases[phraseIdx].lang }
}

// ═════════════════════════════════════════════════════════════════════════════
// SHARED PRIMITIVES
// ═════════════════════════════════════════════════════════════════════════════

// Thin horizontal separator with optional fade
function Rule({ color = C.line }: { color?: string }) {
  return <div style={{ height: 1, background: color, width: "100%" }} />
}

// Emerald kicker + large heading
function SectionHead({ kicker, title, sub, center = false }: {
  kicker: string; title: ReactNode; sub?: string; center?: boolean
}) {
  return (
    <div style={{ marginBottom: 68, textAlign: center ? "center" : "left" }}>
      <div style={{
        display: "inline-flex", alignItems: "center", gap: 10,
        marginBottom: 18, fontSize: 11, fontWeight: 700,
        letterSpacing: "2.5px", textTransform: "uppercase", color: C.em,
      }}>
        <span style={{
          display: "inline-block", width: 24, height: 1,
          background: `linear-gradient(90deg, ${C.em}, transparent)`,
        }} />
        {kicker}
      </div>
      <h2 style={{
        fontSize: "clamp(30px, 3.8vw, 46px)", fontWeight: 700,
        color: C.textPrimary, margin: "0 0 14px",
        fontFamily: fontDisplay, letterSpacing: "-1.2px", lineHeight: 1.1,
      }}>
        {title}
      </h2>
      {sub && (
        <p style={{
          fontSize: 16, color: C.textSecondary, maxWidth: 540,
          lineHeight: 1.75, margin: center ? "0 auto" : 0,
        }}>
          {sub}
        </p>
      )}
    </div>
  )
}

// ═════════════════════════════════════════════════════════════════════════════
// NAVBAR
// ═════════════════════════════════════════════════════════════════════════════
function NavBar() {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 32)
    window.addEventListener("scroll", fn)
    return () => window.removeEventListener("scroll", fn)
  }, [])

  const links = ["Features", "How it works", "Pricing", "Testimonials"]

  return (
    <nav style={{
      position:       "sticky", top: 0, zIndex: 100,
      background:     scrolled ? C.glass : "transparent",
      backdropFilter: scrolled ? "blur(20px) saturate(160%)" : "none",
      WebkitBackdropFilter: scrolled ? "blur(20px) saturate(160%)" : "none",
      borderBottom:   `1px solid ${scrolled ? C.line : "transparent"}`,
      transition:     "all 0.35s ease",
    }}>
      <div style={{
        maxWidth: 1240, margin: "0 auto", padding: "0 32px",
        display: "flex", alignItems: "center", justifyContent: "space-between", height: 70,
      }}>
        {/* Logo */}
        <a href="#" style={{ display: "flex", alignItems: "center", gap: 10, textDecoration: "none" }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: `linear-gradient(135deg, ${C.em} 0%, ${C.emDeep} 100%)`,
            display: "flex", alignItems: "center", justifyContent: "center",
            boxShadow: `0 0 0 1px ${C.lineHi}, 0 4px 20px ${C.emGlow}`,
          }}>
            <span style={{ color: "#fff", fontWeight: 900, fontSize: 18, fontFamily: fontDisplay, lineHeight: 1 }}>A</span>
          </div>
          <span style={{ fontWeight: 700, fontSize: 17, color: C.textPrimary, letterSpacing: "-0.4px", fontFamily: fontDisplay }}>
            Amategeko<span style={{ color: C.em }}>.</span>
          </span>
        </a>

        {/* Links */}
        <div className="nav-links" style={{ display: "flex", gap: 36, alignItems: "center" }}>
          {links.map(l => (
            <a key={l}
              href={`#${l.toLowerCase().replace(/\s+/g, "-")}`}
              style={{ fontSize: 13.5, fontWeight: 500, color: C.textSecondary, textDecoration: "none", transition: "color 0.2s", letterSpacing: "0.1px" }}
              onMouseEnter={e => e.currentTarget.style.color = C.textPrimary}
              onMouseLeave={e => e.currentTarget.style.color = C.textSecondary}
            >{l}</a>
          ))}
        </div>

        {/* CTA group */}
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <a href="/auth" style={{
            fontSize: 13.5, fontWeight: 500, color: C.textSecondary,
            textDecoration: "none", transition: "color 0.2s", padding: "8px 4px",
          }}
            onMouseEnter={e => e.currentTarget.style.color = C.textPrimary}
            onMouseLeave={e => e.currentTarget.style.color = C.textSecondary}
          >Sign in</a>

          <a href="/chat" style={{
            padding: "10px 22px", borderRadius: 100, textDecoration: "none",
            background: `linear-gradient(135deg, ${C.em} 0%, ${C.emDim} 100%)`,
            color: "#fff", fontWeight: 700, fontSize: 13.5,
            boxShadow: `0 2px 20px ${C.emGlow}, 0 0 0 1px ${C.emGlow}`,
            transition: "transform 0.2s, box-shadow 0.2s",
            letterSpacing: "0.1px",
          }}
            onMouseEnter={e => {
              e.currentTarget.style.transform  = "translateY(-1px)"
              e.currentTarget.style.boxShadow  = `0 4px 28px rgba(0,214,143,0.35), 0 0 0 1px ${C.emGlow}`
            }}
            onMouseLeave={e => {
              e.currentTarget.style.transform  = "none"
              e.currentTarget.style.boxShadow  = `0 2px 20px ${C.emGlow}, 0 0 0 1px ${C.emGlow}`
            }}
          >Get Started</a>
        </div>
      </div>
    </nav>
  )
}

// ═════════════════════════════════════════════════════════════════════════════
// HERO — PERSPECTIVE GRID BG
// ═════════════════════════════════════════════════════════════════════════════
function PerspectiveGrid() {
  return (
    <div aria-hidden style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none", zIndex: 0 }}>
      <div style={{
        position: "absolute", bottom: 0, left: "50%",
        transform: "translateX(-50%) perspective(600px) rotateX(62deg)",
        transformOrigin: "bottom center",
        width: "200%", height: "70%",
        backgroundImage: `
          linear-gradient(${C.em}18 1px, transparent 1px),
          linear-gradient(90deg, ${C.em}18 1px, transparent 1px)
        `,
        backgroundSize: "56px 56px",
        maskImage: "linear-gradient(to top, black 0%, transparent 80%)",
        WebkitMaskImage: "linear-gradient(to top, black 0%, transparent 80%)",
      }} />
      {/* Central radial glow */}
      <div style={{
        position: "absolute", top: "8%", right: "4%",
        width: 760, height: 760, borderRadius: "50%",
        background: `radial-gradient(circle, ${C.emGlowSoft} 0%, transparent 60%)`,
        filter: "blur(48px)",
      }} />
      {/* Left-side gold accent glow */}
      <div style={{
        position: "absolute", top: "30%", left: "0%",
        width: 480, height: 480, borderRadius: "50%",
        background: `radial-gradient(circle, rgba(201,162,39,0.06) 0%, transparent 65%)`,
        filter: "blur(60px)",
      }} />
    </div>
  )
}

// ═════════════════════════════════════════════════════════════════════════════
// JUSTICE — real 3D object (three.js, loaded lazily on the client)
// Two variants share one kit of materials and one balance-scale builder:
//   "lady"   → blindfolded Lady Justice holding scales (left) and sword (right)
//   "scales" → the scales on their own
// The beam sways, the pans stay level, and the figure follows the pointer.
// Click to "weigh".
// ═════════════════════════════════════════════════════════════════════════════
type ThreeNS = typeof import("three")
type V3 = import("three").Vector3

function makeKit(THREE: ThreeNS) {
  const goldProps = { color: 0xd9b54a, metalness: 1, roughness: 0.26 }
  const gold     = new THREE.MeshStandardMaterial(goldProps)
  const goldDish = new THREE.MeshStandardMaterial({ ...goldProps, side: THREE.DoubleSide })
  const goldSoft = new THREE.MeshStandardMaterial({ color: 0xc9a227, metalness: 1, roughness: 0.4 })
  const stone    = new THREE.MeshStandardMaterial({ color: 0x0f2a20, metalness: 0.55, roughness: 0.42 })
  const silk     = new THREE.MeshStandardMaterial({ color: 0x0a6b49, metalness: 0.15, roughness: 0.5, side: THREE.DoubleSide })

  const rod = (a: V3, b: V3, r: number, mat = goldSoft) => {
    const dir = new THREE.Vector3().subVectors(b, a)
    const len = dir.length()
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 12), mat)
    m.position.copy(a).addScaledVector(dir, 0.5)
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize())
    return m
  }
  const ball = (r: number, x = 0, y = 0, z = 0, mat = gold) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 18), mat)
    m.position.set(x, y, z)
    return m
  }
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
  const dispose = (root: import("three").Object3D) => {
    root.traverse(o => { const m = o as import("three").Mesh; if (m.geometry) m.geometry.dispose() })
    ;[gold, goldDish, goldSoft, stone, silk].forEach(m => m.dispose())
  }
  return { gold, goldDish, goldSoft, stone, silk, rod, ball, v, dispose }
}
type Kit = ReturnType<typeof makeKit>

// Balance beam + two level pans. s = overall scale (1 = the big standalone scales).
function makeBalance(THREE: ThreeNS, kit: Kit, s: number) {
  const { gold, goldDish, rod, ball, v } = kit
  const half = 1.85 * s
  const tube = Math.max(0.045 * s, 0.022)
  const beam = new THREE.Group()

  const bar = new THREE.Mesh(new THREE.CylinderGeometry(tube, tube, half * 2, 24), gold)
  bar.rotation.z = Math.PI / 2
  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.07 * s, 0.3 * s, 24), gold)
  crown.position.y = 0.26 * s
  beam.add(bar, ball(0.17 * s), crown, ball(0.06 * s, 0, 0.44 * s),
           ball(Math.max(0.09 * s, 0.04), -half), ball(Math.max(0.09 * s, 0.04), half))

  const makePan = (x: number) => {
    const g = new THREE.Group()
    g.position.x = x
    const R = 0.95 * s, y = -1.55 * s
    const dish = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), goldDish)
    dish.scale.set(R, 0.3 * s, R)
    dish.position.y = y
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R, Math.max(0.03 * s, 0.014), 12, 72), gold)
    rim.rotation.x = Math.PI / 2
    rim.position.y = y
    g.add(dish, rim)
    for (let i = 0; i < 3; i++) {
      const a = Math.PI / 2 + (i * Math.PI * 2) / 3
      g.add(rod(v(0, -0.02, 0), v(Math.cos(a) * R, y, Math.sin(a) * R), Math.max(0.014 * s, 0.008)))
    }
    return g
  }
  const panL = makePan(-half)
  const panR = makePan(half)
  beam.add(panL, panR)
  return { beam, panL, panR }
}

const PLINTH_Y = { tier1: -2.3, tier2: -2.04, trim: -1.93 }
function makePlinth(THREE: ThreeNS, kit: Kit) {
  const g = new THREE.Group()
  const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.85, 0.3, 64), kit.stone)
  tier1.position.y = PLINTH_Y.tier1
  const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.35, 0.22, 64), kit.stone)
  tier2.position.y = PLINTH_Y.tier2
  const trim = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.03, 12, 96), kit.gold)
  trim.rotation.x = Math.PI / 2
  trim.position.y = PLINTH_Y.trim
  g.add(tier1, tier2, trim)
  return g
}

// ── Variant 1: scales only ───────────────────────────────────────────────────
function buildScales(THREE: ThreeNS) {
  const kit = makeKit(THREE)
  const root = new THREE.Group()
  root.add(makePlinth(THREE, kit))

  const profile = [
    [0.0001, -1.92], [0.46, -1.92], [0.46, -1.84], [0.36, -1.8], [0.3, -1.7],
    [0.2, -1.55], [0.15, -1.3], [0.12, -0.6], [0.12, 0.4], [0.15, 0.9],
    [0.2, 1.15], [0.26, 1.22], [0.2, 1.3], [0.13, 1.38], [0.1, 1.55], [0.0001, 1.58],
  ].map(([x, y]) => new THREE.Vector2(x, y))
  root.add(new THREE.Mesh(new THREE.LatheGeometry(profile, 48), kit.gold))

  const { beam, panL, panR } = makeBalance(THREE, kit, 1)
  beam.position.y = 1.7
  root.add(beam)

  return { root, beam, panL, panR, dispose: () => kit.dispose(root), frame: { cx: 0, cy: -0.15, halfW: 3.4, halfH: 3.0 } }
}

// ── Variant 2: Lady Justice ──────────────────────────────────────────────────
function buildLady(THREE: ThreeNS) {
  const kit = makeKit(THREE)
  const { gold, goldSoft, silk, rod, ball, v } = kit
  const root = new THREE.Group()
  root.add(makePlinth(THREE, kit))

  // Flowing robe (turned profile): hem → waist → bust → neck
  const robe = [
    [0.0001, -1.92], [0.82, -1.92], [0.85, -1.8], [0.78, -1.2], [0.64, -0.6], [0.46, -0.05],
    [0.33, 0.5], [0.28, 0.95], [0.33, 1.12], [0.32, 1.25], [0.21, 1.37], [0.1, 1.45], [0.085, 1.63], [0.0001, 1.63],
  ].map(([x, y]) => new THREE.Vector2(x, y))
  root.add(new THREE.Mesh(new THREE.LatheGeometry(robe, 64), gold))

  const hem = new THREE.Mesh(new THREE.TorusGeometry(0.83, 0.03, 12, 96), goldSoft)
  hem.rotation.x = Math.PI / 2; hem.position.y = -1.88
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.305, 0.03, 12, 64), goldSoft)
  belt.rotation.x = Math.PI / 2; belt.position.y = 0.8
  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), gold)
  shoulders.scale.set(0.56, 0.21, 0.31); shoulders.position.y = 1.3
  root.add(hem, belt, shoulders)

  // Head, hair, bun and the blindfold (emerald silk so it reads clearly)
  const headY = 1.85
  const head = ball(0.23, 0, headY, 0)
  head.scale.y = 1.1
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.248, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.58), goldSoft)
  hair.position.set(0, headY + 0.02, -0.012); hair.rotation.x = -0.28
  const bun = ball(0.125, 0, headY + 0.16, -0.22, goldSoft)
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.243, 0.243, 0.1, 40, 1, true), silk)
  band.position.y = headY + 0.02
  const knot = ball(0.055, 0, headY + 0.02, -0.245, silk)
  root.add(head, hair, bun, band, knot)

  // Left arm (viewer's left): raised, holding the scales on a short handle
  const S1 = v(-0.52, 1.28, 0), E1 = v(-1.22, 1.0, 0.12), H1 = v(-1.72, 1.6, 0.15), P = v(-1.72, 2.55, 0.15)
  root.add(rod(S1, E1, 0.09, gold), rod(E1, H1, 0.08, gold), ball(0.095, E1.x, E1.y, E1.z), ball(0.105, H1.x, H1.y, H1.z),
           rod(H1, P, 0.032, goldSoft))
  const { beam, panL, panR } = makeBalance(THREE, kit, 0.42)
  beam.position.copy(P)
  root.add(beam)

  // Right arm (viewer's right): holding a sword point-down beside the robe
  const S2 = v(0.52, 1.28, 0), E2 = v(0.88, 0.8, 0.08), H2 = v(1.1, 0.37, 0.25)
  root.add(rod(S2, E2, 0.09, gold), rod(E2, H2, 0.08, gold), ball(0.095, E2.x, E2.y, E2.z), ball(0.11, H2.x, H2.y, H2.z))
  const sword = new THREE.Group()
  sword.position.set(H2.x, 0, H2.z)
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.44, 16), goldSoft); grip.position.y = 0.4
  const pommel = ball(0.065, 0, 0.66)
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.065, 0.1), gold); guard.position.y = 0.16
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.13, 1.76, 0.03), gold); blade.position.y = -0.74
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.092, 0.3, 4), gold)
  tip.rotation.set(Math.PI, Math.PI / 4, 0); tip.scale.z = 0.33; tip.position.y = -1.77
  sword.add(grip, pommel, guard, blade, tip)
  root.add(sword)

  return { root, beam, panL, panR, dispose: () => kit.dispose(root), frame: { cx: -0.8, cy: 0.05, halfW: 2.55, halfH: 3.1 } }
}

// Which 3D object the hero shows: the full statue, or just the scales.
const HERO_OBJECT: "lady" | "scales" = "lady"

// Simple static fallback if WebGL is unavailable
function ScalesFallback() {
  const g = C.gold
  return (
    <svg viewBox="0 0 400 400" style={{ width: "100%", height: "100%" }} aria-hidden>
      <defs>
        <linearGradient id="gGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F1D77A" /><stop offset="1" stopColor={g} />
        </linearGradient>
      </defs>
      <g stroke="url(#gGold)" strokeWidth="5" fill="none" strokeLinecap="round">
        <path d="M200 70 V320" /><path d="M70 100 H330" />
        <path d="M70 100 L40 220 M70 100 L100 220 M330 100 L300 220 M330 100 L360 220" strokeWidth="2.5" />
        <path d="M30 220 Q70 262 110 220 Z M290 220 Q330 262 370 220 Z" fill="url(#gGold)" />
        <path d="M140 340 H260" strokeWidth="9" />
      </g>
      <circle cx="200" cy="64" r="9" fill="url(#gGold)" />
    </svg>
  )
}

function JusticeScales() {
  const hostRef  = useRef<HTMLDivElement>(null)
  const swingRef = useRef<() => void>(() => {})
  const [fallback, setFallback] = useState(false)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    let disposed = false
    let cleanup = () => {}

    ;(async () => {
      try {
        const THREE = await import("three")
        const { RoomEnvironment } = await import("three/examples/jsm/environments/RoomEnvironment.js")
        if (disposed) return

        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches

        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" })
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
        renderer.setClearColor(0x000000, 0)
        renderer.toneMapping = THREE.ACESFilmicToneMapping
        renderer.toneMappingExposure = 1.05
        renderer.domElement.style.cssText = "display:block;width:100%;height:100%;touch-action:pan-y"
        host.appendChild(renderer.domElement)

        const scene = new THREE.Scene()
        const pmrem = new THREE.PMREMGenerator(renderer)
        const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
        scene.environment = envTex

        const key = new THREE.DirectionalLight(0xfff1d0, 2.2)
        key.position.set(4, 6, 5)
        const rim = new THREE.PointLight(0x00d68f, 40, 24)   // emerald rim light — ties it to the brand
        rim.position.set(-5, 2, -3)
        scene.add(key, rim)

        const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100)
        const { root, beam, panL, panR, dispose, frame: fit } = (HERO_OBJECT === "lady" ? buildLady : buildScales)(THREE)
        scene.add(root)

        // Animation state
        const pointer = { x: 0, y: 0 }
        let angle = 0, vel = 0, yaw = reduce ? -0.35 : 0, pitch = 0, dir = 1
        let running = false, raf = 0
        const clock = new THREE.Clock()

        const draw = () => renderer.render(scene, camera)

        const resize = () => {
          const w = host.clientWidth, h = host.clientHeight
          if (!w || !h) return
          renderer.setSize(w, h, false)
          camera.aspect = w / h
          const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
          // fit the whole object, on wide and narrow containers alike
          const dist = Math.max(fit.halfH / t, fit.halfW / (t * camera.aspect))
          camera.position.set(fit.cx, fit.cy + 0.9, dist)
          camera.lookAt(fit.cx, fit.cy, 0)
          camera.updateProjectionMatrix()
          if (!running) { root.rotation.y = yaw; draw() }
        }

        const frame = () => {
          raf = requestAnimationFrame(frame)
          const dt = Math.min(clock.getDelta(), 0.05)
          const t = clock.elapsedTime

          // beam: damped spring around a gentle sway; click adds an impulse
          const target = Math.sin(t * 0.9) * 0.035
          vel += (-16 * (angle - target) - 2.4 * vel) * dt
          angle += vel * dt
          beam.rotation.z = angle
          panL.rotation.z = -angle
          panR.rotation.z = -angle

          const ease = Math.min(dt * 3, 1)
          yaw   += (Math.sin(t * 0.3) * 0.45 + pointer.x * 0.55 - yaw) * ease
          pitch += (pointer.y * 0.12 - pitch) * ease
          root.rotation.y = yaw
          root.rotation.x = pitch
          root.position.y = Math.sin(t * 1.1) * 0.05
          draw()
        }
        const start = () => { if (!running && !reduce) { running = true; clock.getDelta(); frame() } }
        const stop  = () => { running = false; cancelAnimationFrame(raf) }

        const onMove = (e: PointerEvent) => {
          const r = host.getBoundingClientRect()
          pointer.x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width  - 0.5) * 2))
          pointer.y = Math.max(-1, Math.min(1, ((e.clientY - r.top)  / r.height - 0.5) * 2))
        }
        const onLeave = () => { pointer.x = 0; pointer.y = 0 }
        host.addEventListener("pointermove", onMove)
        host.addEventListener("pointerleave", onLeave)
        swingRef.current = () => { dir *= -1; vel += dir * 0.9 }

        const ro = new ResizeObserver(resize)
        ro.observe(host)
        const io = new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()))
        io.observe(host)
        const onVis = () => (document.hidden ? stop() : start())
        document.addEventListener("visibilitychange", onVis)

        resize()
        start()

        cleanup = () => {
          stop()
          ro.disconnect(); io.disconnect()
          document.removeEventListener("visibilitychange", onVis)
          host.removeEventListener("pointermove", onMove)
          host.removeEventListener("pointerleave", onLeave)
          dispose()
          envTex.dispose(); pmrem.dispose(); renderer.dispose()
          renderer.domElement.remove()
        }
      } catch {
        if (!disposed) setFallback(true)   // no WebGL → static SVG scales
      }
    })()

    return () => { disposed = true; cleanup() }
  }, [])

  return (
    <div
      ref={hostRef}
      role="img"
      aria-label={HERO_OBJECT === "lady" ? "Three-dimensional golden statue of blindfolded Lady Justice holding scales and a sword" : "Three-dimensional golden scales of justice"}
      onClick={() => swingRef.current()}
      style={{ position: "absolute", inset: 0, cursor: "pointer" }}
    >
      {fallback && <ScalesFallback />}
      {!fallback && (
        <div style={{
          position: "absolute", bottom: 4, left: 0, right: 0, textAlign: "center",
          fontSize: 11, color: C.textDim, letterSpacing: "0.3px", pointerEvents: "none",
        }}>
          Click to weigh the scales
        </div>
      )}
    </div>
  )
}

// ═════════════════════════════════════════════════════════════════════════════
// HERO VISUAL — Lady Justice / scales with orbit rings + keyword chips
// ═════════════════════════════════════════════════════════════════════════════
function HeroVisual() {
  return (
    <div style={{
      position: "relative", width: "100%", height: 520,
      display: "flex", alignItems: "center", justifyContent: "center",
      perspective: 1400,
    }}>
      {/* Concentric orbit rings — each with a slightly different tilt */}
      {[520, 410, 300].map((size, ri) => (
        <div key={ri} style={{
          position: "absolute",
          width: size, height: size, borderRadius: "50%",
          border: `1px solid ${ri === 0 ? C.em + "20" : ri === 1 ? C.em + "14" : C.em + "30"}`,
          animation: `orbitSpin ${18 + ri * 7}s linear infinite ${ri % 2 ? "reverse" : ""}`,
          boxShadow: ri === 2 ? `0 0 0 1px ${C.em}10` : "none",
        }} />
      ))}

      {/* Central ambient glow */}
      <div style={{
        position: "absolute", width: 280, height: 280, borderRadius: "50%",
        background: `radial-gradient(circle, ${C.em}1A 0%, transparent 70%)`,
        filter: "blur(28px)",
      }} />

      {/* Soft pool of light under the plinth */}
      <div aria-hidden style={{
        position: "absolute", left: HERO_OBJECT === "lady" ? "62%" : "50%", bottom: 46, transform: "translateX(-50%)",
        width: 360, height: 70, borderRadius: "50%",
        background: `radial-gradient(ellipse, ${C.em}33 0%, transparent 70%)`,
        filter: "blur(14px)",
      }} />

      {/* The 3D justice object */}
      <JusticeScales />

      {/* Floating law-keyword chips */}
      {[
        { label: "Land Law",      x: "8%",  y: "18%", delay: "0s"    },
        { label: "Succession",    x: "72%", y: "12%", delay: "0.8s"  },
        { label: "Official Gazette", x: "78%", y: "70%", delay: "1.6s" },
        { label: "Abunzi",        x: "4%",  y: "72%", delay: "2.4s"  },
        { label: "Verified",      x: "42%", y: "6%",  delay: "1.2s"  },
      ].map((chip, i) => (
        <div key={i} style={{
          position: "absolute", left: chip.x, top: chip.y,
          background: `rgba(0,0,0,0.55)`,
          border: `1px solid ${C.lineHi}`,
          backdropFilter: "blur(10px)",
          borderRadius: 100,
          padding: "5px 12px",
          fontSize: 11, fontWeight: 600, color: C.em,
          letterSpacing: "0.4px",
          animation: "floatY 4.5s ease-in-out infinite",
          animationDelay: chip.delay,
          boxShadow: `0 0 16px ${C.emGlow}`,
          whiteSpace: "nowrap", pointerEvents: "none",
        }}>
          {chip.label}
        </div>
      ))}

      {/* Floating dots */}
      {[
        { x: "22%", y: "40%", d: "0.3s",  s: 4 },
        { x: "88%", y: "45%", d: "1.1s",  s: 3 },
        { x: "60%", y: "86%", d: "2.0s",  s: 5 },
        { x: "14%", y: "55%", d: "0.7s",  s: 3 },
      ].map((p, i) => (
        <div key={i} style={{
          position: "absolute", left: p.x, top: p.y,
          width: p.s, height: p.s, borderRadius: "50%",
          background: C.em,
          boxShadow: `0 0 ${p.s * 4}px ${C.em}`,
          animation: "floatY 4s ease-in-out infinite",
          animationDelay: p.d,
        }} />
      ))}
    </div>
  )
}

// ═════════════════════════════════════════════════════════════════════════════
// HERO SECTION
// ═════════════════════════════════════════════════════════════════════════════
function HeroSection() {
  const { display, lang } = useTypewriter(typewriterPhrases)

  const stats = [
    { value: "3",        label: "Languages"        },
    { value: "Gazette",  label: "Verified source"  },
    { value: "100%",     label: "Citation-checked" },
  ]

  return (
    <section style={{ position: "relative", overflow: "hidden", background: C.bg, minHeight: "91vh", display: "flex", alignItems: "center" }}>
      <PerspectiveGrid />

      <div style={{
        maxWidth: 1240, margin: "0 auto",
        padding: "60px 32px 100px",
        position: "relative", zIndex: 1, width: "100%",
      }}>
        <div className="hero-grid" style={{
          display: "grid",
          gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)",
          gap: 72, alignItems: "center",
        }}>
          {/* ── Left copy ─────────────────────────────────────────── */}
          <div>
            {/* Kicker chip */}
            <div style={{
              display: "inline-flex", alignItems: "center", gap: 8,
              marginBottom: 28, padding: "6px 14px 6px 10px",
              borderRadius: 100, border: `1px solid ${C.lineHi}`,
              background: C.emGlowSoft,
            }}>
              <span style={{
                width: 7, height: 7, borderRadius: "50%",
                background: C.em, display: "inline-block",
                boxShadow: `0 0 10px ${C.em}`,
                animation: "pulseGlow 2s ease-in-out infinite",
              }} />
              <span style={{ fontSize: 12.5, fontWeight: 600, color: C.em, letterSpacing: "0.4px" }}>
                Your Legal Edge · Rwanda
              </span>
            </div>

            {/* Headline */}
            <h1 style={{
              fontSize: "clamp(38px, 5.2vw, 66px)",
              fontWeight: 700, lineHeight: 1.05,
              color: C.textPrimary, margin: "0 0 24px",
              fontFamily: fontDisplay, letterSpacing: "-2px",
            }}>
              Legal answers,<br />
              <span style={{
                background: `linear-gradient(135deg, ${C.em} 0%, ${C.teal} 100%)`,
                WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}>
                verified before
              </span>
              <br />
              they reach you.
            </h1>

            {/* Typewriter strip */}
            <div style={{
              minHeight: 36, marginBottom: 28,
              display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap",
            }}>
              <span style={{
                fontSize: 11, fontWeight: 700, letterSpacing: "0.6px",
                background: C.emGlowSoft, color: C.em,
                border: `1px solid ${C.lineFocus}`,
                borderRadius: 6, padding: "4px 10px", flexShrink: 0,
              }}>{lang}</span>
              <span style={{ fontSize: 17, color: C.textSecondary, fontStyle: "italic" }}>
                {display}<span style={{ animation: "blink 1s step-end infinite", color: C.em }}>|</span>
              </span>
            </div>

            {/* Sub-copy */}
            <p style={{
              fontSize: 16, color: C.textSecondary, lineHeight: 1.75,
              maxWidth: 480, margin: "0 0 40px",
            }}>
              Rwanda&apos;s first AI legal research agent — it searches the Official Gazette,
              checks its own confidence, and cites every claim before it speaks.
            </p>

            {/* CTA row */}
            <div style={{ display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
              <a href="/chat" style={{
                display: "inline-flex", alignItems: "center", gap: 8,
                padding: "14px 30px", borderRadius: 100, textDecoration: "none",
                background: `linear-gradient(135deg, ${C.em} 0%, ${C.emDim} 100%)`,
                color: "#fff", fontWeight: 700, fontSize: 15,
                boxShadow: `0 4px 32px rgba(0,214,143,0.3), 0 0 0 1px ${C.emGlow}`,
                transition: "transform 0.2s, box-shadow 0.2s",
              }}
                onMouseEnter={e => {
                  e.currentTarget.style.transform = "translateY(-2px)"
                  e.currentTarget.style.boxShadow = `0 8px 40px rgba(0,214,143,0.45), 0 0 0 1px ${C.em}44`
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.transform = "none"
                  e.currentTarget.style.boxShadow = `0 4px 32px rgba(0,214,143,0.3), 0 0 0 1px ${C.emGlow}`
                }}
              >
                Start for free <span style={{ fontSize: 16 }}>→</span>
              </a>

              <a href="#how-it-works" style={{
                display: "inline-flex", alignItems: "center", gap: 6,
                padding: "14px 22px", borderRadius: 100, textDecoration: "none",
                border: `1px solid ${C.lineHi}`,
                color: C.textPrimary, fontSize: 14, fontWeight: 600,
                transition: "border-color 0.2s, color 0.2s",
              }}
                onMouseEnter={e => {
                  e.currentTarget.style.borderColor = C.em + "55"
                  e.currentTarget.style.color = C.em
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.borderColor = C.lineHi
                  e.currentTarget.style.color = C.textPrimary
                }}
              >
                See how it works
              </a>
            </div>

            {/* Stats row */}
            <div style={{
              display: "flex", gap: 44, marginTop: 56,
              paddingTop: 32, borderTop: `1px solid ${C.line}`,
            }}>
              {stats.map((s, i) => (
                <div key={i}>
                  <div style={{
                    fontWeight: 700, fontSize: 21,
                    color: C.textPrimary, fontFamily: fontDisplay,
                    letterSpacing: "-0.5px",
                  }}>{s.value}</div>
                  <div style={{ fontSize: 12, color: C.textDim, marginTop: 4, fontWeight: 500 }}>{s.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* ── Right visual ──────────────────────────────────────── */}
          <HeroVisual />
        </div>
      </div>

      <style>{`
        @keyframes blink     { 0%,100%{opacity:1} 50%{opacity:0} }
        @keyframes orbitSpin { from{transform:rotate(0)} to{transform:rotate(360deg)} }
        @keyframes float3d   {
          0%,100% { transform: rotateX(-14deg) rotateY(26deg) translateY(0px); }
          50%     { transform: rotateX(-14deg) rotateY(38deg) translateY(-16px); }
        }
        @keyframes floatY    {
          0%,100% { transform: translateY(0px); opacity: 0.75; }
          50%     { transform: translateY(-12px); opacity: 1; }
        }
        @keyframes pulseGlow {
          0%,100% { opacity: 1; transform: scale(1); }
          50%     { opacity: 0.65; transform: scale(0.9); }
        }
        @keyframes gradientShift {
          0%   { background-position: 0% 50%; }
          50%  { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        @media (max-width: 920px) {
          .hero-grid  { grid-template-columns: 1fr !important; }
          .nav-links  { display: none !important; }
        }
      `}</style>
    </section>
  )
}

// ═════════════════════════════════════════════════════════════════════════════
// TRUST BAR
// ═════════════════════════════════════════════════════════════════════════════
function TrustBar() {
  const items = ["Kigali Community Council", "Rwanda Legal Literacy Network", "Nyamagabe District", "Abunzi Mediators", "Official Gazette Rwanda"]
  return (
    <section style={{ background: C.bgMid, padding: "22px 32px", borderTop: `1px solid ${C.line}`, borderBottom: `1px solid ${C.line}` }}>
      <div style={{ maxWidth: 1240, margin: "0 auto", display: "flex", alignItems: "center", gap: 28, flexWrap: "wrap", justifyContent: "center" }}>
        <span style={{ fontSize: 10, fontWeight: 700, color: C.textDim, letterSpacing: "2.5px", textTransform: "uppercase" }}>
          Trusted by
        </span>
        {items.map((it, i) => (
          <span key={i} style={{ fontSize: 13, fontWeight: 500, color: C.textSecondary }}>{it}</span>
        ))}
      </div>
    </section>
  )
}

// ═════════════════════════════════════════════════════════════════════════════
// FEATURE CARD
// ═════════════════════════════════════════════════════════════════════════════
function FeatureCard({ icon, title, desc }: { icon: string; title: string; desc: string }) {
  const [hovered, setHovered] = useState(false)
  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        padding: "30px 28px", borderRadius: 16,
        border: `1px solid ${hovered ? C.em + "44" : C.line}`,
        background: hovered ? C.surfaceHi : C.surface,
        transition: "all 0.28s ease",
        transform: hovered ? "translateY(-5px)" : "none",
        boxShadow: hovered ? `0 24px 56px rgba(0,0,0,0.55), 0 0 0 1px ${C.em}18` : "0 1px 3px rgba(0,0,0,0.3)",
        cursor: "default", position: "relative", overflow: "hidden",
      }}
    >
      {hovered && (
        <div style={{
          position: "absolute", top: -80, right: -80,
          width: 200, height: 200, borderRadius: "50%",
          background: `radial-gradient(circle, ${C.em}18 0%, transparent 70%)`,
          pointerEvents: "none",
        }} />
      )}
      {/* Icon box — gold-trimmed on hover */}
      <div style={{
        width: 48, height: 48, borderRadius: 12,
        background: hovered ? C.goldSoft : C.emGlowSoft,
        border: `1px solid ${hovered ? C.gold + "55" : C.em + "28"}`,
        display: "flex", alignItems: "center", justifyContent: "center",
        color: hovered ? C.gold : C.em, fontSize: 22, marginBottom: 20,
        transition: "all 0.28s",
      }}>
        {icon}
      </div>
      <h3 style={{ fontWeight: 700, fontSize: 15.5, color: C.textPrimary, margin: "0 0 10px", fontFamily: fontDisplay }}>
        {title}
      </h3>
      <p style={{ fontSize: 13.5, color: C.textSecondary, lineHeight: 1.68, margin: 0 }}>{desc}</p>
    </div>
  )
}

// ═════════════════════════════════════════════════════════════════════════════
// FEATURES SECTION
// ═════════════════════════════════════════════════════════════════════════════
function FeaturesSection() {
  const features = [
    { icon: "◈", title: "Verifies before it answers",   desc: "Every response is checked against what was actually retrieved from the Gazette before it's shown to you — no legal claim ships without a real citation." },
    { icon: "↻", title: "Retries when unsure",          desc: "If the first search doesn't turn up a strong match, the agent automatically searches again rather than handing you a shaky answer." },
    { icon: "◐", title: "Three languages",              desc: "Fluent Kinyarwanda, English, and French. Every citizen gets clarity in their own language, with plain everyday words instead of legal jargon." },
    { icon: "▣", title: "Source-locked citations",      desc: "The agent can only cite a law or article it actually retrieved — never one it recalls from memory. Every citation traces back to the Official Gazette." },
    { icon: "◇", title: "Connects you to a lawyer",     desc: "When a question needs more than information, the agent surfaces a verified advocate near you, in your language, with a pre-written briefing note." },
    { icon: "◆", title: "Built for Abunzi",             desc: "Designed specifically for Rwanda's community mediators — real-time, confidence-checked law lookup mid-session, in Kinyarwanda." },
  ]
  return (
    <section id="features" style={{ padding: "110px 32px", background: C.bg, position: "relative" }}>
      <div style={{ maxWidth: 1240, margin: "0 auto" }}>
        <SectionHead kicker="Capabilities"
          title={<>An agent, <span style={{ color: C.em }}>not a chatbot</span></>}
          sub="It doesn't just answer — it checks its own work first. Purpose-built for Rwanda's legal ecosystem."
        />
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 18 }}>
          {features.map((f, i) => <FeatureCard key={i} {...f} />)}
        </div>
      </div>
    </section>
  )
}

// ═════════════════════════════════════════════════════════════════════════════
// HOW IT WORKS
// ═════════════════════════════════════════════════════════════════════════════
function HowItWorks() {
  const steps = [
    { n: "01", icon: "💬", title: "Ask in your language",       desc: "Type in Kinyarwanda, English, or French — everyday words, no legal jargon." },
    { n: "02", icon: "🔍", title: "Search, check, retry",       desc: "Hybrid search across the Official Gazette — checks confidence, retries if the first pass is weak." },
    { n: "03", icon: "✅", title: "Get a verified answer",      desc: "Every claim checked before it reaches you — cited by law and article, never invented." },
  ]
  return (
    <section id="how-it-works" style={{ padding: "110px 32px", background: C.bgMid, position: "relative", borderTop: `1px solid ${C.line}`, borderBottom: `1px solid ${C.line}` }}>
      <div style={{ maxWidth: 1240, margin: "0 auto" }}>
        <SectionHead center kicker="How it works" title="Three steps to a verified answer" />

        {/* Connector track */}
        <div style={{ position: "relative" }}>
          <div style={{
            position: "absolute", top: 40, left: "calc(16.5% + 40px)", right: "calc(16.5% + 40px)",
            height: 1,
            background: `linear-gradient(90deg, ${C.em}44, ${C.em}88, ${C.em}44)`,
            zIndex: 0,
          }} />

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 32, position: "relative", zIndex: 1 }}>
            {steps.map((s, i) => (
              <div key={i} style={{ textAlign: "center" }}>
                <div style={{
                  width: 80, height: 80, borderRadius: "50%",
                  margin: "0 auto 28px",
                  background: `linear-gradient(135deg, ${C.emDeep} 0%, ${C.bgMid} 100%)`,
                  border: `1px solid ${C.em}55`,
                  display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
                  boxShadow: `0 0 40px ${C.emGlow}, 0 0 0 8px ${C.emGlowSoft}`,
                }}>
                  <span style={{ fontSize: 24 }}>{s.icon}</span>
                </div>
                <div style={{ fontSize: 10, fontWeight: 700, color: C.em, letterSpacing: "2px", marginBottom: 10 }}>
                  STEP {s.n}
                </div>
                <h3 style={{ fontWeight: 700, fontSize: 18, color: C.textPrimary, margin: "0 0 12px", fontFamily: fontDisplay }}>
                  {s.title}
                </h3>
                <p style={{ fontSize: 13.5, color: C.textSecondary, lineHeight: 1.7, maxWidth: 280, margin: "0 auto" }}>
                  {s.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

// ═════════════════════════════════════════════════════════════════════════════
// USE CASES
// ═════════════════════════════════════════════════════════════════════════════
function UseCasesSection() {
  const [active, setActive] = useState(0)
  const cases = [
    {
      label: "Abunzi Mediators", title: "For Community Mediators",
      desc: "Empower Rwanda's Abunzi with instant, Official Gazette-verified legal references during mediation sessions. Resolve land disputes faster, backed by an agent that checks its own confidence before it answers.",
      benefits: ["Instant law lookup mid-session", "Confidence-checked before every answer", "Kinyarwanda-first interface", "Case documentation tools"],
      accent: C.em,
    },
    {
      label: "Families", title: "For Families & Households",
      desc: "Help families understand their land and property rights without needing a lawyer for every question — and connect with a verified advocate when they need more than information.",
      benefits: ["Inheritance and succession guidance", "Connects you to a lawyer when needed", "Simple, jargon-free language", "Printable summaries"],
      accent: C.amber,
    },
    {
      label: "NGOs", title: "For NGOs & Legal Organizations",
      desc: "Organizations working on land rights gain a research agent, not just a search box. Scale your legal literacy programs with citations you can trust.",
      benefits: ["Community education resources", "Bulk dispute analysis", "Training material generation", "Impact reporting"],
      accent: C.teal,
    },
    {
      label: "Students", title: "For Law Students & Researchers",
      desc: "Access Rwanda's legal framework in structured, searchable format, with an agent that retries its own search rather than settling for a weak first match.",
      benefits: ["Structured legal framework access", "Multi-language materials", "Case law research tools", "Study guides and summaries"],
      accent: C.gold,
    },
  ]
  const c = cases[active]

  return (
    <section id="use-cases" style={{ padding: "110px 32px", background: C.bg }}>
      <div style={{ maxWidth: 1240, margin: "0 auto" }}>
        <SectionHead center kicker="Who it's for" title="Built for Rwanda's communities"
          sub="From community mediators to families and organizations — Amategeko serves everyone who needs legal clarity."
        />

        {/* Tab strip */}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center", marginBottom: 44 }}>
          {cases.map((cc, i) => (
            <button key={i} onClick={() => setActive(i)} style={{
              padding: "9px 22px", borderRadius: 100,
              border: `1px solid ${active === i ? cc.accent + "77" : C.line}`,
              background: active === i ? cc.accent + "18" : "transparent",
              color: active === i ? cc.accent : C.textSecondary,
              fontWeight: 600, fontSize: 13, cursor: "pointer",
              transition: "all 0.2s", fontFamily: fontSans,
              boxShadow: active === i ? `0 0 20px ${cc.accent}22` : "none",
            }}>
              {cc.label}
            </button>
          ))}
        </div>

        {/* Panel */}
        <div className="usecase-grid" style={{
          background: C.surface, borderRadius: 20, overflow: "hidden",
          border: `1px solid ${C.line}`,
          display: "grid", gridTemplateColumns: "1.2fr 1fr",
          boxShadow: `0 0 80px ${C.bg}`,
        }}>
          <div style={{ padding: 52 }}>
            <div style={{
              display: "inline-block", fontSize: 10.5, fontWeight: 700, letterSpacing: "1.5px",
              textTransform: "uppercase", color: c.accent,
              border: `1px solid ${c.accent}44`, background: c.accent + "14",
              borderRadius: 100, padding: "5px 14px", marginBottom: 22,
            }}>
              {c.label}
            </div>
            <h3 style={{ fontWeight: 700, fontSize: 27, color: C.textPrimary, margin: "0 0 18px", fontFamily: fontDisplay, letterSpacing: "-0.6px" }}>
              {c.title}
            </h3>
            <p style={{ color: C.textSecondary, fontSize: 14.5, lineHeight: 1.78, margin: "0 0 28px" }}>{c.desc}</p>
            <ul style={{ listStyle: "none", padding: 0, margin: "0 0 34px", display: "flex", flexDirection: "column", gap: 12 }}>
              {c.benefits.map((b, i) => (
                <li key={i} style={{ display: "flex", gap: 12, fontSize: 13.5, fontWeight: 500, color: C.textPrimary, alignItems: "center" }}>
                  <span style={{
                    width: 20, height: 20, borderRadius: "50%",
                    background: c.accent + "20", color: c.accent,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 11, fontWeight: 900, flexShrink: 0,
                  }}>✓</span>
                  {b}
                </li>
              ))}
            </ul>
            <button style={{
              padding: "12px 26px", borderRadius: 100,
              background: `linear-gradient(135deg, ${c.accent}, ${c.accent}BB)`,
              color: c.accent === C.em ? "#fff" : C.bg,
              fontWeight: 700, fontSize: 13.5, border: "none", cursor: "pointer",
              boxShadow: `0 4px 20px ${c.accent}33`,
              fontFamily: fontSans,
            }}>
              Learn more →
            </button>
          </div>

          {/* Right accent panel */}
          <div style={{
            background: `linear-gradient(135deg, ${c.accent}14 0%, transparent 80%)`,
            borderLeft: `1px solid ${C.line}`,
            display: "flex", alignItems: "center", justifyContent: "center",
            padding: 40, position: "relative", overflow: "hidden",
          }}>
            <div style={{
              position: "absolute", width: 300, height: 300, borderRadius: "50%",
              background: `radial-gradient(circle, ${c.accent}18 0%, transparent 70%)`,
              filter: "blur(40px)",
            }} />
            <div style={{ textAlign: "center", position: "relative" }}>
              <div style={{ fontSize: 80, marginBottom: 20 }}>
                {["⚖️", "🏠", "🏛️", "🎓"][active]}
              </div>
              <div style={{ fontSize: 19, fontWeight: 700, color: C.textPrimary, fontFamily: fontDisplay, marginBottom: 8 }}>
                {c.title}
              </div>
              <div style={{ fontSize: 13, color: C.textSecondary, maxWidth: 200, margin: "0 auto", lineHeight: 1.6 }}>
                Empowered by verified Rwandan legal intelligence
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

// ═════════════════════════════════════════════════════════════════════════════
// PRICING
// ═════════════════════════════════════════════════════════════════════════════
function PricingSection() {
  const [annual, setAnnual] = useState(true)

  const plans = [
    {
      name: "Community", desc: "For individuals and families",
      price: 0, annualPrice: 0, cta: "Start free",
      features: ["10 queries / month", "Kinyarwanda + English", "Basic case notes", "Email support"],
    },
    {
      name: "Professional", desc: "For mediators and legal professionals",
      price: 29, annualPrice: 24, cta: "Start trial", popular: true,
      features: ["Unlimited queries", "All 3 languages", "Full case management", "Priority support", "Document generation", "Gazette citation export"],
    },
    {
      name: "Organization", desc: "For NGOs and government agencies",
      price: 30, annualPrice: 25, cta: "Contact us",
      features: ["Everything in Professional", "Team collaboration", "Bulk dispute analysis", "Custom integrations", "Dedicated support", "Impact dashboards"],
    },
  ]

  return (
    <section id="pricing" style={{ padding: "110px 32px", background: C.bgMid, borderTop: `1px solid ${C.line}`, borderBottom: `1px solid ${C.line}` }}>
      <div style={{ maxWidth: 1240, margin: "0 auto" }}>
        <SectionHead center kicker="Pricing" title="Simple, transparent pricing" sub="Start free, scale as you grow." />

        {/* Toggle */}
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 52 }}>
          <div style={{
            display: "inline-flex", alignItems: "center", gap: 12,
            background: C.surface, borderRadius: 100,
            padding: "6px 6px 6px 20px", border: `1px solid ${C.line}`,
          }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: annual ? C.textDim : C.textPrimary }}>Monthly</span>
            <button onClick={() => setAnnual(!annual)} style={{
              width: 48, height: 26, borderRadius: 100, border: "none", cursor: "pointer",
              background: annual ? C.em : C.textDim,
              position: "relative", transition: "background 0.25s",
            }}>
              <span style={{
                position: "absolute", top: 3, left: annual ? 25 : 3,
                width: 20, height: 20, borderRadius: "50%",
                background: "#fff", transition: "left 0.25s",
                boxShadow: "0 1px 4px rgba(0,0,0,0.3)",
              }} />
            </button>
            <span style={{ fontSize: 13, fontWeight: 600, color: annual ? C.textPrimary : C.textDim, display: "inline-flex", alignItems: "center", gap: 7 }}>
              Annual
              <span style={{
                background: C.emGlowSoft, color: C.em, fontSize: 10, fontWeight: 700,
                padding: "3px 8px", borderRadius: 100, border: `1px solid ${C.em}44`,
              }}>−20%</span>
            </span>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 18, alignItems: "start" }}>
          {plans.map((p, i) => (
            <div key={i} style={{
              borderRadius: 20, overflow: "hidden",
              border: `1px solid ${p.popular ? C.em + "55" : C.line}`,
              background: p.popular ? `linear-gradient(180deg, ${C.surfaceHi}, ${C.surface})` : C.surface,
              boxShadow: p.popular ? `0 0 80px ${C.emGlow}, 0 0 0 1px ${C.em}18` : "0 1px 3px rgba(0,0,0,0.3)",
              transform: p.popular ? "scale(1.03)" : "none",
              position: "relative",
            }}>
              {p.popular && (
                <div style={{
                  background: `linear-gradient(90deg, ${C.em}, ${C.emDim})`,
                  padding: "9px 24px", textAlign: "center",
                  fontSize: 10.5, fontWeight: 800, color: "#fff",
                  letterSpacing: "2px",
                }}>
                  ★ MOST POPULAR
                </div>
              )}
              <div style={{ padding: 30 }}>
                <h3 style={{ fontWeight: 700, fontSize: 22, color: C.textPrimary, margin: "0 0 6px", fontFamily: fontDisplay }}>{p.name}</h3>
                <p style={{ fontSize: 13, color: C.textSecondary, margin: "0 0 24px" }}>{p.desc}</p>
                <div style={{ margin: "0 0 26px" }}>
                  {p.price !== null ? (
                    <>
                      <span style={{ fontSize: 44, fontWeight: 700, color: C.textPrimary, fontFamily: fontDisplay }}>
                        ${annual ? (p.annualPrice ?? p.price) : p.price}
                      </span>
                      <span style={{ fontSize: 14, color: C.textSecondary, fontWeight: 500 }}>/mo</span>
                      {annual && p.price > 0 && <div style={{ fontSize: 12, color: C.textDim, marginTop: 4 }}>Billed annually</div>}
                    </>
                  ) : (
                    <span style={{ fontSize: 34, fontWeight: 700, color: C.textPrimary, fontFamily: fontDisplay }}>Custom</span>
                  )}
                </div>
                <button style={{
                  width: "100%", padding: "13px", borderRadius: 100,
                  fontWeight: 700, fontSize: 14, cursor: "pointer", border: "none",
                  background: p.popular ? `linear-gradient(135deg, ${C.em}, ${C.emDim})` : C.emGlowSoft,
                  color: p.popular ? "#fff" : C.em,
                  boxShadow: p.popular ? `0 4px 24px ${C.emGlow}` : "none",
                  transition: "all 0.2s", fontFamily: fontSans,
                }}>
                  {p.cta}
                </button>
              </div>
              <div style={{ padding: "20px 30px 30px", borderTop: `1px solid ${C.line}` }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: C.textDim, letterSpacing: "1.5px", textTransform: "uppercase", marginBottom: 16 }}>
                  Includes
                </div>
                <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 10 }}>
                  {p.features.map((f, fi) => (
                    <li key={fi} style={{ display: "flex", gap: 10, fontSize: 13, fontWeight: 500, color: C.textPrimary, alignItems: "center" }}>
                      <span style={{ color: p.popular ? C.em : C.textSecondary, fontWeight: 900 }}>✓</span> {f}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ═════════════════════════════════════════════════════════════════════════════
// TESTIMONIALS
// ═════════════════════════════════════════════════════════════════════════════
function TestimonialsSection() {
  const [idx, setIdx] = useState(0)
  const testimonials = [
    { quote: "Amategeko helped our mediation team interpret land statutes clearly and resolve disputes faster than ever. It speaks our language — literally.", author: "Emmanuel N.", title: "Abunzi Mediator",    org: "Kigali Community Council"        },
    { quote: "The multi-lingual summaries make legal frameworks easy for citizens to understand. We use it in every community outreach session now.",          author: "Ariane M.",    title: "Community Liaison", org: "Nyamagabe District"              },
    { quote: "Official Gazette-backed responses have made our land conflict discussions far more grounded. Communities trust the source.",                      author: "Jean Pierre K.", title: "Legal Educator",  org: "Rwanda Legal Literacy Network"   },
  ]
  useEffect(() => {
    const t = setInterval(() => setIdx(i => (i + 1) % testimonials.length), 5000)
    return () => clearInterval(t)
  }, [testimonials.length])
  const t = testimonials[idx]

  return (
    <section id="testimonials" style={{ padding: "110px 32px", background: C.bg, position: "relative", overflow: "hidden" }}>
      {/* Large ambient glow */}
      <div aria-hidden style={{
        position: "absolute", top: "50%", left: "50%",
        transform: "translate(-50%, -50%)",
        width: 800, height: 400, borderRadius: "50%",
        background: `radial-gradient(ellipse, ${C.emGlowSoft} 0%, transparent 65%)`,
        filter: "blur(60px)", pointerEvents: "none",
      }} />

      <div style={{ maxWidth: 860, margin: "0 auto", textAlign: "center", position: "relative" }}>
        <SectionHead center kicker="Testimonials" title="Trusted by communities" />

        <div style={{
          background: C.surface, borderRadius: 24,
          padding: "52px 60px", border: `1px solid ${C.line}`,
          minHeight: 220, position: "relative",
          boxShadow: `0 0 100px ${C.emGlowSoft}, 0 0 0 1px ${C.line}`,
        }}>
          {/* Decorative quote mark */}
          <div style={{
            position: "absolute", top: 24, left: 40,
            fontSize: 80, color: C.em, lineHeight: 1,
            opacity: 0.15, fontFamily: "Georgia, serif", fontWeight: 700,
          }}>"</div>

          <p style={{
            fontSize: 19, fontStyle: "italic",
            color: C.textPrimary, lineHeight: 1.72, margin: "0 0 36px",
          }}>
            {t.quote}
          </p>

          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 14 }}>
            <div style={{
              width: 48, height: 48, borderRadius: "50%",
              background: `linear-gradient(135deg, ${C.em}, ${C.emDeep})`,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontWeight: 900, fontSize: 18, color: "#fff",
              boxShadow: `0 0 24px ${C.emGlow}`,
            }}>
              {t.author[0]}
            </div>
            <div style={{ textAlign: "left" }}>
              <div style={{ fontWeight: 600, fontSize: 15, color: C.textPrimary }}>{t.author}</div>
              <div style={{ fontSize: 13, color: C.textDim }}>{t.title} · {t.org}</div>
            </div>
          </div>
        </div>

        {/* Dots */}
        <div style={{ display: "flex", gap: 10, justifyContent: "center", marginTop: 28 }}>
          {testimonials.map((_, i) => (
            <button key={i} onClick={() => setIdx(i)} style={{
              width: i === idx ? 28 : 10, height: 10,
              borderRadius: 100, border: "none", cursor: "pointer",
              background: i === idx ? C.em : C.textDim,
              transition: "all 0.3s",
              boxShadow: i === idx ? `0 0 16px ${C.em}` : "none",
            }} />
          ))}
        </div>
      </div>
    </section>
  )
}

// ═════════════════════════════════════════════════════════════════════════════
// CTA
// ═════════════════════════════════════════════════════════════════════════════
function CTASection() {
  return (
    <section style={{ padding: "120px 32px", background: C.bgMid, borderTop: `1px solid ${C.line}`, textAlign: "center", position: "relative", overflow: "hidden" }}>
      <div aria-hidden style={{
        position: "absolute", top: "50%", left: "50%",
        transform: "translate(-50%, -50%)",
        width: 1000, height: 500,
        background: `radial-gradient(ellipse, ${C.emGlowSoft} 0%, transparent 60%)`,
        filter: "blur(40px)", pointerEvents: "none",
      }} />
      <div style={{ maxWidth: 680, margin: "0 auto", position: "relative" }}>
        <SectionHead center kicker="Get started today"
          title={<>Legal clarity, <span style={{ color: C.em }}>double-checked.</span></>}
        />
        <p style={{ fontSize: 16, color: C.textSecondary, lineHeight: 1.75, margin: "0 0 48px" }}>
          Join mediators, families, and organizations across Rwanda using an AI agent that searches,
          verifies, and cites the Official Gazette before it ever answers.
        </p>
        <div style={{ display: "flex", gap: 20, justifyContent: "center", flexWrap: "wrap", alignItems: "center" }}>
          <a href="/chat" style={{
            padding: "16px 40px", borderRadius: 100, textDecoration: "none",
            background: `linear-gradient(135deg, ${C.em} 0%, ${C.emDim} 100%)`,
            color: "#fff", fontWeight: 700, fontSize: 15,
            boxShadow: `0 4px 40px ${C.emGlow}`,
            transition: "transform 0.2s, box-shadow 0.2s",
          }}
            onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.boxShadow = `0 8px 56px rgba(0,214,143,0.45)` }}
            onMouseLeave={e => { e.currentTarget.style.transform = "none";              e.currentTarget.style.boxShadow = `0 4px 40px ${C.emGlow}` }}
          >
            Start for free →
          </a>
          <span style={{ fontSize: 13, color: C.textDim }}>No credit card required</span>
        </div>
      </div>
    </section>
  )
}

// ═════════════════════════════════════════════════════════════════════════════
// FOOTER
// ═════════════════════════════════════════════════════════════════════════════
function Footer() {
  const year = new Date().getFullYear()
  return (
    <footer style={{ background: C.bg, padding: "72px 32px 36px", color: C.textSecondary, borderTop: `1px solid ${C.line}` }}>
      <div style={{ maxWidth: 1240, margin: "0 auto" }}>
        <div className="footer-grid" style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr", gap: 40, marginBottom: 52 }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
              <div style={{
                width: 36, height: 36, borderRadius: 10,
                background: `linear-gradient(135deg, ${C.em}, ${C.emDeep})`,
                display: "flex", alignItems: "center", justifyContent: "center",
                boxShadow: `0 0 20px ${C.emGlow}`,
              }}>
                <span style={{ color: "#fff", fontWeight: 900, fontSize: 17, fontFamily: fontDisplay }}>A</span>
              </div>
              <span style={{ fontWeight: 700, fontSize: 17, color: C.textPrimary, fontFamily: fontDisplay }}>
                Amategeko<span style={{ color: C.em }}>.</span>
              </span>
            </div>
            <p style={{ fontSize: 13.5, lineHeight: 1.72, maxWidth: 300, color: C.textSecondary }}>
              Rwanda&apos;s AI legal research agent. Official Gazette-backed, self-verifying guidance
              in Kinyarwanda, English, and French.
            </p>
          </div>
          {[
            { heading: "Product", items: ["Features", "Pricing", "API Docs", "Changelog"] },
            { heading: "Company", items: ["About", "Blog", "Careers", "Contact"]           },
            { heading: "Legal",   items: ["Terms", "Privacy", "Cookies", "Security"]       },
          ].map((col, i) => (
            <div key={i}>
              <div style={{ fontSize: 10.5, fontWeight: 700, color: C.textPrimary, letterSpacing: "1.5px", textTransform: "uppercase", marginBottom: 18 }}>
                {col.heading}
              </div>
              <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 12 }}>
                {col.items.map(item => (
                  <li key={item}>
                    <a href="#"
                      style={{ fontSize: 13.5, color: C.textSecondary, textDecoration: "none", transition: "color 0.2s" }}
                      onMouseEnter={(e: ReactMouseEvent<HTMLAnchorElement>) => (e.currentTarget.style.color = C.em)}
                      onMouseLeave={(e: ReactMouseEvent<HTMLAnchorElement>) => (e.currentTarget.style.color = C.textSecondary)}
                    >{item}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <Rule />
        <div style={{ paddingTop: 24, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <span style={{ fontSize: 12.5, color: C.textDim }}>© {year} Amategeko AI. All rights reserved.</span>
          <span style={{ fontSize: 12.5, color: C.textDim }}>Built for Rwanda 🇷🇼</span>
        </div>
      </div>

      <style>{`
        @media (max-width: 900px) {
          .usecase-grid  { grid-template-columns: 1fr !important; }
          .footer-grid   { grid-template-columns: 1fr 1fr !important; }
        }
        @media (max-width: 560px) {
          .footer-grid   { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </footer>
  )
}

// ═════════════════════════════════════════════════════════════════════════════
// ROOT
// ═════════════════════════════════════════════════════════════════════════════
export default function App() {
  return (
    <div
      className={`${inter.variable} ${grotesk.variable}`}
      style={{
        fontFamily: fontSans, background: C.bg,
        color: C.textPrimary, margin: 0, padding: 0,
        minHeight: "100vh", WebkitFontSmoothing: "antialiased",
        MozOsxFontSmoothing: "grayscale",
      }}
    >
      <NavBar />
      <HeroSection />
      <TrustBar />
      <FeaturesSection />
      <HowItWorks />
      <UseCasesSection />
      <PricingSection />
      <TestimonialsSection />
      <CTASection />
      <Footer />
    </div>
  )
}