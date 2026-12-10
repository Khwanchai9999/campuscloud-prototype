import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BadgeCheck, BookOpen, Briefcase, Cloud, Code2, Compass, FolderKanban, GitBranch, GraduationCap, Rocket, Server, ShieldCheck, Sparkles, Users, Building2, Bot } from 'lucide-react'
import { useApp } from '../lib/store'
import { AuroraBackdrop, HeroArt, GlowBadge, StatusPulse, Reveal, MatchScoreRing, AnimatedCounter, motionOff } from './aurora'
import { cx } from '../lib/util'

const FLOATERS = [
  { I: Code2, c: 'left-[1%] top-[6%]', d: '0s' }, { I: GitBranch, c: 'left-[44%] top-[8%]', d: '-1.5s' }, { I: Rocket, c: 'right-[6%] top-[14%]', d: '-3s' },
  { I: Briefcase, c: 'right-[3%] bottom-[18%]', d: '-4.5s' }, { I: BadgeCheck, c: 'left-[2%] bottom-[4%]', d: '-2s' }, { I: GraduationCap, c: 'left-[48%] bottom-[6%]', d: '-5s' },
]

/** Animated orbital rings + floating icons behind the hero */
function Orbits() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <svg className="absolute left-1/2 top-1/2 h-[900px] w-[900px] -translate-x-1/2 -translate-y-1/2 animate-orbit opacity-40" viewBox="0 0 900 900" fill="none">
        <ellipse cx="450" cy="450" rx="420" ry="150" stroke="url(#og)" strokeWidth="1.2" transform="rotate(-18 450 450)" />
        <ellipse cx="450" cy="450" rx="330" ry="110" stroke="#fff" strokeOpacity=".35" strokeDasharray="4 8" transform="rotate(24 450 450)" />
        <circle cx="870" cy="450" r="6" fill="#22D3EE" /><circle cx="120" cy="450" r="5" fill="#EC4899" />
        <defs><linearGradient id="og"><stop offset="0" stopColor="#22D3EE" /><stop offset="1" stopColor="#A855F7" /></linearGradient></defs>
      </svg>
      {FLOATERS.map(({ I, c, d }, i) => <span key={i} className={cx('absolute hidden h-11 w-11 items-center justify-center rounded-2xl border border-white/30 bg-white/10 text-white shadow-[0_0_24px_rgba(168,85,247,.5)] backdrop-blur animate-floaty lg:flex', c)} style={{ animationDelay: d }}><I size={20} /></span>)}
    </div>
  )
}

/** Interactive dashboard preview with a role selector */
function RolePreview() {
  const { tr } = useApp(); const [r, setR] = useState<'student' | 'instructor' | 'company' | 'admin'>('student')
  const tabs = [['student', GraduationCap, tr('นักศึกษา', 'Student')], ['instructor', Users, tr('อาจารย์', 'Instructor')], ['company', Building2, tr('บริษัท', 'Company')], ['admin', Server, tr('ผู้ดูแล', 'Admin')]] as const
  const body = {
    student: { k: [['Deploy', 5], ['Portfolio', 6], [tr('หลักฐาน', 'Evidence'), 23]], rows: [['Frontend Developer', 91], ['Full-Stack', 58], ['Mobile Dev', 56]], h: tr('สายงานที่แนะนำ', 'Recommended careers') },
    instructor: { k: [[tr('งานรอตรวจ', 'To grade'), 14], [tr('รายวิชา', 'Courses'), 4], [tr('รอยืนยันทักษะ', 'To verify'), 7]], rows: [[tr('ส่งตรงเวลา', 'On time'), 82], [tr('ตรวจแล้ว', 'Graded'), 64], [tr('ต้องแก้ไข', 'Revise'), 12]], h: tr('ความคืบหน้างาน', 'Assignment progress') },
    company: { k: [[tr('โปรไฟล์ที่เปิด', 'Opted-in'), 18], [tr('ตำแหน่ง', 'Openings'), 3], [tr('คำขอติดต่อ', 'Requests'), 2]], rows: [['React', 74], ['Docker', 41], ['SQL', 66]], h: tr('ค้นหาตามหลักฐานทักษะ', 'Search by skill evidence') },
    admin: { k: [[tr('ผู้ใช้', 'Users'), 120], ['Deployments', 64], ['Workers', 4]], rows: [['CPU', 38], ['RAM', 52], ['Storage', 27]], h: tr('ทรัพยากร (จำลอง)', 'Resources (simulated)') },
  }[r]
  return (
    <div className="relative mx-auto w-full max-w-xl" >
      <div className="absolute -inset-10" style={{ background: 'radial-gradient(closest-side at 20% 75%, rgba(34,211,238,.45), transparent), radial-gradient(closest-side at 80% 30%, rgba(217,70,239,.42), transparent), radial-gradient(closest-side, rgba(99,102,241,.4), transparent)' }} aria-hidden />
      <div className="relative overflow-hidden rounded-2xl border border-white/20 bg-[#0B1224]/95 shadow-2xl">
        <div className="flex items-center gap-1.5 border-b border-white/10 px-4 py-2.5"><span className="h-2.5 w-2.5 rounded-full bg-red-400" /><span className="h-2.5 w-2.5 rounded-full bg-amber-400" /><span className="h-2.5 w-2.5 rounded-full bg-green-400" /><span className="ml-3 truncate rounded bg-white/10 px-2 py-0.5 text-[10px] text-slate-300">campuscloud.apps.it.example.edu</span><span className="ml-auto"><StatusPulse /></span></div>
        <div className="flex gap-1 p-2" role="tablist" aria-label="Role preview">{tabs.map(([k, I, l]) => <button key={k} role="tab" aria-selected={r === k} onClick={() => setR(k)} className={cx('flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-medium transition', r === k ? 'bg-gradient-to-r from-brand to-violet2 text-white' : 'text-slate-300 hover:bg-white/10')}><I size={13} />{l}</button>)}</div>
        <div key={r} className="animate-fadeIn space-y-3 p-4 pt-2">
          <div className="grid grid-cols-3 gap-2">{body.k.map(([l, v]) => <div key={String(l)} className="rounded-xl bg-white/5 p-3"><p className="truncate text-[10px] text-slate-400">{l}</p><p className="text-xl font-bold text-white"><AnimatedCounter value={Number(v)} duration={700} /></p></div>)}</div>
          <div className="rounded-xl bg-white/5 p-3"><p className="text-[10px] text-slate-400">{body.h}</p>
            {body.rows.map(([t, v]) => <div key={String(t)} className="mt-2.5"><div className="flex justify-between text-[11px] text-slate-200"><span>{t}</span><span>{v}%</span></div><div className="mt-1 h-1.5 rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-500 transition-all duration-1000" style={{ width: `${v}%` }} /></div></div>)}</div>
          <p className="text-[10px] text-slate-500">{tr('ตัวอย่างข้อมูลสมมติ', 'Fictional sample data')}</p>
        </div>
      </div>
    </div>
  )
}

