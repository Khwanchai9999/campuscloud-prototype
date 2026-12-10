import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Bookmark, BookmarkCheck, Briefcase, Edit3, Mail, Plus, Search, Send, ShieldCheck, Trash2, Users } from 'lucide-react'
import { useApp, useCompany } from '../../lib/store'
import { Avatar, Badge, Card, ChipSelect, Empty, Field, Modal, Notice, PageSkeleton, Pagination, SearchBox, Segmented, Select, StatCard, StatusBadge, Tabs, TextArea, TextInput, Thumb, useConfirm, useFakeLoad, usePaged } from '../../components/ui'
import { evidenceCredit, skillLevel, studentSkillMap } from '../../lib/engine'
import { daysFrom, fmtDate, isUrl, toInputDate, uid } from '../../lib/util'
import { pushNotif } from '../../lib/actions'
import { CandidatePipeline, CompareCandidates } from '../../components/CompanyExtras'
import { HeroArt, MatchScoreRing } from '../../components/aurora'
import { BarList, Donut, Masthead, Panel } from '../../components/viz'
import type { DB, Opportunity, User } from '../../lib/types'

const visibleProjects = (db: DB, sid: string) => db.projects.filter(p => p.studentId === sid && !p.archived && ['public', 'companies'].includes(p.visibility))
const eligible = (db: DB) => db.users.filter(u => u.role === 'student' && u.account === 'active' && u.academicStatus === 'Active' && u.companyDiscovery)
function fit(db: DB, s: User, skillIds: string[]) { const map = studentSkillMap(db, s.id); const hit = skillIds.filter(k => evidenceCredit(map.get(k)) >= 0.7); return { hit, pct: skillIds.length ? Math.round((hit.length / skillIds.length) * 100) : 0 } }

