import { useState } from 'react'
import { Check as CheckIcon, FlaskConical, RotateCcw, Search, X } from 'lucide-react'
import { useApp } from '../../lib/store'
import { Badge, Card, Empty, Field, Notice, Progress, Segmented, Select, StatusBadge, Tabs, TextInput, DemoTag } from '../../components/ui'
import { daysFrom, fmtDate, sleep, uid } from '../../lib/util'
import type { ResearchResult } from '../../lib/types'
import { Masthead } from '../../components/viz'

type Lib = { kind: ResearchResult['kind']; title: string; category: string; summary: string; skills: string[]; sourceType: string; kw: string }
const LIB: Lib[] = [
  { kind: 'career', title: 'Site Reliability Engineer (SRE)', category: 'Infrastructure & Cloud', summary: 'ดูแลความเสถียรของระบบด้วยการตรวจสอบและทำงานอัตโนมัติ', skills: ['Linux Administration', 'Docker', 'CI/CD'], sourceType: 'Tech radar (สาธิต)', kw: 'sre reliability cloud devops' },
  { kind: 'career', title: 'Data Engineer', category: 'Data & AI', summary: 'สร้าง Pipeline ข้อมูลให้ทีมวิเคราะห์ใช้งาน', skills: ['SQL', 'Python', 'Docker'], sourceType: 'Job board sample (สาธิต)', kw: 'data engineer pipeline etl' },
  { kind: 'career', title: 'Accessibility Specialist', category: 'Design', summary: 'ตรวจและปรับปรุงผลิตภัณฑ์ให้ทุกคนเข้าถึงได้', skills: ['HTML', 'UI Design', 'UX Research'], sourceType: 'Industry report (สาธิต)', kw: 'accessibility a11y ux design' },
  { kind: 'technology', title: 'Kubernetes', category: 'Cloud & DevOps', summary: 'ระบบจัดการคอนเทนเนอร์ที่พบในประกาศงาน Cloud จำนวนมาก', skills: ['Docker'], sourceType: 'Tech radar (สาธิต)', kw: 'kubernetes k8s container cloud' },
  { kind: 'technology', title: 'Next.js', category: 'Web Development', summary: 'เฟรมเวิร์ก React ที่ถูกระบุในตำแหน่ง Frontend', skills: ['React'], sourceType: 'Job board sample (สาธิต)', kw: 'nextjs react frontend web' },
  { kind: 'company', title: 'AquaSense IoT (สมมติ)', category: 'IoT', summary: 'บริษัทสมมติด้านเซนเซอร์คุณภาพน้ำ', skills: ['IoT Sensors', 'MQTT'], sourceType: 'Company page (สาธิต)', kw: 'iot sensor company' },
  { kind: 'company', title: 'LearnLoop EdTech (สมมติ)', category: 'Education Technology', summary: 'บริษัทสมมติพัฒนาแพลตฟอร์มการเรียนรู้', skills: ['React', 'Node.js'], sourceType: 'Company page (สาธิต)', kw: 'edtech education web company' },
  { kind: 'internship', title: 'Frontend Intern — ตัวอย่างโครงการร่วม', category: 'Web Development', summary: 'ฝึกงานสมมติด้านหน้าเว็บ (ยังไม่ผ่านการตรวจ)', skills: ['React', 'CSS'], sourceType: 'Partner outreach (สาธิต)', kw: 'frontend intern web internship' },
  { kind: 'internship', title: 'Security Operations Intern — ตัวอย่าง', category: 'Security', summary: 'ฝึกงานสมมติด้านเฝ้าระวังความปลอดภัย', skills: ['Network Security'], sourceType: 'Partner outreach (สาธิต)', kw: 'security soc intern' },
  { kind: 'jd', title: 'DevOps Engineer JD Collection (สมมติ)', category: 'Cloud & DevOps', summary: 'รวม JD เพื่อปรับ Skill requirement ของสาย DevOps', skills: ['CI/CD', 'Docker', 'Linux Administration'], sourceType: 'JD sample (สาธิต)', kw: 'devops jd cloud' },
  { kind: 'skillreq', title: 'UX Designer — ทักษะที่เพิ่มขึ้น', category: 'Design', summary: 'พบการระบุ Accessibility และ Design System มากขึ้น', skills: ['UI Design', 'Prototyping'], sourceType: 'Industry report (สาธิต)', kw: 'ux design skills' },
  { kind: 'technology', title: 'LangChain', category: 'AI & Machine Learning', summary: 'ไลบรารีสร้างแอป LLM ที่เริ่มพบในประกาศงาน', skills: ['Python', 'Prompt Engineering'], sourceType: 'Tech radar (สาธิต)', kw: 'llm langchain ai' },
]
const KIND_TH: Record<string, string> = { career: 'สายงาน', technology: 'เทคโนโลยี', company: 'บริษัท', internship: 'ตำแหน่งฝึกงาน', jd: 'JD', skillreq: 'ทักษะที่ต้องการ' }

