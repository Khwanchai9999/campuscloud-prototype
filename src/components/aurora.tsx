import { useEffect, useId, useRef, useState, type ReactNode, type CSSProperties } from 'react'
import { cx } from '../lib/util'

/** Reduced-motion aware check (user setting data-motion or OS preference) */
export const motionOff = () => typeof document !== 'undefined' && (document.documentElement.dataset.motion === 'reduced' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)

/* ---- Scroll reveal ---- */
export function Reveal({ children, className, delay = 0, as: Tag = 'div' }: { children: ReactNode; className?: string; delay?: number; as?: 'div' | 'li' }) {
  const ref = useRef<HTMLDivElement & HTMLLIElement>(null); const [on, setOn] = useState(false)
  useEffect(() => {
    const el = ref.current; if (!el) return
    if (motionOff() || typeof IntersectionObserver === 'undefined') { setOn(true); return }
    const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { setOn(true); io.disconnect() } }, { threshold: 0.12 })
    io.observe(el); return () => io.disconnect()
  }, [])
  return <Tag ref={ref} className={cx('reveal', on && 'in', className)} style={{ transitionDelay: `${delay}ms` }}>{children}</Tag>
}

/* ---- Animated number ---- */
export function AnimatedCounter({ value, duration = 900, suffix = '' }: { value: number; duration?: number; suffix?: string }) {
  const [v, setV] = useState(motionOff() ? value : 0)
  useEffect(() => {
    if (motionOff()) { setV(value); return }
    let raf = 0; const t0 = performance.now(); const from = 0
    const tick = (t: number) => { const k = Math.min(1, (t - t0) / duration); setV(Math.round(from + (value - from) * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(tick) }
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf)
  }, [value, duration])
  return <>{v.toLocaleString()}{suffix}</>
}

/* ---- Sparkline (deterministic from seed values) ---- */
export function Sparkline({ values, color = '#7C3AED', w = 90, h = 28 }: { values: number[]; color?: string; w?: number; h?: number }) {
  const id = useId(); if (values.length < 2) return null
  const mx = Math.max(...values), mn = Math.min(...values); const rng = mx - mn || 1
  const pts = values.map((v, i) => [(i / (values.length - 1)) * w, h - 3 - ((v - mn) / rng) * (h - 6)])
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')
  return <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden><defs><linearGradient id={id} x1="0" x2="1"><stop offset="0" stopColor="#22D3EE" /><stop offset="1" stopColor={color} /></linearGradient></defs><path d={d} fill="none" stroke={`url(#${id})`} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
}

/* ---- Circular compatibility ring ---- */
export function MatchScoreRing({ value, size = 64, label }: { value: number; size?: number; label?: string }) {
  const r = size / 2 - 6; const c = 2 * Math.PI * r; const id = useId(); const [p, setP] = useState(motionOff() ? value : 0)
  useEffect(() => { const t = setTimeout(() => setP(value), 60); return () => clearTimeout(t) }, [value])
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }} role="img" aria-label={`${label ?? 'compatibility'} ${value}%`}>
      <svg width={size} height={size} className="-rotate-90"><defs><linearGradient id={id} x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#22D3EE" /><stop offset="1" stopColor="#A855F7" /></linearGradient></defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(148,163,184,.3)" strokeWidth="5" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={`url(#${id})`} strokeWidth="5" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - p / 100)} style={{ transition: 'stroke-dashoffset 1s ease-out' }} /></svg>
      <span className="absolute text-sm font-bold">{value}%</span>
    </div>
  )
}

export function StatusPulse({ tone = 'green' }: { tone?: 'green' | 'amber' | 'red' | 'blue' }) {
  const c = { green: 'bg-ok', amber: 'bg-warn', red: 'bg-err', blue: 'bg-brand' }[tone]
  return <span className={cx('inline-block h-2 w-2 rounded-full', c, tone === 'green' && 'animate-pulseDot')} aria-hidden />
}
export function GlowBadge({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cx('inline-flex items-center gap-1.5 rounded-full border border-white/40 bg-white/15 px-3 py-1 text-xs font-medium text-white shadow-[0_0_18px_rgba(168,85,247,.45)] backdrop-blur', className)}>{children}</span>
}
export function ResourceMeter({ label, used, max, unit = '', icon, hint }: { label: string; used: number; max: number; unit?: string; icon?: ReactNode; hint?: string }) {
  const pct = Math.min(100, Math.round((used / Math.max(1, max)) * 100)); const tone = pct >= 90 ? '#EF4444' : pct >= 70 ? '#F59E0B' : '#3B82F6'
  return (
    <div className="card p-4"><div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand/10 text-brand">{icon}</span><div className="min-w-0"><p className="muted truncate">{label}</p><p className="text-lg font-bold">{used}{unit} <span className="text-sm font-normal text-slate-500">/ {max}{unit}</span></p></div></div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200/70 dark:bg-slate-700/60" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label}><div className="h-full rounded-full transition-all duration-1000" style={{ width: `${pct}%`, background: `linear-gradient(90deg,${tone},#A855F7)` }} /></div>
      <p className="mt-1 text-right text-xs text-slate-500">{pct}%{hint ? ` · ${hint}` : ''}</p></div>
  )
}

