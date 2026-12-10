import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AlertCircle, AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, ChevronDown, Info, Search, X, Inbox, Loader2 } from 'lucide-react'
import { cx, initials } from '../lib/util'
import { useApp } from '../lib/store'
import { AnimatedCounter, HeroArt, Sparkline } from './aurora'

/* ---------- Badge ---------- */
export type Tone = 'slate' | 'blue' | 'green' | 'amber' | 'red' | 'purple' | 'cyan' | 'teal' | 'indigo'
const TONES: Record<Tone, string> = {
  slate: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  blue: 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300',
  green: 'bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-300',
  amber: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  red: 'bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300',
  purple: 'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
  cyan: 'bg-cyan-50 text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-300',
  teal: 'bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300',
  indigo: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
}
export function Badge({ tone = 'slate', children, className, dot }: { tone?: Tone; children: ReactNode; className?: string; dot?: boolean }) {
  return <span className={cx('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium', TONES[tone], className)}>{dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}{children}</span>
}
export const STATUS_TONE: Record<string, [Tone, string, string]> = {
  draft: ['slate', 'ฉบับร่าง', 'Draft'], queued: ['amber', 'รอคิว', 'Queued'], building: ['blue', 'กำลัง Build', 'Building'], ready: ['green', 'Ready', 'Ready'],
  failed: ['red', 'ล้มเหลว', 'Failed'], stopped: ['slate', 'หยุดแล้ว', 'Stopped'], archived: ['slate', 'เก็บถาวร', 'Archived'],
  not_submitted: ['slate', 'ยังไม่ส่ง', 'Not submitted'], submitted: ['blue', 'ส่งแล้ว', 'Submitted'], returned: ['amber', 'ส่งคืนแก้ไข', 'Returned'], graded: ['green', 'ตรวจแล้ว', 'Graded'], late: ['red', 'ล่าช้า', 'Late'],
  published: ['green', 'เผยแพร่แล้ว', 'Published'], closed: ['slate', 'ปิดรับ', 'Closed'], open: ['green', 'เปิด', 'Open'],
  pending: ['amber', 'รอตรวจสอบ', 'Pending Review'], approved: ['green', 'อนุมัติแล้ว', 'Approved'], rejected: ['red', 'ไม่อนุมัติ', 'Rejected'], revision: ['purple', 'ต้องแก้ไข', 'Requires Revision'],
  verified: ['green', 'ยืนยันแล้ว', 'Verified'], unverified: ['slate', 'ยังไม่ยืนยัน', 'Unverified'], active: ['green', 'ใช้งาน', 'Active'], inactive: ['slate', 'ปิดใช้งาน', 'Inactive'],
  accepted: ['green', 'ตอบรับ', 'Accepted'], declined: ['red', 'ปฏิเสธ', 'Declined'],
  available: ['green', 'Available', 'Available'], unknown: ['slate', 'Unknown', 'Unknown'], integration: ['amber', 'Requires Integration', 'Requires Integration'], na: ['red', 'Not Available', 'Not Available'],
}
export function StatusBadge({ s }: { s: string }) {
  const { lang } = useApp()
  const x = STATUS_TONE[s] ?? ['slate', s, s]
  return <Badge tone={x[0]} dot>{lang === 'th' ? x[1] : x[2]}</Badge>
}

