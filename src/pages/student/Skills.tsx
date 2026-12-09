import { useEffect, useMemo, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip as RTooltip } from 'recharts'
import { BadgeCheck, Edit3, Heart, Loader2, Paperclip, Plus, Search, ShieldCheck, Sparkles, Trash2, UserCheck, Info, CheckCircle2, Circle } from 'lucide-react'
import { useApp, useUser } from '../../lib/store'
import { Badge, Card, Check, ChipSelect, Drawer, Empty, Field, Modal, Notice, PageHeader, PageSkeleton, Progress, SearchBox, SearchSelect, Select, StatCard, TextArea, TextInput, useConfirm, useFakeLoad } from '../../components/ui'
import { SkillGalaxy, SkillRadar } from '../../components/SkillViz'
import { evidenceCredit, LEVEL_CRITERIA, skillLevel, suggestSkills } from '../../lib/engine'
import { CAREER_CATS, EV_TH } from '../../lib/catalog'
import { attachSkillEvidence, pushNotif } from '../../lib/actions'
import { fmtDate, uid, sleep } from '../../lib/util'
import type { EvType, Level, StudentSkill } from '../../lib/types'

const LV_TONE: Record<Level, 'slate' | 'blue' | 'teal' | 'purple'> = { insufficient: 'slate', beginner: 'blue', applied: 'teal', advanced: 'purple' }
const LV_LABEL: Record<Level, [string, string]> = { insufficient: ['หลักฐานยังไม่เพียงพอ', 'Insufficient evidence'], beginner: ['Beginner', 'Beginner'], applied: ['Applied', 'Applied'], advanced: ['Advanced', 'Advanced'] }
const EV_TONE: Record<EvType, 'slate' | 'blue' | 'green' | 'purple' | 'amber' | 'teal'> = { self: 'slate', project: 'blue', assessment: 'teal', verified: 'green', internship: 'purple', certificate: 'amber' }

