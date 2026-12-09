import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Home, Rocket, BookOpen, FolderKanban, BadgeCheck, Compass, Settings, Users, Server, Database, Sparkles, LayoutDashboard, GraduationCap, ClipboardCheck, FileUp, Building2,
  Bell, Search, Menu as MenuIcon, Sun, Moon, PanelLeftClose, PanelLeftOpen, LogOut, RotateCcw, Languages, ChevronRight, X, Briefcase, UserSearch, ShieldCheck, Repeat, Cloud, BellRing, Trash2, CheckCheck,
} from 'lucide-react'
import { useApp } from '../lib/store'
import { Avatar, Badge, Menu, Modal, useConfirm, Toasts } from './ui'
import { cx, relTime } from '../lib/util'
import { FloatingCoach } from './FloatingCoach'
import { ACHIEVEMENTS, achievementDone } from '../lib/achievements'
import { pushNotif } from '../lib/actions'
import type { Role, DB } from '../lib/types'

export function Logo({ light, size = 32 }: { light?: boolean; size?: number }) {
  return (
    <span className="inline-flex items-center gap-2">
      <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2563EB" /><stop offset="1" stopColor="#7C3AED" /></linearGradient></defs><rect width="32" height="32" rx="8" fill="url(#lg)" /><path d="M10 21a4 4 0 0 1 .6-7.95A5.5 5.5 0 0 1 21 12.5a4.25 4.25 0 0 1 .5 8.5H10z" fill="#fff" /><path d="M13 17.5l2.2 2.2 4-4.2" stroke="#7C3AED" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
      <span className={cx('text-lg font-bold tracking-tight', light ? 'text-white' : 'text-navy dark:text-white')}>Campus<span className="text-brand">Cloud</span></span>
    </span>
  )
}

interface NavItem { to: string; th: string; en: string; icon: ReactNode; end?: boolean }
export const NAV: Record<Role, NavItem[]> = {
  student: [
    { to: '/app', th: 'หน้าหลัก', en: 'Home', icon: <Home size={18} />, end: true },
    { to: '/app/deployments', th: 'Deploy', en: 'Deploy', icon: <Rocket size={18} /> },
    { to: '/app/assignments', th: 'รายวิชาและงาน', en: 'Courses & Assignments', icon: <BookOpen size={18} /> },
    { to: '/app/portfolio', th: 'Portfolio', en: 'Portfolio', icon: <FolderKanban size={18} /> },
    { to: '/app/skills', th: 'ทักษะของฉัน', en: 'My Skills', icon: <BadgeCheck size={18} /> },
    { to: '/app/career', th: 'สายงานและฝึกงาน', en: 'Careers & Internships', icon: <Compass size={18} /> },
    { to: '/app/settings', th: 'ตั้งค่า', en: 'Settings', icon: <Settings size={18} /> },
  ],
  instructor: [
    { to: '/app', th: 'หน้าหลัก', en: 'Dashboard', icon: <LayoutDashboard size={18} />, end: true },
    { to: '/app/courses', th: 'จัดการรายวิชา', en: 'Courses', icon: <GraduationCap size={18} /> },
    { to: '/app/manage-assignments', th: 'จัดการงาน', en: 'Assignments', icon: <BookOpen size={18} /> },
    { to: '/app/assessment', th: 'ศูนย์ประเมินผล', en: 'Assessment Center', icon: <ClipboardCheck size={18} /> },
    { to: '/app/import', th: 'นำเข้าข้อมูล', en: 'Data Import', icon: <FileUp size={18} /> },
    { to: '/app/settings', th: 'ตั้งค่า', en: 'Settings', icon: <Settings size={18} /> },
  ],
  admin: [
    { to: '/app/system', th: 'ภาพรวมระบบ', en: 'System Overview', icon: <LayoutDashboard size={18} /> },
    { to: '/app/users', th: 'จัดการผู้ใช้', en: 'Users', icon: <Users size={18} /> },
    { to: '/app/infra', th: 'โครงสร้างพื้นฐาน', en: 'Infrastructure', icon: <Server size={18} /> },
    { to: '/app/data', th: 'จัดการข้อมูล', en: 'Data Management', icon: <Database size={18} /> },
    { to: '/app/research', th: 'AI Research Center', en: 'AI Research Center', icon: <Sparkles size={18} /> },
    { to: '/app/settings', th: 'ตั้งค่าระบบ', en: 'System Settings', icon: <Settings size={18} /> },
  ],
  company: [
    { to: '/app', th: 'แดชบอร์ดบริษัท', en: 'Company Dashboard', icon: <Building2 size={18} />, end: true },
    { to: '/app/talent', th: 'Talent Explorer', en: 'Talent Explorer', icon: <UserSearch size={18} /> },
    { to: '/app/settings', th: 'ตั้งค่า', en: 'Settings', icon: <Settings size={18} /> },
  ],
}
export const ROLE_LABEL: Record<Role, [string, string]> = { student: ['นักศึกษา', 'Student'], instructor: ['อาจารย์', 'Instructor'], company: ['บริษัท', 'Company'], admin: ['ผู้ดูแลระบบ', 'Administrator'] }
const CRUMBS: Record<string, [string, string]> = {
  deployments: ['Deploy', 'Deploy'], new: ['สร้างใหม่', 'New'], assignments: ['รายวิชาและงาน', 'Courses & Assignments'], portfolio: ['Portfolio', 'Portfolio'], skills: ['ทักษะของฉัน', 'My Skills'], career: ['สายงานและฝึกงาน', 'Careers & Internships'],
  settings: ['ตั้งค่า', 'Settings'], courses: ['จัดการรายวิชา', 'Courses'], 'manage-assignments': ['จัดการงาน', 'Assignments'], assessment: ['ศูนย์ประเมินผล', 'Assessment Center'], import: ['นำเข้าข้อมูล', 'Import'],
  system: ['ภาพรวมระบบ', 'System Overview'], users: ['จัดการผู้ใช้', 'Users'], infra: ['โครงสร้างพื้นฐาน', 'Infrastructure'], data: ['จัดการข้อมูล', 'Data'], research: ['AI Research Center', 'AI Research Center'],
  talent: ['Talent Explorer', 'Talent Explorer'], notifications: ['การแจ้งเตือน', 'Notifications'],
}