/* ---- Decorative hero art: floating laptop + cloud + orbit ---- */
export function HeroArt({ className, compact }: { className?: string; compact?: boolean }) {
  return (
    <div className={cx('pointer-events-none select-none', className)} aria-hidden>
      <svg viewBox="0 0 360 220" className={cx('w-full', !compact && 'animate-floaty')}>
        <defs>
          <linearGradient id="ha1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#C7D2FE" /><stop offset="1" stopColor="#8B5CF6" /></linearGradient>
          <linearGradient id="ha2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#1E1B4B" /><stop offset="1" stopColor="#4338CA" /></linearGradient>
          <linearGradient id="ha3" x1="0" x2="1"><stop offset="0" stopColor="#22D3EE" /><stop offset="1" stopColor="#A855F7" /></linearGradient>
        </defs>
        <ellipse cx="180" cy="110" rx="165" ry="46" fill="none" stroke="url(#ha3)" strokeWidth="2" opacity=".7" transform="rotate(-12 180 110)" />
        <ellipse cx="180" cy="116" rx="140" ry="34" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="1.2" transform="rotate(-12 180 110)" />
        <g transform="rotate(-6 180 120)">
          <rect x="82" y="40" width="196" height="124" rx="10" fill="url(#ha1)" />
          <rect x="90" y="48" width="180" height="108" rx="6" fill="url(#ha2)" />
          <rect x="98" y="56" width="60" height="6" rx="3" fill="#A5B4FC" /><rect x="98" y="68" width="40" height="5" rx="2.5" fill="#6366F1" />
          {[0, 1, 2].map(i => <rect key={i} x={98 + i * 34} y="84" width="28" height="22" rx="4" fill="#fff" fillOpacity=".12" />)}
          <rect x="98" y="114" width="100" height="5" rx="2.5" fill="#22D3EE" opacity=".8" /><rect x="98" y="126" width="76" height="5" rx="2.5" fill="#A855F7" opacity=".8" /><rect x="98" y="138" width="88" height="5" rx="2.5" fill="#EC4899" opacity=".7" />
          <path d="M210 100 q0-14 14-14 q4-10 16-8 q14 2 14 14 q10 2 10 12 q0 10-12 10 h-34 q-8 0-8-8z" fill="#fff" fillOpacity=".95" />
          <path d="M60 164 h240 l14 14 h-268z" fill="#C4B5FD" />
        </g>
        <circle cx="48" cy="52" r="5" fill="#22D3EE" /><circle cx="320" cy="168" r="4" fill="#EC4899" /><circle cx="300" cy="40" r="3" fill="#fff" />
        <g transform="translate(300 62)"><rect width="34" height="34" rx="8" fill="#fff" fillOpacity=".25" stroke="#fff" strokeOpacity=".6" /><text x="17" y="23" textAnchor="middle" fontSize="15" fill="#fff" fontFamily="monospace">&lt;/&gt;</text></g>
      </svg>
    </div>
  )
}

/* ---- Pointer spotlight card wrapper ---- */
export function GlassCard({ children, className, tilt }: { children: ReactNode; className?: string; tilt?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const move = (e: React.MouseEvent) => {
    const el = ref.current; if (!el || motionOff()) return; const r = el.getBoundingClientRect(); const x = e.clientX - r.left, y = e.clientY - r.top
    el.style.setProperty('--mx', `${x}px`); el.style.setProperty('--my', `${y}px`)
    if (tilt) el.style.transform = `perspective(900px) rotateX(${((y / r.height) - .5) * -6}deg) rotateY(${((x / r.width) - .5) * 6}deg) translateY(-2px)`
  }
  const leave = () => { if (ref.current && tilt) ref.current.style.transform = '' }
  return <div ref={ref} onMouseMove={move} onMouseLeave={leave} className={cx('card spot', className)} style={{ transition: 'transform .15s ease-out, box-shadow .25s' } as CSSProperties}>{children}</div>
}

/* ---- Aurora background blobs (landing / hero) ---- */
export function AuroraBackdrop({ className }: { className?: string }) {
  return (
    <div className={cx('pointer-events-none absolute inset-0 overflow-hidden', className)} aria-hidden>
      <div className="glow-blob absolute -left-40 -top-40 h-[430px] w-[430px] animate-drift" style={{ '--glow-c': 'rgba(124,58,237,.38)' } as CSSProperties} />
      <div className="glow-blob absolute -right-40 -top-6 h-[460px] w-[460px] animate-drift" style={{ animationDelay: '-6s', '--glow-c': 'rgba(34,211,238,.32)' } as CSSProperties} />
      <div className="glow-blob absolute -bottom-16 left-1/3 h-[380px] w-[380px] animate-drift" style={{ animationDelay: '-11s', '--glow-c': 'rgba(236,72,153,.26)' } as CSSProperties} />
    </div>
  )
}
