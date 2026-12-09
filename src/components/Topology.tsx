import { useMemo, useState } from 'react'
import { useApp } from '../lib/store'
import { hash, cx } from '../lib/util'
import { Notice, Toggle } from './ui'
import { ResourceMeter, StatusPulse } from './aurora'

type N = { id: string; x: number; y: number; w: number; label: string; sub: string; hue: number; th: string; en: string }
const NODES: N[] = [
  { id: 'users', x: 20, y: 150, w: 110, label: 'Users', sub: 'Browsers', hue: 200, th: 'นักศึกษา/อาจารย์/บริษัทที่เข้าผ่านเบราว์เซอร์', en: 'Students, instructors and companies using browsers' },
  { id: 'proxy', x: 170, y: 150, w: 120, label: 'Reverse proxy', sub: '*.apps.it.example.edu', hue: 250, th: 'รับคำขอและส่งต่อไปยังเว็บนักศึกษาตามโดเมนย่อย (จำลอง)', en: 'Routes requests to student sites by subdomain (simulated)' },
  { id: 'platform', x: 330, y: 150, w: 130, label: 'CampusCloud', sub: 'Platform + API', hue: 270, th: 'แอปหลักของแพลตฟอร์ม — ในต้นแบบนี้ทำงานฝั่งเบราว์เซอร์ทั้งหมด', en: 'The platform app — in this prototype it runs entirely client-side' },
  { id: 'workers', x: 500, y: 60, w: 120, label: 'Build workers', sub: 'Queue + runners', hue: 300, th: 'ดึงโค้ดจาก GitHub ติดตั้งและ build (จำลอง)', en: 'Clone from GitHub, install and build (simulated)' },
  { id: 'storage', x: 500, y: 240, w: 120, label: 'Storage', sub: 'Static artifacts', hue: 175, th: 'เก็บไฟล์ผลลัพธ์ที่ build แล้ว (จำลอง)', en: 'Holds built static artifacts (simulated)' },
  { id: 'deploy', x: 660, y: 150, w: 120, label: 'Deploy service', sub: 'Publish & rollback', hue: 215, th: 'เผยแพร่/ย้อนเวอร์ชันเว็บไปยังโดเมนย่อย (จำลอง)', en: 'Publishes and rolls back sites to subdomains (simulated)' },
  { id: 'sites', x: 820, y: 150, w: 120, label: 'Student websites', sub: 'Static sites', hue: 150, th: 'เว็บไซต์ Static ของนักศึกษา', en: 'Static student websites' },
  { id: 'monitor', x: 330, y: 20, w: 130, label: 'Monitoring', sub: 'Metrics & alerts', hue: 35, th: 'ติดตามสถานะและแจ้งเตือน (ข้อมูลจำลอง)', en: 'Metrics and alerts (simulated data)' },
]
const LINKS: [string, string][] = [['users', 'proxy'], ['proxy', 'platform'], ['platform', 'workers'], ['workers', 'storage'], ['storage', 'deploy'], ['platform', 'deploy'], ['deploy', 'sites'], ['proxy', 'sites'], ['monitor', 'platform'], ['monitor', 'workers'], ['monitor', 'deploy']]

