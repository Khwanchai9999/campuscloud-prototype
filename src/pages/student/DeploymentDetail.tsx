import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {Archive, ArrowLeft, Copy, Download, ExternalLink, FolderPlus, History, Info, RotateCcw, Save, Sparkles, Trash2, Undo2, XCircle} from 'lucide-react'
import { Github } from '../../components/icons'
import { useApp, useUser } from '../../lib/store'
import { Badge, Card, Check, ChipSelect, ErrorState, Field, Notice, PageHeader, Progress, SearchBox, Select, StatusBadge, TableWrap, Tabs, TagInput, TextArea, TextInput, Thumb, Toggle, Radio, useConfirm, Empty } from '../../components/ui'
import { LogView } from '../../components/LogView'
import { DemoPreview } from '../../components/DemoPreview'
import { simulateBuild } from '../../lib/build'
import { ERROR_INFO } from '../../lib/sim'
import { PROJECT_CATEGORIES, FRAMEWORKS, VISIBILITIES } from '../../lib/catalog'
import { attachSkillEvidence, blankProject, pushNotif, TECH_BY_FRAMEWORK } from '../../lib/actions'
import { suggestSkills } from '../../lib/engine'
import { copyText, download, fmtDateTime, fmtSize, validSubdomain } from '../../lib/util'
import type { Deployment } from '../../lib/types'

export default function DeploymentDetail() {
  const { id } = useParams(); const { db, update, tr, lang, toast } = useApp(); const me = useUser(); const nav = useNavigate(); const [sp, setSp] = useSearchParams()
  const dep = db.deployments.find(d => d.id === id && d.studentId === me.id)
  const [tab, setTab] = useState(sp.get('tab') ?? 'overview'); const [prev, setPrev] = useState(false); const [ask, confirmNode] = useConfirm()
  useEffect(() => { setSp(tab === 'overview' ? {} : { tab }, { replace: true }) }, [tab]) // eslint-disable-line
  if (!dep) return <ErrorState title={tr('ไม่พบ Deployment นี้', 'Deployment not found')} desc={tr('อาจถูกลบแล้วหรือไม่ได้เป็นของคุณ', 'It may have been deleted or belongs to someone else.')} onRetry={() => nav('/app/deployments')} />
  const url = `${dep.subdomain}.${db.domain.base}`
  const busy = ['queued', 'building'].includes(dep.status)
  const redeploy = (fail = false) => { simulateBuild({ update, depId: dep.id, getDep: () => dep, speed: 1.6, fail, errorKind: fail ? 'simulated' : undefined, onDone: ok => toast(ok ? tr('Redeploy สำเร็จ (จำลอง)', 'Redeploy OK (simulated)') : tr('Redeploy ล้มเหลว (จำลอง)', 'Redeploy failed (simulated)'), ok ? 'success' : 'error') }); setTab('logs'); toast(tr('เริ่ม Redeploy (จำลอง)', 'Redeploy started'), 'info') }
  const portfolioProject = db.projects.find(p => p.deploymentId === dep.id)
  return (
    <div>
      <PageHeader title={<span className="flex flex-wrap items-center gap-3">{dep.name}<StatusBadge s={dep.status} /></span>} desc={<span className="font-mono text-xs">{url} <Badge tone="amber" className="ml-1 !text-[10px]">{tr('โดเมนตัวอย่าง', 'example domain')}</Badge></span>}
        actions={<><Link to="/app/deployments" className="btn-ghost"><ArrowLeft size={16} />{tr('กลับ', 'Back')}</Link><button className="btn-outline" onClick={() => setPrev(true)} disabled={!['ready', 'stopped', 'failed'].includes(dep.status)}><ExternalLink size={16} />{tr('เปิดตัวอย่าง', 'Preview')}</button><button className="btn-primary" disabled={busy || dep.status === 'draft'} onClick={() => redeploy()}><RotateCcw size={16} />Redeploy</button>{dep.status === 'draft' && <button className="btn-primary" onClick={() => redeploy()}>{tr('Deploy ตอนนี้', 'Deploy now')}</button>}</>} />
      <Tabs value={tab} onChange={setTab} tabs={[{ id: 'overview', label: 'Overview' }, { id: 'deployments', label: 'Deployments', count: dep.versions.length }, { id: 'logs', label: 'Build Logs' }, { id: 'settings', label: 'Settings' }, { id: 'portfolio', label: 'Portfolio' }]} />
      {tab === 'overview' && <Overview dep={dep} onPreview={() => setPrev(true)} />}
      {tab === 'deployments' && <Versions dep={dep} busy={busy} redeploy={() => redeploy()} />}
      {tab === 'logs' && <Logs dep={dep} />}
      {tab === 'settings' && <Settings dep={dep} ask={ask} />}
      {tab === 'portfolio' && <PortfolioTab dep={dep} project={portfolioProject} />}
      <DemoPreview dep={prev ? dep : null} onClose={() => setPrev(false)} />
      {confirmNode}
    </div>
  )
}

