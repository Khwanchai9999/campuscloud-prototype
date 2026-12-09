import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, Check, Trash2, X } from 'lucide-react'
import { useApp } from '../../lib/store'
import { Badge, Card, Empty, Notice, PageHeader, Pagination, Segmented, StatusBadge, Toggle, usePaged } from '../../components/ui'
import { fmtDate, relTime } from '../../lib/util'
import { pushNotif } from '../../lib/actions'

export default function Notifications() {
  const { db, update, role, tr, lang, toast } = useApp(); const nav = useNavigate(); const uid = db.session.userId
  const [f, setF] = useState('all'); const [share, setShare] = useState<Record<string, boolean>>({})
  const mine = db.notifications.filter(n => n.userId === uid).sort((a, b) => +new Date(b.date) - +new Date(a.date)).filter(n => f === 'all' || (f === 'unread' ? !n.read : n.type === f))
  const pg = usePaged(mine, 10)
  const reqs = role === 'student' ? db.contacts.filter(c => c.studentId === uid) : []
  const answer = (id: string, ok: boolean) => update(d => { const c = d.contacts.find(x => x.id === id)!; c.status = ok ? 'accepted' : 'declined'; c.shareContact = ok && !!share[id]; pushNotif(d, c.companyId, { type: 'contact', title: ok ? 'นักศึกษาตอบรับคำขอติดต่อ' : 'นักศึกษาปฏิเสธคำขอติดต่อ', body: d.users.find(u => u.id === c.studentId)?.name ?? '', link: '/app' }); toast(ok ? tr('ตอบรับแล้ว', 'Accepted') : tr('ปฏิเสธแล้ว', 'Declined'), 'info') })
  const types = Array.from(new Set(db.notifications.filter(n => n.userId === uid).map(n => n.type)))
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader icon={<Bell size={20} />} title={tr('การแจ้งเตือน', 'Notifications')} actions={<button className="btn-outline" onClick={() => update(d => d.notifications.forEach(n => { if (n.userId === uid) n.read = true }))}><Check size={16} />{tr('อ่านทั้งหมด', 'Mark all read')}</button>} />
      {reqs.length > 0 && <Card title={tr('คำขอติดต่อจากบริษัท', 'Company contact requests')}><Notice tone="blue">{tr('คุณเป็นผู้ตัดสินใจ — ข้อมูลติดต่อจะถูกแชร์เฉพาะเมื่อคุณติ๊กยินยอมตอนตอบรับ', 'You decide — contact details are shared only if you tick consent when accepting.')}</Notice><ul className="mt-3 space-y-3">{reqs.map(r => { const c = db.companies.find(x => x.id === r.companyId)!; return <li key={r.id} className="rounded-xl border border-slate-200 p-3 dark:border-slate-700"><div className="flex flex-wrap items-center justify-between gap-2"><p className="font-medium">{c.name} <span className="text-sm font-normal text-slate-500">· {r.position}</span></p><StatusBadge s={r.status} /></div><p className="muted mt-1">“{r.message}” <span className="text-xs">· {fmtDate(r.date, lang)}</span></p>
        {r.status === 'pending' && <div className="mt-3 space-y-2"><Toggle checked={!!share[r.id]} onChange={v => setShare({ ...share, [r.id]: v })} label={tr('ยินยอมแชร์อีเมลของฉันกับบริษัทนี้', 'I consent to share my email with this company')} /><div className="flex gap-2"><button className="btn-primary btn-sm" onClick={() => answer(r.id, true)}><Check size={14} />{tr('ตอบรับ', 'Accept')}</button><button className="btn-outline btn-sm" onClick={() => answer(r.id, false)}><X size={14} />{tr('ปฏิเสธ', 'Decline')}</button></div></div>}
        {r.status === 'accepted' && <p className="mt-2 text-xs text-slate-500">{r.shareContact ? tr('แชร์อีเมลแล้ว', 'Email shared') : tr('ยังไม่แชร์ข้อมูลติดต่อ', 'Contact not shared')}</p>}</li> })}</ul></Card>}
      <Segmented value={f} onChange={setF} options={[{ id: 'all', label: tr('ทั้งหมด', 'All') }, { id: 'unread', label: tr('ยังไม่อ่าน', 'Unread') }, ...types.map(t => ({ id: t, label: t }))]} />
      {mine.length === 0 ? <Empty title={tr('ไม่มีการแจ้งเตือน', 'No notifications')} /> : <Card pad={false}><ul className="divide-y divide-slate-100 dark:divide-slate-800">{pg.slice.map(n => <li key={n.id} className={`flex items-start gap-3 p-4 ${n.read ? '' : 'bg-brand/5'}`}><button className="min-w-0 flex-1 text-left" onClick={() => { update(d => { const x = d.notifications.find(y => y.id === n.id); if (x) x.read = true }); if (n.link) nav(n.link) }}><p className="flex items-center gap-2 font-medium">{!n.read && <span className="h-2 w-2 rounded-full bg-brand" aria-label="unread" />}{n.title}<Badge>{n.type}</Badge></p><p className="muted">{n.body}</p><p className="text-xs text-slate-400">{relTime(n.date, lang)}</p></button><button className="btn-ghost btn-sm" aria-label="delete" onClick={() => update(d => { d.notifications = d.notifications.filter(x => x.id !== n.id) })}><Trash2 size={14} /></button></li>)}</ul><div className="px-4 pb-3"><Pagination {...pg} /></div></Card>}
    </div>
  )
}