/* ---------- global search ---------- */
interface Hit { group: string; title: string; sub?: string; to: string }
function runSearch(db: DB, role: Role, uid: string, q: string): Hit[] {
  const s = q.trim().toLowerCase(); if (!s) return []
  const has = (...xs: (string | undefined)[]) => xs.some(x => x?.toLowerCase().includes(s))
  const out: Hit[] = []
  const enc = encodeURIComponent(q)
  if (role === 'student') {
    db.projects.filter(p => p.studentId === uid && has(p.title, p.desc, p.tech.join(' '))).forEach(p => out.push({ group: 'โปรเจกต์ / Projects', title: p.title, sub: p.categories[0], to: `/app/portfolio?q=${encodeURIComponent(p.title)}` }))
    db.deployments.filter(d => d.studentId === uid && has(d.name, d.repo, d.subdomain)).forEach(d => out.push({ group: 'Deployments', title: d.name, sub: d.subdomain + '.' + db.domain.base, to: `/app/deployments/${d.id}` }))
    db.assignments.filter(a => a.status !== 'draft' && db.courses.find(c => c.id === a.courseId)?.studentIds.includes(uid) && has(a.title, a.desc)).forEach(a => out.push({ group: 'งาน / Assignments', title: a.title, sub: db.courses.find(c => c.id === a.courseId)?.code, to: `/app/assignments?q=${encodeURIComponent(a.title)}` }))
    db.courses.filter(c => c.studentIds.includes(uid) && has(c.name, c.code, c.nameEn)).forEach(c => out.push({ group: 'รายวิชา / Courses', title: `${c.code} ${c.name}`, to: `/app/assignments?course=${c.id}` }))
    db.skills.filter(k => has(k.name, ...k.aliases)).slice(0, 5).forEach(k => out.push({ group: 'ทักษะ / Skills', title: k.name, sub: db.skillCats.find(c => c.id === k.cat)?.name, to: `/app/skills?q=${encodeURIComponent(k.name)}` }))
    db.careers.filter(c => c.status === 'active' && has(c.title, c.titleEn)).forEach(c => out.push({ group: 'สายงาน / Careers', title: c.title, sub: c.titleEn, to: `/app/career?q=${encodeURIComponent(c.titleEn)}` }))
    db.companies.filter(c => has(c.name, c.industry)).forEach(c => out.push({ group: 'บริษัท / Companies', title: c.name, sub: c.industry, to: `/app/career?tab=companies&q=${encodeURIComponent(c.name)}` }))
    db.opps.filter(o => o.status === 'published' && has(o.title, o.desc)).forEach(o => out.push({ group: 'ฝึกงาน / Opportunities', title: o.title, sub: db.companies.find(c => c.id === o.companyId)?.name, to: `/app/career?tab=internships&q=${encodeURIComponent(o.title)}` }))
  } else if (role === 'instructor') {
    const mine = db.courses.filter(c => c.instructorId === uid)
    mine.filter(c => has(c.name, c.code, c.nameEn)).forEach(c => out.push({ group: 'รายวิชา / Courses', title: `${c.code} ${c.name}`, to: `/app/courses?q=${encodeURIComponent(c.code)}` }))
    db.assignments.filter(a => mine.some(c => c.id === a.courseId) && has(a.title)).forEach(a => out.push({ group: 'งาน / Assignments', title: a.title, to: `/app/manage-assignments?q=${encodeURIComponent(a.title)}` }))
    db.users.filter(u => u.role === 'student' && mine.some(c => c.studentIds.includes(u.id)) && has(u.name, u.nameEn, u.sid)).slice(0, 8).forEach(u => out.push({ group: 'นักศึกษา / Students', title: u.name, sub: u.sid, to: `/app/assessment?student=${u.id}` }))
    db.skills.filter(k => has(k.name)).slice(0, 4).forEach(k => out.push({ group: 'ทักษะ / Skills', title: k.name, to: '/app/assessment' }))
  } else if (role === 'admin') {
    db.users.filter(u => has(u.name, u.nameEn, u.email, u.sid)).slice(0, 8).forEach(u => out.push({ group: 'ผู้ใช้ / Users', title: u.name, sub: `${u.role} · ${u.email}`, to: `/app/users?q=${encodeURIComponent(u.name)}` }))
    db.companies.filter(c => has(c.name)).forEach(c => out.push({ group: 'บริษัท / Companies', title: c.name, sub: c.industry, to: `/app/data?tab=companies&q=${encodeURIComponent(c.name)}` }))
    db.courses.filter(c => has(c.name, c.code)).forEach(c => out.push({ group: 'รายวิชา / Courses', title: `${c.code} ${c.name}`, to: '/app/data' }))
    db.skills.filter(k => has(k.name, ...k.aliases)).slice(0, 6).forEach(k => out.push({ group: 'ทักษะ / Skills', title: k.name, to: `/app/data?tab=skills&q=${encodeURIComponent(k.name)}` }))
    db.careers.filter(c => has(c.title, c.titleEn)).forEach(c => out.push({ group: 'สายงาน / Careers', title: c.titleEn, to: `/app/data?tab=careers&q=${encodeURIComponent(c.titleEn)}` }))
    db.deployments.filter(d => has(d.name, d.subdomain)).slice(0, 6).forEach(d => out.push({ group: 'Deployments', title: d.name, sub: d.subdomain, to: '/app/infra?tab=deployments' }))
    db.research.filter(r => has(r.title)).forEach(r => out.push({ group: 'งานวิจัย / Research', title: r.title, to: `/app/research?q=${enc}` }))
  } else {
    db.opps.filter(o => o.companyId === uid && has(o.title)).forEach(o => out.push({ group: 'ตำแหน่ง / Opportunities', title: o.title, to: '/app' }))
    db.users.filter(u => u.role === 'student' && u.companyDiscovery && u.academicStatus === 'Active' && has(u.name, u.nameEn)).slice(0, 8).forEach(u => out.push({ group: 'ผู้สมัคร / Candidates', title: u.name, sub: `ปี ${u.year}`, to: `/app/talent/${u.id}` }))
    db.skills.filter(k => has(k.name)).slice(0, 5).forEach(k => out.push({ group: 'ทักษะ / Skills', title: k.name, to: `/app/talent?skill=${k.id}` }))
    db.careers.filter(c => c.status === 'active' && has(c.title, c.titleEn)).forEach(c => out.push({ group: 'สายงาน / Careers', title: c.titleEn, to: `/app/talent?career=${c.cat}` }))
  }
  return out.slice(0, 40)
}

