import { useMemo, useState } from 'react'
import { Sparkles } from 'lucide-react'
import { useApp, useUser } from '../lib/store'
import { Check, ChipSelect, Field, Modal, Notice, TagInput, TextArea, TextInput } from './ui'
import { PROJECT_CATEGORIES } from '../lib/catalog'
import { attachSkillEvidence, blankProject, pushNotif } from '../lib/actions'
import { suggestSkills } from '../lib/engine'
import type { Project } from '../lib/types'

/** Compact "add to portfolio" flow: confirm details + review simulated skill suggestions. */
export function PortfolioQuickAdd({ initial, onClose, onSaved }: { initial: Partial<Project>; onClose: () => void; onSaved?: (id: string) => void }) {
  const { db, update, tr, toast } = useApp(); const me = useUser()
  const [f, setF] = useState({ title: initial.title ?? '', desc: initial.desc ?? '', cats: initial.categories ?? ['Web Development'], role: initial.role ?? '', contribution: initial.contribution ?? '', tech: initial.tech ?? [], confirm: false, skills: [] as string[] })
  const [err, setErr] = useState<Record<string, string>>({})
  const sugg = useMemo(() => {
    const base = suggestSkills(db, f.tech, f.title + ' ' + f.desc)
    const pre = (initial.skillIds ?? []).map(id => db.skills.find(s => s.id === id)).filter(Boolean).filter(s => !base.some(b => b.skill.id === s!.id)).map(s => ({ skill: s!, reason: tr('กำหนดไว้โดยอาจารย์ผู้สอนสำหรับงานนี้', 'Set by the instructor for this assignment') }))
    return [...pre, ...base]
  }, [db, f.tech, f.title, f.desc, initial.skillIds, tr])
  const save = () => {
    const e: Record<string, string> = {}
    if (!f.title.trim()) e.title = tr('ต้องระบุชื่อ', 'Required')
    if (!f.cats.length) e.cats = tr('เลือกอย่างน้อย 1 หมวด', 'Pick at least one')
    if (f.skills.length && (!f.confirm || f.contribution.trim().length < 10)) e.contribution = tr('หากต้องการบันทึกทักษะ ให้อธิบายส่วนที่คุณทำ (≥10 ตัวอักษร) และกดยืนยัน', 'To record skills, describe your contribution (≥10 chars) and confirm')
    setErr(e); if (Object.keys(e).length) return
    const p = blankProject(me.id, { ...initial, title: f.title.trim(), desc: f.desc, categories: f.cats, role: f.role, contribution: f.contribution, tech: f.tech, skillIds: sugg.map(s => s.skill.id), visibility: 'private' })
    update(d => { d.projects.unshift(p); attachSkillEvidence(d, me.id, p.id, f.confirm ? f.skills : []); if (p.deploymentId) { const dp = d.deployments.find(x => x.id === p.deploymentId); if (dp) dp.projectId = p.id }; pushNotif(d, me.id, { type: 'portfolio', title: 'อัปเดต Portfolio', body: `เพิ่ม "${p.title}" ใน Portfolio (Private)`, link: '/app/portfolio' }) })
    toast(tr('เพิ่มใน Portfolio แล้ว (Private) — Skill Passport และสายงานแนะนำอัปเดตแล้ว', 'Added to Portfolio (Private) — Skill Passport & careers updated')); onSaved?.(p.id); onClose()
  }
  return (
    <Modal open onClose={onClose} title={tr('เพิ่มใน Portfolio', 'Add to Portfolio')} size="lg" footer={<><button className="btn-outline" onClick={onClose}>{tr('ยกเลิก', 'Cancel')}</button><button className="btn-primary" onClick={save}>{tr('บันทึกใน Portfolio', 'Save to Portfolio')}</button></>}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-4">
          <Field label={tr('ชื่อโปรเจกต์', 'Title')} required error={err.title}><TextInput value={f.title} onChange={e => setF({ ...f, title: e.target.value })} /></Field>
          <Field label={tr('คำอธิบาย', 'Description')}><TextArea value={f.desc} onChange={e => setF({ ...f, desc: e.target.value })} /></Field>
          <Field label={tr('หมวดหมู่', 'Categories')} required error={err.cats}><ChipSelect options={PROJECT_CATEGORIES.map(c => ({ id: c, label: c }))} value={f.cats} onChange={v => setF({ ...f, cats: v })} /></Field>
          <Field label={tr('เทคโนโลยี', 'Technologies')}><TagInput value={f.tech} onChange={v => setF({ ...f, tech: v })} suggestions={['React', 'TypeScript', 'Python', 'Docker', 'Node.js', 'SQL', 'Figma']} /></Field>
          <Field label={tr('บทบาทของคุณ', 'Your role')}><TextInput value={f.role} onChange={e => setF({ ...f, role: e.target.value })} /></Field>
          <Field label={tr('ส่วนที่คุณทำจริง', 'Your contribution')} error={err.contribution}><TextArea value={f.contribution} onChange={e => setF({ ...f, contribution: e.target.value })} /></Field>
        </div>
        <div>
          <p className="mb-2 flex items-center gap-2 text-sm font-semibold"><Sparkles size={16} className="text-violet2" />{tr('ทักษะที่ AI (จำลอง) เสนอ', 'Suggested skills (simulated AI)')}</p>
          <Notice tone="purple">{tr('เป็นข้อเสนอเท่านั้น ไม่ใช่การรับรอง ทักษะจะถูกบันทึกเป็นหลักฐานก็ต่อเมื่อคุณยืนยัน', 'Suggestions only — skills become evidence only when you confirm.')}</Notice>
          <ul className="mt-3 space-y-2">{sugg.length === 0 && <li className="muted">{tr('ไม่มีข้อเสนอ — เพิ่มเทคโนโลยีเพื่อรับข้อเสนอ', 'None — add technologies to get suggestions')}</li>}{sugg.map(s => <li key={s.skill.id}><Check checked={f.skills.includes(s.skill.id)} onChange={v => setF({ ...f, skills: v ? [...f.skills, s.skill.id] : f.skills.filter(x => x !== s.skill.id) })} label={<span><b>{s.skill.name}</b><span className="block text-xs text-slate-500">{s.reason}</span></span>} /></li>)}</ul>
          <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800"><Check checked={f.confirm} onChange={v => setF({ ...f, confirm: v })} label={tr('ฉันยืนยันว่าส่วนที่ระบุเป็นผลงานของฉัน', 'I confirm this contribution is mine')} /></div>
          <p className="muted mt-3">{tr('โปรเจกต์ใหม่จะเป็น Private โดยค่าเริ่มต้น', 'New projects are Private by default.')}</p>
        </div>
      </div>
    </Modal>
  )
}
