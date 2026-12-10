import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Edit3, FileUp, GraduationCap, Plus, Trash2, UserMinus, UserPlus, Users, Download } from 'lucide-react'
import { useApp, useUser } from '../../lib/store'
import { Badge, Card, Drawer, Empty, Field, FileInput, Modal, Notice, SearchBox, SearchSelect, Select, StatusBadge, Tabs, TextArea, TextInput, Thumb, useConfirm, Progress } from '../../components/ui'
import { download, parseCSV, uid } from '../../lib/util'
import type { Course } from '../../lib/types'
import { BarList, Donut, Masthead, Panel } from '../../components/viz'
import { pushNotif } from '../../lib/actions'

export default function Courses() {
  const { db, tr, lang } = useApp(); const me = useUser(); const [sp, setSp] = useSearchParams()
  const [q, setQ] = useState(sp.get('q') ?? ''); const [yr, setYr] = useState(''); const [sem, setSem] = useState(''); const [st, setSt] = useState('')
  const [edit, setEdit] = useState<Course | 'new' | null>(sp.get('new') ? 'new' : null); const [open, setOpen] = useState<string | null>(null)
  useEffect(() => { if (sp.get('new')) { const n = new URLSearchParams(sp); n.delete('new'); setSp(n, { replace: true }) } }, []) // eslint-disable-line
  const mine = db.courses.filter(c => c.instructorId === me.id)
  const rows = mine.filter(c => (!yr || String(c.year) === yr) && (!sem || String(c.sem) === sem) && (!st || c.status === st) && (!q || (c.code + c.name + c.nameEn).toLowerCase().includes(q.toLowerCase())))
  const rate = (c: Course) => { const as = db.assignments.filter(a => a.courseId === c.id && a.status !== 'draft'); const total = as.length * c.studentIds.length; if (!total) return 0; return Math.min(100, Math.round(db.submissions.filter(s => as.some(a => a.id === s.assignmentId) && c.studentIds.includes(s.studentId) && !['draft', 'not_submitted'].includes(s.status)).length / total * 100)) }
  return (
    <div>
      <Masthead icon={<GraduationCap size={20} />} accent="#4F46E5" title={tr('จัดการรายวิชา', 'Course management')} desc={tr('ไม่ใช่ LMS เต็มรูปแบบ — ไม่มีห้องแชต ประชุมออนไลน์ หรือเช็กชื่อ', 'Not a full LMS — no chat rooms, meetings or attendance tracking.')} stats={[[tr('รายวิชา', 'Courses'), mine.length], [tr('นักศึกษา', 'Students'), new Set(mine.flatMap(c => c.studentIds)).size]]} actions={<button className="btn-primary" onClick={() => setEdit('new')}><Plus size={16} />{tr('สร้างรายวิชา', 'Create course')}</button>} />
      <div className="mb-4 grid gap-4 lg:grid-cols-3">
        <Panel title={tr('สถานะรายวิชา', 'Course status')}><Donut label="course status" items={[{ label: tr('เปิด', 'Open'), value: mine.filter(c => c.status === 'open').length, color: '#16A34A' }, { label: tr('ปิด', 'Closed'), value: mine.filter(c => c.status === 'closed').length, color: '#64748B' }, { label: 'Draft', value: mine.filter(c => c.status === 'draft').length, color: '#D97706' }]} /></Panel>
        <Panel className="lg:col-span-2" title={tr('อัตราการส่งงานรายวิชา (กดเพื่อเปิดรายละเอียด)', 'Submission rate by course (click to open)')}><BarList max={100} onPick={setOpen} items={mine.map(c => ({ id: c.id, label: `${c.code} · ${lang === 'th' ? c.name : c.nameEn}`, value: rate(c), note: `${rate(c)}%` }))} /></Panel>
      </div>
      <div className="mb-4 flex flex-wrap gap-3"><SearchBox className="min-w-[14rem] flex-1" value={q} onChange={setQ} placeholder={tr('ค้นหารหัส/ชื่อวิชา…', 'Search code/name…')} />
        <div className="w-36"><Select aria-label="year" value={yr} onChange={e => setYr(e.target.value)}><option value="">{tr('ทุกปีการศึกษา', 'All years')}</option>{Array.from(new Set(mine.map(c => c.year))).map(y => <option key={y}>{y}</option>)}</Select></div>
        <div className="w-36"><Select aria-label="semester" value={sem} onChange={e => setSem(e.target.value)}><option value="">{tr('ทุกภาคเรียน', 'All semesters')}</option><option value="1">1</option><option value="2">2</option><option value="3">3</option></Select></div>
        <div className="w-36"><Select aria-label="status" value={st} onChange={e => setSt(e.target.value)}><option value="">{tr('ทุกสถานะ', 'All statuses')}</option><option value="open">{tr('เปิด', 'Open')}</option><option value="closed">{tr('ปิด', 'Closed')}</option><option value="draft">Draft</option></Select></div></div>
      {rows.length === 0 ? <Empty title={tr('ไม่พบรายวิชา', 'No courses')} action={<button className="btn-primary" onClick={() => setEdit('new')}>{tr('สร้างรายวิชา', 'Create course')}</button>} /> : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{rows.map(c => { const as = db.assignments.filter(a => a.courseId === c.id); return (
          <Card key={c.id} pad={false}><button className="block w-full" onClick={() => setOpen(c.id)}><Thumb hue={c.hue} src={c.image} className="h-20 w-full rounded-t-2xl" /></button>
            <div className="space-y-2 p-4"><div className="flex items-start justify-between gap-2"><div><p className="text-xs text-slate-500">{c.code} · {c.year}/{c.sem}</p><p className="font-semibold">{lang === 'th' ? c.name : c.nameEn}</p></div><StatusBadge s={c.status} /></div>
              <p className="muted line-clamp-2">{c.desc}</p><div className="flex gap-4 text-xs text-slate-500"><span><Users size={12} className="mr-1 inline" />{c.studentIds.length}</span><span>{as.length} {tr('งาน', 'assignments')}</span></div><Progress value={rate(c)} label={`${c.code} submission rate`} />
              <div className="flex gap-2"><button className="btn-primary btn-sm flex-1" onClick={() => setOpen(c.id)}>{tr('รายละเอียด', 'Details')}</button><button className="btn-outline btn-sm" aria-label="edit" onClick={() => setEdit(c)}><Edit3 size={14} /></button></div></div></Card>) })}</div>)}
      {edit && <CourseForm course={edit === 'new' ? undefined : edit} onClose={() => setEdit(null)} />}
      {open && <CourseDrawer id={open} onClose={() => setOpen(null)} onEdit={c => { setOpen(null); setEdit(c) }} />}
    </div>
  )
}

