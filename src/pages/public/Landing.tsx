import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {ArrowRight, BadgeCheck, Building2, CheckCircle2, ChevronDown, Cloud, Compass, FolderKanban, GitBranch, GraduationCap, Languages, Moon, Rocket, ShieldCheck, Sparkles, Sun, Users, Zap, Play, Menu as MenuIcon, X} from 'lucide-react'
import { Logo } from '../../components/Layout'
import { Github } from '../../components/icons'
import { useApp } from '../../lib/store'
import { Badge, Progress } from '../../components/ui'
import { cx } from '../../lib/util'

const SKILL_OPTS = [
  { id: 'react', n: 'React' }, { id: 'ts', n: 'TypeScript' }, { id: 'docker', n: 'Docker' }, { id: 'sql', n: 'SQL' }, { id: 'figma', n: 'Figma' }, { id: 'python', n: 'Python' }, { id: 'linux', n: 'Linux' }, { id: 'cicd', n: 'CI/CD' },
]
const CAREER_DEMO = [
  { t: 'Frontend Developer', req: ['react', 'ts', 'figma'] }, { t: 'DevOps Engineer', req: ['docker', 'linux', 'cicd'] }, { t: 'Data Analyst', req: ['sql', 'python'] }, { t: 'Backend Developer', req: ['sql', 'python', 'docker'] },
]

