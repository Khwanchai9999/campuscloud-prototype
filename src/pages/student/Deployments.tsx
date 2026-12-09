import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { LayoutGrid, List as ListIcon, Archive, ExternalLink, Eye, FolderPlus, Globe, MoreHorizontal, Pause, Play, Plus, RotateCcw, Rocket, Trash2, Info, Lock } from 'lucide-react'
import { useApp, useUser } from '../../lib/store'
import { Card, Empty, Menu, Notice, PageHeader, PageSkeleton, Pagination, Progress, SearchBox, Select, SortTh, StatusBadge, Tabs, TableWrap, Thumb, useConfirm, useFakeLoad, usePaged, useSort, Badge } from '../../components/ui'
import { quotaFor } from '../../lib/engine'
import { fmtDate, fmtSize } from '../../lib/util'
import { simulateBuild, cancelBuild } from '../../lib/build'
import { ResourceRow, Pipeline, LiveTerminal, RepoGraph, DeployCard, Celebration } from '../../components/deployParts'
import { DemoPreview } from '../../components/DemoPreview'
import { FRAMEWORKS } from '../../lib/catalog'
import type { Deployment } from '../../lib/types'

export default function Deployments() {
  const { db, update, tr, lang, toast } = useApp(); const me = useUser(); const nav = useNavigate()
  const [sp] = useSearchParams()
  const [tab, setTab] = useState('all'); const [q, setQ] = useState(sp.get('q') ?? ''); const [fw, setFw] = useState(''); const [vis, setVis] = useState('')
  const [view, setView] = useState<'list' | 'grid'>('list'); const [focus, setFocus] = useState<string>(''); const [preview, setPreview] = useState<Deployment | null>(null); const [ask, confirmNode] = useConfirm()
  const loading = useFakeLoad(300)
  const mine = db.deployments.filter(d => d.studentId === me.id)
  const quota = quotaFor(db, me.id)
  const filtered = useMemo(() => mine.filter(d => (tab === 'all' || d.status === tab) && (!fw || d.framework === fw) && (!vis || d.visibility === vis) && (!q || (d.name + d.repo + d.subdomain + d.desc).toLowerCase().includes(q.toLowerCase()))), [mine, tab, fw, vis, q])
  const { sort, setSort, sorted } = useSort(filtered, { k: 'lastDeployAt', dir: -1 }, (d, k) => (k === 'lastDeployAt' ? +new Date(d.lastDeployAt) : k === 'storageMB' ? d.storageMB : String((d as unknown as Record<string, unknown>)[k]).toLowerCase()))
  const pg = usePaged(sorted, view === 'grid' ? 9 : 8)
  const focusDep = mine.find(d => d.id === focus) ?? mine.find(d => d.status === 'building') ?? mine[0]
  if (loading) return <PageSkeleton />
  const statuses = ['draft', 'queued', 'building', 'ready', 'failed', 'stopped', 'archived']
  const url = (d: Deployment) => `${d.subdomain}.${db.domain.base}`
  const redeploy = (d: Deployment) => {
    if (quota.active >= quota.maxActive && !['ready', 'building', 'queued'].includes(d.status)) { toast(tr(`เกินโควตา active website (${quota.maxActive}) — หยุดหรือเก็บถาวรเว็บอื่นก่อน`, `Active website quota (${quota.maxActive}) reached`), 'error'); return }
    simulateBuild({ update, depId: d.id, getDep: () => d, speed: 1.8, onDone: ok => toast(ok ? tr(`${d.name} Deploy สำเร็จ (จำลอง)`, `${d.name} deployed (simulated)`) : tr(`${d.name} ล้มเหลว (จำลอง)`, `${d.name} failed (simulated)`), ok ? 'success' : 'error') })
    toast(tr('เริ่ม Redeploy (จำลอง)', 'Redeploy started (simulated)'), 'info')
  }
  const setStatus = (d: Deployment, s: Deployment['status'], msg: string) => { update(x => { const y = x.deployments.find(z => z.id === d.id); if (y) y.status = s }); toast(msg) }
  const cancel = (d: Deployment) => { cancelBuild({ update, depId: d.id }, 'stopped'); toast(tr('ยกเลิกการ Build แล้ว (จำลอง)', 'Build cancelled (simulated)'), 'info') }
  const del = async (d: Deployment) => { if (await ask({ title: tr('ลบโปรเจกต์ Deploy?', 'Delete deployment?'), danger: true, confirmLabel: tr('ลบ', 'Delete'), body: tr(`"${d.name}" จะถูกลบถาวร ผลงานใน Portfolio ที่เชื่อมอยู่จะยังคงอยู่แต่ไม่มีลิงก์ Deployment`, `"${d.name}" will be permanently deleted. Linked portfolio projects stay but lose the deployment link.`) })) { update(x => { x.deployments = x.deployments.filter(z => z.id !== d.id); x.projects.forEach(p => { if (p.deploymentId === d.id) p.deploymentId = undefined }) }); toast(tr('ลบแล้ว', 'Deleted')) } }
  const archive = async (d: Deployment) => { if (await ask({ title: tr('เก็บถาวรโปรเจกต์?', 'Archive deployment?'), body: tr('จะหยุดใช้ทรัพยากร (active/storage) แต่ผลงานใน Portfolio ยังอยู่ และขอ Redeploy ใหม่ได้ภายหลัง', 'Frees active/storage usage; portfolio evidence stays and you can request a redeploy later.') })) { setStatus(d, 'archived', tr('เก็บถาวรแล้ว — การใช้ทรัพยากรลดลง', 'Archived — resource usage reduced')) } }
  const actions = (d: Deployment) => [
    { label: tr('เปิดตัวอย่าง (Demo preview)', 'Open demo preview'), icon: <ExternalLink size={15} />, onClick: () => setPreview(d), hidden: !['ready', 'stopped', 'failed'].includes(d.status) },
    { label: tr('ดูรายละเอียด', 'View details'), icon: <Eye size={15} />, onClick: () => nav(`/app/deployments/${d.id}`) },
    { label: d.status === 'archived' ? tr('ขอ Redeploy', 'Request redeploy') : 'Redeploy', icon: <RotateCcw size={15} />, onClick: () => redeploy(d), hidden: ['queued', 'building', 'draft'].includes(d.status) },
    { label: tr('หยุด (Stop)', 'Stop'), icon: <Pause size={15} />, onClick: () => setStatus(d, 'stopped', tr('หยุดแล้ว', 'Stopped')), hidden: d.status !== 'ready' },
    { label: tr('เริ่มต่อ (Resume)', 'Resume'), icon: <Play size={15} />, onClick: () => { if (quota.active >= quota.maxActive) toast(tr('เกินโควตา active website', 'Active quota reached'), 'error'); else setStatus(d, 'ready', tr('กลับมาใช้งานแล้ว', 'Resumed')) }, hidden: d.status !== 'stopped' },
    { label: tr('เพิ่มใน Portfolio', 'Add to Portfolio'), icon: <FolderPlus size={15} />, onClick: () => nav(`/app/deployments/${d.id}?tab=portfolio`) },
    { label: tr('เก็บถาวร', 'Archive'), icon: <Archive size={15} />, onClick: () => archive(d), hidden: d.status === 'archived' },
    'sep' as const,
    { label: tr('ลบ', 'Delete'), icon: <Trash2 size={15} />, onClick: () => del(d), danger: true },
  ]
  return (
    <div>
      <PageHeader icon={<Rocket size={20} />} title={tr('Deployment ของฉัน', 'My Deployments')} desc={tr('เผยแพร่เว็บแบบ Static จาก GitHub Repository (แหล่ง Deploy เดียวที่รองรับในเวอร์ชันนี้)', 'Publish static sites from a GitHub repository (the only supported source in this version).')}
        actions={<><Link to="/app/portfolio?import=1" className="btn-outline"><Globe size={16} />{tr('เพิ่มผลงานจากเว็บไซต์ภายนอก', 'Add work from external website')}</Link><Link to="/app/deployments/new" className="btn-primary"><Plus size={16} />{tr('สร้าง Deployment ใหม่', 'New deployment')}</Link></>} />

      <ResourceRow deps={mine} q={quota} />
      <p className="-mt-3 mb-4 text-xs text-slate-500"><Info size={12} className="mr-1 inline" />{tr('ค่าโควตา CPU/RAM/นาที Build เป็นตัวอย่างสาธิต ไม่ใช่การจัดสรรจริงของมหาวิทยาลัย', 'Quota, CPU/RAM and build-minute values are demo-only, not a real university allocation.')}</p>
      <div className="mb-5 grid gap-4 lg:grid-cols-3"><div className="lg:col-span-2"><Pipeline dep={focusDep} /><LiveTerminal dep={focusDep} /></div><div className="space-y-4"><div className="card p-3"><label className="muted mb-1 block" htmlFor="fd">{tr('เลือกโปรเจกต์ที่ติดตามอยู่', 'Project being tracked')}</label><Select id="fd" value={focusDep?.id ?? ''} onChange={e => setFocus(e.target.value)}>{mine.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</Select></div><RepoGraph dep={focusDep} /></div></div>
      <Notice tone="blue" title={tr('การนำเข้าเว็บไซต์ภายนอก ≠ การ Deploy', 'External import ≠ deployment')}>{tr('การเพิ่มผลงานจากเว็บไซต์ภายนอกเป็นการบันทึกเพียง URL และข้อมูล Portfolio เท่านั้น ไม่ Redeploy, ไม่คัดลอกเว็บไซต์, ไม่กำหนดโดเมนย่อยของมหาวิทยาลัย และไม่ใช้ทรัพยากร Runtime ของ CampusCloud', 'Only the URL and portfolio info are saved. It does not redeploy, copy the site, assign a university subdomain, or use CampusCloud runtime resources.')}</Notice>

      <div className="mt-6">
        <Tabs value={tab} onChange={t => { setTab(t); pg.setPage(1) }} tabs={[{ id: 'all', label: tr('ทั้งหมด', 'All'), count: mine.length }, ...statuses.map(s => ({ id: s, label: <StatusBadge s={s} />, count: mine.filter(d => d.status === s).length }))]} />
        <div className="mb-4 flex flex-wrap gap-3">
          <SearchBox className="min-w-[14rem] flex-1" value={q} onChange={setQ} placeholder={tr('ค้นหาชื่อ, repository, subdomain…', 'Search name, repo, subdomain…')} />
          <div className="w-48"><Select aria-label="Framework" value={fw} onChange={e => setFw(e.target.value)}><option value="">{tr('ทุกเฟรมเวิร์ก', 'All frameworks')}</option>{FRAMEWORKS.map(f => <option key={f.id} value={f.name}>{f.name}</option>)}</Select></div>
          <div className="flex rounded-xl border p-0.5" style={{ borderColor: 'var(--border)' }} role="group" aria-label="View"><button aria-pressed={view === 'list'} className={`rounded-lg p-2 ${view === 'list' ? 'bg-brand text-white' : ''}`} onClick={() => setView('list')} aria-label="List"><ListIcon size={16} /></button><button aria-pressed={view === 'grid'} className={`rounded-lg p-2 ${view === 'grid' ? 'bg-brand text-white' : ''}`} onClick={() => setView('grid')} aria-label="Grid"><LayoutGrid size={16} /></button></div>
          <div className="w-40"><Select aria-label="Visibility" value={vis} onChange={e => setVis(e.target.value)}><option value="">{tr('ทุกการมองเห็น', 'Any visibility')}</option><option value="public">Public</option><option value="private">Private</option></Select></div>
        </div>
        {pg.total === 0 ? <Empty title={mine.length ? tr('ไม่พบ Deployment ตามเงื่อนไข', 'No matches') : tr('ยังไม่มี Deployment', 'No deployments yet')} desc={mine.length ? undefined : tr('เริ่มจากเชื่อม GitHub แล้วเลือก Repository', 'Start by connecting GitHub and picking a repository.')} action={<Link to="/app/deployments/new" className="btn-primary"><Plus size={16} />{tr('สร้าง Deployment ใหม่', 'New deployment')}</Link>} /> : (
          <>
            {view === 'grid' ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{pg.slice.map(d => <DeployCard key={d.id} d={d} url={url(d)} onRetry={() => redeploy(d)} onCancel={() => cancel(d)} onPreview={() => setPreview(d)} />)}</div> : <TableWrap>
              <thead className="bg-slate-50 dark:bg-slate-900/40"><tr><SortTh label={tr('โปรเจกต์', 'Project')} k="name" sort={sort} setSort={setSort} /><th className="th">Repository</th><SortTh label={tr('สถานะ', 'Status')} k="status" sort={sort} setSort={setSort} /><th className="th">Subdomain ({tr('ตัวอย่าง', 'example')})</th><SortTh label={tr('Deploy ล่าสุด', 'Last deploy')} k="lastDeployAt" sort={sort} setSort={setSort} /><SortTh label="Storage" k="storageMB" sort={sort} setSort={setSort} /><th className="th">{tr('การมองเห็น', 'Visibility')}</th><th className="th sr-only">Actions</th></tr></thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">{pg.slice.map(d => (
                <tr key={d.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                  <td className="td"><Link to={`/app/deployments/${d.id}`} className="flex items-center gap-3"><Thumb hue={d.hue} className="h-10 w-14 shrink-0 rounded-lg" /><span><span className="block font-medium text-navy dark:text-white">{d.name}</span><span className="text-xs text-slate-500">{d.framework}</span></span></Link></td>
                  <td className="td text-xs"><span className="font-mono">{d.repo}</span><br /><span className="text-slate-500">⎇ {d.branch}</span></td>
                  <td className="td"><StatusBadge s={d.status} /></td>
                  <td className="td font-mono text-xs">{url(d)}</td>
                  <td className="td text-xs">{fmtDate(d.lastDeployAt, lang)}</td>
                  <td className="td text-xs">{d.storageMB ? fmtSize(d.storageMB) : '—'}</td>
                  <td className="td">{d.visibility === 'public' ? <Badge tone="green"><Globe size={11} />Public</Badge> : <Badge><Lock size={11} />Private</Badge>}</td>
                  <td className="td text-right"><Menu label={tr('การดำเนินการ', 'Actions')} trigger={<MoreHorizontal size={18} />} items={actions(d)} /></td>
                </tr>))}</tbody>
            </TableWrap>}
            <Pagination {...pg} />
          </>)}
      </div>
      <Celebration deps={mine} />
      <DemoPreview dep={preview} onClose={() => setPreview(null)} />
      {confirmNode}
      <Card className="mt-6" pad><p className="muted"><Info size={14} className="mr-1 inline" />{tr('ไม่รองรับในขอบเขตปัจจุบัน: ZIP/Folder upload, VPS, Backend hosting และการสร้างฐานข้อมูล (ดูหัวข้อ Future Service Expansion ในหน้าผู้ดูแลระบบ)', 'Out of current scope: ZIP/folder upload, VPS, backend hosting and database provisioning (see Future Service Expansion in the admin console).')}</p></Card>
    </div>
  )
}