/* ---------- Layout bits ---------- */
export function PageHeader({ title, desc, actions, icon }: { title: ReactNode; desc?: ReactNode; actions?: ReactNode; icon?: ReactNode }) {
  return (
    <header className="hero-aurora noise relative mb-6 overflow-hidden rounded-3xl p-5 text-white shadow-glow sm:p-7">
      <div className="pointer-events-none absolute -right-10 -top-10 h-56 w-56 rounded-full bg-white/10 blur-2xl" aria-hidden />
      <HeroArt compact className="absolute -bottom-3 right-4 hidden w-[300px] opacity-90 xl:block" />
      <div className="relative flex flex-wrap items-center justify-between gap-4 xl:pr-[280px]">
        <div className="flex min-w-0 items-start gap-4">
          {icon && <div className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/30 bg-white/15 shadow-[0_0_24px_rgba(255,255,255,.25)] backdrop-blur sm:flex">{icon}</div>}
          <div className="min-w-0"><h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>{desc && <p className="mt-1.5 max-w-3xl text-sm text-white/85">{desc}</p>}</div>
        </div>
        {actions && <div className="hero-actions flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  )
}
export function StatCard({ icon, label, value, sub, tone = 'blue', onClick, trend }: { icon: ReactNode; label: string; value: ReactNode; sub?: ReactNode; tone?: Tone; onClick?: () => void; trend?: number[] }) {
  const Tag = onClick ? 'button' : 'div'
  return (
    <Tag onClick={onClick} className={cx('card spot p-4 text-left', onClick && 'transition hover:-translate-y-0.5')}>
      <div className="flex items-start justify-between gap-2"><span className={cx('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', TONES[tone])}>{icon}</span>{trend && <Sparkline values={trend} />}</div>
      <p className="muted mt-3">{label}</p>
      <div className="text-2xl font-bold text-navy dark:text-white">{typeof value === 'number' ? <AnimatedCounter value={value} /> : value}</div>
      {sub && <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{sub}</div>}
    </Tag>
  )
}
export function Card({ title, actions, children, className, pad = true }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; pad?: boolean }) {
  return (
    <section className={cx('card', className)}>
      {(title || actions) && <header className="flex items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5 dark:border-slate-800"><h2 className="font-semibold text-navy dark:text-white">{title}</h2><div className="flex gap-2">{actions}</div></header>}
      <div className={pad ? 'p-5' : ''}>{children}</div>
    </section>
  )
}
export function Avatar({ name, hue = 220, size = 36 }: { name: string; hue?: number; size?: number }) {
  return <span aria-hidden className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white" style={{ width: size, height: size, fontSize: size * 0.42, background: `linear-gradient(135deg, hsl(${hue} 70% 50%), hsl(${(hue + 40) % 360} 70% 42%))` }}>{initials(name)}</span>
}
export function Thumb({ hue, label, src, className }: { hue: number; label?: string; src?: string; className?: string }) {
  if (src) return <img src={src} alt={label ?? ''} className={cx('object-cover', className)} />
  const h2 = (hue + 60) % 360
  return (
    <div className={cx('relative overflow-hidden', className)} style={{ background: `radial-gradient(120% 90% at 85% 0%, hsl(${h2} 85% 62% / .9), transparent 55%), linear-gradient(135deg, hsl(${hue} 70% 42%), hsl(${(hue + 30) % 360} 65% 24%))` }} role="img" aria-label={label}>
      <svg viewBox="0 0 160 100" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden>
        <ellipse cx="80" cy="56" rx="74" ry="20" fill="none" stroke="#fff" strokeOpacity=".28" transform="rotate(-10 80 56)" />
        <g transform="rotate(-5 80 56)"><rect x="38" y="20" width="84" height="54" rx="5" fill="#fff" fillOpacity=".16" stroke="#fff" strokeOpacity=".45" /><rect x="44" y="27" width="30" height="4" rx="2" fill="#fff" fillOpacity=".8" /><rect x="44" y="36" width="46" height="3" rx="1.5" fill="#fff" fillOpacity=".5" /><rect x="44" y="44" width="18" height="14" rx="3" fill="#fff" fillOpacity=".3" /><rect x="66" y="44" width="18" height="14" rx="3" fill="#fff" fillOpacity=".22" /><circle cx="108" cy="52" r="9" fill="#fff" fillOpacity=".35" /></g>
        <circle cx="16" cy="18" r="2.5" fill="#fff" fillOpacity=".8" /><circle cx="146" cy="82" r="2" fill="#fff" fillOpacity=".6" />
      </svg>
    </div>
  )
}
export function Progress({ value, tone = 'blue', label }: { value: number; tone?: 'blue' | 'green' | 'amber' | 'red'; label?: string }) {
  const c = { blue: 'bg-gradient-to-r from-brand to-violet2', green: 'bg-gradient-to-r from-teal2 to-ok', amber: 'bg-gradient-to-r from-warn to-pinky', red: 'bg-err' }[tone]
  return <div role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100} aria-label={label} className="h-2 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-700/60"><div className={cx('h-full rounded-full transition-all duration-1000', c)} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} /></div>
}
export function Skeleton({ className }: { className?: string }) { return <div className={cx('skeleton', className)} aria-hidden /> }
export function PageSkeleton() {
  return <div className="space-y-4" role="status" aria-label="loading"><Skeleton className="h-10 w-1/3" /><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[0, 1, 2, 3].map(i => <Skeleton key={i} className="h-28" />)}</div><Skeleton className="h-64" /></div>
}
export function Empty({ title, desc, action, icon }: { title: string; desc?: string; action?: ReactNode; icon?: ReactNode }) {
  return <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 px-6 py-12 text-center dark:border-slate-700"><div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800">{icon ?? <Inbox size={24} />}</div><p className="font-semibold text-slate-700 dark:text-slate-200">{title}</p>{desc && <p className="muted mt-1 max-w-sm">{desc}</p>}{action && <div className="mt-4">{action}</div>}</div>
}
export function ErrorState({ title, desc, onRetry }: { title: string; desc?: string; onRetry?: () => void }) {
  return <div role="alert" className="flex flex-col items-center rounded-2xl border border-red-200 bg-red-50 px-6 py-10 text-center dark:border-red-900 dark:bg-red-950/30"><AlertCircle className="mb-2 text-err" /><p className="font-semibold text-red-800 dark:text-red-300">{title}</p>{desc && <p className="mt-1 text-sm text-red-700/80 dark:text-red-300/80">{desc}</p>}{onRetry && <button className="btn-outline btn-sm mt-3" onClick={onRetry}>ลองอีกครั้ง</button>}</div>
}
export function Notice({ tone = 'blue', title, children, icon }: { tone?: 'blue' | 'amber' | 'green' | 'red' | 'purple'; title?: string; children?: ReactNode; icon?: ReactNode }) {
  const c = { blue: 'border-blue-200 bg-blue-50 text-blue-900 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200', amber: 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200', green: 'border-green-200 bg-green-50 text-green-900 dark:border-green-900 dark:bg-green-950/30 dark:text-green-200', red: 'border-red-200 bg-red-50 text-red-900 dark:border-red-900 dark:bg-red-950/30 dark:text-red-200', purple: 'border-violet-200 bg-violet-50 text-violet-900 dark:border-violet-900 dark:bg-violet-950/30 dark:text-violet-200' }[tone]
  return <div className={cx('flex gap-3 rounded-xl border p-3.5 text-sm', c)}><span className="mt-0.5 shrink-0">{icon ?? <Info size={18} />}</span><div>{title && <p className="font-semibold">{title}</p>}{children && <div className={title ? 'mt-0.5 opacity-90' : ''}>{children}</div>}</div></div>
}
export const DemoTag = ({ children = 'จำลอง / Simulated' }: { children?: ReactNode }) => <Badge tone="amber" className="!text-[10px] uppercase tracking-wide">{children}</Badge>

/* ---------- Form controls ---------- */
export function Field({ label, error, hint, required, children, className }: { label: ReactNode; error?: string; hint?: ReactNode; required?: boolean; children: ReactNode; className?: string }) {
  const id = useId()
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">{label}{required && <span className="ml-0.5 text-err" aria-hidden>*</span>}</label>
      <FieldCtx.Provider value={{ id, error: !!error }}>{children}</FieldCtx.Provider>
      {hint && !error && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
      {error && <p role="alert" className="mt-1 flex items-center gap-1 text-xs text-err"><AlertCircle size={12} />{error}</p>}
    </div>
  )
}
const FieldCtx = createContext<{ id: string; error: boolean }>({ id: '', error: false })
type InputP = React.InputHTMLAttributes<HTMLInputElement>
export function TextInput(p: InputP) { const f = useContext(FieldCtx); return <input id={f.id} aria-invalid={f.error} {...p} className={cx('input', f.error && 'err', p.className)} /> }
export function TextArea(p: React.TextareaHTMLAttributes<HTMLTextAreaElement>) { const f = useContext(FieldCtx); return <textarea id={f.id} aria-invalid={f.error} rows={3} {...p} className={cx('input', f.error && 'err', p.className)} /> }
export function Select({ children, ...p }: React.SelectHTMLAttributes<HTMLSelectElement>) { const f = useContext(FieldCtx); return <select id={f.id} aria-invalid={f.error} {...p} className={cx('input pr-8', f.error && 'err', p.className)}>{children}</select> }
export function Toggle({ checked, onChange, label, desc, disabled }: { checked: boolean; onChange: (v: boolean) => void; label?: ReactNode; desc?: ReactNode; disabled?: boolean }) {
  return (
    <label className={cx('flex items-start justify-between gap-4', disabled ? 'opacity-50' : 'cursor-pointer')}>
      {(label || desc) && <span><span className="block text-sm font-medium text-slate-700 dark:text-slate-200">{label}</span>{desc && <span className="block text-xs text-slate-500 dark:text-slate-400">{desc}</span>}</span>}
      <button type="button" role="switch" aria-checked={checked} disabled={disabled} onClick={() => onChange(!checked)} className={cx('relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition', checked ? 'bg-brand' : 'bg-slate-300 dark:bg-slate-700')}>
        <span className={cx('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all', checked ? 'left-[22px]' : 'left-0.5')} />
      </button>
    </label>
  )
}
export function Check({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; disabled?: boolean }) {
  return <label className="flex cursor-pointer items-center gap-2 text-sm"><input type="checkbox" disabled={disabled} className="h-4 w-4 rounded border-slate-300 text-brand focus:ring-brand" checked={checked} onChange={e => onChange(e.target.checked)} />{label}</label>
}
export function Radio<T extends string>({ value, options, onChange, name }: { value: T; options: { id: T; label: ReactNode; desc?: ReactNode }[]; onChange: (v: T) => void; name: string }) {
  return (
    <div role="radiogroup" className="grid gap-2 sm:grid-cols-2">
      {options.map(o => (
        <label key={o.id} className={cx('flex cursor-pointer items-start gap-2 rounded-xl border p-3 text-sm transition', value === o.id ? 'border-brand bg-brand-50 dark:bg-brand/10' : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800')}>
          <input type="radio" name={name} className="mt-1" checked={value === o.id} onChange={() => onChange(o.id)} />
          <span><span className="font-medium">{o.label}</span>{o.desc && <span className="block text-xs text-slate-500 dark:text-slate-400">{o.desc}</span>}</span>
        </label>
      ))}
    </div>
  )
}
export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { id: T; label: ReactNode }[]; onChange: (v: T) => void; label?: string }) {
  return <div role="group" aria-label={label} className="inline-flex max-w-full flex-wrap rounded-xl bg-slate-100 p-1 dark:bg-slate-800">{options.map(o => <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)} className={cx('rounded-lg px-3 py-1.5 text-xs font-medium transition', value === o.id ? 'bg-white text-brand shadow-sm dark:bg-slate-700 dark:text-white' : 'text-slate-600 dark:text-slate-400')}>{o.label}</button>)}</div>
}
export function SearchBox({ value, onChange, placeholder, className }: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string }) {
  return <div className={cx('relative', className)}><Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input aria-label={placeholder ?? 'ค้นหา'} type="search" value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder ?? 'ค้นหา…'} className="input pl-9" /></div>
}
/** Toggle chips for multi-select */
export function ChipSelect({ options, value, onChange, max }: { options: { id: string; label: string }[]; value: string[]; onChange: (v: string[]) => void; max?: number }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group">
      {options.map(o => {
        const on = value.includes(o.id)
        return <button type="button" key={o.id} aria-pressed={on} onClick={() => onChange(on ? value.filter(x => x !== o.id) : max && value.length >= max ? value : [...value, o.id])} className={cx('rounded-full border px-3 py-1 text-xs font-medium transition', on ? 'border-brand bg-brand text-white' : 'border-slate-300 text-slate-600 hover:border-brand dark:border-slate-700 dark:text-slate-300')}>{o.label}</button>
      })}
    </div>
  )
}
export function TagInput({ value, onChange, placeholder, suggestions = [] }: { value: string[]; onChange: (v: string[]) => void; placeholder?: string; suggestions?: string[] }) {
  const f = useContext(FieldCtx)
  const [t, setT] = useState('')
  const add = (s: string) => { const v = s.trim(); if (v && !value.some(x => x.toLowerCase() === v.toLowerCase())) onChange([...value, v]); setT('') }
  const sug = suggestions.filter(s => t && s.toLowerCase().includes(t.toLowerCase()) && !value.includes(s)).slice(0, 6)
  return (
    <div className="relative">
      <div className="input flex min-h-[2.5rem] flex-wrap items-center gap-1.5 !py-1.5">
        {value.map(v => <span key={v} className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700 dark:bg-brand/20 dark:text-blue-200">{v}<button type="button" aria-label={`ลบ ${v}`} onClick={() => onChange(value.filter(x => x !== v))}><X size={12} /></button></span>)}
        <input id={f.id} value={t} onChange={e => setT(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(t) } else if (e.key === 'Backspace' && !t && value.length) onChange(value.slice(0, -1)) }} onBlur={() => t && add(t)} placeholder={value.length ? '' : placeholder ?? 'พิมพ์แล้วกด Enter'} className="min-w-[8rem] flex-1 bg-transparent text-sm outline-none" />
      </div>
      {sug.length > 0 && <ul className="absolute z-20 mt-1 w-full rounded-xl border border-slate-200 bg-white p-1 shadow-pop dark:border-slate-700 dark:bg-slate-900">{sug.map(s => <li key={s}><button type="button" className="w-full rounded-lg px-3 py-1.5 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800" onMouseDown={e => { e.preventDefault(); add(s) }}>{s}</button></li>)}</ul>}
    </div>
  )
}
export function SearchSelect({ value, onChange, options, placeholder }: { value: string; onChange: (v: string) => void; options: { id: string; label: string; sub?: string }[]; placeholder?: string }) {
  const f = useContext(FieldCtx)
  const [open, setOpen] = useState(false); const [q, setQ] = useState('')
  const sel = options.find(o => o.id === value)
  const list = options.filter(o => (o.label + (o.sub ?? '')).toLowerCase().includes(q.toLowerCase())).slice(0, 50)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { const h = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }; document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h) }, [])
  return (
    <div ref={ref} className="relative">
      <button id={f.id} type="button" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(!open)} className={cx('input flex items-center justify-between text-left', f.error && 'err')}>
        <span className={sel ? '' : 'text-slate-400'}>{sel?.label ?? placeholder ?? 'เลือก…'}</span><ChevronDown size={16} className="text-slate-400" />
      </button>
      {open && (
        <div className="absolute z-30 mt-1 w-full rounded-xl border border-slate-200 bg-white p-2 shadow-pop dark:border-slate-700 dark:bg-slate-900">
          <input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="ค้นหา…" aria-label="ค้นหาตัวเลือก" className="input mb-2 !py-1.5" />
          <ul role="listbox" className="max-h-56 overflow-auto">
            {list.length === 0 && <li className="px-3 py-2 text-sm text-slate-500">ไม่พบรายการ</li>}
            {list.map(o => <li key={o.id} role="option" aria-selected={o.id === value}><button type="button" onClick={() => { onChange(o.id); setOpen(false); setQ('') }} className={cx('w-full rounded-lg px-3 py-1.5 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800', o.id === value && 'bg-brand-50 dark:bg-brand/20')}>{o.label}{o.sub && <span className="ml-2 text-xs text-slate-400">{o.sub}</span>}</button></li>)}
          </ul>
        </div>
      )}
    </div>
  )
}

