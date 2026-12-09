import { useMemo, useState } from 'react'
import {ArrowLeft, ArrowRight, Check as CheckIcon, FileUp, Globe, Rocket, BookOpen, FileSpreadsheet, Trophy, Briefcase, PenLine, Sparkles, Trash2, Info, Link2} from 'lucide-react'
import { Github } from '../../components/icons'
import { useApp, useUser } from '../../lib/store'
import { Badge, Check, ChipSelect, Field, FileInput, Modal, Notice, Radio, SearchSelect, Select, Stepper, TagInput, TextArea, TextInput } from '../../components/ui'
import { PROJECT_CATEGORIES, VISIBILITIES } from '../../lib/catalog'
import { suggestSkills } from '../../lib/engine'
import { attachSkillEvidence, blankProject, pushNotif } from '../../lib/actions'
import { fmtBytes, isGithubUrl, isUrl, toInputDate, fromInputDate } from '../../lib/util'
import type { Project, SourceKind, Visibility } from '../../lib/types'

export const SOURCE_LABEL: Record<SourceKind, [string, string]> = {
  deployment: ['CampusCloud Deployment', 'CampusCloud Deployment'], assignment: ['งานใน CampusCloud', 'CampusCloud Assignment'], teams: ['ข้อมูลนำเข้าจาก Teams', 'Imported Teams record'], github: ['GitHub Repository', 'GitHub Repository'],
  external: ['เว็บไซต์ภายนอก', 'External website'], manual: ['เพิ่มด้วยตนเอง', 'Manual'], competition: ['การแข่งขัน', 'Competition'], internship: ['โปรเจกต์ฝึกงาน', 'Internship'],
}
const SRC_ICON: Record<SourceKind, React.ReactElement> = { deployment: <Rocket size={20} />, assignment: <BookOpen size={20} />, teams: <FileSpreadsheet size={20} />, github: <Github size={20} />, external: <Globe size={20} />, manual: <PenLine size={20} />, competition: <Trophy size={20} />, internship: <Briefcase size={20} /> }