export function CompanyDashboard() {
  const { db, update, tr, toast, lang } = useApp(); const co = useCompany(); const loading = useFakeLoad(300); const [ask, node] = useConfirm(); const [edit, setEdit] = useState<Opportunity | 'new' | null>(null)
  const opps = db.opps.filter(o => o.companyId === co.id); const reqs = db.contacts.filter(c => c.companyId === co.id)
  const [sp, setSp] = useSearchParams(); const tab = sp.get('tab') ?? 'overview'; const [flt, setFlt] = useState('')
  const matches = (o: Opportunity) => eligible(db).filter(u => fit(db, u, o.required).hit.length > 0).length
  const remove = async (o: Opportunity) => { if (await ask({ title: tr('ลบตำแหน่งนี้?', 'Delete opening?'), danger: true, body: o.title })) { update(d => { d.opps = d.opps.filter(x => x.id !== o.id); d.saved.opps = d.saved.opps.filter(s => s.oppId !== o.id) }); toast(tr('ลบแล้ว', 'Deleted'), 'info') } }
  if (loading) return <PageSkeleton />
  return (
    <div className="space-y-6">
      <section className="hero-aurora noise relative overflow-hidden rounded-3xl p-6 text-white shadow-glow sm:p-8"><HeroArt className="absolute -bottom-3 right-4 hidden w-[300px] lg:block" /><div className="relative lg:pr-[300px]"><p className="text-sm text-teal-100">{tr('ยินดีต้อนรับ', 'Welcome')} · <span className="rounded bg-white/20 px-1.5 text-xs">{tr('บริษัทสมมติ', 'fictional company')}</span></p><h1 className="mt-1 text-2xl font-bold sm:text-3xl">{co.name}</h1><p className="text-teal-100">{co.industry} · {co.location}</p></div></section>
      <Tabs value={tab} onChange={t => setSp(t === 'overview' ? {} : { tab: t }, { replace: true })} tabs={[{ id: 'overview', label: tr('ภาพรวม', 'Overview') }, { id: 'opps', label: tr('จัดการตำแหน่ง', 'Opportunities'), count: opps.length }, { id: 'requests', label: tr('คำขอติดต่อ', 'Contact requests'), count: reqs.length }]} />
      {tab === 'overview' && <>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><StatCard icon={<Briefcase size={18} />} label={tr('ตำแหน่งที่เผยแพร่', 'Published openings')} value={opps.filter(o => o.status === 'published').length} /><StatCard icon={<Users size={18} />} label={tr('โปรไฟล์ที่ค้นพบได้', 'Discoverable profiles')} value={eligible(db).length} tone="teal" /><StatCard icon={<Send size={18} />} label={tr('คำขอติดต่อที่ส่ง', 'Contact requests')} value={reqs.length} tone="purple" /><StatCard icon={<Bookmark size={18} />} label={tr('ผู้สมัครที่บันทึก', 'Saved candidates')} value={db.saved.candidates.filter(c => c.companyId === co.id).length} tone="amber" /></div>
        <Notice tone="blue" title={tr('หลักการแสดงผล', 'How candidates are shown')}>{tr('เห็นเฉพาะนักศึกษาที่ยินยอมให้ค้นพบ และเฉพาะโปรเจกต์ที่ตั้งเป็น Public/Companies — ไม่มีการจัดอันดับตาม GPA และคะแนนคือความเข้ากันได้ของโปรไฟล์ ไม่ใช่โอกาสได้งาน', 'Only opted-in students and projects shared with companies are visible — no GPA ranking, and scores are profile compatibility, not hiring odds.')}</Notice>
        <div><h2 className="mb-2 text-lg font-semibold">{tr('Pipeline ผู้สมัคร', 'Candidate pipeline')}</h2><CandidatePipeline companyId={co.id} /></div>
      </>}
      {tab === 'opps' && <>
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">{tr('ตำแหน่งของฉัน', 'My openings')}</h2><button className="btn-primary btn-sm" onClick={() => setEdit('new')}><Plus size={14} />{tr('เพิ่มตำแหน่ง', 'Add opening')}</button></div>
        <div className="grid gap-4 lg:grid-cols-3">{(['draft', 'published', 'archived'] as const).map(col => { const items = opps.filter(o => o.status === col); return (
          <section key={col} aria-label={col} className="rounded-2xl border border-slate-200/70 bg-white/40 p-3 dark:border-slate-800 dark:bg-white/[0.03]"><h3 className="mb-2 flex items-center justify-between"><StatusBadge s={col} /><span className="text-xs text-slate-500">{items.length}</span></h3>
            <ul className="space-y-3">{items.map(o => { const left = Math.ceil((+new Date(o.deadline) - Date.now()) / 864e5); return (
              <li key={o.id} className="card p-3"><div className="flex items-start justify-between gap-2"><p className="font-semibold">{o.title}</p><span className="flex shrink-0"><button className="btn-ghost btn-sm" aria-label="edit" onClick={() => setEdit(o)}><Edit3 size={14} /></button><button className="btn-ghost btn-sm text-err" aria-label="delete" onClick={() => remove(o)}><Trash2 size={14} /></button></span></div>
                <p className="text-xs text-slate-500">{o.location} · {o.arrangement} · {fmtDate(o.deadline, lang)}</p>
                <p className={`mt-1 text-xs font-medium ${left < 0 ? 'text-err' : left <= 14 ? 'text-amber-700 dark:text-amber-300' : 'text-teal-700 dark:text-teal-300'}`}>{left < 0 ? tr('เลยกำหนดปิดรับ', 'Past deadline') : tr(`เหลือ ${left} วัน`, `${left} days left`)}</p>
                <div className="mt-2 flex flex-wrap gap-1">{o.required.map(k => <Badge key={k} tone="indigo">{db.skills.find(s => s.id === k)?.name}</Badge>)}</div>
                <p className="mt-2 text-xs text-slate-500">{tr(`โปรไฟล์ที่มีหลักฐานตรงอย่างน้อย 1 ทักษะ: ${matches(o)}`, `Profiles evidencing at least one required skill: ${matches(o)}`)}</p></li>) })}
              {items.length === 0 && <li className="py-4 text-center text-xs text-slate-400">{tr('ว่าง', 'Empty')}</li>}</ul></section>) })}</div>
      </>}
      {tab === 'requests' && <>
        <div className="grid gap-4 lg:grid-cols-[18rem_1fr]">
          <Panel title={tr('ผลตอบรับ', 'Responses')}><Donut label="contact request status" items={[{ label: tr('รอตอบ', 'Pending'), value: reqs.filter(r => r.status === 'pending').length, color: '#D97706' }, { label: tr('ตอบรับ', 'Accepted'), value: reqs.filter(r => r.status === 'accepted').length, color: '#16A34A' }, { label: tr('ปฏิเสธ', 'Declined'), value: reqs.filter(r => r.status === 'declined').length, color: '#DB2777' }]} /></Panel>
          <div><Segmented label="status" value={flt} onChange={setFlt} options={[{ id: '', label: tr('ทั้งหมด', 'All') }, { id: 'pending', label: tr('รอตอบ', 'Pending') }, { id: 'accepted', label: tr('ตอบรับ', 'Accepted') }, { id: 'declined', label: tr('ปฏิเสธ', 'Declined') }]} />
            {reqs.filter(r => !flt || r.status === flt).length === 0 ? <div className="mt-3"><Empty title={tr('ยังไม่มีคำขอ', 'None yet')} desc={tr('ส่งคำขอได้จากหน้าโปรไฟล์ผู้สมัคร', 'Send one from a candidate profile.')} action={<Link className="btn-primary" to="/app/talent">Talent Explorer</Link>} /></div> : <ol className="mt-3 space-y-3 border-l-2 border-teal-300 pl-4 dark:border-teal-800">{reqs.filter(r => !flt || r.status === flt).map(r => { const s = db.users.find(u => u.id === r.studentId)!; return (
              <li key={r.id} className="card p-3"><div className="flex flex-wrap items-center gap-3"><Avatar name={s.name} hue={s.hue} size={34} /><div className="min-w-0 flex-1"><Link className="font-semibold text-brand hover:underline" to={`/app/talent/${s.id}`}>{s.name}</Link><p className="text-xs text-slate-500">{r.position} · {fmtDate(r.date, lang)}</p></div><StatusBadge s={r.status} /></div><p className="mt-2 text-sm">{r.message}</p>
                <p className="mt-1 text-xs text-slate-500">{r.status === 'accepted' && r.shareContact ? `${tr('อีเมล (นักศึกษายินยอม)', 'Email (shared with consent)')}: ${s.email}` : tr('ข้อมูลติดต่อถูกซ่อน', 'Contact details hidden')}</p></li>) })}</ol>}</div>
        </div>
      </>}
      {edit && <OppForm o={edit === 'new' ? undefined : edit} onClose={() => setEdit(null)} />}{node}
    </div>
  )
}

