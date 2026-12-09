import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, GraduationCap, Users, Building2, ShieldCheck, Languages, ArrowLeft, Info, Moon, Sun } from 'lucide-react'
import { Logo, ROLE_LABEL } from '../../components/Layout'
import { useApp } from '../../lib/store'
import { Field, Modal, Notice, Segmented, TextInput, Check } from '../../components/ui'
import { isEmail } from '../../lib/util'
import type { Role } from '../../lib/types'

export default function Login() {
  const { db, update, lang, tr, login, toast } = useApp(); const nav = useNavigate()
  const [email, setEmail] = useState(''); const [pw, setPw] = useState(''); const [show, setShow] = useState(false); const [remember, setRemember] = useState(false)
  const [role, setRole] = useState<Role>('student'); const [err, setErr] = useState<{ email?: string; pw?: string }>({}); const [busy, setBusy] = useState(false)
  const [forgot, setForgot] = useState(false); const [fEmail, setFEmail] = useState(''); const [fSent, setFSent] = useState(false)

  const demo: { role: Role; id: string; icon: typeof Users; color: string; desc: string }[] = [
    { role: 'student', id: 's01', icon: GraduationCap, color: 'from-blue-500 to-indigo-500', desc: tr('นภัสสร ใจดี · IT ปี 3', 'Napatsorn J. · IT Year 3') },
    { role: 'instructor', id: 'i01', icon: Users, color: 'from-violet-500 to-purple-600', desc: tr('อ.วิชัย พัฒนากุล', 'Dr. Wichai P.') },
    { role: 'company', id: 'c01', icon: Building2, color: 'from-teal-500 to-cyan-500', desc: 'NimbusTech Solutions' },
    { role: 'admin', id: 'a01', icon: ShieldCheck, color: 'from-slate-700 to-slate-900', desc: tr('ผู้ดูแลระบบ', 'System admin') },
  ]
  const go = (r: Role, id: string, rem = false) => { login(r, id, rem); toast(tr(`เข้าสู่ระบบ (จำลอง) ในบทบาท ${ROLE_LABEL[r][0]}`, `Signed in (simulated) as ${ROLE_LABEL[r][1]}`)); nav(r === 'admin' ? '/app/system' : '/app') }
  const submit = (e: React.FormEvent) => {
    e.preventDefault(); const er: typeof err = {}
    if (!email.trim()) er.email = tr('กรุณากรอกอีเมลมหาวิทยาลัย', 'University email is required')
    else if (!isEmail(email)) er.email = tr('รูปแบบอีเมลไม่ถูกต้อง', 'Invalid email format')
    if (!pw) er.pw = tr('กรุณากรอกรหัสผ่าน', 'Password is required'); else if (pw.length < 6) er.pw = tr('รหัสผ่านอย่างน้อย 6 ตัวอักษร (เพื่อการสาธิต)', 'At least 6 characters (demo rule)')
    setErr(er); if (Object.keys(er).length) return
    setBusy(true)
    setTimeout(() => {
      const u = db.users.find(x => x.email.toLowerCase() === email.toLowerCase()); const c = db.companies.find(x => x.email.toLowerCase() === email.toLowerCase())
      setBusy(false)
      if (u && u.account === 'inactive') { setErr({ email: tr('บัญชีนี้ถูกปิดใช้งาน (จำลอง)', 'This account is deactivated (simulated)') }); return }
      if (u) go(u.role, u.id, remember); else if (c) go('company', c.id, remember)
      else go(role, role === 'student' ? 's01' : role === 'instructor' ? 'i01' : role === 'company' ? 'c01' : 'a01', remember)
    }, 600)
    setPw('') // never keep password in state longer than needed
  }
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hero-bg relative hidden flex-col justify-between p-10 text-white lg:flex">
        <Logo light />
        <div><h1 className="text-4xl font-extrabold leading-tight">{tr('จากผลงานในห้องเรียน', 'From Classroom')}<br />{tr('สู่เส้นทางอาชีพ', 'to Career')}</h1>
          <p className="mt-4 max-w-md text-slate-300">{tr('ทดลองเข้าสู่ระบบด้วยบัญชีสาธิต 4 บทบาท เพื่อสำรวจ Deploy, Portfolio, Skill Passport และ Career Explorer', 'Explore Deploy, Portfolio, Skill Passport and Career Explorer with four demo roles.')}</p></div>
        <p className="text-xs text-slate-400">Demo Environment · {tr('ข้อมูลทั้งหมดเป็นข้อมูลสมมติ', 'all data is fictional')}</p>
      </div>
      <div className="flex flex-col bg-white px-5 py-6 sm:px-10 dark:bg-[#0B1120]">
        <div className="flex items-center justify-between"><Link to="/" className="btn-ghost !px-2 text-sm"><ArrowLeft size={16} />{tr('หน้าแรก', 'Home')}</Link>
          <div className="flex gap-1"><button className="btn-ghost !p-2" aria-label="Language" onClick={() => update(d => { d.session.lang = lang === 'th' ? 'en' : 'th' })}><Languages size={18} /><span className="text-xs font-semibold">{lang === 'th' ? 'TH' : 'EN'}</span></button>
            <button className="btn-ghost !p-2" aria-label="Theme" onClick={() => update(d => { d.session.theme = d.session.theme === 'dark' ? 'light' : 'dark' })}>{db.session.theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</button></div></div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-8">
          <div className="lg:hidden"><Logo /></div>
          <h2 className="mt-4 text-2xl font-bold text-navy dark:text-white">{tr('เข้าสู่ระบบ', 'Sign in')}</h2>
          <p className="muted mt-1">{tr('ใช้อีเมลมหาวิทยาลัย หรือเลือกบัญชีสาธิตด้านล่างได้ทันที', 'Use a university email or pick a demo account below.')}</p>

          <p className="mb-2 mt-6 text-xs font-semibold uppercase tracking-wide text-slate-500">{tr('บัญชีสาธิต (คลิกเพื่อเข้าทันที)', 'Demo accounts (click to enter)')}</p>
          <div className="grid grid-cols-2 gap-3">{demo.map(d => (
            <button key={d.role} onClick={() => go(d.role, d.id)} className="group rounded-2xl border border-slate-200 p-3 text-left transition hover:-translate-y-0.5 hover:border-brand hover:shadow-pop dark:border-slate-700">
              <span className={`flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br text-white ${d.color}`}><d.icon size={18} /></span>
              <p className="mt-2 text-sm font-semibold">{tr(ROLE_LABEL[d.role][0] + ' Demo', ROLE_LABEL[d.role][1] + ' Demo')}</p><p className="text-xs text-slate-500">{d.desc}</p></button>))}</div>

          <div className="my-6 flex items-center gap-3 text-xs text-slate-400"><span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />{tr('หรือกรอกแบบฟอร์ม (จำลอง)', 'or use the form (simulated)')}<span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" /></div>
          <form onSubmit={submit} noValidate className="space-y-4">
            <Field label={tr('อีเมลมหาวิทยาลัย', 'University email')} required error={err.email}><TextInput type="email" autoComplete="username" placeholder="napatsorn.j@student.example.edu" value={email} onChange={e => setEmail(e.target.value)} /></Field>
            <Field label={tr('รหัสผ่าน', 'Password')} required error={err.pw}>
              <div className="relative"><TextInput type={show ? 'text' : 'password'} autoComplete="current-password" value={pw} onChange={e => setPw(e.target.value)} className="pr-10" />
                <button type="button" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600">{show ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
            </Field>
            <div><p className="mb-1 text-sm font-medium">{tr('เข้าสู่ระบบในบทบาท (กรณีอีเมลไม่ตรงบัญชีสาธิต)', 'Role (if email is not a demo account)')}</p>
              <Segmented label="role" value={role} onChange={setRole} options={(['student', 'instructor', 'company', 'admin'] as Role[]).map(r => ({ id: r, label: tr(...ROLE_LABEL[r]) }))} /></div>
            <div className="flex items-center justify-between"><Check checked={remember} onChange={setRemember} label={tr('จดจำฉัน', 'Remember me')} /><button type="button" className="text-sm text-brand hover:underline" onClick={() => { setForgot(true); setFSent(false) }}>{tr('ลืมรหัสผ่าน?', 'Forgot password?')}</button></div>
            <button className="btn-grad w-full !py-2.5" disabled={busy}>{busy ? tr('กำลังตรวจสอบ…', 'Checking…') : tr('เข้าสู่ระบบ', 'Sign in')}</button>
          </form>
          <div className="mt-5"><Notice tone="amber" icon={<Info size={18} />} title={tr('ระบบจำลองเท่านั้น', 'Simulation only')}>{tr('ไม่มีเซิร์ฟเวอร์ยืนยันตัวตนจริง ไม่เก็บรหัสผ่านใด ๆ และสิทธิ์ของแต่ละบทบาทถูกจำลองฝั่ง Client เพื่อการสาธิต ไม่ใช่การควบคุมความปลอดภัยระดับใช้งานจริง', 'There is no real auth server; no passwords are stored. Role permissions are simulated client-side for demonstration — not production security controls.')}</Notice></div>
        </div>
      </div>
      <Modal open={forgot} onClose={() => setForgot(false)} title={tr('ลืมรหัสผ่าน (สาธิต)', 'Forgot password (demo)')} size="sm" footer={fSent ? <button className="btn-primary" onClick={() => setForgot(false)}>{tr('ตกลง', 'OK')}</button> : <><button className="btn-outline" onClick={() => setForgot(false)}>{tr('ยกเลิก', 'Cancel')}</button><button className="btn-primary" disabled={!isEmail(fEmail)} onClick={() => setFSent(true)}>{tr('ส่งลิงก์รีเซ็ต (จำลอง)', 'Send reset link (simulated)')}</button></>}>
        {fSent ? <Notice tone="green" title={tr('จำลองการส่งอีเมลแล้ว', 'Email simulated')}>{tr(`ไม่มีอีเมลถูกส่งจริงไปที่ ${fEmail} — ในระบบจริงผู้ใช้จะได้รับลิงก์ตั้งรหัสผ่านใหม่`, `No real email was sent to ${fEmail}. In production the user would receive a reset link.`)}</Notice>
          : <Field label={tr('อีเมลมหาวิทยาลัย', 'University email')} error={fEmail && !isEmail(fEmail) ? tr('รูปแบบอีเมลไม่ถูกต้อง', 'Invalid email') : undefined}><TextInput type="email" value={fEmail} onChange={e => setFEmail(e.target.value)} /></Field>}
      </Modal>
    </div>
  )
}