export function CinematicHero({ onDemo }: { onDemo: () => void }) {
  const { tr } = useApp(); const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = ref.current; if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => el.toggleAttribute('data-offscreen', !e.isIntersecting)); io.observe(el); return () => io.disconnect()
  }, [])
  return (
    <section ref={ref} className="hero-aurora noise relative overflow-hidden text-white">
      <AuroraBackdrop className="opacity-80" /><Orbits />
      <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
        <div>
          <GlowBadge><Sparkles size={12} />{tr('ต้นแบบเชิงโต้ตอบ · Demo Environment', 'Interactive prototype · Demo Environment')}</GlowBadge>
          <h1 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight sm:text-6xl">{tr('จากผลงานในห้องเรียน', 'From Classroom')}<br /><span className="grad-text">{tr('สู่เส้นทางอาชีพ', 'to Career')}</span></h1>
          <p className="mt-2 text-lg font-medium text-cyan-100">From Classroom to Career</p>
          <p className="mt-4 max-w-xl text-white/80">{tr('แพลตฟอร์มคลาวด์เพื่อการศึกษาที่รวมการ Deploy เว็บนักศึกษา งานในรายวิชา Portfolio หลักฐานทักษะ และคำแนะนำสายงาน/ฝึกงานไว้ในที่เดียว เริ่มต้นสำหรับนักศึกษา IT มหาวิทยาลัยเทคโนโลยีราชมงคลธัญบุรี (RMUTT)', 'A cloud education platform that unites student web deployment, coursework, portfolio, skill evidence and career/internship guidance. Starting with IT students at RMUTT.')}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/login" className="btn-grad !px-6 !py-3 text-base">{tr('เริ่มต้นใช้งาน CampusCloud', 'Get started with CampusCloud')}<ArrowRight size={18} /></Link>
            <button onClick={onDemo} className="btn !border !border-white/40 !bg-white/10 !px-6 !py-3 text-base text-white backdrop-blur hover:!bg-white/20">{tr('ทดลองใช้งานระบบ', 'Try the demo')}</button>
            <a href="#journey" className="btn !px-4 !py-3 text-base text-white/90 hover:bg-white/10">{tr('ดูเส้นทาง', 'See the journey')}</a>
          </div>
          <p className="mt-4 text-xs text-white/85">{tr('ไม่ต้องสมัครสมาชิก — ข้อมูลทั้งหมดเป็นข้อมูลสมมติและเก็บในเบราว์เซอร์ของคุณ', 'No sign-up — all data is fictional and stays in your browser.')}</p>
        </div>
        <div className="relative">
          <HeroArt className="absolute -top-20 right-0 hidden w-[280px] opacity-95 xl:block" />
          <div className="xl:pt-32"><RolePreview /></div>
        </div>
      </div>
    </section>
  )
}