export default function Skills() {
  const { db, update, tr, lang, toast } = useApp(); const me = useUser(); const [sp, setSp] = useSearchParams()
  const [q, setQ] = useState(sp.get('q') ?? ''); const [cat, setCat] = useState(''); const [lvl, setLvl] = useState(''); const [evf, setEvf] = useState('')
  const [gq, setGq] = useState(''); const [gc, setGc] = useState('')
  const [open, setOpen] = useState<string | null>(null); const [add, setAdd] = useState(false); const [interests, setInterests] = useState(false); const [analyze, setAnalyze] = useState(false)
  const loading = useFakeLoad(300)
  useEffect(() => { if (sp.get('analyze')) { setAnalyze(true); const n = new URLSearchParams(sp); n.delete('analyze'); setSp(n, { replace: true }) } }, [sp]) // eslint-disable-line
  const mine = useMemo(() => db.studentSkills.filter(s => s.studentId === me.id && db.skills.some(k => k.id === s.skillId)), [db, me.id])
  const rows = mine.filter(s => { const k = db.skills.find(x => x.id === s.skillId)!; const l = skillLevel(s); return (!cat || k.cat === cat) && (!lvl || l === lvl) && (!evf || s.evidences.some(e => e.type === evf && e.confirmed)) && (!q || (k.name + k.aliases.join(' ')).toLowerCase().includes(q.toLowerCase())) })
  const radar = db.skillCats.map(c => ({ cat: lang === 'th' ? c.name.split(' (')[0] : c.nameEn.split(' (')[0], n: Math.min(5, mine.filter(s => db.skills.find(k => k.id === s.skillId)?.cat === c.id && evidenceCredit(s) >= 0.7).length) }))
  if (loading) return <PageSkeleton />
  const withEv = mine.filter(s => s.evidences.some(e => e.confirmed && e.type !== 'self')); const verified = mine.filter(s => s.evidences.some(e => e.type === 'verified' || e.type === 'assessment'))
  const selfOnly = mine.filter(s => !s.evidences.some(e => e.confirmed && e.type !== 'self'))
  const evCounts = (Object.keys(EV_TH) as EvType[]).map(t => ({ t, n: mine.reduce((a, s) => a + s.evidences.filter(e => e.type === t && e.confirmed).length, 0) }))
  const recent = mine.slice().sort((a, b) => +new Date(b.addedAt) - +new Date(a.addedAt)).slice(0, 5)
  const sk = (id: string) => db.skills.find(x => x.id === id)!
  const pending = db.verifyRequests.filter(v => v.studentId === me.id && v.status === 'pending')
  return (
    <div>
      <PageHeader icon={<BadgeCheck size={20} />} title={tr('ทักษะของฉัน — Skill Passport', 'My Skills — Skill Passport')} desc={tr('โปรไฟล์ทักษะที่อิงหลักฐาน: แยกระหว่าง "เทคโนโลยีที่พบในโปรเจกต์" กับ "ความสามารถที่ยืนยันแล้ว"', 'An evidence-based profile that separates "technology found in projects" from "demonstrated proficiency".')}
        actions={<><button className="btn-outline" onClick={() => setInterests(true)}><Heart size={16} />{tr('อัปเดตความสนใจ', 'Update interests')}</button><button className="btn-outline" onClick={() => setAnalyze(true)}><Sparkles size={16} />{tr('วิเคราะห์โปรไฟล์ของฉัน', 'Analyze my profile')}</button><button className="btn-primary" onClick={() => setAdd(true)}><Plus size={16} />{tr('เพิ่มทักษะ', 'Add skill')}</button></>} />
      <div className="mb-5 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2" title={tr('Skill Galaxy — แผนที่ทักษะของฉัน', 'Skill Galaxy — my skill map')}>
          <div className="mb-3 flex flex-wrap items-center gap-2"><SearchBox className="min-w-[10rem] flex-1" value={gq} onChange={setGq} placeholder={tr('ค้นหาในแผนที่…', 'Search the map…')} />
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="category filter">{[['', tr('ทั้งหมด', 'All')], ...db.skillCats.filter(c => mine.some(s => db.skills.find(k => k.id === s.skillId)?.cat === c.id)).map(c => [c.id, lang === 'th' ? c.name : c.nameEn])].map(([id, l]) => <button key={id} aria-pressed={gc === id} onClick={() => setGc(id)} className={`rounded-full border px-2.5 py-1 text-xs ${gc === id ? 'border-violet2 bg-violet2 text-white' : ''}`} style={{ borderColor: gc === id ? undefined : 'var(--border)' }}>{l}</button>)}</div></div>
          <SkillGalaxy skills={mine.map(s => { const k = db.skills.find(x => x.id === s.skillId)!; return { id: k.id, name: k.name, cat: k.cat, level: skillLevel(s), evidence: s.evidences.filter(e => e.confirmed && e.type !== 'self').length } }).filter(g => (!gc || g.cat === gc) && (!gq || g.name.toLowerCase().includes(gq.toLowerCase())))} onPick={id => setOpen(id)} />
        </Card>
        <Card title={tr('เรดาร์ทักษะที่มีหลักฐาน', 'Evidence radar')}>
          <div className="flex justify-center text-slate-700 dark:text-slate-200"><SkillRadar data={Array.from(new Set(mine.map(s => db.skills.find(k => k.id === s.skillId)!.cat))).map(c => ({ label: c, value: mine.filter(s => db.skills.find(k => k.id === s.skillId)!.cat === c && evidenceCredit(s) > 0).length }))} /></div>
          <p className="muted mt-1 text-center">{tr('จำนวนทักษะที่มีหลักฐานต่อหมวด', 'Evidence-backed skills per category')}</p>
        </Card>
      </div>
      <div className="mb-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={<BadgeCheck size={18} />} label={tr('ทักษะในพาสปอร์ต', 'Skills in passport')} value={mine.length} />
        <StatCard icon={<Paperclip size={18} />} label={tr('มีหลักฐานรองรับ', 'With supporting evidence')} value={`${withEv.length}/${mine.length}`} sub={tr('ไม่นับที่ระบุเอง', 'excluding self-reported')} tone="teal" />
        <StatCard icon={<ShieldCheck size={18} />} label={tr('ได้รับการประเมิน/ยืนยัน', 'Assessed / verified')} value={verified.length} tone="green" />
        <StatCard icon={<Info size={18} />} label={tr('ต้องการหลักฐานเพิ่ม', 'Need more evidence')} value={selfOnly.length} tone="amber" />
      </div>
      <Notice tone="blue" title={tr('ไม่มีคะแนนรวมความสามารถ', 'No overall ability score')}>{tr('CampusCloud ไม่แสดง "คะแนนทักษะรวม" เพราะหลักฐานแต่ละชิ้นมีขอบเขตจำกัด — ระดับทักษะคำนวณจากเกณฑ์หลักฐาน และการที่ยังไม่มีหลักฐาน ≠ ไม่มีความสามารถ', 'We do not show an overall skill score. Levels follow evidence criteria, and missing evidence ≠ missing ability.')}</Notice>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card title={tr('ภาพรวมตามหมวดทักษะ (จำนวนทักษะที่มีหลักฐาน)', 'By category (skills with evidence)')} className="lg:col-span-2">
          <div className="h-72" role="img" aria-label="Radar chart of evidence-backed skills per category"><ResponsiveContainer width="100%" height="100%"><RadarChart data={radar} outerRadius="72%"><PolarGrid stroke="#94a3b8" strokeOpacity={0.4} /><PolarAngleAxis dataKey="cat" tick={{ fontSize: 11, fill: '#64748b' }} /><PolarRadiusAxis angle={90} domain={[0, 5]} tickCount={6} tick={{ fontSize: 10 }} /><Radar dataKey="n" name={tr('ทักษะที่มีหลักฐาน', 'Evidence-backed skills')} stroke="#4F46E5" fill="#4F46E5" fillOpacity={0.3} /><RTooltip /></RadarChart></ResponsiveContainer></div>
          <p className="muted">{tr('แกนแสดงจำนวนทักษะที่มีหลักฐานโครงงาน/การประเมิน (สูงสุด 5 ต่อหมวด) ไม่ใช่คะแนนความเชี่ยวชาญ', 'Axis = count of skills backed by project/assessment evidence (max 5/category) — not a proficiency score.')}</p>
        </Card>
        <Card title={tr('ความครอบคลุมของหลักฐาน', 'Evidence coverage')}>
          <ul className="space-y-3">{evCounts.map(e => <li key={e.t}><div className="mb-1 flex justify-between text-sm"><span>{EV_TH[e.t]}</span><b>{e.n}</b></div><Progress value={mine.length ? Math.min(100, (e.n / Math.max(1, mine.length)) * 100) : 0} tone={e.t === 'self' ? 'amber' : 'blue'} label={e.t} /></li>)}</ul>
          <div className="mt-4 rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-800/60"><b>{tr('เกณฑ์ระดับ', 'Level criteria')}</b>{(Object.keys(LEVEL_CRITERIA) as Level[]).map(l => <p key={l} className="mt-1"><Badge tone={LV_TONE[l]}>{LV_LABEL[l][lang === 'th' ? 0 : 1]}</Badge> {LEVEL_CRITERIA[l]}</p>)}</div>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card title={tr('เพิ่มล่าสุด', 'Recently added')}><ul className="space-y-2 text-sm">{recent.map(s => <li key={s.id} className="flex items-center justify-between"><button className="font-medium hover:text-brand" onClick={() => setOpen(s.skillId)}>{sk(s.skillId).name}</button><span className="text-xs text-slate-500">{fmtDate(s.addedAt, lang)}</span></li>)}</ul></Card>
        <Card title={tr('ได้รับการยืนยัน/ประเมิน', 'Verified / assessed')}>{verified.length ? <div className="flex flex-wrap gap-1.5">{verified.map(s => <button key={s.id} onClick={() => setOpen(s.skillId)}><Badge tone="green"><ShieldCheck size={11} />{sk(s.skillId).name}</Badge></button>)}</div> : <p className="muted">{tr('ยังไม่มี — ขอให้อาจารย์ยืนยันจากหน้ารายละเอียดทักษะ', 'None yet — request verification from a skill detail page.')}</p>}{pending.length > 0 && <p className="mt-3 text-xs text-slate-500">{tr(`รอการตรวจสอบ ${pending.length} คำขอ`, `${pending.length} verification request(s) pending`)}</p>}</Card>
        <Card title={tr('ควรเพิ่มหลักฐาน', 'Needs more evidence')}>{selfOnly.length ? <div className="flex flex-wrap gap-1.5">{selfOnly.map(s => <button key={s.id} onClick={() => setOpen(s.skillId)}><Badge tone="amber">{sk(s.skillId).name}</Badge></button>)}</div> : <p className="muted">{tr('ทุกทักษะมีหลักฐานแล้ว 🎉', 'All skills have evidence 🎉')}</p>}</Card>
      </div>

      <Card className="mt-5" title={<span className="flex items-center gap-2"><Heart size={16} className="text-pink-500" />{tr('ความสนใจและสายอาชีพที่ต้องการ', 'Interests & preferred careers')}</span>} actions={<button className="btn-outline btn-sm" onClick={() => setInterests(true)}><Edit3 size={13} />{tr('แก้ไข', 'Edit')}</button>}>
        <div className="flex flex-wrap gap-1.5">{(me.interests ?? []).map(i => <Badge key={i} tone="purple">{i}</Badge>)}{(me.preferredCareers ?? []).map(c => <Badge key={c} tone="teal">{db.careers.find(x => x.id === c)?.titleEn ?? c}</Badge>)}{!(me.interests?.length || me.preferredCareers?.length) && <span className="muted">{tr('ยังไม่ได้ระบุ — ความสนใจมีผลต่อคำแนะนำสายงาน', 'Not set — interests influence career recommendations.')}</span>}</div>
      </Card>

      <div className="mt-5">
        <h2 className="mb-3 font-semibold">{tr('ทักษะทั้งหมด', 'All skills')}</h2>
        <div className="mb-4 flex flex-wrap gap-3"><SearchBox className="min-w-[14rem] flex-1" value={q} onChange={setQ} placeholder={tr('ค้นหาทักษะ…', 'Search skills…')} />
          <div className="w-52"><Select aria-label="category" value={cat} onChange={e => setCat(e.target.value)}><option value="">{tr('ทุกหมวด', 'All categories')}</option>{db.skillCats.map(c => <option key={c.id} value={c.id}>{lang === 'th' ? c.name : c.nameEn}</option>)}</Select></div>
          <div className="w-44"><Select aria-label="level" value={lvl} onChange={e => setLvl(e.target.value)}><option value="">{tr('ทุกระดับ', 'All levels')}</option>{(Object.keys(LV_LABEL) as Level[]).map(l => <option key={l} value={l}>{LV_LABEL[l][lang === 'th' ? 0 : 1]}</option>)}</Select></div>
          <div className="w-48"><Select aria-label="evidence" value={evf} onChange={e => setEvf(e.target.value)}><option value="">{tr('ทุกประเภทหลักฐาน', 'Any evidence')}</option>{(Object.keys(EV_TH) as EvType[]).map(t => <option key={t} value={t}>{EV_TH[t]}</option>)}</Select></div></div>
        {rows.length === 0 ? <Empty title={tr('ไม่พบทักษะ', 'No skills found')} action={<button className="btn-primary" onClick={() => setAdd(true)}><Plus size={16} />{tr('เพิ่มทักษะ', 'Add skill')}</button>} /> : (
          <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{rows.map(s => { const k = sk(s.skillId); const l = skillLevel(s); const types = Array.from(new Set(s.evidences.filter(e => e.confirmed).map(e => e.type))); return (
            <li key={s.id}><button onClick={() => setOpen(s.skillId)} className="card w-full p-4 text-left transition hover:border-brand"><div className="flex items-start justify-between gap-2"><div><p className="font-semibold">{k.name}</p><p className="text-xs text-slate-500">{db.skillCats.find(c => c.id === k.cat)?.name}</p></div><Badge tone={LV_TONE[l]}>{LV_LABEL[l][lang === 'th' ? 0 : 1]}</Badge></div><div className="mt-2 flex flex-wrap gap-1">{types.map(t => <Badge key={t} tone={EV_TONE[t]}>{EV_TH[t]}</Badge>)}</div></button></li>) })}</ul>)}
      </div>
      {open && <SkillDrawer skillId={open} onClose={() => setOpen(null)} />}
      {add && <AddSkill onClose={() => setAdd(false)} />}
      {interests && <Interests onClose={() => setInterests(false)} />}
      {analyze && <Analyze onClose={() => setAnalyze(false)} />}
      <span className="hidden"><Search /><UserCheck /><Trash2 /><TextInput /><Link to="/" /></span>
    </div>
  )
}

