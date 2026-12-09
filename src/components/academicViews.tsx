import { useState } from 'react'
import { FolderKanban, MessageSquare, GripVertical } from 'lucide-react'
import { useApp, useUser } from '../lib/store'
import type { Assignment, Submission } from '../lib/types'
import { effectiveStatus } from '../lib/engine'
import { daysLeft, fmtDate, cx } from '../lib/util'
import { Badge, StatusBadge, Empty } from './ui'

export type Row = { a: Assignment; s?: Submission }
const COLS: [string, string, string][] = [['not_submitted', 'ยังไม่ส่ง', 'Not submitted'], ['draft', 'ร่าง', 'Draft'], ['submitted', 'ส่งแล้ว', 'Submitted'], ['returned', 'ต้องแก้ไข', 'Revise'], ['graded', 'ตรวจแล้ว', 'Graded']]

export function DeadlineChip({ a, s }: Row) {
  const { tr } = useApp(); const dl = daysLeft(a.due); if (s && ['submitted', 'graded'].includes(s.status)) return null
  return <Badge tone={dl < 0 ? 'red' : dl <= 3 ? 'amber' : 'slate'}>{dl < 0 ? tr('เลยกำหนด', 'Overdue') : dl === 0 ? tr('วันนี้', 'Today') : tr(`อีก ${dl} วัน`, `${dl}d left`)}</Badge>
}
const linked = (db: ReturnType<typeof useApp>['db'], a: Assignment, uid: string) => db.projects.some(p => p.studentId === uid && p.assignmentId === a.id)

export function FeedbackPreview({ s }: { s?: Submission }) {
  const { tr } = useApp(); if (!s?.feedback) return null
  return <p className="mt-2 flex gap-1.5 rounded-lg bg-violet-50/70 p-2 text-xs dark:bg-white/5"><MessageSquare size={12} className="mt-0.5 shrink-0 text-violet2" /><span className="line-clamp-2"><b>{tr('ความเห็นอาจารย์: ', 'Feedback: ')}</b>{s.feedback}</span></p>
}

export function CardGrid({ rows, onOpen }: { rows: Row[]; onOpen: (id: string) => void }) {
  const { db, lang } = useApp(); const me = useUser()
  if (!rows.length) return <Empty title="—" />
  return <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{rows.map(({ a, s }) => { const c = db.courses.find(x => x.id === a.courseId)!; return (
    <li key={a.id}><button onClick={() => onOpen(a.id)} className="card spot w-full overflow-hidden text-left transition hover:-translate-y-0.5">
      <div className="h-14" style={{ background: `linear-gradient(135deg, hsl(${c.hue} 70% 52%), hsl(${c.hue + 45} 70% 38%))` }} />
      <div className="p-4"><div className="flex items-start justify-between gap-2"><p className="text-xs text-slate-500">{c.code}</p><StatusBadge s={effectiveStatus(a, s)} /></div><p className="mt-1 font-semibold leading-snug">{a.title}</p>
        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-slate-500"><span>{fmtDate(a.due, lang)}</span><DeadlineChip a={a} s={s} />{linked(db, a, me.id) && <Badge tone="teal"><FolderKanban size={10} />Portfolio</Badge>}</div>
        {s?.score != null && <p className="mt-2 text-sm font-semibold text-ok">{s.score}/{a.max}</p>}<FeedbackPreview s={s} /></div></button></li>) })}</ul>
}

