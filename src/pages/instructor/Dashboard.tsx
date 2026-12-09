import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { BadgeCheck, BookOpen, ClipboardCheck, FileUp, FolderOpen, GraduationCap, Plus, Users } from 'lucide-react'
import { useApp, useUser } from '../../lib/store'
import { Badge, Card, Empty, Modal, PageSkeleton, SearchSelect, StatCard, Thumb, useFakeLoad, StatusBadge } from '../../components/ui'
import { HeroArt, AnimatedCounter, MatchScoreRing } from '../../components/aurora'
import { evidenceCredit } from '../../lib/engine'
import { fmtDate, relTime } from '../../lib/util'

export default function InstructorDashboard() {
  const { db, tr, lang } = useApp(); const me = useUser(); const nav = useNavigate(); const loading = useFakeLoad(300)
  const [pf, setPf] = useState(false)
  const d = useMemo(() => {
    const courses = db.courses.filter(c => c.instructorId === me.id)
    const studentIds = Array.from(new Set(courses.flatMap(c => c.studentIds)))
    const asg = db.assignments.filter(a => courses.some(c => c.id === a.courseId))
    const subs = db.submissions.filter(s => asg.some(a => a.id === s.assignmentId))
    const waiting = subs.filter(s => ['submitted', 'late'].includes(s.status))
    const recent = subs.filter(s => s.submittedAt).sort((a, b) => +new Date(b.submittedAt!) - +new Date(a.submittedAt!)).slice(0, 5)
    const vr = db.verifyRequests.filter(v => v.instructorId === me.id && v.status === 'pending')
    const cats = db.skillCats.map(c => ({ name: c.name.split(' (')[0].replace('Software Development', 'Software').replace('Business & Management', 'Business').replace('AI & Machine Learning', 'AI/ML'), n: studentIds.filter(sid => db.studentSkills.some(s => s.studentId === sid && db.skills.find(k => k.id === s.skillId)?.cat === c.id && evidenceCredit(s) >= 0.7)).length }))
    const byYear = Object.entries(db.hist.reduce<Record<number, number>>((a, h) => { a[h.year] = (a[h.year] ?? 0) + 1; return a }, {})).map(([y, n]) => ({ y, n })).sort((a, b) => +a.y - +b.y)
    const funnel = courses.map(c => { const ids = asg.filter(a => a.courseId === c.id).map(a => a.id); const ss = subs.filter(x => ids.includes(x.assignmentId)); return { code: c.code, graded: ss.filter(x => x.status === 'graded').length, waiting: ss.filter(x => ['submitted', 'late'].includes(x.status)).length, draft: ss.filter(x => ['draft', 'returned'].includes(x.status)).length } })
    const recvd = subs.filter(x => ['submitted', 'late', 'graded'].includes(x.status)).length; const pctGraded = recvd ? Math.round((subs.filter(x => x.status === 'graded').length / recvd) * 100) : 0
    return { courses, studentIds, asg, waiting, recent, vr, cats, byYear, funnel, pctGraded }
  }, [db, me.id])
  if (loading) return <PageSkeleton />
  const qa = [
    { i: <Plus size={20} />, t: tr('สร้างรายวิชา', 'Create course'), to: '/app/courses?new=1' }, { i: <BookOpen size={20} />, t: tr('สร้างงาน', 'Create assignment'), to: '/app/manage-assignments?new=1' },
    { i: <ClipboardCheck size={20} />, t: tr('ตรวจงานที่ส่ง', 'Review submissions'), to: '/app/assessment' }, { i: <FileUp size={20} />, t: tr('นำเข้าข้อมูล Teams', 'Import Teams records'), to: '/app/import' },
    { i: <BadgeCheck size={20} />, t: tr('ยืนยันทักษะ', 'Verify skills'), to: '/app/assessment?tab=verify' },
  ]
  return (
    <div className="space-y-6">
      <section className="hero-aurora noise relative overflow-hidden rounded-3xl p-6 text-white shadow-glow sm:p-8"><HeroArt className="absolute -bottom-3 right-4 hidden w-[300px] lg:block" /><div className="relative lg:pr-[300px]"><p className="text-sm text-violet-100">{tr('ยินดีต้อนรับอาจารย์', 'Welcome, instructor')}</p><h1 className="mt-1 text-2xl font-bold sm:text-3xl">{lang === 'th' ? me.name : me.nameEn}</h1><p className="mt-1 text-violet-100">{tr(`วันนี้มี ${d.waiting.length} งานรอตรวจและ ${d.vr.length} คำขอยืนยันทักษะ`, `${d.waiting.length} submissions to grade and ${d.vr.length} verification requests`)}</p></div></section>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={<GraduationCap size={18} />} label={tr('รายวิชาที่สอน', 'Courses')} value={d.courses.length} onClick={() => nav('/app/courses')} />
        <StatCard icon={<Users size={18} />} label={tr('นักศึกษา', 'Students')} value={d.studentIds.length} tone="teal" />
        <StatCard icon={<ClipboardCheck size={18} />} label={tr('รอประเมิน', 'Awaiting assessment')} value={d.waiting.length} tone="amber" onClick={() => nav('/app/assessment')} />
        <StatCard icon={<BadgeCheck size={18} />} label={tr('คำขอยืนยันทักษะ', 'Verification requests')} value={d.vr.length} tone="purple" onClick={() => nav('/app/assessment?tab=verify')} />
      </div>
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">{qa.map(a => <Link key={a.t} to={a.to} className="card flex flex-col items-center gap-2 p-4 text-center text-sm font-medium transition hover:-translate-y-0.5 hover:shadow-pop"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand/10 text-brand">{a.i}</span>{a.t}</Link>)}
        <button onClick={() => setPf(true)} className="card flex flex-col items-center gap-2 p-4 text-center text-sm font-medium transition hover:-translate-y-0.5 hover:shadow-pop"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand/10 text-brand"><FolderOpen size={20} /></span>{tr('ดู Portfolio นักศึกษา', 'View student portfolio')}</button></section>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title={tr('ภาพรวมทักษะของนักศึกษา (จำนวนคนที่มีหลักฐาน)', 'Skill overview (students with evidence)')}><div className="h-64" role="img" aria-label="Bar chart of students with evidenced skills per category"><ResponsiveContainer width="100%" height="100%"><BarChart data={d.cats} margin={{ left: -20 }}><CartesianGrid strokeDasharray="3 3" strokeOpacity={0.3} /><XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} angle={-25} textAnchor="end" height={60} /><YAxis allowDecimals={false} tick={{ fontSize: 11 }} /><Tooltip /><Bar dataKey="n" fill="#4F46E5" radius={[6, 6, 0, 0]} name={tr('นักศึกษา', 'Students')} /></BarChart></ResponsiveContainer></div></Card>
        <Card title={tr('สถิติฝึกงานย้อนหลัง (ข้อมูลสาธิต)', 'Historical internship stats (demo)')}><div className="h-64" role="img" aria-label="Historical internships by year"><ResponsiveContainer width="100%" height="100%"><BarChart data={d.byYear} margin={{ left: -20 }}><CartesianGrid strokeDasharray="3 3" strokeOpacity={0.3} /><XAxis dataKey="y" tick={{ fontSize: 11 }} /><YAxis allowDecimals={false} tick={{ fontSize: 11 }} /><Tooltip /><Bar dataKey="n" fill="#0D9488" radius={[6, 6, 0, 0]} name={tr('บันทึกฝึกงาน', 'Records')} /></BarChart></ResponsiveContainer></div><p className="muted">{tr('ข้อมูลย้อนหลัง ไม่ใช่ตำแหน่งเปิดรับ', 'Historical data — not current openings.')}</p></Card>
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2" title={tr('คิวประเมินงาน และสถานะการส่งแยกตามรายวิชา', 'Assessment queue & submission status by course')}>
          <div className="h-60" role="img" aria-label="Stacked bar chart of submission status per course"><ResponsiveContainer width="100%" height="100%"><BarChart data={d.funnel} margin={{ left: -20 }}><CartesianGrid strokeDasharray="3 3" strokeOpacity={0.3} /><XAxis dataKey="code" fontSize={11} /><YAxis allowDecimals={false} fontSize={11} /><Tooltip /><Bar dataKey="graded" stackId="a" name={tr('ตรวจแล้ว', 'Graded')} fill="#22C55E" /><Bar dataKey="waiting" stackId="a" name={tr('รอตรวจ', 'Waiting')} fill="#F59E0B" /><Bar dataKey="draft" stackId="a" name={tr('ฉบับร่าง/แก้ไข', 'Draft/revise')} fill="#8B5CF6" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div>
        </Card>
        <Card title={tr('ความคืบหน้าการตรวจ', 'Grading progress')}><div className="flex flex-col items-center gap-3"><MatchScoreRing value={d.pctGraded} size={96} label="graded" /><p className="muted text-center">{tr('สัดส่วนงานที่ส่งแล้วและตรวจเสร็จ', 'Share of received work already graded')}</p><p className="text-2xl font-bold"><AnimatedCounter value={d.waiting.length} /> <span className="text-sm font-normal text-slate-500">{tr('รายการรอตรวจ', 'waiting')}</span></p><Link to="/app/assessment" className="btn-primary btn-sm">{tr('ไปที่ศูนย์ประเมิน', 'Open assessment center')}</Link></div></Card>
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Card title={tr('งานที่ส่งล่าสุด', 'Recently submitted')} className="lg:col-span-2" actions={<Link className="text-sm text-brand hover:underline" to="/app/assessment">{tr('ทั้งหมด', 'All')}</Link>}>
          {d.recent.length === 0 ? <Empty title={tr('ยังไม่มีงานส่ง', 'No submissions')} /> : <ul className="divide-y divide-slate-100 dark:divide-slate-800">{d.recent.map(s => { const a = db.assignments.find(x => x.id === s.assignmentId)!; const st = db.users.find(u => u.id === s.studentId)!; return <li key={s.id}><Link to={`/app/assessment?sub=${s.id}`} className="flex items-center justify-between gap-3 py-2.5 text-sm"><span><b>{st.name}</b> <span className="text-slate-500">— {a.title}</span></span><span className="flex items-center gap-2"><StatusBadge s={s.status} /><span className="text-xs text-slate-400">{relTime(s.submittedAt!, lang)}</span></span></Link></li> })}</ul>}
        </Card>
        <Card title={tr('นำเข้าล่าสุด', 'Recent imports')} actions={<Link className="text-sm text-brand hover:underline" to="/app/import">{tr('นำเข้า', 'Import')}</Link>}>
          <ul className="space-y-3 text-sm">{db.imports.slice(0, 4).map(i => <li key={i.id}><p className="font-medium">{i.filename}</p><p className="text-xs text-slate-500">{i.type} · {tr(`นำเข้า ${i.imported}/${i.total}`, `${i.imported}/${i.total} imported`)} · {fmtDate(i.date, lang)}</p></li>)}{db.imports.length === 0 && <Empty title={tr('ยังไม่มีการนำเข้า', 'No imports')} />}</ul>
        </Card>
      </div>
      {pf && <StudentPortfolioModal onClose={() => setPf(false)} ids={d.studentIds} />}
      <span className="hidden"><Thumb hue={1} /><Badge>x</Badge></span>
    </div>
  )
}