function SkillDrawer({ skillId, onClose }: { skillId: string; onClose: () => void }) {
  const { db, update, tr, lang, toast } = useApp(); const me = useUser(); const [ask, node] = useConfirm()
  const k = db.skills.find(s => s.id === skillId)!
  const ss = db.studentSkills.find(s => s.studentId === me.id && s.skillId === skillId)
  const [edit, setEdit] = useState(false); const [contrib, setContrib] = useState(ss?.contribution ?? ''); const [attach, setAttach] = useState(false); const [verify, setVerify] = useState(false)
  if (!k) return null
  const lv = skillLevel(ss); const ev = ss?.evidences.filter(e => e.confirmed) ?? []
  const projects = Array.from(new Set(ev.filter(e => e.projectId).map(e => e.projectId!))).map(id => db.projects.find(p => p.id === id)).filter(Boolean)
  const req = db.verifyRequests.filter(v => v.studentId === me.id && v.skillId === skillId)
  const names = [k.name, ...k.aliases].map(x => x.toLowerCase()); const suggestedProj = db.projects.filter(p => p.studentId === me.id && !p.archived && !projects.some(x => x?.id === p.id) && p.tech.some(t => names.includes(t.toLowerCase())))
  const limits = !ss ? [] : [!ev.some(e => e.type !== 'self') && tr('มีเพียงการระบุโดยนักศึกษา — ยังไม่มีหลักฐานโครงงานหรือการประเมิน', 'Self-reported only — no project or assessment evidence yet'), !ev.some(e => e.type === 'verified') && tr('ยังไม่ได้รับการยืนยันจากอาจารย์', 'Not yet verified by an instructor'), projects.some(p => p!.type === 'team') && tr('มีหลักฐานจากงานทีม — ประเมินเฉพาะส่วนที่ระบุว่าเป็นของคุณ', 'Includes team work — only your stated part is considered'), ev.length === 1 && tr('มีหลักฐานเพียงชิ้นเดียว', 'Only one piece of evidence')].filter(Boolean) as string[]
  const remove = async () => { if (await ask({ title: tr('ลบทักษะนี้?', 'Remove this skill?'), danger: true, confirmLabel: tr('ลบ', 'Remove'), body: tr('หลักฐานทั้งหมดของทักษะนี้จะถูกลบออกจาก Skill Passport (โปรเจกต์ใน Portfolio ยังอยู่)', 'All evidence for this skill is removed from your passport (portfolio projects remain).') })) { update(d => { d.studentSkills = d.studentSkills.filter(s => !(s.studentId === me.id && s.skillId === skillId)); d.projects.forEach(p => { if (p.studentId === me.id) p.confirmedSkillIds = p.confirmedSkillIds.filter(x => x !== skillId) }) }); toast(tr('ลบทักษะแล้ว', 'Skill removed')); onClose() } }
  return (
    <Drawer open onClose={onClose} width="max-w-xl" title={k.name} footer={<>{ss && <button className="btn-outline" onClick={remove}><Trash2 size={16} />{tr('ลบทักษะ', 'Remove')}</button>}{ss && <button className="btn-outline" onClick={() => setAttach(true)}><Paperclip size={16} />{tr('แนบหลักฐานจากโปรเจกต์', 'Attach project evidence')}</button>}{ss && <button className="btn-primary" onClick={() => setVerify(true)}><UserCheck size={16} />{tr('ขอให้อาจารย์ยืนยัน', 'Request verification')}</button>}</>}>
      <div className="mb-3 flex flex-wrap items-center gap-2"><Badge tone="blue">{db.skillCats.find(c => c.id === k.cat)?.name}</Badge><Badge tone={LV_TONE[lv]}>{LV_LABEL[lv][lang === 'th' ? 0 : 1]}</Badge>{ev.some(e => e.type === 'verified') ? <Badge tone="green"><ShieldCheck size={11} />{tr('ยืนยันแล้ว', 'Verified')}</Badge> : req.some(r => r.status === 'pending') ? <Badge tone="amber">{tr('รอการตรวจสอบ', 'Verification pending')}</Badge> : <Badge>{tr('ยังไม่ยืนยัน', 'Not verified')}</Badge>}</div>
      <p className="text-sm text-slate-600 dark:text-slate-300">{k.desc}</p>{k.aliases.length > 0 && <p className="mt-1 text-xs text-slate-500">{tr('ชื่อเรียกอื่น:', 'Aliases:')} {k.aliases.join(', ')}</p>}
      {!ss ? <div className="mt-5"><Empty title={tr('ทักษะนี้ยังไม่อยู่ในพาสปอร์ตของคุณ', 'Not in your passport yet')} /></div> : (
        <>
          <p className="mt-3 text-xs text-slate-500">{tr('เพิ่มเมื่อ', 'Added')} {fmtDate(ss.addedAt, lang)}</p>
          <h3 className="mb-2 mt-5 text-sm font-semibold">{tr('หลักฐาน', 'Evidence')} ({ev.length})</h3>
          <ul className="space-y-2">{ev.map(e => { const p = e.projectId ? db.projects.find(x => x.id === e.projectId) : undefined; return (
            <li key={e.id} className="rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-700"><div className="flex items-center justify-between"><Badge tone={EV_TONE[e.type]}>{EV_TH[e.type]}</Badge><span className="text-xs text-slate-400">{fmtDate(e.date, lang)}</span></div><p className="mt-1">{e.note}</p>{p && <p className="mt-1 text-xs text-slate-500">{tr('โปรเจกต์:', 'Project:')} <Link className="text-brand hover:underline" to={`/app/portfolio?q=${encodeURIComponent(p.title)}`}>{p.title}</Link>{p.type === 'team' && <Badge tone="purple" className="ml-1">Team</Badge>}</p>}{e.by && <p className="mt-1 text-xs text-slate-500">{tr('โดย', 'By')} {db.users.find(u => u.id === e.by)?.name ?? e.by}</p>}</li>) })}</ul>
          {ev.length > 1 && <><h3 className="mb-2 mt-5 text-sm font-semibold">{tr('ไทม์ไลน์หลักฐาน', 'Evidence timeline')}</h3><ol className="relative ml-2 space-y-2 border-l-2 border-violet-200 pl-4 dark:border-white/15">{[...ev].sort((a, b) => +new Date(a.date) - +new Date(b.date)).map(e => <li key={e.id} className="relative text-xs"><span className="absolute -left-[22px] top-1 h-2.5 w-2.5 rounded-full bg-violet2" /><b>{fmtDate(e.date, lang)}</b> · {EV_TH[e.type]}{e.note ? ` — ${e.note}` : ''}</li>)}</ol></>}
          {projects.length > 0 && <><h3 className="mb-1 mt-5 text-sm font-semibold">{tr('โปรเจกต์ที่เกี่ยวข้อง', 'Related projects')}</h3><div className="flex flex-wrap gap-2">{projects.map(p => <Link key={p!.id} to={`/app/portfolio?q=${encodeURIComponent(p!.title)}`} className="btn-outline btn-sm">{p!.title}</Link>)}</div></>}
          {suggestedProj.length > 0 && <div className="mt-5"><Notice tone="purple" title={tr('หลักฐานที่ควรเพิ่ม', 'Suggested additional evidence')}>{tr('โปรเจกต์เหล่านี้ใช้เทคโนโลยีที่เกี่ยวข้อง แต่ยังไม่ได้ผูกเป็นหลักฐานของทักษะนี้ (คุณเป็นผู้ยืนยันเอง):', 'These projects use related technology but are not attached as evidence yet (you confirm it):')} {suggestedProj.map(p => p.title).join(', ')}</Notice></div>}
          <h3 className="mb-1 mt-5 flex items-center justify-between text-sm font-semibold">{tr('ส่วนที่ฉันทำ (Individual contribution)', 'My individual contribution')}{!edit && <button className="text-xs font-normal text-brand" onClick={() => setEdit(true)}><Edit3 size={12} className="mr-1 inline" />{tr('แก้ไข', 'Edit')}</button>}</h3>
          {edit ? <div className="space-y-2"><TextArea value={contrib} onChange={e => setContrib(e.target.value)} /><div className="flex gap-2"><button className="btn-primary btn-sm" onClick={() => { update(d => { const x = d.studentSkills.find(s => s.studentId === me.id && s.skillId === skillId); if (x) x.contribution = contrib }); setEdit(false); toast(tr('บันทึกแล้ว', 'Saved')) }}>{tr('บันทึก', 'Save')}</button><button className="btn-ghost btn-sm" onClick={() => { setEdit(false); setContrib(ss.contribution) }}>{tr('ยกเลิก', 'Cancel')}</button></div></div> : <p className="text-sm">{ss.contribution || <span className="text-slate-400">—</span>}</p>}
          {limits.length > 0 && <div className="mt-5"><Notice tone="amber" title={tr('ข้อจำกัดของหลักฐาน', 'Evidence limitations')}><ul className="list-disc pl-4">{limits.map(l => <li key={l}>{l}</li>)}</ul></Notice></div>}
          {req.length > 0 && <div className="mt-4"><h3 className="mb-1 text-sm font-semibold">{tr('คำขอยืนยัน', 'Verification requests')}</h3><ul className="text-sm">{req.map(r => <li key={r.id} className="flex items-center justify-between"><span>{fmtDate(r.date, lang)} · {db.users.find(u => u.id === r.instructorId)?.name}</span><Badge tone={r.status === 'verified' ? 'green' : r.status === 'declined' ? 'red' : 'amber'}>{r.status}</Badge></li>)}</ul></div>}
        </>)}
      {attach && ss && <AttachEvidence skillId={skillId} onClose={() => setAttach(false)} />}
      {verify && ss && <RequestVerify skillId={skillId} onClose={() => setVerify(false)} />}
      {node}
    </Drawer>
  )
}

