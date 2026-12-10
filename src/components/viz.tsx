/* Lightweight SVG/CSS charts for the portal workspaces (no chart library, so list pages stay small). */
import type { ReactNode } from 'react'
import { cx } from '../lib/util'

export const PALETTE = ['#2563EB', '#7C3AED', '#0D9488', '#D97706', '#DB2777', '#64748B']

export function Donut({ items, size = 132, center, label }: { items: { label: string; value: number; color?: string }[]; size?: number; center?: ReactNode; label: string }) {
  const total = items.reduce((a, i) => a + i.value, 0); const r = size / 2 - 11; const c = 2 * Math.PI * r; let off = 0
  return (
    <div className="flex flex-wrap items-center gap-4">
      <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`${label}: ${items.map(i => `${i.label} ${i.value}`).join(', ')}`}>
        <svg width={size} height={size} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(148,163,184,.25)" strokeWidth="14" />
          {total > 0 && items.map((it, i) => { const len = (it.value / total) * c; const el = <circle key={it.label} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={it.color ?? PALETTE[i % PALETTE.length]} strokeWidth="14" strokeDasharray={`${Math.max(0, len - 2)} ${c}`} strokeDashoffset={-off} />; off += len; return el })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center"><span className="text-2xl font-bold text-navy dark:text-white">{center ?? total}</span></div>
      </div>
      <ul className="min-w-[8rem] flex-1 space-y-1 text-xs">{items.map((it, i) => <li key={it.label} className="flex items-center gap-2"><span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: it.color ?? PALETTE[i % PALETTE.length] }} /><span className="flex-1">{it.label}</span><b>{it.value}</b></li>)}</ul>
    </div>
  )
}

export function BarList({ items, max, color, empty = '—', onPick, picked }: { items: { id?: string; label: ReactNode; value: number; note?: ReactNode }[]; max?: number; color?: string; empty?: ReactNode; onPick?: (id: string) => void; picked?: string }) {
  const m = max ?? Math.max(1, ...items.map(i => i.value))
  if (!items.length) return <p className="muted">{empty}</p>
  return (
    <ul className="space-y-2.5">{items.map((it, i) => {
      const body = <><span className="flex justify-between gap-2 text-xs"><span className="truncate">{it.label}</span><b className="shrink-0">{it.note ?? it.value}</b></span><span className="mt-1 block h-2 overflow-hidden rounded-full bg-slate-200/70 dark:bg-slate-700/60"><span className="block h-full rounded-full" style={{ width: `${Math.min(100, (it.value / m) * 100)}%`, background: color ?? 'linear-gradient(90deg,#2563EB,#7C3AED)' }} /></span></>
      return <li key={it.id ?? i}>{onPick && it.id ? <button type="button" aria-pressed={picked === it.id} onClick={() => onPick(it.id!)} className={cx('block w-full rounded-lg px-1.5 py-1 text-left hover:bg-violet-50 dark:hover:bg-white/5', picked === it.id && 'bg-violet-100 dark:bg-white/10')}>{body}</button> : <div className="px-1.5">{body}</div>}</li>
    })}</ul>
  )
}

export function Columns({ items, height = 120, label }: { items: { label: string; value: number; color?: string }[]; height?: number; label: string }) {
  const m = Math.max(1, ...items.map(i => i.value))
  return (
    <div className="flex items-end gap-2" style={{ height }} role="img" aria-label={`${label}: ${items.map(i => `${i.label} ${i.value}`).join(', ')}`}>
      {items.map(i => <div key={i.label} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1"><span className="text-xs font-semibold">{i.value}</span><span className="w-full max-w-[3rem] rounded-t-lg" style={{ height: `${(i.value / m) * 62}%`, minHeight: 3, background: i.color ?? 'linear-gradient(180deg,#7C3AED,#2563EB)' }} /><span className="w-full truncate text-center text-[10px] text-slate-500 dark:text-slate-400">{i.label}</span></div>)}
    </div>
  )
}

/** Titled insight surface used at the top of a workspace */
export function Panel({ title, children, className, aside }: { title: ReactNode; children: ReactNode; className?: string; aside?: ReactNode }) {
  return <section className={cx('card p-4', className)}><header className="mb-3 flex items-center justify-between gap-2"><h2 className="text-sm font-semibold text-navy dark:text-white">{title}</h2>{aside}</header>{children}</section>
}

/** Compact page title bar for dense data workspaces (a calmer alternative to the large gradient hero) */
export function Masthead({ icon, title, desc, actions, accent = '#7C3AED', stats }: { icon: ReactNode; title: ReactNode; desc?: ReactNode; actions?: ReactNode; accent?: string; stats?: [ReactNode, ReactNode][] }) {
  return (
    <header className="card relative mb-5 overflow-hidden p-4 sm:p-5">
      <span className="absolute inset-y-0 left-0 w-1.5" style={{ background: accent }} aria-hidden />
      <div className="flex flex-wrap items-center justify-between gap-4 pl-2">
        <div className="flex min-w-0 items-center gap-3"><span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white sm:flex" style={{ background: accent }}>{icon}</span><div className="min-w-0"><h1 className="h1">{title}</h1>{desc && <p className="muted max-w-2xl">{desc}</p>}</div></div>
        {stats && <dl className="flex flex-wrap gap-5">{stats.map(([k, v], i) => <div key={i}><dt className="text-xs text-slate-500 dark:text-slate-400">{k}</dt><dd className="text-xl font-bold text-navy dark:text-white">{v}</dd></div>)}</dl>}
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </header>
  )
}
