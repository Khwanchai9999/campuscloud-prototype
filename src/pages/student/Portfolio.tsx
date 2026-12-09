import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {Archive, Copy, Download, Edit3, Eye, FolderKanban, Globe, Inbox, LayoutGrid, List, MoreHorizontal, Plus, Sparkles, Star, StarOff, Trash2, Link as LinkIcon, X, ExternalLink, Info} from 'lucide-react'
import { Github } from '../../components/icons'
import { useApp, useUser } from '../../lib/store'
import { Badge, Card, Drawer, Empty, Field, Menu, Modal, Notice, PageHeader, PageSkeleton, SearchBox, Segmented, Select, StatCard, Tabs, TagInput, TextArea, TextInput, Thumb, useConfirm, useFakeLoad, ChipSelect, FileInput, usePaged, Pagination } from '../../components/ui'
import { PROJECT_CATEGORIES, VISIBILITIES } from '../../lib/catalog'
import { projectInbox, skillLevel } from '../../lib/engine'
import { PortfolioStudio, completeness } from '../../components/PortfolioStudio'
import { SOURCE_LABEL, PortfolioWizard } from './PortfolioWizard'
import { download, fmtDate, isGithubUrl, isUrl, hash } from '../../lib/util'
import { attachSkillEvidence, blankProject, pushNotif } from '../../lib/actions'
import type { Project } from '../../lib/types'

const LVL: Record<string, string> = { insufficient: 'หลักฐานยังไม่พอ', beginner: 'Beginner', applied: 'Applied', advanced: 'Advanced' }

