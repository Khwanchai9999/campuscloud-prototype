import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { BookOpen, CalendarDays, ChevronLeft, ChevronRight, FileUp, FolderPlus, GraduationCap, Info, Paperclip, Save, Send, Trash2 } from 'lucide-react'
import { useApp, useUser } from '../../lib/store'
import { Badge, Card, ChipSelect, Drawer, Empty, Field, FileInput, Notice, PageHeader, PageSkeleton, SearchBox, Select, StatusBadge, Tabs, TextArea, TextInput, useFakeLoad, Progress } from '../../components/ui'
import { effectiveStatus, submissionFor } from '../../lib/engine'
import { daysLeft, fmtBytes, fmtDate, fmtDateTime, isGithubUrl, isUrl, uid } from '../../lib/util'
import { PortfolioQuickAdd } from '../../components/PortfolioQuickAdd'
import type { Assignment, Submission } from '../../lib/types'
import { pushNotif } from '../../lib/actions'
import { CardGrid, Kanban, SemesterTimeline } from '../../components/academicViews'

const METHOD_TH: Record<string, string> = { deployment: 'CampusCloud Deployment', github: 'GitHub Repository', website: 'เว็บไซต์ภายนอก', file: 'ไฟล์หลักฐาน', text: 'คำตอบแบบเขียน' }

