import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Activity, Briefcase, Cloud, Database, GraduationCap, HardDrive, Sparkles, Users } from 'lucide-react'
import { useApp } from '../../lib/store'
import { Badge, Card, DemoTag, Notice, PageHeader, PageSkeleton, StatCard, useFakeLoad } from '../../components/ui'
import { HeroArt, StatusPulse, ResourceMeter } from '../../components/aurora'
import { hash, relTime } from '../../lib/util'

const COLORS = ['#2563EB', '#4F46E5', '#7C3AED', '#06B6D4', '#0D9488', '#F59E0B', '#EF4444']

export default function System() {
  const { db, tr, lang } = useApp(); const loading = useFakeLoad(300)
  const d = useMemo(() => {
    const dep = db.deployments; const byStatus = ['ready', 'building', 'queued', 'failed', 'stopped', 'draft', 'archived'].map(s => ({ name: s, value: dep.filter(x => x.status === s).length })).filter(x => x.value)
    const days = Array.from({ length: 14 }, (_, i) => { const day = new Date(Date.now() - (13 - i) * 864e5); return { d: `${day.getDate()}/${day.getMonth() + 1}`, builds: 4 + (hash('b' + i) % 9), users: 10 + (hash('u' + i) % 20) } })
    const fw = Object.entries(dep.reduce<Record<string, number>>((a, x) => { a[x.framework] = (a[x.framework] ?? 0) + 1; return a }, {})).map(([name, n]) => ({ name, n }))
    return { byStatus, days, fw, storage: dep.filter(x => x.status !== 'archived').reduce((a, x) => a + x.storageMB, 0) }
  }, [db.deployments])
  if (loading) return <PageSkeleton />
  const users = db.users
  return (
    <div className="space-y-6">
      <PageHeader icon={<Activity size={20} />} title={tr('ภาพรวมระบบ', 'System overview')} desc={tr('ตัวเลขการใช้งานและกราฟเป็นข้อมูลจำลองเพื่อสาธิต', 'Usage figures and charts are simulated for demonstration.')} actions={<DemoTag />} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={<Users size={18} />} label={tr('ผู้ใช้', 'Users')} value={users.length} sub={`${users.filter(u => u.role === 'student').length} ${tr('นักศึกษา', 'students')}`} />
        <StatCard icon={<GraduationCap size={18} />} label={tr('รายวิชา', 'Courses')} value={db.courses.length} tone="teal" />
        <StatCard icon={<Cloud size={18} />} label="Deployments" value={db.deployments.length} tone="purple" sub={`${db.deployments.filter(x => x.status === 'ready').length} ready`} />
        <StatCard icon={<HardDrive size={18} />} label={tr('พื้นที่ใช้งาน', 'Storage used')} value={`${(d.storage / 1024).toFixed(1)} GB`} tone="amber" />
        <StatCard icon={<Briefcase size={18} />} label={tr('ตำแหน่งสาธิตเปิดรับ', 'Demo openings')} value={db.opps.filter(o => o.status === 'published').length} />
        <StatCard icon={<Database size={18} />} label={tr('ทักษะ / สายงาน', 'Skills / careers')} value={`${db.skills.length} / ${db.careers.length}`} tone="teal" />
        <StatCard icon={<Sparkles size={18} />} label={tr('ผลวิจัยรอตรวจ', 'Research pending')} value={db.research.filter(r => r.status === 'pending').length} tone="purple" />
        <StatCard icon={<Activity size={18} />} label={tr('การสร้างที่ล้มเหลว', 'Failed builds')} value={db.deployments.filter(x => x.status === 'failed').length} tone="red" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <ResourceMeter label="CPU (simulated)" used={22 + (hash('cpu' + db.deployments.length) % 40)} max={100} unit="%" icon={<Activity size={18} />} />
        <ResourceMeter label="RAM (simulated)" used={35 + (hash('ram' + db.deployments.length) % 40)} max={100} unit="%" icon={<Database size={18} />} />
        <ResourceMeter label={tr('พื้นที่เก็บข้อมูล', 'Storage')} used={Math.round(d.storage)} max={db.quota.maxStorageMB * 10} unit=" MB" icon={<HardDrive size={18} />} />
        <ResourceMeter label={tr('งาน Build ที่รอ', 'Queued builds')} used={db.deployments.filter(x => ['queued', 'building'].includes(x.status)).length} max={db.quota.concurrentBuilds} icon={<Cloud size={18} />} />
      </div>
      <p className="-mt-3 flex items-center gap-2 text-xs text-slate-500"><StatusPulse />{tr('ตัวเลขทรัพยากรเป็นการจำลอง ไม่ใช่การวัดจากเซิร์ฟเวอร์จริง', 'Resource figures are simulated, not measured from real servers.')} <Link className="text-brand hover:underline" to="/app/infra?tab=topology">{tr('ดูแผนผังเซิร์ฟเวอร์', 'View server topology')}</Link></p>
      <div className="grid gap-6 lg:grid-cols-3">
        <Card title={tr('Build และผู้ใช้ต่อวัน (จำลอง)', 'Builds & users / day (simulated)')} className="lg:col-span-2"><div className="h-64" role="img" aria-label="Area chart of simulated builds and users"><ResponsiveContainer width="100%" height="100%"><AreaChart data={d.days} margin={{ left: -20 }}><CartesianGrid strokeDasharray="3 3" strokeOpacity={0.3} /><XAxis dataKey="d" tick={{ fontSize: 11 }} /><YAxis tick={{ fontSize: 11 }} /><Tooltip /><Area dataKey="users" stroke="#06B6D4" fill="#06B6D433" name="users" /><Area dataKey="builds" stroke="#4F46E5" fill="#4F46E533" name="builds" /></AreaChart></ResponsiveContainer></div></Card>
        <Card title={tr('สถานะ Deployment', 'Deployment status')}><div className="h-64" role="img" aria-label="Pie chart of deployment status"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={d.byStatus} dataKey="value" nameKey="name" innerRadius={45} outerRadius={80} label>{d.byStatus.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer></div></Card>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Frameworks"><div className="h-56"><ResponsiveContainer width="100%" height="100%"><BarChart data={d.fw} margin={{ left: -20 }}><CartesianGrid strokeDasharray="3 3" strokeOpacity={0.3} /><XAxis dataKey="name" tick={{ fontSize: 11 }} /><YAxis allowDecimals={false} tick={{ fontSize: 11 }} /><Tooltip /><Bar dataKey="n" fill="#7C3AED" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div></Card>
        <Card title={tr('กิจกรรมล่าสุด (Audit log)', 'Recent activity (audit log)')} actions={<Link to="/app/data?tab=audit" className="text-sm text-brand hover:underline">{tr('ทั้งหมด', 'All')}</Link>}><ul className="space-y-2.5 text-sm">{db.audit.slice(0, 6).map(a => <li key={a.id} className="flex justify-between gap-3"><span>{a.action}</span><span className="shrink-0 text-xs text-slate-400">{relTime(a.date, lang)}</span></li>)}</ul></Card>
      </div>
      <Card title={tr('สุขภาพระบบ (จำลอง)', 'System health (simulated)')}><div className="grid gap-3 sm:grid-cols-4">{[['Frontend', 'ok'], ['Mock API', 'ok'], ['Build queue', db.deployments.some(x => x.status === 'queued') ? 'busy' : 'ok'], ['Real backend', 'n/a']].map(([k, v]) => <div key={k} className="flex items-center justify-between rounded-xl border border-slate-200 p-3 dark:border-slate-700"><span className="text-sm">{k}</span><Badge tone={v === 'ok' ? 'green' : v === 'busy' ? 'amber' : 'slate'}>{v === 'n/a' ? tr('ไม่มี (ต้นแบบ)', 'none (prototype)') : v}</Badge></div>)}</div><div className="mt-3"><Notice tone="amber">{tr('ต้นแบบนี้ไม่มีเซิร์ฟเวอร์จริง ไม่มีการ Deploy จริง', 'This prototype has no real server or real deployments.')}</Notice></div></Card>
    </div>
  )
}