function AttachEvidence({ skillId, onClose }: { skillId: string; onClose: () => void }) {
  const { db, update, tr, toast } = useApp(); const me = useUser()
  const mine = db.projects.filter(p => p.studentId === me.id && !p.archived)
  const [pid, setPid] = useState(''); const [note, setNote] = useState(''); const [ok, setOk] = useState(false); const [err, setErr] = useState('')
  const save = () => {
    const p = mine.find(x => x.id === pid)
    if (!p) { setErr(tr('เลือกโปรเจกต์', 'Select a project')); return }
    if (!ok || note.trim().length < 10) { setErr(tr('อธิบายส่วนที่คุณทำกับทักษะนี้ (≥10 ตัวอักษร) และกดยืนยัน', 'Describe how you used this skill (≥10 chars) and confirm')); return }
    update(d => { const proj = d.projects.find(x => x.id === pid)!; if (!proj.contribution) proj.contribution = note; attachSkillEvidence(d, me.id, pid, Array.from(new Set([...proj.confirmedSkillIds, skillId])), note) })
    toast(tr('แนบหลักฐานแล้ว', 'Evidence attached')); onClose()
  }
  return (
    <Modal open onClose={onClose} title={tr('แนบหลักฐานจากโปรเจกต์', 'Attach project evidence')} size="sm" footer={<><button className="btn-outline" onClick={onClose}>{tr('ยกเลิก', 'Cancel')}</button><button className="btn-primary" onClick={save}>{tr('แนบหลักฐาน', 'Attach')}</button></>}>
      <div className="space-y-4"><Field label={tr('โปรเจกต์ใน Portfolio', 'Portfolio project')} required><Select value={pid} onChange={e => setPid(e.target.value)}><option value="">{tr('— เลือก —', '— select —')}</option>{mine.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}</Select></Field>
        <Field label={tr('คุณใช้ทักษะนี้อย่างไรในโปรเจกต์?', 'How did you use this skill?')} required><TextArea value={note} onChange={e => setNote(e.target.value)} /></Field><Check checked={ok} onChange={setOk} label={tr('ฉันยืนยันว่าเป็นส่วนที่ฉันทำเอง', 'I confirm this was my own work')} />{err && <p role="alert" className="text-sm text-err">{err}</p>}</div>
    </Modal>
  )
}
function RequestVerify({ skillId, onClose }: { skillId: string; onClose: () => void }) {
  const { db, update, tr, toast } = useApp(); const me = useUser()
  const instr = db.users.filter(u => u.role === 'instructor' && db.courses.some(c => c.instructorId === u.id && c.studentIds.includes(me.id)))
  const mine = db.projects.filter(p => p.studentId === me.id && p.confirmedSkillIds.includes(skillId))
  const [ins, setIns] = useState(instr[0]?.id ?? ''); const [pid, setPid] = useState(mine[0]?.id ?? ''); const [note, setNote] = useState(''); const [err, setErr] = useState('')
  const save = () => {
    if (!ins) { setErr(tr('เลือกอาจารย์', 'Pick an instructor')); return }
    if (!pid) { setErr(tr('ต้องมีโปรเจกต์ที่ใช้ทักษะนี้เป็นหลักฐานก่อน', 'You need a project with this skill as evidence first')); return }
    if (db.verifyRequests.some(v => v.studentId === me.id && v.skillId === skillId && v.status === 'pending')) { setErr(tr('มีคำขอที่รอตรวจสอบอยู่แล้ว', 'A request is already pending')); return }
    update(d => { d.verifyRequests.push({ id: uid('vr'), studentId: me.id, skillId, projectId: pid, status: 'pending', date: new Date().toISOString(), instructorId: ins, note }); pushNotif(d, ins, { type: 'verify', title: 'คำขอยืนยันทักษะ', body: `${me.name} ขอให้ตรวจสอบ ${d.skills.find(s => s.id === skillId)?.name}`, link: '/app/assessment' }) })
    toast(tr('ส่งคำขอยืนยันแล้ว', 'Verification requested')); onClose()
  }
  return (
    <Modal open onClose={onClose} title={tr('ขอให้อาจารย์ยืนยันทักษะ', 'Request instructor verification')} size="sm" footer={<><button className="btn-outline" onClick={onClose}>{tr('ยกเลิก', 'Cancel')}</button><button className="btn-primary" onClick={save}>{tr('ส่งคำขอ', 'Send request')}</button></>}>
      <div className="space-y-4"><Field label={tr('อาจารย์', 'Instructor')} required><Select value={ins} onChange={e => setIns(e.target.value)}>{instr.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}</Select></Field>
        <Field label={tr('โปรเจกต์ที่เป็นหลักฐาน', 'Evidence project')} required><Select value={pid} onChange={e => setPid(e.target.value)}><option value="">{tr('— เลือก —', '— select —')}</option>{mine.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}</Select></Field>
        <Field label={tr('หมายเหตุ', 'Note')}><TextArea value={note} onChange={e => setNote(e.target.value)} /></Field>{err && <p role="alert" className="text-sm text-err">{err}</p>}</div>
    </Modal>
  )
}
function AddSkill({ onClose }: { onClose: () => void }) {
  const { db, update, tr, toast } = useApp(); const me = useUser()
  const have = new Set(db.studentSkills.filter(s => s.studentId === me.id).map(s => s.skillId))
  const [id, setId] = useState(''); const [note, setNote] = useState(''); const [err, setErr] = useState('')
  const save = () => {
    if (!id) { setErr(tr('เลือกทักษะจากแคตตาล็อก', 'Pick a skill')); return }
    if (have.has(id)) { setErr(tr('ทักษะนี้อยู่ในพาสปอร์ตแล้ว', 'Already in your passport')); return }
    update(d => { d.studentSkills.push({ id: `ss-${me.id}-${id}`, studentId: me.id, skillId: id, evidences: [{ id: uid('ev'), type: 'self', note: note || 'ระบุโดยนักศึกษา', date: new Date().toISOString(), confirmed: true }], addedAt: new Date().toISOString(), contribution: '' }) })
    toast(tr('เพิ่มทักษะแล้ว (Self-reported) — เพิ่มหลักฐานเพื่อยกระดับ', 'Skill added (self-reported) — add evidence to strengthen it')); onClose()
  }
  return (
    <Modal open onClose={onClose} title={tr('เพิ่มทักษะ', 'Add skill')} size="sm" footer={<><button className="btn-outline" onClick={onClose}>{tr('ยกเลิก', 'Cancel')}</button><button className="btn-primary" onClick={save}>{tr('เพิ่ม', 'Add')}</button></>}>
      <div className="space-y-4"><Field label={tr('ทักษะ', 'Skill')} required error={err}><SearchSelect value={id} onChange={setId} placeholder={tr('ค้นหาทักษะ…', 'Search skills…')} options={db.skills.filter(s => s.active && !have.has(s.id)).map(s => ({ id: s.id, label: s.name, sub: db.skillCats.find(c => c.id === s.cat)?.name }))} /></Field>
        <Field label={tr('หมายเหตุ (ไม่บังคับ)', 'Note (optional)')}><TextArea value={note} onChange={e => setNote(e.target.value)} /></Field>
        <Notice tone="amber">{tr('ทักษะที่เพิ่มเองจะมีระดับ "หลักฐานยังไม่เพียงพอ" จนกว่าจะแนบหลักฐานโปรเจกต์หรือได้รับการยืนยัน', 'Self-reported skills show "insufficient evidence" until you attach project evidence or get verified.')}</Notice></div>
    </Modal>
  )
}
function Interests({ onClose }: { onClose: () => void }) {
  const { db, update, tr, toast } = useApp(); const me = useUser()
  const [ints, setInts] = useState(me.interests ?? []); const [prefs, setPrefs] = useState(me.preferredCareers ?? [])
  return (
    <Modal open onClose={onClose} title={tr('อัปเดตความสนใจ', 'Update interests')} footer={<><button className="btn-outline" onClick={onClose}>{tr('ยกเลิก', 'Cancel')}</button><button className="btn-primary" onClick={() => { update(d => { const u = d.users.find(x => x.id === me.id)!; u.interests = ints; u.preferredCareers = prefs }); toast(tr('บันทึกความสนใจแล้ว — คำแนะนำสายงานถูกคำนวณใหม่', 'Interests saved — career matches recalculated')); onClose() }}>{tr('บันทึก', 'Save')}</button></>}>
      <div className="space-y-5"><Field label={tr('กลุ่มสายงานที่สนใจ', 'Career areas of interest')}><ChipSelect options={CAREER_CATS.map(c => ({ id: c, label: c }))} value={ints} onChange={setInts} /></Field>
        <Field label={tr('สายอาชีพที่ต้องการเป็น (สูงสุด 5)', 'Preferred careers (max 5)')}><ChipSelect max={5} options={db.careers.filter(c => c.status === 'active').map(c => ({ id: c.id, label: c.titleEn }))} value={prefs} onChange={setPrefs} /></Field></div>
    </Modal>
  )
}