export default function Assignments() {
  const { db, update, tr, lang } = useApp(); const me = useUser(); const [sp, setSp] = useSearchParams()
  const [tab, setTab] = useState('list'); const [q, setQ] = useState(sp.get('q') ?? ''); const [course, setCourse] = useState(sp.get('course') ?? ''); const [st, setSt] = useState(''); const [cq, setCq] = useState('')
  const [open, setOpen] = useState<string | null>(sp.get('open')); const loading = useFakeLoad(300)
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1) })
  useEffect(() => { if (sp.get('open')) setOpen(sp.get('open')) }, [sp])
  const myCourses = db.courses.filter(c => c.studentIds.includes(me.id))
  const list = useMemo(() => db.assignments.filter(a => a.status !== 'draft' && a.status !== 'archived' && myCourses.some(c => c.id === a.courseId)).map(a => ({ a, s: submissionFor(db, a, me.id) })), [db, me.id]) // eslint-disable-line
  const rows = list.filter(({ a, s }) => (!course || a.courseId === course) && (!st || effectiveStatus(a, s) === st) && (!q || (a.title + a.desc).toLowerCase().includes(q.toLowerCase()))).sort((x, y) => +new Date(x.a.due) - +new Date(y.a.due))
  if (loading) return <PageSkeleton />
  const upcoming = list.filter(({ a, s }) => (!s || ['draft', 'returned'].includes(s.status)) && daysLeft(a.due) >= 0).sort((x, y) => +new Date(x.a.due) - +new Date(y.a.due)).slice(0, 4)
  const code = (id: string) => db.courses.find(c => c.id === id)
  const openA = (id: string | null) => { setOpen(id); const n = new URLSearchParams(sp); if (id) n.set('open', id); else n.delete('open'); setSp(n, { replace: true }) }
  const setDraft = (a: Assignment, to: 'draft' | 'not_submitted') => update(d => {
    const i = d.submissions.findIndex(x => x.assignmentId === a.id && x.studentId === me.id)
    if (to === 'draft' && i < 0) d.submissions.push({ id: `sub-${a.id}-${me.id}`, assignmentId: a.id, studentId: me.id, status: 'draft', notes: '', githubUrl: '', deploymentId: '', externalUrl: '', text: '', files: [], role: '', team: [], version: 0 })
    if (to === 'not_submitted' && i >= 0 && d.submissions[i].status === 'draft') d.submissions.splice(i, 1)
  })
  const first = month.getDay(); const dim = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const cells = Array.from({ length: Math.ceil((first + dim) / 7) * 7 }, (_, i) => i - first + 1)
  return (
    <div>
      <PageHeader icon={<BookOpen size={20} />} title={tr('รายวิชาและงาน', 'Courses & Assignments')} desc={tr('ระบบงานแบบเบา — ไม่ใช่การแทนที่ Microsoft Teams', 'A lightweight assignment system — not a Microsoft Teams replacement.')} />
      {upcoming.length > 0 && <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{upcoming.map(({ a }) => <button key={a.id} onClick={() => openA(a.id)} className="card p-3 text-left transition hover:border-brand"><p className="text-xs text-slate-500">{code(a.courseId)?.code} · {fmtDate(a.due, lang)}</p><p className="mt-0.5 line-clamp-2 text-sm font-semibold">{a.title}</p><Badge className="mt-2" tone={daysLeft(a.due) <= 3 ? 'amber' : 'blue'}>{tr(`อีก ${daysLeft(a.due)} วัน`, `${daysLeft(a.due)}d left`)}</Badge></button>)}</div>}
      <Tabs value={tab} onChange={setTab} tabs={[{ id: 'list', label: tr('รายการงาน', 'Assignments'), count: list.length }, { id: 'cards', label: tr('การ์ด', 'Cards') }, { id: 'kanban', label: 'Kanban' }, { id: 'calendar', label: tr('ปฏิทิน', 'Calendar'), icon: <CalendarDays size={15} /> }, { id: 'timeline', label: tr('ไทม์ไลน์ภาคเรียน', 'Semester timeline') }, { id: 'courses', label: tr('รายวิชาของฉัน', 'My courses'), count: myCourses.length }]} />

      {['list', 'cards', 'kanban', 'timeline'].includes(tab) && (
        <>
          <div className="mb-4 flex flex-wrap gap-3"><SearchBox className="min-w-[14rem] flex-1" value={q} onChange={setQ} placeholder={tr('ค้นหางาน…', 'Search assignments…')} />
            <div className="w-56"><Select aria-label="course" value={course} onChange={e => setCourse(e.target.value)}><option value="">{tr('ทุกรายวิชา', 'All courses')}</option>{myCourses.map(c => <option key={c.id} value={c.id}>{c.code} {lang === 'th' ? c.name : c.nameEn}</option>)}</Select></div>
            <div className="w-44"><Select aria-label="status" value={st} onChange={e => setSt(e.target.value)}><option value="">{tr('ทุกสถานะ', 'All statuses')}</option>{['not_submitted', 'draft', 'submitted', 'returned', 'graded', 'late'].map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</Select></div></div>
          {tab === 'cards' ? <CardGrid rows={rows} onOpen={openA} /> : tab === 'kanban' ? <Kanban rows={rows} onOpen={openA} onDraft={setDraft} /> : tab === 'timeline' ? <SemesterTimeline rows={rows} onOpen={openA} /> : rows.length === 0 ? <Empty title={tr('ไม่พบงาน', 'No assignments')} /> : (
            <ul className="grid gap-3 lg:grid-cols-2">{rows.map(({ a, s }) => { const es = effectiveStatus(a, s); const c = code(a.courseId)!; const dl = daysLeft(a.due); return (
              <li key={a.id}><button onClick={() => openA(a.id)} className="card w-full p-4 text-left transition hover:border-brand">
                <div className="flex items-start justify-between gap-3"><div><p className="text-xs text-slate-500">{c.code} · {lang === 'th' ? c.name : c.nameEn}</p><p className="mt-0.5 font-semibold">{a.title}</p></div><StatusBadge s={es} /></div>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500"><span>{tr('กำหนดส่ง', 'Due')} {fmtDate(a.due, lang)}</span>{!s && dl >= 0 && <Badge tone={dl <= 3 ? 'amber' : 'slate'}>{tr(`อีก ${dl} วัน`, `${dl}d`)}</Badge>}{a.mode === 'team' && <Badge tone="purple">Team</Badge>}{s?.score !== undefined && <Badge tone="green">{s.score}/{a.max}</Badge>}{a.status === 'closed' && <Badge>{tr('ปิดรับ', 'Closed')}</Badge>}</div>
                <div className="mt-2 flex flex-wrap gap-1">{a.skillIds.map(k => <Badge key={k} tone="indigo">{db.skills.find(x => x.id === k)?.name}</Badge>)}</div></button></li>) })}</ul>)}
        </>)}

      {tab === 'calendar' && (
        <Card title={<span>{month.toLocaleDateString(lang === 'th' ? 'th-TH' : 'en-GB', { month: 'long', year: 'numeric' })}</span>} actions={<><button className="btn-outline btn-sm" aria-label="prev" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}><ChevronLeft size={14} /></button><button className="btn-outline btn-sm" onClick={() => setMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}>{tr('วันนี้', 'Today')}</button><button className="btn-outline btn-sm" aria-label="next" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}><ChevronRight size={14} /></button></>}>
          <div className="scrollbar-thin overflow-x-auto"><div className="grid min-w-[640px] grid-cols-7 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 text-xs dark:border-slate-700 dark:bg-slate-700">
            {(lang === 'th' ? ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']).map(d => <div key={d} className="bg-slate-50 p-2 text-center font-semibold dark:bg-slate-900">{d}</div>)}
            {cells.map((d, i) => { const inM = d >= 1 && d <= dim; const items = inM ? list.filter(({ a }) => { const x = new Date(a.due); return x.getFullYear() === month.getFullYear() && x.getMonth() === month.getMonth() && x.getDate() === d }) : []
              const today = inM && new Date().toDateString() === new Date(month.getFullYear(), month.getMonth(), d).toDateString()
              return <div key={i} className={`min-h-[84px] bg-white p-1.5 dark:bg-[#111A2E] ${inM ? '' : 'opacity-40'}`}><span className={`inline-flex h-5 w-5 items-center justify-center rounded-full ${today ? 'bg-brand text-white' : ''}`}>{inM ? d : ''}</span>
                {items.map(({ a, s }) => <button key={a.id} onClick={() => openA(a.id)} className={`mt-1 block w-full truncate rounded px-1 py-0.5 text-left text-[10px] font-medium ${s?.status === 'graded' ? 'bg-green-100 text-green-800' : s ? 'bg-blue-100 text-blue-800' : daysLeft(a.due) < 0 ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'}`}>{a.title}</button>)}</div> })}
          </div></div>
          <p className="muted mt-3">{tr('สีเขียว = ตรวจแล้ว · น้ำเงิน = ส่งแล้ว · เหลือง = ยังไม่ส่ง · แดง = เลยกำหนด', 'Green graded · blue submitted · amber pending · red overdue')}</p>
        </Card>)}

      {tab === 'courses' && (
        <div>
          <SearchBox className="mb-4 max-w-sm" value={cq} onChange={setCq} placeholder={tr('ค้นหารายวิชา…', 'Search courses…')} />
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{myCourses.filter(c => !cq || (c.code + c.name + c.nameEn).toLowerCase().includes(cq.toLowerCase())).map(c => {
            const as = list.filter(x => x.a.courseId === c.id); const done = as.filter(x => x.s && ['submitted', 'graded'].includes(x.s.status)).length; const ins = db.users.find(u => u.id === c.instructorId)
            return <Card key={c.id} pad={false}><div className="h-16 rounded-t-2xl" style={{ background: `linear-gradient(135deg, hsl(${c.hue} 70% 50%), hsl(${c.hue + 40} 70% 40%))` }} /><div className="space-y-2 p-4"><p className="text-xs text-slate-500">{c.code} · {tr('ปี', 'Y')}{c.year}/{c.sem}</p><p className="font-semibold">{lang === 'th' ? c.name : c.nameEn}</p><p className="muted">{c.desc}</p><p className="text-xs">{ins?.name}</p>
              <div className="flex flex-wrap gap-1">{c.skillIds.slice(0, 4).map(k => <Badge key={k} tone="indigo">{db.skills.find(s => s.id === k)?.name}</Badge>)}</div>
              <div className="text-xs"><div className="mb-1 flex justify-between"><span>{tr('ส่งแล้ว', 'Submitted')}</span><span>{done}/{as.length}</span></div><Progress value={as.length ? (done / as.length) * 100 : 0} label="progress" tone="green" /></div>
              <button className="btn-outline btn-sm w-full" onClick={() => { setCourse(c.id); setTab('list') }}>{tr('ดูงานของวิชานี้', 'View assignments')}</button></div></Card> })}</div>
        </div>)}
      {open && <AssignmentDrawer id={open} onClose={() => openA(null)} />}
    </div>
  )
}

