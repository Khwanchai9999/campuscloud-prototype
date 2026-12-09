import { Lock } from 'lucide-react'
import type { Deployment } from '../lib/types'
import { Modal, Notice } from './ui'
import { useApp } from '../lib/store'

export function DemoPreview({ dep, onClose }: { dep: Deployment | null; onClose: () => void }) {
  const { db, tr } = useApp()
  if (!dep) return null
  const url = `${dep.subdomain}.${db.domain.base}`
  const h = dep.hue
  return (
    <Modal open onClose={onClose} title={tr('ตัวอย่างในเครื่อง (Demo Preview)', 'Local demo preview')} size="xl">
      <Notice tone="amber" title={tr('นี่ไม่ใช่เว็บไซต์ที่เผยแพร่จริง', 'This is not a live published site')}>{tr('CampusCloud เวอร์ชันนี้ไม่ได้ Deploy, ตั้งค่า DNS หรือออกใบรับรอง SSL จริง ภาพด้านล่างเป็นตัวอย่างที่สร้างในเบราว์เซอร์เพื่อสาธิต', 'This prototype does not really deploy, configure DNS or issue SSL. The frame below is rendered locally for demonstration.')}</Notice>
      <div className="mt-4 overflow-hidden rounded-xl border border-slate-300 dark:border-slate-700">
        <div className="flex items-center gap-2 bg-slate-100 px-3 py-2 dark:bg-slate-800"><span className="flex gap-1"><i className="h-2.5 w-2.5 rounded-full bg-red-400" /><i className="h-2.5 w-2.5 rounded-full bg-amber-400" /><i className="h-2.5 w-2.5 rounded-full bg-green-400" /></span>
          <span className="flex flex-1 items-center gap-1.5 rounded-md bg-white px-3 py-1 text-xs text-slate-600 dark:bg-slate-900 dark:text-slate-300"><Lock size={11} className="text-slate-400" />https://{url}<span className="ml-1 text-[10px] text-amber-600">({tr('โดเมนตัวอย่าง', 'example domain')})</span></span></div>
        <div className="bg-white text-slate-800">
          <div className="px-8 py-14 text-center text-white" style={{ background: `linear-gradient(135deg, hsl(${h} 75% 50%), hsl(${(h + 60) % 360} 70% 38%))` }}>
            <p className="text-sm opacity-80">{dep.framework}</p><h2 className="mt-1 text-3xl font-extrabold">{dep.name}</h2><p className="mx-auto mt-2 max-w-lg opacity-90">{dep.desc}</p>
            <button className="mt-5 rounded-full bg-white px-5 py-2 text-sm font-semibold" style={{ color: `hsl(${h} 70% 40%)` }}>Get started</button>
          </div>
          <div className="grid gap-4 p-8 sm:grid-cols-3">{[1, 2, 3].map(i => <div key={i} className="rounded-xl border border-slate-200 p-4"><div className="mb-3 h-20 rounded-lg" style={{ background: `hsl(${(h + i * 25) % 360} 70% 92%)` }} /><div className="h-2.5 w-2/3 rounded bg-slate-300" /><div className="mt-2 h-2 w-full rounded bg-slate-200" /><div className="mt-1.5 h-2 w-4/5 rounded bg-slate-200" /></div>)}</div>
        </div>
      </div>
      <p className="mt-3 text-xs text-slate-500">{tr(`Repository: ${dep.repo} · Branch: ${dep.branch} · ดู Build Log ได้ที่หน้ารายละเอียด`, `Repository: ${dep.repo} · Branch: ${dep.branch}`)}</p>
    </Modal>
  )
}
