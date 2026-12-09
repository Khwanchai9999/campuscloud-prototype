import type { Career, DB, EvType, Evidence, Level, Opportunity, Project, Skill, StudentSkill, Submission, Assignment } from './types'
import { SKILL_IMPLIES } from './catalog'

export const EV_STRENGTH: Record<EvType, number> = { self: 0.25, project: 0.75, assessment: 0.9, verified: 1, internship: 0.9, certificate: 0.8 }
const STRONG: EvType[] = ['assessment', 'verified', 'internship', 'certificate']

export function confirmedEv(ss?: StudentSkill): Evidence[] { return ss ? ss.evidences.filter(e => e.confirmed) : [] }

/** Level from mock assessment criteria (not a precise proficiency score). */
export function skillLevel(ss?: StudentSkill): Level {
  const ev = confirmedEv(ss)
  const proj = ev.filter(e => e.type === 'project').length
  const strong = ev.filter(e => STRONG.includes(e.type)).length
  const verified = ev.some(e => e.type === 'verified')
  if (verified && proj + strong >= 3) return 'advanced'
  if (strong >= 1 || proj >= 2) return 'applied'
  if (proj >= 1) return 'beginner'
  return 'insufficient'
}
export const LEVEL_CRITERIA: Record<Level, string> = {
  insufficient: 'มีเฉพาะการระบุเองหรือยังไม่มีหลักฐานที่ตรวจสอบได้',
  beginner: 'มีหลักฐานจากโปรเจกต์ที่ยืนยันบทบาทของตนเอง 1 รายการ',
  applied: 'มีหลักฐานจากโปรเจกต์ ≥ 2 รายการ หรือมีการประเมิน/ยืนยันจากอาจารย์/ฝึกงาน/ใบรับรอง',
  advanced: 'ได้รับการยืนยันจากอาจารย์ และมีหลักฐานรวม ≥ 3 รายการ',
}

export function evidenceCredit(ss?: StudentSkill): number {
  const ev = confirmedEv(ss)
  if (!ev.length) return 0
  const best = Math.max(...ev.map(e => EV_STRENGTH[e.type]))
  const extra = Math.min(0.15, (ev.length - 1) * 0.05)
  return Math.min(1, best + extra)
}

export interface MatchFactor { key: string; label: string; weight: number; value: number; detail: string }
export interface Match {
  career: Career; score: number; factors: MatchFactor[]; matching: Skill[]; unverified: Skill[]; missing: Skill[]
  evidenceProjects: Project[]; interestHit: boolean; reason: string
}

export function studentSkillMap(db: DB, studentId: string) {
  const m = new Map<string, StudentSkill>()
  db.studentSkills.filter(s => s.studentId === studentId).forEach(s => m.set(s.skillId, s))
  return m
}

