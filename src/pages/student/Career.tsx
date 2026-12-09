import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Bookmark, BookmarkCheck, Bot, Building2, Compass, ExternalLink, Globe, History, Info, MapPin, Rocket, Search, Target, TrendingUp, Briefcase, Map as MapIcon, ChevronDown, CheckCircle2 } from 'lucide-react'
import { useApp, useUser } from '../../lib/store'
import { Badge, Card, Check, Drawer, Empty, Notice, PageHeader, PageSkeleton, Progress, SearchBox, Select, Tabs, useFakeLoad, Field, Help } from '../../components/ui'
import { MatchScoreRing } from '../../components/aurora'
import { evidenceCredit, matchCareer, matchOpportunity, recommendCareers, studentSkillMap } from '../../lib/engine'
import { CAREER_CATS } from '../../lib/catalog'
import { fmtDate, daysLeft } from '../../lib/util'
import { CareerAssistant } from './CareerAssistant'
import type { Career, Company, Opportunity } from '../../lib/types'

const SRC: Record<string, [string, 'green' | 'blue' | 'purple' | 'amber', string]> = {
  partner: ['ตำแหน่งจากบริษัทพันธมิตร (จำลอง)', 'green', 'Partner opportunity (mock)'], demo: ['ตำแหน่งสาธิต (Demo current vacancy)', 'blue', 'Demo current vacancy'], researched: ['ข้อมูลจากการวิจัย (ผ่านการอนุมัติ)', 'purple', 'Researched info (reviewed)'], historical: ['ข้อมูลฝึกงานย้อนหลัง — ไม่ใช่ตำแหน่งเปิดรับ', 'amber', 'Historical — not an opening'],
}

export default function Career() {
  const { db, update, tr, lang } = useApp(); const me = useUser(); const [sp, setSp] = useSearchParams()
  const [tab, setTab] = useState(sp.get('tab') ?? 'careers'); const [chat, setChat] = useState(false); const loading = useFakeLoad(300)
  const [target, setTarget] = useState(sp.get('target') ?? '')
  useEffect(() => { const n = new URLSearchParams(sp); if (tab === 'careers') n.delete('tab'); else n.set('tab', tab); if (n.toString() !== sp.toString()) setSp(n, { replace: true }) }, [tab]) // eslint-disable-line
  useEffect(() => { const t = sp.get('tab') ?? 'careers'; if (t !== tab) setTab(t) }, [sp.get('tab')]) // eslint-disable-line
  const recs = useMemo(() => recommendCareers(db, me.id), [db, me.id])
  if (loading) return <PageSkeleton />
  const savedOpps = db.saved.opps.filter(s => s.studentId === me.id).length + db.saved.companies.filter(s => s.studentId === me.id).length
  const gap = (c: Career) => { setTarget(c.id); setTab('gap') }
  return (
    <div>
      <PageHeader icon={<Compass size={20} />} title={tr('สายงานและฝึกงาน — Career Explorer', 'Careers & Internships — Career Explorer')} desc={tr('คำแนะนำที่อธิบายได้จากหลักฐานทักษะ ความสนใจ และโปรเจกต์ของคุณ — เปลี่ยนเมื่อคุณเพิ่มหลักฐานหรือแก้ไขความสนใจ', 'Explainable guidance from your skill evidence, interests and projects — it updates as you add evidence or change interests.')}
        actions={<button className="btn-grad" onClick={() => setChat(true)}><Bot size={16} />{tr('ผู้ช่วยแนะแนว (จำลอง)', 'Career assistant (sim.)')}</button>} />
      <Tabs value={tab} onChange={setTab} tabs={[{ id: 'careers', label: tr('สายงานแนะนำ', 'Recommended'), icon: <TrendingUp size={15} /> }, { id: 'internships', label: tr('ฝึกงาน', 'Internships'), icon: <Briefcase size={15} /> }, { id: 'companies', label: tr('บริษัท', 'Companies'), icon: <Building2 size={15} /> }, { id: 'gap', label: 'Skill Gap', icon: <Target size={15} /> }, { id: 'roadmap', label: 'Roadmap', icon: <MapIcon size={15} /> }, { id: 'saved', label: tr('ที่บันทึกไว้', 'Saved'), count: savedOpps, icon: <Bookmark size={15} /> }]} />
      {tab === 'careers' && <Recommended recs={recs} onGap={gap} initialQ={sp.get('q') ?? ''} />}
      {tab === 'internships' && <Internships initialQ={sp.get('q') ?? ''} />}
      {tab === 'companies' && <Companies initialQ={sp.get('q') ?? ''} />}
      {tab === 'gap' && <Gap target={target} setTarget={setTarget} onRoadmap={() => setTab('roadmap')} />}
      {tab === 'roadmap' && <Roadmap target={target} setTarget={setTarget} />}
      {tab === 'saved' && <Saved />}
      {chat && <CareerAssistant onClose={() => setChat(false)} />}
      <span className="hidden"><Info /><Search /><History /><Rocket />{update.length}</span>
    </div>
  )
}

