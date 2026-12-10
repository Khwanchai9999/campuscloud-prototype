import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Archive, BookOpen, Copy, Edit3, Lock, Plus, Send, Trash2 } from 'lucide-react'
import { useApp, useUser } from '../../lib/store'
import { Badge, Card, ChipSelect, Empty, Field, Modal, Notice, Pagination, Progress, SearchBox, Segmented, Select, StatusBadge, TagInput, TextArea, TextInput, Toggle, useConfirm, usePaged } from '../../components/ui'
import { fmtDate, toInputDate, uid } from '../../lib/util'
import { pushNotif } from '../../lib/actions'
import type { Assignment, SubMethod } from '../../lib/types'
import { Masthead, Panel } from '../../components/viz'

const METHODS: { id: SubMethod; th: string; en: string }[] = [{ id: 'deployment', th: 'Deployment ใน CampusCloud', en: 'CampusCloud deployment' }, { id: 'github', th: 'ลิงก์ GitHub', en: 'GitHub link' }, { id: 'website', th: 'ลิงก์เว็บไซต์', en: 'Website link' }, { id: 'file', th: 'อัปโหลดไฟล์', en: 'File upload' }, { id: 'text', th: 'ข้อความ', en: 'Text' }]

export default function ManageAssignments() {
  const { db, update, tr, toast, lang } = useApp(); const me = useUser(); const [sp, setSp] = useSearchParams(); const [ask, node] = useConfirm()
  const [q, setQ] = useState(''); const [course, setCourse] = useState(sp.get('course') ?? ''); const [st, setSt] = useState('')
  const [edit, setEdit] = useState<Assignment | 'new' | null>(sp.get('new') ? 'new' : null)
  useEffect(() => { if (sp.get('new')) { const n = new URLSearchParams(sp); n.delete('new'); setSp(n, { replace: true }) } }, []) // eslint-disable-line
  const courses = db.courses.filter(c => c.instructorId === me.id)
  const rows = db.assignments.filter(a => courses.some(c => c.id === a.courseId) && (!course || a.courseId === course) && (!st || a.status === st) && (!q || a.title.toLowerCase().includes(q.toLowerCase())))
  const pg = usePaged(rows, 8)
  const setStatus = (a: Assignment, s: Assignment['status']) => { update(d => { const x = d.assignments.find(y => y.id === a.id)!; x.status = s; if (s === 'published') { const c = d.courses.find(y => y.id === a.courseId)!; c.studentIds.forEach(sid => pushNotif(d, sid, { type: 'assignment', title: 'มีงานใหม่', body: a.title, link: '/app/assignments' })) } }); toast(tr('อัปเดตสถานะแล้ว', 'Status updated')) }
  const dup = (a: Assignment) => { update(d => { d.assignments.push({ ...a, id: uid('as'), title: a.title + ' (copy)', status: 'draft' }) }); toast(tr('ทำสำเนาเป็น Draft แล้ว', 'Duplicated as draft')) }
  const del = async (a: Assignment) => { const n = db.submissions.filter(s => s.assignmentId === a.id && s.status !== 'draft').length; if (n > 0) { toast(tr('มีงานที่ส่งแล้ว — ลบไม่ได้ ให้ใช้ Archive แทน', 'Has submissions — archive instead'), 'info'); return } if (await ask({ title: tr('ลบงานนี้?', 'Delete assignment?'), danger: true, body: tr('ลบถาวรและย้อนกลับไม่ได้', 'This cannot be undone.') })) { update(d => { d.assignments = d.assignments.filter(x => x.id !== a.id); d.submissions = d.submissions.filter(s => s.assignmentId !== a.id) }); toast(tr('ลบแล้ว', 'Deleted'), 'info') } }
  const [view, setView] = useState<'board' | 'list'>('board')
  const prog = (a: Assignment) => { const total = db.courses.find(c => c.id === a.courseId)?.studentIds.length ?? 0; const n = db.submissions.filter(s => s.assignmentId === a.id && !['draft', 'not_submitted'].includes(s.status)).length; return { n, total, pct: total ? Math.min(100, n / total * 100) : 0 } }
  const upcoming = db.assignments.filter(a => courses.some(c => c.id === a.courseId) && a.status === 'published' && +new Date(a.due) > Date.now()).sort((a, b) => +new Date(a.due) - +new Date(b.due)).slice(0, 4)
  const actions = (a: Assignment) => (<div className="flex flex-wrap gap-1">{a.status === 'draft' && <button className="btn-primary btn-sm" onClick={() => setStatus(a, 'published')}><Send size={13} />{tr('เผยแพร่', 'Publish')}</button>}{a.status === 'published' && <button className="btn-outline btn-sm" onClick={() => setStatus(a, 'closed')}><Lock size={13} />{tr('ปิดรับ', 'Close')}</button>}{a.status === 'closed' && <button className="btn-outline btn-sm" onClick={() => setStatus(a, 'published')}>{tr('เปิดใหม่', 'Reopen')}</button>}
              <button className="btn-ghost btn-sm" aria-label="edit" onClick={() => setEdit(a)}><Edit3 size={14} /></button><button className="btn-ghost btn-sm" aria-label="duplicate" onClick={() => dup(a)}><Copy size={14} /></button>{a.status !== 'archived' && <button className="btn-ghost btn-sm" aria-label="archive" onClick={() => setStatus(a, 'archived')}><Archive size={14} /></button>}<button className="btn-ghost btn-sm text-err" aria-label="delete" onClick={() => del(a)}><Trash2 size={14} /></button></div>)
  return (
    <div>
      <Masthead icon={<BookOpen size={20} />} accent="#0D9488" title={tr('จัดการงานที่มอบหมาย', 'Assignment management')} desc={tr('กระดานติดตามงานตั้งแต่ฉบับร่างจนปิดรับ', 'Track every assignment from draft to closed.')} actions={<><Segmented label="view" value={view} onChange={setView} options={[{ id: 'board', label: tr('กระดาน', 'Board') }, { id: 'list', label: tr('รายการ', 'List') }]} /><button className="btn-primary" onClick={() => setEdit('new')}><Plus size={16} />{tr('สร้างงาน', 'Create assignment')}</button></>} />
      <Panel className="mb-4" title={tr('กำหนดส่งที่ใกล้ถึง', 'Upcoming deadlines')}>
        {upcoming.length === 0 ? <p className="muted">{tr('ไม่มีงานที่เปิดรับและยังไม่ถึงกำหนด', 'No open assignments ahead of their deadline.')}</p> : <ol className="flex gap-3 overflow-x-auto pb-1">{upcoming.map(a => { const n = Math.ceil((+new Date(a.due) - Date.now()) / 864e5); return <li key={a.id} className="min-w-[13rem] flex-1 border-t-2 border-teal-500 pt-2"><p className="text-xs font-semibold text-teal-700 dark:text-teal-300">{tr(`อีก ${n} วัน`, `in ${n} day(s)`)} · {fmtDate(a.due, lang)}</p><p className="truncate text-sm font-medium">{a.title}</p><Progress value={prog(a).pct} label={`${a.title} submitted`} /><p className="mt-1 text-xs text-slate-500">{prog(a).n}/{prog(a).total} {tr('ส่งแล้ว', 'submitted')}</p></li> })}</ol>}
      </Panel>
      <div className="mb-4 flex flex-wrap gap-3"><SearchBox className="min-w-[14rem] flex-1" value={q} onChange={setQ} placeholder={tr('ค้นหางาน…', 'Search…')} />
        <div className="w-56"><Select aria-label="course" value={course} onChange={e => setCourse(e.target.value)}><option value="">{tr('ทุกรายวิชา', 'All courses')}</option>{courses.map(c => <option key={c.id} value={c.id}>{c.code} {c.name}</option>)}</Select></div>
        <div className="w-40"><Select aria-label="status" value={st} onChange={e => setSt(e.target.value)}><option value="">{tr('ทุกสถานะ', 'All')}</option>{['draft', 'published', 'closed', 'archived'].map(s => <option key={s} value={s}>{s}</option>)}</Select></div></div>
      {rows.length === 0 ? <Empty title={tr('ไม่พบงาน', 'No assignments')} action={<button className="btn-primary" onClick={() => setEdit('new')}>{tr('สร้างงาน', 'Create')}</button>} /> : view === 'list' ? (
        <Card pad={false}><ul className="divide-y divide-slate-100 dark:divide-slate-800">{pg.slice.map(a => { const c = db.courses.find(x => x.id === a.courseId)!; const subs = db.submissions.filter(s => s.assignmentId === a.id && !['draft', 'not_submitted'].includes(s.status)).length; return (
          <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 p-4"><div className="min-w-0 flex-1"><p className="font-medium">{a.title}</p><p className="text-xs text-slate-500">{c.code} · {tr('กำหนดส่ง', 'due')} {fmtDate(a.due, lang)} · {a.max} {tr('คะแนน', 'pts')} · {subs}/{c.studentIds.length} {tr('ส่งแล้ว', 'submitted')}</p></div><StatusBadge s={a.status} />
            {actions(a)}</li>) })}</ul><div className="px-4 pb-3"><Pagination {...pg} /></div></Card>) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">{(['draft', 'published', 'closed', 'archived'] as const).map(col => { const items = rows.filter(a => a.status === col); return (
          <section key={col} aria-label={col} className="rounded-2xl border border-slate-200/70 bg-white/40 p-3 dark:border-slate-800 dark:bg-white/[0.03]"><h2 className="mb-2 flex items-center justify-between text-sm font-semibold"><StatusBadge s={col} /><span className="text-xs text-slate-500">{items.length}</span></h2>
            <ul className="space-y-2">{items.map(a => <li key={a.id} className="card p-3"><p className="text-sm font-semibold">{a.title}</p><p className="mb-2 text-xs text-slate-500">{db.courses.find(c => c.id === a.courseId)?.code} · {tr('กำหนดส่ง', 'due')} {fmtDate(a.due, lang)}</p><Progress value={prog(a).pct} label={`${a.title} progress`} /><p className="my-1 text-xs text-slate-500">{prog(a).n}/{prog(a).total} {tr('ส่งแล้ว', 'submitted')}</p>{actions(a)}</li>)}{items.length === 0 && <li className="py-4 text-center text-xs text-slate-400">{tr('ว่าง', 'Empty')}</li>}</ul></section>) })}</div>)}
      {edit && <Form a={edit === 'new' ? undefined : edit} courses={courses.map(c => ({ id: c.id, label: `${c.code} ${c.name}` }))} defCourse={course} onClose={() => setEdit(null)} />}
      {node}
    </div>
  )
}