export function PortfolioWizard({ initial, editing, onClose }: { initial?: Partial<Project>; editing?: Project; onClose: () => void }) {
  const { db, update, tr, lang, toast } = useApp(); const me = useUser()
  const base = editing ?? initial
  const [step, setStep] = useState(editing || initial?.source ? 1 : 0)
  const [f, setF] = useState<Project>(() => ({ ...blankProject(me.id), ...(base ?? {}), visibility: (editing?.visibility ?? 'private') as Visibility } as Project))
  const [skills, setSkills] = useState<string[]>(editing?.confirmedSkillIds ?? [])
  const [confirm, setConfirm] = useState(!!editing && editing.confirmedSkillIds.length > 0)
  const [err, setErr] = useState<Record<string, string>>({})
  const myCourses = db.courses.filter(c => c.studentIds.includes(me.id)); const myDeps = db.deployments.filter(d => d.studentId === me.id)
  const mates = db.users.filter(u => u.role === 'student' && u.id !== me.id && u.account === 'active').slice(0, 14)
  const sugg = useMemo(() => {
    const s = suggestSkills(db, f.tech, f.title + ' ' + f.desc)
    ;(f.skillIds ?? []).forEach(id => { const sk = db.skills.find(x => x.id === id); if (sk && !s.some(x => x.skill.id === id)) s.push({ skill: sk, reason: tr('ผูกกับงาน/โปรเจกต์นี้', 'Linked to this work') }) })
    return s
  }, [db, f.tech, f.title, f.desc, f.skillIds, tr])
  const set = <K extends keyof Project>(k: K, v: Project[K]) => setF(p => ({ ...p, [k]: v }))
  const steps = [tr('เลือกแหล่งที่มา', 'Source'), tr('รายละเอียด', 'Details'), tr('หลักฐาน', 'Evidence'), tr('ทักษะ (AI จำลอง)', 'Skills (sim. AI)'), tr('ยืนยัน', 'Confirm')]

  const validate = (s: number) => {
    const e: Record<string, string> = {}
    if (s === 1) {
      if (f.title.trim().length < 3) e.title = tr('ชื่อโปรเจกต์อย่างน้อย 3 ตัวอักษร', 'Title needs ≥3 chars')
      else if (db.projects.some(p => p.studentId === me.id && p.id !== f.id && !p.archived && p.title.trim().toLowerCase() === f.title.trim().toLowerCase())) e.title = tr('มีโปรเจกต์ชื่อนี้แล้วใน Portfolio ของคุณ', 'A project with this title already exists')
      if (!f.categories.length) e.categories = tr('เลือกอย่างน้อย 1 หมวด', 'Pick at least one category')
      if (f.github && !isGithubUrl(f.github)) e.github = tr('รูปแบบ GitHub URL ไม่ถูกต้อง', 'Invalid GitHub URL')
      if (f.website && !isUrl(f.website)) e.website = tr('URL ไม่ถูกต้อง', 'Invalid URL')
      if (f.start && f.end && +new Date(f.end) < +new Date(f.start)) e.end = tr('วันที่เสร็จต้องไม่ก่อนวันเริ่ม', 'End date must be after start')
      if (!f.role.trim()) e.role = tr('ระบุบทบาทของคุณ', 'Role is required')
    }
    if (s === 2 && f.video && !isUrl(f.video)) e.video = tr('URL วิดีโอไม่ถูกต้อง', 'Invalid video URL')
    if (s === 3 && skills.length && (!confirm || f.contribution.trim().length < 10)) e.contribution = tr('เพื่อบันทึกทักษะ ให้อธิบายส่วนที่คุณทำ (≥10 ตัวอักษร) และกดยืนยัน', 'To record skills, describe your contribution (≥10 chars) and confirm')
    setErr(e); return !Object.keys(e).length
  }
  const next = () => { if (validate(step)) setStep(step + 1) }
  const save = () => {
    if (!validate(1) || !validate(3)) { setStep(1); return }
    update(d => {
      const p: Project = { ...f, title: f.title.trim(), skillIds: Array.from(new Set([...(f.skillIds ?? []), ...skills])) }
      const i = d.projects.findIndex(x => x.id === p.id)
      if (i >= 0) d.projects[i] = p; else d.projects.unshift(p)
      attachSkillEvidence(d, me.id, p.id, confirm ? skills : [])
      if (p.deploymentId) { const dp = d.deployments.find(x => x.id === p.deploymentId); if (dp) dp.projectId = p.id }
      pushNotif(d, me.id, { type: 'portfolio', title: 'อัปเดต Portfolio', body: `${editing ? 'แก้ไข' : 'เพิ่ม'} "${p.title}" (${VISIBILITIES.find(v => v.id === p.visibility)?.th})`, link: '/app/portfolio' })
    })
    toast(editing ? tr('บันทึกการแก้ไขแล้ว', 'Changes saved') : tr('เพิ่มโปรเจกต์ใน Portfolio แล้ว — Skill Passport และสายงานแนะนำอัปเดตแล้ว', 'Project added — Skill Passport & career matches updated')); onClose()
  }
  const pickSource = (s: SourceKind) => { setF(p => ({ ...p, source: s })); setStep(1) }
  const toggleSkill = (id: string, v: boolean) => setSkills(s => (v ? [...s, id] : s.filter(x => x !== id)))
  const years = [2564, 2565, 2566, 2567, 2568, 2569]

  return (
    <Modal open onClose={onClose} size="xl" title={editing ? tr('แก้ไขโปรเจกต์', 'Edit project') : tr('เพิ่มโปรเจกต์ใน Portfolio', 'Add project to Portfolio')}
      footer={<><button className="btn-ghost" onClick={onClose}>{tr('ยกเลิก', 'Cancel')}</button>{step > (editing ? 1 : 0) && <button className="btn-outline" onClick={() => setStep(step - 1)}><ArrowLeft size={16} />{tr('ย้อนกลับ', 'Back')}</button>}{step > 0 && step < 4 && <button className="btn-primary" onClick={next}>{tr('ถัดไป', 'Next')}<ArrowRight size={16} /></button>}{step === 4 && <button className="btn-grad" onClick={save}><CheckIcon size={16} />{tr('ยืนยันและบันทึก', 'Confirm & save')}</button>}</>}>
      <Stepper current={step} steps={steps} />
      {step === 0 && (
        <div>
          <p className="muted mb-3">{tr('Portfolio รองรับหลายแหล่ง — ไม่ต้อง Deploy เว็บเดิมซ้ำ', 'Portfolio accepts many sources — no need to redeploy existing sites.')}</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{(Object.keys(SOURCE_LABEL) as SourceKind[]).map(s => <button key={s} onClick={() => pickSource(s)} className="card flex flex-col items-start gap-2 p-4 text-left transition hover:border-brand hover:shadow-pop"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand/10 text-brand">{SRC_ICON[s]}</span><span className="text-sm font-semibold">{SOURCE_LABEL[s][lang === 'th' ? 0 : 1]}</span></button>)}</div>
        </div>)}
      {step === 1 && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2 flex items-center gap-2 text-sm"><Badge tone="blue">{SOURCE_LABEL[f.source][lang === 'th' ? 0 : 1]}</Badge></div>
          <Field label={tr('ชื่อโปรเจกต์', 'Project title')} required error={err.title} className="md:col-span-2"><TextInput value={f.title} onChange={e => set('title', e.target.value)} /></Field>
          <Field label={tr('คำอธิบาย', 'Description')} className="md:col-span-2"><TextArea value={f.desc} onChange={e => set('desc', e.target.value)} /></Field>
          <Field label={tr('หมวดหมู่ (เลือกได้หลายหมวด)', 'Categories (multiple)')} required error={err.categories} className="md:col-span-2"><ChipSelect options={PROJECT_CATEGORIES.map(c => ({ id: c, label: c }))} value={f.categories} onChange={v => set('categories', v)} /></Field>
          <Field label={tr('ปีการศึกษา', 'Academic year')}><Select value={f.year} onChange={e => set('year', +e.target.value)}>{years.map(y => <option key={y}>{y}</option>)}</Select></Field>
          <Field label={tr('ภาคเรียน', 'Semester')}><Select value={f.semester} onChange={e => set('semester', +e.target.value)}><option value={1}>1</option><option value={2}>2</option><option value={3}>{tr('ฤดูร้อน', 'Summer')}</option></Select></Field>
          <Field label={tr('รายวิชาที่เกี่ยวข้อง', 'Related course')}><SearchSelect value={f.courseId ?? ''} onChange={v => set('courseId', v || undefined)} options={[{ id: '', label: tr('— ไม่ระบุ —', '— none —') }, ...myCourses.map(c => ({ id: c.id, label: `${c.code} ${c.name}` }))]} /></Field>
          <Field label={tr('สถานะโปรเจกต์', 'Status')}><Select value={f.status} onChange={e => set('status', e.target.value as Project['status'])}><option value="completed">{tr('เสร็จสมบูรณ์', 'Completed')}</option><option value="in-progress">{tr('กำลังดำเนินการ', 'In progress')}</option></Select></Field>
          <Field label={tr('วันที่เริ่ม', 'Start date')}><TextInput type="date" value={toInputDate(f.start)} onChange={e => set('start', e.target.value ? new Date(e.target.value).toISOString() : '')} /></Field>
          <Field label={tr('วันที่เสร็จ', 'Completion date')} error={err.end}><TextInput type="date" value={toInputDate(f.end)} onChange={e => set('end', e.target.value ? new Date(e.target.value).toISOString() : '')} /></Field>
          <Field label={tr('ประเภทโปรเจกต์', 'Project type')}><Select value={f.type} onChange={e => set('type', e.target.value as Project['type'])}><option value="individual">{tr('รายบุคคล', 'Individual')}</option><option value="team">{tr('ทีม', 'Team')}</option></Select></Field>
          <Field label={tr('CampusCloud Deployment', 'CampusCloud deployment')}><Select value={f.deploymentId ?? ''} onChange={e => set('deploymentId', e.target.value || undefined)}><option value="">{tr('— ไม่เชื่อม —', '— none —')}</option>{myDeps.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</Select></Field>
          <Field label="GitHub URL" error={err.github}><TextInput value={f.github} onChange={e => set('github', e.target.value)} placeholder="https://github.com/user/repo" /></Field>
          <Field label={tr('URL เว็บไซต์ภายนอก', 'External website URL')} error={err.website}><TextInput value={f.website} onChange={e => set('website', e.target.value)} placeholder="https://" /></Field>
          <Field label={tr('ภาพหน้าจอโปรเจกต์', 'Project screenshot')} hint={tr('ภาพ ≤300 KB เก็บในเบราว์เซอร์เท่านั้น', 'Images ≤300 KB are kept in this browser only')} className="md:col-span-2"><div className="flex items-center gap-3"><FileInput accept="image/*" onFiles={fs => fs[0]?.dataUrl && set('screenshot', fs[0].dataUrl)} />{f.screenshot && <><img src={f.screenshot} alt="" className="h-12 w-20 rounded-lg border object-cover" /><button className="btn-ghost btn-sm" onClick={() => set('screenshot', undefined)}><Trash2 size={14} /></button></>}</div></Field>
          <Field label={tr('เทคโนโลยีที่ใช้', 'Technologies')} className="md:col-span-2"><TagInput value={f.tech} onChange={v => set('tech', v)} suggestions={db.skills.map(s => s.name)} /></Field>
          <Field label={tr('บทบาทของฉัน', 'My role')} required error={err.role}><TextInput value={f.role} onChange={e => set('role', e.target.value)} placeholder="Frontend Developer" /></Field>
          <Field label={tr('รางวัล/ความสำเร็จ', 'Achievement / award')}><TextInput value={f.award} onChange={e => set('award', e.target.value)} /></Field>
          {f.type === 'team' && <Field label={tr('สมาชิกทีม', 'Team members')} className="md:col-span-2"><ChipSelect options={mates.map(m => ({ id: m.id, label: m.name }))} value={f.team} onChange={v => set('team', v)} /></Field>}
          <Field label={tr('ระดับการมองเห็น', 'Visibility')} hint={tr('ค่าเริ่มต้นคือ Private', 'Default is Private')} className="md:col-span-2"><Radio name="vis" value={f.visibility} onChange={v => set('visibility', v as Visibility)} options={VISIBILITIES.map(v => ({ id: v.id, label: lang === 'th' ? v.th : v.en, desc: v.desc }))} /></Field>
        </div>)}
      {step === 2 && (
        <div className="space-y-4">
          <Notice tone="blue">{tr('เพิ่มหลักฐานสนับสนุนผลงาน — ไฟล์เก็บเฉพาะในเบราว์เซอร์นี้ (ไม่ใช่คลาวด์ถาวร)', 'Add supporting evidence — files stay in this browser only (no permanent cloud storage).')}</Notice>
          <Field label={tr('ไฟล์สนับสนุน', 'Supporting files')}><FileInput multiple onFiles={fs => set('files', [...f.files, ...fs.map(x => ({ name: x.name, size: x.size }))])} />
            {f.files.length > 0 && <ul className="mt-2 space-y-1">{f.files.map((x, i) => <li key={i} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-1.5 text-sm dark:bg-slate-800"><span className="flex items-center gap-2"><FileUp size={14} />{x.name}<span className="text-xs text-slate-400">{fmtBytes(x.size)}</span></span><button aria-label="remove" onClick={() => set('files', f.files.filter((_, j) => j !== i))}><Trash2 size={14} /></button></li>)}</ul>}</Field>
          <Field label={tr('URL วิดีโอสาธิต', 'Demo video URL')} error={err.video}><TextInput value={f.video} onChange={e => set('video', e.target.value)} placeholder="https://" /></Field>
          <Field label={tr('บันทึกหลักฐานเพิ่มเติม (หนึ่งบรรทัดต่อหนึ่งรายการ)', 'Evidence notes (one per line)')}><TextArea rows={4} value={f.evidenceNotes.join('\n')} onChange={e => set('evidenceNotes', e.target.value.split('\n'))} placeholder={tr('เช่น: ผู้ใช้ทดลอง 12 คน, ได้รับคะแนน 18/20 จากอาจารย์', 'e.g. 12 test users, scored 18/20')} /></Field>
          <div className="flex flex-wrap gap-2 text-xs text-slate-500">{f.github && <Badge><Github size={11} />GitHub</Badge>}{f.website && <Badge><Globe size={11} />Website</Badge>}{f.deploymentId && <Badge><Rocket size={11} />Deployment</Badge>}{f.screenshot && <Badge>Screenshot</Badge>}<Link2 className="hidden" /></div>
        </div>)}
      {step === 3 && (
        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <p className="mb-2 flex items-center gap-2 text-sm font-semibold"><Sparkles size={16} className="text-violet2" />{tr('ข้อเสนอทักษะ (AI จำลอง — ในเครื่องเท่านั้น)', 'Skill suggestions (simulated AI — local only)')}</p>
            <Notice tone="purple">{tr('AI ไม่รับรองทักษะให้คุณ — ข้อเสนอเหล่านี้มาจากเทคโนโลยีที่ตรวจพบ คุณต้องเลือกเฉพาะทักษะที่คุณทำจริงและยืนยันบทบาทตนเอง', 'AI never certifies you. These come from detected tech; select only what you did and confirm your role.')}</Notice>
            <ul className="mt-3 space-y-2">{sugg.length === 0 && <li className="muted">{tr('ไม่พบข้อเสนอ — เพิ่มเทคโนโลยีในขั้นตอนก่อนหน้า หรือเพิ่มทักษะเองด้านล่าง', 'No suggestions — add technologies or add a skill manually below.')}</li>}
              {sugg.map(s => <li key={s.skill.id} className="rounded-xl border border-slate-200 p-2.5 dark:border-slate-700"><Check checked={skills.includes(s.skill.id)} onChange={v => toggleSkill(s.skill.id, v)} label={<span><b>{s.skill.name}</b><span className="block text-xs text-slate-500">{s.reason}</span></span>} /></li>)}
              {skills.filter(id => !sugg.some(s => s.skill.id === id)).map(id => <li key={id} className="rounded-xl border border-slate-200 p-2.5 dark:border-slate-700"><Check checked onChange={() => toggleSkill(id, false)} label={<b>{db.skills.find(x => x.id === id)?.name} <span className="text-xs font-normal text-slate-500">({tr('เพิ่มเอง', 'manual')})</span></b>} /></li>)}</ul>
            <div className="mt-3"><Field label={tr('เพิ่มทักษะจากแคตตาล็อก', 'Add a skill from catalog')}><SearchSelect value="" onChange={v => v && !skills.includes(v) && toggleSkill(v, true)} placeholder={tr('ค้นหาทักษะ…', 'Search skills…')} options={db.skills.filter(s => s.active).map(s => ({ id: s.id, label: s.name, sub: db.skillCats.find(c => c.id === s.cat)?.name }))} /></Field></div>
          </div>
          <div className="space-y-3">
            <Field label={tr('ส่วนที่ฉันทำจริง (Individual contribution)', 'My individual contribution')} error={err.contribution} hint={f.type === 'team' ? tr('งานทีม: ระบุเฉพาะส่วนของคุณ เพื่อแยกหลักฐานรายบุคคล', 'Team project: describe only your part to keep evidence individual.') : undefined}><TextArea rows={5} value={f.contribution} onChange={e => set('contribution', e.target.value)} /></Field>
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50"><Check checked={confirm} onChange={setConfirm} label={tr('ฉันยืนยันว่าข้อมูลบทบาทและทักษะข้างต้นเป็นความจริง', 'I confirm the role and skills above are accurate')} /></div>
            <p className="text-xs text-slate-500"><Info size={12} className="mr-1 inline" />{tr('ทักษะที่ยืนยันจะกลายเป็น "Project Evidence" ใน Skill Passport — ระดับทักษะคำนวณจากเกณฑ์หลักฐาน ไม่ใช่คะแนนละเอียด', 'Confirmed skills become "Project Evidence" in your Skill Passport; levels follow evidence criteria, not precise scores.')}</p>
          </div>
        </div>)}
      {step === 4 && (
        <div className="grid gap-5 md:grid-cols-2">
          <dl className="space-y-3 text-sm">{([[tr('ชื่อ', 'Title'), f.title], [tr('แหล่งที่มา', 'Source'), SOURCE_LABEL[f.source][lang === 'th' ? 0 : 1]], [tr('หมวดหมู่', 'Categories'), f.categories.join(', ')], [tr('ปี/ภาคเรียน', 'Year/Sem'), `${f.year}/${f.semester}`], [tr('บทบาท', 'Role'), f.role], [tr('เทคโนโลยี', 'Tech'), f.tech.join(', ') || '—'], [tr('ไฟล์/หลักฐาน', 'Evidence'), `${f.files.length} files · ${f.evidenceNotes.filter(Boolean).length} notes${f.video ? ' · video' : ''}`]] as [string, string][]).map(([k, v]) => <div key={k}><dt className="text-xs text-slate-500">{k}</dt><dd className="font-medium">{v}</dd></div>)}</dl>
          <div className="space-y-3">
            <div><p className="mb-1 text-xs text-slate-500">{tr('ทักษะที่จะบันทึกเป็นหลักฐาน', 'Skills to record as evidence')}</p><div className="flex flex-wrap gap-1.5">{confirm && skills.length ? skills.map(id => <Badge key={id} tone="indigo">{db.skills.find(s => s.id === id)?.name}</Badge>) : <span className="muted">{tr('ไม่มี (ไม่ได้ยืนยันทักษะ)', 'None (not confirmed)')}</span>}</div></div>
            <div><p className="mb-1 text-xs text-slate-500">{tr('การมองเห็น', 'Visibility')}</p><Badge tone={f.visibility === 'private' ? 'slate' : 'amber'}>{VISIBILITIES.find(v => v.id === f.visibility)?.[lang === 'th' ? 'th' : 'en']}</Badge></div>
            {f.visibility !== 'private' && <Notice tone="amber">{tr('โปรเจกต์นี้จะถูกมองเห็นโดยกลุ่มที่เลือก — ตรวจสอบว่าไม่มีข้อมูลส่วนตัวในไฟล์หลักฐาน', 'This project will be visible to the selected audience — make sure evidence contains no private data.')}</Notice>}
          </div>
        </div>)}
    </Modal>
  )
}
export { fromInputDate }
