import { useState } from 'react'
import { Download, Edit3, Plus, Upload, Users as UsersIcon } from 'lucide-react'
import { useApp } from '../../lib/store'
import { Badge, Card, Empty, Field, FileInput, Modal, Notice, Pagination, SearchBox, Select, SortTh, StatusBadge, TableWrap, TextInput, useConfirm, usePaged, useSort, Avatar, Drawer, Tabs } from '../../components/ui'
import { download, isEmail, parseCSV, toCSV, uid } from '../../lib/util'
import type { User } from '../../lib/types'
import { BarList, Columns, Donut, Masthead, Panel } from '../../components/viz'

export default function Users() {
  const { db, update, tr, toast, audit } = useApp(); const [ask, node] = useConfirm()
  const [q, setQ] = useState(''); const [role, setRole] = useState(''); const [dept, setDept] = useState(''); const [acc, setAcc] = useState('')
  const [view, setView] = useState('accounts'); const [edit, setEdit] = useState<User | 'new' | null>(null); const [imp, setImp] = useState(false)
  const rows = db.users.filter(u => (!role || u.role === role) && (!dept || u.deptId === dept) && (!acc || u.account === acc) && (!q || (u.name + u.nameEn + u.email + (u.sid ?? '')).toLowerCase().includes(q.toLowerCase())))
  const { sort, setSort, sorted } = useSort(rows, { k: 'name', dir: 1 }, (u, k) => String((u as unknown as Record<string, unknown>)[k] ?? '').toLowerCase())
  const pg = usePaged(sorted, 10)
  const flip = async (u: User) => { const off = u.account === 'active'; if (off && !(await ask({ title: tr('ปิดใช้งานบัญชี?', 'Deactivate account?'), body: u.name, danger: true }))) return; update(d => { const x = d.users.find(y => y.id === u.id)!; x.account = off ? 'inactive' : 'active' }); audit(`${off ? 'ปิด' : 'เปิด'}ใช้งานบัญชี ${u.email}`); toast(off ? tr('ปิดใช้งานแล้ว', 'Deactivated') : tr('เปิดใช้งานแล้ว', 'Activated'), 'info') }
  const exp = () => { download('users.csv', toCSV([['id', 'role', 'name', 'email', 'student id', 'dept', 'status'], ...rows.map(u => [u.id, u.role, u.name, u.email, u.sid ?? '', u.deptId, u.account])]), 'text/csv'); audit('ส่งออกรายชื่อผู้ใช้ (CSV)') }
  return (
    <div>
      <Masthead icon={<UsersIcon size={20} />} accent="#2563EB" title={tr('จัดการผู้ใช้', 'User management')} desc={tr('บัญชีทั้งหมดเป็นข้อมูลสมมติ', 'All accounts are fictional.')} stats={[[tr('บัญชี', 'Accounts'), db.users.length], [tr('ปิดใช้งาน', 'Inactive'), db.users.filter(u => u.account !== 'active').length]]} actions={<><button className="btn-outline" onClick={() => setImp(true)}><Upload size={16} />{tr('นำเข้า CSV', 'Import CSV')}</button><button className="btn-outline" onClick={exp}><Download size={16} />{tr('ส่งออก', 'Export')}</button><button className="btn-primary" onClick={() => setEdit('new')}><Plus size={16} />{tr('เพิ่มผู้ใช้', 'Add user')}</button></>} />
      <Tabs value={view} onChange={setView} tabs={[{ id: 'accounts', label: tr('บัญชีผู้ใช้', 'Accounts') }, { id: 'records', label: tr('ระเบียนนักศึกษา', 'Student records') }]} />
      {view === 'records' ? <StudentRecords /> : <>
      <div className="mb-4 grid gap-4 lg:grid-cols-2">
        <Panel title={tr('สัดส่วนบทบาท', 'Roles')}><Donut label="roles" items={(['student', 'instructor', 'admin'] as const).map(r => ({ label: r, value: db.users.filter(u => u.role === r).length }))} /></Panel>
        <Panel title={tr('ผู้ใช้ตามสาขา (กดเพื่อกรอง)', 'Users by department (click to filter)')}><BarList picked={dept} onPick={id => setDept(dept === id ? '' : id)} items={db.depts.map(d => ({ id: d.id, label: d.name, value: db.users.filter(u => u.deptId === d.id).length }))} /></Panel>
      </div>
      <div className="mb-4 flex flex-wrap gap-3"><SearchBox className="min-w-[14rem] flex-1" value={q} onChange={setQ} placeholder={tr('ค้นหาชื่อ อีเมล รหัส…', 'Search…')} />
        <div className="w-36"><Select aria-label="role" value={role} onChange={e => setRole(e.target.value)}><option value="">{tr('ทุกบทบาท', 'All roles')}</option><option value="student">Student</option><option value="instructor">Instructor</option><option value="admin">Admin</option></Select></div>
        <div className="w-48"><Select aria-label="dept" value={dept} onChange={e => setDept(e.target.value)}><option value="">{tr('ทุกสาขา', 'All depts')}</option>{db.depts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</Select></div>
        <div className="w-36"><Select aria-label="status" value={acc} onChange={e => setAcc(e.target.value)}><option value="">{tr('ทุกสถานะ', 'All')}</option><option value="active">Active</option><option value="inactive">Inactive</option></Select></div></div>
      {rows.length === 0 ? <Empty title={tr('ไม่พบผู้ใช้', 'No users')} /> : <Card pad={false}><TableWrap><table className="w-full text-sm"><thead><tr><SortTh k="name" sort={sort} setSort={setSort} label={tr('ชื่อ', 'Name')} /><SortTh k="role" sort={sort} setSort={setSort} label="Role" /><th className="th">{tr('อีเมล (สมมติ)', 'Email (fictional)')}</th><th className="th">{tr('สาขา', 'Dept')}</th><th className="th">{tr('สถานะ', 'Status')}</th><th className="th" /></tr></thead>
        <tbody>{pg.slice.map(u => <tr key={u.id}><td className="td whitespace-nowrap"><b>{u.name}</b>{u.sid && <span className="block text-xs text-slate-500">{u.sid}</span>}</td><td className="td"><Badge tone={u.role === 'admin' ? 'purple' : u.role === 'instructor' ? 'blue' : 'teal'}>{u.role}</Badge></td><td className="td">{u.email}</td><td className="td">{db.depts.find(d => d.id === u.deptId)?.name}</td><td className="td"><StatusBadge s={u.account} /></td><td className="td whitespace-nowrap text-right"><button className="btn-ghost btn-sm" aria-label="edit" onClick={() => setEdit(u)}><Edit3 size={14} /></button><button className="btn-outline btn-sm" onClick={() => flip(u)}>{u.account === 'active' ? tr('ปิดใช้งาน', 'Deactivate') : tr('เปิดใช้งาน', 'Activate')}</button></td></tr>)}</tbody></table></TableWrap><div className="px-4 pb-3"><Pagination {...pg} /></div></Card>}
      </>}
      {edit && <Form u={edit === 'new' ? undefined : edit} onClose={() => setEdit(null)} />}
      {imp && <ImportModal onClose={() => setImp(false)} />}
      {node}
    </div>
  )
}

function Form({ u, onClose }: { u?: User; onClose: () => void }) {
  const { db, update, tr, toast, audit } = useApp()
  const [f, setF] = useState({ name: u?.name ?? '', nameEn: u?.nameEn ?? '', email: u?.email ?? '', role: u?.role ?? 'student', deptId: u?.deptId ?? db.depts[0].id, sid: u?.sid ?? '', year: u?.year ?? 1 }); const [err, setErr] = useState<Record<string, string>>({})
  const save = () => {
    const e: Record<string, string> = {}
    if (f.name.trim().length < 2) e.name = tr('ระบุชื่อ', 'Name required')
    if (!isEmail(f.email)) e.email = tr('อีเมลไม่ถูกต้อง', 'Invalid email'); else if (db.users.some(x => x.id !== u?.id && x.email.toLowerCase() === f.email.toLowerCase())) e.email = tr('อีเมลนี้ถูกใช้แล้ว', 'Email already used')
    if (f.role === 'student' && f.sid && db.users.some(x => x.id !== u?.id && x.sid === f.sid)) e.sid = tr('รหัสนักศึกษาซ้ำ', 'Duplicate student ID')
    setErr(e); if (Object.keys(e).length) return
    update(d => { if (u) Object.assign(d.users.find(x => x.id === u.id)!, f, { nameEn: f.nameEn || f.name }); else d.users.push({ id: uid('u'), account: 'active', hue: Math.floor(Math.random() * 360), ...f, nameEn: f.nameEn || f.name, sid: f.role === 'student' ? f.sid : undefined, interests: [] }) })
    audit(`${u ? 'แก้ไข' : 'เพิ่ม'}ผู้ใช้ ${f.email}`); toast(tr('บันทึกแล้ว', 'Saved')); onClose()
  }
  return (
    <Modal open onClose={onClose} title={u ? tr('แก้ไขผู้ใช้', 'Edit user') : tr('เพิ่มผู้ใช้', 'Add user')} footer={<><button className="btn-outline" onClick={onClose}>{tr('ยกเลิก', 'Cancel')}</button><button className="btn-primary" onClick={save}>{tr('บันทึก', 'Save')}</button></>}>
      <div className="grid gap-4 sm:grid-cols-2"><Field label={tr('ชื่อ', 'Name')} required error={err.name}><TextInput value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></Field><Field label={tr('ชื่ออังกฤษ', 'English name')}><TextInput value={f.nameEn} onChange={e => setF({ ...f, nameEn: e.target.value })} /></Field>
        <Field label={tr('อีเมล (สมมติ)', 'Email (fictional)')} required error={err.email}><TextInput value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /></Field>
        <Field label="Role"><Select value={f.role} onChange={e => setF({ ...f, role: e.target.value as User['role'] })}><option value="student">Student</option><option value="instructor">Instructor</option><option value="admin">Admin</option></Select></Field>
        <Field label={tr('สาขา', 'Department')}><Select value={f.deptId} onChange={e => setF({ ...f, deptId: e.target.value })}>{db.depts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</Select></Field>
        {f.role === 'student' && <><Field label={tr('รหัสนักศึกษา (สมมติ)', 'Student ID')} error={err.sid}><TextInput value={f.sid} onChange={e => setF({ ...f, sid: e.target.value })} placeholder="DEMO-67001" /></Field><Field label={tr('ชั้นปี', 'Year')}><Select value={f.year} onChange={e => setF({ ...f, year: +e.target.value })}>{[1, 2, 3, 4].map(y => <option key={y}>{y}</option>)}</Select></Field></>}</div>
      <div className="mt-3"><Notice tone="blue">{tr('ไม่มีการตั้งรหัสผ่านจริงในต้นแบบนี้', 'No real password is set in this prototype.')}</Notice></div>
    </Modal>
  )
}

function ImportModal({ onClose }: { onClose: () => void }) {
  const { db, update, tr, toast, audit } = useApp(); const [rows, setRows] = useState<{ n: string; e: string; r: string; ok: boolean; why?: string }[]>([])
  const onFile = (fs: { name: string; dataUrl?: string }[]) => { const f = fs[0]; if (!f?.dataUrl) return; const g = parseCSV(decodeURIComponent(escape(atob(f.dataUrl.split(',')[1] ?? '')))).slice(1); const seen = new Set<string>()
    setRows(g.map(r => { const [n = '', e = '', ro = 'student'] = r.map(x => x.trim()); let why: string | undefined; if (!n) why = 'no name'; else if (!isEmail(e)) why = 'bad email'; else if (db.users.some(u => u.email.toLowerCase() === e.toLowerCase()) || seen.has(e.toLowerCase())) why = 'duplicate'; else if (!['student', 'instructor', 'admin'].includes(ro)) why = 'bad role'; seen.add(e.toLowerCase()); return { n, e, r: ro, ok: !why, why } })) }
  const ok = rows.filter(r => r.ok)
  return (
    <Modal open onClose={onClose} size="lg" title={tr('นำเข้าผู้ใช้จาก CSV', 'Import users from CSV')} footer={<><button className="btn-outline" onClick={onClose}>{tr('ปิด', 'Close')}</button><button className="btn-primary" disabled={!ok.length} onClick={() => { update(d => ok.forEach(r => d.users.push({ id: uid('u'), role: r.r as User['role'], name: r.n, nameEn: r.n, email: r.e, account: 'active', deptId: d.depts[0].id, hue: 200, interests: [] }))); audit(`นำเข้าผู้ใช้ ${ok.length} ราย`); toast(tr(`นำเข้า ${ok.length} ราย`, `${ok.length} imported`)); onClose() }}>{tr(`นำเข้า ${ok.length} ราย`, `Import ${ok.length}`)}</button></>}>
      <p className="muted mb-2">{tr('คอลัมน์: name, email, role', 'Columns: name, email, role')}</p><button className="btn-ghost btn-sm mb-2" onClick={() => download('users_template.csv', 'name,email,role\nสมชาย ตัวอย่าง,somchai@demo.example.edu,student', 'text/csv')}><Download size={13} />{tr('แม่แบบ', 'Template')}</button><FileInput accept=".csv" onFiles={onFile} />
      {rows.length > 0 && <div className="mt-3 max-h-56 overflow-auto text-sm">{rows.map((r, i) => <p key={i} className={r.ok ? '' : 'text-err'}>{r.ok ? '✓' : '✗'} {r.n} · {r.e} · {r.r} {r.why && `(${r.why})`}</p>)}</div>}
    </Modal>
  )
}

function StudentRecords() {
  const { db, tr } = useApp(); const [q, setQ] = useState(''); const [year, setYear] = useState(''); const [sid, setSid] = useState<string | null>(null)
  const students = db.users.filter(u => u.role === 'student')
  const rows = students.filter(u => (!year || String(u.year) === year) && (!q || (u.name + u.nameEn + (u.sid ?? '')).toLowerCase().includes(q.toLowerCase()))); const pg = usePaged(rows, 9)
  const facts = (id: string): [string, number][] => [[tr('ผลงาน', 'Projects'), db.projects.filter(p => p.studentId === id && !p.archived).length], [tr('ทักษะมีหลักฐาน', 'Evidenced skills'), db.studentSkills.filter(x => x.studentId === id && x.evidences.some(e => e.confirmed)).length], [tr('งานที่ส่ง', 'Submissions'), db.submissions.filter(s => s.studentId === id && !['draft', 'not_submitted'].includes(s.status)).length]]
  const u = students.find(x => x.id === sid)
  return (
    <div>
      <div className="mb-4 grid gap-4 lg:grid-cols-[1fr_18rem]">
        <Panel title={tr('นักศึกษาตามชั้นปี', 'Students by year')}><Columns label="students by year" items={[1, 2, 3, 4].map(y => ({ label: `${tr('ปี', 'Y')}${y}`, value: students.filter(s => s.year === y).length }))} /></Panel>
        <div className="space-y-3"><SearchBox value={q} onChange={setQ} placeholder={tr('ค้นหาชื่อ/รหัส…', 'Search name / ID…')} /><Select aria-label="year" value={year} onChange={e => setYear(e.target.value)}><option value="">{tr('ทุกชั้นปี', 'All years')}</option>{[1, 2, 3, 4].map(y => <option key={y} value={y}>{y}</option>)}</Select><p className="muted">{tr('ไม่แสดง GPA และไม่จัดอันดับนักศึกษา', 'No GPA shown, no ranking of students.')}</p></div>
      </div>
      {rows.length === 0 ? <Empty title={tr('ไม่พบนักศึกษา', 'No students')} /> : <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{pg.slice.map(s => <li key={s.id}><button onClick={() => setSid(s.id)} className="card w-full p-4 text-left"><span className="flex items-center gap-3"><Avatar name={s.name} hue={s.hue} /><span className="min-w-0 flex-1"><b className="block truncate">{s.name}</b><span className="text-xs text-slate-500">{s.sid} · {tr('ปี', 'Year')} {s.year}</span></span><StatusBadge s={s.account} /></span><span className="mt-3 grid grid-cols-3 gap-2 text-center">{facts(s.id).map(([k, v]) => <span key={k} className="rounded-lg bg-violet-50 p-2 dark:bg-white/5"><b className="block">{v}</b><span className="text-[10px] text-slate-500">{k}</span></span>)}</span></button></li>)}</ul>}
      <Pagination {...pg} />
      <Drawer open={!!u} onClose={() => setSid(null)} title={u?.name ?? ''}>{u && <dl className="grid grid-cols-[8rem_1fr] gap-y-2 text-sm">{[[tr('รหัส', 'Student ID'), u.sid], [tr('อีเมล', 'Email'), u.email], [tr('สาขา', 'Department'), db.depts.find(d => d.id === u.deptId)?.name], [tr('หลักสูตร', 'Program'), u.program], [tr('ปีที่เข้า', 'Admitted'), u.admissionYear], [tr('สถานะ', 'Status'), u.academicStatus], [tr('รายวิชา', 'Courses'), db.courses.filter(c => c.studentIds.includes(u.id)).map(c => c.code).join(', ') || '—'], ...facts(u.id)].map(([k, v]) => <div key={String(k)} className="contents"><dt className="text-slate-500">{k}</dt><dd className="break-words">{v ?? '—'}</dd></div>)}</dl>}</Drawer>
    </div>
  )
}