function Form({ a, courses, defCourse, onClose }: { a?: Assignment; courses: { id: string; label: string }[]; defCourse: string; onClose: () => void }) {
  const { db, update, tr, toast } = useApp()
  const [f, setF] = useState<Assignment>(a ?? { id: uid('as'), courseId: defCourse || courses[0]?.id || '', title: '', desc: '', instructions: '', start: new Date().toISOString(), due: new Date(Date.now() + 7 * 864e5).toISOString(), max: 100, type: 'project', mode: 'individual', methods: ['github'], fileTypes: [], skillCats: [], skillIds: [], criteria: [{ name: 'Functionality', weight: 50 }, { name: 'Code quality', weight: 30 }, { name: 'Documentation', weight: 20 }], status: 'draft', allowLate: true, visibility: 'course' })
  const [err, setErr] = useState<Record<string, string>>({})
  const wsum = f.criteria.reduce((x, c) => x + (+c.weight || 0), 0)
  const save = (publish: boolean) => {
    const e: Record<string, string> = {}
    if (f.title.trim().length < 3) e.title = tr('ระบุชื่องาน', 'Title required')
    if (!f.courseId) e.course = tr('เลือกรายวิชา', 'Pick a course')
    if (new Date(f.due) <= new Date(f.start)) e.due = tr('กำหนดส่งต้องหลังวันเริ่ม', 'Due must be after start')
    if (f.max <= 0) e.max = tr('คะแนนเต็มต้องมากกว่า 0', 'Max must be > 0')
    if (!f.methods.length) e.methods = tr('เลือกวิธีส่งอย่างน้อย 1 แบบ', 'Pick at least one method')
    if (f.criteria.length && wsum !== 100) e.criteria = tr(`น้ำหนักรวมต้องเป็น 100 (ตอนนี้ ${wsum})`, `Weights must total 100 (now ${wsum})`)
    setErr(e); if (Object.keys(e).length) return
    const item = { ...f, status: publish ? 'published' as const : f.status }
    update(d => { const i = d.assignments.findIndex(x => x.id === item.id); if (i >= 0) d.assignments[i] = item; else d.assignments.push(item); if (publish && f.status !== 'published') d.courses.find(c => c.id === f.courseId)?.studentIds.forEach(sid => pushNotif(d, sid, { type: 'assignment', title: 'มีงานใหม่', body: item.title, link: '/app/assignments' })) })
    toast(publish ? tr('เผยแพร่แล้ว', 'Published') : tr('บันทึกแล้ว', 'Saved')); onClose()
  }
  return (
    <Modal open onClose={onClose} size="lg" title={a ? tr('แก้ไขงาน', 'Edit assignment') : tr('สร้างงาน', 'Create assignment')} footer={<><button className="btn-outline" onClick={onClose}>{tr('ยกเลิก', 'Cancel')}</button><button className="btn-outline" onClick={() => save(false)}>{tr('บันทึก', 'Save')}</button><button className="btn-primary" onClick={() => save(true)}>{tr('บันทึกและเผยแพร่', 'Save & publish')}</button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={tr('รายวิชา', 'Course')} required error={err.course}><Select value={f.courseId} onChange={e => setF({ ...f, courseId: e.target.value })}>{courses.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}</Select></Field>
        <Field label={tr('ชื่องาน', 'Title')} required error={err.title}><TextInput value={f.title} onChange={e => setF({ ...f, title: e.target.value })} /></Field>
        <Field label={tr('คำอธิบาย', 'Description')} className="sm:col-span-2"><TextArea value={f.desc} onChange={e => setF({ ...f, desc: e.target.value })} /></Field>
        <Field label={tr('คำสั่ง/รายละเอียดการส่ง', 'Instructions')} className="sm:col-span-2"><TextArea value={f.instructions} onChange={e => setF({ ...f, instructions: e.target.value })} /></Field>
        <Field label={tr('วันเริ่ม', 'Start')}><TextInput type="date" value={toInputDate(f.start)} onChange={e => e.target.value && setF({ ...f, start: new Date(e.target.value).toISOString() })} /></Field>
        <Field label={tr('กำหนดส่ง', 'Due')} error={err.due}><TextInput type="date" value={toInputDate(f.due)} onChange={e => e.target.value && setF({ ...f, due: new Date(e.target.value).toISOString() })} /></Field>
        <Field label={tr('คะแนนเต็ม', 'Max score')} error={err.max}><TextInput type="number" value={f.max} onChange={e => setF({ ...f, max: +e.target.value })} /></Field>
        <Field label={tr('รูปแบบ', 'Mode')}><Select value={f.mode} onChange={e => setF({ ...f, mode: e.target.value as Assignment['mode'] })}><option value="individual">{tr('เดี่ยว', 'Individual')}</option><option value="team">{tr('ทีม', 'Team')}</option></Select></Field>
        <Field label={tr('วิธีส่งงาน', 'Submission methods')} error={err.methods} className="sm:col-span-2"><ChipSelect options={METHODS.map(m => ({ id: m.id, label: tr(m.th, m.en) }))} value={f.methods} onChange={v => setF({ ...f, methods: v as SubMethod[] })} /></Field>
        {f.methods.includes('file') && <Field label={tr('ชนิดไฟล์ที่รับ', 'Accepted file types')} className="sm:col-span-2"><TagInput value={f.fileTypes} onChange={v => setF({ ...f, fileTypes: v })} placeholder="pdf, png, zip…" /></Field>}
        <Field label={tr('ทักษะที่เกี่ยวข้อง', 'Related skills')} className="sm:col-span-2" hint={tr('ใช้เสนอทักษะตอนตรวจงาน — ผู้ตรวจเป็นผู้ยืนยัน ไม่ใช่ระบบ', 'Used when assessing — the instructor verifies, not the system.')}><ChipSelect options={db.skills.slice(0, 70).map(s => ({ id: s.id, label: s.name }))} value={f.skillIds} onChange={v => setF({ ...f, skillIds: v })} /></Field>
        <div className="sm:col-span-2"><p className="mb-1 text-sm font-medium">{tr('เกณฑ์การประเมิน (น้ำหนักรวม 100)', 'Criteria (weights total 100)')}</p>
          {f.criteria.map((c, i) => <div key={i} className="mb-2 flex gap-2"><TextInput aria-label="criterion" value={c.name} onChange={e => setF({ ...f, criteria: f.criteria.map((x, j) => j === i ? { ...x, name: e.target.value } : x) })} /><TextInput aria-label="weight" className="!w-24" type="number" value={c.weight} onChange={e => setF({ ...f, criteria: f.criteria.map((x, j) => j === i ? { ...x, weight: +e.target.value } : x) })} /><button className="btn-ghost" aria-label="remove" onClick={() => setF({ ...f, criteria: f.criteria.filter((_, j) => j !== i) })}><Trash2 size={14} /></button></div>)}
          <button className="btn-outline btn-sm" onClick={() => setF({ ...f, criteria: [...f.criteria, { name: '', weight: 0 }] })}><Plus size={13} />{tr('เพิ่มเกณฑ์', 'Add criterion')}</button><span className={`ml-3 text-sm ${wsum === 100 ? 'text-ok' : 'text-err'}`}>{wsum}/100</span>{err.criteria && <p className="mt-1 text-xs text-err">{err.criteria}</p>}</div>
        <Toggle checked={f.allowLate} onChange={v => setF({ ...f, allowLate: v })} label={tr('รับงานล่าช้า', 'Allow late submissions')} />
      </div>
      <Notice tone="blue">{tr('ข้อมูลทั้งหมดเก็บในเครื่องนี้ (สาธิต)', 'All data is stored locally (demo).')}</Notice><span className="hidden"><Badge>x</Badge></span>
    </Modal>
  )
}