/* ---------- Modal / Drawer / Confirm ---------- */
function useOverlay(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    document.body.style.overflow = 'hidden'
    const el = ref.current
    const focusables = () => Array.from(el?.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])') ?? [])
    setTimeout(() => { if (!el?.contains(document.activeElement)) (focusables().find(x => x.dataset.autofocus !== undefined) ?? focusables()[1] ?? focusables()[0])?.focus() }, 30) // never steal focus the user already placed
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose() }
      if (e.key === 'Tab') { const f = focusables(); if (!f.length) return; const first = f[0], last = f[f.length - 1]; if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() } }
    }
    document.addEventListener('keydown', key)
    return () => { document.removeEventListener('keydown', key); document.body.style.overflow = ''; prev?.focus?.() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])
  return ref
}
export function Modal({ open, onClose, title, children, footer, size = 'md' }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode; size?: 'sm' | 'md' | 'lg' | 'xl' }) {
  const ref = useOverlay(open, onClose); const tid = useId()
  if (!open) return null
  const w = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl' }[size]
  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={tid} className={cx('flex max-h-[92vh] w-full animate-pop flex-col rounded-t-2xl bg-white shadow-pop sm:rounded-2xl dark:bg-[#111A2E] dark:text-slate-200', w)}>
        <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800"><h2 id={tid} className="text-lg font-semibold text-navy dark:text-white">{title}</h2><button aria-label="ปิด" className="btn-ghost !p-1.5" onClick={onClose}><X size={18} /></button></header>
        <div className="flex-1 overflow-auto px-5 py-4">{children}</div>
        {footer && <footer className="flex flex-wrap justify-end gap-2 border-t border-slate-100 px-5 py-3 dark:border-slate-800">{footer}</footer>}
      </div>
    </div>, document.body)
}
export function Drawer({ open, onClose, title, children, footer, width = 'max-w-lg' }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode; width?: string }) {
  const ref = useOverlay(open, onClose); const tid = useId()
  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-[80] flex justify-end bg-slate-900/50 backdrop-blur-sm" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={tid} className={cx('flex h-full w-full animate-slideIn flex-col bg-white shadow-pop dark:bg-[#111A2E] dark:text-slate-200', width)}>
        <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800"><h2 id={tid} className="text-lg font-semibold text-navy dark:text-white">{title}</h2><button aria-label="ปิด" className="btn-ghost !p-1.5" onClick={onClose}><X size={18} /></button></header>
        <div className="flex-1 overflow-auto px-5 py-4">{children}</div>
        {footer && <footer className="flex flex-wrap justify-end gap-2 border-t border-slate-100 px-5 py-3 dark:border-slate-800">{footer}</footer>}
      </div>
    </div>, document.body)
}
interface ConfirmOpts { title: string; body?: ReactNode; confirmLabel?: string; danger?: boolean }
export function useConfirm(): [(o: ConfirmOpts) => Promise<boolean>, ReactNode] {
  const [st, setSt] = useState<(ConfirmOpts & { resolve: (v: boolean) => void }) | null>(null)
  const { tr } = useApp()
  const ask = useCallback((o: ConfirmOpts) => new Promise<boolean>(resolve => setSt({ ...o, resolve })), [])
  const close = (v: boolean) => { st?.resolve(v); setSt(null) }
  const node = (
    <Modal open={!!st} onClose={() => close(false)} title={st?.title ?? ''} size="sm" footer={<><button className="btn-outline" onClick={() => close(false)}>{tr('ยกเลิก', 'Cancel')}</button><button data-autofocus className={st?.danger ? 'btn-danger' : 'btn-primary'} onClick={() => close(true)}>{st?.confirmLabel ?? tr('ยืนยัน', 'Confirm')}</button></>}>
      <div className="flex gap-3 text-sm"><AlertTriangle className={st?.danger ? 'text-err' : 'text-warn'} />{st?.body}</div>
    </Modal>
  )
  return [ask, node]
}

