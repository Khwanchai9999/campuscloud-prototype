import type { DB, Project, StudentSkill, Notification } from './types'
import { uid } from './util'

export function blankProject(studentId: string, over: Partial<Project> = {}): Project {
  return {
    id: uid('p'), studentId, title: '', desc: '', categories: [], year: 2569, semester: 1, start: '', end: '', status: 'completed', type: 'individual', github: '', website: '', hue: Math.floor(Math.random() * 360),
    files: [], video: '', tech: [], skillIds: [], confirmedSkillIds: [], role: '', contribution: '', team: [], award: '', visibility: 'private', source: 'manual', showcase: false, archived: false, createdAt: new Date().toISOString(), evidenceNotes: [], ...over,
  }
}

/** Adds (or refreshes) project evidence for the skills a student has CONFIRMED. Never certifies automatically. */
export function attachSkillEvidence(d: DB, studentId: string, projectId: string, skillIds: string[], note?: string) {
  const p = d.projects.find(x => x.id === projectId); if (!p) return
  // drop prior project evidence for skills no longer confirmed
  d.studentSkills.filter(s => s.studentId === studentId).forEach(s => { if (!skillIds.includes(s.skillId)) s.evidences = s.evidences.filter(e => !(e.projectId === projectId && e.type === 'project')) })
  d.studentSkills = d.studentSkills.filter(s => s.evidences.length > 0 || s.studentId !== studentId)
  skillIds.forEach(k => {
    let ss = d.studentSkills.find(s => s.studentId === studentId && s.skillId === k)
    if (!ss) { ss = { id: `ss-${studentId}-${k}`, studentId, skillId: k, evidences: [], addedAt: new Date().toISOString(), contribution: '' } as StudentSkill; d.studentSkills.push(ss) }
    ss.evidences = ss.evidences.filter(e => !(e.projectId === projectId && e.type === 'project'))
    ss.evidences.push({ id: uid('ev'), type: 'project', projectId, note: note ?? `ใช้ใน "${p.title}"`, date: new Date().toISOString(), confirmed: true })
    if (!ss.contribution) ss.contribution = p.contribution
  })
  p.confirmedSkillIds = skillIds
}

export function pushNotif(d: DB, userId: string, n: Omit<Notification, 'id' | 'userId' | 'date' | 'read'>) {
  d.notifications.unshift({ ...n, id: uid('n'), userId, date: new Date().toISOString(), read: false })
}

export const TECH_BY_FRAMEWORK: Record<string, string[]> = {
  'React (Vite)': ['React', 'JavaScript', 'HTML', 'CSS'], 'HTML / CSS / JavaScript': ['HTML', 'CSS', 'JavaScript'], 'Vue (Vite)': ['Vue', 'JavaScript', 'HTML', 'CSS'],
  'Next.js (Static Export)': ['Next.js', 'React', 'TypeScript'], 'Static Site (อื่น ๆ)': ['HTML', 'CSS'],
}
