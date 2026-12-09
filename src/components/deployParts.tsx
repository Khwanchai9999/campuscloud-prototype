import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Cpu, MemoryStick, Timer, HardDrive, Globe, GitBranch, GitCommit, RotateCcw, XCircle, AlertTriangle, ExternalLink, Eye } from 'lucide-react'
import { useApp } from '../lib/store'
import type { Deployment } from '../lib/types'
import { ResourceMeter, StatusPulse } from './aurora'
import { ERROR_INFO } from '../lib/sim'
import { cx } from '../lib/util'
import { Thumb, StatusBadge } from './ui'

/** Simulated build budget for one student (demo values, adjustable by admin in infra settings) */
export const BUILD_LIMITS = { cpu: 2, ramGB: 4, minutes: 300 }

export function ResourceRow({ deps, q }: { deps: Deployment[]; q: { projects: number; maxProjects: number; active: number; maxActive: number; storageMB: number; maxStorageMB: number } }) {
  const { tr } = useApp()
  const building = deps.filter(d => ['queued', 'building'].includes(d.status)).length
  const minutes = Math.round(deps.reduce((a, d) => a + d.versions.filter(v => +new Date(v.date) > Date.now() - 30 * 86400000).reduce((s, v) => s + v.duration, 0), 0) / 60)
  return (
    <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
      <ResourceMeter label={tr('เว็บที่ใช้งานอยู่', 'Active websites')} used={q.active} max={q.maxActive} icon={<Globe size={18} />} />
      <ResourceMeter label={tr('พื้นที่เก็บข้อมูล', 'Storage')} used={Math.round(q.storageMB)} max={q.maxStorageMB} unit=" MB" icon={<HardDrive size={18} />} />
      <ResourceMeter label={tr('นาที Build (30 วัน)', 'Build minutes (30d)')} used={minutes} max={BUILD_LIMITS.minutes} unit=" min" icon={<Timer size={18} />} hint={tr('จำลอง', 'simulated')} />
      <ResourceMeter label={tr('CPU Build', 'Build CPU')} used={Math.min(BUILD_LIMITS.cpu, building)} max={BUILD_LIMITS.cpu} unit=" vCPU" icon={<Cpu size={18} />} hint={tr('งานที่รันอยู่', 'running jobs')} />
      <ResourceMeter label={tr('RAM Build', 'Build RAM')} used={Math.min(BUILD_LIMITS.ramGB, building * 2)} max={BUILD_LIMITS.ramGB} unit=" GB" icon={<MemoryStick size={18} />} hint={tr('งานที่รันอยู่', 'running jobs')} />
    </div>
  )
}

const STAGES: [string, string, string][] = [
  ['Queue', 'รอคิว', 'งานเข้าคิวรอ Build Worker ว่าง (จำลอง)'], ['Clone', 'ดึงโค้ด', 'ดึงโค้ดจาก GitHub Repository และ branch ที่เลือก'], ['Install', 'ติดตั้ง', 'ติดตั้ง dependencies ด้วยคำสั่ง install'],
  ['Build', 'สร้าง', 'รันคำสั่ง build ตามเฟรมเวิร์ก'], ['Validate', 'ตรวจสอบ', 'ตรวจ Output directory และตรวจว่าเป็น Static website'], ['Publish', 'เผยแพร่', 'เผยแพร่ไฟล์ไปยังพื้นที่จำลอง (ไม่มีการโฮสต์จริง)'],
]
const STAGE_EN = ['Job waits for a free build worker (simulated)', 'Pull code from the selected GitHub repository and branch', 'Install dependencies with the install command', 'Run the framework build command', 'Verify the output directory and that it is a static site', 'Publish to the simulated area (nothing is really hosted)']

export function Pipeline({ dep }: { dep?: Deployment }) {
  const { tr, lang } = useApp(); const [sel, setSel] = useState(3)
  const cur = !dep ? -1 : dep.status === 'ready' ? 6 : dep.status === 'building' ? Math.min(5, Math.max(1, dep.logs.length ? Math.floor(dep.logs.length / 3) : 2)) : dep.status === 'queued' ? 0 : dep.status === 'failed' ? ({ dependency: 2, 'out-dir': 4, 'static-only': 4 } as Record<string, number>)[dep.errorKind ?? ''] ?? 3 : -1
  return (
    <div className="card mb-5 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">{tr('Pipeline การ Deploy', 'Deployment pipeline')}{dep && <span className="ml-2 text-sm font-normal text-slate-500">{dep.name}</span>}</h3><span className="text-xs text-slate-500">{tr('คลิกแต่ละขั้นเพื่อดูคำอธิบาย', 'Click a stage for details')}</span></div>
      <ol className="flex items-center gap-1 overflow-x-auto pb-1">{STAGES.map(([en, th], i) => { const done = i < cur, now = i === cur && dep?.status !== 'ready' && dep?.status !== 'failed', bad = dep?.status === 'failed' && i === cur
        return (<li key={en} className="flex flex-1 items-center gap-1"><button onClick={() => setSel(i)} aria-pressed={sel === i} className={cx('flex min-w-[78px] flex-1 flex-col items-center gap-1 rounded-xl border p-2 text-xs transition', sel === i ? 'border-violet2 shadow-glow' : 'border-transparent hover:bg-violet-50 dark:hover:bg-white/5')}>
          <span className={cx('flex h-8 w-8 items-center justify-center rounded-full text-white', bad ? 'bg-err' : done || (dep?.status === 'ready') ? 'bg-ok' : now ? 'bg-gradient-to-br from-brand to-violet2 animate-pulse' : 'bg-slate-300 dark:bg-slate-600')}>{bad ? '!' : done || dep?.status === 'ready' ? '✓' : i + 1}</span>{lang === 'th' ? th : en}</button>{i < 5 && <span className={cx('h-0.5 w-3 shrink-0', done ? 'bg-ok' : 'bg-slate-300 dark:bg-slate-600')} />}</li>) })}</ol>
      <p className="mt-2 rounded-lg bg-violet-50/70 p-2.5 text-sm dark:bg-white/5"><b>{STAGES[sel][0]}</b> — {lang === 'th' ? STAGES[sel][2] : STAGE_EN[sel]}</p>
    </div>
  )
}

