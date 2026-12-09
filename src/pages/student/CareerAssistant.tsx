import { useEffect, useRef, useState } from 'react'
import { Bot, Send, Sparkles } from 'lucide-react'
import { Drawer, Badge, Notice } from '../../components/ui'
import { useApp, useUser } from '../../lib/store'
import { matchCareer, matchOpportunity, recommendCareers, evidenceCredit, studentSkillMap } from '../../lib/engine'
import { sleep } from '../../lib/util'
import type { DB } from '../../lib/types'

interface Msg { role: 'user' | 'bot'; text: string }
export const SUGGESTED = ['ฉันเหมาะกับสายงานอะไร?', 'ถ้าอยากเป็น AI Engineer ต้องเรียนอะไรเพิ่ม?', 'ช่วยวิเคราะห์ Portfolio ของฉัน', 'บริษัทไหนเหมาะกับทักษะของฉัน?', 'ฉันควรเพิ่มโปรเจกต์อะไรใน Portfolio?']

export function answer(db: DB, uid: string, q: string): string {
  const s = q.toLowerCase(); const me = db.users.find(u => u.id === uid)!
  const recs = recommendCareers(db, uid); const map = studentSkillMap(db, uid)
  const named = db.careers.filter(c => c.status === 'active').find(c => s.includes(c.titleEn.toLowerCase()) || s.includes(c.title.toLowerCase()) || s.includes(c.titleEn.toLowerCase().replace(' developer', '').replace(' engineer', '')))
  if (named) {
    const m = matchCareer(db, uid, named)
    const need = [...m.missing, ...m.unverified].map(x => x.name)
    return `สำหรับ ${named.titleEn} คะแนนความเข้ากันได้ของโปรไฟล์คุณตอนนี้คือ ${m.score}% (ไม่ใช่โอกาสได้งาน)\n• ทักษะที่มีหลักฐานแล้ว: ${m.matching.map(x => x.name).join(', ') || 'ยังไม่มี'}\n• ควรเพิ่มหลักฐาน/เรียนเพิ่ม: ${need.join(', ') || 'ครบแล้วตามข้อมูลปัจจุบัน'}\n• ลองสร้างโปรเจกต์ที่ใช้ ${need.slice(0, 2).join(' + ') || 'ทักษะที่แนะนำ'} แล้วเพิ่มใน Portfolio พร้อมยืนยันบทบาทของคุณ`
  }
  if (/เหมาะ|สายงาน|career|suitable|which/.test(s) && !/บริษัท|company/.test(s)) {
    return `จากหลักฐานทักษะ ความสนใจ และโปรเจกต์ใน Portfolio ตอนนี้ สายงานที่โปรไฟล์ของคุณเข้ากันได้มากที่สุดคือ\n${recs.slice(0, 3).map((m, i) => `${i + 1}. ${m.career.titleEn} — ${m.score}% (${m.reason})`).join('\n')}\n\nหมายเหตุ: คะแนนคือความเข้ากันได้ของโปรไฟล์ ยังไม่รวมทักษะที่คุณยังไม่ได้เพิ่มหลักฐาน — ไม่ได้แปลว่าคุณไม่มีความสามารถนั้น`
  }
  if (/portfolio|พอร์ต|ผลงาน/.test(s) && /วิเคราะห์|analy/.test(s)) {
    const ps = db.projects.filter(p => p.studentId === uid && !p.archived); const cats = Array.from(new Set(ps.flatMap(p => p.categories)))
    const noSkill = ps.filter(p => p.confirmedSkillIds.length === 0).length; const priv = ps.filter(p => p.visibility === 'private').length
    return `Portfolio ของคุณมี ${ps.length} โปรเจกต์ ครอบคลุม ${cats.length} หมวด (${cats.join(', ')})\n• ${noSkill} โปรเจกต์ยังไม่มีทักษะที่ยืนยัน → เข้าไปทบทวนข้อเสนอทักษะเพื่อเพิ่มหลักฐาน\n• ${priv} โปรเจกต์ยังเป็น Private → เลือกโปรเจกต์ที่ภูมิใจมากที่สุด 2–3 ชิ้นเพื่อเปิดใน Showcase\n• ${ps.filter(p => p.showcase).length} โปรเจกต์อยู่ใน Showcase`
  }
  if (/บริษัท|company|companies/.test(s)) {
    const sc = db.companies.map(c => { const sup = c.skillIds.filter(k => evidenceCredit(map.get(k)) >= 0.7); return { c, n: sup.length, t: c.skillIds.length, sup } }).sort((a, b) => b.n / Math.max(1, b.t) - a.n / Math.max(1, a.t)).slice(0, 3)
    return `บริษัทในข้อมูลสาธิตที่เทคโนโลยี/ทักษะซ้อนทับกับหลักฐานของคุณมากที่สุด\n${sc.map((x, i) => `${i + 1}. ${x.c.name} — ตรงกัน ${x.n}/${x.t} ทักษะ (${x.sup.map(k => db.skills.find(y => y.id === k)?.name).join(', ') || '—'})`).join('\n')}\n\nข้อมูลบริษัทเป็นข้อมูลสมมติ/ประวัติฝึกงานย้อนหลัง ไม่ใช่ตำแหน่งที่เปิดรับจริง`
  }
  if (/ฝึกงาน|internship|ตำแหน่ง/.test(s)) {
    const o = db.opps.filter(x => x.status === 'published').map(x => ({ x, m: matchOpportunity(db, uid, x) })).sort((a, b) => b.m.pct - a.m.pct).slice(0, 3)
    return `ตำแหน่งสาธิตที่ตรงกับหลักฐานของคุณมากที่สุด\n${o.map((r, i) => `${i + 1}. ${r.x.title} @ ${db.companies.find(c => c.id === r.x.companyId)?.name} — ตรง ${r.m.hit.length}/${r.m.total} ทักษะ`).join('\n')}\n(เป็นตำแหน่งสาธิต/พันธมิตรจำลอง)`
  }
  if (/โปรเจกต์|project|เพิ่ม/.test(s)) {
    const top = recs[0]; const need = [...top.missing, ...top.unverified].slice(0, 3).map(x => x.name)
    return `เพื่อเสริมสาย ${top.career.titleEn} ลองทำโปรเจกต์เล็ก ๆ ที่ใช้ ${need.join(', ') || 'ทักษะที่แนะนำ'} เช่น\n• เว็บ/แอปขนาดเล็กที่ใช้เทคโนโลยีเหล่านี้ พร้อม README อธิบายบทบาทของคุณ\n• Deploy ผ่าน CampusCloud แล้วเพิ่มเป็นผลงาน (ยืนยันบทบาทเพื่อให้เป็นหลักฐาน)\n• ขอให้อาจารย์ยืนยันทักษะอย่างน้อย 1 รายการ`
  }
  if (/skill|ทักษะ/.test(s)) { const top = Array.from(map.values()).filter(x => evidenceCredit(x) >= 0.7).length; return `ตอนนี้คุณมี ${top} ทักษะที่มีหลักฐานรองรับ จากทั้งหมด ${map.size} ทักษะใน Skill Passport — ลองใช้ปุ่ม "วิเคราะห์โปรไฟล์" ในหน้า ทักษะของฉัน` }
  return `ขออภัย ระบบจำลองนี้ตอบได้เฉพาะหัวข้อเกี่ยวกับ: สายงานที่เหมาะ, ทักษะที่ต้องเพิ่มสำหรับสายงานที่ระบุ (เช่น "Data Analyst"), วิเคราะห์ Portfolio, บริษัท/ฝึกงานที่เหมาะ และไอเดียโปรเจกต์ ลองเลือกคำถามตัวอย่างด้านล่างได้เลย ${me ? '' : ''}`
}