function OppForm({ o, onClose }: { o?: Opportunity; onClose: () => void }) {
  const { db, update, tr, toast } = useApp(); const co = useCompany()
  const [f, setF] = useState({ title: o?.title ?? '', kind: o?.kind ?? 'internship' as Opportunity['kind'], location: o?.location ?? co.location, arrangement: o?.arrangement ?? 'hybrid' as Opportunity['arrangement'], desc: o?.desc ?? '', required: o?.required ?? [], preferred: o?.preferred ?? [], deadline: o?.deadline ?? daysFrom(30), url: o?.url ?? 'https://example.org/apply', status: o?.status ?? 'draft' as Opportunity['status'] }); const [err, setErr] = useState<Record<string, string>>({})
  const save = () => { const e: Record<string, string> = {}; if (f.title.trim().length < 3) e.title = tr('ระบุชื่อตำแหน่ง', 'Title required'); if (!f.required.length) e.req = tr('เลือกทักษะที่ต้องการอย่างน้อย 1 รายการ', 'Pick at least one required skill'); if (new Date(f.deadline) < new Date(Date.now() - 864e5)) e.dl = tr('กำหนดปิดรับต้องไม่เป็นอดีต', 'Deadline cannot be in the past'); if (!isUrl(f.url)) e.url = tr('URL ไม่ถูกต้อง', 'Invalid URL'); setErr(e); if (Object.keys(e).length) return
    update(d => { if (o) Object.assign(d.opps.find(x => x.id === o.id)!, f, { preferred: f.preferred.filter(k => !f.required.includes(k)) }); else d.opps.push({ id: uid('op'), companyId: co.id, employment: f.kind === 'job' ? 'Full-time' : 'Internship', academic: 'ปี 3–4 (สาธิต)', source: 'partner', created: new Date().toISOString(), ...f }) }); toast(tr('บันทึกแล้ว', 'Saved')); onClose() }
  const opts = db.skills.filter(s => s.active).map(s => ({ id: s.id, label: s.name }))
  return (
    <Modal open onClose={onClose} size="lg" title={o ? tr('แก้ไขตำแหน่ง', 'Edit opening') : tr('เพิ่มตำแหน่ง (ข้อมูลสาธิต)', 'Add opening (demo)')} footer={<><button className="btn-outline" onClick={onClose}>{tr('ยกเลิก', 'Cancel')}</button><button className="btn-primary" onClick={save}>{tr('บันทึก', 'Save')}</button></>}>
      <div className="grid gap-4 sm:grid-cols-2"><Field label={tr('ชื่อตำแหน่ง', 'Title')} required error={err.title}><TextInput value={f.title} onChange={e => setF({ ...f, title: e.target.value })} /></Field><Field label={tr('ประเภท', 'Type')}><Select value={f.kind} onChange={e => setF({ ...f, kind: e.target.value as Opportunity['kind'] })}><option value="internship">{tr('ฝึกงาน', 'Internship')}</option><option value="job">{tr('งานประจำ', 'Job')}</option></Select></Field>
        <Field label={tr('สถานที่', 'Location')}><TextInput value={f.location} onChange={e => setF({ ...f, location: e.target.value })} /></Field><Field label={tr('รูปแบบ', 'Arrangement')}><Select value={f.arrangement} onChange={e => setF({ ...f, arrangement: e.target.value as Opportunity['arrangement'] })}><option value="onsite">onsite</option><option value="hybrid">hybrid</option><option value="remote">remote</option></Select></Field>
        <Field label={tr('ปิดรับ', 'Deadline')} error={err.dl}><TextInput type="date" value={toInputDate(f.deadline)} onChange={e => e.target.value && setF({ ...f, deadline: new Date(e.target.value).toISOString() })} /></Field><Field label={tr('สถานะ', 'Status')}><Select value={f.status} onChange={e => setF({ ...f, status: e.target.value as Opportunity['status'] })}><option value="draft">draft</option><option value="published">published</option><option value="archived">archived</option></Select></Field>
        <Field label={tr('คำอธิบาย', 'Description')} className="sm:col-span-2"><TextArea value={f.desc} onChange={e => setF({ ...f, desc: e.target.value })} /></Field>
        <Field label={tr('ทักษะที่ต้องการ', 'Required skills')} error={err.req} className="sm:col-span-2"><ChipSelect options={opts} value={f.required} onChange={v => setF({ ...f, required: v })} /></Field><Field label={tr('ทักษะที่เป็นข้อได้เปรียบ', 'Preferred skills')} className="sm:col-span-2"><ChipSelect options={opts} value={f.preferred} onChange={v => setF({ ...f, preferred: v })} /></Field>
        <Field label={tr('ลิงก์สมัคร (ตัวอย่าง)', 'Apply link (example)')} error={err.url} className="sm:col-span-2"><TextInput value={f.url} onChange={e => setF({ ...f, url: e.target.value })} /></Field></div>
    </Modal>
  )
}