/** Simulated live terminal: streams the selected deployment's stored log (client-side typewriter) */
export function LiveTerminal({ dep }: { dep?: Deployment }) {
  const { tr } = useApp(); const ref = useRef<HTMLDivElement>(null)
  const lines = dep?.logs.length ? dep.logs : (dep?.versions[0] ? [{ t: '', lvl: 'info' as const, msg: `last build: v${dep.versions[0].v} ${dep.versions[0].commit} — ${dep.versions[0].msg} (${dep.versions[0].duration}s)` }] : [])
  useEffect(() => { ref.current?.scrollTo({ top: 99999 }) }, [lines.length])
  const col = { info: 'text-slate-300', warn: 'text-amber-300', error: 'text-red-400', success: 'text-emerald-400' }
  return (
    <div className="card overflow-hidden"><div className="flex items-center gap-2 border-b px-4 py-2 text-sm font-semibold" style={{ borderColor: 'var(--border)' }}><StatusPulse tone={dep?.status === 'building' ? 'amber' : dep?.status === 'failed' ? 'red' : 'green'} />{tr('เทอร์มินัลสด (จำลอง)', 'Live terminal (simulated)')}{dep && <span className="ml-auto font-mono text-xs font-normal text-slate-500">{dep.repo}</span>}</div>
      <div ref={ref} className="terminal max-h-56 min-h-[9rem] overflow-auto p-3 text-xs" role="log" aria-live="polite">{lines.length ? lines.slice(-60).map((l, i) => <div key={i} className={col[l.lvl]}>{l.t && <span className="mr-2 text-slate-500">{l.t}</span>}{l.msg}</div>) : <span className="text-slate-500">$ {tr('ยังไม่มีบันทึกการ build — กด Redeploy', 'no build output yet — press Redeploy')}</span>}{dep?.status === 'building' && <span className="animate-pulse text-cyan-300">▍</span>}</div></div>
  )
}

/** Commit graph per branch from version history */
export function RepoGraph({ dep }: { dep?: Deployment }) {
  const { tr } = useApp(); if (!dep) return null
  const vs = dep.versions.slice(0, 7).reverse()
  return (
    <div className="card p-4"><h3 className="mb-2 flex items-center gap-2 font-semibold"><GitBranch size={16} className="text-violet2" />{tr('GitHub Repository (จำลอง)', 'GitHub repository (simulated)')}</h3>
      <p className="font-mono text-xs text-slate-500">{dep.repo} · ⎇ {dep.branch}</p>
      <svg viewBox={`0 0 ${Math.max(300, vs.length * 60)} 70`} className="mt-2 w-full" role="img" aria-label="commit graph"><line x1="14" y1="30" x2={vs.length * 60 - 30} y2="30" stroke="#8B5CF6" strokeOpacity=".5" strokeWidth="2" />
        {vs.map((v, i) => <g key={v.id}><circle cx={20 + i * 60} cy="30" r="8" fill={v.status === 'ready' ? '#22C55E' : v.status === 'failed' ? '#EF4444' : '#94A3B8'} stroke={v.current ? '#7C3AED' : 'none'} strokeWidth="3" /><text x={20 + i * 60} y="56" textAnchor="middle" fontSize="9" fill="currentColor" fillOpacity=".7">{v.commit.slice(0, 7)}</text><text x={20 + i * 60} y="14" textAnchor="middle" fontSize="9" fill="currentColor" fillOpacity=".5">v{v.v}</text></g>)}</svg>
      <p className="mt-1 text-[11px] text-slate-500"><GitCommit size={11} className="mr-1 inline" />{tr('สีเขียว = สำเร็จ แดง = ล้มเหลว วงม่วง = เวอร์ชันปัจจุบัน', 'green = ready, red = failed, purple ring = current')}</p></div>
  )
}