export function CareerAssistant({ onClose }: { onClose: () => void }) {
  const { db, tr } = useApp(); const me = useUser()
  const [msgs, setMsgs] = useState<Msg[]>([{ role: 'bot', text: tr('สวัสดีครับ/ค่ะ ฉันคือผู้ช่วยแนะแนวอาชีพ (จำลอง) ตอบจากข้อมูลในเครื่องของคุณเท่านั้น ไม่ได้เรียก AI ภายนอก ลองถามได้เลย', 'Hi! I am a simulated career assistant answering from your local data only — no external AI is called.') }])
  const [t, setT] = useState(''); const [busy, setBusy] = useState(false); const end = useRef<HTMLDivElement>(null)
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs, busy])
  const send = async (q: string) => { if (!q.trim() || busy) return; setMsgs(m => [...m, { role: 'user', text: q }]); setT(''); setBusy(true); await sleep(700); setMsgs(m => [...m, { role: 'bot', text: answer(db, me.id, q) }]); setBusy(false) }
  return (
    <Drawer open onClose={onClose} title={<span className="flex items-center gap-2"><Bot size={18} className="text-violet2" />{tr('ผู้ช่วยแนะแนวอาชีพ (จำลอง)', 'Career assistant (simulated)')}</span>} width="max-w-md"
      footer={<form className="flex w-full gap-2" onSubmit={e => { e.preventDefault(); send(t) }}><input aria-label="message" className="input" value={t} onChange={e => setT(e.target.value)} placeholder={tr('พิมพ์คำถาม…', 'Ask something…')} /><button className="btn-primary" disabled={busy} aria-label="send"><Send size={16} /></button></form>}>
      <Notice tone="amber">{tr('คำตอบทั้งหมดสร้างจากข้อมูลจำลองในเครื่อง ไม่ใช่คำแนะนำจาก AI จริงและไม่รับประกันการได้งาน', 'All replies come from local mock data — not a real AI and no guarantee of employment.')}</Notice>
      <div className="mt-4 space-y-3" aria-live="polite">{msgs.map((m, i) => <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : ''}`}><div className={`max-w-[88%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-sm ${m.role === 'user' ? 'bg-brand text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>{m.text}{m.role === 'bot' && i > 0 && <Badge tone="amber" className="mt-2 !text-[10px]"><Sparkles size={10} />{tr('คำตอบจำลอง', 'simulated reply')}</Badge>}</div></div>)}{busy && <div className="text-sm text-slate-500">{tr('กำลังพิมพ์…', 'typing…')}</div>}<div ref={end} /></div>
      <div className="mt-4 flex flex-wrap gap-1.5">{SUGGESTED.map(q => <button key={q} disabled={busy} onClick={() => send(q)} className="rounded-full border border-slate-300 px-3 py-1 text-xs hover:border-brand hover:text-brand dark:border-slate-700">{q}</button>)}</div>
    </Drawer>
  )
}