export function Talent() {
  const { db, update, tr, toast } = useApp(); const co = useCompany(); const loading = useFakeLoad(300)
  const [q, setQ] = useState(''); const [skill, setSkill] = useState(''); const [year, setYear] = useState(''); const [avail, setAvail] = useState(''); const [cat, setCat] = useState(''); const [opp, setOpp] = useState(''); const [saved, setSaved] = useState(false)
  const myOpps = db.opps.filter(o => o.companyId === co.id); const sel = myOpps.find(o => o.id === opp)
  const [cmp, setCmp] = useState<string[]>([])
  const savedIds = new Set(db.saved.candidates.filter(c => c.companyId === co.id).map(c => c.studentId))
  const rows = useMemo(() => eligible(db).filter(u => (!year || String(u.year) === year) && (!avail || u.availability === avail || u.availability === 'both') && (true) && (!q || (u.name + u.nameEn + (u.interests ?? []).join(' ')).toLowerCase().includes(q.toLowerCase())) && (!skill || evidenceCredit(studentSkillMap(db, u.id).get(skill)) >= 0.7) && (!cat || visibleProjects(db, u.id).some(p => p.categories.includes(cat))))
    .map(u => ({ u, f: sel ? fit(db, u, sel.required) : null })).sort((a, b) => (b.f?.pct ?? 0) - (a.f?.pct ?? 0) || a.u.nameEn.localeCompare(b.u.nameEn)), [db, year, avail, saved, q, skill, cat, sel]) // eslint-disable-line
  const pg = usePaged(rows, 9)
  if (loading) return <PageSkeleton />
  return (
    <div>
      <Masthead icon={<Search size={20} />} accent="#0D9488" title="Talent Explorer" desc={tr('ค้นหาจากหลักฐานทักษะและผลงานที่นักศึกษาเลือกเปิดเผย — ไม่มีการจัดอันดับด้วยเกรด', 'Search by skill evidence and shared work — never ranked by grades.')} stats={[[tr('โปรไฟล์ที่ค้นพบได้', 'Discoverable'), eligible(db).length], [tr('บันทึกไว้', 'Saved'), savedIds.size]]} />
      <Tabs value={saved ? 'saved' : 'explore'} onChange={t => setSaved(t === 'saved')} tabs={[{ id: 'explore', label: tr('สำรวจ', 'Explore') }, { id: 'saved', label: tr('ผู้สมัครที่บันทึก', 'Saved candidates'), count: eligible(db).filter(u => savedIds.has(u.id)).length }]} />
      {saved ? <Shortlist companyId={co.id} /> : <div className="grid gap-4 lg:grid-cols-[16rem_1fr]">
      <aside className="card h-fit space-y-3 p-4 lg:sticky lg:top-20" aria-label={tr('ตัวกรอง', 'Filters')}>
        <SearchBox value={q} onChange={setQ} placeholder={tr('ค้นหาชื่อ ความสนใจ…', 'Search name, interests…')} />
        <Select aria-label="skill" value={skill} onChange={e => setSkill(e.target.value)}><option value="">{tr('ทักษะ (มีหลักฐาน)', 'Skill (evidenced)')}</option>{db.skills.filter(s => s.active && db.studentSkills.some(x => x.skillId === s.id)).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</Select>
        <Select aria-label="category" value={cat} onChange={e => setCat(e.target.value)}><option value="">{tr('หมวดโปรเจกต์', 'Project area')}</option>{Array.from(new Set(db.projects.flatMap(p => p.categories))).map(c => <option key={c}>{c}</option>)}</Select>
        <Select aria-label="year" value={year} onChange={e => setYear(e.target.value)}><option value="">{tr('ชั้นปี', 'Year')}</option>{[1, 2, 3, 4].map(y => <option key={y}>{y}</option>)}</Select>
        <Select aria-label="availability" value={avail} onChange={e => setAvail(e.target.value)}><option value="">{tr('ความพร้อม', 'Availability')}</option><option value="internship">{tr('ฝึกงาน', 'Internship')}</option><option value="job">{tr('งานประจำ', 'Job')}</option></Select>
        <Select aria-label="opening" value={opp} onChange={e => setOpp(e.target.value)}><option value="">{tr('เทียบกับตำแหน่งของฉัน…', 'Compare to my opening…')}</option>{myOpps.map(o => <option key={o.id} value={o.id}>{o.title}</option>)}</Select>
        <p className="text-xs text-slate-500">{tr('แสดงเฉพาะนักศึกษาที่เปิดให้บริษัทค้นพบ ข้อมูลติดต่อซ่อนไว้จนกว่านักศึกษายินยอม', 'Only opted-in students appear. Contact details stay hidden until the student consents.')}</p>
      </aside>
      <div>
      {sel && <p className="muted mb-3">{tr('เรียงตามความเข้ากันได้ของโปรไฟล์กับทักษะที่ตำแหน่งต้องการ — ไม่ใช่การทำนายผลการจ้างงาน', 'Sorted by profile compatibility with required skills — not a hiring prediction.')}</p>}
      <CompareCandidates ids={cmp} skillIds={sel?.required ?? (skill ? [skill] : [])} onClose={() => setCmp([])} />
      {rows.length === 0 ? <Empty title={tr('ไม่พบผู้สมัครตามเงื่อนไข', 'No candidates match')} desc={tr('ลองลดเงื่อนไขการกรอง', 'Try relaxing filters.')} /> : <>
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">{pg.slice.map(({ u, f }) => { const ps = visibleProjects(db, u.id); const top = Array.from(studentSkillMap(db, u.id).values()).filter(s => evidenceCredit(s) >= 0.7).slice(0, 4)
          return <article key={u.id} className="card p-4"><div className="flex items-start gap-3"><Avatar name={u.name} hue={u.hue} /><div className="min-w-0 flex-1"><Link to={`/app/talent/${u.id}`} className="font-semibold hover:text-brand">{u.name}</Link><p className="text-xs text-slate-500">{tr('ปี', 'Year')} {u.year} · {db.depts.find(d => d.id === u.deptId)?.name}</p></div>
            <button className="btn-ghost !p-1.5" aria-pressed={savedIds.has(u.id)} aria-label={tr('บันทึกผู้สมัคร', 'Save candidate')} onClick={() => { update(d => { const i = d.saved.candidates.findIndex(c => c.companyId === co.id && c.studentId === u.id); if (i >= 0) d.saved.candidates.splice(i, 1); else d.saved.candidates.push({ companyId: co.id, studentId: u.id }) }); toast(savedIds.has(u.id) ? tr('นำออกแล้ว', 'Removed') : tr('บันทึกแล้ว', 'Saved'), 'info') }}>{savedIds.has(u.id) ? <BookmarkCheck size={18} className="text-brand" /> : <Bookmark size={18} />}</button></div>
            <p className="muted mt-2 line-clamp-2">{u.intro || u.bio}</p>
            <div className="mt-2 flex flex-wrap gap-1">{top.map(s => <Badge key={s.id} tone="green">{db.skills.find(k => k.id === s.skillId)?.name}</Badge>)}{!top.length && <span className="text-xs text-slate-400">{tr('ยังไม่มีทักษะที่มีหลักฐาน — ไม่ได้แปลว่าไม่มีความสามารถ', 'No evidenced skills yet — not the same as no ability')}</span>}</div>
            {ps.length > 0 && <div className="mt-3 flex gap-2">{ps.slice(0, 3).map(p => <Thumb key={p.id} hue={p.hue} src={p.screenshot} className="h-12 flex-1 rounded-lg" />)}</div>}
            <label className="mt-3 flex items-center gap-2 text-xs"><input type="checkbox" checked={cmp.includes(u.id)} onChange={e => setCmp(c => e.target.checked ? (c.length >= 3 ? c : [...c, u.id]) : c.filter(x => x !== u.id))} />{tr('เลือกเปรียบเทียบ (สูงสุด 3)', 'Compare (max 3)')}</label>
            {f && <p className="mt-3 flex items-center gap-2 text-xs"><MatchScoreRing value={f.pct} size={46} /> <span>{tr(`ตรงกับทักษะที่ต้องการ (${f.hit.length}/${sel!.required.length}) — ความเข้ากันได้ของโปรไฟล์`, `of required skills evidenced (${f.hit.length}/${sel!.required.length}) — profile compatibility`)}</span></p>}</article> })}</div><Pagination {...pg} /></>}
      </div></div>}
    </div>
  )
}