export function ServerTopology() {
  const { db, tr, lang } = useApp(); const [sel, setSel] = useState('platform'); const [workerDown, setWorkerDown] = useState(false)
  const n = NODES.find(x => x.id === sel)!
  const live = db.deployments.filter(d => d.status === 'ready').length; const building = db.deployments.filter(d => ['building', 'queued'].includes(d.status)).length
  const load = (id: string) => 15 + (hash('topo' + id) % 55)
  const down = (id: string) => workerDown && ['workers'].includes(id)
  const degraded = (id: string) => workerDown && ['deploy', 'sites'].includes(id) ? false : false || (workerDown && id === 'platform')
  const stat = useMemo(() => ({ workers: db.quota.concurrentBuilds, sites: live, queue: building }), [db.quota.concurrentBuilds, live, building])
  const c = (id: string) => NODES.find(x => x.id === id)!
  return (
    <div className="space-y-4">
      <Notice tone="amber" title={tr('แผนภาพจำลอง', 'Simulated diagram')}>{tr('โครงสร้างและตัวเลขทั้งหมดเป็นการจำลองเพื่อสาธิต ไม่ได้ตรวจสอบหรือเชื่อมต่อกับโครงสร้างพื้นฐานจริงของมหาวิทยาลัย', 'All structure and metrics are simulated for demonstration. Nothing has been verified against or connected to real university infrastructure.')}</Notice>
      <div className="card overflow-x-auto p-3">
        <svg viewBox="0 0 960 310" className="min-w-[760px] w-full" role="group" aria-label={tr('แผนภาพ server topology', 'Server topology diagram')}>
          <defs><marker id="arr" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8z" fill="#8B5CF6" /></marker></defs>
          {LINKS.map(([a, b], i) => { const A = c(a), B = c(b); const x1 = A.x + A.w, y1 = A.y + 22, x2 = B.x, y2 = B.y + 22; const bad = down(a) || down(b)
            const horizontal = A.x < B.x - 10; const [sx, sy] = horizontal ? [x1, y1] : [A.x + A.w / 2, A.y + 44]; const [ex, ey] = horizontal ? [x2, y2] : [B.x + B.w / 2, B.y]
            return <path key={i} d={`M${sx},${sy} C${(sx + ex) / 2},${sy} ${(sx + ex) / 2},${ey} ${ex},${ey}`} fill="none" stroke={bad ? '#EF4444' : '#8B5CF6'} strokeOpacity={bad ? .9 : .55} strokeWidth="2" strokeDasharray={bad ? '4 4' : '6 6'} markerEnd="url(#arr)"><animate attributeName="stroke-dashoffset" from="24" to="0" dur={bad ? '0s' : '2s'} repeatCount="indefinite" /></path> })}
          {NODES.map(nd => (
            <g key={nd.id} tabIndex={0} role="button" aria-label={`${nd.label}: ${nd.sub}`} aria-pressed={sel === nd.id} onClick={() => setSel(nd.id)} onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && setSel(nd.id)} className="cursor-pointer outline-none">
              <rect x={nd.x} y={nd.y} width={nd.w} height="44" rx="12" fill={`hsl(${nd.hue} 70% ${sel === nd.id ? 50 : 96}%)`} stroke={down(nd.id) ? '#EF4444' : `hsl(${nd.hue} 70% 55%)`} strokeWidth={sel === nd.id ? 3 : 1.5} className="dark:opacity-90" />
              <text x={nd.x + nd.w / 2} y={nd.y + 19} textAnchor="middle" fontSize="12" fontWeight="700" fill={sel === nd.id ? '#fff' : '#1E1B4B'}>{nd.label}</text>
              <text x={nd.x + nd.w / 2} y={nd.y + 34} textAnchor="middle" fontSize="9" fill={sel === nd.id ? '#fff' : '#475569'}>{nd.sub}</text>
              <circle cx={nd.x + nd.w - 8} cy={nd.y + 8} r="4" fill={down(nd.id) ? '#EF4444' : degraded(nd.id) ? '#F59E0B' : '#22C55E'} />
            </g>))}
        </svg>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card p-4 lg:col-span-2"><p className="flex items-center gap-2 text-sm font-semibold"><StatusPulse tone={down(n.id) ? 'red' : 'green'} />{n.label} <span className="font-normal text-slate-500">· {n.sub}</span></p>
          <p className="mt-2 text-sm">{lang === 'th' ? n.th : n.en}</p>
          <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-3"><div><dt className="muted">{tr('โหลด (จำลอง)', 'Load (simulated)')}</dt><dd className="font-semibold">{down(n.id) ? '—' : load(n.id) + '%'}</dd></div>
            <div><dt className="muted">{tr('สถานะ', 'Status')}</dt><dd className={cx('font-semibold', down(n.id) ? 'text-err' : 'text-ok')}>{down(n.id) ? tr('ล่ม (จำลอง)', 'Down (simulated)') : tr('ปกติ (จำลอง)', 'Healthy (simulated)')}</dd></div>
            <div><dt className="muted">{tr('ที่เกี่ยวข้อง', 'Related')}</dt><dd className="font-semibold">{n.id === 'workers' ? `${stat.workers} ${tr('ตัว', 'workers')} · ${stat.queue} ${tr('คิว', 'queued')}` : n.id === 'sites' ? `${stat.sites} ${tr('เว็บ', 'sites')}` : n.id === 'storage' ? `${Math.round(db.deployments.filter(d => d.status !== 'archived').reduce((a, d) => a + d.storageMB, 0))} MB` : '—'}</dd></div></dl>
          <div className="mt-4"><Toggle checked={workerDown} onChange={setWorkerDown} label={tr('จำลองเหตุ Build workers ล่ม (ดูผลกระทบบนแผนภาพ)', 'Simulate a build-worker outage (see impact on the diagram)')} /></div>
          {workerDown && <p className="mt-2 text-xs text-amber-600">{tr('ผลกระทบ: งาน build ใหม่จะค้างคิว แต่เว็บที่เผยแพร่แล้วยังให้บริการได้ (จำลอง)', 'Impact: new builds would queue up, but already-published sites keep serving (simulated).')}</p>}</div>
        <ResourceMeter label={tr('ความจุ Build (จำลอง)', 'Build capacity (simulated)')} used={Math.min(stat.workers, stat.queue)} max={stat.workers} unit=" jobs" hint={tr('จำนวนงานพร้อมกัน', 'concurrent jobs')} />
      </div>
    </div>
  )
}