function DeployDemo() {
  const { tr } = useApp()
  const [repo, setRepo] = useState('hotel-booking-frontend'); const [step, setStep] = useState(-1); const timer = useRef<number | undefined>(undefined)
  const stages = [tr('รอคิว', 'Queue'), tr('Clone', 'Clone'), tr('ติดตั้ง', 'Install'), 'Build', tr('ตรวจสอบ', 'Validate'), tr('เสร็จ', 'Done')]
  const run = () => { setStep(0); let i = 0; timer.current = window.setInterval(() => { i++; setStep(i); if (i >= stages.length - 1) window.clearInterval(timer.current) }, 700) }
  useEffect(() => () => window.clearInterval(timer.current), [])
  return (
    <div className="card p-5">
      <div className="mb-3 flex items-center gap-2 text-sm font-semibold"><Rocket size={16} className="text-brand" />{tr('ลองจำลอง Deploy', 'Try a simulated deploy')}<Badge tone="amber" className="!text-[10px]">DEMO</Badge></div>
      <div className="flex flex-wrap gap-2">
        <select aria-label="repo" className="input !w-auto flex-1" value={repo} onChange={e => { setRepo(e.target.value); setStep(-1) }}>{['hotel-booking-frontend', 'student-portfolio', 'weather-dashboard'].map(r => <option key={r}>{r}</option>)}</select>
        <button className="btn-primary" onClick={run} disabled={step >= 0 && step < stages.length - 1}><Play size={14} />Deploy</button>
      </div>
      <div className="mt-4 flex items-center gap-1">{stages.map((s, i) => <div key={s} className="flex-1"><div className={cx('h-1.5 rounded-full transition-all', i <= step ? 'bg-ok' : 'bg-slate-200 dark:bg-slate-700')} /><p className={cx('mt-1 text-[10px]', i === step ? 'font-bold text-brand' : 'text-slate-400')}>{s}</p></div>)}</div>
      <div className="terminal mt-3 min-h-[92px] rounded-xl p-3">
        {step < 0 ? <span className="text-slate-500">$ {tr('กด Deploy เพื่อเริ่มจำลอง', 'press Deploy to start the simulation')}</span> : stages.slice(0, step + 1).map((s, i) => <div key={i}><span className="text-emerald-400">✓</span> {s}… {i === stages.length - 1 && <span className="text-cyan-300">{repo}.apps.it.example.edu (ตัวอย่าง)</span>}</div>)}
      </div>
    </div>
  )
}
function CareerDemo() {
  const { tr } = useApp(); const [have, setHave] = useState<string[]>(['react', 'figma'])
  const res = CAREER_DEMO.map(c => ({ ...c, score: Math.round((c.req.filter(r => have.includes(r)).length / c.req.length) * 100) })).sort((a, b) => b.score - a.score)
  return (
    <div className="card p-5">
      <div className="mb-3 flex items-center gap-2 text-sm font-semibold"><Compass size={16} className="text-violet2" />{tr('ลองจับคู่สายงาน', 'Try career matching')}<Badge tone="amber" className="!text-[10px]">DEMO</Badge></div>
      <p className="muted mb-2">{tr('เลือกทักษะที่คุณมีหลักฐาน แล้วดูความเข้ากันได้เปลี่ยนไป', 'Pick skills you have evidence for and watch compatibility change')}</p>
      <div className="mb-4 flex flex-wrap gap-1.5">{SKILL_OPTS.map(s => <button key={s.id} aria-pressed={have.includes(s.id)} onClick={() => setHave(h => h.includes(s.id) ? h.filter(x => x !== s.id) : [...h, s.id])} className={cx('rounded-full border px-3 py-1 text-xs font-medium', have.includes(s.id) ? 'border-brand bg-brand text-white' : 'border-slate-300 dark:border-slate-600')}>{s.n}</button>)}</div>
      <ul className="space-y-2.5">{res.map(r => <li key={r.t}><div className="mb-1 flex justify-between text-sm"><span>{r.t}</span><b>{r.score}%</b></div><Progress value={r.score} tone={r.score >= 60 ? 'green' : 'blue'} label={r.t} /></li>)}</ul>
      <p className="mt-3 text-[11px] text-slate-500">{tr('คะแนนคือความเข้ากันได้ของโปรไฟล์ ไม่ใช่ความน่าจะเป็นในการได้งาน', 'Score is profile compatibility, not probability of employment.')}</p>
    </div>
  )
}
function PortfolioDemo() {
  const { tr } = useApp(); const [show, setShow] = useState([true, false, false])
  const P = [['ระบบจองโรงแรม', 'Web Development', 210], ['แดชบอร์ดยอดขาย', 'Data Analytics', 160], ['ระบบรดน้ำอัตโนมัติ', 'IoT & Hardware', 30]]
  return (
    <div className="card p-5">
      <div className="mb-3 flex items-center gap-2 text-sm font-semibold"><FolderKanban size={16} className="text-teal2" />{tr('Portfolio ที่คุณควบคุมเอง', 'A portfolio you control')}<Badge tone="amber" className="!text-[10px]">DEMO</Badge></div>
      <div className="space-y-2">{P.map((p, i) => (
        <div key={i} className="flex items-center gap-3 rounded-xl border border-slate-200 p-2.5 dark:border-slate-700">
          <div className="h-10 w-14 shrink-0 rounded-lg" style={{ background: `linear-gradient(135deg,hsl(${p[2]} 75% 55%),hsl(${+p[2] + 50} 70% 40%))` }} />
          <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{p[0]}</p><p className="text-xs text-slate-500">{p[1]}</p></div>
          <button onClick={() => setShow(s => s.map((v, j) => j === i ? !v : v))} aria-pressed={show[i]} className={cx('rounded-full px-2.5 py-1 text-xs font-medium', show[i] ? 'bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300')}>{show[i] ? 'Showcase' : 'Private'}</button>
        </div>))}</div>
      <p className="mt-3 text-[11px] text-slate-500">{tr('ค่าเริ่มต้นคือ Private — นักศึกษาเลือกเองว่าจะแสดงโปรเจกต์ใด', 'Default is Private — students choose what to show.')}</p>
    </div>
  )
}