export function matchCareer(db: DB, studentId: string, career: Career): Match {
  const me = db.users.find(u => u.id === studentId)
  const map = studentSkillMap(db, studentId)
  const skillOf = (id: string) => db.skills.find(s => s.id === id && s.active)
  const req = career.required.map(skillOf).filter(Boolean) as Skill[]
  const rec = career.recommended.map(skillOf).filter(Boolean) as Skill[]
  const credit = (s: Skill) => evidenceCredit(map.get(s.id))
  const reqScore = req.length ? req.reduce((a, s) => a + credit(s), 0) / req.length : 0
  const recScore = rec.length ? rec.reduce((a, s) => a + credit(s), 0) / rec.length : 0
  const interests = me?.interests ?? []
  const interestHit = interests.includes(career.cat)
  const preferred = (me?.preferredCareers ?? []).includes(career.id)
  const interestScore = Math.min(1, (interestHit ? 0.7 : 0) + (preferred ? 0.3 : 0))
  const projs = db.projects.filter(p => p.studentId === studentId && !p.archived)
  const reqIds = new Set([...career.required, ...career.recommended])
  const relevant = projs.filter(p => p.categories.some(c => career.interestCats.includes(c)) || p.confirmedSkillIds.some(k => reqIds.has(k)))
  const projScore = Math.min(1, relevant.length / 2)
  const factors: MatchFactor[] = [
    { key: 'req', label: 'หลักฐานทักษะที่จำเป็น', weight: 55, value: reqScore, detail: `${req.filter(s => credit(s) >= 0.7).length}/${req.length} ทักษะมีหลักฐานที่รองรับ` },
    { key: 'rec', label: 'ทักษะที่แนะนำเพิ่มเติม', weight: 10, value: recScore, detail: `${rec.filter(s => credit(s) >= 0.7).length}/${rec.length} ทักษะ` },
    { key: 'int', label: 'ความสนใจของคุณ', weight: 20, value: interestScore, detail: interestHit ? `ตรงกับความสนใจ "${career.cat}"` : preferred ? 'อยู่ในสายงานที่คุณสนใจ' : 'ยังไม่ตรงกับความสนใจที่ระบุ' },
    { key: 'proj', label: 'โปรเจกต์ที่เกี่ยวข้อง', weight: 15, value: projScore, detail: `${relevant.length} โปรเจกต์ที่เกี่ยวข้อง` },
  ]
  const score = Math.round(factors.reduce((a, f) => a + f.weight * f.value, 0))
  const matching = req.filter(s => credit(s) >= 0.7)
  const unverified = [...req, ...rec].filter(s => { const c = credit(s); return c > 0 && c < 0.7 })
  const missing = req.filter(s => credit(s) === 0)
  const best = factors.slice().sort((a, b) => b.weight * b.value - a.weight * a.value)[0]
  const reason = score >= 60 ? `เด่นที่${best.label}: ${best.detail}` : matching.length ? `เริ่มมีหลักฐาน ${matching.length} ทักษะ ควรเพิ่มหลักฐานอีก ${missing.length + unverified.length} ทักษะ` : 'ยังมีหลักฐานทักษะไม่มาก — ไม่ได้หมายความว่าไม่เหมาะ'
  return { career, score, factors, matching, unverified, missing, evidenceProjects: relevant, interestHit, reason }
}

export function recommendCareers(db: DB, studentId: string): Match[] {
  return db.careers.filter(c => c.status === 'active').map(c => matchCareer(db, studentId, c)).sort((a, b) => b.score - a.score)
}

export function matchOpportunity(db: DB, studentId: string, o: Opportunity) {
  const map = studentSkillMap(db, studentId)
  const req = o.required.map(id => db.skills.find(s => s.id === id)).filter(Boolean) as Skill[]
  const hit = req.filter(s => evidenceCredit(map.get(s.id)) >= 0.7)
  return { hit, total: req.length, pct: req.length ? Math.round((hit.length / req.length) * 100) : 0 }
}

/** Simulated AI skill suggestions: alias/technology matching + implied skills. Never certifies. */
export function suggestSkills(db: DB, tech: string[], text = ''): { skill: Skill; reason: string }[] {
  const out = new Map<string, { skill: Skill; reason: string }>()
  const hay = [...tech, ...text.split(/[\s,/]+/)].map(t => t.toLowerCase()).filter(Boolean)
  db.skills.filter(s => s.active).forEach(s => {
    const names = [s.name, ...s.aliases].map(n => n.toLowerCase())
    const hitTech = tech.find(t => names.includes(t.toLowerCase()) || names.some(n => n.length > 3 && t.toLowerCase().includes(n)))
    if (hitTech) out.set(s.id, { skill: s, reason: `พบเทคโนโลยี "${hitTech}" ในโปรเจกต์` })
    else if (names.some(n => n.length > 3 && hay.includes(n))) out.set(s.id, { skill: s, reason: 'พบคำที่เกี่ยวข้องในคำอธิบาย' })
  })
  Array.from(out.keys()).forEach(id => (SKILL_IMPLIES[id] ?? []).forEach(imp => {
    const sk = db.skills.find(s => s.id === imp && s.active)
    if (sk && !out.has(imp)) out.set(imp, { skill: sk, reason: `เกี่ยวข้องกับ ${db.skills.find(s => s.id === id)?.name}` })
  }))
  return Array.from(out.values())
}

export function skillName(db: DB, id: string) { return db.skills.find(s => s.id === id)?.name ?? id }

// ---------- quota ----------
export function quotaFor(db: DB, studentId: string) {
  const deps = db.deployments.filter(d => d.studentId === studentId)
  const exception = db.quota.exceptions.find(() => false)
  void exception
  return {
    projects: deps.length, maxProjects: db.quota.maxProjects,
    active: deps.filter(d => ['ready', 'building', 'queued'].includes(d.status)).length, maxActive: db.quota.maxActive,
    storageMB: deps.filter(d => d.status !== 'archived').reduce((a, d) => a + d.storageMB, 0), maxStorageMB: db.quota.maxStorageMB,
  }
}

