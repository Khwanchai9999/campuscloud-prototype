import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { BadgeCheck, CheckCircle2, ClipboardCheck, Download, ExternalLink, RotateCcw, XCircle } from 'lucide-react'
import { useApp, useUser } from '../../lib/store'
import { Avatar, Badge, Card, Check, Drawer, Empty, Field, Notice, Pagination, SearchBox, Select, StatusBadge, Tabs, TextArea, TextInput, Thumb, usePaged } from '../../components/ui'
import { download, fmtDate, fmtDateTime, toCSV, uid } from '../../lib/util'
import { pushNotif } from '../../lib/actions'
import type { Submission } from '../../lib/types'
import { Columns, Donut, Masthead, Panel } from '../../components/viz'

export default function Assessment() {
  const { db, update, tr, lang, toast } = useApp(); const me = useUser(); const [sp, setSp] = useSearchParams()
  const tab = sp.get('tab') ?? 'subs'; const [q, setQ] = useState(''); const [st, setSt] = useState(''); const [course, setCourse] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const setTab = (t: string) => setSp(t === 'subs' ? {} : { tab: t }, { replace: true })
  useEffect(() => { const id = sp.get('sub'); if (!id) return; setOpen(id); const n = new URLSearchParams(sp); n.delete('sub'); setSp(n, { replace: true }) }, [sp]) // eslint-disable-line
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
  const all = db.submissions.filter(x => asg.some(a => a.id === x.assignmentId) && !['draft', 'not_submitted'].includes(x.status))
  const pcts = all.filter(x => x.status === 'graded' && x.score !== undefined).map(x => (x.score! / asg.find(a => a.id === x.assignmentId)!.max) * 100)
  const bands: [string, number, number][] = [['<50', 0, 50], ['50–59', 50, 60], ['60–69', 60, 70], ['70–79', 70, 80], ['80+', 80, 1000]]
  const oldest = all.filter(x => x.status === 'submitted' || x.status === 'late').sort((a, b) => +new Date(a.submittedAt ?? 0) - +new Date(b.submittedAt ?? 0)).slice(0, 4)
  return (
    <div>
      <Masthead icon={<ClipboardCheck size={20} />} accent="#D97706" title={tr('ศูนย์ประเมินผล', 'Assessment center')} desc={tr('ให้คะแนนด้วยเกณฑ์ ให้ฟีดแบ็ก และยืนยันทักษะ — การยืนยันทักษะเป็นการตัดสินของอาจารย์ ไม่ใช่ระบบ', 'Score by criteria, give feedback and verify skills — verification is the instructor’s judgment, never the system’s.')} actions={<button className="btn-outline" onClick={exportCsv}><Download size={16} />{tr('ส่งออกคะแนน CSV', 'Export grades CSV')}</button>} />
      <div className="mb-4 grid gap-4 lg:grid-cols-3">
        <Panel title={tr('สถานะงานที่ได้รับ', 'Received work')}><Donut label="submission status" items={[{ label: tr('รอตรวจ', 'Waiting'), value: all.filter(x => x.status === 'submitted' || x.status === 'late').length, color: '#D97706' }, { label: tr('ตรวจแล้ว', 'Graded'), value: all.filter(x => x.status === 'graded').length, color: '#16A34A' }, { label: tr('ส่งกลับ', 'Returned'), value: all.filter(x => x.status === 'returned').length, color: '#DB2777' }]} /></Panel>
        <Panel title={tr('การกระจายคะแนน (% ของคะแนนเต็ม)', 'Score distribution (% of max)')}><Columns label="score distribution" items={bands.map(([l, lo, hi]) => ({ label: l, value: pcts.filter(p => p >= lo && p < hi).length }))} /></Panel>
        <Panel title={tr('รอนานที่สุด', 'Waiting longest')}>{oldest.length === 0 ? <p className="muted">{tr('ไม่มีงานค้างตรวจ', 'Nothing waiting.')}</p> : <ul className="space-y-1.5">{oldest.map(x => <li key={x.id}><button className="flex w-full justify-between gap-2 rounded-lg px-1.5 py-1 text-left text-sm hover:bg-violet-50 dark:hover:bg-white/5" onClick={() => setOpen(x.id)}><span className="truncate">{db.users.find(u => u.id === x.studentId)?.name}</span><span className="shrink-0 text-xs text-amber-700 dark:text-amber-300">{Math.max(0, Math.floor((Date.now() - +new Date(x.submittedAt ?? Date.now())) / 864e5))} {tr('วัน', 'd')}</span></button></li>)}</ul>}</Panel>
      </div>
      <Tabs value={tab} onChange={setTab} tabs={[{ id: 'subs', label: tr('งานที่ส่ง', 'Submissions'), count: subs.filter(s => s.status === 'submitted' || s.status === 'late').length }, { id: 'verify', label: tr('คำขอยืนยันทักษะ', 'Skill verification'), count: pending.length }, { id: 'portfolio', label: tr('ตรวจ Portfolio นักศึกษา', 'Portfolio review') }]} />
      {tab === 'subs' && <>
        <div className="mb-4 flex flex-wrap gap-3"><SearchBox className="min-w-[14rem] flex-1" value={q} onChange={setQ} placeholder={tr('ค้นหานักศึกษา/งาน…', 'Search…')} />
          <div className="w-56"><Select aria-label="course" value={course} onChange={e => setCourse(e.target.value)}><option value="">{tr('ทุกรายวิชา', 'All courses')}</option>{courses.map(c => <option key={c.id} value={c.id}>{c.code}</option>)}</Select></div>
          <div className="w-44"><Select aria-label="status" value={st} onChange={e => setSt(e.target.value)}><option value="">{tr('ทุกสถานะ', 'All')}</option>{['submitted', 'late', 'graded', 'returned'].map(s => <option key={s} value={s}>{s}</option>)}</Select></div></div>
        {subs.length === 0 ? <Empty title={tr('ไม่มีงานที่ส่ง', 'No submissions')} /> : <Card pad={false}><ul className="divide-y divide-slate-100 dark:divide-slate-800">{pg.slice.map(s => { const a = asg.find(x => x.id === s.assignmentId)!; const u = db.users.find(x => x.id === s.studentId)!; return (
          <li key={s.id}><button className="flex w-full flex-wrap items-center justify-between gap-3 p-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40" onClick={() => setOpen(s.id)}><span><b>{u.name}</b> <span className="text-sm text-slate-500">— {a.title}</span><span className="block text-xs text-slate-400">{s.submittedAt ? fmtDateTime(s.submittedAt, lang) : ''} · v{s.version}{s.imported && ' · imported'}</span><span className="mt-1 flex flex-wrap gap-1">{s.deploymentId && <Badge tone="purple">Deployment</Badge>}{s.githubUrl && <Badge tone="indigo">GitHub</Badge>}{s.externalUrl && <Badge tone="cyan">Website</Badge>}{s.files.length > 0 && <Badge>{s.files.length} {tr('ไฟล์', 'file(s)')}</Badge>}{s.text && <Badge tone="teal">{tr('ข้อความ', 'Text')}</Badge>}</span></span><span className="flex items-center gap-3">{s.score !== undefined && <b>{s.score}/{a.max}</b>}<StatusBadge s={s.status} /></span></button></li>) })}</ul><div className="px-4 pb-3"><Pagination {...pg} /></div></Card>}
      </>}
      {tab === 'verify' && <Verify list={vr} decide={decide} />}
      {tab === 'portfolio' && <PortfolioReview ids={Array.from(new Set(courses.flatMap(c => c.studentIds)))} />}
      {open && <Grade id={open} onClose={() => setOpen(null)} />}
    </div>
  )
}