function Recommended({ recs, onGap, initialQ }: { recs: ReturnType<typeof recommendCareers>; onGap: (c: Career) => void; initialQ: string }) {
  const { db, tr, lang } = useApp(); const me = useUser(); const [q, setQ] = useState(initialQ); const [cat, setCat] = useState(''); const [open, setOpen] = useState<string | null>(null); const [cmp, setCmp] = useState<string[]>([])
  const list = recs.filter(m => (!cat || m.career.cat === cat) && (!q || (m.career.title + m.career.titleEn + m.career.desc).toLowerCase().includes(q.toLowerCase())))
  const sk = (id: string) => db.skills.find(s => s.id === id)?.name ?? id
  const projCount = db.projects.filter(p => p.studentId === me.id && !p.archived).length
  return (
    <div>
      <CoachHints recs={recs} />
      <Notice tone="blue" title={tr('คะแนนนี้คืออะไร?', 'What does the score mean?')}>{tr('เป็น "ความเข้ากันได้ของโปรไฟล์" คำนวณแบบกำหนดผลได้ (deterministic) จากหลักฐานทักษะ 55% · ทักษะแนะนำ 10% · ความสนใจ 20% · โปรเจกต์ที่เกี่ยวข้อง 15% — ไม่ใช่ความน่าจะเป็นของการได้งาน และ "ยังไม่มีหลักฐาน" ไม่เท่ากับ "ไม่มีความสามารถ"', 'It is "profile compatibility", computed deterministically: required-skill evidence 55% · recommended skills 10% · interests 20% · relevant projects 15%. Not employment probability; no evidence ≠ no ability.')}</Notice>
      <div className="my-4 flex flex-wrap gap-3"><SearchBox className="min-w-[14rem] flex-1" value={q} onChange={setQ} placeholder={tr('ค้นหาสายงาน…', 'Search careers…')} /><div className="w-52"><Select aria-label="category" value={cat} onChange={e => setCat(e.target.value)}><option value="">{tr('ทุกกลุ่มสายงาน', 'All areas')}</option>{CAREER_CATS.map(c => <option key={c}>{c}</option>)}</Select></div></div>

      {cmp.length >= 2 && (
        <div className="card mb-4 animate-fadeIn overflow-x-auto p-4"><div className="mb-2 flex items-center justify-between"><h3 className="font-semibold">{tr('เปรียบเทียบสายงาน', 'Career comparison')}</h3><button className="btn-ghost btn-sm" onClick={() => setCmp([])}>{tr('ล้าง', 'Clear')}</button></div>
          <table className="w-full min-w-[520px] text-sm"><thead><tr><th className="th" />{cmp.map(id => { const m = recs.find(r => r.career.id === id)!; return <th key={id} className="th">{lang === 'th' ? m.career.title : m.career.titleEn}</th> })}</tr></thead>
            <tbody>
              <tr><td className="td muted">{tr('ความเข้ากันได้', 'Compatibility')}</td>{cmp.map(id => <td key={id} className="td"><MatchScoreRing value={recs.find(r => r.career.id === id)!.score} size={52} /></td>)}</tr>
              <tr><td className="td muted">{tr('ทักษะที่มีหลักฐาน', 'Evidence-backed')}</td>{cmp.map(id => <td key={id} className="td">{recs.find(r => r.career.id === id)!.matching.length}</td>)}</tr>
              <tr><td className="td muted">{tr('ทักษะที่ยังขาด', 'Missing')}</td>{cmp.map(id => <td key={id} className="td">{recs.find(r => r.career.id === id)!.missing.map(s => s.name).join(', ') || '—'}</td>)}</tr>
            </tbody></table>
          <p className="mt-2 text-[11px] text-slate-500">{tr('เป็นการเทียบความเข้ากันได้ของโปรไฟล์ ไม่ใช่ความน่าจะเป็นในการได้งาน', 'Compares profile compatibility only, not hiring probability.')}</p></div>)}
      {list.length === 0 ? <Empty title={tr('ไม่พบสายงาน', 'No careers found')} /> : <div className="grid gap-4 lg:grid-cols-2">{list.map(m => {
        const c = m.career; const isOpen = open === c.id
        return (
          <article key={c.id} className="card p-5">
            <div className="flex items-start justify-between gap-3"><div><Badge tone={c.origin === 'research' ? 'purple' : 'slate'}>{c.cat}{c.origin === 'research' ? ' · ' + tr('จากงานวิจัยที่อนุมัติ', 'from approved research') : ''}</Badge><h3 className="mt-2 text-lg font-semibold">{lang === 'th' ? c.title : c.titleEn}</h3><p className="text-xs text-slate-500">{lang === 'th' ? c.titleEn : c.title}</p></div>
              <div className="text-center"><MatchScoreRing value={m.score} size={72} label="compatibility" /><p className="mt-1 text-[10px] text-slate-500">{tr('ความเข้ากันได้', 'compatibility')}</p></div></div>
            <p className="muted mt-2">{c.desc}</p>
            <div className="mt-3 space-y-2 text-xs">
              <div><span className="text-slate-500">{tr('ทักษะที่เกี่ยวข้อง: ', 'Relevant skills: ')}</span>{c.required.map(k => <Badge key={k} className="mr-1" tone="slate">{sk(k)}</Badge>)}</div>
              <div><span className="text-slate-500">{tr('ตรงกับหลักฐานของคุณ: ', 'Matching (evidence): ')}</span>{m.matching.length ? m.matching.map(s => <Badge key={s.id} className="mr-1" tone="green">{s.name}</Badge>) : <span className="text-slate-400">—</span>}</div>
              <div><span className="text-slate-500">{tr('ต้องเพิ่มหลักฐาน/ยังไม่มี: ', 'Missing / unverified: ')}</span>{[...m.unverified.filter(s => c.required.includes(s.id)), ...m.missing].map(s => <Badge key={s.id} className="mr-1" tone={m.missing.includes(s) ? 'red' : 'amber'}>{s.name}</Badge>)}{!m.missing.length && !m.unverified.length && <span className="text-slate-400">—</span>}</div>
              <div><span className="text-slate-500">{tr('หลักฐานที่ใช้: ', 'Evidence used: ')}</span>{m.evidenceProjects.length ? m.evidenceProjects.slice(0, 3).map(p => <Badge key={p.id} className="mr-1" tone="blue">{p.title.slice(0, 26)}</Badge>) : <span className="text-slate-400">{tr('ยังไม่มีโปรเจกต์ที่เกี่ยวข้อง', 'no related projects yet')} ({projCount})</span>}</div>
              <div><span className="text-slate-500">{tr('ความสนใจของคุณ: ', 'Your interests: ')}</span>{m.interestHit ? <Badge tone="purple">{tr('ตรงกับ', 'matches')} {c.cat}</Badge> : <span className="text-slate-400">{tr('ยังไม่ตรงกับที่ระบุ', 'not matching your stated interests')}</span>}</div>
            </div>
            <p className="mt-3 rounded-lg bg-slate-50 p-2.5 text-sm dark:bg-slate-800/60"><b>{tr('เหตุผลที่แนะนำ: ', 'Why: ')}</b>{m.reason}</p>
            <button onClick={() => setOpen(isOpen ? null : c.id)} aria-expanded={isOpen} className="mt-3 flex items-center gap-1 text-sm font-medium text-brand">{tr('ดูที่มาของคะแนน', 'How this score was computed')}<ChevronDown size={14} className={isOpen ? 'rotate-180' : ''} /></button>
            {isOpen && <ul className="mt-2 space-y-2.5">{m.factors.map(f => <li key={f.key}><div className="mb-1 flex justify-between text-xs"><span>{f.label} <span className="text-slate-400">(น้ำหนัก {f.weight}%)</span></span><b>+{Math.round(f.weight * f.value)}</b></div><Progress value={f.value * 100} label={f.label} /><p className="mt-0.5 text-[11px] text-slate-500">{f.detail}</p></li>)}</ul>}
            <div className="mt-4 flex flex-wrap gap-2"><button className="btn-primary btn-sm" onClick={() => onGap(c)}><Target size={14} />Skill gap</button><button className="btn-outline btn-sm" aria-pressed={cmp.includes(c.id)} onClick={() => setCmp(x => x.includes(c.id) ? x.filter(i => i !== c.id) : x.length >= 3 ? x : [...x, c.id])}>{cmp.includes(c.id) ? tr('✓ เลือกเปรียบเทียบ', '✓ Comparing') : tr('เปรียบเทียบ', 'Compare')}</button></div>
          </article>) })}</div>}
    </div>
  )
}