/** Saved candidates as a compact shortlist: evidence and consent state side by side */
function Shortlist({ companyId }: { companyId: string }) {
  const { db, update, tr, toast } = useApp()
  const people = eligible(db).filter(u => db.saved.candidates.some(c => c.companyId === companyId && c.studentId === u.id))
  if (!people.length) return <Empty title={tr('ยังไม่มีผู้สมัครที่บันทึก', 'No saved candidates')} desc={tr('กดไอคอนบุ๊กมาร์กบนการ์ดผู้สมัครเพื่อบันทึก', 'Use the bookmark icon on a candidate card.')} />
  return (
    <ul className="space-y-3">{people.map(u => { const skills = Array.from(studentSkillMap(db, u.id).values()).filter(s => evidenceCredit(s) >= 0.7); const req = db.contacts.find(c => c.companyId === companyId && c.studentId === u.id); return (
      <li key={u.id} className="card grid items-center gap-3 p-4 md:grid-cols-[14rem_1fr_auto]">
        <div className="flex items-center gap-3"><Avatar name={u.name} hue={u.hue} /><div className="min-w-0"><Link to={`/app/talent/${u.id}`} className="font-semibold hover:text-brand">{u.name}</Link><p className="text-xs text-slate-500">{tr('ปี', 'Year')} {u.year} · {tr(`ผลงานที่เปิด ${visibleProjects(db, u.id).length}`, `${visibleProjects(db, u.id).length} shared projects`)}</p></div></div>
        <div className="flex flex-wrap gap-1">{skills.slice(0, 6).map(s => <Badge key={s.id} tone="green">{db.skills.find(k => k.id === s.skillId)?.name}</Badge>)}{!skills.length && <span className="text-xs text-slate-400">{tr('ยังไม่มีทักษะที่มีหลักฐาน', 'No evidenced skills yet')}</span>}</div>
        <div className="flex items-center gap-2">{req ? <StatusBadge s={req.status} /> : <Link className="btn-outline btn-sm" to={`/app/talent/${u.id}`}>{tr('ติดต่อ', 'Contact')}</Link>}<button className="btn-ghost btn-sm text-err" aria-label={tr('นำออกจากรายการ', 'Remove from shortlist')} onClick={() => { update(d => { d.saved.candidates = d.saved.candidates.filter(c => !(c.companyId === companyId && c.studentId === u.id)) }); toast(tr('นำออกแล้ว', 'Removed'), 'info') }}><Trash2 size={14} /></button></div>
      </li>) })}</ul>
  )
}