function Overview({ dep, onPreview }: { dep: Deployment; onPreview: () => void }) {
  const { db, tr, lang } = useApp(); const cur = dep.versions.find(v => v.current) ?? dep.versions[0]
  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <Card className="lg:col-span-2" pad={false}>
        <button onClick={onPreview} className="block w-full" aria-label={tr('เปิดตัวอย่าง', 'Open preview')}><Thumb hue={dep.hue} label={dep.name} className="h-56 w-full rounded-t-2xl" /></button>
        <div className="space-y-4 p-5">
          <p className="text-slate-600 dark:text-slate-300">{dep.desc || tr('ไม่มีคำอธิบาย', 'No description')}</p>
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            {([[tr('สถานะ', 'Status'), <StatusBadge key="s" s={dep.status} />], ['Framework', dep.framework], ['Repository', <span key="r" className="inline-flex items-center gap-1 font-mono text-xs"><Github size={12} />{dep.repo}</span>], ['Branch', dep.branch], [tr('โดเมนย่อย (ตัวอย่าง)', 'Subdomain (example)'), <span key="u" className="font-mono text-xs">{dep.subdomain}.{db.domain.base}</span>], [tr('วัตถุประสงค์', 'Purpose'), dep.purpose], [tr('การมองเห็น', 'Visibility'), dep.visibility], ['Auto-deploy', dep.autoDeploy ? 'On' : 'Off']] as [string, React.ReactNode][]).map(([k, v]) => <div key={k}><dt className="text-xs text-slate-500">{k}</dt><dd className="mt-0.5 font-medium">{v}</dd></div>)}
          </dl>
        </div>
      </Card>
      <div className="space-y-5">
        <Card title={tr('Deployment ล่าสุด', 'Latest deployment')}>{cur ? <div className="space-y-1 text-sm"><div className="flex items-center justify-between"><b>v{cur.v}</b><StatusBadge s={cur.status} /></div><p className="font-mono text-xs text-slate-500">{cur.commit}</p><p>{cur.msg}</p><p className="text-xs text-slate-500">{fmtDateTime(cur.date, lang)} · {cur.duration}s</p></div> : <p className="muted">{tr('ยังไม่เคย Deploy', 'Never deployed')}</p>}</Card>
        <Card title={tr('การใช้ทรัพยากร (จำลอง)', 'Resource usage (simulated)')}><div className="space-y-3 text-sm"><div><div className="mb-1 flex justify-between"><span>Storage</span><b>{dep.storageMB ? fmtSize(dep.storageMB) : '—'}</b></div><Progress value={(dep.storageMB / 1024) * 100} label="storage" /></div><div><div className="mb-1 flex justify-between"><span>{tr('เวลา Build โดยเฉลี่ย', 'Avg build time')}</span><b>{dep.versions.length ? Math.round(dep.versions.reduce((a, v) => a + v.duration, 0) / dep.versions.length) : 0}s</b></div></div></div></Card>
      </div>
    </div>
  )
}