function AssignmentDrawer({ id, onClose }: { id: string; onClose: () => void }) {
  const { db, update, tr, lang, toast } = useApp(); const me = useUser()
  const a = db.assignments.find(x => x.id === id)
  const sub = a ? submissionFor(db, a, me.id) : undefined
  const course = db.courses.find(c => c.id === a?.courseId)
  const [mode, setMode] = useState<'view' | 'form'>('view'); const [addPf, setAddPf] = useState(false)
  if (!a || !course) return null
  const es = effectiveStatus(a, sub); const overdue = +new Date(a.due) < Date.now()
  const canSubmit = a.status === 'published' && (!sub || ['draft', 'submitted', 'returned'].includes(sub.status)) && (!overdue || a.allowLate)
  return (
    <Drawer open onClose={onClose} width="max-w-2xl" title={a.title}>
      <div className="mb-3 flex flex-wrap items-center gap-2"><StatusBadge s={es} /><Badge tone="slate">{course.code}</Badge>{a.mode === 'team' && <Badge tone="purple">Team</Badge>}<span className="text-xs text-slate-500">{tr('กำหนดส่ง', 'Due')} {fmtDateTime(a.due, lang)} · {tr('คะแนนเต็ม', 'Max')} {a.max}</span></div>
      {mode === 'form' ? <SubmissionForm a={a} sub={sub} onDone={() => setMode('view')} /> : (
        <div className="space-y-5">
          <section><h3 className="mb-1 text-sm font-semibold">{tr('รายละเอียด', 'Description')}</h3><p className="whitespace-pre-line text-sm text-slate-600 dark:text-slate-300">{a.instructions}</p></section>
          <section><h3 className="mb-1 text-sm font-semibold">{tr('วิธีส่งงานที่รองรับ', 'Accepted submission methods')}</h3><div className="flex flex-wrap gap-1.5">{a.methods.map(m => <Badge key={m} tone="blue">{METHOD_TH[m]}</Badge>)}</div></section>
          <section><h3 className="mb-1 text-sm font-semibold">{tr('ทักษะที่เกี่ยวข้อง', 'Related skills')}</h3><div className="flex flex-wrap gap-1.5">{a.skillIds.map(k => <Badge key={k} tone="indigo">{db.skills.find(s => s.id === k)?.name}</Badge>)}</div></section>
          <section><h3 className="mb-1 text-sm font-semibold">{tr('เกณฑ์การประเมิน', 'Assessment criteria')}</h3><ul className="text-sm">{a.criteria.map(c => <li key={c.name} className="flex justify-between border-b border-slate-100 py-1 dark:border-slate-800"><span>{c.name}</span><span className="text-slate-500">{c.weight}%{sub?.criteriaScores?.[c.name] !== undefined ? ` · ${sub.criteriaScores[c.name]}` : ''}</span></li>)}</ul></section>
          {sub && (
            <section className="rounded-xl border border-slate-200 p-4 dark:border-slate-700"><h3 className="mb-2 text-sm font-semibold">{tr('การส่งของคุณ', 'Your submission')} <span className="font-normal text-slate-500">v{sub.version}</span></h3>
              <dl className="space-y-1 text-sm">{sub.githubUrl && <div><dt className="inline text-slate-500">GitHub: </dt><dd className="inline break-all">{sub.githubUrl}</dd></div>}{sub.deploymentId && <div><dt className="inline text-slate-500">Deployment: </dt><dd className="inline">{db.deployments.find(d => d.id === sub.deploymentId)?.name ?? '—'}</dd></div>}{sub.externalUrl && <div><dt className="inline text-slate-500">URL: </dt><dd className="inline break-all">{sub.externalUrl}</dd></div>}{sub.text && <p className="rounded-lg bg-slate-50 p-2 dark:bg-slate-800">{sub.text}</p>}{sub.notes && <div><dt className="inline text-slate-500">{tr('หมายเหตุ: ', 'Notes: ')}</dt><dd className="inline">{sub.notes}</dd></div>}{sub.role && <div><dt className="inline text-slate-500">{tr('บทบาท: ', 'Role: ')}</dt><dd className="inline">{sub.role}</dd></div>}</dl>
              {sub.files.length > 0 && <ul className="mt-2 space-y-1 text-sm">{sub.files.map((f, i) => <li key={i} className="flex items-center gap-2"><Paperclip size={14} />{f.name} <span className="text-xs text-slate-400">{fmtBytes(f.size)}</span></li>)}</ul>}
              {sub.submittedAt && <p className="mt-2 text-xs text-slate-500">{tr('ส่งเมื่อ', 'Submitted')} {fmtDateTime(sub.submittedAt, lang)}{sub.late && ' · ' + tr('ส่งล่าช้า', 'late')}</p>}</section>)}
          {sub && (sub.status === 'graded' || sub.status === 'returned') && (
            <section className={`rounded-xl border p-4 ${sub.status === 'returned' ? 'border-amber-300 bg-amber-50 dark:bg-amber-950/20' : 'border-green-300 bg-green-50 dark:bg-green-950/20'}`}><h3 className="mb-1 text-sm font-semibold">{tr('ข้อเสนอแนะจากอาจารย์', 'Instructor feedback')}</h3>
              {sub.score !== undefined && <p className="text-2xl font-bold">{sub.score}<span className="text-base font-normal text-slate-500">/{a.max}</span></p>}<p className="mt-1 text-sm">{sub.feedback}</p>
              {sub.skillChecks?.some(c => c.verified) && <p className="mt-2 text-sm"><Badge tone="green">{tr('ยืนยันทักษะ', 'Skills verified')}</Badge> {sub.skillChecks.filter(c => c.verified).map(c => db.skills.find(s => s.id === c.skillId)?.name).join(', ')}</p>}</section>)}
          {a.status !== 'published' && <Notice tone="amber">{tr('งานนี้ปิดรับการส่งแล้ว', 'This assignment is closed for submissions.')}</Notice>}
          {a.status === 'published' && overdue && !a.allowLate && !sub?.submittedAt && <Notice tone="red">{tr('เลยกำหนดส่งและงานนี้ไม่รับส่งล่าช้า', 'Past due and late submissions are not allowed.')}</Notice>}
          {a.status === 'published' && overdue && a.allowLate && !['graded'].includes(sub?.status ?? '') && <Notice tone="amber">{tr('เลยกำหนดส่ง — การส่งจะถูกทำเครื่องหมายว่าล่าช้า', 'Past due — submission will be marked late.')}</Notice>}
          <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
            {canSubmit && <button className="btn-primary" onClick={() => setMode('form')}><Send size={16} />{!sub ? tr('ส่งงาน', 'Submit') : sub.status === 'draft' ? tr('แก้ไขฉบับร่าง', 'Edit draft') : sub.status === 'returned' ? tr('แก้ไขและส่งอีกครั้ง (Resubmit)', 'Revise & resubmit') : tr('แก้ไขการส่ง', 'Edit submission')}</button>}
            {sub && ['graded', 'submitted', 'returned', 'late'].includes(sub.status) && <button className="btn-outline" onClick={() => setAddPf(true)}><FolderPlus size={16} />{tr('เพิ่มใน Portfolio', 'Add to Portfolio')}</button>}
          </div>
        </div>)}
      {addPf && sub && <PortfolioQuickAdd onClose={() => setAddPf(false)} initial={{ title: a.title, desc: a.desc, source: sub.imported ? 'teams' : 'assignment', courseId: a.courseId, assignmentId: a.id, submissionId: sub.id, github: sub.githubUrl, website: sub.externalUrl, deploymentId: sub.deploymentId || undefined, skillIds: a.skillIds, role: sub.role, categories: ['Web Development'], tech: [] }} />}
      <span className="hidden"><GraduationCap /><Info /></span><span className="hidden">{uid('x')}{toast.length}{update.length}{me.id}</span>
    </Drawer>
  )
}

