import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { BadgeCheck, CheckCircle2, ClipboardCheck, Download, ExternalLink, RotateCcw, XCircle } from 'lucide-react'
import { useApp, useUser } from '../../lib/store'
import { Badge, Card, Check, Drawer, Empty, Field, Notice, PageHeader, Pagination, SearchBox, Select, StatusBadge, Tabs, TextArea, TextInput, usePaged } from '../../components/ui'
import { download, fmtDateTime, toCSV, uid } from '../../lib/util'
import { pushNotif } from '../../lib/actions'
import type { Submission } from '../../lib/types'

export default function Assessment() {
  const { db, update, tr, lang, toast } = useApp(); const me = useUser(); const [sp, setSp] = useSearchParams()
  const [tab, setTab] = useState(sp.get('tab') ?? 'subs'); const [q, setQ] = useState(''); const [st, setSt] = useState(''); const [course, setCourse] = useState('')
  const [open, setOpen] = useState<string | null>(sp.get('sub'))
  useEffect(() => { const n = new URLSearchParams(sp); n.delete('sub'); if (tab === 'subs') n.delete('tab'); else n.set('tab', tab); if (n.toString() !== sp.toString()) setSp(n, { replace: true }) }, [tab]) // eslint-disable-line
  const courses = db.courses.filter(c => c.instructorId === me.id)
  const asg = db.assignments.filter(a => courses.some(c => c.id === a.courseId))
  const subs = db.submissions.filter(s => asg.some(a => a.id === s.assignmentId) && s.status !== 'not_submitted' && s.status !== 'draft')
    .filter(s => (!st || s.status === st) && (!course || asg.find(a => a.id === s.assignmentId)?.courseId === course) && (!q || ((db.users.find(u => u.id === s.studentId)?.name ?? '') + (asg.find(a => a.id === s.assignmentId)?.title ?? '')).toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => +new Date(b.submittedAt ?? 0) - +new Date(a.submittedAt ?? 0))
  const pg = usePaged(subs, 8)
  const vr = db.verifyRequests.filter(v => v.instructorId === me.id || !v.instructorId)
  const pending = vr.filter(v => v.status === 'pending')
  const decide = (id: string, ok: boolean, note: string) => update(d => {
    const v = d.verifyRequests.find(x => x.id === id)!; v.status = ok ? 'verified' : 'declined'; v.instructorId = me.id; v.note = note
    const sk = d.studentSkills.find(s => s.studentId === v.studentId && s.skillId === v.skillId)
    if (ok) { if (sk) sk.evidences.push({ id: uid('ev'), type: 'verified', projectId: v.projectId, note: note || 'Verified by instructor', by: me.id, date: new Date().toISOString(), confirmed: true }) }
    pushNotif(d, v.studentId, { type: 'skill', title: ok ? 'ทักษะได้รับการยืนยัน' : 'คำขอยืนยันทักษะถูกปฏิเสธ', body: `${d.skills.find(s => s.id === v.skillId)?.name}${note ? ' — ' + note : ''}`, link: '/app/skills' })
  })
  const exportCsv = () => { download('grades.csv', toCSV([['student id', 'name', 'assignment', 'status', 'score', 'max', 'feedback'], ...subs.map(s => { const a = asg.find(x => x.id === s.assignmentId)!; const u = db.users.find(x => x.id === s.studentId)!; return [u.sid ?? '', u.name, a.title, s.status, s.score ?? '', a.max, s.feedback ?? ''] })]), 'text/csv'); toast(tr('ส่งออกแล้ว', 'Exported')) }
  return (
    <div>
      <PageHeader icon={<ClipboardCheck size={20} />} title={tr('ศูนย์ประเมินผล', 'Assessment center')} desc={tr('ให้คะแนนด้วยเกณฑ์ ให้ฟีดแบ็ก และยืนยันทักษะ — การยืนยันทักษะเป็นการตัดสินของอาจารย์ ไม่ใช่ระบบ', 'Score by criteria, give feedback and verify skills — verification is the instructor’s judgment, never the system’s.')} actions={<button className="btn-outline" onClick={exportCsv}><Download size={16} />{tr('ส่งออกคะแนน CSV', 'Export grades CSV')}</button>} />
      <Tabs value={tab} onChange={setTab} tabs={[{ id: 'subs', label: tr('งานที่ส่ง', 'Submissions'), count: subs.filter(s => s.status === 'submitted' || s.status === 'late').length }, { id: 'verify', label: tr('คำขอยืนยันทักษะ', 'Skill verification'), count: pending.length }]} />
      {tab === 'subs' && <>
        <div className="mb-4 flex flex-wrap gap-3"><SearchBox className="min-w-[14rem] flex-1" value={q} onChange={setQ} placeholder={tr('ค้นหานักศึกษา/งาน…', 'Search…')} />
          <div className="w-56"><Select aria-label="course" value={course} onChange={e => setCourse(e.target.value)}><option value="">{tr('ทุกรายวิชา', 'All courses')}</option>{courses.map(c => <option key={c.id} value={c.id}>{c.code}</option>)}</Select></div>
          <div className="w-44"><Select aria-label="status" value={st} onChange={e => setSt(e.target.value)}><option value="">{tr('ทุกสถานะ', 'All')}</option>{['submitted', 'late', 'graded', 'returned'].map(s => <option key={s} value={s}>{s}</option>)}</Select></div></div>
        {subs.length === 0 ? <Empty title={tr('ไม่มีงานที่ส่ง', 'No submissions')} /> : <Card pad={false}><ul className="divide-y divide-slate-100 dark:divide-slate-800">{pg.slice.map(s => { const a = asg.find(x => x.id === s.assignmentId)!; const u = db.users.find(x => x.id === s.studentId)!; return (
          <li key={s.id}><button className="flex w-full flex-wrap items-center justify-between gap-3 p-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40" onClick={() => setOpen(s.id)}><span><b>{u.name}</b> <span className="text-sm text-slate-500">— {a.title}</span><span className="block text-xs text-slate-400">{s.submittedAt ? fmtDateTime(s.submittedAt, lang) : ''} · v{s.version}{s.imported && ' · imported'}</span></span><span className="flex items-center gap-3">{s.score !== undefined && <b>{s.score}/{a.max}</b>}<StatusBadge s={s.status} /></span></button></li>) })}</ul><div className="px-4 pb-3"><Pagination {...pg} /></div></Card>}
      </>}
      {tab === 'verify' && <Verify list={vr} decide={decide} />}
      {open && <Grade id={open} onClose={() => setOpen(null)} />}
    </div>
  )
}

function Verify({ list, decide }: { list: ReturnType<typeof useApp>['db']['verifyRequests']; decide: (id: string, ok: boolean, note: string) => void }) {
  const { db, tr, toast } = useApp(); const [notes, setNotes] = useState<Record<string, string>>({})
  if (!list.length) return <Empty title={tr('ไม่มีคำขอ', 'No requests')} />
  return (
    <div className="space-y-3"><Notice tone="blue">{tr('ตรวจหลักฐานโปรเจกต์ก่อนยืนยัน เมื่อยืนยัน ระบบจะบันทึกหลักฐานชนิด "Verified" ให้กับนักศึกษา', 'Check the project evidence first. Verifying adds "Verified" evidence to the student.')}</Notice>
      {list.map(v => { const u = db.users.find(x => x.id === v.studentId)!; const sk = db.skills.find(x => x.id === v.skillId)!; const p = db.projects.find(x => x.id === v.projectId); return (
        <Card key={v.id}><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-semibold">{u.name} → <Badge tone="indigo">{sk.name}</Badge></p><p className="text-sm text-slate-500">{p ? `${tr('โปรเจกต์', 'Project')}: ${p.title}` : tr('ไม่ได้ระบุโปรเจกต์', 'No project linked')}</p>{p && <p className="muted mt-1">{p.desc.slice(0, 140)}</p>}</div><StatusBadge s={v.status} /></div>
          {v.status === 'pending' ? <div className="mt-3 flex flex-wrap items-end gap-2"><div className="min-w-[14rem] flex-1"><TextInput aria-label="note" placeholder={tr('หมายเหตุ/เหตุผล', 'Note / reason')} value={notes[v.id] ?? ''} onChange={e => setNotes({ ...notes, [v.id]: e.target.value })} /></div><button className="btn-primary btn-sm" onClick={() => { decide(v.id, true, notes[v.id] ?? ''); toast(tr('ยืนยันทักษะแล้ว', 'Skill verified')) }}><CheckCircle2 size={14} />{tr('ยืนยัน', 'Verify')}</button><button className="btn-outline btn-sm" onClick={() => { decide(v.id, false, notes[v.id] ?? ''); toast(tr('ปฏิเสธแล้ว', 'Declined'), 'info') }}><XCircle size={14} />{tr('ปฏิเสธ', 'Decline')}</button></div> : v.note && <p className="muted mt-2">{v.note}</p>}</Card>) })}</div>
  )
}

function Grade({ id, onClose }: { id: string; onClose: () => void }) {
  const { db, update, tr, toast, lang } = useApp(); const me = useUser()
  const s = db.submissions.find(x => x.id === id); const a = db.assignments.find(x => x.id === s?.assignmentId); const u = db.users.find(x => x.id === s?.studentId)
  const [cs, setCs] = useState<Record<string, number>>(s?.criteriaScores ?? {}); const [fb, setFb] = useState(s?.feedback ?? ''); const [checks, setChecks] = useState<Record<string, boolean>>(Object.fromEntries((s?.skillChecks ?? []).map(c => [c.skillId, c.verified]))); const [err, setErr] = useState('')
  const dep = db.deployments.find(d => d.id === s?.deploymentId)
  const total = useMemo(() => a ? Math.round(a.criteria.reduce((t, c) => t + ((cs[c.name] ?? 0) / 100) * c.weight, 0) * a.max / 100) : 0, [cs, a])
  if (!s || !a || !u) return null
  const save = (mode: 'grade' | 'return') => {
    if (mode === 'grade' && a.criteria.some(c => cs[c.name] === undefined)) { setErr(tr('กรอกคะแนนให้ครบทุกเกณฑ์ (0–100 ต่อเกณฑ์)', 'Score every criterion (0–100 each)')); return }
    if (a.criteria.some(c => (cs[c.name] ?? 0) < 0 || (cs[c.name] ?? 0) > 100)) { setErr(tr('คะแนนต่อเกณฑ์ต้องอยู่ระหว่าง 0–100', 'Each criterion is 0–100')); return }
    if (mode === 'return' && fb.trim().length < 5) { setErr(tr('ใส่ฟีดแบ็กเพื่อขอให้แก้ไข', 'Add feedback to request revision')); return }
    setErr('')
    update(d => {
      const x = d.submissions.find(y => y.id === s.id)!; x.feedback = fb; x.criteriaScores = cs
      if (mode === 'grade') { x.status = 'graded'; x.score = total; x.gradedAt = new Date().toISOString() } else x.status = 'returned'
      x.skillChecks = a.skillIds.map(k => ({ skillId: k, verified: !!checks[k] }))
      if (mode === 'grade') {
        a.skillIds.filter(k => checks[k]).forEach(k => {
          let sk = d.studentSkills.find(z => z.studentId === s.studentId && z.skillId === k)
          if (!sk) { sk = { id: uid('ss'), studentId: s.studentId, skillId: k, evidences: [], addedAt: new Date().toISOString(), contribution: '' }; d.studentSkills.push(sk) }
          if (!sk.evidences.some(e => e.type === 'assessment' && e.note.includes(a.title))) sk.evidences.push({ id: uid('ev'), type: 'assessment', note: `Assessed in "${a.title}"`, by: me.id, date: new Date().toISOString(), confirmed: true })
        })
      }
      pushNotif(d, s.studentId, { type: 'assignment', title: mode === 'grade' ? 'ได้รับคะแนนแล้ว' : 'ขอให้แก้ไขงาน', body: `${a.title}${mode === 'grade' ? ` — ${total}/${a.max}` : ''}`, link: '/app/assignments' })
    })
    toast(mode === 'grade' ? tr('บันทึกคะแนนแล้ว', 'Graded') : tr('ส่งกลับให้แก้ไขแล้ว', 'Returned for revision')); onClose()
  }
  return (
    <Drawer open onClose={onClose} width="max-w-2xl" title={`${u.name} — ${a.title}`} footer={<><button className="btn-outline" onClick={() => save('return')}><RotateCcw size={15} />{tr('ขอให้แก้ไข', 'Request revision')}</button><button className="btn-primary" onClick={() => save('grade')}><BadgeCheck size={15} />{tr('บันทึกคะแนน', 'Save grade')}</button></>}>
      <div className="flex flex-wrap items-center gap-2"><StatusBadge s={s.status} />{s.late && <Badge tone="amber">{tr('ส่งล่าช้า', 'late')}</Badge>}{s.imported && <Badge tone="purple">{tr('นำเข้า', 'imported')}</Badge>}<span className="text-xs text-slate-500">v{s.version}</span></div>
      <section className="mt-4 space-y-1.5 rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800/50"><p className="font-medium">{tr('งานที่ส่ง', 'Submission')}</p>
        {s.githubUrl && <p className="break-all"><ExternalLink size={12} className="mr-1 inline" />{s.githubUrl}</p>}{dep && <p>Deployment: {dep.name} ({dep.status}) — {dep.subdomain}.apps.it.example.edu <span className="text-xs text-slate-400">({tr('โดเมนสมมติ', 'fictional')})</span></p>}{s.externalUrl && <p className="break-all">{s.externalUrl}</p>}{s.text && <p className="whitespace-pre-line">{s.text}</p>}{s.files.map(f => <p key={f.name}>📎 {f.name} ({Math.round(f.size / 1024)} KB)</p>)}{s.role && <p>{tr('บทบาท', 'Role')}: {s.role}</p>}{s.notes && <p className="text-slate-500">{s.notes}</p>}</section>
      <h3 className="mb-2 mt-5 text-sm font-semibold">{tr('คะแนนตามเกณฑ์ (0–100 ต่อเกณฑ์)', 'Criteria scores (0–100 each)')}</h3>
      <div className="space-y-2">{a.criteria.map(c => <div key={c.name} className="flex items-center gap-3"><span className="flex-1 text-sm">{c.name} <span className="text-xs text-slate-400">({c.weight}%)</span></span><TextInput aria-label={c.name} className="!w-24" type="number" min={0} max={100} value={cs[c.name] ?? ''} onChange={e => setCs({ ...cs, [c.name]: e.target.value === '' ? (undefined as unknown as number) : +e.target.value })} /></div>)}</div>
      <p className="mt-3 text-right text-lg font-bold">{tr('รวม', 'Total')}: {total}/{a.max}</p>
      <Field label={tr('ฟีดแบ็ก', 'Feedback')} className="mt-3"><TextArea value={fb} onChange={e => setFb(e.target.value)} /></Field>
      {a.skillIds.length > 0 && <><h3 className="mb-1 mt-5 text-sm font-semibold">{tr('ยืนยันทักษะจากงานนี้', 'Verify skills from this work')}</h3><p className="muted mb-2">{tr('ติ๊กเฉพาะทักษะที่คุณเห็นหลักฐานจากงานนี้ — จะบันทึกเป็นหลักฐานประเมินให้นักศึกษา', 'Tick only skills you saw evidenced — saved as assessment evidence.')}</p><div className="space-y-1.5">{a.skillIds.map(k => <Check key={k} checked={!!checks[k]} onChange={v => setChecks({ ...checks, [k]: v })} label={db.skills.find(x => x.id === k)?.name ?? k} />)}</div></>}
      {err && <p role="alert" className="mt-3 text-sm text-err">{err}</p>}
      <span className="hidden">{lang}</span>
    </Drawer>
  )
}