function Versions({ dep, busy, redeploy }: { dep: Deployment; busy: boolean; redeploy: () => void }) {
  const { update, tr, lang, toast } = useApp(); const [ask, node] = useConfirm()
  const rollback = async (vid: string) => { const v = dep.versions.find(x => x.id === vid)!; if (await ask({ title: tr(`Rollback ไปเวอร์ชัน v${v.v}?`, `Roll back to v${v.v}?`), body: tr('จำลองการสลับกลับเป็นเวอร์ชันนี้ ไม่มีการเปลี่ยนแปลงบนเซิร์ฟเวอร์จริง', 'Simulated switch to this version. Nothing changes on a real server.') })) {
    update(d => { const x = d.deployments.find(y => y.id === dep.id)!; x.versions.forEach(z => (z.current = z.id === vid)); x.status = 'ready'; x.lastDeployAt = new Date().toISOString(); x.logs.push({ t: '[99:00]', lvl: 'info', msg: `Rollback to v${v.v} (${v.commit}) — simulated` }) }); toast(tr(`Rollback เป็น v${v.v} แล้ว (จำลอง)`, `Rolled back to v${v.v} (simulated)`)) } }
  return (
    <Card pad={false} title={tr('ประวัติ Deployment', 'Deployment history')} actions={<button className="btn-primary btn-sm" disabled={busy || dep.status === 'draft'} onClick={redeploy}><RotateCcw size={14} />Redeploy</button>}>
      {dep.versions.length === 0 ? <div className="p-5"><Empty title={tr('ยังไม่มีประวัติ', 'No history yet')} /></div> : (
        <TableWrap><thead className="bg-slate-50 dark:bg-slate-900/40"><tr>{[tr('เวอร์ชัน', 'Version'), 'Commit', tr('ข้อความ', 'Message'), tr('วันที่', 'Date'), tr('สถานะ', 'Status'), tr('เวลา Build', 'Duration'), ''].map((h, i) => <th key={i} className="th">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">{dep.versions.map(v => (
            <tr key={v.id}><td className="td font-semibold">v{v.v} {v.current && <Badge tone="blue">current</Badge>}</td><td className="td font-mono text-xs">{v.commit}</td><td className="td">{v.msg}</td><td className="td text-xs">{fmtDateTime(v.date, lang)}</td><td className="td"><StatusBadge s={v.status} /></td><td className="td">{v.duration}s</td>
              <td className="td text-right"><button className="btn-outline btn-sm" disabled={v.current || v.status !== 'ready' || busy} onClick={() => rollback(v.id)}><Undo2 size={13} />{tr('Rollback (จำลอง)', 'Rollback (sim)')}</button></td></tr>))}</tbody></TableWrap>)}
      {node}
    </Card>
  )
}

function Logs({ dep }: { dep: Deployment }) {
  const { tr, toast } = useApp(); const [q, setQ] = useState(''); const [lvl, setLvl] = useState('all')
  const logs = useMemo(() => dep.logs.filter(l => (lvl === 'all' || l.lvl === lvl) && (!q || l.msg.toLowerCase().includes(q.toLowerCase()))), [dep.logs, q, lvl])
  const text = dep.logs.map(l => `${l.t} [${l.lvl.toUpperCase()}] ${l.msg}`).join('\n')
  const info = dep.status === 'failed' ? ERROR_INFO[dep.errorKind ?? 'simulated'] : undefined
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3"><SearchBox className="min-w-[14rem] flex-1" value={q} onChange={setQ} placeholder={tr('ค้นหาใน Log…', 'Search logs…')} />
        <div className="w-40"><Select aria-label="level" value={lvl} onChange={e => setLvl(e.target.value)}>{['all', 'info', 'success', 'warn', 'error'].map(x => <option key={x} value={x}>{x === 'all' ? tr('ทุกระดับ', 'All levels') : x}</option>)}</Select></div>
        <button className="btn-outline" onClick={async () => toast((await copyText(text)) ? tr('คัดลอก Log แล้ว', 'Logs copied') : tr('คัดลอกไม่สำเร็จ', 'Copy failed'), 'info')}><Copy size={16} />{tr('คัดลอก', 'Copy')}</button>
        <button className="btn-outline" onClick={() => { download(`${dep.name}-demo-build.log`, `# CampusCloud demonstration log (simulated)\n${text}`); toast(tr('ดาวน์โหลด Log สาธิตแล้ว', 'Demo log downloaded')) }}><Download size={16} />{tr('ดาวน์โหลด', 'Download')}</button></div>
      <LogView logs={logs} height="h-96" highlight={q} />
      {dep.logs.length === 0 && <p className="muted">{tr('ยังไม่มี Log — Deploy หนึ่งครั้งเพื่อสร้างบันทึกจำลอง', 'No logs yet — run a deployment.')}</p>}
      {info && <Notice tone="red" icon={<XCircle size={18} />} title={tr(`คำอธิบายข้อผิดพลาด (จำลอง): ${info.title}`, `Error explanation (simulated): ${info.title}`)}><p><b>{tr('สาเหตุที่เป็นไปได้: ', 'Likely cause: ')}</b>{info.cause}</p><p className="mt-1"><b>{tr('วิธีแก้: ', 'Fix: ')}</b>{info.fix}</p></Notice>}
    </div>
  )
}

