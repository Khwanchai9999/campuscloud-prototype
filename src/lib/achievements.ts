import type { DB } from './types'
import { evidenceCredit, studentSkillMap } from './engine'

export interface Achievement { id: string; th: string; en: string; descTh: string; descEn: string; icon: string; progress: (db: DB, uid: string) => [number, number] }
const n = (c: number, t: number): [number, number] => [Math.min(c, t), t]
export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first-deploy', th: 'Deploy แรก', en: 'First Deployment', descTh: 'Deploy เว็บสำเร็จอย่างน้อย 1 ครั้ง', descEn: 'Complete one successful deployment', icon: '🚀', progress: (d, u) => n(d.deployments.filter(x => x.studentId === u && x.status === 'ready').length, 1) },
  { id: 'first-project', th: 'โปรเจกต์แรกใน Portfolio', en: 'First Portfolio Project', descTh: 'เพิ่มโปรเจกต์เข้า Portfolio', descEn: 'Add a project to your portfolio', icon: '📁', progress: (d, u) => n(d.projects.filter(x => x.studentId === u && !x.archived).length, 1) },
  { id: 'evidence', th: 'นักสะสมหลักฐาน', en: 'Evidence Collector', descTh: 'มีทักษะที่มีหลักฐานรองรับ 5 ทักษะ', descEn: 'Have 5 evidence-backed skills', icon: '🧩', progress: (d, u) => n(Array.from(studentSkillMap(d, u).values()).filter(s => evidenceCredit(s) >= 0.7).length, 5) },
  { id: 'verified', th: 'ได้รับการยืนยันครั้งแรก', en: 'First Instructor Verification', descTh: 'ทักษะได้รับการยืนยันโดยอาจารย์', descEn: 'A skill verified by an instructor', icon: '✅', progress: (d, u) => n(d.studentSkills.filter(s => s.studentId === u && s.evidences.some(e => e.type === 'verified')).length, 1) },
  { id: 'career', th: 'นักสำรวจสายงาน', en: 'Career Explorer', descTh: 'บันทึกตำแหน่งหรือบริษัทที่สนใจ', descEn: 'Save an opportunity or company', icon: '🧭', progress: (d, u) => n(d.saved.opps.filter(x => x.studentId === u).length + d.saved.companies.filter(x => x.studentId === u).length, 1) },
  { id: 'showcase', th: 'ผู้สร้าง Showcase', en: 'Showcase Creator', descTh: 'ตั้งโปรเจกต์เป็น Showcase', descEn: 'Mark a project as showcase', icon: '🌟', progress: (d, u) => n(d.projects.filter(x => x.studentId === u && x.showcase && !x.archived).length, 1) },
  { id: 'submitted', th: 'ส่งงานแล้ว', en: 'Assignment Submitted', descTh: 'ส่งงานในรายวิชาอย่างน้อย 1 ชิ้น', descEn: 'Submit at least one assignment', icon: '📨', progress: (d, u) => n(d.submissions.filter(x => x.studentId === u && ['submitted', 'graded', 'late', 'returned'].includes(x.status)).length, 1) },
]
export const achievementDone = (db: DB, uid: string, a: Achievement) => { const [c, t] = a.progress(db, uid); return c >= t }