/* ---------- Tabs ---------- */
export function Tabs<T extends string>({ value, onChange, tabs, className }: { value: T; onChange: (v: T) => void; tabs: { id: T; label: ReactNode; count?: number; icon?: ReactNode }[]; className?: string }) {
  return (
    <div role="tablist" className={cx('scrollbar-thin mb-5 flex gap-1 overflow-x-auto border-b border-slate-200 dark:border-slate-800', className)}>
      {tabs.map(t => (
        <button key={t.id} role="tab" aria-selected={value === t.id} onClick={() => onChange(t.id)} className={cx('flex shrink-0 items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition -mb-px', value === t.id ? 'border-brand text-brand' : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200')}>
          {t.icon}{t.label}{t.count !== undefined && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs dark:bg-slate-800">{t.count}</span>}
        </button>
      ))}
    </div>
  )
}
export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="mb-6 flex items-center gap-2 overflow-x-auto" aria-label="ขั้นตอน">
      {steps.map((s, i) => (
        <li key={s} aria-current={i === current ? 'step' : undefined} className="flex shrink-0 items-center gap-2">
          <span className={cx('flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold', i < current ? 'bg-ok text-white' : i === current ? 'bg-brand text-white' : 'bg-slate-200 text-slate-500 dark:bg-slate-800')}>{i < current ? <CheckCircle2 size={16} /> : i + 1}</span>
          <span className={cx('text-sm', i === current ? 'font-semibold text-navy dark:text-white' : 'text-slate-500')}>{s}</span>
          {i < steps.length - 1 && <span className="mx-1 h-px w-6 bg-slate-300 dark:bg-slate-700" />}
        </li>
      ))}
    </ol>
  )
}

/* ---------- Menu ---------- */
export function Menu({ trigger, items, align = 'right', label }: { trigger: ReactNode; items: ({ label: ReactNode; onClick: () => void; danger?: boolean; icon?: ReactNode; hidden?: boolean } | 'sep')[]; align?: 'left' | 'right'; label?: string }) {
  const [open, setOpen] = useState(false); const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const h = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', h); document.addEventListener('keydown', k)
    return () => { document.removeEventListener('mousedown', h); document.removeEventListener('keydown', k) }
  }, [open])
  return (
    <div className="relative inline-block" ref={ref}>
      <button type="button" aria-haspopup="menu" aria-expanded={open} aria-label={label} onClick={() => setOpen(!open)} className="btn-ghost !p-1.5">{trigger}</button>
      {open && (
        <div role="menu" className={cx('absolute z-40 mt-1 min-w-[12rem] animate-pop rounded-xl border border-slate-200 bg-white p-1 shadow-pop dark:border-slate-700 dark:bg-slate-900', align === 'right' ? 'right-0' : 'left-0')}>
          {items.map((it, i) => it === 'sep' ? <div key={i} className="my-1 h-px bg-slate-100 dark:bg-slate-800" /> : it.hidden ? null : (
            <button key={i} role="menuitem" onClick={() => { setOpen(false); it.onClick() }} className={cx('flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800', it.danger && 'text-err')}>{it.icon}{it.label}</button>
          ))}
        </div>
      )}
    </div>
  )
}
export function Tooltip({ text, children }: { text: string; children: ReactNode }) {
  return <span className="group relative inline-flex">{children}<span role="tooltip" className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-1.5 hidden w-max max-w-[16rem] -translate-x-1/2 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs text-white shadow-lg group-focus-within:block group-hover:block">{text}</span></span>
}
export function Help({ children }: { children: ReactNode }) {
  return <Tooltip text={String(children)}><span tabIndex={0} aria-label={String(children)} className="inline-flex h-4 w-4 cursor-help items-center justify-center rounded-full bg-slate-200 text-[10px] font-bold text-slate-600 dark:bg-slate-700 dark:text-slate-300">?</span></Tooltip>
}