function Analyze({ onClose }: { onClose: () => void }) {
  const { db, update, tr, toast } = useApp(); const me = useUser()
  const [phase, setPhase] = useState<'run' | 'review'>('run'); const [step, setStep] = useState(0)
  const mine = db.projects.filter(p => p.studentId === me.id && !p.archived)
  const items = useMemo(() => mine.flatMap(p => suggestSkills(db, p.tech, p.title + ' ' + p.desc).filter(s => !p.confirmedSkillIds.includes(s.skill.id)).map(s => ({ key: p.id + s.skill.id, p, ...s }))), [db]) // eslint-disable-line
  const [sel, setSel] = useState<string[]>([]); const [ok, setOk] = useState(false); const [note, setNote] = useState('')
  const stages = [tr('อ่านโปรเจกต์ใน Portfolio', 'Reading portfolio projects'), tr('จับคู่เทคโนโลยีกับแคตตาล็อกทักษะ', 'Matching technologies to the skill catalog'), tr('ตรวจหาทักษะที่ยังไม่มีหลักฐาน', 'Finding skills lacking evidence'), tr('เตรียมข้อเสนอให้คุณตรวจสอบ', 'Preparing suggestions for your review')]
  useEffect(() => { let c = false; (async () => { for (let i = 0; i < stages.length; i++) { if (c) return; setStep(i); await sleep(650) } setStep(stages.length); setPhase('review') })(); return () => { c = true } }, []) // eslint-disable-line
  const confirm = () => {
    if (!sel.length) return
    if (!ok || note.trim().length < 10) { toast(tr('อธิบายส่วนที่คุณทำและกดยืนยันก่อน', 'Describe your contribution and confirm first'), 'error'); return }
    update(d => { const byP: Record<string, string[]> = {}; items.filter(i => sel.includes(i.key)).forEach(i => { (byP[i.p.id] ??= []).push(i.skill.id) }); Object.entries(byP).forEach(([pid, ks]) => { const p = d.projects.find(x => x.id === pid)!; attachSkillEvidence(d, me.id, pid, Array.from(new Set([...p.confirmedSkillIds, ...ks])), note) }) })
    toast(tr(`บันทึกหลักฐานทักษะ ${sel.length} รายการ (ที่คุณยืนยัน)`, `${sel.length} skill evidence item(s) recorded (confirmed by you)`)); onClose()
  }
  return (
    <Modal open onClose={onClose} size="lg" title={<span className="flex items-center gap-2"><Sparkles size={18} className="text-violet2" />{tr('วิเคราะห์โปรไฟล์ของฉัน (จำลอง)', 'Analyze my profile (simulated)')}</span>} footer={phase === 'review' ? <><button className="btn-outline" onClick={onClose}>{tr('ปิด', 'Close')}</button><button className="btn-primary" disabled={!sel.length} onClick={confirm}>{tr(`ยืนยัน ${sel.length} ทักษะ`, `Confirm ${sel.length}`)}</button></> : undefined}>
      <Notice tone="amber" title={tr('การวิเคราะห์จำลองในเครื่อง', 'Local simulation')}>{tr('ไม่มีการเรียก AI จริง ระบบเพียงจับคู่ชื่อเทคโนโลยีกับแคตตาล็อกทักษะ และ AI ไม่ได้รับรองทักษะให้คุณ', 'No real AI call — it only matches technology names to the catalog, and never certifies you.')}</Notice>
      {phase === 'run' ? <ol className="mt-4 space-y-3">{stages.map((s, i) => <li key={s} className="flex items-center gap-3 text-sm">{i < step ? <CheckCircle2 className="text-ok" size={18} /> : i === step ? <Loader2 className="animate-spin text-brand" size={18} /> : <Circle size={18} className="text-slate-300" />}{s}</li>)}</ol> : (
        <div className="mt-4">
          {items.length === 0 ? <Empty title={tr('ไม่มีข้อเสนอเพิ่มเติม', 'No new suggestions')} desc={tr('ทักษะที่ตรวจพบในโปรเจกต์ของคุณได้รับการยืนยันครบแล้ว', 'Skills detected in your projects are all confirmed.')} /> : (
            <><p className="mb-2 text-sm font-medium">{tr(`พบ ${items.length} ข้อเสนอจาก ${mine.length} โปรเจกต์ — เลือกเฉพาะที่คุณทำจริง`, `${items.length} suggestions across ${mine.length} projects — select only what you did`)}</p>
              <ul className="max-h-64 space-y-2 overflow-auto">{items.map(i => <li key={i.key} className="rounded-xl border border-slate-200 p-2.5 dark:border-slate-700"><Check checked={sel.includes(i.key)} onChange={v => setSel(v ? [...sel, i.key] : sel.filter(x => x !== i.key))} label={<span><b>{i.skill.name}</b> <span className="text-xs text-slate-500">← {i.p.title}</span><span className="block text-xs text-slate-500">{i.reason}</span></span>} /></li>)}</ul>
              <div className="mt-4 space-y-3"><Field label={tr('ส่วนที่ฉันทำในโปรเจกต์เหล่านี้', 'What I personally did')}><TextArea value={note} onChange={e => setNote(e.target.value)} /></Field><Check checked={ok} onChange={setOk} label={tr('ฉันยืนยันว่าทักษะที่เลือกเป็นผลงานของฉันเอง', 'I confirm the selected skills reflect my own work')} /></div></>)}
        </div>)}
    </Modal>
  )
}