/** Animated classroom → career journey */
export function Journey() {
  const { tr } = useApp(); const [on, setOn] = useState(false)
  useEffect(() => { const t = setTimeout(() => setOn(true), 300); return () => clearTimeout(t) }, [])
  const steps = [[BookOpen, tr('ห้องเรียน', 'Classroom'), tr('งานในรายวิชา', 'Coursework')], [Rocket, 'Deploy', tr('เผยแพร่ผลงาน (จำลอง)', 'Publish (simulated)')], [FolderKanban, 'Portfolio', tr('นักศึกษาเลือกแชร์', 'Student-controlled')], [BadgeCheck, tr('หลักฐานทักษะ', 'Skill evidence'), tr('ยืนยันโดยคุณ/อาจารย์', 'You/instructor confirm')], [Compass, tr('สายงาน', 'Career'), tr('อธิบายได้', 'Explainable')]] as const
  return (
    <section id="journey" className="cv-auto mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <Reveal><h2 className="text-center text-3xl font-bold tracking-tight text-navy dark:text-white">{tr('เส้นทางจากห้องเรียนสู่อาชีพ', 'The classroom-to-career journey')}</h2></Reveal>
      <div className="relative mt-12">
        <div className="absolute left-[10%] right-[10%] top-8 hidden h-1 rounded-full bg-slate-200 dark:bg-white/10 sm:block"><div className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-violet-500 to-pink-500 transition-all duration-[2200ms] ease-out" style={{ width: on || motionOff() ? '100%' : '0%' }} /></div>
        <ol className="relative grid gap-6 sm:grid-cols-5">{steps.map(([I, t, d], i) => (
          <Reveal as="li" key={i} delay={i * 140} className="flex flex-col items-center text-center"><><span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-brand to-violet2 text-white shadow-glow"><I size={26} /></span><b className="mt-3 text-sm">{i + 1}. {t}</b><span className="muted">{d}</span></></Reveal>))}</ol>
      </div>
    </section>
  )
}

/** Premium six-system showcase */
export function SixSystems() {
  const { tr } = useApp()
  const items = [
    [Cloud, tr('Cloud Deployment', 'Cloud Deployment'), tr('Deploy จาก GitHub พร้อม Build Log และโควตา (จำลอง)', 'GitHub deploys with build logs and quotas (simulated)'), 'from-sky-500 to-blue-600'],
    [BookOpen, tr('Academic Workspace', 'Academic Workspace'), tr('งานในรายวิชา Kanban ปฏิทิน และผลการประเมิน', 'Assignments, kanban, calendar and feedback'), 'from-indigo-500 to-violet-600'],
    [FolderKanban, tr('Portfolio Studio', 'Portfolio Studio'), tr('ผลงานที่นักศึกษาควบคุมความเป็นส่วนตัวเอง', 'Student-controlled project showcase'), 'from-teal-500 to-cyan-600'],
    [BadgeCheck, 'Skill Passport', tr('Skill Galaxy จากหลักฐานจริง ไม่ใช่คะแนนรวม', 'Evidence-based Skill Galaxy, no overall score'), 'from-fuchsia-500 to-pink-600'],
    [Compass, 'Career Explorer', tr('เปรียบเทียบสายงาน Skill gap และ Roadmap', 'Compare careers, skill gap and roadmap'), 'from-violet-500 to-purple-700'],
    [ShieldCheck, 'Trust & Privacy', tr('Private ตามค่าเริ่มต้น ไม่จัดอันดับด้วยเกรด', 'Private by default, no GPA ranking'), 'from-emerald-500 to-teal-600'],
  ] as const
  return (
    <section id="features" className="cv-auto mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <Reveal><div className="mx-auto max-w-2xl text-center"><h2 className="text-3xl font-bold tracking-tight text-navy dark:text-white">{tr('หกระบบ หนึ่งเส้นทางเดียว', 'Six systems, one journey')}</h2><p className="muted mt-2">{tr('Portfolio และ Skill Evidence เชื่อมทุกระบบเข้าด้วยกัน', 'Portfolio and skill evidence connect every system.')}</p></div></Reveal>
      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{items.map(([I, t, d, g], i) => (
        <Reveal key={t} delay={i * 80}><article className="card spot group h-full p-6 transition hover:-translate-y-1"><span className={cx('flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-glow transition group-hover:scale-110', g)}><I size={22} /></span><h3 className="mt-4 text-lg font-bold">{t}</h3><p className="muted mt-1">{d}</p></article></Reveal>))}</div>
      <Reveal><div className="mt-8 flex flex-wrap items-center justify-center gap-6"><MatchScoreRing value={78} size={72} label="demo" /><p className="muted max-w-md">{tr('คะแนนความเข้ากันได้เป็นเพียงความเข้ากันของโปรไฟล์ ไม่ใช่ความน่าจะเป็นในการได้งาน', 'Compatibility is profile fit only, not the probability of getting hired.')}</p><Bot className="text-violet2" /></div></Reveal>
    </section>
  )
}
