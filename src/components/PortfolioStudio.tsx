import { useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, Building2, Eye, GraduationCap, Globe, Lock, Star } from 'lucide-react'
import { useApp, useUser } from '../lib/store'
import type { Project } from '../lib/types'
import { Badge, Card, Notice, Segmented, Select, Thumb } from './ui'
import { MatchScoreRing } from './aurora'
import { VISIBILITIES } from '../lib/catalog'
import { cx } from '../lib/util'

/** Metadata completeness only — never a measure of the student's ability */
export function completeness(p: Project) {
  const checks: [string, boolean, string, string][] = [
    ['title', p.title.trim().length >= 3, 'ชื่อโปรเจกต์', 'Project title'],
    ['desc', p.desc.trim().length >= 30, 'คำอธิบาย (≥30 ตัวอักษร)', 'Description (≥30 chars)'],
    ['cat', p.categories.length > 0, 'หมวดหมู่', 'Category'],
    ['tech', p.tech.length > 0, 'เทคโนโลยีที่ใช้', 'Technologies'],
    ['role', !!p.role.trim() && !!p.contribution.trim(), 'บทบาทและส่วนที่ทำ', 'Role & contribution'],
    ['shot', !!p.screenshot, 'ภาพหน้าจอ', 'Screenshot'],
    ['link', !!(p.github || p.website || p.deploymentId), 'ลิงก์ผลงาน (GitHub/เว็บ/Deployment)', 'Work link'],
    ['skill', p.confirmedSkillIds.length > 0, 'ยืนยันทักษะอย่างน้อย 1 รายการ', 'At least one confirmed skill'],
  ]
  const done = checks.filter(c => c[1]).length
  return { pct: Math.round((done / checks.length) * 100), checks, done, total: checks.length }
}

const lvlRoles = { public: ['public'], instructor: ['instructor', 'department', 'public', 'companies'], company: ['public', 'companies'] } as const