export default function Portfolio() {
  const { db, update, tr, lang, toast } = useApp(); const me = useUser(); const [sp, setSp] = useSearchParams()
  const [tab, setTab] = useState('projects'); const [view, setView] = useState<'grid' | 'list'>('grid')
  const [q, setQ] = useState(sp.get('q') ?? ''); const [cat, setCat] = useState(''); const [src, setSrc] = useState(''); const [yr, setYr] = useState(''); const [vis, setVis] = useState(''); const [sort, setSort] = useState('new'); const [showArch, setShowArch] = useState(false)
  const [wiz, setWiz] = useState<{ initial?: Partial<Project>; editing?: Project } | null>(null); const [imp, setImp] = useState(false); const [viewing, setViewing] = useState<string | null>(null)
  const [ask, confirmNode] = useConfirm(); const loading = useFakeLoad(300)
  useEffect(() => { if (sp.get('add')) { setWiz({}); const n = new URLSearchParams(sp); n.delete('add'); setSp(n, { replace: true }) } if (sp.get('import')) { setImp(true); const n = new URLSearchParams(sp); n.delete('import'); setSp(n, { replace: true }) } }, [sp]) // eslint-disable-line
  const mine = db.projects.filter(p => p.studentId === me.id)
  const inbox = useMemo(() => projectInbox(db, me.id), [db, me.id])
  const rows = useMemo(() => mine.filter(p => (showArch ? p.archived : !p.archived) && (!cat || p.categories.includes(cat)) && (!src || p.source === src) && (!yr || String(p.year) === yr) && (!vis || p.visibility === vis) && (!q || (p.title + p.desc + p.tech.join(' ')).toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => sort === 'new' ? +new Date(b.createdAt) - +new Date(a.createdAt) : sort === 'old' ? +new Date(a.createdAt) - +new Date(b.createdAt) : sort === 'az' ? a.title.localeCompare(b.title) : +b.showcase - +a.showcase), [mine, cat, src, yr, vis, q, sort, showArch])
  const pg = usePaged(rows, view === 'grid' ? 9 : 10)
  if (loading) return <PageSkeleton />
  const evCount = db.studentSkills.filter(s => s.studentId === me.id).reduce((a, s) => a + s.evidences.filter(e => e.confirmed && e.type !== 'self').length, 0)
  const patch = (id: string, fn: (p: Project) => void) => update(d => { const p = d.projects.find(x => x.id === id); if (p) fn(p) })
  const setShow = async (p: Project, on: boolean) => {
    if (on && ['private', 'instructor'].includes(p.visibility)) { if (!(await ask({ title: tr('เพิ่มใน Showcase?', 'Add to Showcase?'), body: tr('การแสดงใน Showcase ต้องเปลี่ยนการมองเห็นเป็น "Public Showcase" — ผู้อื่นจะเห็นโปรเจกต์นี้', 'Showcase requires visibility "Public Showcase" — others will see this project.'), confirmLabel: tr('เปลี่ยนและเพิ่ม', 'Change & add') }))) return; patch(p.id, x => { x.showcase = true; x.visibility = 'public' }) } else patch(p.id, x => { x.showcase = on })
    toast(on ? tr('เพิ่มใน Showcase แล้ว', 'Added to Showcase') : tr('นำออกจาก Showcase แล้ว', 'Removed from Showcase'))
  }
  const dup = (p: Project) => { update(d => { d.projects.unshift({ ...p, id: `p-${hash(p.id + Date.now())}`, title: p.title + (lang === 'th' ? ' (สำเนา)' : ' (copy)'), visibility: 'private', showcase: false, confirmedSkillIds: [], deploymentId: undefined, createdAt: new Date().toISOString() }) }); toast(tr('ทำสำเนาแล้ว (Private, ยังไม่มีหลักฐานทักษะ)', 'Duplicated (Private, no skill evidence)')) }
  const arch = async (p: Project) => { patch(p.id, x => { x.archived = !x.archived; if (x.archived) x.showcase = false }); toast(p.archived ? tr('กู้คืนแล้ว', 'Restored') : tr('เก็บถาวรแล้ว', 'Archived')) }
  const del = async (p: Project) => { if (await ask({ title: tr('ลบโปรเจกต์?', 'Delete project?'), danger: true, confirmLabel: tr('ลบ', 'Delete'), body: tr(`"${p.title}" และหลักฐานทักษะที่มาจากโปรเจกต์นี้จะถูกลบ`, `"${p.title}" and its skill evidence will be removed.`) })) { update(d => { d.projects = d.projects.filter(x => x.id !== p.id); d.studentSkills.forEach(s => { s.evidences = s.evidences.filter(e => e.projectId !== p.id) }); d.studentSkills = d.studentSkills.filter(s => s.evidences.length) }); toast(tr('ลบแล้ว', 'Deleted')) } }
  const exp = (p: Project) => { download(`${p.title.replace(/[^\w฀-๿]+/g, '_')}.json`, JSON.stringify({ title: p.title, description: p.desc, categories: p.categories, year: p.year, role: p.role, contribution: p.contribution, technologies: p.tech, skills: p.confirmedSkillIds.map(id => db.skills.find(s => s.id === id)?.name), links: { github: p.github, website: p.website }, visibility: p.visibility, exportedFrom: 'CampusCloud (demo)' }, null, 2), 'application/json'); toast(tr('ส่งออกข้อมูลโปรเจกต์แล้ว', 'Project exported')) }
  const menu = (p: Project) => [
    { label: tr('ดู', 'View'), icon: <Eye size={15} />, onClick: () => setViewing(p.id) }, { label: tr('แก้ไข', 'Edit'), icon: <Edit3 size={15} />, onClick: () => setWiz({ editing: p }) },
    { label: tr('ทำสำเนา', 'Duplicate'), icon: <Copy size={15} />, onClick: () => dup(p) },
    { label: p.showcase ? tr('นำออกจาก Showcase', 'Remove from Showcase') : tr('เพิ่มใน Showcase', 'Add to Showcase'), icon: p.showcase ? <StarOff size={15} /> : <Star size={15} />, onClick: () => setShow(p, !p.showcase), hidden: p.archived },
    { label: tr('ส่งออกข้อมูล', 'Export'), icon: <Download size={15} />, onClick: () => exp(p) },
    { label: p.archived ? tr('กู้คืน', 'Restore') : tr('เก็บถาวร', 'Archive'), icon: <Archive size={15} />, onClick: () => arch(p) }, 'sep' as const,
    { label: tr('ลบ', 'Delete'), icon: <Trash2 size={15} />, onClick: () => del(p), danger: true },
  ]
  const visBadge = (p: Project) => <Badge tone={p.visibility === 'private' ? 'slate' : p.visibility === 'public' ? 'green' : 'amber'}>{VISIBILITIES.find(v => v.id === p.visibility)?.[lang === 'th' ? 'th' : 'en']}</Badge>
  const years = Array.from(new Set(mine.map(p => String(p.year)))).sort()
  return (
    <div>
      <PageHeader icon={<FolderKanban size={20} />} title="Portfolio" desc={tr('รวมผลงานจากทุกแหล่ง — คุณเลือกเองว่าจะเผยแพร่อะไร (ค่าเริ่มต้น Private)', 'All your work from every source — you choose what to share (default Private).')} actions={<><button className="btn-outline" onClick={() => setImp(true)}><Globe size={16} />{tr('นำเข้าจากเว็บไซต์ภายนอก', 'Import external website')}</button><button className="btn-primary" onClick={() => setWiz({})}><Plus size={16} />{tr('เพิ่มโปรเจกต์', 'Add project')}</button></>} />
      <div className="mb-5 grid gap-4 sm:grid-cols-3"><StatCard icon={<FolderKanban size={18} />} label={tr('โปรเจกต์', 'Projects')} value={mine.filter(p => !p.archived).length} /><StatCard icon={<Sparkles size={18} />} label={tr('หลักฐานทักษะ', 'Skill evidence')} value={evCount} tone="purple" /><StatCard icon={<Star size={18} />} label="Showcase" value={mine.filter(p => p.showcase && !p.archived).length} tone="amber" /></div>
      <Tabs value={tab} onChange={setTab} tabs={[{ id: 'studio', label: 'Studio' }, { id: 'projects', label: tr('โปรเจกต์ของฉัน', 'My projects'), count: mine.filter(p => !p.archived).length }, { id: 'inbox', label: <span className="flex items-center gap-1.5"><Inbox size={15} />Project Inbox</span>, count: inbox.length }]} />

      {tab === 'studio' && <PortfolioStudio onOpen={setViewing} />}
      {tab === 'projects' && (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <SearchBox className="min-w-[14rem] flex-1" value={q} onChange={setQ} placeholder={tr('ค้นหาโปรเจกต์, เทคโนโลยี…', 'Search projects, tech…')} />
            <div className="w-44"><Select aria-label="category" value={cat} onChange={e => setCat(e.target.value)}><option value="">{tr('ทุกหมวดหมู่', 'All categories')}</option>{PROJECT_CATEGORIES.map(c => <option key={c}>{c}</option>)}</Select></div>
            <div className="w-44"><Select aria-label="source" value={src} onChange={e => setSrc(e.target.value)}><option value="">{tr('ทุกแหล่งที่มา', 'All sources')}</option>{Object.entries(SOURCE_LABEL).map(([k, v]) => <option key={k} value={k}>{v[lang === 'th' ? 0 : 1]}</option>)}</Select></div>
            <div className="w-32"><Select aria-label="year" value={yr} onChange={e => setYr(e.target.value)}><option value="">{tr('ทุกปี', 'All years')}</option>{years.map(y => <option key={y}>{y}</option>)}</Select></div>
            <div className="w-44"><Select aria-label="visibility" value={vis} onChange={e => setVis(e.target.value)}><option value="">{tr('ทุกระดับการมองเห็น', 'Any visibility')}</option>{VISIBILITIES.map(v => <option key={v.id} value={v.id}>{lang === 'th' ? v.th : v.en}</option>)}</Select></div>
            <div className="w-36"><Select aria-label="sort" value={sort} onChange={e => setSort(e.target.value)}><option value="new">{tr('ใหม่สุด', 'Newest')}</option><option value="old">{tr('เก่าสุด', 'Oldest')}</option><option value="az">A–Z</option><option value="show">Showcase</option></Select></div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={showArch} onChange={e => setShowArch(e.target.checked)} />{tr('เก็บถาวร', 'Archived')}</label>
            <Segmented label="view" value={view} onChange={setView} options={[{ id: 'grid', label: <LayoutGrid size={14} /> }, { id: 'list', label: <List size={14} /> }]} />
          </div>
          <p className="muted mb-3">{tr(`พบ ${rows.length} โปรเจกต์`, `${rows.length} projects`)}</p>
          {rows.length === 0 ? <Empty title={mine.length ? tr('ไม่พบโปรเจกต์ตามเงื่อนไข', 'No matches') : tr('ยังไม่มีโปรเจกต์ใน Portfolio', 'No projects yet')} desc={tr('เริ่มจาก Project Inbox หรือเพิ่มโปรเจกต์ใหม่', 'Start from the Project Inbox or add a new project.')} action={<button className="btn-primary" onClick={() => setWiz({})}><Plus size={16} />{tr('เพิ่มโปรเจกต์', 'Add project')}</button>} /> : view === 'grid' ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{pg.slice.map(p => (
              <article key={p.id} className="card group overflow-hidden"><button onClick={() => setViewing(p.id)} className="block w-full text-left" aria-label={p.title}><Thumb hue={p.hue} src={p.screenshot} label={p.title} className="h-36 w-full" /></button>
                <div className="p-4"><div className="flex items-start justify-between gap-2"><h3 className="font-semibold leading-snug">{p.title}</h3><Menu label="actions" trigger={<MoreHorizontal size={18} />} items={menu(p)} /></div>
                  <div className="mt-2 flex flex-wrap gap-1.5">{p.categories.map(c => <Badge key={c} tone="blue">{c}</Badge>)}</div>
                  <p className="muted mt-2 line-clamp-2">{p.desc}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">{visBadge(p)}<Badge>{SOURCE_LABEL[p.source][lang === 'th' ? 0 : 1]}</Badge>{p.showcase && <Badge tone="purple"><Star size={11} />Showcase</Badge>}{p.archived && <Badge>Archived</Badge>}<span className="ml-auto text-slate-400">{p.year}/{p.semester}</span></div></div></article>))}</div>
          ) : (
            <ul className="space-y-2">{pg.slice.map(p => <li key={p.id} className="card flex items-center gap-3 p-3"><Thumb hue={p.hue} src={p.screenshot} className="hidden h-12 w-20 shrink-0 rounded-lg sm:block" /><button className="min-w-0 flex-1 text-left" onClick={() => setViewing(p.id)}><p className="truncate font-semibold">{p.title}</p><p className="truncate text-xs text-slate-500">{p.categories.join(', ')} · {p.year}/{p.semester} · {SOURCE_LABEL[p.source][lang === 'th' ? 0 : 1]}</p></button><div className="hidden gap-1.5 md:flex">{visBadge(p)}{p.showcase && <Badge tone="purple">Showcase</Badge>}</div><Menu label="actions" trigger={<MoreHorizontal size={18} />} items={menu(p)} /></li>)}</ul>)}
          <Pagination {...pg} />
        </>)}

      {tab === 'inbox' && (
        <div>
          <Notice tone="blue" title={tr('Project Inbox — ผลงานที่อาจเข้า Portfolio', 'Project Inbox — candidate work')}>{tr('รวมรายการจาก Deployment งานในรายวิชา ข้อมูลนำเข้า และ GitHub (จำลอง) ระบบจะไม่เผยแพร่งานวิชาให้อัตโนมัติ — คุณเลือกเองว่าจะเพิ่มรายการใด', 'Collects deployments, assignments, imports and mock GitHub repos. Nothing is published automatically — you choose what to add.')}</Notice>
          {inbox.length === 0 ? <div className="mt-4"><Empty title={tr('Inbox ว่าง', 'Inbox is empty')} desc={tr('ทุกรายการถูกเพิ่มหรือซ่อนแล้ว', 'Everything has been added or dismissed.')} /></div> : (
            <ul className="mt-4 grid gap-3 md:grid-cols-2">{inbox.map(it => (
              <li key={it.key} className="card flex gap-3 p-4"><Thumb hue={it.hue} className="h-16 w-24 shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1"><Badge tone="blue">{SOURCE_LABEL[it.source][lang === 'th' ? 0 : 1]}</Badge><p className="mt-1 truncate font-semibold">{it.title}</p><p className="muted line-clamp-2">{it.desc}</p>
                  <div className="mt-2 flex gap-2"><button className="btn-primary btn-sm" onClick={() => setWiz({ initial: { ...it.data, source: it.source, role: '' } })}><Plus size={14} />{tr('เพิ่มใน Portfolio', 'Add')}</button><button className="btn-ghost btn-sm" onClick={() => { update(d => { d.dismissedInbox.push({ studentId: me.id, key: it.key }) }); toast(tr('ซ่อนรายการแล้ว', 'Dismissed'), 'info') }}><X size={14} />{tr('ซ่อน', 'Dismiss')}</button></div></div></li>))}</ul>)}
        </div>)}

      {wiz && <PortfolioWizard initial={wiz.initial} editing={wiz.editing} onClose={() => setWiz(null)} />}
      {imp && <ExternalImport onClose={() => setImp(false)} />}
      {viewing && <ProjectDrawer id={viewing} onClose={() => setViewing(null)} onEdit={p => { setViewing(null); setWiz({ editing: p }) }} />}
      {confirmNode}
    </div>
  )
}

function ProjectDrawer({ id, onClose, onEdit }: { id: string; onClose: () => void; onEdit: (p: Project) => void }) {
  const { db, update, tr, lang } = useApp(); const me = useUser()
  const p = db.projects.find(x => x.id === id); if (!p) return null
  const course = db.courses.find(c => c.id === p.courseId); const dep = db.deployments.find(d => d.id === p.deploymentId)
  const skills = p.confirmedSkillIds.map(k => ({ sk: db.skills.find(s => s.id === k)!, ss: db.studentSkills.find(s => s.studentId === me.id && s.skillId === k) })).filter(x => x.sk)
  return (
    <Drawer open onClose={onClose} width="max-w-2xl" title={p.title} footer={<button className="btn-primary" onClick={() => onEdit(p)}><Edit3 size={16} />{tr('แก้ไข', 'Edit')}</button>}>
      <Thumb hue={p.hue} src={p.screenshot} label={p.title} className="mb-4 h-48 w-full rounded-xl" />
      <div className="mb-3 flex flex-wrap gap-1.5">{p.categories.map(c => <Badge key={c} tone="blue">{c}</Badge>)}<Badge>{SOURCE_LABEL[p.source][lang === 'th' ? 0 : 1]}</Badge>{p.showcase && <Badge tone="purple">Showcase</Badge>}</div>
      <p className="mb-2 text-xs text-slate-500">{tr('ความสมบูรณ์ของข้อมูล', 'Metadata completeness')}: <b>{completeness(p).pct}%</b></p>
      <p className="text-sm text-slate-600 dark:text-slate-300">{p.desc || '—'}</p>
      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">{([[tr('ปี/ภาคเรียน', 'Year/Sem'), `${p.year}/${p.semester}`], [tr('สถานะ', 'Status'), p.status], [tr('ประเภท', 'Type'), p.type], [tr('บทบาท', 'Role'), p.role || '—'], [tr('วิชาที่เกี่ยวข้อง', 'Course'), course ? `${course.code} ${course.name}` : '—'], [tr('รางวัล', 'Award'), p.award || '—'], [tr('ช่วงเวลา', 'Period'), `${fmtDate(p.start, lang)} – ${fmtDate(p.end, lang)}`], ['Deployment', dep ? `${dep.name} (${dep.status})` : '—']] as [string, string][]).map(([k, v]) => <div key={k}><dt className="text-xs text-slate-500">{k}</dt><dd className="font-medium">{v}</dd></div>)}</dl>
      <div className="mt-4 flex flex-wrap gap-2">{p.github && <a className="btn-outline btn-sm" href={p.github} target="_blank" rel="noreferrer"><Github size={14} />GitHub</a>}{p.website && <a className="btn-outline btn-sm" href={p.website} target="_blank" rel="noreferrer"><ExternalLink size={14} />Website</a>}{p.video && <a className="btn-outline btn-sm" href={p.video} target="_blank" rel="noreferrer"><LinkIcon size={14} />Video</a>}</div>
      <h3 className="mb-1 mt-5 text-sm font-semibold">{tr('เทคโนโลยี', 'Technologies')}</h3><div className="flex flex-wrap gap-1.5">{p.tech.map(t => <Badge key={t}>{t}</Badge>)}</div>
      {p.contribution && <><h3 className="mb-1 mt-5 text-sm font-semibold">{tr('ส่วนที่ฉันทำ', 'My contribution')}</h3><p className="text-sm">{p.contribution}</p></>}
      <h3 className="mb-1 mt-5 text-sm font-semibold">{tr('ทักษะที่เกี่ยวข้อง (ยืนยันแล้ว)', 'Associated skills (confirmed)')}</h3>
      {skills.length ? <ul className="space-y-1.5">{skills.map(({ sk, ss }) => <li key={sk.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-1.5 text-sm dark:bg-slate-800"><span>{sk.name}</span><Badge tone="indigo">{LVL[skillLevel(ss)]}</Badge></li>)}</ul> : <p className="muted">{tr('ยังไม่มีทักษะที่ยืนยัน — กด "แก้ไข" เพื่อทบทวนข้อเสนอทักษะ', 'No confirmed skills yet — press Edit to review suggestions.')}</p>}
      {p.files.length > 0 && <><h3 className="mb-1 mt-5 text-sm font-semibold">{tr('ไฟล์หลักฐาน', 'Evidence files')}</h3><ul className="text-sm">{p.files.map((f, i) => <li key={i}>• {f.name}</li>)}</ul></>}
      {p.evidenceNotes.filter(Boolean).length > 0 && <ul className="mt-2 list-disc pl-5 text-sm">{p.evidenceNotes.filter(Boolean).map((n, i) => <li key={i}>{n}</li>)}</ul>}
      <h3 className="mb-1 mt-5 text-sm font-semibold">{tr('การมองเห็น', 'Visibility')}</h3>
      <Select aria-label="visibility" value={p.visibility} onChange={e => update(d => { const x = d.projects.find(y => y.id === p.id)!; x.visibility = e.target.value as Project['visibility']; if (x.visibility === 'private') x.showcase = false })}>{VISIBILITIES.map(v => <option key={v.id} value={v.id}>{lang === 'th' ? v.th : v.en} — {v.desc}</option>)}</Select>
    </Drawer>
  )
}

function ExternalImport({ onClose }: { onClose: () => void }) {
  const { db, update, tr, toast } = useApp(); const me = useUser()
  const [f, setF] = useState({ url: '', name: '', desc: '', shot: '' as string | undefined, github: '', cats: ['Web Development'] as string[], role: '', tech: [] as string[] })
  const [err, setErr] = useState<Record<string, string>>({}); const [suggested, setSuggested] = useState(false)
  const suggest = () => {
    if (!isUrl(f.url)) { setErr({ url: tr('กรอก URL ที่ถูกต้องก่อน', 'Enter a valid URL first') }); return }
    const host = new URL(f.url).hostname.replace(/^www\./, ''); const nm = host.split('.')[0].replace(/[-_]/g, ' ')
    setF(p => ({ ...p, name: p.name || nm.replace(/\b\w/g, c => c.toUpperCase()), desc: p.desc || `เว็บไซต์ ${host} (ข้อมูลที่แนะนำโดยระบบจำลอง — โปรดแก้ไขให้ถูกต้อง)`, tech: p.tech.length ? p.tech : ['HTML', 'CSS', 'JavaScript'] })); setSuggested(true); setErr({})
  }
  const save = () => {
    const e: Record<string, string> = {}
    if (!isUrl(f.url)) e.url = tr('URL ไม่ถูกต้อง', 'Invalid URL')
    else if (db.projects.some(p => p.studentId === me.id && p.website === f.url)) e.url = tr('เว็บไซต์นี้ถูกเพิ่มแล้ว (URL ซ้ำ)', 'Already added (duplicate URL)')
    if (f.name.trim().length < 3) e.name = tr('ระบุชื่อโปรเจกต์', 'Project name required')
    if (f.github && !isGithubUrl(f.github)) e.github = tr('GitHub URL ไม่ถูกต้อง', 'Invalid GitHub URL')
    if (!f.cats.length) e.cats = tr('เลือกหมวดหมู่', 'Pick a category')
    setErr(e); if (Object.keys(e).length) return
    update(d => { const p = blankProject(me.id, { title: f.name.trim(), desc: f.desc, website: f.url, github: f.github, categories: f.cats, role: f.role, tech: f.tech, screenshot: f.shot, source: 'external' }); d.projects.unshift(p); pushNotif(d, me.id, { type: 'portfolio', title: 'อัปเดต Portfolio', body: `นำเข้า "${p.title}" จากเว็บไซต์ภายนอก (Private)`, link: '/app/portfolio' }) })
    toast(tr('บันทึก URL และข้อมูลโปรเจกต์แล้ว (Private) — เว็บยังโฮสต์ที่เดิม', 'URL and info saved (Private) — the site stays hosted where it is')); onClose()
  }
  return (
    <Modal open onClose={onClose} size="lg" title={tr('เพิ่มผลงานจากเว็บไซต์ภายนอก', 'Add work from an external website')} footer={<><button className="btn-outline" onClick={onClose}>{tr('ยกเลิก', 'Cancel')}</button><button className="btn-primary" onClick={save}>{tr('บันทึกใน Portfolio', 'Save to Portfolio')}</button></>}>
      <Notice tone="blue" icon={<Info size={18} />} title={tr('การนำเข้านี้ทำอะไร?', 'What does importing do?')}>{tr('บันทึกเฉพาะ URL และข้อมูลผลงาน — เว็บไซต์ยังคงโฮสต์อยู่บนแพลตฟอร์มเดิม ไม่ Redeploy ไม่คัดลอกทั้งเว็บ ไม่ออกโดเมนย่อยของมหาวิทยาลัย และไม่ใช้ทรัพยากรของ CampusCloud', 'Only the URL and portfolio info are saved. The site remains hosted on its original platform — no redeploy, no copy, no university subdomain, no CampusCloud runtime resources.')}</Notice>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Field label={tr('URL เว็บไซต์', 'Website URL')} required error={err.url} className="md:col-span-2"><div className="flex gap-2"><TextInput value={f.url} onChange={e => setF({ ...f, url: e.target.value })} placeholder="https://myportfolio.netlify.app" /><button type="button" className="btn-outline whitespace-nowrap" onClick={suggest}><Sparkles size={15} />{tr('แนะนำข้อมูล (จำลอง)', 'Suggest (sim.)')}</button></div></Field>
        {suggested && <div className="md:col-span-2"><Notice tone="purple">{tr('ข้อมูลที่แนะนำมาจากชื่อโดเมนเท่านั้น (จำลอง ไม่ได้เข้าเว็บจริง) กรุณาตรวจสอบและแก้ไข', 'Suggestions come from the domain name only (simulated, the site is not fetched). Please review.')}</Notice></div>}
        <Field label={tr('ชื่อโปรเจกต์', 'Project name')} required error={err.name}><TextInput value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="GitHub URL" error={err.github}><TextInput value={f.github} onChange={e => setF({ ...f, github: e.target.value })} placeholder="https://github.com/user/repo" /></Field>
        <Field label={tr('คำอธิบาย', 'Description')} className="md:col-span-2"><TextArea value={f.desc} onChange={e => setF({ ...f, desc: e.target.value })} /></Field>
        <Field label={tr('ภาพหน้าจอ', 'Screenshot')} className="md:col-span-2"><div className="flex items-center gap-3"><FileInput accept="image/*" onFiles={fs => fs[0]?.dataUrl && setF({ ...f, shot: fs[0].dataUrl })} />{f.shot && <img src={f.shot} alt="" className="h-12 w-20 rounded-lg border object-cover" />}</div></Field>
        <Field label={tr('หมวดหมู่', 'Categories')} required error={err.cats} className="md:col-span-2"><ChipSelect options={PROJECT_CATEGORIES.map(c => ({ id: c, label: c }))} value={f.cats} onChange={v => setF({ ...f, cats: v })} /></Field>
        <Field label={tr('บทบาท', 'Role')}><TextInput value={f.role} onChange={e => setF({ ...f, role: e.target.value })} /></Field>
        <Field label={tr('เทคโนโลยี', 'Technologies')}><TagInput value={f.tech} onChange={v => setF({ ...f, tech: v })} /></Field>
      </div>
    </Modal>
  )
}
