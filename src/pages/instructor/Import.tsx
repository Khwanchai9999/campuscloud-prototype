import { useMemo, useState } from 'react'
import { Download, FileUp, Upload } from 'lucide-react'
import { useApp, useUser } from '../../lib/store'
import { Badge, Card, Field, FileInput, Notice, Radio, Select, Stepper, TableWrap, Toggle, Progress } from '../../components/ui'
import { Donut, Masthead, Panel } from '../../components/viz'
import { download, parseCSV, toCSV, uid, fmtDate } from '../../lib/util'
import { pushNotif } from '../../lib/actions'
import type { Submission } from '../../lib/types'

const TYPES = [
  { id: 'assign', th: 'ผลงาน/คะแนนจากงานที่มอบหมาย', en: 'Assignment records & scores', fields: ['studentId', 'name', 'email', 'title', 'score', 'feedback', 'link', 'submittedAt'], req: ['title'] },
  { id: 'roster', th: 'รายชื่อนักศึกษา', en: 'Student roster', fields: ['studentId', 'name', 'email'], req: [] as string[] },
  { id: 'skill', th: 'ผลการประเมินทักษะ', en: 'Skill assessment results', fields: ['studentId', 'name', 'email', 'skill', 'note'], req: ['skill'] },
] as const
const LABEL: Record<string, string> = { studentId: 'Student ID', name: 'Name', email: 'Email', title: 'Assignment / project title', score: 'Score', feedback: 'Feedback', link: 'Link (GitHub/URL)', submittedAt: 'Submitted at', skill: 'Skill', note: 'Note' }
const GUESS: Record<string, string[]> = { studentId: ['student id', 'studentid', 'รหัส', 'sid', 'id'], name: ['name', 'ชื่อ'], email: ['email', 'อีเมล', 'mail'], title: ['title', 'assignment', 'งาน', 'project'], score: ['score', 'grade', 'คะแนน', 'points'], feedback: ['feedback', 'comment', 'ฟีดแบ็ก'], link: ['link', 'url', 'github'], submittedAt: ['submitted', 'date', 'วันที่'], skill: ['skill', 'ทักษะ'], note: ['note', 'หมายเหตุ'] }
const TEMPLATES: Record<string, string> = {
  assign: 'student id,name,email,title,score,feedback,link,submitted at\nDEMO-67001,นภัสสร ใจดี,napatsorn.j@student.example.edu,Responsive Portfolio Site,88,ดีมาก,https://github.com/demo-user/portfolio,2026-09-10',
  roster: 'student id,name,email\nDEMO-67001,นภัสสร ใจดี,napatsorn.j@student.example.edu',
  skill: 'student id,name,email,skill,note\nDEMO-67001,นภัสสร ใจดี,napatsorn.j@student.example.edu,React,ผ่านการประเมินปฏิบัติ',
}
type Row = { idx: number; vals: Record<string, string>; sid?: string; issue?: 'unmatched' | 'missing' | 'dup' | 'badscore'; skip?: boolean }

async function readFile(file: { name: string; dataUrl?: string }): Promise<string[][]> {
  if (!file.dataUrl) throw new Error('empty')
  const b64 = file.dataUrl.split(',')[1] ?? ''
  if (/\.xlsx$/i.test(file.name)) {
    const bin = atob(b64); const buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const m: any = await import('read-excel-file/browser'); const fn = m.default ?? m.readSheet
    const rows = await fn(new Blob([buf])); return (rows as unknown[][]).map(r => r.map(c => (c == null ? '' : String(c))))
  }
  return parseCSV(decodeURIComponent(escape(atob(b64))))
}