interface Cmd { id: string; group: string; title: string; sub?: string; run: () => void }
const RECENT_KEY = 'campuscloud.recent'
const readRecent = (): string[] => { try { return JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]') } catch { return [] } }

/** Command palette: pages, role-aware entity search, quick actions, recent commands, full keyboard control */
function GlobalSearch({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { db, update, role, lang, tr, logout } = useApp(); const nav = useNavigate()
  const [q, setQ] = useState(''); const [idx, setIdx] = useState(0); const [recent, setRecent] = useState<string[]>([]); const listRef = useRef<HTMLUListElement>(null)
  useEffect(() => { if (open) { setQ(''); setIdx(0); setRecent(readRecent()) } }, [open])
  const cmds = useMemo<Cmd[]>(() => {
    if (!role) return []
    const go = (to: string) => () => nav(to)
    const pages: Cmd[] = NAV[role].map(n => ({ id: 'page:' + n.to, group: tr('ไปที่หน้า', 'Go to'), title: lang === 'th' ? n.th : n.en, run: go(n.to) }))
    pages.push({ id: 'page:/app/notifications', group: tr('ไปที่หน้า', 'Go to'), title: tr('การแจ้งเตือน', 'Notifications'), run: go('/app/notifications') })
    const quick: Cmd[] = [
      { id: 'act:theme', group: tr('คำสั่งด่วน', 'Quick actions'), title: tr('สลับธีม สว่าง/มืด', 'Toggle light/dark theme'), run: () => update(d => { d.session.theme = d.session.theme === 'dark' ? 'light' : 'dark' }) },
      { id: 'act:lang', group: tr('คำสั่งด่วน', 'Quick actions'), title: tr('สลับภาษา ไทย/English', 'Switch language Thai/English'), run: () => update(d => { d.session.lang = d.session.lang === 'th' ? 'en' : 'th' }) },
      { id: 'act:motion', group: tr('คำสั่งด่วน', 'Quick actions'), title: tr('สลับระดับแอนิเมชัน', 'Cycle animation intensity'), run: () => update(d => { const o = ['full', 'balanced', 'reduced'] as const; d.session.motion = o[(o.indexOf(d.session.motion ?? 'balanced') + 1) % 3] }) },
      { id: 'act:logout', group: tr('คำสั่งด่วน', 'Quick actions'), title: tr('ออกจากระบบ', 'Sign out'), run: () => { logout(); nav('/') } },
    ]
    if (role === 'student') quick.unshift(
      { id: 'act:deploy', group: tr('คำสั่งด่วน', 'Quick actions'), title: tr('สร้าง Deployment ใหม่', 'New deployment'), run: go('/app/deployments/new') },
      { id: 'act:addproj', group: tr('คำสั่งด่วน', 'Quick actions'), title: tr('เพิ่มผลงาน Portfolio', 'Add portfolio project'), run: go('/app/portfolio?add=1') },
      { id: 'act:analyze', group: tr('คำสั่งด่วน', 'Quick actions'), title: tr('วิเคราะห์ทักษะของฉัน', 'Analyze my skills'), run: go('/app/skills?analyze=1') })
    const s = q.trim().toLowerCase()
    const hits: Cmd[] = runSearch(db, role, db.session.userId, q).map((h, i) => ({ id: `hit:${h.group}:${h.to}:${i}`, group: h.group, title: h.title, sub: h.sub, run: go(h.to) }))
    const match = (c: Cmd) => !s || (c.title + ' ' + c.group).toLowerCase().includes(s)
    return [...pages.filter(match), ...quick.filter(match), ...hits]
  }, [db, role, q, lang, tr, nav, update, logout])
  const shown = !q.trim() && recent.length ? [...cmds.filter(c => recent.includes(c.id)).sort((a, b) => recent.indexOf(a.id) - recent.indexOf(b.id)).map(c => ({ ...c, group: tr('ล่าสุด', 'Recent') })), ...cmds] : cmds
  const exec = (c: Cmd) => { try { localStorage.setItem(RECENT_KEY, JSON.stringify([c.id, ...readRecent().filter(x => x !== c.id)].slice(0, 5))) } catch { /* ignore */ } onClose(); c.run() }
  useEffect(() => { setIdx(0) }, [q])
  useEffect(() => { listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }) }, [idx])
  if (!open) return null
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setIdx(i => Math.min(shown.length - 1, i + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setIdx(i => Math.max(0, i - 1)) }
    else if (e.key === 'Enter') { e.preventDefault(); const c = shown[idx]; if (c) exec(c) }
    else if (e.key === 'Escape') { e.preventDefault(); onClose() }
  }
  let last = ''
  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center bg-slate-950/50 p-4 pt-[12vh] backdrop-blur-sm" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }} role="presentation">
      <div role="dialog" aria-modal="true" aria-label={tr('คำสั่งและค้นหา', 'Command palette')} className="glass w-full max-w-xl animate-pop overflow-hidden rounded-2xl shadow-glow" onKeyDown={onKey}>
        <div className="relative border-b" style={{ borderColor: 'var(--border)' }}><Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" /><input autoFocus role="combobox" aria-expanded aria-controls="cmd-list" aria-activedescendant={`cmd-${idx}`} value={q} onChange={e => setQ(e.target.value)} placeholder={tr('พิมพ์คำสั่ง หรือค้นหาโปรเจกต์ งาน ทักษะ สายงาน บริษัท…', 'Type a command or search projects, assignments, skills, careers, companies…')} className="w-full bg-transparent py-4 pl-11 pr-4 text-sm outline-none" /></div>
        <ul id="cmd-list" ref={listRef} role="listbox" className="max-h-[50vh] overflow-auto p-2">
          {shown.length === 0 && <li className="py-8 text-center text-sm text-slate-500">{tr('ไม่พบผลลัพธ์', 'No results')}</li>}
          {shown.map((c, i) => { const head = c.group !== last; last = c.group; return (
            <li key={c.id + i} role="presentation">{head && <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">{c.group}</p>}
              <button id={`cmd-${i}`} role="option" aria-selected={i === idx} onMouseMove={() => setIdx(i)} onClick={() => exec(c)} className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm ${i === idx ? 'bg-gradient-to-r from-brand to-violet2 text-white' : ''}`}><span className="truncate">{c.title}</span>{c.sub && <span className={`truncate text-xs ${i === idx ? 'text-white/80' : 'text-slate-500'}`}>{c.sub}</span>}</button></li>) })}
        </ul>
        <p className="flex flex-wrap gap-x-4 border-t px-4 py-2 text-[11px] text-slate-500" style={{ borderColor: 'var(--border)' }}><span>↑↓ {tr('เลือก', 'navigate')}</span><span>Enter {tr('เปิด', 'run')}</span><span>Esc {tr('ปิด', 'close')}</span><span className="ml-auto">{tr(`ผลลัพธ์ตามบทบาท: ${role}`, `Results scoped to role: ${role}`)}</span></p>
      </div>
    </div>
  )
}

function NotifBell() {
  const { db, update, tr, lang } = useApp(); const nav = useNavigate()
  const [open, setOpen] = useState(false); const ref = useRef<HTMLDivElement>(null)
  const mine = db.notifications.filter(n => n.userId === db.session.userId).sort((a, b) => +new Date(b.date) - +new Date(a.date))
  const unread = mine.filter(n => !n.read).length
  useEffect(() => { const h = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }; document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h) }, [])
  return (
    <div ref={ref} className="relative">
      <button className="btn-ghost relative !p-2" aria-label={tr('การแจ้งเตือน', 'Notifications') + (unread ? ` (${unread})` : '')} aria-expanded={open} onClick={() => setOpen(!open)}>
        <Bell size={19} />{unread > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-err px-1 text-[10px] font-bold text-white">{unread}</span>}
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-[22rem] max-w-[calc(100vw-1.5rem)] animate-pop rounded-2xl border border-slate-200 bg-white shadow-pop dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800"><b className="text-sm">{tr('การแจ้งเตือน', 'Notifications')}</b>
            <button className="text-xs text-brand hover:underline" onClick={() => update(d => d.notifications.forEach(n => { if (n.userId === d.session.userId) n.read = true }))}>{tr('อ่านทั้งหมด', 'Mark all read')}</button></div>
          <ul className="max-h-80 overflow-auto">
            {mine.length === 0 && <li className="p-6 text-center text-sm text-slate-500">{tr('ไม่มีการแจ้งเตือน', 'Nothing here')}</li>}
            {mine.slice(0, 6).map(n => (
              <li key={n.id}><button onClick={() => { update(d => { const x = d.notifications.find(y => y.id === n.id); if (x) x.read = true }); setOpen(false); if (n.link) nav(n.link) }} className={cx('flex w-full gap-3 px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800', !n.read && 'bg-brand-50/60 dark:bg-brand/10')}>
                <span className={cx('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-brand')} /><span><span className="block text-sm font-medium">{n.title}</span><span className="block text-xs text-slate-500">{n.body}</span><span className="text-[11px] text-slate-400">{relTime(n.date, lang)}</span></span></button></li>
            ))}
          </ul>
          <Link to="/app/notifications" onClick={() => setOpen(false)} className="block border-t border-slate-100 px-4 py-2.5 text-center text-sm font-medium text-brand hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800">{tr('ดูทั้งหมด', 'View all')}</Link>
        </div>
      )}
    </div>
  )
}

export function Layout() {
  const { db, update, role, me, tr, lang, logout, setRole, resetDemo, toast } = useApp()
  const nav = useNavigate(); const loc = useLocation()
  const [mobile, setMobile] = useState(false); const [search, setSearch] = useState(false)
  const [ask, confirmNode] = useConfirm()
  const collapsed = db.session.collapsed
  useEffect(() => { setMobile(false) }, [loc.pathname])
  useEffect(() => { window.scrollTo(0, 0) }, [loc.pathname])
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearch(true) } }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [])
  useEffect(() => {
    if (role !== 'student' || !db.session.userId) return
    const u = db.users.find(x => x.id === db.session.userId); if (!u) return
    const have = new Set(u.achievements ?? []); const fresh = ACHIEVEMENTS.filter(a => !have.has(a.id) && achievementDone(db, u.id, a))
    if (!fresh.length) return
    update(d => { const x = d.users.find(y => y.id === u.id)!; x.achievements = [...(x.achievements ?? []), ...fresh.map(a => a.id)]; fresh.forEach(a => (u.achievements ? pushNotif : () => {})(d, u.id, { type: 'achievement', title: `ปลดล็อก: ${a.th}`, body: a.descTh, link: '/app' })) })
    if (u.achievements) fresh.forEach(a => toast(`${a.icon} ${tr('ปลดล็อกความสำเร็จ', 'Achievement unlocked')}: ${lang === 'th' ? a.th : a.en}`))
  }) // eslint-disable-line
  if (!role || !me) return null
  const items = NAV[role]
  const segs = loc.pathname.replace(/^\/app\/?/, '').split('/').filter(Boolean)
  const crumbs = [{ label: tr('หน้าหลัก', 'Home'), to: '/app' }, ...segs.map((s, i) => ({ label: CRUMBS[s] ? tr(...CRUMBS[s]) : s.startsWith('dp') ? s.toUpperCase() : s.startsWith('s0') || s.startsWith('s1') || s.startsWith('s2') ? tr('โปรไฟล์', 'Profile') : s, to: '/app/' + segs.slice(0, i + 1).join('/') }))]
  const name = lang === 'th' ? me.name : ('nameEn' in me ? me.nameEn : me.name)

  const SideNav = ({ onNav }: { onNav?: () => void }) => (
    <nav aria-label={tr('เมนูหลัก', 'Main navigation')} className="flex-1 space-y-1 overflow-auto p-3">
      {items.map(it => (
        <NavLink key={it.to} to={it.to} end={it.end} onClick={onNav} title={collapsed ? tr(it.th, it.en) : undefined}
          className={({ isActive }) => cx('flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition', isActive ? 'bg-gradient-to-r from-brand to-violet2 text-white shadow-glow' : 'text-slate-600 hover:bg-violet-100/60 dark:text-slate-300 dark:hover:bg-white/5', collapsed && !onNav && 'justify-center px-0')}>
          {it.icon}{(!collapsed || onNav) && <span>{tr(it.th, it.en)}</span>}
        </NavLink>
      ))}
    </nav>
  )
  const logoutNow = async () => { if (await ask({ title: tr('ออกจากระบบ?', 'Sign out?'), body: tr('คุณจะกลับไปหน้าเข้าสู่ระบบ ข้อมูลสาธิตยังคงอยู่ในเบราว์เซอร์นี้', 'You will return to the login screen. Demo data stays in this browser.') })) { logout(); nav('/login') } }
  const reset = async () => { if (await ask({ title: tr('รีเซ็ตข้อมูลสาธิต?', 'Reset demo data?'), danger: true, confirmLabel: tr('รีเซ็ต', 'Reset'), body: tr('ข้อมูลที่คุณเพิ่ม/แก้ไขทั้งหมดจะถูกลบและกลับเป็นข้อมูลตัวอย่างเริ่มต้น', 'All changes will be discarded and the initial sample data restored.') })) { resetDemo(); toast(tr('รีเซ็ตข้อมูลสาธิตแล้ว', 'Demo data reset')); nav('/app') } }

  return (
    <div className="flex min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[200] focus:rounded-lg focus:bg-brand focus:px-3 focus:py-2 focus:text-white">{tr('ข้ามไปเนื้อหาหลัก', 'Skip to content')}</a>
      {/* desktop sidebar */}
      <aside className={cx('sticky top-0 hidden h-screen shrink-0 flex-col glass border-r transition-all lg:flex', collapsed ? 'w-[72px]' : 'w-64')}>
        <div className={cx('flex h-16 items-center border-b border-slate-100 px-4 dark:border-slate-800', collapsed && 'justify-center px-0')}>
          <Link to="/app" aria-label="CampusCloud home">{collapsed ? <Logo size={30} /> : <Logo />}</Link>
        </div>
        <SideNav />
        <div className="border-t border-slate-100 p-3 dark:border-slate-800">
          {!collapsed && <div className="mb-2 rounded-xl bg-gradient-to-br from-brand/10 to-violet2/10 p-3 text-xs text-slate-600 dark:text-slate-300"><b className="text-brand">Demo Environment</b><br />{tr('ข้อมูลทั้งหมดเป็นข้อมูลสาธิต เก็บใน LocalStorage ของเบราว์เซอร์', 'All data is demo data stored in your browser LocalStorage.')}</div>}
          <button className="btn-ghost w-full !justify-start" onClick={() => update(d => { d.session.collapsed = !d.session.collapsed })} aria-label={tr('ย่อ/ขยายแถบข้าง', 'Collapse sidebar')}>{collapsed ? <PanelLeftOpen size={18} /> : <><PanelLeftClose size={18} />{tr('ย่อเมนู', 'Collapse')}</>}</button>
        </div>
      </aside>
      {/* mobile drawer */}
      {mobile && (
        <div className="fixed inset-0 z-[70] lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setMobile(false)} />
          <div className="absolute inset-y-0 left-0 flex w-72 animate-slideInL flex-col bg-white shadow-pop dark:bg-[#0E1626]">
            <div className="flex h-16 items-center justify-between border-b border-slate-100 px-4 dark:border-slate-800"><Logo /><button aria-label="Close" className="btn-ghost !p-1.5" onClick={() => setMobile(false)}><X size={18} /></button></div>
            <SideNav onNav={() => setMobile(false)} />
          </div>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-2 glass border-b px-3 sm:px-5">
          <button className="btn-ghost !p-2 lg:hidden" aria-label="Menu" onClick={() => setMobile(true)}><MenuIcon size={20} /></button>
          <button onClick={() => setSearch(true)} className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left text-sm text-slate-500 hover:border-brand sm:max-w-md dark:border-slate-700 dark:bg-slate-900" aria-label={tr('ค้นหา', 'Search')}>
            <Search size={16} /><span className="truncate">{tr('ค้นหา…', 'Search…')}</span><kbd className="ml-auto hidden rounded border border-slate-300 px-1.5 text-[10px] sm:block dark:border-slate-600">Ctrl K</kbd>
          </button>
          <div className="ml-auto flex items-center gap-1">
            <Badge tone="amber" className="hidden !text-[11px] md:inline-flex" dot>Demo Environment</Badge>
            <Menu label={tr('สลับบทบาท (Demo)', 'Switch role (Demo)')} trigger={<span className="flex items-center gap-1.5 px-1 text-sm"><Repeat size={16} /><span className="hidden sm:inline">{tr(...ROLE_LABEL[role])}</span></span>}
              items={(['student', 'instructor', 'company', 'admin'] as Role[]).map(r => ({ label: <span className="flex w-full items-center justify-between gap-4">{tr(...ROLE_LABEL[r])}{r === role && <CheckCheck size={14} className="text-brand" />}</span>, onClick: () => { setRole(r); nav('/app'); toast(tr(`สลับเป็น ${ROLE_LABEL[r][0]} (จำลอง)`, `Switched to ${ROLE_LABEL[r][1]} (simulated)`), 'info') } }))} />
            <button className="btn-ghost !p-2" aria-label="Language" onClick={() => update(d => { d.session.lang = d.session.lang === 'th' ? 'en' : 'th' })}><Languages size={18} /><span className="text-xs font-semibold">{lang === 'th' ? 'TH' : 'EN'}</span></button>
            <button className="btn-ghost !p-2" aria-label={tr('สลับธีม', 'Toggle theme')} onClick={() => update(d => { d.session.theme = d.session.theme === 'dark' ? 'light' : 'dark' })}>{db.session.theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</button>
            <NotifBell />
            <Menu label={tr('เมนูโปรไฟล์', 'Profile menu')} trigger={<span className="flex items-center gap-2"><Avatar name={me.name} hue={'hue' in me ? me.hue : 220} size={30} /></span>}
              items={[
                { label: <span><b className="block">{name}</b><span className="text-xs text-slate-500">{tr(...ROLE_LABEL[role])}</span></span>, onClick: () => nav('/app/settings') },
                'sep',
                { label: tr('ตั้งค่า', 'Settings'), icon: <Settings size={16} />, onClick: () => nav('/app/settings') },
                { label: tr('การแจ้งเตือน', 'Notifications'), icon: <BellRing size={16} />, onClick: () => nav('/app/notifications') },
                { label: tr('รีเซ็ตข้อมูลสาธิต', 'Reset demo data'), icon: <RotateCcw size={16} />, onClick: reset },
                'sep',
                { label: tr('ออกจากระบบ', 'Sign out'), icon: <LogOut size={16} />, onClick: logoutNow, danger: true },
              ]} />
          </div>
        </header>
        <main id="main" className="mx-auto min-w-0 w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1 text-xs text-slate-500">
            {crumbs.map((c, i) => <span key={i} className="flex items-center gap-1">{i > 0 && <ChevronRight size={12} />}{i === crumbs.length - 1 ? <span aria-current="page" className="font-medium text-slate-700 dark:text-slate-200">{c.label}</span> : <Link className="hover:text-brand" to={c.to}>{c.label}</Link>}</span>)}
          </nav>
          <div key={loc.pathname} className="min-w-0 animate-fadeIn"><Outlet /></div>
        </main>
        <footer className="border-t border-slate-200 px-6 py-3 text-center text-xs text-slate-500 dark:border-slate-800">
          <ShieldCheck size={12} className="mr-1 inline" />{tr('CampusCloud ต้นแบบเพื่อการสาธิต — บทบาทและสิทธิ์เป็นการจำลองฝั่ง Client ไม่ใช่ระบบความปลอดภัยจริง', 'CampusCloud demonstration prototype — roles/permissions are client-side simulation, not production security.')}
        </footer>
      </div>
      {role === 'student' && <FloatingCoach />}
      <GlobalSearch open={search} onClose={() => setSearch(false)} />
      {confirmNode}
      <Toasts />
      <div className="sr-only"><Cloud /><Briefcase /><Trash2 /></div>
    </div>
  )
}