function CourseForm({ course, onClose }: { course?: Course; onClose: () => void }) {
  const { db, update, tr, toast } = useApp(); const me = useUser()
  const [f, setF] = useState({ code: course?.code ?? '', name: course?.name ?? '', nameEn: course?.nameEn ?? '', desc: course?.desc ?? '', deptId: course?.deptId ?? me.deptId, year: course?.year ?? 2569, sem: course?.sem ?? 1, instructorId: course?.instructorId ?? me.id, status: course?.status ?? 'open' as Course['status'], image: course?.image })
  const [err, setErr] = useState<Record<string, string>>({})
  const save = () => {
    const e: Record<string, string> = {}
    if (!/^[A-Za-z]{2,5}\d{3}$/.test(f.code.trim())) e.code = tr('รหัสวิชารูปแบบเช่น ITD201', 'Code like ITD201')
    else if (db.courses.some(c => c.id !== course?.id && c.code.toLowerCase() === f.code.trim().toLowerCase() && c.year === f.year && c.sem === f.sem)) e.code = tr('รหัสวิชานี้มีอยู่แล้วในภาคเรียนเดียวกัน', 'Duplicate code in the same term')
    if (f.name.trim().length < 3) e.name = tr('ระบุชื่อวิชา', 'Course name required')
    if (f.year < 2560 || f.year > 2580) e.year = tr('ปีการศึกษาไม่ถูกต้อง', 'Invalid year')
    setErr(e); if (Object.keys(e).length) return
    update(d => { if (course) Object.assign(d.courses.find(c => c.id === course.id)!, { ...f, code: f.code.trim().toUpperCase() }); else d.courses.push({ id: uid('co'), ...f, code: f.code.trim().toUpperCase(), nameEn: f.nameEn || f.name, studentIds: [], skillIds: [], hue: Math.floor(Math.random() * 360) }) })
    toast(course ? tr('บันทึกรายวิชาแล้ว', 'Course saved') : tr('สร้างรายวิชาแล้ว', 'Course created')); onClose()
  }
  return (
    <Modal open onClose={onClose} title={course ? tr('แก้ไขรายวิชา', 'Edit course') : tr('สร้างรายวิชา', 'Create course')} footer={<><button className="btn-outline" onClick={onClose}>{tr('ยกเลิก', 'Cancel')}</button><button className="btn-primary" onClick={save}>{tr('บันทึก', 'Save')}</button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={tr('รหัสวิชา', 'Course code')} required error={err.code}><TextInput value={f.code} onChange={e => setF({ ...f, code: e.target.value })} placeholder="ITD201" /></Field>
        <Field label={tr('สถานะ', 'Status')}><Select value={f.status} onChange={e => setF({ ...f, status: e.target.value as Course['status'] })}><option value="open">{tr('เปิด', 'Open')}</option><option value="closed">{tr('ปิด', 'Closed')}</option><option value="draft">Draft</option></Select></Field>
        <Field label={tr('ชื่อวิชา (ไทย)', 'Name (Thai)')} required error={err.name}><TextInput value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></Field>
        <Field label={tr('ชื่อวิชา (อังกฤษ)', 'Name (English)')}><TextInput value={f.nameEn} onChange={e => setF({ ...f, nameEn: e.target.value })} /></Field>
        <Field label={tr('คำอธิบาย', 'Description')} className="sm:col-span-2"><TextArea value={f.desc} onChange={e => setF({ ...f, desc: e.target.value })} /></Field>
        <Field label={tr('สาขา', 'Department')}><Select value={f.deptId} onChange={e => setF({ ...f, deptId: e.target.value })}>{db.depts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</Select></Field>
        <Field label={tr('อาจารย์ผู้สอน', 'Instructor')}><Select value={f.instructorId} onChange={e => setF({ ...f, instructorId: e.target.value })}>{db.users.filter(u => u.role === 'instructor').map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</Select></Field>
        <Field label={tr('ปีการศึกษา', 'Academic year')} error={err.year}><TextInput type="number" value={f.year} onChange={e => setF({ ...f, year: +e.target.value })} /></Field>
        <Field label={tr('ภาคเรียน', 'Semester')}><Select value={f.sem} onChange={e => setF({ ...f, sem: +e.target.value })}><option value={1}>1</option><option value={2}>2</option><option value={3}>3</option></Select></Field>
        <Field label={tr('ภาพปกรายวิชา', 'Course image')} className="sm:col-span-2"><FileInput accept="image/*" onFiles={fs => fs[0]?.dataUrl && setF({ ...f, image: fs[0].dataUrl })} /></Field>
      </div>
    </Modal>
  )
}

function CourseDrawer({ id, onClose, onEdit }: { id: string; onClose: () => void; onEdit: (c: Course) => void }) {
  const { db, update, tr, lang, toast } = useApp(); const [tab, setTab] = useState('students'); const [ask, node] = useConfirm()
  const c = db.courses.find(x => x.id === id); const [add, setAdd] = useState(''); const [csv, setCsv] = useState<{ ok: string[]; bad: string[] } | null>(null)
  const roster = useMemo(() => (c ? c.studentIds.map(s => db.users.find(u => u.id === s)).filter(Boolean) : []) as typeof db.users, [c, db.users])
  if (!c) return null
  const as = db.assignments.filter(a => a.courseId === c.id); const subs = db.submissions.filter(s => as.some(a => a.id === s.assignmentId))
  const graded = subs.filter(s => s.status === 'graded' && s.score !== undefined); const avg = graded.length ? graded.reduce((a, s) => a + (s.score! / as.find(x => x.id === s.assignmentId)!.max) * 100, 0) / graded.length : 0
  const candidates = db.users.filter(u => u.role === 'student' && u.account === 'active' && !c.studentIds.includes(u.id))
  const doAdd = () => { if (!add) return; update(d => { d.courses.find(x => x.id === c.id)!.studentIds.push(add); pushNotif(d, add, { type: 'assignment', title: 'ถูกเพิ่มในรายวิชา', body: `${c.code} ${c.name}`, link: '/app/assignments' }) }); setAdd(''); toast(tr('เพิ่มนักศึกษาแล้ว', 'Student added')) }
  const remove = async (sid: string) => { if (await ask({ title: tr('นำนักศึกษาออกจากรายวิชา?', 'Remove student?'), danger: true, body: tr('ผลงานที่ส่งแล้วยังคงอยู่ในระบบ', 'Existing submissions remain.') })) { update(d => { const x = d.courses.find(y => y.id === c.id)!; x.studentIds = x.studentIds.filter(s => s !== sid) }); toast(tr('นำออกแล้ว', 'Removed'), 'info') } }
  const importCsv = async (files: { name: string; dataUrl?: string }[]) => {
    const f = files[0]; if (!f?.dataUrl) { toast(tr('ไฟล์ว่างหรือใหญ่เกินไป', 'File empty or too large'), 'error'); return }
    const text = decodeURIComponent(escape(atob(f.dataUrl.split(',')[1] ?? ''))); const rows = parseCSV(text); const head = rows[0]?.map(h => h.toLowerCase().trim()) ?? []
    const ci = (n: string[]) => head.findIndex(h => n.some(x => h.includes(x))); const iid = ci(['student id', 'studentid', 'รหัส', 'sid']); const iem = ci(['email', 'อีเมล']); const inm = ci(['name', 'ชื่อ'])
    const ok: string[] = []; const bad: string[] = []
    rows.slice(1).forEach(r => { const u = db.users.find(x => x.role === 'student' && ((iid >= 0 && x.sid === r[iid]?.trim()) || (iem >= 0 && x.email.toLowerCase() === r[iem]?.trim().toLowerCase()) || (inm >= 0 && (x.name === r[inm]?.trim() || x.nameEn.toLowerCase() === r[inm]?.trim().toLowerCase())))); if (u && !c.studentIds.includes(u.id) && !ok.includes(u.id)) ok.push(u.id); else if (!u) bad.push(r.join(' / ')) })
    setCsv({ ok, bad })
  }
  return (
    <Drawer open onClose={onClose} width="max-w-3xl" title={`${c.code} · ${lang === 'th' ? c.name : c.nameEn}`} footer={<button className="btn-outline" onClick={() => onEdit(c)}><Edit3 size={16} />{tr('แก้ไขรายวิชา', 'Edit course')}</button>}>
      <p className="muted mb-3">{c.desc}</p>
      <Tabs value={tab} onChange={setTab} tabs={[{ id: 'students', label: tr('นักศึกษา', 'Students'), count: roster.length }, { id: 'assignments', label: tr('งาน', 'Assignments'), count: as.length }, { id: 'skills', label: tr('ทักษะที่เกี่ยวข้อง', 'Related skills') }, { id: 'analytics', label: 'Analytics' }]} />
      {tab === 'students' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-2"><div className="min-w-[14rem] flex-1"><Field label={tr('เพิ่มนักศึกษา (สาธิต)', 'Add demo student')}><SearchSelect value={add} onChange={setAdd} options={candidates.map(u => ({ id: u.id, label: u.name, sub: u.sid }))} /></Field></div><button className="btn-primary" disabled={!add} onClick={doAdd}><UserPlus size={16} />{tr('เพิ่ม', 'Add')}</button></div>
          <div className="rounded-xl border border-dashed border-slate-300 p-3 dark:border-slate-700"><p className="mb-2 flex items-center gap-2 text-sm font-medium"><FileUp size={15} />{tr('นำเข้ารายชื่อจาก CSV', 'Import roster from CSV')}</p><FileInput accept=".csv,text/csv" onFiles={importCsv} /><button className="btn-ghost btn-sm mt-2" onClick={() => download('roster_template.csv', 'student id,name,email\nDEMO-67001,นภัสสร ใจดี,napatsorn.j@student.example.edu', 'text/csv')}><Download size={13} />{tr('ดาวน์โหลดแม่แบบ', 'Download template')}</button>
            {csv && <div className="mt-3 text-sm"><Notice tone={csv.bad.length ? 'amber' : 'green'} title={tr(`พบนักศึกษาใหม่ที่จับคู่ได้ ${csv.ok.length} คน · จับคู่ไม่ได้ ${csv.bad.length} แถว`, `${csv.ok.length} students matched · ${csv.bad.length} rows unmatched`)}>{csv.bad.slice(0, 3).join('; ')}</Notice><button className="btn-primary btn-sm mt-2" disabled={!csv.ok.length} onClick={() => { update(d => { d.courses.find(x => x.id === c.id)!.studentIds.push(...csv.ok) }); toast(tr(`เพิ่ม ${csv.ok.length} คนแล้ว`, `${csv.ok.length} added`)); setCsv(null) }}>{tr('ยืนยันเพิ่มรายชื่อ', 'Confirm add')}</button></div>}</div>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">{roster.map(u => <li key={u.id} className="flex items-center justify-between py-2 text-sm"><span><b>{u.name}</b> <span className="text-xs text-slate-500">{u.sid} · {tr('ปี', 'Y')}{u.year}</span></span><button className="btn-ghost btn-sm" aria-label="remove" onClick={() => remove(u.id)}><UserMinus size={14} /></button></li>)}{roster.length === 0 && <li><Empty title={tr('ยังไม่มีนักศึกษา', 'No students')} /></li>}</ul>
        </div>)}
      {tab === 'assignments' && <ul className="space-y-2">{as.map(a => <li key={a.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-700"><span><b>{a.title}</b><span className="block text-xs text-slate-500">{db.submissions.filter(s => s.assignmentId === a.id).length} {tr('ส่งแล้ว', 'submissions')}</span></span><StatusBadge s={a.status} /></li>)}{as.length === 0 && <Empty title={tr('ยังไม่มีงาน', 'No assignments')} />}</ul>}
      {tab === 'skills' && <div className="flex flex-wrap gap-1.5">{c.skillIds.map(k => <Badge key={k} tone="indigo">{db.skills.find(s => s.id === k)?.name}</Badge>)}{!c.skillIds.length && <p className="muted">—</p>}</div>}
      {tab === 'analytics' && (
        <div className="grid gap-4 sm:grid-cols-2"><Card title={tr('อัตราการส่งงาน', 'Submission rate')}><p className="text-3xl font-bold">{as.length && roster.length ? Math.round((subs.filter(s => s.status !== 'draft').length / (as.length * roster.length)) * 100) : 0}%</p><Progress value={as.length && roster.length ? (subs.filter(s => s.status !== 'draft').length / (as.length * roster.length)) * 100 : 0} label="rate" /></Card>
          <Card title={tr('คะแนนเฉลี่ย (ที่ตรวจแล้ว)', 'Average score (graded)')}><p className="text-3xl font-bold">{Math.round(avg)}%</p><p className="muted">{graded.length} {tr('งานที่ตรวจแล้ว', 'graded')}</p></Card></div>)}
      {node}
      <span className="hidden"><Trash2 /></span>
    </Drawer>
  )
}
