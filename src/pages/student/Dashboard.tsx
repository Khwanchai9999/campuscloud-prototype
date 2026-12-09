import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, BadgeCheck, BookOpen, Briefcase, Compass, FolderKanban, Rocket, Search, Send, Plus, Sparkles, Clock } from 'lucide-react'
import { useApp, useUser } from '../../lib/store'
import { Badge, Card, Empty, PageSkeleton, Progress, StatCard, StatusBadge, Thumb, useFakeLoad } from '../../components/ui'
import { daysLeft, fmtDate, relTime, fmtSize } from '../../lib/util'
import { effectiveStatus, matchOpportunity, quotaFor, recommendCareers, submissionFor } from '../../lib/engine'
import { HeroArt, MatchScoreRing, GlowBadge, StatusPulse, Reveal } from '../../components/aurora'
import { CURRENT_SEM, CURRENT_YEAR } from '../../lib/seed'

export default function StudentDashboard() {
  const { db, tr, lang } = useApp(); const me = useUser(); const nav = useNavigate()
  const loading = useFakeLoad(350)
  const data = useMemo(() => {
    const myCourses = db.courses.filter(c => c.studentIds.includes(me.id))
    const myAssign = db.assignments.filter(a => a.status === 'published' && myCourses.some(c => c.id === a.courseId))
    const pending = myAssign.map(a => ({ a, s: submissionFor(db, a, me.id) })).filter(x => !x.s || ['draft', 'returned'].includes(x.s.status)).filter(x => +new Date(x.a.due) > Date.now() - 7 * 86400000).sort((x, y) => +new Date(x.a.due) - +new Date(y.a.due))
    const deps = db.deployments.filter(d => d.studentId === me.id).sort((a, b) => +new Date(b.lastDeployAt) - +new Date(a.lastDeployAt))
    const projects = db.projects.filter(p => p.studentId === me.id && !p.archived).sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
    const ev = db.studentSkills.filter(s => s.studentId === me.id).reduce((a, s) => a + s.evidences.filter(e => e.confirmed && e.type !== 'self').length, 0)
    const careers = recommendCareers(db, me.id).slice(0, 3)
    const recSkills = careers[0] ? [...careers[0].missing, ...careers[0].unverified].slice(0, 5) : []
    const opps = db.opps.filter(o => o.status === 'published').map(o => ({ o, m: matchOpportunity(db, me.id, o) })).sort((a, b) => b.m.pct - a.m.pct).slice(0, 3)
    const notifs = db.notifications.filter(n => n.userId === me.id).sort((a, b) => +new Date(b.date) - +new Date(a.date)).slice(0, 4)
    return { myAssign, pending, deps, projects, ev, careers, recSkills, opps, notifs, q: quotaFor(db, me.id) }
  }, [db, me.id])
  if (loading) return <PageSkeleton />
  const firstPending = data.pending.find(x => x.a)?.a
  const qa = [
    { i: <Rocket size={20} />, t: tr('Deploy เว็บไซต์', 'Deploy a website'), to: '/app/deployments/new', c: 'bg-blue-50 text-blue-600 dark:bg-blue-500/15' },
    { i: <Plus size={20} />, t: tr('เพิ่มผลงาน Portfolio', 'Add portfolio project'), to: '/app/portfolio?add=1', c: 'bg-teal-50 text-teal-600 dark:bg-teal-500/15' },
    { i: <Send size={20} />, t: tr('ส่งงาน', 'Submit assignment'), to: firstPending ? `/app/assignments?open=${firstPending.id}` : '/app/assignments', c: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15' },
    { i: <BadgeCheck size={20} />, t: tr('วิเคราะห์ทักษะของฉัน', 'Analyze my skills'), to: '/app/skills?analyze=1', c: 'bg-violet-50 text-violet-600 dark:bg-violet-500/15' },
    { i: <Compass size={20} />, t: tr('สำรวจสายงาน', 'Explore careers'), to: '/app/career', c: 'bg-cyan-50 text-cyan-600 dark:bg-cyan-500/15' },
    { i: <Briefcase size={20} />, t: tr('หาที่ฝึกงาน', 'Find internships'), to: '/app/career?tab=internships', c: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15' },
  ]
  return (
    <div className="space-y-6">
      <section className="hero-aurora noise relative overflow-hidden rounded-3xl p-6 text-white shadow-glow sm:p-8">
        <HeroArt className="absolute -bottom-4 right-6 hidden w-[340px] lg:block" />
        <div className="relative flex flex-wrap items-center justify-between gap-4 lg:pr-[320px]">
          <div><GlowBadge><StatusPulse />{tr('ปีการศึกษา', 'Academic year')} {CURRENT_YEAR} · {tr('ภาคเรียนที่', 'Semester')} {CURRENT_SEM}</GlowBadge>
            <h1 className="mt-3 text-2xl font-bold sm:text-4xl">{tr('สวัสดี', 'Hello')}, {lang === 'th' ? me.name.split(' ')[0] : me.nameEn.split(' ')[0]} 👋</h1>
            <p className="mt-1 text-white/85">{me.program} · {tr('ชั้นปีที่', 'Year')} {me.year} · {me.sid}</p>
            <p className="mt-2 max-w-xl text-sm text-white/80">{tr('ศูนย์บัญชาการการเรียนรู้ของคุณ: Deploy ผลงาน สะสมหลักฐานทักษะ และสำรวจเส้นทางอาชีพ', 'Your learning command center: deploy work, collect skill evidence and explore career paths.')}</p>
            <div className="mt-4 flex flex-wrap gap-3"><Link to="/app/deployments/new" className="btn bg-white text-indigo-700 shadow-lg hover:bg-indigo-50"><Rocket size={16} />{tr('Deploy ใหม่', 'New deploy')}</Link><Link to="/app/career" className="btn border border-white/40 bg-white/10 text-white backdrop-blur hover:bg-white/20"><Compass size={16} />{tr('สำรวจสายงาน', 'Explore careers')}</Link></div></div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={<Rocket size={18} />} label={tr('เว็บไซต์ที่ Deploy', 'Deployed sites')} value={data.deps.filter(d => d.status === 'ready').length} sub={`${data.q.active}/${data.q.maxActive} ${tr('active', 'active')}`} trend={[1,2,2,3,3,4,data.deps.length]} onClick={() => nav('/app/deployments')} />
        <StatCard icon={<BookOpen size={18} />} label={tr('งานในรายวิชา', 'Assignments')} value={data.myAssign.length} sub={tr(`${data.pending.length} รายการต้องดำเนินการ`, `${data.pending.length} need action`)} tone="indigo" trend={[3,4,4,6,5,7,data.myAssign.length]} onClick={() => nav('/app/assignments')} />
        <StatCard icon={<FolderKanban size={18} />} label={tr('โปรเจกต์ใน Portfolio', 'Portfolio projects')} value={data.projects.length} sub={`${data.projects.filter(p => p.showcase).length} Showcase`} tone="teal" onClick={() => nav('/app/portfolio')} />
        <StatCard icon={<BadgeCheck size={18} />} label={tr('หลักฐานทักษะ', 'Skill evidence')} value={data.ev} sub={tr('ไม่รวมที่ระบุเอง (self-reported)', 'excluding self-reported')} tone="purple" onClick={() => nav('/app/skills')} />
      </div>

      <section aria-label="Quick actions" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">{qa.map(a => <Link key={a.t} to={a.to} className="card flex flex-col items-center gap-2 p-4 text-center text-sm font-medium transition hover:-translate-y-0.5 hover:shadow-pop"><span className={`flex h-10 w-10 items-center justify-center rounded-xl ${a.c}`}>{a.i}</span>{a.t}</Link>)}</section>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2" title={<span className="flex items-center gap-2"><Compass size={18} className="text-violet2" />{tr('สายงานที่แนะนำ', 'Recommended careers')}</span>} actions={<Link to="/app/career" className="text-sm text-brand hover:underline">{tr('ดูทั้งหมด', 'View all')}</Link>}>
          <div className="grid gap-4 md:grid-cols-3">{data.careers.map(m => (
            <Link key={m.career.id} to={`/app/career?q=${encodeURIComponent(m.career.titleEn)}`} className="rounded-xl border border-violet-200/60 bg-white/50 p-4 transition hover:-translate-y-0.5 hover:border-violet2 hover:shadow-glow dark:border-white/10 dark:bg-white/5">
              <div className="flex items-center justify-between gap-2"><p className="font-semibold leading-tight">{lang === 'th' ? m.career.title : m.career.titleEn}</p><MatchScoreRing value={m.score} size={56} label="match" /></div>
              <p className="mt-2 text-xs text-slate-500">{m.reason}</p>
            </Link>))}</div>
          <p className="mt-3 text-[11px] text-slate-500">{tr('คะแนน = ความเข้ากันได้ของโปรไฟล์ ไม่ใช่ความน่าจะเป็นในการได้งาน และไม่ใช่คะแนนความสามารถรวม', 'Score = profile compatibility, not employment probability or an overall ability score.')}</p>
        </Card>
        <Card title={<span className="flex items-center gap-2"><Clock size={18} className="text-warn" />{tr('กำหนดส่งที่ใกล้ถึง', 'Upcoming deadlines')}</span>}>
          {data.pending.length === 0 ? <Empty title={tr('ไม่มีงานค้าง', 'Nothing pending')} /> : <ul className="space-y-3">{data.pending.slice(0, 5).map(({ a, s }) => { const dl = daysLeft(a.due); return (
            <li key={a.id}><Link to={`/app/assignments?open=${a.id}`} className="flex items-start justify-between gap-2 text-sm"><span><span className="font-medium">{a.title}</span><span className="block text-xs text-slate-500">{db.courses.find(c => c.id === a.courseId)?.code} · {fmtDate(a.due, lang)}</span></span>
              <Badge tone={dl < 0 ? 'red' : dl <= 3 ? 'amber' : 'slate'}>{dl < 0 ? tr('เลยกำหนด', 'Overdue') : tr(`อีก ${dl} วัน`, `${dl}d left`)}{s?.status === 'returned' ? ' · ' + tr('แก้ไข', 'revise') : ''}</Badge></Link></li>) })}</ul>}
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title={tr('Deployment ล่าสุด', 'Recent deployments')} actions={<Link to="/app/deployments" className="text-sm text-brand hover:underline">{tr('ทั้งหมด', 'All')}</Link>}>
          <ul className="space-y-3">{data.deps.slice(0, 3).map(d => <li key={d.id}><Link to={`/app/deployments/${d.id}`} className="flex items-center gap-3"><Thumb hue={d.hue} className="h-10 w-14 shrink-0 rounded-lg" /><span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{d.name}</span><span className="block truncate text-xs text-slate-500">{relTime(d.lastDeployAt, lang)} · {fmtSize(d.storageMB)}</span></span><StatusBadge s={d.status} /></Link></li>)}</ul>
          <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
            <div><div className="mb-1 flex justify-between"><span>{tr('โปรเจกต์', 'Projects')}</span><span>{data.q.projects}/{data.q.maxProjects}</span></div><Progress value={(data.q.projects / data.q.maxProjects) * 100} label="projects" /></div>
            <div><div className="mb-1 flex justify-between"><span>{tr('พื้นที่เก็บข้อมูล', 'Storage')}</span><span>{fmtSize(data.q.storageMB)}/{fmtSize(data.q.maxStorageMB)}</span></div><Progress value={(data.q.storageMB / data.q.maxStorageMB) * 100} label="storage" tone="amber" /></div>
            <p className="text-slate-400">{tr('ค่าโควตาเป็นตัวอย่างสาธิต ไม่ใช่การจัดสรรจริงของมหาวิทยาลัย', 'Quota values are demo-only, not a real university allocation.')}</p>
          </div>
        </Card>
        <Card title={tr('โปรเจกต์ล่าสุด', 'Recent projects')} actions={<Link to="/app/portfolio" className="text-sm text-brand hover:underline">Portfolio</Link>}>
          {data.projects.length === 0 ? <Empty title={tr('ยังไม่มีโปรเจกต์', 'No projects yet')} /> : <ul className="space-y-3">{data.projects.slice(0, 3).map(p => <li key={p.id}><Link to={`/app/portfolio?q=${encodeURIComponent(p.title)}`} className="flex items-center gap-3"><Thumb hue={p.hue} src={p.screenshot} className="h-10 w-14 shrink-0 rounded-lg" /><span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{p.title}</span><span className="block truncate text-xs text-slate-500">{p.categories.join(', ')}</span></span>{p.showcase && <Badge tone="purple">Showcase</Badge>}</Link></li>)}</ul>}
          <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800"><p className="mb-2 flex items-center gap-1 text-xs font-semibold text-slate-500"><Sparkles size={12} />{tr('ทักษะที่แนะนำให้เพิ่มหลักฐาน', 'Skills worth adding evidence for')}</p>
            <div className="flex flex-wrap gap-1.5">{data.recSkills.length ? data.recSkills.map(s => <Link key={s.id} to={`/app/skills?q=${encodeURIComponent(s.name)}`}><Badge tone="indigo">{s.name}</Badge></Link>) : <span className="text-xs text-slate-500">—</span>}</div></div>
        </Card>
        <Card title={tr('ฝึกงานที่น่าสนใจ', 'Internship picks')} actions={<Link to="/app/career?tab=internships" className="text-sm text-brand hover:underline">{tr('ทั้งหมด', 'All')}</Link>}>
          <ul className="space-y-3">{data.opps.map(({ o, m }) => <li key={o.id}><Link to={`/app/career?tab=internships&q=${encodeURIComponent(o.title)}`} className="flex items-center justify-between gap-2"><span className="min-w-0"><span className="block truncate text-sm font-medium">{o.title}</span><span className="block truncate text-xs text-slate-500">{db.companies.find(c => c.id === o.companyId)?.name}</span></span><Badge tone={m.pct >= 60 ? 'green' : 'slate'}>{m.hit.length}/{m.total} {tr('ทักษะ', 'skills')}</Badge></Link></li>)}</ul>
          <p className="mt-3 text-[11px] text-slate-500">{tr('ตำแหน่งเป็นข้อมูลสาธิต/พันธมิตรจำลอง ไม่ใช่ตำแหน่งที่เปิดรับจริง', 'Openings are demonstration/partner mock data, not real vacancies.')}</p>
        </Card>
      </div>

      <Card title={tr('การแจ้งเตือนล่าสุด', 'Recent notifications')} actions={<Link to="/app/notifications" className="text-sm text-brand hover:underline">{tr('ทั้งหมด', 'All')} <ArrowRight size={12} className="inline" /></Link>}>
        {data.notifs.length === 0 ? <Empty icon={<Search />} title={tr('ไม่มีการแจ้งเตือน', 'No notifications')} /> : <ul className="divide-y divide-slate-100 dark:divide-slate-800">{data.notifs.map(n => <li key={n.id}><Link to={n.link ?? '/app'} className="flex items-center justify-between gap-3 py-2.5 text-sm"><span><b className="font-medium">{n.title}</b> <span className="text-slate-500">— {n.body}</span></span><span className="shrink-0 text-xs text-slate-400">{relTime(n.date, lang)}</span></Link></li>)}</ul>}
      </Card>
    </div>
  )
}