function Verify({ list, decide }: { list: ReturnType<typeof useApp>['db']['verifyRequests']; decide: (id: string, ok: boolean, note: string) => void }) {
  const { db, tr, toast, lang } = useApp(); const [notes, setNotes] = useState<Record<string, string>>({}); const [sel, setSel] = useState<string | null>(null)
  if (!list.length) return <Empty title={tr('ไม่มีคำขอ', 'No requests')} />
  const sorted = [...list].sort((a, b) => Number(b.status === 'pending') - Number(a.status === 'pending'))
  const v = sorted.find(x => x.id === sel) ?? sorted[0]
  const u = db.users.find(x => x.id === v.studentId)!; const sk = db.skills.find(x => x.id === v.skillId)!; const p = db.projects.find(x => x.id === v.projectId)
  const hist = db.studentSkills.find(s => s.studentId === v.studentId && s.skillId === v.skillId)?.evidences ?? []
  const shared = p && p.visibility !== 'private'
  return (
    <div className="space-y-3"><Notice tone="blue">{tr('ตรวจหลักฐานโปรเจกต์ก่อนยืนยัน เมื่อยืนยัน ระบบจะบันทึกหลักฐานชนิด "Verified" ให้กับนักศึกษา', 'Check the project evidence first. Verifying adds "Verified" evidence to the student.')}</Notice>
      <div className="grid gap-4 lg:grid-cols-[19rem_1fr]">
        <ul className="space-y-2" aria-label={tr('คิวคำขอ', 'Request queue')}>{sorted.map(x => <li key={x.id}><button aria-pressed={x.id === v.id} onClick={() => setSel(x.id)} className={`card w-full p-3 text-left ${x.id === v.id ? 'ring-2 ring-violet-500' : ''}`}><span className="flex items-center justify-between gap-2"><b className="truncate text-sm">{db.users.find(s => s.id === x.studentId)?.name}</b><StatusBadge s={x.status} /></span><span className="text-xs text-slate-500">{db.skills.find(s => s.id === x.skillId)?.name} · {fmtDate(x.date, lang)}</span></button></li>)}</ul>
        <Card><div className="flex flex-wrap items-center justify-between gap-2"><p className="font-semibold">{u.name} → <Badge tone="indigo">{sk.name}</Badge></p><StatusBadge s={v.status} /></div>
          <h3 className="mb-2 mt-4 text-sm font-semibold">{tr('ตัวอย่างหลักฐาน', 'Evidence preview')}</h3>
          {p ? <div className="grid gap-3 sm:grid-cols-[12rem_1fr]"><Thumb hue={p.hue} src={p.screenshot} label={p.title} className="h-28 w-full rounded-xl" /><div><p className="font-medium">{p.title}</p><p className="muted">{p.desc.slice(0, 200)}</p><div className="mt-1 flex flex-wrap gap-1">{p.tech.slice(0, 6).map(t => <Badge key={t}>{t}</Badge>)}</div>{p.role && <p className="mt-1 text-xs text-slate-500">{tr('บทบาท', 'Role')}: {p.role}</p>}{shared && p.github && <p className="mt-1 break-all text-xs text-slate-500">{p.github}</p>}</div></div> : <p className="muted">{tr('ไม่ได้ระบุโปรเจกต์', 'No project linked')}</p>}
          <h3 className="mb-1 mt-4 text-sm font-semibold">{tr('ประวัติหลักฐานของทักษะนี้', 'Evidence history for this skill')}</h3>
          {hist.length ? <ol className="space-y-1 border-l-2 border-violet-300 pl-3 text-sm dark:border-violet-700">{hist.map(e => <li key={e.id}><Badge tone={e.type === 'verified' ? 'green' : 'slate'}>{e.type}</Badge> <span>{e.note}</span> <span className="text-xs text-slate-500">· {fmtDate(e.date, lang)}</span></li>)}</ol> : <p className="muted">{tr('ยังไม่มีหลักฐานก่อนหน้า', 'No earlier evidence.')}</p>}
          {v.status === 'pending' ? <div className="mt-4 flex flex-wrap items-end gap-2"><div className="min-w-[14rem] flex-1"><TextInput aria-label="note" placeholder={tr('หมายเหตุ/เหตุผล', 'Note / reason')} value={notes[v.id] ?? ''} onChange={e => setNotes({ ...notes, [v.id]: e.target.value })} /></div><button className="btn-primary btn-sm" onClick={() => { decide(v.id, true, notes[v.id] ?? ''); setSel(v.id); toast(tr('ยืนยันทักษะแล้ว', 'Skill verified')) }}><CheckCircle2 size={14} />{tr('ยืนยัน', 'Verify')}</button><button className="btn-outline btn-sm" onClick={() => { decide(v.id, false, notes[v.id] ?? ''); setSel(v.id); toast(tr('ปฏิเสธแล้ว', 'Declined'), 'info') }}><XCircle size={14} />{tr('ปฏิเสธ', 'Decline')}</button></div> : v.note && <p className="muted mt-3">{v.note}</p>}</Card>
      </div></div>
  )
}