export function PortfolioStudio({ onOpen }: { onOpen: (id: string) => void }) {
  const { db, update, tr, lang, toast } = useApp(); const me = useUser(); const [as, setAs] = useState<'public' | 'instructor' | 'company'>('public'); const [drag, setDrag] = useState<string | null>(null)
  const mine = useMemo(() => db.projects.filter(p => p.studentId === me.id && !p.archived), [db.projects, me.id])
  const comp = mine.map(p => ({ p, c: completeness(p) })); const avg = comp.length ? Math.round(comp.reduce((a, x) => a + x.c.pct, 0) / comp.length) : 0
  const feat = mine.filter(p => p.showcase).sort((a, b) => (a.showcaseOrder ?? 999) - (b.showcaseOrder ?? 999))
  const setOrder = (ids: string[]) => update(d => ids.forEach((id, i) => { const x = d.projects.find(y => y.id === id); if (x) x.showcaseOrder = i }))
  const move = (id: string, dir: -1 | 1) => { const ids = feat.map(f => f.id); const i = ids.indexOf(id); const j = i + dir; if (j < 0 || j >= ids.length) return; [ids[i], ids[j]] = [ids[j], ids[i]]; setOrder(ids) }
  const dropOn = (target: string) => { if (!drag || drag === target) return; const ids = feat.map(f => f.id).filter(i => i !== drag); ids.splice(ids.indexOf(target), 0, drag); setOrder(ids); setDrag(null) }
  const setVis = (p: Project, v: Project['visibility']) => { update(d => { const x = d.projects.find(y => y.id === p.id)!; x.visibility = v; if (v === 'private') x.showcase = false }); toast(tr('อัปเดตการมองเห็นแล้ว', 'Visibility updated')) }
  const visibleFor = mine.filter(p => (lvlRoles[as] as readonly string[]).includes(p.visibility)).sort((a, b) => +b.showcase - +a.showcase || (a.showcaseOrder ?? 999) - (b.showcaseOrder ?? 999))
  const hidden = mine.length - visibleFor.length; const prof = db.users.find(u => u.id === me.id)!
  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-3">
        <Card title={tr('ความสมบูรณ์ของ Portfolio', 'Portfolio completeness')}>
          <div className="flex items-center gap-4"><MatchScoreRing value={avg} size={84} label="completeness" /><p className="muted">{tr('วัดความครบถ้วนของข้อมูลโปรเจกต์ ไม่ได้วัดความสามารถของนักศึกษา', 'Measures how complete project metadata is — not student ability.')}</p></div>
          <ul className="mt-3 space-y-1.5 text-sm">{comp.slice(0, 6).map(({ p, c }) => <li key={p.id}><button onClick={() => onOpen(p.id)} className="flex w-full items-center gap-2 text-left hover:underline"><span className="min-w-0 flex-1 truncate">{p.title}</span><span className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10"><span className="block h-full rounded-full bg-gradient-to-r from-brand to-violet2" style={{ width: `${c.pct}%` }} /></span><b className="w-9 text-right text-xs">{c.pct}%</b></button></li>)}</ul>
          {(() => { const w = comp.filter(x => x.c.pct < 100).sort((a, b) => a.c.pct - b.c.pct)[0]; return w ? <p className="mt-3 rounded-lg bg-violet-50/70 p-2 text-xs dark:bg-white/5"><b>{tr('ควรเติมต่อ: ', 'Next: ')}</b>{w.p.title} — {w.c.checks.filter(x => !x[1]).map(x => lang === 'th' ? x[2] : x[3]).join(', ')}</p> : <p className="mt-3 text-xs text-ok">{tr('ข้อมูลโปรเจกต์ครบถ้วนทุกรายการ', 'All projects are complete')}</p> })()}
        </Card>
        <Card className="lg:col-span-2" title={<span className="flex items-center gap-2"><Star size={16} className="text-violet2" />{tr('Featured Showcase — จัดลำดับได้', 'Featured showcase — reorderable')}</span>}>
          {feat.length === 0 ? <p className="muted">{tr('ยังไม่มีโปรเจกต์ Showcase — ตั้งค่าการมองเห็นเป็น Public/บริษัท แล้วเพิ่มใน Showcase', 'No showcase projects yet — set visibility to Public/Companies then add to Showcase.')}</p> :
            <ol className="grid gap-3 sm:grid-cols-2">{feat.map((p, i) => (
              <li key={p.id} draggable onDragStart={() => setDrag(p.id)} onDragOver={e => e.preventDefault()} onDrop={() => dropOn(p.id)} className={cx('group card relative cursor-grab overflow-hidden active:cursor-grabbing', drag === p.id && 'opacity-50')}>
                <button onClick={() => onOpen(p.id)} className="block w-full text-left" aria-label={p.title}><Thumb hue={p.hue} src={p.screenshot} label={p.title} className="h-28 w-full transition group-hover:scale-105" />
                  <span className="absolute inset-x-0 top-0 flex h-28 items-end bg-gradient-to-t from-black/70 to-transparent p-2 text-[11px] text-white opacity-0 transition group-hover:opacity-100">{p.tech.slice(0, 4).join(' · ')}</span></button>
                <div className="flex items-center gap-2 p-3"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand to-violet2 text-xs font-bold text-white">{i + 1}</span><span className="min-w-0 flex-1 truncate text-sm font-medium">{p.title}</span>
                  <button className="btn-ghost btn-sm !p-1" aria-label="up" disabled={i === 0} onClick={() => move(p.id, -1)}><ArrowUp size={14} /></button><button className="btn-ghost btn-sm !p-1" aria-label="down" disabled={i === feat.length - 1} onClick={() => move(p.id, 1)}><ArrowDown size={14} /></button></div></li>))}</ol>}
        </Card>
      </div>

      <Card title={tr('จัดการการมองเห็น', 'Visibility management')}>
        <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-sm"><thead><tr><th className="th">{tr('โปรเจกต์', 'Project')}</th><th className="th">{tr('แหล่งที่มา', 'Source')}</th><th className="th">{tr('การมองเห็น', 'Visibility')}</th><th className="th">{tr('ข้อมูลครบ', 'Complete')}</th></tr></thead>
          <tbody className="divide-y" style={{ borderColor: 'var(--border)' }}>{comp.map(({ p, c }) => <tr key={p.id}><td className="td"><button className="text-left font-medium hover:underline" onClick={() => onOpen(p.id)}>{p.title}</button></td><td className="td"><Badge>{p.source}</Badge></td>
            <td className="td w-56"><Select aria-label={`visibility ${p.title}`} value={p.visibility} onChange={e => setVis(p, e.target.value as Project['visibility'])}>{VISIBILITIES.map(v => <option key={v.id} value={v.id}>{lang === 'th' ? v.th : v.en}</option>)}</Select></td><td className="td">{c.pct}%</td></tr>)}</tbody></table></div>
      </Card>

      <Card title={<span className="flex items-center gap-2"><Eye size={16} className="text-violet2" />{tr('ดูตัวอย่างมุมมอง', 'Preview as')}</span>} actions={<Segmented label="preview-as" value={as} onChange={setAs} options={[{ id: 'public', label: <span className="flex items-center gap-1"><Globe size={13} />Public</span> }, { id: 'instructor', label: <span className="flex items-center gap-1"><GraduationCap size={13} />{tr('อาจารย์', 'Instructor')}</span> }, { id: 'company', label: <span className="flex items-center gap-1"><Building2 size={13} />{tr('บริษัท', 'Company')}</span> }]} />}>
        <div className="rounded-2xl border p-4" style={{ borderColor: 'var(--border)' }}>
          <div className="flex items-center gap-3"><span className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-brand to-violet2 font-bold text-white">{prof.nameEn[0]}</span><div><p className="font-semibold">{as === 'public' ? tr('นักศึกษา IT (ข้อมูลสมมติ)', 'IT student (fictional)') : prof.name}</p><p className="text-xs text-slate-500">{prof.program}{as !== 'public' && ` · ${tr('ชั้นปี', 'Year')} ${prof.year}`}</p></div></div>
          {visibleFor.length === 0 ? <p className="muted mt-4">{tr('ไม่มีโปรเจกต์ที่มุมมองนี้มองเห็น', 'No projects are visible in this view.')}</p> :
            <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{visibleFor.map(p => <li key={p.id} className="card overflow-hidden"><Thumb hue={p.hue} src={p.screenshot} label={p.title} className="h-24 w-full" /><div className="p-3"><p className="truncate text-sm font-semibold">{p.title}</p><p className="muted line-clamp-2">{p.desc}</p><div className="mt-1 flex flex-wrap gap-1">{p.tech.slice(0, 3).map(t => <Badge key={t}>{t}</Badge>)}</div></div></li>)}</ul>}
          <p className="mt-4 flex items-center gap-1.5 text-xs text-slate-500"><Lock size={12} />{tr(`โปรเจกต์ ${hidden} รายการถูกซ่อนจากมุมมองนี้ตามการตั้งค่าความเป็นส่วนตัว`, `${hidden} project(s) hidden from this view by your privacy settings.`)}</p>
        </div>
        <div className="mt-3"><Notice tone="blue">{tr('ตัวอย่างนี้ใช้กฎการมองเห็นชุดเดียวกับที่หน้าอาจารย์/บริษัทใช้จริง โปรเจกต์ Private จะไม่ถูกแสดง', 'This preview uses the same visibility rules as instructor/company pages. Private projects are never shown.')}</Notice></div>
      </Card>
    </div>
  )
}