/** Kanban: drag between Not submitted ↔ Draft; other columns are outcomes set by submission/instructor */
export function Kanban({ rows, onOpen, onDraft }: { rows: Row[]; onOpen: (id: string) => void; onDraft: (a: Assignment, to: 'draft' | 'not_submitted') => void }) {
  const { db, tr, lang, toast } = useApp(); const me = useUser(); const [drag, setDrag] = useState<string | null>(null); const [over, setOver] = useState<string | null>(null)
  const colOf = (r: Row) => { const e = effectiveStatus(r.a, r.s); return e === 'late' ? 'not_submitted' : e }
  const drop = (col: string) => {
    const r = rows.find(x => x.a.id === drag); setDrag(null); setOver(null); if (!r) return
    const from = colOf(r); if (from === col) return
    if (col === 'draft' && from === 'not_submitted') { onDraft(r.a, 'draft'); return }
    if (col === 'not_submitted' && from === 'draft') { onDraft(r.a, 'not_submitted'); return }
    if (col === 'submitted') { toast(tr('การส่งงานต้องแนบหลักฐาน — เปิดฟอร์มส่งงานให้', 'Submitting needs evidence — opening the form'), 'info'); onOpen(r.a.id); return }
    toast(tr('คอลัมน์นี้เป็นผลจากการส่ง/การตรวจของอาจารย์ ย้ายเองไม่ได้', 'This column is set by submission or instructor grading; it cannot be moved manually'), 'warn')
  }
  return (
    <div className="scrollbar-thin -mx-1 flex gap-3 overflow-x-auto px-1 pb-2" role="list">{COLS.map(([k, th, en]) => { const items = rows.filter(r => colOf(r) === k)
      return (
        <section key={k} role="listitem" aria-label={lang === 'th' ? th : en} onDragOver={e => { e.preventDefault(); setOver(k) }} onDragLeave={() => setOver(null)} onDrop={() => drop(k)} className={cx('card min-h-[260px] w-[260px] shrink-0 p-2.5 transition', over === k && 'ring-2 ring-violet2')}>
          <h3 className="mb-2 flex items-center justify-between px-1 text-sm font-semibold">{lang === 'th' ? th : en}<span className="rounded-full bg-violet-100 px-2 text-xs text-violet-700 dark:bg-white/10 dark:text-violet-200">{items.length}</span></h3>
          <ul className="space-y-2">{items.map(({ a, s }) => (
            <li key={a.id} draggable onDragStart={() => setDrag(a.id)} onDragEnd={() => { setDrag(null); setOver(null) }} className={cx('cursor-grab rounded-xl border bg-white/80 p-2.5 text-sm shadow-sm active:cursor-grabbing dark:bg-white/5', drag === a.id && 'opacity-50')} style={{ borderColor: 'var(--border)' }}>
              <div className="flex items-start gap-1.5"><GripVertical size={14} className="mt-0.5 shrink-0 text-slate-400" /><button className="text-left font-medium hover:underline" onClick={() => onOpen(a.id)}>{a.title}</button></div>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500"><span>{db.courses.find(c => c.id === a.courseId)?.code}</span><DeadlineChip a={a} s={s} />{linked(db, a, me.id) && <Badge tone="teal">Portfolio</Badge>}</div>
              {(k === 'not_submitted' || k === 'draft') && <button className="mt-2 text-[11px] font-medium text-brand hover:underline" onClick={() => onDraft(a, k === 'draft' ? 'not_submitted' : 'draft')}>{k === 'draft' ? tr('← ย้ายกลับเป็นยังไม่ส่ง', '← Back to not submitted') : tr('ย้ายเป็นร่าง →', 'Move to draft →')}</button>}
              <FeedbackPreview s={s} /></li>))}{items.length === 0 && <li className="rounded-xl border border-dashed p-4 text-center text-xs text-slate-400" style={{ borderColor: 'var(--border)' }}>{tr('ลากงานมาที่นี่', 'Drop here')}</li>}</ul></section>) })}</div>
  )
}

/** Semester timeline: weeks 1–16 with assignment markers */
export function SemesterTimeline({ rows, onOpen }: { rows: Row[]; onOpen: (id: string) => void }) {
  const { db, tr, lang } = useApp()
  if (!rows.length) return <Empty title="—" />
  const times = rows.map(r => +new Date(r.a.due)); const t0 = Math.min(...times) - 7 * 86400000, t1 = Math.max(...times) + 7 * 86400000; const span = Math.max(1, t1 - t0); const now = Math.min(100, Math.max(0, ((Date.now() - t0) / span) * 100))
  const sorted = [...rows].sort((x, y) => +new Date(x.a.due) - +new Date(y.a.due))
  return (
    <div className="card p-4"><div className="relative mb-6 h-2 rounded-full bg-slate-200/70 dark:bg-white/10"><div className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-brand to-violet2" style={{ width: `${now}%` }} /><span className="absolute -top-5 -translate-x-1/2 text-[10px] font-semibold text-violet2" style={{ left: `${now}%` }}>{tr('วันนี้', 'Today')}</span>
      {sorted.map(({ a, s }) => <button key={a.id} onClick={() => onOpen(a.id)} aria-label={a.title} title={a.title} className={cx('absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow transition hover:scale-125', s?.status === 'graded' ? 'bg-ok' : s ? 'bg-brand' : daysLeft(a.due) < 0 ? 'bg-err' : 'bg-warn')} style={{ left: `${((+new Date(a.due) - t0) / span) * 100}%` }} />)}</div>
      <ol className="space-y-2">{sorted.map(({ a, s }) => <li key={a.id}><button onClick={() => onOpen(a.id)} className="flex w-full items-center gap-3 rounded-xl p-2 text-left text-sm hover:bg-violet-50 dark:hover:bg-white/5"><span className="w-24 shrink-0 text-xs text-slate-500">{fmtDate(a.due, lang)}</span><span className="min-w-0 flex-1 truncate font-medium">{a.title}<span className="ml-2 text-xs font-normal text-slate-500">{db.courses.find(c => c.id === a.courseId)?.code}</span></span><StatusBadge s={effectiveStatus(a, s)} /></button></li>)}</ol>
      <p className="muted mt-2">{tr('เขียว = ตรวจแล้ว · น้ำเงิน = ส่งแล้ว · เหลือง = ยังไม่ส่ง · แดง = เลยกำหนด', 'Green graded · blue submitted · amber pending · red overdue')}</p></div>
  )
}
