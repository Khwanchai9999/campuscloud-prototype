import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {ArrowLeft, ArrowRight, CheckCircle2, Circle, ExternalLink, FileText, Link2, Loader2, Lock, Globe, Plus, RotateCcw, Trash2, XCircle, Info} from 'lucide-react'
import { Github } from '../../components/icons'
import { useApp, useUser } from '../../lib/store'
import { Badge, Card, Check, Empty, Field, Help, Notice, PageHeader, Progress, Radio, SearchBox, Select, Stepper, TextArea, TextInput, Toggle, StatusBadge } from '../../components/ui'
import { FRAMEWORKS } from '../../lib/catalog'
import { MOCK_REPOS, quotaFor } from '../../lib/engine'
import { BUILD_STAGES, BUILD_STAGES_TH, ERROR_INFO } from '../../lib/sim'
import { simulateBuild, cancelBuild } from '../../lib/build'
import { validSubdomain, uid, relTime } from '../../lib/util'
import { LogView } from '../../components/LogView'
import { DemoPreview } from '../../components/DemoPreview'
import type { Deployment } from '../../lib/types'

const PURPOSES = ['Personal Project', 'Academic Project', 'Team Project', 'Capstone Project', 'Competition Project']
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30)

export default function DeployWizard() {
  const { db, update, tr, lang, toast } = useApp(); const me = useUser(); const nav = useNavigate(); const [sp] = useSearchParams()
  const [step, setStep] = useState(0)
  const [gh, setGh] = useState(false); const [ghBusy, setGhBusy] = useState(false)
  const [rq, setRq] = useState(''); const [rv, setRv] = useState<'all' | 'public' | 'private'>('all'); const [repo, setRepo] = useState(sp.get('repo') ?? '')
  const r = MOCK_REPOS.find(x => x.name === repo)
  const [f, setF] = useState({ name: '', desc: '', branch: 'main', fw: 'react', root: './', build: 'npm run build', out: 'dist', install: 'npm install', auto: true, vis: 'private' as 'private' | 'public', purpose: 'Personal Project', mode: 'individual' as 'individual' | 'team', env: [{ key: 'VITE_API_URL', value: 'https://api.example.test' }] })
  const [sub, setSub] = useState(''); const [err, setErr] = useState<Record<string, string>>({})
  const [simFail, setSimFail] = useState(false); const [depId, setDepId] = useState(''); const [stage, setStage] = useState(-1); const [done, setDone] = useState<null | boolean>(null); const [prev, setPrev] = useState<Deployment | null>(null)
  const quota = quotaFor(db, me.id)
  const dep = db.deployments.find(d => d.id === depId)
  const connected = !!me.githubConnected
  useEffect(() => { setGh(connected) }, [connected])

  const pickRepo = (name: string) => {
    const x = MOCK_REPOS.find(y => y.name === name)!; setRepo(name)
    const fw = FRAMEWORKS.find(z => z.id === x.fw)!
    setF(p => ({ ...p, name: p.name || name, desc: p.desc || x.desc, branch: x.branches[0], fw: fw.id, build: fw.build, out: fw.out, install: fw.install })); setSub(s => s || slug(name).replace(/-(frontend|website|project)$/, ''))
  }
  useEffect(() => { const x = sp.get('repo'); if (x && connected) pickRepo(x) }, []) // eslint-disable-line
  const connect = () => { setGhBusy(true); setTimeout(() => { update(d => { const u = d.users.find(x => x.id === me.id); if (u) { u.githubConnected = true; u.githubUser = 'demo-user' } }); setGhBusy(false); toast(tr('เชื่อมต่อบัญชี GitHub สาธิตแล้ว (ไม่มีการขอ Token จริง)', 'Demo GitHub account connected (no real token requested)')) }, 900) }
  const disconnect = () => { update(d => { const u = d.users.find(x => x.id === me.id); if (u) { u.githubConnected = false; u.githubUser = '' } }); setRepo(''); toast(tr('ยกเลิกการเชื่อมต่อแล้ว', 'Disconnected'), 'info') }
  const repos = MOCK_REPOS.filter(x => (rv === 'all' || (rv === 'private') === x.private) && (!rq || (x.name + x.desc).toLowerCase().includes(rq.toLowerCase())))
  const fwObj = FRAMEWORKS.find(x => x.id === f.fw)!
  const subErr = useMemo(() => {
    if (!sub) return tr('กรุณากรอกชื่อโดเมนย่อย', 'Subdomain is required')
    if (!validSubdomain(sub)) return tr('ใช้ a–z, 0–9 และ - ความยาว 3–30 ตัว ห้ามขึ้นต้น/ลงท้ายด้วย -', 'Use a–z, 0–9, - (3–30 chars), no leading/trailing -')
    if (db.domain.reserved.includes(sub)) return tr('ชื่อนี้ถูกสงวนไว้โดยระบบ', 'This name is reserved')
    if (db.deployments.some(d => d.subdomain === sub)) return tr('ชื่อนี้ถูกใช้แล้ว ลองชื่ออื่น', 'Already taken — try another')
    return ''
  }, [sub, db.domain.reserved, db.deployments, tr])

  const validate2 = () => {
    const e: Record<string, string> = {}
    if (f.name.trim().length < 3) e.name = tr('ชื่อโปรเจกต์อย่างน้อย 3 ตัวอักษร', 'At least 3 characters')
    else if (db.deployments.some(d => d.studentId === me.id && d.name.toLowerCase() === f.name.trim().toLowerCase())) e.name = tr('คุณมีโปรเจกต์ชื่อนี้แล้ว', 'You already have a project with this name')
    if (!f.out.trim()) e.out = tr('ต้องระบุ Output directory', 'Output directory is required')
    if (f.fw !== 'static' && !f.build.trim()) e.build = tr('ต้องระบุ Build command', 'Build command is required')
    f.env.forEach((x, i) => { if ((x.key && !/^[A-Z][A-Z0-9_]*$/.test(x.key))) e[`env${i}`] = tr('ชื่อตัวแปรใช้ตัวพิมพ์ใหญ่และ _ เท่านั้น', 'UPPER_SNAKE_CASE only') })
    setErr(e); return !Object.keys(e).length
  }
  const next = () => {
    if (step === 0 && !repo) { toast(tr('กรุณาเลือก Repository', 'Please select a repository'), 'error'); return }
    if (step === 1 && !validate2()) return
    if (step === 2 && subErr) { setErr({ sub: subErr }); return }
    setErr({}); setStep(step + 1)
  }
  const create = (status: Deployment['status']): Deployment => {
    const d: Deployment = {
      id: `dp${String(db.deployments.length + 1).padStart(2, '0')}-${uid('').slice(1, 4)}`, studentId: me.id, name: f.name.trim(), desc: f.desc, framework: fwObj.name, repo: `demo-user/${repo}`, branch: f.branch, status, subdomain: sub, lastDeployAt: new Date().toISOString(),
      storageMB: 0, visibility: f.vis, purpose: f.purpose, teamMode: f.mode, rootDir: f.root, buildCmd: f.build, outputDir: f.out, installCmd: f.install, autoDeploy: f.auto, env: f.env.filter(x => x.key), versions: [], logs: [], team: [], createdAt: new Date().toISOString(), hue: Math.floor(Math.random() * 360),
    }
    update(db2 => { db2.deployments.unshift(d) }); return d
  }
  const saveDraft = () => { create('draft'); toast(tr('บันทึกฉบับร่างแล้ว', 'Draft saved')); nav('/app/deployments') }
  const startBuild = (existing?: Deployment, fail = simFail) => {
    if (!existing && quota.projects >= quota.maxProjects) { toast(tr('ครบโควตาโปรเจกต์แล้ว', 'Project quota reached'), 'error'); return }
    if (quota.active >= quota.maxActive && !existing) { toast(tr(`ครบโควตา active website (${quota.maxActive}) — เว็บนี้จะ Deploy ได้เมื่อหยุดเว็บอื่นก่อน`, `Active website quota (${quota.maxActive}) reached`), 'error'); return }
    const d = existing ?? create('queued'); setDepId(d.id); setStep(4); setStage(0); setDone(null)
    simulateBuild({ update, depId: d.id, getDep: () => d, fail, errorKind: fail ? 'simulated' : undefined, onStage: s => setStage(s), onDone: ok => { setDone(ok); toast(ok ? tr('Deploy สำเร็จ (จำลอง)', 'Deployment completed (simulated)') : tr('Deploy ล้มเหลว (จำลอง)', 'Deployment failed (simulated)'), ok ? 'success' : 'error') } })
  }
  const cancel = () => { if (depId) cancelBuild({ update, depId }, 'stopped'); setDone(false); setStage(-1); toast(tr('ยกเลิก Build แล้ว', 'Build cancelled'), 'info') }
  const cancelled = dep?.status === 'stopped' && done === false
  const sk = useRef(0); sk.current++

  return (
    <div>
      <PageHeader icon={<Plus size={20} />} title={tr('สร้าง Deployment ใหม่', 'New deployment')} desc={tr('Deploy เว็บ Static จาก GitHub Repository ใน 5 ขั้นตอน — กระบวนการทั้งหมดเป็นการจำลอง', 'Deploy a static site from GitHub in 5 steps — the whole process is simulated.')} actions={<Link to="/app/deployments" className="btn-ghost"><ArrowLeft size={16} />{tr('กลับรายการ', 'Back to list')}</Link>} />
      <Stepper current={step} steps={[tr('เชื่อม GitHub', 'Connect GitHub'), tr('ตั้งค่าโปรเจกต์', 'Configure'), tr('โดเมน', 'Domain'), tr('ตรวจสอบ', 'Review'), 'Build']} />

      {step === 0 && (
        <Card title={<span className="flex items-center gap-2"><Github size={18} />{tr('เลือก GitHub Repository', 'Select a GitHub repository')}</span>} actions={connected && <button className="btn-outline btn-sm" onClick={disconnect}>{tr('ยกเลิกการเชื่อมต่อ', 'Disconnect')}</button>}>
          {!connected ? (
            <div className="mx-auto max-w-md py-8 text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-900 text-white"><Github size={28} /></span>
              <h3 className="mt-4 font-semibold">{tr('เชื่อมต่อบัญชี GitHub (สาธิต)', 'Connect a GitHub account (demo)')}</h3>
              <p className="muted mt-1">{tr('จะใช้บัญชีจำลอง "demo-user" พร้อมรายการ Repository ตัวอย่าง', 'Uses a mock "demo-user" account with sample repositories.')}</p>
              <button className="btn-primary mt-5" onClick={connect} disabled={ghBusy}>{ghBusy ? <Loader2 className="animate-spin" size={16} /> : <Github size={16} />}{tr('เชื่อมต่อบัญชี GitHub สาธิต', 'Connect demo GitHub account')}</button>
              <div className="mt-5"><Notice tone="amber" title={tr('ไม่ใช่ OAuth จริง', 'Not real OAuth')}>{tr('ไม่มีการขอ Token หรือรหัสผ่าน GitHub ใด ๆ', 'No GitHub token or password is requested.')}</Notice></div>
            </div>
          ) : (
            <>
              <div className="mb-4 flex flex-wrap items-center gap-3"><Badge tone="green" dot>{tr('เชื่อมต่อแล้ว', 'Connected')}: @{me.githubUser || 'demo-user'} (mock)</Badge><SearchBox className="min-w-[14rem] flex-1" value={rq} onChange={setRq} placeholder={tr('ค้นหา Repository…', 'Search repositories…')} />
                <div className="w-40"><Select aria-label="visibility" value={rv} onChange={e => setRv(e.target.value as typeof rv)}><option value="all">{tr('ทั้งหมด', 'All')}</option><option value="public">Public</option><option value="private">Private</option></Select></div></div>
              {repos.length === 0 ? <Empty title={tr('ไม่พบ Repository', 'No repositories found')} /> : <ul className="grid gap-3 md:grid-cols-2" role="radiogroup" aria-label="repositories">{repos.map(x => (
                <li key={x.name}><button role="radio" aria-checked={repo === x.name} onClick={() => pickRepo(x.name)} className={`w-full rounded-xl border p-4 text-left transition ${repo === x.name ? 'border-brand bg-brand-50 ring-2 ring-brand/30 dark:bg-brand/10' : 'border-slate-200 hover:border-brand dark:border-slate-700'}`}>
                  <div className="flex items-center justify-between"><span className="font-mono text-sm font-semibold">{x.name}</span>{x.private ? <Badge><Lock size={11} />Private</Badge> : <Badge tone="green"><Globe size={11} />Public</Badge>}</div>
                  <p className="muted mt-1">{x.desc}</p><p className="mt-2 text-xs text-slate-500">{x.lang} · ⎇ {x.branches.join(', ')} · {tr('อัปเดต', 'updated')} {relTime(x.updated, lang)}</p></button></li>))}</ul>}
            </>)}
        </Card>
      )}

      {step === 1 && (
        <div className="grid gap-5 lg:grid-cols-3">
          <Card className="lg:col-span-2" title={tr('ตั้งค่าโปรเจกต์', 'Project settings')}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={tr('ชื่อโปรเจกต์', 'Project name')} required error={err.name} className="sm:col-span-2"><TextInput value={f.name} onChange={e => setF({ ...f, name: e.target.value })} maxLength={40} /></Field>
              <Field label={tr('คำอธิบาย', 'Description')} className="sm:col-span-2"><TextArea value={f.desc} onChange={e => setF({ ...f, desc: e.target.value })} maxLength={200} /></Field>
              <Field label="Repository"><TextInput value={`demo-user/${repo}`} readOnly disabled /></Field>
              <Field label={<span className="flex items-center gap-1">Branch <Help>{tr('สาขาของ Git ที่จะนำมา Build (ปกติคือ main)', 'The Git branch to build (usually main)')}</Help></span>}><Select value={f.branch} onChange={e => setF({ ...f, branch: e.target.value })}>{(r?.branches ?? ['main']).map(b => <option key={b}>{b}</option>)}</Select></Field>
              <Field label={<span className="flex items-center gap-1">Framework preset <Help>{tr('เลือกให้ตรงกับโปรเจกต์ ระบบจะเติมคำสั่ง Build ให้อัตโนมัติ', 'Pick your framework; build settings are prefilled.')}</Help></span>}><Select value={f.fw} onChange={e => { const x = FRAMEWORKS.find(z => z.id === e.target.value)!; setF({ ...f, fw: x.id, build: x.build, out: x.out, install: x.install }) }}>{FRAMEWORKS.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</Select></Field>
              <Field label={<span className="flex items-center gap-1">Root directory <Help>{tr('โฟลเดอร์ที่มีโค้ดโปรเจกต์ ถ้าอยู่ที่ราก Repository ให้ใช้ ./', 'Folder containing the project; ./ for repo root')}</Help></span>}><TextInput value={f.root} onChange={e => setF({ ...f, root: e.target.value })} /></Field>
              <Field label="Install command"><TextInput value={f.install} onChange={e => setF({ ...f, install: e.target.value })} placeholder={tr('(ไม่ต้องใช้สำหรับ HTML ล้วน)', '(not needed for plain HTML)')} /></Field>
              <Field label="Build command" error={err.build} required={f.fw !== 'static'}><TextInput value={f.build} onChange={e => setF({ ...f, build: e.target.value })} placeholder={tr('(ไม่ต้องใช้สำหรับ HTML ล้วน)', '(not needed for plain HTML)')} /></Field>
              <Field label={<span className="flex items-center gap-1">Output directory <Help>{tr('โฟลเดอร์ผลลัพธ์หลัง Build เช่น dist (Vite) หรือ out (Next.js export)', 'Build output folder: dist (Vite), out (Next.js export)')}</Help></span>} error={err.out} required><TextInput value={f.out} onChange={e => setF({ ...f, out: e.target.value })} /></Field>
              <Field label={tr('วัตถุประสงค์โปรเจกต์', 'Project purpose')}><Select value={f.purpose} onChange={e => setF({ ...f, purpose: e.target.value, mode: e.target.value === 'Team Project' ? 'team' : f.mode })}>{PURPOSES.map(p => <option key={p}>{p}</option>)}</Select></Field>
              <Field label={tr('รูปแบบโปรเจกต์', 'Ownership')}><Radio name="mode" value={f.mode} onChange={v => setF({ ...f, mode: v })} options={[{ id: 'individual', label: tr('รายบุคคล', 'Individual') }, { id: 'team', label: tr('ทีม', 'Team') }]} /></Field>
              <div className="sm:col-span-2"><p className="mb-1 text-sm font-medium">{tr('การมองเห็นโปรเจกต์', 'Project visibility')}</p><Radio name="vis" value={f.vis} onChange={v => setF({ ...f, vis: v })} options={[{ id: 'private', label: 'Private', desc: tr('ดูตัวอย่างได้เฉพาะคุณและอาจารย์ที่เกี่ยวข้อง', 'You and related instructors only') }, { id: 'public', label: 'Public', desc: tr('ทุกคนดูตัวอย่างได้ (ในโหมดสาธิต)', 'Anyone can preview (demo)') }]} /></div>
              <div className="sm:col-span-2"><Toggle checked={f.auto} onChange={v => setF({ ...f, auto: v })} label={tr('Auto-deploy เมื่อ Push', 'Auto-deploy on push')} desc={tr('Deploy ใหม่อัตโนมัติเมื่อมี Commit ใหม่ใน Branch นี้ (จำลอง)', 'Redeploy on new commits to this branch (simulated)')} /></div>
            </div>
            <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
              <div className="mb-2 flex items-center justify-between"><p className="text-sm font-semibold">{tr('Environment variables (ตัวอย่าง)', 'Environment variables (demo)')}</p><button className="btn-outline btn-sm" onClick={() => setF({ ...f, env: [...f.env, { key: '', value: '' }] })}><Plus size={14} />{tr('เพิ่ม', 'Add')}</button></div>
              <Notice tone="amber">{tr('ใช้ค่าสมมติเท่านั้น ห้ามใส่รหัสผ่าน API key หรือ Token จริง', 'Use fictional values only — never real passwords, API keys or tokens.')}</Notice>
              <div className="mt-3 space-y-2">{f.env.map((x, i) => (
                <div key={i} className="grid grid-cols-[1fr_1fr_auto] gap-2"><div><input aria-label="Key" className={`input font-mono ${err[`env${i}`] ? 'err' : ''}`} placeholder="KEY" value={x.key} onChange={e => setF({ ...f, env: f.env.map((y, j) => j === i ? { ...y, key: e.target.value.toUpperCase() } : y) })} />{err[`env${i}`] && <p className="mt-1 text-xs text-err">{err[`env${i}`]}</p>}</div>
                  <input aria-label="Value" className="input font-mono" placeholder="value (fictional)" value={x.value} onChange={e => setF({ ...f, env: f.env.map((y, j) => j === i ? { ...y, value: e.target.value } : y) })} />
                  <button className="btn-ghost !p-2" aria-label="remove" onClick={() => setF({ ...f, env: f.env.filter((_, j) => j !== i) })}><Trash2 size={16} /></button></div>))}</div>
            </div>
          </Card>
          <Card title={tr('คำแนะนำ', 'Tips')}><ul className="muted space-y-3"><li>• {tr('ถ้าไม่แน่ใจ ใช้ค่าเริ่มต้นที่ระบบเติมให้ได้เลย', 'Not sure? Keep the prefilled defaults.')}</li><li>• {tr('รองรับเฉพาะเว็บ Static: ไม่มีฝั่งเซิร์ฟเวอร์หรือฐานข้อมูล', 'Static sites only: no server runtime or databases.')}</li><li>• {tr('เลือก Private ไว้ก่อน แล้วค่อยเปิด Public เมื่อพร้อมแสดงผลงาน', 'Start Private, go Public when ready to show.')}</li></ul></Card>
        </div>
      )}

      {step === 2 && (
        <Card title={tr('กำหนดโดเมนย่อย', 'Configure subdomain')} className="max-w-3xl">
          <Notice tone="amber" title={tr('โดเมนตัวอย่าง', 'Example domain')}>{tr(`${db.domain.base} เป็นโดเมนสมมติ การจัดสรรโดเมนจริงของ RMUTT ยังไม่ได้รับการยืนยัน และไม่มีการตั้งค่า DNS/SSL จริง`, `${db.domain.base} is fictional. Actual RMUTT domain allocation is unconfirmed; no real DNS/SSL is configured.`)}</Notice>
          <div className="mt-4"><Field label={tr('ชื่อโดเมนย่อย', 'Subdomain name')} required error={err.sub ?? (sub ? subErr : undefined)} hint={!subErr && sub ? tr('✓ ใช้ชื่อนี้ได้', '✓ Available') : undefined}>
            <div className="flex items-center gap-2"><TextInput value={sub} onChange={e => { setSub(e.target.value.toLowerCase()); setErr({}) }} placeholder="hotel" maxLength={30} className="font-mono" /><span className="whitespace-nowrap font-mono text-sm text-slate-500">.{db.domain.base}</span></div></Field></div>
          <div className="mt-4 rounded-xl border border-slate-200 p-4 dark:border-slate-700"><p className="mb-1 text-xs font-semibold uppercase text-slate-500">{tr('ตัวอย่าง URL', 'URL preview')}</p><p className="break-all font-mono text-lg font-semibold text-brand">https://{sub || 'your-name'}.{db.domain.base}</p><p className="mt-1 text-xs text-slate-500">{tr('ตัวอย่างเท่านั้น — ไม่ได้เผยแพร่จริง', 'Example only — not actually published')}</p></div>
          <p className="muted mt-3">{tr('ชื่อสงวน:', 'Reserved:')} {db.domain.reserved.join(', ')}</p>
        </Card>
      )}

      {step === 3 && (
        <div className="grid gap-5 lg:grid-cols-3">
          <Card className="lg:col-span-2" title={tr('ตรวจสอบก่อน Deploy', 'Review before deploying')}>
            <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">{([
              [tr('ชื่อโปรเจกต์', 'Name'), f.name], ['Repository', `demo-user/${repo}`], ['Branch', f.branch], ['Framework', fwObj.name], ['Root directory', f.root], ['Install', f.install || '—'], ['Build', f.build || '—'], ['Output', f.out],
              [tr('โดเมน (ตัวอย่าง)', 'Domain (example)'), `${sub}.${db.domain.base}`], [tr('วัตถุประสงค์', 'Purpose'), `${f.purpose} · ${f.mode === 'team' ? 'Team' : 'Individual'}`], ['Auto-deploy', f.auto ? 'On' : 'Off'], [tr('การมองเห็น', 'Visibility'), f.vis], ['Env vars', `${f.env.filter(x => x.key).length}`],
            ] as [string, string][]).map(([k, v]) => <div key={k}><dt className="text-xs text-slate-500">{k}</dt><dd className="break-all font-medium">{v}</dd></div>)}</dl>
            {f.desc && <p className="muted mt-4">{f.desc}</p>}
          </Card>
          <div className="space-y-4">
            <Card title={tr('โควตาของคุณ', 'Your quota')}><div className="space-y-2 text-sm"><div className="flex justify-between"><span>{tr('โปรเจกต์', 'Projects')}</span><b>{quota.projects + 1}/{quota.maxProjects}</b></div><div className="flex justify-between"><span>Active</span><b>{quota.active + 1}/{quota.maxActive}</b></div>{(quota.projects >= quota.maxProjects || quota.active >= quota.maxActive) && <Notice tone="red">{tr('เกินโควตา — Deploy ไม่ได้ในขณะนี้', 'Quota exceeded — cannot deploy now')}</Notice>}</div></Card>
            <Card title={tr('ตัวเลือกสำหรับสาธิต', 'Demo options')}><Check checked={simFail} onChange={setSimFail} label={tr('จำลองการ Deploy ที่ล้มเหลว (เพื่อฝึกอ่าน Log)', 'Simulate a failed deployment (practice reading logs)')} /></Card>
            <div className="flex flex-col gap-2"><button className="btn-grad" onClick={() => startBuild()}><RocketIcon />{tr('Deploy (จำลอง)', 'Deploy (simulated)')}</button><button className="btn-outline" onClick={saveDraft}><FileText size={16} />{tr('บันทึกเป็นฉบับร่าง', 'Save as draft')}</button></div>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="grid gap-5 lg:grid-cols-5">
          <Card className="lg:col-span-2" title={tr('ขั้นตอน Build (จำลอง)', 'Build stages (simulated)')}>
            <Progress value={done === true ? 100 : done === false && !cancelled ? ((stage + 1) / 9) * 100 : Math.max(5, ((stage + 1) / 9) * 100)} tone={done === false ? 'red' : done ? 'green' : 'blue'} label="build progress" />
            <ol className="mt-4 space-y-2.5">{BUILD_STAGES.map((s, i) => {
              const failedHere = done === false && i === stage; const complete = done === true || i < stage; const active = i === stage && done === null
              return <li key={s} className="flex items-center gap-2.5 text-sm">{failedHere ? <XCircle size={18} className="text-err" /> : complete ? <CheckCircle2 size={18} className="text-ok" /> : active ? <Loader2 size={18} className="animate-spin text-brand" /> : <Circle size={18} className="text-slate-300" />}<span className={active ? 'font-semibold' : complete ? '' : 'text-slate-400'}>{lang === 'th' ? BUILD_STAGES_TH[i] : s}</span></li>
            })}</ol>
            <div className="mt-5 flex flex-wrap gap-2">
              {done === null && <button className="btn-outline" onClick={cancel}>{tr('ยกเลิก', 'Cancel')}</button>}
              {done === false && <button className="btn-primary" onClick={() => dep && startBuild(dep, false)}><RotateCcw size={16} />{tr('ลองใหม่ (Retry)', 'Retry')}</button>}
              {done === true && dep && <><button className="btn-primary" onClick={() => setPrev(dep)}><ExternalLink size={16} />{tr('เปิดตัวอย่างในเครื่อง', 'Open local preview')}</button><Link to={`/app/deployments/${dep.id}?tab=portfolio`} className="btn-outline">{tr('เพิ่มใน Portfolio', 'Add to Portfolio')}</Link></>}
              {dep && done !== null && <Link to={`/app/deployments/${dep.id}?tab=logs`} className="btn-outline"><FileText size={16} />{tr('ดู Log', 'View logs')}</Link>}
              <Link to="/app/deployments" className="btn-ghost">{tr('กลับรายการโปรเจกต์', 'Back to projects')}</Link>
            </div>
          </Card>
          <div className="space-y-4 lg:col-span-3">
            <div className="flex items-center justify-between"><h2 className="font-semibold">{tr('Terminal (บันทึกจำลอง)', 'Terminal (simulated log)')}</h2>{dep && <StatusBadge s={dep.status} />}</div>
            <LogView logs={dep?.logs ?? []} height="h-80" />
            {done === true && dep && <Notice tone="green" title={tr('Deploy สำเร็จในโหมดสาธิต', 'Deployment completed in demo mode')}>{tr(`บันทึก Deployment ในระบบแล้ว ตัวอย่างโดเมน ${dep.subdomain}.${db.domain.base} — ไม่ได้เผยแพร่เว็บจริง กด "เปิดตัวอย่างในเครื่อง" เพื่อดูภาพจำลอง`, `Record created. Example domain ${dep.subdomain}.${db.domain.base} — nothing was actually published.`)}</Notice>}
            {done === false && !cancelled && dep && <Notice tone="red" title={tr('Deploy ล้มเหลว (จำลอง)', 'Deployment failed (simulated)')}>{ERROR_INFO[dep.errorKind ?? 'simulated']?.cause} — {ERROR_INFO[dep.errorKind ?? 'simulated']?.fix}</Notice>}
          </div>
        </div>
      )}

      {step < 4 && (
        <div className="mt-6 flex justify-between">
          <button className="btn-outline" disabled={step === 0} onClick={() => setStep(step - 1)}><ArrowLeft size={16} />{tr('ย้อนกลับ', 'Back')}</button>
          {step < 3 && <button className="btn-primary" onClick={next} disabled={step === 0 && !connected}>{tr('ถัดไป', 'Next')}<ArrowRight size={16} /></button>}
        </div>
      )}
      <DemoPreview dep={prev} onClose={() => setPrev(null)} />
      <span className="hidden"><Link2 /><Info /></span>
    </div>
  )
}
const RocketIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z" /><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z" /></svg>