function SubmissionForm({ a, sub, onDone }: { a: Assignment; sub?: Submission; onDone: () => void }) {
  const { db, update, tr, toast } = useApp(); const me = useUser()
  const course = db.courses.find(c => c.id === a.courseId)!
  const mates = db.users.filter(u => course.studentIds.includes(u.id) && u.id !== me.id)
  const [f, setF] = useState({ notes: sub?.notes ?? '', githubUrl: sub?.githubUrl ?? '', deploymentId: sub?.deploymentId ?? '', externalUrl: sub?.externalUrl ?? '', text: sub?.text ?? '', role: sub?.role ?? '', files: sub?.files ?? [], team: sub?.team?.map(t => t.userId) ?? [], contrib: Object.fromEntries((sub?.team ?? []).map(t => [t.userId, t.contribution])) as Record<string, string>, selfContrib: sub?.team.find(t => t.userId === me.id)?.contribution ?? '' })
  const [err, setErr] = useState<Record<string, string>>({})
  const deps = db.deployments.filter(d => d.studentId === me.id && ['ready', 'stopped'].includes(d.status))
  const validate = (final: boolean) => {
    const e: Record<string, string> = {}
    if (f.githubUrl && !isGithubUrl(f.githubUrl)) e.githubUrl = tr('รูปแบบต้องเป็น https://github.com/ผู้ใช้/repo', 'Must look like https://github.com/user/repo')
    if (f.externalUrl && !isUrl(f.externalUrl)) e.externalUrl = tr('URL ไม่ถูกต้อง', 'Invalid URL')
    if (final) {
      const has = (a.methods.includes('github') && f.githubUrl) || (a.methods.includes('deployment') && f.deploymentId) || (a.methods.includes('website') && f.externalUrl) || (a.methods.includes('file') && f.files.length) || (a.methods.includes('text') && f.text.trim())
      if (!has) e.method = tr('กรุณาส่งอย่างน้อยหนึ่งช่องทางตามที่งานกำหนด', 'Provide at least one of the accepted submission methods')
      if (!f.role.trim()) e.role = tr('ระบุบทบาทของคุณในงานนี้', 'State your role')
      if (a.mode === 'team' && f.team.length === 0) e.team = tr('งานทีมต้องเลือกสมาชิกอย่างน้อย 1 คน', 'Pick at least one teammate')
      if (a.mode === 'team' && !f.selfContrib.trim()) e.selfContrib = tr('ระบุส่วนที่คุณทำ', 'Describe your part')
    }
    setErr(e); return !Object.keys(e).length
  }
  const save = (final: boolean) => {
    if (!validate(final)) { toast(tr('กรุณาตรวจสอบข้อมูลในฟอร์ม', 'Please check the form'), 'error'); return }
    const overdue = +new Date(a.due) < Date.now()
    update(d => {
      let s = d.submissions.find(x => x.assignmentId === a.id && x.studentId === me.id)
      const team = a.mode === 'team' ? [{ userId: me.id, contribution: f.selfContrib }, ...f.team.map(t => ({ userId: t, contribution: f.contrib[t] ?? '' }))] : []
      if (!s) { s = { id: `sub-${a.id}-${me.id}`, assignmentId: a.id, studentId: me.id, status: 'draft', notes: '', githubUrl: '', deploymentId: '', externalUrl: '', text: '', files: [], role: '', team: [], version: 0 }; d.submissions.push(s) }
      Object.assign(s, { notes: f.notes, githubUrl: f.githubUrl, deploymentId: f.deploymentId, externalUrl: f.externalUrl, text: f.text, files: f.files, role: f.role, team })
      if (final) {
        const resub = ['submitted', 'returned'].includes(s.status); s.version = resub ? s.version + 1 : Math.max(1, s.version); s.status = overdue ? 'late' : 'submitted'; s.late = overdue; s.submittedAt = new Date().toISOString(); s.feedback = undefined
        pushNotif(d, course.instructorId, { type: 'submission', title: resub ? 'มีการส่งงานซ้ำ' : 'มีงานส่งใหม่', body: `${me.name} ส่งงาน "${a.title}"${overdue ? ' (ล่าช้า)' : ''}`, link: '/app/assessment' })
        pushNotif(d, me.id, { type: 'assignment', title: 'ส่งงานสำเร็จ', body: `ส่ง "${a.title}" เรียบร้อย`, link: '/app/assignments' })
      } else { s.status = 'draft' }
    })
    toast(final ? tr('ส่งงานเรียบร้อย — อาจารย์จะเห็นงานนี้ในศูนย์ประเมินผล', 'Submitted — your instructor will see it in the Assessment Center') : tr('บันทึกฉบับร่างแล้ว', 'Draft saved')); onDone()
  }
  const previewable = f.files.filter(x => x.dataUrl)
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2"><Field label={tr('ชื่องาน', 'Assignment')}><TextInput value={a.title} readOnly disabled /></Field><Field label={tr('รายวิชา', 'Course')}><TextInput value={`${course.code} ${course.name}`} readOnly disabled /></Field></div>
      <Notice tone="blue">{tr(a.mode === 'team' ? 'งานทีม: ระบุสมาชิกและส่วนที่แต่ละคนทำ เพื่อแยกหลักฐานรายบุคคล' : 'งานเดี่ยว: ส่งในนามของคุณ', a.mode === 'team' ? 'Team work: list members and each contribution so evidence stays individual.' : 'Individual work: submitted under your name.')} {tr('วิธีส่งที่รองรับ:', 'Accepted:')} {a.methods.map(m => METHOD_TH[m]).join(', ')}</Notice>
      {err.method && <p role="alert" className="text-sm text-err">{err.method}</p>}
      {a.methods.includes('github') && <Field label="GitHub URL" error={err.githubUrl}><TextInput value={f.githubUrl} onChange={e => setF({ ...f, githubUrl: e.target.value })} placeholder="https://github.com/demo-user/repo" /></Field>}
      {a.methods.includes('deployment') && <Field label={tr('เลือก Deployment ใน CampusCloud', 'CampusCloud deployment')} hint={deps.length ? undefined : tr('ยังไม่มี Deployment ที่พร้อมใช้งาน', 'No ready deployments yet')}><Select value={f.deploymentId} onChange={e => setF({ ...f, deploymentId: e.target.value })}><option value="">{tr('— ไม่เลือก —', '— none —')}</option>{deps.map(d => <option key={d.id} value={d.id}>{d.name} ({d.subdomain})</option>)}</Select></Field>}
      {a.methods.includes('website') && <Field label={tr('URL เว็บไซต์ภายนอก', 'External website URL')} error={err.externalUrl}><TextInput value={f.externalUrl} onChange={e => setF({ ...f, externalUrl: e.target.value })} placeholder="https://" /></Field>}
      {a.methods.includes('text') && <Field label={tr('คำตอบแบบเขียน', 'Written response')}><TextArea rows={4} value={f.text} onChange={e => setF({ ...f, text: e.target.value })} /></Field>}
      {a.methods.includes('file') && (
        <Field label={tr('ไฟล์หลักฐาน', 'Evidence files')} hint={tr(`เลือกไฟล์จากเครื่อง (${a.fileTypes.join(', ')}) — ไฟล์เล็ก (≤300 KB) จะเก็บในเบราว์เซอร์ ไม่ได้อัปโหลดขึ้นคลาวด์ถาวร`, `Pick local files — small files (≤300 KB) are kept in this browser; nothing is uploaded permanently.`)}>
          <FileInput multiple onFiles={fs => setF({ ...f, files: [...f.files, ...fs] })} />
          {f.files.length > 0 && <ul className="mt-2 space-y-1.5">{f.files.map((x, i) => <li key={i} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-1.5 text-sm dark:bg-slate-800"><span className="flex items-center gap-2"><FileUp size={14} />{x.name}<span className="text-xs text-slate-400">{fmtBytes(x.size)}</span>{!x.dataUrl && <Badge tone="slate">{tr('เก็บเฉพาะข้อมูลไฟล์', 'metadata only')}</Badge>}</span><button aria-label="remove" onClick={() => setF({ ...f, files: f.files.filter((_, j) => j !== i) })}><Trash2 size={14} /></button></li>)}</ul>}
          {previewable.length > 0 && <div className="mt-2 grid grid-cols-2 gap-2">{previewable.map((x, i) => x.type.startsWith('image/') ? <img key={i} src={x.dataUrl} alt={x.name} className="max-h-40 rounded-lg border object-contain" /> : x.type.startsWith('text/') ? <pre key={i} className="max-h-40 overflow-auto rounded-lg bg-slate-50 p-2 text-xs dark:bg-slate-800">{decodeURIComponent(escape(atob(x.dataUrl!.split(',')[1] ?? ''))).slice(0, 600)}</pre> : null)}</div>}
        </Field>)}
      <Field label={tr('บทบาทของคุณในงานนี้', 'Your role in this work')} required error={err.role}><TextInput value={f.role} onChange={e => setF({ ...f, role: e.target.value })} placeholder="เช่น Frontend Developer / ผู้วิเคราะห์ข้อมูล" /></Field>
      {a.mode === 'team' && (
        <div className="space-y-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
          <Field label={tr('สมาชิกทีม', 'Team members')} error={err.team}><ChipSelect options={mates.slice(0, 16).map(m => ({ id: m.id, label: m.name }))} value={f.team} onChange={v => setF({ ...f, team: v })} /></Field>
          <Field label={tr('ส่วนที่ฉันทำ', 'My contribution')} error={err.selfContrib}><TextArea value={f.selfContrib} onChange={e => setF({ ...f, selfContrib: e.target.value })} /></Field>
          {f.team.map(t => <Field key={t} label={`${tr('ส่วนที่', 'Contribution of')} ${db.users.find(u => u.id === t)?.name}`}><TextInput value={f.contrib[t] ?? ''} onChange={e => setF({ ...f, contrib: { ...f.contrib, [t]: e.target.value } })} /></Field>)}
        </div>)}
      <Field label={tr('หมายเหตุถึงอาจารย์', 'Notes to instructor')}><TextArea value={f.notes} onChange={e => setF({ ...f, notes: e.target.value })} /></Field>
      <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800"><button className="btn-ghost" onClick={onDone}>{tr('ยกเลิก', 'Cancel')}</button><button className="btn-outline" onClick={() => save(false)}><Save size={16} />{tr('บันทึกฉบับร่าง', 'Save draft')}</button><button className="btn-primary" onClick={() => save(true)}><Send size={16} />{sub && ['submitted', 'returned'].includes(sub.status) ? tr('ส่งอีกครั้ง', 'Resubmit') : tr('ส่งงาน', 'Submit')}</button></div>
    </div>
  )
}