/* ---------- Toasts ---------- */
export function Toasts() {
  const { toasts, dismissToast } = useApp()
  const I = { success: <CheckCircle2 size={18} className="text-ok" />, error: <AlertCircle size={18} className="text-err" />, info: <Info size={18} className="text-brand" />, warn: <AlertTriangle size={18} className="text-warn" /> }
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2" aria-live="polite">
      {toasts.map(t => (
        <div key={t.id} role="status" className="pointer-events-auto flex animate-fadeIn items-start gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-pop dark:border-slate-700 dark:bg-slate-900">
          {I[t.kind]}<p className="flex-1 text-sm">{t.msg}</p><button aria-label="ปิด" onClick={() => dismissToast(t.id)} className="text-slate-400 hover:text-slate-600"><X size={16} /></button>
        </div>
      ))}
    </div>
  )
}

/* ---------- Table + paging ---------- */
export function usePaged<T>(items: T[], size = 8) {
  const [page, setPage] = useState(1)
  const pages = Math.max(1, Math.ceil(items.length / size))
  useEffect(() => { if (page > pages) setPage(pages) }, [pages, page])
  const slice = useMemo(() => items.slice((page - 1) * size, page * size), [items, page, size])
  return { page, setPage, pages, slice, total: items.length, size }
}
export function Pagination({ page, pages, setPage, total, size }: { page: number; pages: number; setPage: (n: number) => void; total: number; size: number }) {
  const { tr } = useApp()
  if (total <= size) return <p className="px-1 pt-3 text-xs text-slate-500">{tr(`ทั้งหมด ${total} รายการ`, `${total} items`)}</p>
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 text-sm">
      <span className="text-xs text-slate-500">{tr(`แสดง ${(page - 1) * size + 1}–${Math.min(page * size, total)} จาก ${total}`, `${(page - 1) * size + 1}–${Math.min(page * size, total)} of ${total}`)}</span>
      <div className="flex items-center gap-1">
        <button className="btn-outline btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="ก่อนหน้า"><ChevronLeft size={14} /></button>
        <span className="px-2 text-xs">{page} / {pages}</span>
        <button className="btn-outline btn-sm" disabled={page >= pages} onClick={() => setPage(page + 1)} aria-label="ถัดไป"><ChevronRight size={14} /></button>
      </div>
    </div>
  )
}
export function TableWrap({ children }: { children: ReactNode }) {
  return <div className="scrollbar-thin relative overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800"><table className="w-full min-w-[640px] divide-y divide-slate-100 dark:divide-slate-800">{children}</table></div>
}
export function SortTh({ label, k, sort, setSort }: { label: string; k: string; sort: { k: string; dir: 1 | -1 }; setSort: (s: { k: string; dir: 1 | -1 }) => void }) {
  const on = sort.k === k
  return <th className="th" aria-sort={on ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}><button className="inline-flex items-center gap-1 uppercase" onClick={() => setSort({ k, dir: on ? (sort.dir === 1 ? -1 : 1) : 1 })}>{label}<span className="text-[10px] opacity-60">{on ? (sort.dir === 1 ? '▲' : '▼') : '↕'}</span></button></th>
}
export function useSort<T>(items: T[], initial: { k: string; dir: 1 | -1 }, get: (x: T, k: string) => string | number) {
  const [sort, setSort] = useState(initial)
  const sorted = useMemo(() => items.slice().sort((a, b) => { const x = get(a, sort.k), y = get(b, sort.k); return (x < y ? -1 : x > y ? 1 : 0) * sort.dir }), [items, sort]) // eslint-disable-line
  return { sort, setSort, sorted }
}