function StudentPortfolioModal({ onClose, ids }: { onClose: () => void; ids: string[] }) {
  const { db, tr } = useApp(); const [sid, setSid] = useState(ids[0] ?? '')
  const visible = db.projects.filter(p => p.studentId === sid && !p.archived && ['instructor', 'department', 'public', 'companies'].includes(p.visibility))
  const hidden = db.projects.filter(p => p.studentId === sid && !p.archived).length - visible.length
  return (
    <Modal open onClose={onClose} title={tr('ดู Portfolio นักศึกษา', 'View student portfolio')} size="lg">
      <SearchSelect value={sid} onChange={setSid} options={ids.map(i => ({ id: i, label: db.users.find(u => u.id === i)?.name ?? i, sub: db.users.find(u => u.id === i)?.sid }))} />
      <p className="muted my-3">{tr('แสดงเฉพาะโปรเจกต์ที่นักศึกษาตั้งค่าให้อาจารย์ขึ้นไปมองเห็นได้ — โปรเจกต์ Private ซ่อนไว้', 'Only projects shared with instructors or wider are shown — Private projects stay hidden.')}</p>
      {visible.length === 0 ? <Empty title={tr('ไม่มีโปรเจกต์ที่เปิดให้ดู', 'No visible projects')} /> : <ul className="space-y-2">{visible.map(p => <li key={p.id} className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700"><Thumb hue={p.hue} src={p.screenshot} className="h-12 w-20 shrink-0 rounded-lg" /><div className="min-w-0 flex-1"><p className="truncate font-medium">{p.title}</p><p className="text-xs text-slate-500">{p.categories.join(', ')} · {p.tech.join(', ')}</p></div><Badge tone="amber">{p.visibility}</Badge></li>)}</ul>}
      {hidden > 0 && <p className="muted mt-3">{tr(`มี ${hidden} โปรเจกต์ที่เป็น Private (ซ่อนอยู่)`, `${hidden} private project(s) hidden`)}</p>}
    </Modal>
  )
}