function Internships({ initialQ }: { initialQ: string }) {
  const { db, update, tr, lang, toast } = useApp(); const me = useUser()
  const [q, setQ] = useState(initialQ); const [co, setCo] = useState(''); const [sk, setSk] = useState(''); const [loc, setLoc] = useState(''); const [src, setSrc] = useState(''); const [pos, setPos] = useState(''); const [open, setOpen] = useState<Opportunity | null>(null); const [hist, setHist] = useState<string | null>(null)
  const saved = new Set(db.saved.opps.filter(s => s.studentId === me.id).map(s => s.oppId))
  const opps = db.opps.filter(o => o.status === 'published' && (!co || o.companyId === co) && (!src || o.source === src) && (!sk || o.required.includes(sk) || o.preferred.includes(sk)) && (!loc || o.location === loc) && (!pos || o.kind === pos) && (!q || (o.title + o.desc + (db.companies.find(c => c.id === o.companyId)?.name ?? '')).toLowerCase().includes(q.toLowerCase())))
    .map(o => ({ o, m: matchOpportunity(db, me.id, o) })).sort((a, b) => b.m.pct - a.m.pct)
  const history = useMemo(() => { const g: Record<string, { companyId: string; position: string; n: number; years: Set<number>; techs: Set<string> }> = {}; db.hist.forEach(h => { const k = h.companyId + '|' + h.position; (g[k] ??= { companyId: h.companyId, position: h.position, n: 0, years: new Set(), techs: new Set() }); g[k].n++; g[k].years.add(h.year); h.techs.forEach(t => g[k].techs.add(t)) }); return Object.values(g).filter(x => (!co || x.companyId === co) && (!q || x.position.toLowerCase().includes(q.toLowerCase()))) }, [db.hist, co, q])
  const toggle = (id: string) => { update(d => { const i = d.saved.opps.findIndex(s => s.studentId === me.id && s.oppId === id); if (i >= 0) d.saved.opps.splice(i, 1); else d.saved.opps.push({ studentId: me.id, oppId: id }) }); toast(saved.has(id) ? tr('นำออกจากรายการที่บันทึก', 'Removed from saved') : tr('บันทึกตำแหน่งแล้ว', 'Saved'), 'info') }
  const locs = Array.from(new Set(db.opps.map(o => o.location)))
  return (
    <div>
      <Notice tone="amber" title={tr('ระวังการแยกประเภทข้อมูล', 'Know the data type')}>{tr('ข้อมูลฝึกงานย้อนหลังจะไม่ปรากฏเป็นตำแหน่งที่เปิดรับ ตำแหน่งด้านล่างเป็นข้อมูลสาธิต/พันธมิตรจำลอง ไม่ใช่ตำแหน่งว่างจริง', 'Historical internships never appear as current vacancies. Openings below are demo/mock partner data, not real vacancies.')}</Notice>
      <div className="my-4 flex flex-wrap gap-3"><SearchBox className="min-w-[14rem] flex-1" value={q} onChange={setQ} placeholder={tr('ค้นหาตำแหน่ง บริษัท…', 'Search position, company…')} />
        <div className="w-44"><Select aria-label="company" value={co} onChange={e => setCo(e.target.value)}><option value="">{tr('ทุกบริษัท', 'All companies')}</option>{db.companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></div>
        <div className="w-40"><Select aria-label="skill" value={sk} onChange={e => setSk(e.target.value)}><option value="">{tr('ทุกทักษะ', 'Any skill')}</option>{db.skills.filter(s => db.opps.some(o => o.required.includes(s.id) || o.preferred.includes(s.id))).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></div>
        <div className="w-36"><Select aria-label="location" value={loc} onChange={e => setLoc(e.target.value)}><option value="">{tr('ทุกที่', 'Any location')}</option>{locs.map(l => <option key={l}>{l}</option>)}</Select></div>
        <div className="w-36"><Select aria-label="type" value={pos} onChange={e => setPos(e.target.value)}><option value="">{tr('ทุกประเภท', 'Any type')}</option><option value="internship">{tr('ฝึกงาน', 'Internship')}</option><option value="job">{tr('งานประจำ', 'Job')}</option></Select></div>
        <div className="w-56"><Select aria-label="source" value={src} onChange={e => setSrc(e.target.value)}><option value="">{tr('ทุกแหล่งข้อมูล', 'Any source')}</option><option value="partner">{SRC.partner[0]}</option><option value="demo">{SRC.demo[0]}</option><option value="researched">{SRC.researched[0]}</option></Select></div></div>
      <h3 className="mb-2 flex items-center gap-2 font-semibold"><Briefcase size={16} />{tr('ตำแหน่งสาธิตที่เปิดรับ', 'Demonstration openings')} <span className="text-sm font-normal text-slate-500">({opps.length})</span></h3>
      {opps.length === 0 ? <Empty title={tr('ไม่พบตำแหน่ง', 'No openings match')} /> : <div className="grid gap-3 md:grid-cols-2">{opps.map(({ o, m }) => { const c = db.companies.find(x => x.id === o.companyId)!; const dl = daysLeft(o.deadline); return (
        <article key={o.id} className="card p-4"><div className="flex items-start justify-between gap-2"><div><Badge tone={SRC[o.source][1]}>{SRC[o.source][lang === 'th' ? 0 : 2]}</Badge><h4 className="mt-1.5 font-semibold">{o.title}</h4><p className="text-sm text-slate-500">{c.name}</p></div><button className="btn-ghost !p-2" aria-pressed={saved.has(o.id)} aria-label={tr('บันทึก', 'Save')} onClick={() => toggle(o.id)}>{saved.has(o.id) ? <BookmarkCheck className="text-brand" size={20} /> : <Bookmark size={20} />}</button></div>
          <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-500"><span className="flex items-center gap-1"><MapPin size={12} />{o.location} · {o.arrangement}</span><span>{o.kind === 'job' ? tr('งานประจำ', 'Job') : tr('ฝึกงาน', 'Internship')}</span><span className={dl < 7 ? 'text-amber-600' : ''}>{tr('ปิดรับ', 'Deadline')} {fmtDate(o.deadline, lang)}</span></div>
          <div className="mt-2 flex flex-wrap gap-1">{o.required.map(k => { const ok = evidenceCredit(studentSkillMap(db, me.id).get(k)) >= 0.7; return <Badge key={k} tone={ok ? 'green' : 'slate'}>{db.skills.find(s => s.id === k)?.name}</Badge> })}</div>
          <div className="mt-3 flex items-center justify-between"><span className="text-xs text-slate-500">{tr(`ตรงกับหลักฐานของคุณ ${m.hit.length}/${m.total} ทักษะ`, `${m.hit.length}/${m.total} required skills evidenced`)}</span><button className="btn-outline btn-sm" onClick={() => setOpen(o)}>{tr('ดูรายละเอียด', 'Details')}</button></div></article>) })}</div>}

      <h3 className="mb-2 mt-8 flex items-center gap-2 font-semibold"><History size={16} />{tr('ข้อมูลฝึกงานย้อนหลัง (ไม่ใช่ตำแหน่งเปิดรับ)', 'Historical internships (not openings)')}</h3>
      <p className="muted mb-3">{tr('สรุปจากบันทึกฝึกงานปีก่อน ๆ (ไม่ระบุตัวตนนักศึกษา) ใช้ประกอบการสำรวจบริษัทเท่านั้น', 'Aggregated from past anonymized internship records — for exploring companies only.')}</p>
      <div className="grid gap-3 md:grid-cols-3">{history.slice(0, 12).map(h => <button key={h.companyId + h.position} onClick={() => setHist(h.companyId)} className="card p-3 text-left hover:border-brand"><Badge tone="amber">{SRC.historical[lang === 'th' ? 0 : 2]}</Badge><p className="mt-1 text-sm font-semibold">{h.position}</p><p className="text-xs text-slate-500">{db.companies.find(c => c.id === h.companyId)?.name}</p><p className="mt-1 text-xs">{tr(`${h.n} บันทึก · ปี ${Array.from(h.years).sort().join(', ')}`, `${h.n} record(s) · ${Array.from(h.years).sort().join(', ')}`)}</p></button>)}</div>
      {open && <OppDrawer o={open} onClose={() => setOpen(null)} saved={saved.has(open.id)} toggle={() => toggle(open.id)} />}
      {hist && <CompanyDrawer c={db.companies.find(x => x.id === hist)!} onClose={() => setHist(null)} />}
    </div>
  )
}

function OppDrawer({ o, onClose, saved, toggle }: { o: Opportunity; onClose: () => void; saved: boolean; toggle: () => void }) {
  const { db, tr, lang } = useApp(); const me = useUser(); const c = db.companies.find(x => x.id === o.companyId)!; const map = studentSkillMap(db, me.id)
  const row = (ids: string[]) => ids.map(k => { const cr = evidenceCredit(map.get(k)); return <li key={k} className="flex items-center justify-between text-sm"><span>{db.skills.find(s => s.id === k)?.name}</span><Badge tone={cr >= 0.7 ? 'green' : cr > 0 ? 'amber' : 'slate'}>{cr >= 0.7 ? tr('มีหลักฐาน', 'evidenced') : cr > 0 ? tr('ยังไม่พอ', 'weak evidence') : tr('ยังไม่มี', 'none yet')}</Badge></li> })
  return (
    <Drawer open onClose={onClose} title={o.title} width="max-w-lg" footer={<><button className="btn-outline" onClick={toggle}>{saved ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}{saved ? tr('บันทึกแล้ว', 'Saved') : tr('บันทึก', 'Save')}</button></>}>
      <Badge tone={SRC[o.source][1]}>{SRC[o.source][lang === 'th' ? 0 : 2]}</Badge>
      <p className="mt-2 font-medium">{c.name} · <span className="text-slate-500">{c.industry}</span></p>
      <p className="text-sm text-slate-500">{o.location} · {o.arrangement} · {o.employment}</p>
      <p className="mt-3 text-sm">{o.desc}</p>
      <h3 className="mb-1 mt-4 text-sm font-semibold">{tr('ทักษะที่ต้องการ', 'Required skills')}</h3><ul className="space-y-1.5">{row(o.required)}</ul>
      {o.preferred.length > 0 && <><h3 className="mb-1 mt-4 text-sm font-semibold">{tr('ทักษะที่เป็นข้อได้เปรียบ', 'Preferred skills')}</h3><ul className="space-y-1.5">{row(o.preferred)}</ul></>}
      <p className="mt-4 text-sm"><b>{tr('คุณสมบัติ:', 'Eligibility:')}</b> {o.academic} · {tr('ปิดรับ', 'deadline')} {fmtDate(o.deadline, lang)}</p>
      <div className="mt-4"><Notice tone="amber">{tr('ตำแหน่งนี้เป็นข้อมูลสาธิต ลิงก์สมัครด้านล่างเป็นตัวอย่างและไม่ได้นำไปสู่การสมัครจริง', 'This is demonstration data. The link below is an example and does not lead to a real application.')}</Notice><p className="mt-2 break-all text-xs text-slate-500"><ExternalLink size={12} className="mr-1 inline" />{o.url}</p></div>
    </Drawer>
  )
}

function CompanyDrawer({ c, onClose }: { c: Company; onClose: () => void }) {
  const { db, update, tr, lang, toast } = useApp(); const me = useUser()
  const hist = db.hist.filter(h => h.companyId === c.id); const roles = Array.from(new Set(hist.map(h => h.position))); const years = Array.from(new Set(hist.map(h => h.year))).sort(); const techs = Array.from(new Set(hist.flatMap(h => h.techs)))
  const saved = db.saved.companies.some(s => s.studentId === me.id && s.companyId === c.id)
  return (
    <Drawer open onClose={onClose} title={c.name} width="max-w-lg" footer={<button className="btn-outline" onClick={() => { update(d => { const i = d.saved.companies.findIndex(s => s.studentId === me.id && s.companyId === c.id); if (i >= 0) d.saved.companies.splice(i, 1); else d.saved.companies.push({ studentId: me.id, companyId: c.id }) }); toast(saved ? tr('นำออกแล้ว', 'Removed') : tr('บันทึกบริษัทแล้ว', 'Company saved'), 'info') }}>{saved ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}{saved ? tr('บันทึกแล้ว', 'Saved') : tr('บันทึกบริษัท', 'Save company')}</button>}>
      <div className="flex flex-wrap gap-1.5">{c.sourceTypes.map(s => <Badge key={s} tone={s === 'partner' ? 'green' : s === 'historical' ? 'amber' : 'purple'}>{s === 'partner' ? tr('บริษัทพันธมิตร', 'Partner') : s === 'historical' ? tr('มีประวัติฝึกงาน', 'Historical') : tr('ค้นพบจากการวิจัย', 'Discovered')}</Badge>)}<Badge>{c.verification}</Badge></div>
      <p className="mt-3 text-sm">{c.description}</p>
      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">{([[tr('อุตสาหกรรม', 'Industry'), c.industry], [tr('ที่ตั้ง', 'Location'), c.location], [tr('เว็บไซต์ (ตัวอย่าง)', 'Website (example)'), c.website], [tr('จำนวนฝึกงานย้อนหลัง', 'Historical internships'), String(hist.length)], [tr('ช่วงปี', 'Years'), years.join(', ') || '—'], [tr('อัปเดตล่าสุด', 'Last updated'), fmtDate(c.updated, lang)]] as [string, string][]).map(([k, v]) => <div key={k}><dt className="text-xs text-slate-500">{k}</dt><dd className="break-all font-medium">{v}</dd></div>)}</dl>
      <h3 className="mb-1 mt-4 text-sm font-semibold">{tr('ตำแหน่งฝึกงานย้อนหลัง', 'Historical roles')}</h3><div className="flex flex-wrap gap-1.5">{roles.map(r => <Badge key={r} tone="amber">{r}</Badge>)}{!roles.length && <span className="muted">—</span>}</div>
      <h3 className="mb-1 mt-4 text-sm font-semibold">{tr('เทคโนโลยีที่พบในรายงาน', 'Technologies in reports')}</h3><div className="flex flex-wrap gap-1.5">{(techs.length ? techs : c.techs).map(t => <Badge key={t}>{t}</Badge>)}</div>
      <h3 className="mb-1 mt-4 text-sm font-semibold">{tr('ทักษะที่เกี่ยวข้อง', 'Relevant skills')}</h3><div className="flex flex-wrap gap-1.5">{c.skillIds.map(k => <Badge key={k} tone="indigo">{db.skills.find(s => s.id === k)?.name}</Badge>)}</div>
      <div className="mt-4"><Notice tone="amber">{tr(`แหล่งข้อมูล: ${c.source} — ข้อมูลฝึกงานย้อนหลังไม่ใช่ตำแหน่งที่เปิดรับในปัจจุบัน`, `Source: ${c.source} — historical data is not a current opening.`)}</Notice></div>
    </Drawer>
  )
}

function Companies({ initialQ }: { initialQ: string }) {
  const { db, tr } = useApp(); const [q, setQ] = useState(initialQ); const [ind, setInd] = useState(''); const [open, setOpen] = useState<Company | null>(null)
  const list = db.companies.filter(c => c.account === 'active' && (!ind || c.industry === ind) && (!q || (c.name + c.industry + c.roles.join(' ')).toLowerCase().includes(q.toLowerCase())))
  return (
    <div>
      <Notice tone="amber">{tr('บริษัททั้งหมดเป็นข้อมูลสมมติเพื่อการสาธิต', 'All companies are fictional demonstration data.')}</Notice>
      <div className="my-4 flex flex-wrap gap-3"><SearchBox className="min-w-[14rem] flex-1" value={q} onChange={setQ} placeholder={tr('ค้นหาบริษัท…', 'Search companies…')} /><div className="w-52"><Select aria-label="industry" value={ind} onChange={e => setInd(e.target.value)}><option value="">{tr('ทุกอุตสาหกรรม', 'All industries')}</option>{Array.from(new Set(db.companies.map(c => c.industry))).map(i => <option key={i}>{i}</option>)}</Select></div></div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{list.map(c => { const n = db.hist.filter(h => h.companyId === c.id).length; return (
        <button key={c.id} onClick={() => setOpen(c)} className="card p-4 text-left transition hover:border-brand"><div className="flex items-center gap-3"><span className="flex h-11 w-11 items-center justify-center rounded-xl font-bold text-white" style={{ background: `linear-gradient(135deg,hsl(${c.hue} 70% 50%),hsl(${c.hue + 40} 70% 40%))` }}>{c.name[0]}</span><div><p className="font-semibold">{c.name}</p><p className="text-xs text-slate-500">{c.industry} · {c.location}</p></div></div>
          <div className="mt-3 flex flex-wrap gap-1">{c.sourceTypes.map(s => <Badge key={s} tone={s === 'partner' ? 'green' : s === 'historical' ? 'amber' : 'purple'}>{s}</Badge>)}</div><p className="muted mt-2">{tr(`ฝึกงานย้อนหลัง ${n} รายการ · ${c.years}`, `${n} historical internships · ${c.years}`)}</p><div className="mt-2 flex flex-wrap gap-1">{c.techs.slice(0, 4).map(t => <Badge key={t}>{t}</Badge>)}</div></button>) })}</div>
      {open && <CompanyDrawer c={open} onClose={() => setOpen(null)} />}
      <span className="hidden"><Globe /></span>
    </div>
  )
}

const IDEAS: Record<string, string[]> = {
  dev: ['สร้างเว็บแอปขนาดเล็กที่มีทั้งหน้าบ้านและ API พร้อม README อธิบายบทบาทของคุณ', 'พัฒนาเครื่องมือเล็ก ๆ ที่แก้ปัญหาในชีวิตจริงและเผยแพร่บน GitHub'],
  db: ['ออกแบบฐานข้อมูลระบบจริงขนาดเล็ก พร้อม ER diagram และ Query ที่ใช้งานจริง'], net: ['ออกแบบและจำลองเครือข่ายสาขาองค์กรด้วย Packet Tracer พร้อมเอกสารการตั้งค่า'], cloud: ['ทำ CI/CD pipeline และ Dockerize แอปของคุณ แล้ว Deploy ผ่าน CampusCloud'],
  sec: ['ทำรายงานทดสอบช่องโหว่ในแล็บที่ได้รับอนุญาตและสรุปแนวทางป้องกัน'], ai: ['ทำโมเดลจำแนกข้อมูลชุดเล็กพร้อมประเมินผลและสรุปข้อจำกัด'], data: ['วิเคราะห์ข้อมูลเปิดและทำแดชบอร์ดสรุป 4 กราฟพร้อมข้อเสนอแนะ'], iot: ['สร้างต้นแบบเซนเซอร์ส่งข้อมูลผ่าน MQTT ไปยังแดชบอร์ด'], ux: ['ทำ UX case study: สัมภาษณ์ผู้ใช้ 5 คน, Wireframe, Prototype และทดสอบ'], biz: ['เขียนเอกสาร Requirement และ User stories ของระบบที่คุณคุ้นเคย'], soft: ['นำเสนอผลงานในกิจกรรมคณะหรือเขียนบล็อกสรุปโปรเจกต์'], lang: ['อ่านเอกสารเทคนิคภาษาอังกฤษและเขียนสรุป 1 หน้า'],
}
function useTarget(target: string, setTarget: (s: string) => void) {
  const { db } = useApp(); const me = useUser(); const recs = recommendCareers(db, me.id)
  const t = db.careers.find(c => c.id === target && c.status === 'active') ?? recs[0]?.career
  useEffect(() => { if (!target && t) setTarget(t.id) }, [target, t]) // eslint-disable-line
  return t
}
function Gap({ target, setTarget, onRoadmap }: { target: string; setTarget: (s: string) => void; onRoadmap: () => void }) {
  const { db, tr } = useApp(); const me = useUser(); const c = useTarget(target, setTarget)
  if (!c) return <Empty title={tr('ยังไม่มีสายงาน', 'No careers')} />
  const m = matchCareer(db, me.id, c); const map = studentSkillMap(db, me.id)
  const all = [...c.required, ...c.recommended].map(id => db.skills.find(s => s.id === id)).filter(Boolean) as typeof db.skills
  const supported = all.filter(s => evidenceCredit(map.get(s.id)) >= 0.7); const weak = all.filter(s => { const x = evidenceCredit(map.get(s.id)); return x > 0 && x < 0.7 }); const missing = all.filter(s => evidenceCredit(map.get(s.id)) === 0)
  const priority = [...missing.filter(s => c.required.includes(s.id)), ...weak.filter(s => c.required.includes(s.id)), ...missing.filter(s => !c.required.includes(s.id)), ...weak.filter(s => !c.required.includes(s.id))]
  const ideas = Array.from(new Set(priority.slice(0, 4).flatMap(s => (IDEAS[s.cat] ?? IDEAS.dev).slice(0, 1).map(i => `${i} — ${tr('ฝึก', 'practice')}: ${s.name}`))))
  const projCount = db.projects.filter(p => p.studentId === me.id && !p.archived && p.confirmedSkillIds.some(k => c.required.includes(k))).length
  return (
    <div className="space-y-5">
      <Card><div className="flex flex-wrap items-end gap-4"><div className="min-w-[16rem] flex-1"><Field label={tr('เลือกสายงานเป้าหมาย', 'Target career')}><Select value={c.id} onChange={e => setTarget(e.target.value)}>{db.careers.filter(x => x.status === 'active').map(x => <option key={x.id} value={x.id}>{x.titleEn} — {x.title}</option>)}</Select></Field></div><div className="text-center"><p className="text-3xl font-bold">{m.score}%</p><p className="text-xs text-slate-500">{tr('ความเข้ากันได้ปัจจุบัน', 'current compatibility')}</p></div><button className="btn-primary" onClick={onRoadmap}><MapIcon size={16} />{tr('ดู Roadmap', 'View roadmap')}</button></div></Card>
      <div className="grid gap-5 md:grid-cols-3">
        <Card title={<span className="text-ok">✓ {tr('ทักษะที่มีหลักฐานรองรับ', 'Supported skills')} ({supported.length})</span>}><div className="flex flex-wrap gap-1.5">{supported.map(s => <Badge key={s.id} tone="green">{s.name}</Badge>)}{!supported.length && <span className="muted">—</span>}</div></Card>
        <Card title={<span className="text-amber-600">◐ {tr('หลักฐานยังไม่เพียงพอ', 'Insufficient evidence')} ({weak.length})</span>}><div className="flex flex-wrap gap-1.5">{weak.map(s => <Badge key={s.id} tone="amber">{s.name}</Badge>)}{!weak.length && <span className="muted">—</span>}</div><p className="muted mt-2">{tr('มีการระบุเองแต่ยังไม่มีหลักฐานโครงงาน/ยืนยัน', 'Self-reported or thin evidence.')}</p></Card>
        <Card title={<span className="text-err">○ {tr('ยังไม่มีในพาสปอร์ต', 'Not in your passport')} ({missing.length})</span>}><div className="flex flex-wrap gap-1.5">{missing.map(s => <Badge key={s.id} tone="red">{s.name}</Badge>)}{!missing.length && <span className="muted">—</span>}</div><p className="muted mt-2">{tr('อาจมีความสามารถแต่ยังไม่ได้เพิ่มหลักฐาน', 'You may have it but have not added evidence yet.')}</p></Card>
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <Card title={tr('ลำดับความสำคัญในการเรียนรู้', 'Learning priorities')}>{priority.length ? <ol className="space-y-2 text-sm">{priority.map((s, i) => <li key={s.id} className="flex items-center gap-3"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand/10 text-xs font-bold text-brand">{i + 1}</span><span className="flex-1 font-medium">{s.name}</span><Badge tone={c.required.includes(s.id) ? 'red' : 'slate'}>{c.required.includes(s.id) ? tr('จำเป็น', 'required') : tr('แนะนำ', 'recommended')}</Badge></li>)}</ol> : <p className="muted">{tr('ครบตามที่สายงานนี้ต้องการแล้ว 🎉', 'You cover everything for this career 🎉')}</p>}</Card>
        <div className="space-y-5">
          <Card title={tr('โปรเจกต์ฝึกที่แนะนำ', 'Suggested practice projects')}><ul className="list-disc space-y-2 pl-5 text-sm">{ideas.length ? ideas.map(i => <li key={i}>{i}</li>) : <li>{tr('เพิ่มโปรเจกต์ขั้นสูงเพื่อเจาะลึกสายงานนี้', 'Add a deeper project in this area.')}</li>}</ul></Card>
          <Card title={tr('ไอเดียปรับปรุง Portfolio', 'Portfolio improvement ideas')}><ul className="list-disc space-y-2 pl-5 text-sm"><li>{projCount >= 2 ? tr(`มี ${projCount} โปรเจกต์ที่เกี่ยวข้องแล้ว — เลือก 1–2 ชิ้นเข้า Showcase`, `${projCount} related projects — showcase 1–2 of them`) : tr(`มี ${projCount} โปรเจกต์ที่เกี่ยวข้อง — ควรมีอย่างน้อย 2 ชิ้น`, `${projCount} related project(s) — aim for at least 2`)}</li><li>{tr('ยืนยันบทบาทและทักษะในโปรเจกต์ที่มีอยู่ เพื่อเปลี่ยนเป็นหลักฐาน', 'Confirm role and skills on existing projects to turn them into evidence')}</li><li>{tr('ขอให้อาจารย์ยืนยันทักษะที่สำคัญของสายงานนี้', 'Ask an instructor to verify a key skill')}</li></ul></Card>
        </div>
      </div>
    </div>
  )
}

function Roadmap({ target, setTarget }: { target: string; setTarget: (s: string) => void }) {
  const { db, update, tr } = useApp(); const me = useUser(); const c = useTarget(target, setTarget); const navigate = useNavigate()
  if (!c) return <Empty title={tr('ยังไม่มีสายงาน', 'No careers')} />
  const map = studentSkillMap(db, me.id); const done = new Set(me.roadmapDone ?? [])
  const req = c.required.map(id => db.skills.find(s => s.id === id)).filter(Boolean) as typeof db.skills
  const myProj = db.projects.filter(p => p.studentId === me.id && !p.archived)
  const stages: { key: string; th: string; en: string; items: { id: string; text: string; auto?: boolean }[] }[] = [
    { key: 'foundation', th: 'พื้นฐาน (Foundation)', en: 'Foundation', items: [{ id: 'f-git', text: tr('ใช้ Git/GitHub ได้คล่อง', 'Be comfortable with Git/GitHub'), auto: evidenceCredit(map.get('git')) >= 0.7 }, { id: 'f-en', text: tr('อ่านเอกสารเทคนิคภาษาอังกฤษได้', 'Read English technical docs') }, { id: 'f-cs', text: tr('ทบทวนพื้นฐานของกลุ่ม ' + c.cat, 'Review fundamentals of ' + c.cat) }] },
    { key: 'core', th: 'ทักษะหลัก (Core skills)', en: 'Core skills', items: req.map(s => ({ id: `c-${s.id}`, text: tr(`มีหลักฐานทักษะ ${s.name}`, `Have evidence for ${s.name}`), auto: evidenceCredit(map.get(s.id)) >= 0.7 })) },
    { key: 'applied', th: 'โปรเจกต์ประยุกต์ (Applied projects)', en: 'Applied projects', items: [{ id: 'a-1', text: tr('ทำโปรเจกต์ที่ใช้ทักษะหลักอย่างน้อย 2 ทักษะ', 'Build a project using at least 2 core skills'), auto: myProj.filter(p => p.confirmedSkillIds.filter(k => c.required.includes(k)).length >= 2).length >= 1 }, { id: 'a-2', text: tr('Deploy ผลงานให้ผู้อื่นทดลองใช้ (CampusCloud)', 'Deploy a project for others to try (CampusCloud)'), auto: db.deployments.some(d => d.studentId === me.id && d.status === 'ready') }, { id: 'a-3', text: tr('ทำโปรเจกต์ทีมและระบุส่วนที่ตนทำ', 'Complete a team project and state your part'), auto: myProj.some(p => p.type === 'team') }] },
    { key: 'portfolio', th: 'เตรียม Portfolio', en: 'Portfolio preparation', items: [{ id: 'p-1', text: tr('มีโปรเจกต์ที่เกี่ยวข้องอย่างน้อย 2 ชิ้น', 'At least 2 related projects'), auto: myProj.filter(p => p.categories.some(x => c.interestCats.includes(x))).length >= 2 }, { id: 'p-2', text: tr('เลือก Showcase อย่างน้อย 1 ชิ้น', 'Showcase at least 1 project'), auto: myProj.some(p => p.showcase) }, { id: 'p-3', text: tr('ขอให้อาจารย์ยืนยันทักษะอย่างน้อย 1 รายการ', 'Get one skill verified by an instructor'), auto: Array.from(map.values()).some(s => s.evidences.some(e => e.type === 'verified')) }] },
    { key: 'intern', th: 'เตรียมฝึกงาน', en: 'Internship preparation', items: [{ id: 'i-1', text: tr('อัปเดต Skill Passport ให้เป็นปัจจุบัน', 'Update your Skill Passport') }, { id: 'i-2', text: tr('ดูตำแหน่งฝึกงานที่เกี่ยวข้องและบันทึกไว้', 'Review and save relevant internships'), auto: db.saved.opps.some(s => s.studentId === me.id) }, { id: 'i-3', text: tr('ตัดสินใจเปิดให้บริษัทค้นพบโปรไฟล์ (ถ้าต้องการ)', 'Decide whether to allow company discovery'), auto: !!me.companyDiscovery }, { id: 'i-4', text: tr('เตรียมแนะนำตัวและอธิบายโปรเจกต์ 2 นาที', 'Prepare a 2-minute self-intro and project walkthrough') }] },
  ]
  const total = stages.reduce((a, s) => a + s.items.length, 0); const completed = stages.reduce((a, s) => a + s.items.filter(i => done.has(i.id)).length, 0)
  const toggle = (id: string) => update(d => { const u = d.users.find(x => x.id === me.id)!; const set = new Set(u.roadmapDone ?? []); set.has(id) ? set.delete(id) : set.add(id); u.roadmapDone = Array.from(set) })
  return (
    <div className="space-y-5">
      <Card><div className="flex flex-wrap items-end gap-4"><div className="min-w-[16rem] flex-1"><Field label={tr('Roadmap สำหรับ', 'Roadmap for')}><Select value={c.id} onChange={e => setTarget(e.target.value)}>{db.careers.filter(x => x.status === 'active').map(x => <option key={x.id} value={x.id}>{x.titleEn}</option>)}</Select></Field></div><div className="min-w-[12rem] flex-1"><div className="mb-1 flex justify-between text-sm"><span>{tr('ความคืบหน้า (ที่คุณติ๊ก)', 'Progress (your checks)')}</span><b>{completed}/{total}</b></div><Progress value={(completed / total) * 100} tone="green" label="roadmap" /></div></div>
        <p className="muted mt-3">{tr('ติ๊กเองได้ทุกข้อ — ข้อที่มี ✓อัตโนมัติ หมายถึงระบบพบหลักฐานตรงกับข้อนั้นแล้ว แต่คุณเป็นคนตัดสินว่าเสร็จหรือไม่ ความคืบหน้าถูกบันทึกในเครื่อง', 'Check items yourself — "auto" means matching evidence was found, but you decide. Progress is saved locally.')}</p></Card>
      <ol className="space-y-4">{stages.map((s, i) => { const n = s.items.filter(x => done.has(x.id)).length; return (
        <li key={s.key} className="card p-5"><div className="mb-3 flex items-center justify-between"><h3 className="flex items-center gap-2 font-semibold"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand text-sm text-white">{i + 1}</span>{tr(s.th, s.en)}</h3><span className="text-xs text-slate-500">{n}/{s.items.length}</span></div>
          <ul className="space-y-2">{s.items.map(it => <li key={it.id} className="flex items-center justify-between gap-2"><Check checked={done.has(it.id)} onChange={() => toggle(it.id)} label={it.text} />{it.auto && <Badge tone="teal" className="shrink-0"><CheckCircle2 size={11} />auto</Badge>}</li>)}</ul></li>) })}</ol>
      <button className="btn-outline" onClick={() => navigate('/app/skills')}>{tr('ไปที่ Skill Passport', 'Open Skill Passport')}</button><span className="hidden"><Help>x</Help></span>
    </div>
  )
}

function Saved() {
  const { db, update, tr, lang, toast } = useApp(); const me = useUser()
  const opps = db.saved.opps.filter(s => s.studentId === me.id).map(s => db.opps.find(o => o.id === s.oppId)).filter(Boolean) as Opportunity[]
  const cos = db.saved.companies.filter(s => s.studentId === me.id).map(s => db.companies.find(c => c.id === s.companyId)).filter(Boolean) as Company[]
  const [open, setOpen] = useState<Opportunity | null>(null)
  if (!opps.length && !cos.length) return <Empty title={tr('ยังไม่มีรายการที่บันทึก', 'Nothing saved yet')} desc={tr('กดไอคอนบุ๊กมาร์กที่ตำแหน่งหรือบริษัทเพื่อบันทึก', 'Use the bookmark icon on openings or companies.')} />
  return (
    <div className="space-y-6">
      {opps.length > 0 && <Card title={tr('ตำแหน่งที่บันทึก', 'Saved opportunities')}><ul className="divide-y divide-slate-100 dark:divide-slate-800">{opps.map(o => <li key={o.id} className="flex items-center justify-between gap-3 py-3"><button className="text-left" onClick={() => setOpen(o)}><p className="font-medium">{o.title}</p><p className="text-xs text-slate-500">{db.companies.find(c => c.id === o.companyId)?.name} · {SRC[o.source][lang === 'th' ? 0 : 2]}{o.status !== 'published' && ' · ' + tr('ไม่เปิดรับแล้ว', 'no longer open')}</p></button><button className="btn-ghost btn-sm" onClick={() => { update(d => { d.saved.opps = d.saved.opps.filter(s => !(s.studentId === me.id && s.oppId === o.id)) }); toast(tr('นำออกแล้ว', 'Removed'), 'info') }}>{tr('นำออก', 'Remove')}</button></li>)}</ul></Card>}
      {cos.length > 0 && <Card title={tr('บริษัทที่บันทึก', 'Saved companies')}><ul className="divide-y divide-slate-100 dark:divide-slate-800">{cos.map(c => <li key={c.id} className="flex items-center justify-between py-3"><span><b>{c.name}</b> <span className="text-xs text-slate-500">{c.industry}</span></span><button className="btn-ghost btn-sm" onClick={() => update(d => { d.saved.companies = d.saved.companies.filter(s => !(s.studentId === me.id && s.companyId === c.id)) })}>{tr('นำออก', 'Remove')}</button></li>)}</ul></Card>}
      {open && <OppDrawer o={open} onClose={() => setOpen(null)} saved toggle={() => { update(d => { d.saved.opps = d.saved.opps.filter(s => !(s.studentId === me.id && s.oppId === open.id)) }); setOpen(null) }} />}
    </div>
  )
}


/** Contextual coach suggestions + fictional alumni examples, derived deterministically from the student's current data */
function CoachHints({ recs }: { recs: ReturnType<typeof recommendCareers> }) {
  const { db, tr, lang } = useApp(); const top = recs[0]; if (!top) return null
  const need = [...top.missing, ...top.unverified].slice(0, 3)
  const alumni = [0, 1].map(i => { const names = ['คุณเอ (สมมติ)', 'คุณบี (สมมติ)']; const en = ['Alumnus A (fictional)', 'Alumnus B (fictional)']; return { n: lang === 'th' ? names[i] : en[i], path: top.career.required.slice(0, 3 + i).map(k => db.skills.find(s => s.id === k)?.name).filter(Boolean).join(' → '), yr: 2 + i } })
  return (
    <div className="mb-4 grid gap-4 lg:grid-cols-2">
      <div className="card p-4"><p className="mb-2 flex items-center gap-2 text-sm font-semibold"><Bot size={16} className="text-violet2" />{tr('AI Coach แนะนำตอนนี้ (จำลอง)', 'AI Coach suggests now (simulated)')}</p>
        <ul className="space-y-1.5 text-sm"><li>{tr('สายงานเด่นของคุณตอนนี้:', 'Your top match now:')} <b>{lang === 'th' ? top.career.title : top.career.titleEn}</b></li>
          {need.map(s => <li key={s.id}><Link className="text-brand hover:underline" to={`/app/skills?q=${encodeURIComponent(s.name)}`}>{tr(`เพิ่มหลักฐานทักษะ ${s.name}`, `Add evidence for ${s.name}`)}</Link></li>)}{need.length === 0 && <li className="text-ok">{tr('หลักฐานครบสำหรับทักษะที่จำเป็น', 'Evidence covers the required skills')}</li>}</ul>
        <p className="mt-2 text-[11px] text-slate-500">{tr('คำแนะนำคำนวณจากข้อมูลปัจจุบันของคุณ และเปลี่ยนเมื่อคุณเพิ่มหลักฐาน', 'Computed from your current data; updates when you add evidence.')}</p></div>
      <div className="card p-4"><p className="mb-2 text-sm font-semibold">{tr('ตัวอย่างเส้นทางศิษย์เก่า (ข้อมูลสมมติ)', 'Alumni path examples (fictional data)')}</p>
        <ul className="space-y-2 text-sm">{alumni.map(a => <li key={a.n}><b>{a.n}</b> — {a.path} · {tr(`ใช้เวลา ~${a.yr} ปี`, `~${a.yr} years`)}</li>)}</ul>
        <p className="mt-2 text-[11px] text-slate-500">{tr('ไม่ใช่บุคคลจริง และไม่ใช่การรับประกันผลลัพธ์', 'Not real people and not a guarantee of outcomes.')}</p></div>
    </div>
  )
}