export function Candidate() {
  const { id } = useParams(); const { db, update, tr, toast, lang } = useApp(); const co = useCompany(); const nav = useNavigate(); const u = db.users.find(x => x.id === id && x.role === 'student'); const [open, setOpen] = useState(false)
  if (!u || !u.companyDiscovery || u.account !== 'active') return <div className="mx-auto max-w-md py-16 text-center"><h1 className="h1">{tr('ไม่พบโปรไฟล์หรือไม่ได้เปิดให้ค้นพบ', 'Profile not found or not discoverable')}</h1><button className="btn-primary mt-4" onClick={() => nav('/app/talent')}>{tr('กลับ', 'Back')}</button></div>
  const ps = visibleProjects(db, u.id); const map = studentSkillMap(db, u.id); const skills = Array.from(map.values()).filter(s => evidenceCredit(s) >= 0.7)
  const req = db.contacts.find(c => c.companyId === co.id && c.studentId === u.id)
  const isSaved = db.saved.candidates.some(c => c.companyId === co.id && c.studentId === u.id)
  return (
    <div className="space-y-5">
      <button className="btn-ghost" onClick={() => nav(-1)}><ArrowLeft size={16} />{tr('กลับ', 'Back')}</button>
      <section className="card overflow-hidden">
        <div className="hero-aurora h-24" aria-hidden />
        <div className="flex flex-wrap items-end gap-4 px-5 pb-4"><div className="-mt-9 rounded-full ring-4 ring-white dark:ring-[#111A2E]"><Avatar name={u.name} hue={u.hue} size={76} /></div><div className="min-w-0 flex-1 pt-3"><h1 className="h1">{u.name}</h1><p className="muted">{tr('ปี', 'Year')} {u.year} · {db.depts.find(d => d.id === u.deptId)?.name} · {tr('สนใจ', 'Seeking')}: {u.availability === 'both' ? tr('ฝึกงานและงานประจำ', 'internship & job') : u.availability}</p></div></div>
      </section>
      <div className="grid gap-5 lg:grid-cols-[18rem_1fr]">
        <aside className="space-y-4 lg:sticky lg:top-20 lg:h-fit">
          <Panel title={tr('การติดต่อและความยินยอม', 'Contact and consent')}>
            <ol className="mb-3 space-y-2 text-sm">{[[tr('เปิดให้บริษัทค้นพบ', 'Discoverable'), true], [tr('ส่งคำขอติดต่อ', 'Request sent'), !!req], [tr('นักศึกษาตอบรับ', 'Student accepted'), req?.status === 'accepted'], [tr('แชร์อีเมล', 'Email shared'), req?.status === 'accepted' && req.shareContact]].map(([l, ok]) => <li key={String(l)} className="flex items-center gap-2"><span className={`h-2.5 w-2.5 rounded-full ${ok ? 'bg-ok' : 'bg-slate-300 dark:bg-slate-600'}`} aria-hidden />{l}<span className="sr-only">{ok ? 'yes' : 'no'}</span></li>)}</ol>
            <div className="flex flex-col gap-2">{req ? <StatusBadge s={req.status} /> : <button className="btn-primary" onClick={() => setOpen(true)}><Mail size={16} />{tr('ส่งคำขอติดต่อ', 'Request contact')}</button>}<button className="btn-outline" aria-pressed={isSaved} onClick={() => { update(d => { const i = d.saved.candidates.findIndex(c => c.companyId === co.id && c.studentId === u.id); if (i >= 0) d.saved.candidates.splice(i, 1); else d.saved.candidates.push({ companyId: co.id, studentId: u.id }) }); toast(tr('อัปเดตแล้ว', 'Updated'), 'info') }}>{isSaved ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}{isSaved ? tr('บันทึกแล้ว', 'Saved') : tr('บันทึก', 'Save')}</button></div>
          </Panel>
          <Notice tone="blue"><ShieldCheck size={14} className="mr-1 inline" />{req?.status === 'accepted' && req.shareContact ? `${tr('นักศึกษายินยอมแล้ว — อีเมล', 'Student consented — email')}: ${u.email}` : tr('ข้อมูลติดต่อถูกซ่อน จนกว่านักศึกษาจะตอบรับคำขอและยินยอมแชร์', 'Contact details are hidden until the student accepts and agrees to share.')}</Notice>
        </aside>
        <div className="space-y-5">
          <Card title={tr('เกี่ยวกับ', 'About')}><p className="text-sm">{u.intro || u.bio}</p><div className="mt-2 flex flex-wrap gap-1">{(u.interests ?? []).map(i => <Badge key={i} tone="purple">{i}</Badge>)}</div></Card>
          <Card title={tr('ทักษะที่มีหลักฐาน', 'Evidenced skills')}>{skills.length ? <BarList items={skills.map(s => ({ id: s.id, label: `${db.skills.find(k => k.id === s.skillId)?.name} · ${skillLevel(s)}`, value: s.evidences.filter(e => e.confirmed).length, note: tr(`${s.evidences.filter(e => e.confirmed).length} หลักฐาน`, `${s.evidences.filter(e => e.confirmed).length} evidence`) }))} /> : <p className="muted">{tr('ยังไม่มีทักษะที่มีหลักฐานเพียงพอ — ไม่ได้หมายความว่าไม่มีความสามารถ', 'No sufficiently evidenced skills yet — this does not mean no ability.')}</p>}<p className="muted mt-3">{tr('ไม่แสดง GPA/เกรด ตามนโยบายของระบบ', 'GPA/grades are never shown by design.')}</p></Card>
          <Card title={tr('ผลงานที่เปิดให้บริษัทดู', 'Projects shared with companies')}>{ps.length === 0 ? <Empty title={tr('นักศึกษายังไม่เปิดผลงานใด ๆ', 'No projects shared')} /> : <div className="grid gap-4 md:grid-cols-2">{ps.map(p => <div key={p.id} className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700"><Thumb hue={p.hue} src={p.screenshot} label={p.title} className="h-28 w-full" /><div className="p-3"><p className="font-medium">{p.title}</p><p className="muted line-clamp-2">{p.desc}</p><div className="mt-2 flex flex-wrap gap-1">{p.tech.slice(0, 5).map(t => <Badge key={t}>{t}</Badge>)}</div>{p.role && <p className="mt-2 text-xs text-slate-500">{tr('บทบาท', 'Role')}: {p.role}</p>}</div></div>)}</div>}</Card>
        </div>
      </div>
      {open && <ContactModal u={u} onClose={() => setOpen(false)} />}<span className="hidden">{lang}</span>
    </div>
  )
}

function ContactModal({ u, onClose }: { u: User; onClose: () => void }) {
  const { db, update, tr, toast } = useApp(); const co = useCompany(); const mine = db.opps.filter(o => o.companyId === co.id)
  const [pos, setPos] = useState(mine[0]?.title ?? ''); const [msg, setMsg] = useState(''); const [err, setErr] = useState('')
  const send = () => { if (!pos.trim()) return setErr(tr('ระบุตำแหน่ง', 'Position required')); if (msg.trim().length < 10) return setErr(tr('ข้อความอย่างน้อย 10 ตัวอักษร', 'Message needs 10+ characters')); update(d => { d.contacts.unshift({ id: uid('cr'), companyId: co.id, studentId: u.id, message: msg.trim(), position: pos.trim(), status: 'pending', date: new Date().toISOString(), shareContact: false }); pushNotif(d, u.id, { type: 'contact', title: `${co.name} ขอติดต่อคุณ`, body: pos, link: '/app/notifications' }) }); toast(tr('ส่งคำขอแล้ว (จำลอง) — นักศึกษาจะได้รับแจ้งเตือน', 'Request sent (simulated) — the student is notified')); onClose() }
  return <Modal open onClose={onClose} title={tr(`ขอติดต่อ ${u.name}`, `Contact ${u.name}`)} footer={<><button className="btn-outline" onClick={onClose}>{tr('ยกเลิก', 'Cancel')}</button><button className="btn-primary" onClick={send}><Send size={15} />{tr('ส่ง', 'Send')}</button></>}><div className="space-y-3"><Notice tone="blue">{tr('นักศึกษาเป็นผู้ตัดสินใจรับหรือปฏิเสธ และเลือกว่าจะแชร์ข้อมูลติดต่อหรือไม่', 'The student decides whether to accept and whether to share contact details.')}</Notice><Field label={tr('ตำแหน่ง', 'Position')} required><TextInput list="myopps" value={pos} onChange={e => setPos(e.target.value)} /></Field><datalist id="myopps">{mine.map(o => <option key={o.id} value={o.title} />)}</datalist><Field label={tr('ข้อความ', 'Message')} required error={err}><TextArea value={msg} onChange={e => setMsg(e.target.value)} /></Field></div></Modal>
}