export default function Import() {
  const { db, update, tr, toast } = useApp(); const me = useUser()
  const [step, setStep] = useState(0); const [type, setType] = useState<'assign' | 'roster' | 'skill'>('assign'); const [courseId, setCourseId] = useState(''); const [asgId, setAsgId] = useState('')
  const [fname, setFname] = useState(''); const [grid, setGrid] = useState<string[][]>([]); const [map, setMap] = useState<Record<string, number>>({}); const [err, setErr] = useState('')
  const [rows, setRows] = useState<Row[]>([]); const [skipBad, setSkipBad] = useState(true); const [overwrite, setOverwrite] = useState(false); const [result, setResult] = useState<{ imported: number; skipped: number } | null>(null)
  const T = TYPES.find(t => t.id === type)!; const courses = db.courses.filter(c => c.instructorId === me.id); const course = db.courses.find(c => c.id === courseId)
  const asgs = db.assignments.filter(a => a.courseId === courseId)
  const head = grid[0] ?? []
  const onFile = async (fs: { name: string; size: number; dataUrl?: string }[]) => {
    const f = fs[0]; setErr(''); if (!f) return
    if (!/\.(csv|xlsx)$/i.test(f.name)) { setErr(tr('รองรับเฉพาะ .csv และ .xlsx', 'Only .csv and .xlsx supported')); return }
    try { const g = (await readFile(f)).filter(r => r.some(c => c.trim())); if (g.length < 2) { setErr(tr('ไฟล์ไม่มีข้อมูล (ต้องมีหัวตารางและอย่างน้อย 1 แถว)', 'File needs a header and at least 1 row')); return }
      setGrid(g); setFname(f.name); const m: Record<string, number> = {}; T.fields.forEach(k => { const i = g[0].findIndex(h => GUESS[k].some(x => h.toLowerCase().trim().includes(x))); if (i >= 0) m[k] = i }); setMap(m)
    } catch { setErr(tr('อ่านไฟล์ไม่ได้ (ไฟล์อาจใหญ่เกิน 300 KB หรือเสียหาย)', 'Cannot read file (over 300 KB or corrupt)')) }
  }
  const build = () => {
    const get = (r: string[], k: string) => (map[k] !== undefined ? (r[map[k]] ?? '').trim() : '')
    const seen = new Set<string>()
    const out: Row[] = grid.slice(1).map((r, idx) => {
      const vals = Object.fromEntries(T.fields.map(k => [k, get(r, k)])); const sid = vals.studentId; const em = vals.email.toLowerCase(); const nm = vals.name
      const u = db.users.find(x => x.role === 'student' && ((sid && x.sid === sid) || (em && x.email.toLowerCase() === em) || (nm && (x.name === nm || x.nameEn.toLowerCase() === nm.toLowerCase()))))
      const row: Row = { idx: idx + 2, vals, sid: u?.id }
      const key = (u?.id ?? sid + em + nm) + '|' + (vals.title || vals.skill)
      if (T.req.some(k => !vals[k])) row.issue = 'missing'
      else if (!u) row.issue = 'unmatched'
      else if (seen.has(key)) row.issue = 'dup'
      else if (vals.score && (isNaN(+vals.score) || +vals.score < 0)) row.issue = 'badscore'
      seen.add(key); return row
    })
    setRows(out)
  }
  const stat = useMemo(() => ({ total: rows.length, ok: rows.filter(r => !r.issue).length, dup: rows.filter(r => r.issue === 'dup').length, missing: rows.filter(r => r.issue === 'missing').length, unmatched: rows.filter(r => r.issue === 'unmatched').length, bad: rows.filter(r => r.issue === 'badscore').length }), [rows])
  const doImport = () => {
    const use = rows.filter(r => !r.skip && (!r.issue || (!skipBad && r.issue === 'badscore' && r.sid)))
    let n = 0
    update(d => {
      use.forEach(r => {
        if (!r.sid) return
        if (type === 'roster') { const c = d.courses.find(x => x.id === courseId); if (c && !c.studentIds.includes(r.sid)) { c.studentIds.push(r.sid); n++ } return }
        if (type === 'skill') { const sk = d.skills.find(s => s.name.toLowerCase() === r.vals.skill.toLowerCase()); if (!sk) return; let ss = d.studentSkills.find(s => s.studentId === r.sid && s.skillId === sk.id); if (!ss) { ss = { id: uid('ss'), studentId: r.sid, skillId: sk.id, evidences: [], addedAt: new Date().toISOString(), contribution: '' }; d.studentSkills.push(ss) } ss.evidences.push({ id: uid('ev'), type: 'assessment', note: r.vals.note || 'Imported assessment', by: me.id, date: new Date().toISOString(), confirmed: true }); n++; return }
        let a = d.assignments.find(x => x.courseId === courseId && (x.id === asgId || x.title.toLowerCase() === r.vals.title.toLowerCase()))
        if (!a) { a = { id: uid('as'), courseId, title: r.vals.title, desc: 'Imported', instructions: '', start: new Date().toISOString(), due: new Date().toISOString(), max: 100, type: 'imported', mode: 'individual', methods: ['text'], fileTypes: [], skillCats: [], skillIds: [], criteria: [], status: 'closed', allowLate: false, visibility: 'course' }; d.assignments.push(a) }
        let s = d.submissions.find(x => x.assignmentId === a!.id && x.studentId === r.sid)
        if (s && !overwrite && s.status !== 'not_submitted') return
        const patch: Partial<Submission> = { status: r.vals.score ? 'graded' : 'submitted', score: r.vals.score ? +r.vals.score : undefined, feedback: r.vals.feedback, githubUrl: /github\.com/.test(r.vals.link) ? r.vals.link : '', externalUrl: /github\.com/.test(r.vals.link) ? '' : r.vals.link, submittedAt: r.vals.submittedAt ? new Date(r.vals.submittedAt).toISOString() : new Date().toISOString(), imported: true }
        if (s) Object.assign(s, patch, { version: s.version + 1 }); else d.submissions.push({ id: uid('sub'), assignmentId: a.id, studentId: r.sid, notes: 'Imported', deploymentId: '', externalUrl: '', githubUrl: '', text: '', files: [], role: '', team: [], version: 1, ...patch } as Submission)
        pushNotif(d, r.sid, { type: 'assignment', title: 'มีผลงานนำเข้าใหม่ (Private โดยค่าเริ่มต้น)', body: a.title, link: '/app/assignments' }); n++
      })
      d.imports.unshift({ id: uid('imp'), type: T.en, filename: fname, date: new Date().toISOString(), by: me.id, total: stat.total, valid: stat.ok, dup: stat.dup, missing: stat.missing, unmatched: stat.unmatched, imported: n })
    })
    setResult({ imported: n, skipped: stat.total - n }); setStep(7); toast(tr('นำเข้าเสร็จสิ้น (จำลอง)', 'Import complete (simulated)'))
  }
  const reset = () => { setStep(0); setGrid([]); setFname(''); setRows([]); setResult(null); setMap({}); setErr('') }
  const next = () => {
    setErr('')
    if (step === 0 && type !== 'skill' && !courseId) return setErr(tr('เลือกรายวิชา', 'Pick a course'))
    if (step === 1 && !grid.length) return setErr(tr('อัปโหลดไฟล์ก่อน', 'Upload a file first'))
    if (step === 2) { const miss = T.req.filter(k => map[k] === undefined); if (miss.length) return setErr(tr('ต้องจับคู่คอลัมน์: ', 'Map required: ') + miss.map(k => LABEL[k]).join(', ')); if (!['studentId', 'email', 'name'].some(k => map[k] !== undefined)) return setErr(tr('ต้องจับคู่อย่างน้อย 1 คอลัมน์ระบุตัวตน (รหัส/อีเมล/ชื่อ)', 'Map at least one identity column')); build() }
    setStep(step + 1)
  }
  const steps = [tr('ประเภทข้อมูล', 'Type'), tr('อัปโหลด', 'Upload'), tr('จับคู่คอลัมน์', 'Map'), tr('จับคู่นักศึกษา', 'Match'), tr('ตรวจปัญหา', 'Review'), tr('ตัวอย่าง', 'Preview'), tr('ยืนยัน', 'Confirm'), tr('สรุป', 'Summary')]
  return (
    <div>
      <Masthead icon={<FileUp size={20} />} accent="#DB2777" title={tr('นำเข้าข้อมูลแบบ Hybrid', 'Hybrid data import')} desc={tr('นำเข้าข้อมูลที่ส่งออกจาก Teams/LMS เป็น CSV หรือ XLSX — ไม่เชื่อมต่อ Microsoft Teams/Graph จริง (จุดเชื่อมต่อในอนาคต)', 'Import CSV/XLSX exported from Teams/LMS — no real Microsoft Teams/Graph connection (future integration point).')} stats={[[tr('นำเข้าแล้ว', 'Imported rows'), db.imports.reduce((n, i) => n + i.imported, 0)], [tr('รอบ', 'Runs'), db.imports.length]]} />
      <Notice tone="blue">{tr('ข้อมูลที่นำเข้าเป็น Private โดยค่าเริ่มต้น ไม่เข้า Portfolio สาธารณะ และนักศึกษาจะได้รับแจ้งเตือน', 'Imported records stay private by default, never go public, and students are notified.')}</Notice>
      <div className="my-5"><Stepper steps={steps} current={step} /></div>
      <Card>
        {step === 0 && <div className="space-y-4"><h2 className="font-semibold">{tr('1. เลือกประเภทข้อมูลที่จะนำเข้า', '1. Choose the import type')}</h2><Radio name="type" value={type} onChange={v => setType(v as 'assign' | 'roster' | 'skill')} options={TYPES.map(t => ({ id: t.id, label: tr(t.th, t.en) }))} />
          {type !== 'skill' && <div className="grid gap-4 sm:grid-cols-2"><Field label={tr('รายวิชา', 'Course')} required><Select value={courseId} onChange={e => { setCourseId(e.target.value); setAsgId('') }}><option value="">{tr('— เลือก —', '— select —')}</option>{courses.map(c => <option key={c.id} value={c.id}>{c.code} {c.name}</option>)}</Select></Field>
            {type === 'assign' && <Field label={tr('งาน (ไม่เลือก = จับคู่จากคอลัมน์ชื่องาน)', 'Assignment (blank = match by title column)')}><Select value={asgId} onChange={e => setAsgId(e.target.value)}><option value="">—</option>{asgs.map(a => <option key={a.id} value={a.id}>{a.title}</option>)}</Select></Field>}</div>}
          <button className="btn-outline btn-sm" onClick={() => download(`template_${type}.csv`, TEMPLATES[type], 'text/csv')}><Download size={14} />{tr('ดาวน์โหลดไฟล์ตัวอย่าง', 'Download sample template')}</button></div>}
        {step === 1 && <div className="space-y-3"><h2 className="font-semibold">{tr('2. อัปโหลดไฟล์ (.csv / .xlsx, ≤300 KB)', '2. Upload file (.csv / .xlsx, ≤300 KB)')}</h2><FileInput accept=".csv,.xlsx" onFiles={onFile} />{fname && <p className="text-sm text-ok">✓ {fname} — {grid.length - 1} {tr('แถวข้อมูล', 'data rows')}, {head.length} {tr('คอลัมน์', 'columns')}</p>}</div>}
        {step === 2 && <div className="space-y-3"><h2 className="font-semibold">{tr('3. จับคู่คอลัมน์', '3. Map columns')}</h2><p className="muted">{tr('ระบบเดาให้แล้ว แก้ได้', 'Auto-guessed — adjust as needed.')}</p><div className="grid gap-3 sm:grid-cols-2">{T.fields.map(k => <Field key={k} label={LABEL[k] + ((T.req as readonly string[]).includes(k) ? ' *' : '')}><Select value={map[k] ?? ''} onChange={e => setMap({ ...map, [k]: e.target.value === '' ? (undefined as unknown as number) : +e.target.value })}><option value="">{tr('— ไม่ใช้ —', '— none —')}</option>{head.map((h, i) => <option key={i} value={i}>{h}</option>)}</Select></Field>)}</div></div>}
        {step === 3 && <div><h2 className="mb-3 font-semibold">{tr('4. ผลการจับคู่นักศึกษา (รหัส → อีเมล → ชื่อ)', '4. Student matching (ID → email → name)')}</h2><div className="grid gap-3 sm:grid-cols-3"><Stat l={tr('จับคู่ได้', 'Matched')} v={rows.filter(r => r.sid).length} t="green" /><Stat l={tr('จับคู่ไม่ได้', 'Unmatched')} v={stat.unmatched} t="red" /><Stat l={tr('ทั้งหมด', 'Total')} v={stat.total} t="slate" /></div><p className="muted mt-3">{course && type === 'roster' ? tr('นักศึกษาที่จับคู่ได้จะถูกเพิ่มในรายวิชา', 'Matched students will be added to the course.') : ''}</p></div>}
        {step === 4 && <div className="space-y-3"><h2 className="font-semibold">{tr('5. ตรวจปัญหา', '5. Review issues')}</h2><div className="grid gap-3 sm:grid-cols-4"><Stat l={tr('ใช้ได้', 'Valid')} v={stat.ok} t="green" /><Stat l={tr('ซ้ำ', 'Duplicate')} v={stat.dup} t="amber" /><Stat l={tr('ข้อมูลขาด', 'Missing')} v={stat.missing} t="amber" /><Stat l={tr('จับคู่ไม่ได้/คะแนนผิด', 'Unmatched/bad score')} v={stat.unmatched + stat.bad} t="red" /></div>
          <Toggle checked={skipBad} onChange={setSkipBad} label={tr('ข้ามแถวที่มีปัญหา (แนะนำ)', 'Skip problem rows (recommended)')} desc={tr('ปิด = นำเข้าแถวที่คะแนนผิดรูปแบบแต่จับคู่ได้ (ไม่รวมซ้ำ/ขาด/จับคู่ไม่ได้)', 'Off = also import matched rows with bad scores (never duplicates/missing/unmatched).')} />
          <Toggle checked={overwrite} onChange={setOverwrite} label={tr('เขียนทับงานที่มีอยู่แล้ว', 'Overwrite existing submissions')} />
          <TableWrap><table className="w-full text-sm"><thead><tr><th className="th">#</th><th className="th">{tr('แถว', 'Row')}</th><th className="th">{tr('ปัญหา', 'Issue')}</th><th className="th">{tr('ข้าม', 'Skip')}</th></tr></thead><tbody>{rows.filter(r => r.issue).slice(0, 30).map(r => <tr key={r.idx}><td className="td">{r.idx}</td><td className="td">{r.vals.studentId || r.vals.email || r.vals.name} {r.vals.title || r.vals.skill}</td><td className="td"><Badge tone={r.issue === 'badscore' ? 'red' : 'amber'}>{r.issue}</Badge></td><td className="td"><input type="checkbox" aria-label="skip" checked={!!r.skip} onChange={e => setRows(rows.map(x => x.idx === r.idx ? { ...x, skip: e.target.checked } : x))} /></td></tr>)}{!rows.some(r => r.issue) && <tr><td className="td text-ok" colSpan={4}>{tr('ไม่พบปัญหา', 'No issues found')}</td></tr>}</tbody></table></TableWrap></div>}
        {step === 5 && <div><h2 className="mb-3 font-semibold">{tr('6. ตัวอย่างข้อมูลที่จะนำเข้า', '6. Preview')}</h2><TableWrap><table className="w-full text-sm"><thead><tr><th className="th">{tr('นักศึกษา', 'Student')}</th>{T.fields.filter(k => map[k] !== undefined && !['studentId', 'name', 'email'].includes(k)).map(k => <th key={k} className="th">{LABEL[k]}</th>)}</tr></thead><tbody>{rows.filter(r => !r.issue && !r.skip).slice(0, 10).map(r => <tr key={r.idx}><td className="td">{db.users.find(u => u.id === r.sid)?.name}</td>{T.fields.filter(k => map[k] !== undefined && !['studentId', 'name', 'email'].includes(k)).map(k => <td key={k} className="td max-w-[14rem] truncate">{r.vals[k]}</td>)}</tr>)}</tbody></table></TableWrap></div>}
        {step === 6 && <div className="space-y-3"><h2 className="font-semibold">{tr('7. ยืนยันการนำเข้า', '7. Confirm import')}</h2><p>{tr(`จะนำเข้า ${rows.filter(r => !r.skip && (!r.issue || (!skipBad && r.issue === 'badscore' && r.sid))).length} จาก ${rows.length} แถว จากไฟล์ ${fname}`, `Importing ${rows.filter(r => !r.skip && (!r.issue || (!skipBad && r.issue === 'badscore' && r.sid))).length} of ${rows.length} rows from ${fname}`)}</p><Notice tone="amber">{tr('เป็นการนำเข้าแบบจำลองในเครื่องนี้เท่านั้น — ข้อมูลถูกบันทึกใน LocalStorage', 'Simulated, local-only import — data is stored in LocalStorage.')}</Notice><button className="btn-grad" onClick={doImport}><Upload size={16} />{tr('นำเข้าเดี๋ยวนี้', 'Import now')}</button></div>}
        {step === 7 && result && <div className="space-y-3 text-center"><h2 className="text-xl font-semibold text-ok">✓ {tr('นำเข้าเสร็จสิ้น', 'Import complete')}</h2><p>{tr(`นำเข้า ${result.imported} รายการ · ข้าม ${result.skipped}`, `${result.imported} imported · ${result.skipped} skipped`)}</p><p className="muted">{tr('บันทึกในประวัติการนำเข้าแล้ว นักศึกษาได้รับแจ้งเตือน', 'Logged in import history; students notified.')}</p><button className="btn-primary" onClick={reset}>{tr('นำเข้าไฟล์ใหม่', 'Import another')}</button></div>}
        {err && <p role="alert" className="mt-3 text-sm text-err">{err}</p>}
        {step < 6 && <div className="mt-6 flex justify-between"><button className="btn-outline" disabled={step === 0} onClick={() => setStep(step - 1)}>{tr('ย้อนกลับ', 'Back')}</button><button className="btn-primary" onClick={next}>{tr('ถัดไป', 'Next')}</button></div>}
        {step === 6 && <div className="mt-6"><button className="btn-outline" onClick={() => setStep(5)}>{tr('ย้อนกลับ', 'Back')}</button></div>}
      </Card>
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Panel title={tr('คุณภาพข้อมูลที่เคยนำเข้า', 'Quality of past imports')}><Donut label="import quality" items={[{ label: tr('นำเข้าได้', 'Imported'), value: db.imports.reduce((n, i) => n + i.imported, 0), color: '#16A34A' }, { label: tr('ซ้ำ', 'Duplicate'), value: db.imports.reduce((n, i) => n + i.dup, 0), color: '#D97706' }, { label: tr('ข้อมูลขาด', 'Missing'), value: db.imports.reduce((n, i) => n + i.missing, 0), color: '#DB2777' }, { label: tr('จับคู่ไม่ได้', 'Unmatched'), value: db.imports.reduce((n, i) => n + i.unmatched, 0), color: '#64748B' }]} /></Panel>
        <Panel className="lg:col-span-2" title={tr('ประวัติการนำเข้า', 'Import history')}>{db.imports.length === 0 ? <p className="muted">{tr('ยังไม่มีการนำเข้า', 'No imports yet.')}</p> : <ol className="space-y-3 border-l-2 border-pink-300 pl-4 dark:border-pink-800">{db.imports.map(i => <li key={i.id}><p className="text-sm font-medium">{i.filename} <Badge>{i.type}</Badge></p><p className="text-xs text-slate-500">{fmtDate(i.date, 'th')} · {i.imported}/{i.total} {tr('นำเข้า', 'imported')} · {tr('ซ้ำ', 'dup')} {i.dup} · {tr('ขาด', 'missing')} {i.missing} · {tr('จับคู่ไม่ได้', 'unmatched')} {i.unmatched}</p><Progress value={i.total ? i.imported / i.total * 100 : 0} tone="green" label={`${i.filename} imported share`} /></li>)}</ol>}</Panel>
      </div>
      <span className="hidden">{toCSV([[]])}</span>
    </div>
  )
}
function Stat({ l, v, t }: { l: string; v: number; t: 'green' | 'red' | 'amber' | 'slate' }) { return <div className="rounded-xl border border-slate-200 p-3 text-center dark:border-slate-700"><p className="text-2xl font-bold">{v}</p><Badge tone={t}>{l}</Badge></div> }
