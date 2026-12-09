import { Link } from 'react-router-dom'
import { Bookmark, Mail, CheckCircle2, X } from 'lucide-react'
import { useApp } from '../lib/store'
import { evidenceCredit, studentSkillMap } from '../lib/engine'
import { Avatar, Badge, StatusBadge } from './ui'
import { MatchScoreRing } from './aurora'

/** Recruitment pipeline: saved → requested → accepted. Privacy is student-controlled: only discoverable students appear. */
export function CandidatePipeline({ companyId }: { companyId: string }) {
  const { db, tr } = useApp()
  const ok = (id: string) => db.users.find(u => u.id === id && u.companyDiscovery && u.account === 'active')
  const saved = db.saved.candidates.filter(c => c.companyId === companyId).map(c => ok(c.studentId)).filter(Boolean)
  const reqs = db.contacts.filter(c => c.companyId === companyId)
  const cols = [
    { k: 'saved', th: 'บันทึกไว้', en: 'Saved', icon: <Bookmark size={14} />, items: saved.filter(u => !reqs.some(r => r.studentId === u!.id)).map(u => ({ id: u!.id, name: u!.name, hue: u!.hue, sub: `${tr('ปี', 'Year')} ${u!.year}` })) },
    { k: 'pending', th: 'รอการตอบรับ', en: 'Awaiting reply', icon: <Mail size={14} />, items: reqs.filter(r => r.status === 'pending').map(r => ({ id: r.studentId, name: db.users.find(u => u.id === r.studentId)?.name ?? '', hue: db.users.find(u => u.id === r.studentId)?.hue ?? 0, sub: r.position })) },
    { k: 'accepted', th: 'ยินยอมให้ติดต่อ', en: 'Accepted', icon: <CheckCircle2 size={14} />, items: reqs.filter(r => r.status === 'accepted').map(r => ({ id: r.studentId, name: db.users.find(u => u.id === r.studentId)?.name ?? '', hue: db.users.find(u => u.id === r.studentId)?.hue ?? 0, sub: r.position })) },
    { k: 'declined', th: 'ปฏิเสธ', en: 'Declined', icon: <X size={14} />, items: reqs.filter(r => r.status === 'declined').map(r => ({ id: r.studentId, name: db.users.find(u => u.id === r.studentId)?.name ?? '', hue: db.users.find(u => u.id === r.studentId)?.hue ?? 0, sub: r.position })) },
  ]
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{cols.map(c => (
      <section key={c.k} className="card p-3" aria-label={tr(c.th, c.en)}><h3 className="mb-2 flex items-center justify-between text-sm font-semibold"><span className="flex items-center gap-1.5">{c.icon}{tr(c.th, c.en)}</span><Badge tone="purple">{c.items.length}</Badge></h3>
        <ul className="space-y-2">{c.items.map(i => <li key={i.id + c.k}><Link to={`/app/talent/${i.id}`} className="flex items-center gap-2 rounded-lg p-1.5 text-sm hover:bg-violet-50 dark:hover:bg-white/5"><Avatar name={i.name} hue={i.hue} size={28} /><span className="min-w-0"><span className="block truncate font-medium">{i.name}</span><span className="block truncate text-xs text-slate-500">{i.sub}</span></span></Link></li>)}{c.items.length === 0 && <li className="py-3 text-center text-xs text-slate-400">—</li>}</ul></section>))}</div>
  )
}

/** Side-by-side candidate comparison on required skills (evidence only; no GPA, no ranking of people) */
export function CompareCandidates({ ids, skillIds, onClose }: { ids: string[]; skillIds: string[]; onClose: () => void }) {
  const { db, tr } = useApp(); if (ids.length < 2) return null
  const us = ids.map(i => db.users.find(u => u.id === i)!).filter(Boolean)
  const skills = skillIds.length ? skillIds : Array.from(new Set(us.flatMap(u => Array.from(studentSkillMap(db, u.id).values()).filter(s => evidenceCredit(s) >= 0.7).map(s => s.skillId)))).slice(0, 8)
  return (
    <div className="card animate-fadeIn mb-4 overflow-x-auto p-4"><div className="mb-2 flex items-center justify-between"><h3 className="font-semibold">{tr('เปรียบเทียบผู้สมัคร', 'Candidate comparison')}</h3><button className="btn-ghost btn-sm" onClick={onClose}>{tr('ปิด', 'Close')}</button></div>
      <table className="w-full min-w-[480px] text-sm"><thead><tr><th className="th">{tr('ทักษะ', 'Skill')}</th>{us.map(u => <th key={u.id} className="th">{u.name}</th>)}</tr></thead>
        <tbody>{skills.map(k => <tr key={k}><td className="td">{db.skills.find(s => s.id === k)?.name}</td>{us.map(u => { const e = evidenceCredit(studentSkillMap(db, u.id).get(k)); return <td key={u.id} className="td">{e >= 0.7 ? <Badge tone="green">{tr('มีหลักฐาน', 'Evidenced')}</Badge> : e > 0 ? <Badge tone="amber">{tr('หลักฐานบางส่วน', 'Partial')}</Badge> : <span className="text-xs text-slate-400">{tr('ยังไม่มีหลักฐาน', 'No evidence yet')}</span>}</td> })}</tr>)}
          <tr><td className="td muted">{tr('ความเข้ากันได้', 'Compatibility')}</td>{us.map(u => { const m = skills.filter(k => evidenceCredit(studentSkillMap(db, u.id).get(k)) >= 0.7).length; return <td key={u.id} className="td"><MatchScoreRing value={skills.length ? Math.round((m / skills.length) * 100) : 0} size={48} /></td> })}</tr></tbody></table>
      <p className="mt-2 text-[11px] text-slate-500">{tr('ไม่มีการจัดอันดับด้วย GPA · "ยังไม่มีหลักฐาน" ไม่ได้แปลว่าไม่มีความสามารถ · เป็นความเข้ากันได้ของโปรไฟล์ ไม่ใช่การทำนายการจ้างงาน', 'No GPA ranking · "no evidence yet" is not "no ability" · profile compatibility, not a hiring prediction.')}</p><span className="hidden"><StatusBadge s="x" /></span></div>
  )
}