function ProductMock() {
  return (
    <div className="relative mx-auto w-full max-w-xl" aria-hidden>
      <div className="absolute -inset-4 rounded-[2rem] bg-gradient-to-tr from-cyan-400/30 via-indigo-500/30 to-violet-500/30 blur-2xl" />
      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0B1224] shadow-2xl">
        <div className="flex items-center gap-1.5 border-b border-white/10 px-4 py-2.5"><span className="h-2.5 w-2.5 rounded-full bg-red-400" /><span className="h-2.5 w-2.5 rounded-full bg-amber-400" /><span className="h-2.5 w-2.5 rounded-full bg-green-400" /><span className="ml-3 rounded bg-white/10 px-2 py-0.5 text-[10px] text-slate-300">hotel.apps.it.example.edu</span></div>
        <div className="grid grid-cols-[1fr_1.2fr] gap-3 p-4">
          <div className="space-y-2">
            <div className="rounded-xl bg-white/5 p-3"><p className="text-[10px] text-slate-400">Deployments</p><p className="text-xl font-bold text-white">5 <span className="text-xs font-normal text-emerald-400">2 active</span></p></div>
            <div className="rounded-xl bg-white/5 p-3"><p className="text-[10px] text-slate-400">Skill evidence</p><div className="mt-1 flex flex-wrap gap-1">{['React', 'TypeScript', 'Git'].map(s => <span key={s} className="rounded bg-indigo-500/30 px-1.5 py-0.5 text-[10px] text-indigo-200">{s}</span>)}</div></div>
            <div className="terminal rounded-xl p-2.5 text-[10px]"><span className="text-emerald-400">✓</span> Build completed<br /><span className="text-cyan-300">→ preview ready</span></div>
          </div>
          <div className="rounded-xl bg-white/5 p-3">
            <p className="text-[10px] text-slate-400">Recommended careers</p>
            {[['Frontend Developer', 78], ['Cloud Engineer', 61], ['Full-Stack Developer', 57]].map(([t, v]) => <div key={t} className="mt-2.5"><div className="flex justify-between text-[11px] text-slate-200"><span>{t}</span><span>{v}%</span></div><div className="mt-1 h-1.5 rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-500" style={{ width: `${v}%` }} /></div></div>)}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Landing() {
  const { db, update, lang, tr, login } = useApp(); const nav = useNavigate()
  const [open, setOpen] = useState<number | null>(0); const [flow, setFlow] = useState(0); const [aud, setAud] = useState<'student' | 'instructor' | 'company'>('student'); const [menu, setMenu] = useState(false)
  const tryDemo = () => { login('student', 's01'); nav('/app') }
  const flows = [
    { i: <Github size={20} />, t: tr('เชื่อม GitHub', 'Connect GitHub'), d: tr('เลือกรีโพซิทอรีจากบัญชี GitHub จำลอง (เวอร์ชันนี้ไม่ขอ Token จริง)', 'Pick a repository from a simulated GitHub account (no real token).') },
    { i: <Rocket size={20} />, t: tr('Deploy เว็บ', 'Deploy'), d: tr('ตั้งค่า Build และโดเมนย่อย ดูขั้นตอน Build พร้อม Log แบบเรียลไทม์ (จำลอง)', 'Configure build & subdomain, watch simulated build logs.') },
    { i: <FolderKanban size={20} />, t: 'Portfolio', d: tr('เพิ่มผลงานจาก Deployment งานในรายวิชา GitHub หรือเว็บภายนอก โดยไม่ต้อง Deploy ซ้ำ', 'Add work from deployments, assignments, GitHub or external sites.') },
    { i: <BadgeCheck size={20} />, t: 'Skill Passport', d: tr('ยืนยันบทบาทของคุณ แล้วระบบจึงบันทึกเป็นหลักฐานทักษะ — AI ไม่รับรองแทนคุณ', 'You confirm your contribution; AI never certifies.') },
    { i: <Compass size={20} />, t: tr('สายงาน & ฝึกงาน', 'Career & Internship'), d: tr('คำแนะนำที่อธิบายได้ พร้อมช่องว่างทักษะและแผนพัฒนา', 'Explainable recommendations with skill gaps and roadmap.') },
  ]
  const benefits = {
    student: [tr('Deploy เว็บจาก GitHub บนโครงสร้างพื้นฐานของมหาวิทยาลัย', 'Deploy from GitHub on university-managed infrastructure'), tr('รวมผลงานทุกแหล่งไว้ใน Portfolio เดียว', 'One portfolio for every source'), tr('เห็นว่าต้องเพิ่มทักษะ/หลักฐานอะไรสำหรับสายงานที่สนใจ', 'See which skills/evidence to add for your target career'), tr('ควบคุมการมองเห็นได้เอง (ค่าเริ่มต้น Private)', 'You control visibility (default Private)')],
    instructor: [tr('ประกาศงานและรับงานในที่เดียว', 'Publish and collect assignments in one place'), tr('ตรวจงานจาก Deployment/GitHub ได้ทันที', 'Review deployments/GitHub directly'), tr('ยืนยันทักษะจากหลักฐานจริงเฉพาะรายการที่ต้องการ', 'Verify selected skills from real evidence'), tr('นำเข้าผลคะแนนจาก Teams ผ่าน CSV/Excel', 'Import Teams exports via CSV/Excel')],
    company: [tr('ค้นหานักศึกษาตามหลักฐานทักษะ ไม่ใช่เกรด', 'Find students by skill evidence, not GPA'), tr('เห็นเฉพาะโปรไฟล์ที่นักศึกษาอนุญาต', 'Only opted-in profiles are visible'), tr('ประกาศตำแหน่งฝึกงานให้นักศึกษาในสาขา', 'Post internships to students'), tr('ส่งคำขอติดต่อ โดยนักศึกษาเป็นผู้ตอบรับ', 'Contact requests need student consent')],
  }
  const faqs = [
    [tr('ระบบนี้ Deploy เว็บจริงหรือไม่?', 'Does this really deploy sites?'), tr('ไม่ใช่ นี่คือต้นแบบเชิงโต้ตอบที่ใช้ข้อมูลจำลองและ LocalStorage การ Deploy, DNS, SSL, GitHub OAuth และ AI ทั้งหมดเป็นการจำลองและมีป้ายกำกับชัดเจน', 'No. This is an interactive prototype with demo data. Deployment, DNS, SSL, GitHub OAuth and AI are all simulated and labeled.')],
    [tr('รองรับเว็บแบบไหน?', 'What can be deployed?'), tr('Static Website: HTML/CSS/JS, React, Vue และ Next.js (Static Export) จาก GitHub Repository เท่านั้น ยังไม่รองรับ Backend/ฐานข้อมูล', 'Static sites (HTML/CSS/JS, React, Vue, Next.js static export) from GitHub only. No backend/database hosting yet.')],
    [tr('AI จะรับรองทักษะให้ฉันหรือไม่?', 'Will AI certify my skills?'), tr('ไม่ AI เพียงเสนอแนะทักษะที่น่าจะเกี่ยวข้อง คุณต้องยืนยันบทบาทของตนเอง และอาจารย์เป็นผู้ยืนยันในกรณีที่ต้องการ', 'No. AI only suggests; you confirm your contribution and instructors verify when needed.')],
    [tr('บริษัทเห็นข้อมูลอะไรของฉัน?', 'What can companies see?'), tr('เฉพาะเมื่อคุณเปิดให้บริษัทค้นพบโปรไฟล์ และเฉพาะโปรเจกต์ที่ตั้งค่าให้บริษัทเห็น ไม่มีการจัดอันดับด้วย GPA และไม่เปิดเผยช่องทางติดต่อหากคุณไม่ยินยอม', 'Only if you opt in, and only projects you share. No GPA ranking; contact details stay hidden without consent.')],
    [tr('ข้อมูลอยู่ที่ไหน?', 'Where is data stored?'), tr('ในเบราว์เซอร์ของคุณ (LocalStorage) ไม่มีฐานข้อมูลภายนอก และไม่เก็บรหัสผ่านหรือ Token จริง กดรีเซ็ตข้อมูลสาธิตได้ตลอดเวลา', 'In your browser (LocalStorage). No external database, no passwords or tokens stored. Reset anytime.')],
  ]
  const links: [string, string][] = [['#features', tr('ฟีเจอร์', 'Features')], ['#workflow', tr('การทำงาน', 'Workflow')], ['#benefits', tr('ประโยชน์', 'Benefits')], ['#demo', tr('ลองเล่น', 'Try it')], ['#faq', 'FAQ']]
  return (
    <div className="min-h-screen bg-white dark:bg-[#0B1120]">
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/85 backdrop-blur dark:border-slate-800 dark:bg-[#0B1120]/85">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
          <Logo />
          <nav className="ml-6 hidden items-center gap-1 md:flex" aria-label="Primary">{links.map(l => <a key={l[0]} href={l[0]} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">{l[1]}</a>)}</nav>
          <div className="ml-auto flex items-center gap-1">
            <button className="btn-ghost !p-2" aria-label="Language" onClick={() => update(d => { d.session.lang = lang === 'th' ? 'en' : 'th' })}><Languages size={18} /><span className="text-xs font-semibold">{lang === 'th' ? 'TH' : 'EN'}</span></button>
            <button className="btn-ghost !p-2" aria-label="Theme" onClick={() => update(d => { d.session.theme = d.session.theme === 'dark' ? 'light' : 'dark' })}>{db.session.theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</button>
            <Link to="/login" className="btn-outline hidden sm:inline-flex">{tr('เข้าสู่ระบบ', 'Sign in')}</Link>
            <button className="btn-ghost !p-2 md:hidden" aria-label="Menu" onClick={() => setMenu(!menu)}>{menu ? <X size={20} /> : <MenuIcon size={20} />}</button>
          </div>
        </div>
        {menu && <div className="border-t border-slate-100 px-4 py-3 md:hidden dark:border-slate-800">{links.map(l => <a key={l[0]} onClick={() => setMenu(false)} href={l[0]} className="block rounded-lg px-3 py-2 text-sm">{l[1]}</a>)}<Link to="/login" className="mt-2 block rounded-lg px-3 py-2 text-sm font-medium text-brand">{tr('เข้าสู่ระบบ', 'Sign in')}</Link></div>}
      </header>

      <section className="hero-bg text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
          <div>
            <Badge tone="cyan" className="!bg-white/10 !text-cyan-200"><Sparkles size={12} />{tr('ต้นแบบเชิงโต้ตอบ · Demo Environment', 'Interactive prototype · Demo Environment')}</Badge>
            <h1 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">{tr('จากผลงานในห้องเรียน', 'From Classroom')}<br /><span className="bg-gradient-to-r from-cyan-300 via-blue-300 to-violet-300 bg-clip-text text-transparent">{tr('สู่เส้นทางอาชีพ', 'to Career')}</span></h1>
            <p className="mt-2 text-lg font-medium text-cyan-100">From Classroom to Career</p>
            <p className="mt-4 max-w-xl text-slate-300">{tr('แพลตฟอร์มคลาวด์เพื่อการศึกษาที่รวมการ Deploy เว็บนักศึกษา งานในรายวิชา Portfolio หลักฐานทักษะ และคำแนะนำสายงาน/ฝึกงานไว้ในที่เดียว เริ่มต้นสำหรับนักศึกษา IT มหาวิทยาลัยเทคโนโลยีราชมงคลธัญบุรี (RMUTT)', 'An academic cloud platform uniting student deployment, assignments, portfolios, skill evidence and career/internship guidance — starting with IT students at RMUTT.')}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/login" className="btn-grad !px-6 !py-3 text-base">{tr('เริ่มต้นใช้งาน CampusCloud', 'Get started with CampusCloud')}<ArrowRight size={18} /></Link>
              <button onClick={tryDemo} className="btn !border !border-white/30 !px-6 !py-3 text-base text-white hover:bg-white/10">{tr('ทดลองใช้งานระบบ', 'Try the demo')}</button>
            </div>
            <p className="mt-4 text-xs text-slate-400">{tr('ไม่ต้องสมัครสมาชิก — ข้อมูลทั้งหมดเป็นข้อมูลสมมติและเก็บในเบราว์เซอร์ของคุณ', 'No sign-up — all data is fictional and stays in your browser.')}</p>
          </div>
          <ProductMock />
        </div>
      </section>

      <section id="features" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-2xl text-center"><h2 className="text-3xl font-bold tracking-tight text-navy dark:text-white">{tr('สองระบบหลัก หนึ่งเส้นทางเดียว', 'Two flagship systems, one journey')}</h2><p className="muted mt-2">{tr('Portfolio และ Skill Evidence เชื่อมสองระบบเข้าด้วยกัน', 'Portfolio & Skill Evidence connect them.')}</p></div>
        <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_auto_1fr] lg:items-stretch">
          <article className="card relative overflow-hidden p-7"><div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-brand/10" /><span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand text-white"><Cloud /></span>
            <h3 className="mt-4 text-xl font-bold">Cloud Deployment Platform</h3>
            <p className="muted mt-2">{tr('เชื่อม GitHub Repository แล้วเผยแพร่เว็บ Static ผ่านโครงสร้างพื้นฐานที่มหาวิทยาลัยดูแล พร้อม Build Log โดเมนย่อย และโควตาทรัพยากร', 'Connect GitHub and publish static sites on university-managed infrastructure with build logs, subdomains and quotas.')}</p>
            <ul className="mt-4 space-y-2 text-sm">{[tr('HTML/CSS/JS, React, Vue, Next.js (static)', 'HTML/CSS/JS, React, Vue, Next.js (static)'), tr('Build log, Redeploy, Rollback (จำลอง)', 'Build log, redeploy, rollback (simulated)'), tr('โควตาและโดเมนย่อยตัวอย่าง', 'Quotas & example subdomains')].map(x => <li key={x} className="flex gap-2"><CheckCircle2 size={16} className="mt-0.5 shrink-0 text-ok" />{x}</li>)}</ul></article>
          <div className="hidden flex-col items-center justify-center gap-2 lg:flex"><div className="h-full w-px bg-gradient-to-b from-transparent via-slate-300 to-transparent" /><span className="rounded-2xl border border-slate-200 p-3 text-center text-xs dark:border-slate-700"><FolderKanban className="mx-auto mb-1 text-teal2" size={20} />Portfolio<br />+ Skill Evidence</span><div className="h-full w-px bg-gradient-to-b from-transparent via-slate-300 to-transparent" /></div>
          <article className="card relative overflow-hidden p-7"><div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-violet2/10" /><span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet2 text-white"><Compass /></span>
            <h3 className="mt-4 text-xl font-bold">Career & Internship Intelligence</h3>
            <p className="muted mt-2">{tr('ใช้หลักฐานจากโปรเจกต์ ทักษะ ความสนใจ ข้อมูลฝึกงานย้อนหลัง และข้อมูลที่ผ่านการตรวจสอบ เพื่อสำรวจสายงานที่เหมาะสม', 'Use project evidence, skills, interests, historical internship data and reviewed research to explore suitable careers.')}</p>
            <ul className="mt-4 space-y-2 text-sm">{[tr('คะแนนความเข้ากันได้ที่อธิบายที่มาได้', 'Explainable compatibility scores'), tr('Skill gap และ Roadmap', 'Skill gap & roadmap'), tr('แยกข้อมูลย้อนหลังออกจากตำแหน่งที่เปิดรับจริงชัดเจน', 'Historical data clearly separated from current openings')].map(x => <li key={x} className="flex gap-2"><CheckCircle2 size={16} className="mt-0.5 shrink-0 text-ok" />{x}</li>)}</ul></article>
        </div>
      </section>

      <section id="workflow" className="bg-slate-50 py-16 dark:bg-[#0E1626]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="text-center text-3xl font-bold tracking-tight text-navy dark:text-white">{tr('จาก Repository ถึงอาชีพ ใน 5 ขั้นตอน', 'From repository to career in 5 steps')}</h2>
          <div className="mt-10 grid gap-3 sm:grid-cols-5" role="tablist">
            {flows.map((f, i) => <button key={i} role="tab" aria-selected={flow === i} onClick={() => setFlow(i)} className={cx('flex flex-col items-center gap-2 rounded-2xl border p-4 text-center text-sm font-medium transition', flow === i ? 'border-brand bg-white shadow-pop dark:bg-slate-900' : 'border-transparent hover:bg-white dark:hover:bg-slate-900')}><span className={cx('flex h-11 w-11 items-center justify-center rounded-xl', flow === i ? 'bg-brand text-white' : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300')}>{f.i}</span>{i + 1}. {f.t}</button>)}
          </div>
          <div className="card mx-auto mt-4 max-w-3xl p-6 text-center animate-fadeIn" key={flow}><h3 className="font-semibold">{flows[flow].t}</h3><p className="muted mt-1">{flows[flow].d}</p></div>
        </div>
      </section>

      <section id="benefits" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <h2 className="text-center text-3xl font-bold tracking-tight text-navy dark:text-white">{tr('ประโยชน์สำหรับทุกบทบาท', 'Benefits for every role')}</h2>
        <div className="mt-6 flex justify-center gap-2" role="tablist">{([['student', GraduationCap, tr('นักศึกษา', 'Students')], ['instructor', Users, tr('อาจารย์', 'Instructors')], ['company', Building2, tr('บริษัท', 'Companies')]] as const).map(([k, I, l]) => <button key={k} role="tab" aria-selected={aud === k} onClick={() => setAud(k)} className={cx('flex items-center gap-2 rounded-full px-5 py-2 text-sm font-medium', aud === k ? 'bg-brand text-white' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300')}><I size={16} />{l}</button>)}</div>
        <div className="mx-auto mt-6 grid max-w-4xl gap-3 sm:grid-cols-2">{benefits[aud].map(b => <div key={b} className="card flex gap-3 p-4 text-sm animate-fadeIn"><Zap size={18} className="mt-0.5 shrink-0 text-warn" />{b}</div>)}</div>
      </section>

      <section id="demo" className="bg-slate-50 py-16 dark:bg-[#0E1626]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="text-center text-3xl font-bold tracking-tight text-navy dark:text-white">{tr('ลองเล่นได้ทันที', 'Try it right here')}</h2>
          <p className="muted mx-auto mt-2 max-w-xl text-center">{tr('ตัวอย่างย่อทั้งหมดเป็นการจำลองในเบราว์เซอร์', 'These mini demos run entirely in your browser.')}</p>
          <div className="mt-8 grid gap-5 lg:grid-cols-3"><DeployDemo /><PortfolioDemo /><CareerDemo /></div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-3">{[[ShieldCheck, tr('ความเป็นส่วนตัวเป็นค่าเริ่มต้น', 'Private by default'), tr('Portfolio เป็น Private จนกว่านักศึกษาจะเลือกแชร์', 'Portfolio stays private until you share.')], [BadgeCheck, tr('หลักฐานก่อนคำกล่าวอ้าง', 'Evidence over claims'), tr('ทักษะต้องมีหลักฐานที่ตรวจสอบได้', 'Skills need verifiable evidence.')], [GitBranch, tr('พร้อมต่อยอดสู่ Backend จริง', 'Ready for a real backend'), tr('โครงสร้าง Service Layer แยกชัดเจน', 'Clean service-layer boundaries.')]].map(([I, t, d], i) => { const Ic = I as typeof ShieldCheck; return <div key={i} className="card p-5"><Ic className="text-brand" /><h3 className="mt-2 font-semibold">{t as string}</h3><p className="muted mt-1">{d as string}</p></div> })}</div>
      </section>

      <section id="faq" className="mx-auto max-w-3xl px-4 pb-16 sm:px-6">
        <h2 className="mb-6 text-center text-3xl font-bold tracking-tight text-navy dark:text-white">FAQ</h2>
        <div className="space-y-2">{faqs.map((f, i) => (
          <div key={i} className="card overflow-hidden"><button aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)} className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left font-medium">{f[0]}<ChevronDown size={18} className={cx('shrink-0 transition', open === i && 'rotate-180')} /></button>{open === i && <p className="muted px-5 pb-4">{f[1]}</p>}</div>
        ))}</div>
      </section>

      <section className="hero-bg py-14 text-center text-white"><h2 className="text-3xl font-bold">{tr('พร้อมสำรวจเส้นทางจากห้องเรียนสู่อาชีพ?', 'Ready to explore the path from classroom to career?')}</h2>
        <div className="mt-6 flex flex-wrap justify-center gap-3"><Link to="/login" className="btn-grad !px-6 !py-3">{tr('เริ่มต้นใช้งาน CampusCloud', 'Get started with CampusCloud')}</Link><button onClick={tryDemo} className="btn !border !border-white/30 !px-6 !py-3 text-white hover:bg-white/10">{tr('ทดลองใช้งานระบบ', 'Try the demo')}</button></div></section>

      <footer className="border-t border-slate-200 bg-white px-4 py-10 dark:border-slate-800 dark:bg-[#0B1120]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-start justify-between gap-6">
          <div><Logo /><p className="muted mt-2 max-w-xs">{tr('จากผลงานในห้องเรียน สู่เส้นทางอาชีพ', 'From Classroom to Career')}</p></div>
          <p className="muted max-w-md text-xs">{tr('CampusCloud เป็นต้นแบบเพื่อการสาธิตโครงงานนักศึกษา ใช้ข้อมูลสมมติทั้งหมด โดเมน *.example.edu เป็นโดเมนตัวอย่าง การจัดสรรโดเมนจริงของ RMUTT ยังไม่ได้รับการยืนยัน ไม่มีการอ้างว่าเป็นระบบที่ผ่านมาตรฐานความมั่นคงปลอดภัยระดับใช้งานจริง', 'CampusCloud is a student-project demonstration prototype with fictional data. *.example.edu is an example domain; actual RMUTT domain allocation is unconfirmed. No production-level security or compliance is claimed.')}</p>
        </div>
      </footer>
    </div>
  )
}