export function HealthDot({ d }: { d: Deployment }) {
  const { tr } = useApp()
  const m = { ready: ['green', tr('ปกติ', 'Healthy')], building: ['amber', tr('กำลัง build', 'Building')], queued: ['amber', tr('รอคิว', 'Queued')], failed: ['red', tr('ล้มเหลว', 'Failed')] }[d.status as string] ?? ['blue', tr('ไม่ได้ทำงาน', 'Inactive')]
  return <span className="inline-flex items-center gap-1.5 text-xs"><StatusPulse tone={m[0] as 'green'} />{m[1]}</span>
}

export function FailureExplain({ d }: { d: Deployment }) {
  const { tr, lang } = useApp(); if (d.status !== 'failed') return null
  const e = ERROR_INFO[d.errorKind ?? 'simulated'] ?? ERROR_INFO.simulated
  return <div className="mt-3 rounded-xl border border-red-200 bg-red-50/70 p-3 text-xs dark:border-red-500/30 dark:bg-red-500/10"><p className="flex items-center gap-1.5 font-semibold text-red-700 dark:text-red-300"><AlertTriangle size={14} />{e.title}</p><p className="mt-1">{tr('สาเหตุ', 'Cause')}: {e.cause}</p><p className="mt-0.5">{tr('วิธีแก้', 'Fix')}: {e.fix}</p>{lang === 'en' && <p className="mt-1 text-[10px] text-slate-500">(Explanations are shown in Thai)</p>}</div>
}

export function DeployCard({ d, url, onRetry, onCancel, onPreview }: { d: Deployment; url: string; onRetry: () => void; onCancel: () => void; onPreview: () => void }) {
  const { tr } = useApp()
  return (
    <article className="card spot overflow-hidden transition hover:-translate-y-0.5">
      <Thumb hue={d.hue} className="h-24 w-full" />
      <div className="p-4"><div className="flex items-start justify-between gap-2"><div className="min-w-0"><Link to={`/app/deployments/${d.id}`} className="block truncate font-semibold text-navy hover:underline dark:text-white">{d.name}</Link><p className="truncate font-mono text-[11px] text-slate-500">{url}</p></div><StatusBadge s={d.status} /></div>
        <div className="mt-2 flex items-center justify-between"><HealthDot d={d} /><span className="text-xs text-slate-500">{d.framework}</span></div>
        <FailureExplain d={d} />
        <div className="mt-3 flex flex-wrap gap-2">
          {['building', 'queued'].includes(d.status) && <button className="btn-outline btn-sm" onClick={onCancel}><XCircle size={14} />{tr('ยกเลิก', 'Cancel')}</button>}
          {['failed', 'stopped', 'ready'].includes(d.status) && <button className="btn-outline btn-sm" onClick={onRetry}><RotateCcw size={14} />{d.status === 'failed' ? 'Retry' : 'Redeploy'}</button>}
          {['ready', 'stopped', 'failed'].includes(d.status) && <button className="btn-ghost btn-sm" onClick={onPreview}><ExternalLink size={14} />{tr('พรีวิว', 'Preview')}</button>}
          <Link to={`/app/deployments/${d.id}`} className="btn-ghost btn-sm"><Eye size={14} />{tr('รายละเอียด', 'Details')}</Link></div></div>
    </article>
  )
}

/** Success celebration: fires when a deployment of this student turns ready */
export function Celebration({ deps }: { deps: Deployment[] }) {
  const { tr } = useApp(); const prev = useRef<Record<string, string>>({}); const [show, setShow] = useState<string | null>(null)
  useEffect(() => {
    deps.forEach(d => { const p = prev.current[d.id]; if (p && ['queued', 'building'].includes(p) && d.status === 'ready') setShow(d.name); prev.current[d.id] = d.status })
  }, [deps])
  useEffect(() => { if (!show) return; const t = setTimeout(() => setShow(null), 4200); return () => clearTimeout(t) }, [show])
  const bits = useMemo(() => Array.from({ length: 36 }, (_, i) => ({ l: (i * 29) % 100, d: (i % 9) * 0.12, c: ['#22D3EE', '#A855F7', '#EC4899', '#22C55E', '#F59E0B'][i % 5] })), [])
  if (!show) return null
  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" role="status">
      {bits.map((b, i) => <span key={i} className="absolute top-0 h-2.5 w-1.5 rounded-sm" style={{ left: `${b.l}%`, background: b.c, animation: `confetti 2.4s ${b.d}s ease-in forwards` }} />)}
      <div className="absolute left-1/2 top-24 -translate-x-1/2 rounded-2xl bg-gradient-to-r from-brand to-violet2 px-6 py-3 text-center text-white shadow-glow animate-pop"><p className="text-lg font-bold">🎉 {tr('Deploy สำเร็จ!', 'Deployed!')}</p><p className="text-sm">{show} — {tr('(จำลอง)', '(simulated)')}</p></div>
    </div>
  )
}