// ---------- assignment helpers ----------
export function submissionFor(db: DB, a: Assignment, studentId: string): Submission | undefined { return db.submissions.find(s => s.assignmentId === a.id && s.studentId === studentId) }
export function effectiveStatus(a: Assignment, s?: Submission) {
  if (s) return s.status
  return +new Date(a.due) < Date.now() ? 'late' : 'not_submitted'
}

export interface InboxItem { key: string; source: Project['source']; title: string; desc: string; tech: string[]; ref: string; date: string; hue: number; data: Partial<Project> }
export function projectInbox(db: DB, studentId: string): InboxItem[] {
  const items: InboxItem[] = []
  const inPortfolio = (pred: (p: Project) => boolean) => db.projects.some(p => p.studentId === studentId && pred(p))
  db.deployments.filter(d => d.studentId === studentId && d.status !== 'draft').forEach(d => {
    if (!inPortfolio(p => p.deploymentId === d.id)) items.push({ key: `dep:${d.id}`, source: 'deployment', title: d.name, desc: d.desc, tech: [d.framework], ref: d.id, date: d.lastDeployAt, hue: d.hue, data: { title: d.name, desc: d.desc, deploymentId: d.id, github: `https://github.com/${d.repo}`, tech: [d.framework.split(' ')[0]] } })
  })
  db.submissions.filter(s => s.studentId === studentId && ['graded', 'submitted', 'returned'].includes(s.status)).forEach(s => {
    const a = db.assignments.find(x => x.id === s.assignmentId)!
    if (!inPortfolio(p => p.submissionId === s.id)) items.push({ key: `sub:${s.id}`, source: s.imported ? 'teams' : 'assignment', title: a.title, desc: a.desc, tech: [], ref: s.id, date: s.submittedAt ?? s.gradedAt ?? '', hue: 200, data: { title: a.title, desc: a.desc, courseId: a.courseId, assignmentId: a.id, submissionId: s.id, github: s.githubUrl, website: s.externalUrl, skillIds: a.skillIds, role: s.role } })
  })
  const repos = MOCK_REPOS.slice(0, 5)
  repos.forEach(r => {
    if (!inPortfolio(p => p.github.endsWith('/' + r.name)) && !db.deployments.some(d => d.studentId === studentId && d.repo.endsWith('/' + r.name)))
      items.push({ key: `gh:${r.name}`, source: 'github', title: r.name, desc: r.desc, tech: [r.lang], ref: r.name, date: r.updated, hue: 140, data: { title: r.name, desc: r.desc, github: `https://github.com/demo-user/${r.name}`, tech: [r.lang] } })
  })
  const dismissed = new Set(db.dismissedInbox.filter(d => d.studentId === studentId).map(d => d.key))
  return items.filter(i => !dismissed.has(i.key))
}

export const MOCK_REPOS = [
  { name: 'hotel-booking-frontend', desc: 'หน้าเว็บจองโรงแรมด้วย React', lang: 'React', private: false, updated: new Date(Date.now() - 3 * 86400000).toISOString(), branches: ['main', 'develop'], fw: 'react' },
  { name: 'student-portfolio', desc: 'เว็บ Portfolio ส่วนตัว', lang: 'HTML', private: false, updated: new Date(Date.now() - 9 * 86400000).toISOString(), branches: ['main'], fw: 'static' },
  { name: 'campus-event-website', desc: 'เว็บกิจกรรมคณะ (Vue)', lang: 'Vue', private: true, updated: new Date(Date.now() - 20 * 86400000).toISOString(), branches: ['main', 'feature/calendar'], fw: 'vue' },
  { name: 'weather-dashboard', desc: 'แดชบอร์ดพยากรณ์อากาศ', lang: 'React', private: false, updated: new Date(Date.now() - 30 * 86400000).toISOString(), branches: ['main'], fw: 'react' },
  { name: 'react-learning-project', desc: 'แบบฝึกหัด React ระหว่างเรียน', lang: 'React', private: true, updated: new Date(Date.now() - 45 * 86400000).toISOString(), branches: ['main', 'lesson-5'], fw: 'react' },
  { name: 'nextjs-blog-export', desc: 'บล็อกด้วย Next.js (Static export)', lang: 'Next.js', private: false, updated: new Date(Date.now() - 60 * 86400000).toISOString(), branches: ['main'], fw: 'next' },
]