function Settings({ dep, ask }: { dep: Deployment; ask: ReturnType<typeof useConfirm>[0] }) {
  const { db, update, tr, toast } = useApp(); const me = useUser(); const nav = useNavigate()
  const init = { name: dep.name, desc: dep.desc, branch: dep.branch, framework: dep.framework, rootDir: dep.rootDir, installCmd: dep.installCmd, buildCmd: dep.buildCmd, outputDir: dep.outputDir, autoDeploy: dep.autoDeploy, visibility: dep.visibility, env: dep.env, team: dep.team, subdomain: dep.subdomain }
  const [f, setF] = useState(init); const [err, setErr] = useState<Record<string, string>>({})
  const dirty = JSON.stringify(f) !== JSON.stringify(init)
  const mates = db.users.filter(u => u.role === 'student' && u.id !== me.id && u.account === 'active')
  const save = () => {
    const e: Record<string, string> = {}
    if (f.name.trim().length < 3) e.name = tr('อย่างน้อย 3 ตัวอักษร', 'At least 3 chars')
    if (!validSubdomain(f.subdomain)) e.subdomain = tr('รูปแบบโดเมนย่อยไม่ถูกต้อง', 'Invalid subdomain')
    else if (db.deployments.some(d => d.id !== dep.id && d.subdomain === f.subdomain) || (f.subdomain !== dep.subdomain && db.domain.reserved.includes(f.subdomain))) e.subdomain = tr('ชื่อนี้ถูกใช้หรือถูกสงวน', 'Taken or reserved')
    if (!f.outputDir.trim()) e.outputDir = tr('ต้องระบุ', 'Required')
    setErr(e); if (Object.keys(e).length) return
    update(d => { const x = d.deployments.find(y => y.id === dep.id)!; Object.assign(x, f) }); toast(tr('บันทึกการตั้งค่าแล้ว', 'Settings saved'))
  }
  const archive = async () => { if (await ask({ title: tr('เก็บถาวรโปรเจกต์?', 'Archive project?'), body: tr('ทรัพยากรที่ใช้งานจะลดลง และ Portfolio ยังคงอยู่', 'Active resources drop; portfolio evidence stays.') })) { update(d => { const x = d.deployments.find(y => y.id === dep.id)!; x.status = 'archived' }); toast(tr('เก็บถาวรแล้ว', 'Archived')); nav('/app/deployments') } }
  const del = async () => { if (await ask({ title: tr('ลบโปรเจกต์นี้ถาวร?', 'Delete this project permanently?'), danger: true, confirmLabel: tr('ลบถาวร', 'Delete'), body: tr('การดำเนินการนี้ไม่สามารถย้อนกลับได้', 'This cannot be undone.') })) { update(d => { d.deployments = d.deployments.filter(y => y.id !== dep.id); d.projects.forEach(p => { if (p.deploymentId === dep.id) p.deploymentId = undefined }) }); toast(tr('ลบแล้ว', 'Deleted')); nav('/app/deployments') } }
  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <div className="space-y-5 lg:col-span-2">
        <Card title={tr('ทั่วไป', 'General')}><div className="grid gap-4 sm:grid-cols-2">
          <Field label={tr('ชื่อโปรเจกต์', 'Name')} required error={err.name}><TextInput value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></Field>
          <Field label="Branch"><TextInput value={f.branch} onChange={e => setF({ ...f, branch: e.target.value })} /></Field>
          <Field label={tr('คำอธิบาย', 'Description')} className="sm:col-span-2"><TextArea value={f.desc} onChange={e => setF({ ...f, desc: e.target.value })} /></Field>
          <Field label={tr('โดเมนย่อย (ตัวอย่าง)', 'Subdomain (example)')} error={err.subdomain}><TextInput className="font-mono" value={f.subdomain} onChange={e => setF({ ...f, subdomain: e.target.value.toLowerCase() })} /></Field>
          <Field label={tr('การมองเห็น', 'Visibility')}><Select value={f.visibility} onChange={e => setF({ ...f, visibility: e.target.value as 'public' | 'private' })}><option value="private">Private</option><option value="public">Public</option></Select></Field>
        </div></Card>
        <Card title={tr('Build settings', 'Build settings')}><div className="grid gap-4 sm:grid-cols-2">
          <Field label="Framework"><Select value={f.framework} onChange={e => setF({ ...f, framework: e.target.value })}>{FRAMEWORKS.map(x => <option key={x.id}>{x.name}</option>)}</Select></Field>
          <Field label="Root directory"><TextInput value={f.rootDir} onChange={e => setF({ ...f, rootDir: e.target.value })} /></Field>
          <Field label="Install command"><TextInput value={f.installCmd} onChange={e => setF({ ...f, installCmd: e.target.value })} /></Field>
          <Field label="Build command"><TextInput value={f.buildCmd} onChange={e => setF({ ...f, buildCmd: e.target.value })} /></Field>
          <Field label="Output directory" error={err.outputDir}><TextInput value={f.outputDir} onChange={e => setF({ ...f, outputDir: e.target.value })} /></Field>
          <div className="flex items-end"><Toggle checked={f.autoDeploy} onChange={v => setF({ ...f, autoDeploy: v })} label="Auto-deploy" /></div>
        </div></Card>
        <Card title={tr('Environment variables (สาธิต)', 'Environment variables (demo)')} actions={<button className="btn-outline btn-sm" onClick={() => setF({ ...f, env: [...f.env, { key: '', value: '' }] })}>+ {tr('เพิ่ม', 'Add')}</button>}>
          <Notice tone="amber">{tr('ใช้ค่าสมมติเท่านั้น', 'Fictional values only.')}</Notice>
          <div className="mt-3 space-y-2">{f.env.length === 0 && <p className="muted">{tr('ยังไม่มีตัวแปร', 'No variables')}</p>}{f.env.map((x, i) => <div key={i} className="grid grid-cols-[1fr_1fr_auto] gap-2"><input aria-label="Key" className="input font-mono" value={x.key} onChange={e => setF({ ...f, env: f.env.map((y, j) => j === i ? { ...y, key: e.target.value.toUpperCase() } : y) })} /><input aria-label="Value" className="input font-mono" value={x.value} onChange={e => setF({ ...f, env: f.env.map((y, j) => j === i ? { ...y, value: e.target.value } : y) })} /><button className="btn-ghost !p-2" aria-label="remove" onClick={() => setF({ ...f, env: f.env.filter((_, j) => j !== i) })}><Trash2 size={16} /></button></div>)}</div>
        </Card>
        <Card title={tr('สมาชิกทีม', 'Team members')}><ChipSelect value={f.team} onChange={v => setF({ ...f, team: v })} options={mates.slice(0, 14).map(m => ({ id: m.id, label: m.name }))} /><p className="muted mt-2">{tr('เลือกเพื่อนร่วมทีม (ข้อมูลสมมติ)', 'Pick teammates (fictional users)')}</p></Card>
        <div className="flex gap-2"><button className="btn-primary" onClick={save} disabled={!dirty}><Save size={16} />{tr('บันทึก', 'Save')}</button><button className="btn-outline" onClick={() => { setF(init); setErr({}) }} disabled={!dirty}>{tr('ยกเลิกการแก้ไข', 'Discard changes')}</button></div>
      </div>
      <Card title={tr('โซนอันตราย', 'Danger zone')} className="h-fit border-red-200 dark:border-red-900/60"><div className="space-y-3"><button className="btn-outline w-full" onClick={archive} disabled={dep.status === 'archived'}><Archive size={16} />{tr('เก็บถาวรโปรเจกต์', 'Archive project')}</button><button className="btn-danger w-full" onClick={del}><Trash2 size={16} />{tr('ลบโปรเจกต์', 'Delete project')}</button></div></Card>
    </div>
  )
}