export default function Research() {
  const { db, update, tr, toast, audit } = useApp(); const [tab, setTab] = useState('request'); const [f, setF] = useState({ topic: '', type: 'all', industry: '', location: 'ประเทศไทย', category: '', keywords: '', max: 5 }); const [err, setErr] = useState(''); const [prog, setProg] = useState<number | null>(null); const [flt, setFlt] = useState('pending')
  const run = async () => {
    if (f.topic.trim().length < 3) return setErr(tr('ระบุหัวข้อวิจัย (อย่างน้อย 3 ตัวอักษร)', 'Topic needed (3+ chars)')); if (f.max < 1 || f.max > 12) return setErr(tr('จำนวนผลลัพธ์ 1–12', 'Max results 1–12')); setErr('')
    setProg(0); for (let i = 1; i <= 5; i++) { await sleep(500); setProg(i * 20) }
    const words = (f.topic + ' ' + f.keywords + ' ' + f.category + ' ' + f.industry).toLowerCase().split(/\s+/).filter(w => w.length > 1)
    const pool = LIB.filter(l => (f.type === 'all' || l.kind === f.type)).map(l => ({ l, s: words.filter(w => l.kw.includes(w) || l.title.toLowerCase().includes(w) || l.category.toLowerCase().includes(w)).length })).sort((a, b) => b.s - a.s).slice(0, f.max)
    const rid = uid('rq')
    update(d => {
      d.researchReqs.unshift({ id: rid, topic: f.topic, type: f.type, industry: f.industry, location: f.location, category: f.category, keywords: f.keywords, sourceType: 'Demonstration library', max: f.max, date: new Date().toISOString(), count: pool.length })
      pool.forEach(({ l }) => d.research.unshift({ id: uid('rr'), requestId: rid, kind: l.kind, title: l.title, category: l.category, summary: l.summary, skills: l.skills, url: `https://example.org/demo-source/${uid('s')}`, sourceType: l.sourceType, date: new Date().toISOString(), status: 'pending', added: [] }))
    })
    audit(`สร้างคำขอวิจัย (จำลอง): ${f.topic}`); setProg(null); toast(tr(`ได้ผลลัพธ์ ${pool.length} รายการ รอตรวจสอบ`, `${pool.length} results awaiting review`)); setTab('review'); setFlt('pending')
  }
  const approve = (r: ResearchResult) => update(d => {
    const x = d.research.find(y => y.id === r.id)!; const added: string[] = []
    const sid = (n: string) => d.skills.find(s => s.name.toLowerCase() === n.toLowerCase())?.id
    if (r.kind === 'career') { if (!d.careers.some(c => c.titleEn.toLowerCase() === r.title.toLowerCase())) { const req = r.skills.map(sid).filter(Boolean) as string[]; d.careers.push({ id: uid('car'), title: r.title, titleEn: r.title, cat: r.category, desc: r.summary, required: req, recommended: [], interestCats: [], jd: r.summary, sources: [r.url], status: 'active', origin: 'research', updated: new Date().toISOString() }); added.push('Career catalog') } }
    else if (r.kind === 'technology') { if (!d.skills.some(s => s.name.toLowerCase() === r.title.toLowerCase())) { d.skills.push({ id: uid('sk'), name: r.title, aliases: [], cat: d.skillCats.find(c => c.nameEn.toLowerCase().includes(r.category.split(' ')[0].toLowerCase()))?.id ?? d.skillCats[0].id, desc: r.summary, active: true }); added.push('Skill catalog') } }
    else if (r.kind === 'company') { if (!d.companies.some(c => c.name === r.title)) { d.companies.push({ id: uid('c'), name: r.title, industry: r.category, website: 'https://example.org', location: 'ประเทศไทย', description: r.summary, sourceTypes: ['discovered'], roles: [], skillIds: r.skills.map(sid).filter(Boolean) as string[], techs: r.skills, years: '—', verification: 'unverified', account: 'active', contactName: '', email: '', phone: '', updated: new Date().toISOString(), source: r.sourceType, hue: 200 }); added.push('Company directory') } }
    else if (r.kind === 'internship') { const co = d.companies[0]; d.opps.push({ id: uid('o'), companyId: co.id, title: r.title, kind: 'internship', employment: 'Internship', location: co.location, arrangement: 'hybrid', desc: r.summary, required: r.skills.map(sid).filter(Boolean) as string[], preferred: [], academic: 'ปี 3–4 (สาธิต)', deadline: daysFrom(45), url: r.url, status: 'draft', source: 'researched', created: new Date().toISOString() }); added.push('Openings (draft)') }
    else { const c = d.careers.find(c => r.title.toLowerCase().includes(c.titleEn.split(' ')[0].toLowerCase())); const ids = r.skills.map(sid).filter(Boolean) as string[]; if (c) { c.recommended = Array.from(new Set([...c.recommended, ...ids.filter(k => !c.required.includes(k))])); added.push('Skill requirements: ' + c.titleEn) } }
    x.status = 'approved'; x.added = added.length ? added : ['(ไม่มีรายการใหม่ — มีอยู่แล้ว)']
  })
  const set = (r: ResearchResult, status: ResearchResult['status']) => { update(d => { const x = d.research.find(y => y.id === r.id)!; x.status = status }); audit(`${status} ผลวิจัย: ${r.title}`) }
  const shown = db.research.filter(r => !flt || r.status === flt)
  return (
    <div>
      <Masthead icon={<FlaskConical size={20} />} accent="#0891B2" title="AI Research Center" desc={tr('จำลองการค้นคว้าข้อมูลอาชีพจากคลังข้อมูลสาธิต — ไม่มีการเรียก AI หรือเว็บภายนอก ผลทุกรายการต้องผ่านการอนุมัติจากผู้ดูแลก่อนเข้าแคตาล็อก', 'Simulated research from a static demo library — no external AI or web calls. Every result needs admin approval before entering catalogs.')} actions={<DemoTag />} />
      <ol className="mb-4 grid gap-3 sm:grid-cols-4" aria-label={tr('ขั้นตอนการอนุมัติ', 'Review pipeline')}>{([['pending', tr('รอตรวจ', 'Awaiting review'), '#D97706'], ['revision', tr('ขอแก้ไข', 'Revision'), '#2563EB'], ['approved', tr('อนุมัติเข้าแคตาล็อก', 'Approved'), '#16A34A'], ['rejected', tr('ไม่อนุมัติ', 'Rejected'), '#DB2777']] as const).map(([k, l, color], i) => <li key={k}><button className="card w-full p-3 text-left" style={{ borderTop: `3px solid ${color}` }} onClick={() => { setTab('review'); setFlt(k) }}><span className="text-xs text-slate-500">{i + 1}. {l}</span><b className="block text-2xl">{db.research.filter(r => r.status === k).length}</b></button></li>)}</ol>
      <Tabs value={tab} onChange={setTab} tabs={[{ id: 'request', label: tr('คำขอวิจัย', 'New request') }, { id: 'review', label: tr('ตรวจสอบผลลัพธ์', 'Review results'), count: db.research.filter(r => r.status === 'pending').length }, { id: 'history', label: tr('ประวัติ', 'History'), count: db.researchReqs.length }]} />
      {tab === 'request' && <Card><div className="grid gap-4 md:grid-cols-2"><Field label={tr('หัวข้อ', 'Topic')} required error={err}><TextInput value={f.topic} onChange={e => setF({ ...f, topic: e.target.value })} placeholder="e.g. DevOps / cloud careers" /></Field>
        <Field label={tr('ประเภทผลลัพธ์', 'Result type')}><Select value={f.type} onChange={e => setF({ ...f, type: e.target.value })}><option value="all">{tr('ทุกประเภท', 'All')}</option>{Object.entries(KIND_TH).map(([k, v]) => <option key={k} value={k}>{v} ({k})</option>)}</Select></Field>
        <Field label={tr('อุตสาหกรรม', 'Industry')}><TextInput value={f.industry} onChange={e => setF({ ...f, industry: e.target.value })} /></Field><Field label={tr('พื้นที่', 'Location')}><TextInput value={f.location} onChange={e => setF({ ...f, location: e.target.value })} /></Field>
        <Field label={tr('หมวดหมู่', 'Category')}><TextInput value={f.category} onChange={e => setF({ ...f, category: e.target.value })} /></Field><Field label={tr('คีย์เวิร์ด', 'Keywords')}><TextInput value={f.keywords} onChange={e => setF({ ...f, keywords: e.target.value })} /></Field>
        <Field label={tr('จำนวนสูงสุด (1–12)', 'Max results (1–12)')}><TextInput type="number" value={f.max} onChange={e => setF({ ...f, max: +e.target.value })} /></Field></div>
        <div className="mt-4"><Notice tone="amber">{tr('ผลลัพธ์มาจากคลังข้อมูลตัวอย่างในโค้ด ไม่ใช่การค้นหาเว็บหรือ AI จริง', 'Results come from a static in-code library — not real web search or AI.')}</Notice></div>
        {prog !== null ? <div className="mt-4"><Progress value={prog} label="research" /><p className="muted mt-1">{tr('กำลังจำลองการค้นคว้า…', 'Simulating research…')}</p></div> : <button className="btn-grad mt-4" onClick={run}><Search size={16} />{tr('เริ่มการวิจัย (จำลอง)', 'Run research (simulated)')}</button>}</Card>}
      {tab === 'review' && <div><div className="mb-4"><Segmented value={flt} onChange={setFlt} options={[{ id: 'pending', label: 'pending' }, { id: 'approved', label: 'approved' }, { id: 'rejected', label: 'rejected' }, { id: 'revision', label: 'revision' }, { id: '', label: tr('ทั้งหมด', 'all') }]} /></div>
        {shown.length === 0 ? <Empty title={tr('ไม่มีรายการ', 'Nothing here')} /> : <div className="space-y-3">{shown.map(r => <Card key={r.id}><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><Badge tone="purple">{KIND_TH[r.kind]}</Badge><Badge>{r.category}</Badge><StatusBadge s={r.status} /></div><h3 className="mt-1.5 font-semibold">{r.title}</h3><p className="muted">{r.summary}</p><div className="mt-2 flex flex-wrap gap-1">{r.skills.map(s => <Badge key={s} tone="indigo">{s}</Badge>)}</div><p className="mt-2 text-xs text-slate-500">{tr('แหล่งข้อมูล', 'Source')}: {r.sourceType} · <span className="break-all">{r.url}</span> · {fmtDate(r.date, 'th')}</p>{r.added.length > 0 && <p className="mt-1 text-xs text-ok">→ {r.added.join(', ')}</p>}</div>
          {(r.status === 'pending' || r.status === 'revision') && <div className="flex gap-1.5"><button className="btn-primary btn-sm" onClick={() => { approve(r); toast(tr('อนุมัติและเพิ่มเข้าแคตาล็อกแล้ว', 'Approved & added')); audit(`อนุมัติผลวิจัย ${r.title}`) }}><CheckIcon size={14} />{tr('อนุมัติ', 'Approve')}</button><button className="btn-outline btn-sm" onClick={() => set(r, 'revision')}><RotateCcw size={14} />{tr('ขอแก้', 'Revise')}</button><button className="btn-outline btn-sm" onClick={() => set(r, 'rejected')}><X size={14} />{tr('ปฏิเสธ', 'Reject')}</button></div>}</div></Card>)}</div>}</div>}
      {tab === 'history' && <Card><ul className="divide-y divide-slate-100 dark:divide-slate-800">{db.researchReqs.map(r => <li key={r.id} className="py-2.5 text-sm"><b>{r.topic}</b> <span className="text-slate-500">· {r.type} · {r.count} {tr('ผลลัพธ์', 'results')} · {fmtDate(r.date, 'th')}</span></li>)}</ul></Card>}
    </div>
  )
}