export function useFakeLoad(ms = 450) {
  const [l, setL] = useState(true)
  useEffect(() => { const t = setTimeout(() => setL(false), ms); return () => clearTimeout(t) }, [ms])
  return l
}
export function Spinner({ className }: { className?: string }) { return <Loader2 className={cx('animate-spin', className)} size={16} /> }
export function FileInput({ onFiles, accept, multiple, maxBytes = 300000, label }: { onFiles: (f: { name: string; size: number; type: string; dataUrl?: string }[]) => void; accept?: string; multiple?: boolean; maxBytes?: number; label?: string }) {
  const f = useContext(FieldCtx)
  const { toast, tr } = useApp()
  const handle = async (files: FileList | null) => {
    if (!files) return
    const out: { name: string; size: number; type: string; dataUrl?: string }[] = []
    for (const file of Array.from(files)) {
      let dataUrl: string | undefined
      if (file.size <= maxBytes && /^(image|text)\//.test(file.type) || (file.size <= maxBytes && file.type === 'application/pdf')) dataUrl = await new Promise<string>(res => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.readAsDataURL(file) })
      else toast(tr(`"${file.name}" ใหญ่เกินไปสำหรับเก็บในเครื่อง — บันทึกเฉพาะชื่อและขนาดไฟล์ (ไม่ได้อัปโหลดขึ้นคลาวด์)`, `"${file.name}" is too large to keep locally — only metadata is saved`), 'info')
      out.push({ name: file.name, size: file.size, type: file.type, dataUrl })
    }
    onFiles(out)
  }
  return <input id={f.id} aria-label={label} type="file" accept={accept} multiple={multiple} onChange={e => { handle(e.target.files); e.target.value = '' }} className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-brand-700 hover:file:bg-brand-100 dark:file:bg-slate-800 dark:file:text-slate-200" />
}
export const useQ = <T,>(init: T) => useState<T>(init)