const INSTRUCTOR_VISIBLE = ['instructor', 'department', 'public', 'companies']
function PortfolioReview({ ids }: { ids: string[] }) {
  const { db, tr, lang } = useApp(); const [sid, setSid] = useState(ids[0] ?? ''); const [open, setOpen] = useState<string | null>(null); const [q, setQ] = useState('')
  if (!ids.length) return <Empty title={tr('ยังไม่มีนักศึกษาในรายวิชา', 'No students in your courses')} />
  const live = (id: string) => db.projects.filter(p => p.studentId === id && !p.archived)
  const shared = (id: string) => live(id).filter(p => INSTRUCTOR_VISIBLE.includes(p.visibility))
  const list = ids.map(i => db.users.find(u => u.id === i)!).filter(u => u && (!q || (u.name + u.nameEn + (u.sid ?? '')).toLowerCase().includes(q.toLowerCase()))).sort((a, b) => shared(b.id).length - shared(a.id).length)
  const projects = shared(sid); const hidden = live(sid).length - projects.length; const p = db.projects.find(x => x.id === open)
  return (
    <div className="grid gap-4 lg:grid-cols-[17rem_1fr]">
      <div><SearchBox className="mb-2" value={q} onChange={setQ} placeholder={tr('ค้นหานักศึกษา…', 'Search students…')} /><ul className="max-h-[32rem] space-y-1 overflow-auto">{list.map(u => <li key={u.id}><button aria-pressed={u.id === sid} onClick={() => setSid(u.id)} className={`flex w-full items-center gap-2 rounded-xl p-2 text-left text-sm ${u.id === sid ? 'bg-violet-100 dark:bg-white/10' : 'hover:bg-violet-50 dark:hover:bg-white/5'}`}><Avatar name={u.name} hue={u.hue} size={30} /><span className="min-w-0 flex-1 truncate">{u.name}</span><Badge tone="purple">{shared(u.id).length}</Badge></button></li>)}</ul></div>
      <div>
        <p className="muted mb-3">{tr('แสดงเฉพาะโปรเจกต์ที่นักศึกษาเปิดให้อาจารย์ดู — โปรเจกต์ Private ซ่อนไว้', 'Only projects shared with instructors or wider — Private stays hidden.')}{hidden > 0 && <b> {tr(`(ซ่อนอยู่ ${hidden})`, `(${hidden} hidden)`)}</b>}</p>
        {projects.length === 0 ? <Empty title={tr('ไม่มีโปรเจกต์ที่เปิดให้ดู', 'No visible projects')} /> : <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{projects.map(x => <li key={x.id}><button onClick={() => setOpen(x.id)} className="card block w-full overflow-hidden text-left"><Thumb hue={x.hue} src={x.screenshot} label={x.title} className="h-28 w-full" /><span className="block p-3"><b className="block truncate">{x.title}</b><span className="text-xs text-slate-500">{x.year}/{x.semester} · {x.visibility}</span></span></button></li>)}</ul>}
      </div>
      <Drawer open={!!p} onClose={() => setOpen(null)} title={p?.title ?? ''}>{p && <div className="space-y-3 text-sm"><Thumb hue={p.hue} src={p.screenshot} label={p.title} className="h-40 w-full rounded-xl" /><p>{p.desc}</p><div className="flex flex-wrap gap-1">{p.tech.map(t => <Badge key={t}>{t}</Badge>)}</div>{p.role && <p>{tr('บทบาท', 'Role')}: {p.role}</p>}{p.contribution && <p>{p.contribution}</p>}{p.github && <p className="break-all text-slate-500">{p.github}</p>}<p className="text-xs text-slate-500">{tr('อัปเดต', 'Created')} {fmtDate(p.createdAt, lang)}</p></div>}</Drawer>
    </div>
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