function PortfolioTab({ dep, project }: { dep: Deployment; project?: ReturnType<typeof useApp>['db']['projects'][number] }) {
  const { db, update, tr, toast } = useApp(); const me = useUser(); const nav = useNavigate()
  const tech = TECH_BY_FRAMEWORK[dep.framework] ?? []
  const sugg = useMemo(() => suggestSkills(db, tech, dep.desc + ' ' + dep.name), [db, dep])
  const [f, setF] = useState({ title: project?.title ?? dep.name, desc: project?.desc ?? dep.desc, cats: project?.categories ?? ['Web Development'], role: project?.role ?? '', contribution: project?.contribution ?? '', confirm: !!project, skills: project?.confirmedSkillIds ?? [], tech: project?.tech ?? tech })
  const [err, setErr] = useState<Record<string, string>>({})
  const save = () => {
    const e: Record<string, string> = {}
    if (!f.title.trim()) e.title = tr('ต้องระบุชื่อ', 'Required')
    if (f.cats.length === 0) e.cats = tr('เลือกอย่างน้อย 1 หมวด', 'Pick at least one')
    if (f.skills.length && (!f.confirm || f.contribution.trim().length < 10)) e.contribution = tr('หากต้องการบันทึกทักษะ กรุณาอธิบายส่วนที่คุณทำ (≥10 ตัวอักษร) และยืนยัน', 'To record skills, describe your contribution (≥10 chars) and confirm')
    setErr(e); if (Object.keys(e).length) return
    update(d => {
      let p = d.projects.find(x => x.deploymentId === dep.id)
      if (!p) { p = blankProject(me.id, { source: 'deployment', deploymentId: dep.id, github: `https://github.com/${dep.repo}`, year: 2569, hue: dep.hue }); d.projects.unshift(p) }
      Object.assign(p, { title: f.title.trim(), desc: f.desc, categories: f.cats, role: f.role, contribution: f.contribution, tech: f.tech, skillIds: sugg.map(s => s.skill.id) })
      attachSkillEvidence(d, me.id, p.id, f.confirm ? f.skills : [])
      d.deployments.find(x => x.id === dep.id)!.projectId = p.id
      pushNotif(d, me.id, { type: 'portfolio', title: 'อัปเดต Portfolio', body: `"${p.title}" ถูกบันทึกใน Portfolio (Private)`, link: '/app/portfolio' })
    })
    toast(project ? tr('อัปเดตโปรเจกต์ใน Portfolio แล้ว', 'Portfolio project updated') : tr('เพิ่มใน Portfolio แล้ว (Private) — Skill Passport และคำแนะนำสายงานอัปเดตแล้ว', 'Added to Portfolio (Private) — Skill Passport and recommendations updated'))
  }
  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <Card className="lg:col-span-2" title={project ? tr('โปรเจกต์ใน Portfolio ของ Deployment นี้', 'Portfolio entry for this deployment') : tr('เพิ่ม Deployment นี้ใน Portfolio', 'Add this deployment to Portfolio')}>
        {project && <Notice tone="green">{tr('Deployment นี้อยู่ใน Portfolio แล้ว (ระดับการมองเห็น: ', 'Already in Portfolio (visibility: ')}{project.visibility})</Notice>}
        <div className="mt-3 grid gap-4">
          <Field label={tr('ชื่อโปรเจกต์', 'Project title')} required error={err.title}><TextInput value={f.title} onChange={e => setF({ ...f, title: e.target.value })} /></Field>
          <Field label={tr('คำอธิบายโปรเจกต์', 'Description')}><TextArea value={f.desc} onChange={e => setF({ ...f, desc: e.target.value })} /></Field>
          <Field label={tr('หมวดหมู่โปรเจกต์ (เลือกได้หลายหมวด)', 'Categories (multiple)')} required error={err.cats}><ChipSelect options={PROJECT_CATEGORIES.map(c => ({ id: c, label: c }))} value={f.cats} onChange={v => setF({ ...f, cats: v })} /></Field>
          <Field label={tr('เทคโนโลยีที่ใช้', 'Technologies')}><TagInput value={f.tech} onChange={v => setF({ ...f, tech: v })} /></Field>
          <Field label={tr('บทบาทของคุณ', 'Your role')}><TextInput value={f.role} onChange={e => setF({ ...f, role: e.target.value })} placeholder="เช่น Frontend Developer" /></Field>
          <Field label={tr('ส่วนที่คุณทำจริง (Individual contribution)', 'Your individual contribution')} error={err.contribution}><TextArea value={f.contribution} onChange={e => setF({ ...f, contribution: e.target.value })} placeholder={tr('อธิบายสิ่งที่คุณเป็นผู้พัฒนาเอง', 'Describe what you personally built')} /></Field>
        </div>
      </Card>
      <div className="space-y-5">
        <Card title={<span className="flex items-center gap-2"><Sparkles size={16} className="text-violet2" />{tr('ทักษะที่ AI (จำลอง) เสนอ', 'Suggested skills (simulated AI)')}</span>}>
          <p className="muted mb-3">{tr('เป็นเพียงข้อเสนอจากเทคโนโลยีที่พบ ไม่ใช่การรับรอง — เลือกเฉพาะทักษะที่คุณทำจริง', 'Suggestions based on detected technology — not certification. Select only what you really did.')}</p>
          {sugg.length === 0 ? <p className="muted">{tr('ไม่มีข้อเสนอ', 'No suggestions')}</p> : <ul className="space-y-2">{sugg.map(s => <li key={s.skill.id}><Check checked={f.skills.includes(s.skill.id)} onChange={v => setF({ ...f, skills: v ? [...f.skills, s.skill.id] : f.skills.filter(x => x !== s.skill.id) })} label={<span><b>{s.skill.name}</b><span className="block text-xs text-slate-500">{s.reason}</span></span>} /></li>)}</ul>}
          <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800"><Check checked={f.confirm} onChange={v => setF({ ...f, confirm: v })} label={tr('ฉันยืนยันว่าผลงานนี้และส่วนที่ระบุเป็นของฉัน', 'I confirm this contribution is mine')} /></div>
        </Card>
        <button className="btn-grad w-full" onClick={save}><FolderPlus size={16} />{project ? tr('บันทึกการเปลี่ยนแปลง', 'Save changes') : tr('เพิ่มใน Portfolio', 'Add to Portfolio')}</button>
        {project && <Link to={`/app/portfolio?q=${encodeURIComponent(project.title)}`} className="btn-outline w-full">{tr('ไปที่ Portfolio', 'Open Portfolio')}</Link>}
        <p className="text-[11px] text-slate-500"><Info size={11} className="mr-1 inline" />{tr('ค่าเริ่มต้นของการมองเห็นคือ Private เปลี่ยนได้ในหน้า Portfolio', 'Default visibility is Private; change it in Portfolio.')}{db.session.lang && ''}</p>
        <span className="hidden"><History /><Check checked onChange={() => nav('')} label="" /><Radio name="x" value="a" onChange={() => 0} options={[]} />{VISIBILITIES.length}</span>
      </div>
    </div>
  )
}
