export type Role = 'student' | 'instructor' | 'company' | 'admin'
export type Lang = 'th' | 'en'
export type Visibility = 'private' | 'instructor' | 'department' | 'public' | 'companies'
export type EvType = 'self' | 'project' | 'assessment' | 'verified' | 'internship' | 'certificate'
export type Level = 'insufficient' | 'beginner' | 'applied' | 'advanced'

export interface Dept { id: string; name: string; nameEn: string; programs: string[] }

export interface User {
  id: string; role: 'student' | 'instructor' | 'admin'; name: string; nameEn: string; email: string
  account: 'active' | 'inactive'; deptId: string; program?: string
  sid?: string; admissionYear?: number; year?: number; academicStatus?: 'Active' | 'On leave' | 'Graduated'
  bio?: string; intro?: string; interests?: string[]; preferredCareers?: string[]
  prefLocation?: string; prefWork?: 'onsite' | 'hybrid' | 'remote'
  companyDiscovery?: boolean; availability?: 'internship' | 'job' | 'both' | 'none'
  contactPref?: 'inapp' | 'email'; shareContact?: boolean
  portfolioDefault?: Visibility
  notifPrefs?: { deploy: boolean; assignment: boolean; career: boolean; email: boolean }
  roadmapDone?: string[]; hue?: number
  githubConnected?: boolean; githubUser?: string
  persona?: string
  achievements?: string[]
}

export interface Company {
  id: string; name: string; industry: string; website: string; location: string; description: string
  sourceTypes: ('historical' | 'discovered' | 'partner')[]
  roles: string[]; skillIds: string[]; techs: string[]; years: string
  verification: 'verified' | 'pending' | 'unverified'; account: 'active' | 'inactive'
  contactName: string; email: string; phone: string; updated: string; source: string; hue: number
}

export interface Course {
  id: string; code: string; name: string; nameEn: string; desc: string; deptId: string; year: number; sem: number
  instructorId: string; status: 'open' | 'closed' | 'draft'; studentIds: string[]; skillIds: string[]; hue: number; image?: string
}

export type SubMethod = 'deployment' | 'github' | 'website' | 'file' | 'text'
export interface Assignment {
  id: string; courseId: string; title: string; desc: string; instructions: string; start: string; due: string
  max: number; type: string; mode: 'individual' | 'team'; methods: SubMethod[]; fileTypes: string[]
  skillCats: string[]; skillIds: string[]; criteria: { name: string; weight: number }[]
  status: 'draft' | 'published' | 'closed' | 'archived'; allowLate: boolean; visibility: 'course' | 'hidden'
}
export type SubStatus = 'not_submitted' | 'draft' | 'submitted' | 'returned' | 'graded' | 'late'
export interface Submission {
  id: string; assignmentId: string; studentId: string; status: SubStatus; notes: string
  githubUrl: string; deploymentId: string; externalUrl: string; text: string
  files: { name: string; size: number; type: string; dataUrl?: string }[]
  role: string; team: { userId: string; contribution: string }[]
  submittedAt?: string; late?: boolean; feedback?: string; score?: number
  criteriaScores?: Record<string, number>; gradedAt?: string
  skillChecks?: { skillId: string; verified: boolean }[]
  imported?: boolean; version: number
}

export interface LogLine { t: string; lvl: 'info' | 'warn' | 'error' | 'success'; msg: string }
export interface DepVersion { id: string; v: number; commit: string; msg: string; date: string; status: 'ready' | 'failed' | 'stopped'; duration: number; current?: boolean }
export type DepStatus = 'draft' | 'queued' | 'building' | 'ready' | 'failed' | 'stopped' | 'archived'
export interface Deployment {
  id: string; studentId: string; name: string; desc: string; framework: string; repo: string; branch: string
  status: DepStatus; subdomain: string; lastDeployAt: string; storageMB: number; visibility: 'private' | 'public'
  purpose: string; teamMode: 'individual' | 'team'; rootDir: string; buildCmd: string; outputDir: string; installCmd: string
  autoDeploy: boolean; env: { key: string; value: string }[]; versions: DepVersion[]; logs: LogLine[]
  team: string[]; projectId?: string; createdAt: string; hue: number; errorKind?: string
}

export type SourceKind = 'deployment' | 'assignment' | 'teams' | 'github' | 'external' | 'manual' | 'competition' | 'internship'
export interface Project {
  id: string; studentId: string; title: string; desc: string; categories: string[]; year: number; semester: number
  courseId?: string; start: string; end: string; status: 'completed' | 'in-progress'; type: 'individual' | 'team'
  github: string; website: string; deploymentId?: string; screenshot?: string; hue: number
  files: { name: string; size: number }[]; video: string; tech: string[]; skillIds: string[]; confirmedSkillIds: string[]
  role: string; contribution: string; team: string[]; award: string; visibility: Visibility
  source: SourceKind; showcase: boolean; archived: boolean; createdAt: string
  assignmentId?: string; submissionId?: string; evidenceNotes: string[]; showcaseOrder?: number
}

export interface Skill { id: string; name: string; aliases: string[]; cat: string; desc: string; active: boolean }
export interface SkillCat { id: string; name: string; nameEn: string }
export interface Evidence { id: string; type: EvType; projectId?: string; note: string; by?: string; date: string; confirmed: boolean }
export interface StudentSkill { id: string; studentId: string; skillId: string; evidences: Evidence[]; addedAt: string; contribution: string }
export interface VerifyRequest { id: string; studentId: string; skillId: string; projectId?: string; status: 'pending' | 'verified' | 'declined'; date: string; instructorId?: string; note?: string }

export interface Career {
  id: string; title: string; titleEn: string; cat: string; desc: string; required: string[]; recommended: string[]
  interestCats: string[]; jd: string; sources: string[]; status: 'active' | 'draft'; origin: 'seed' | 'research'; updated: string
}

export interface HistIntern {
  id: string; who: string; year: number; companyId: string; position: string; division: string; period: string
  supervisor: string; responsibilities: string; techs: string[]; report: string; source: string; notes: string
}
export interface Opportunity {
  id: string; companyId: string; title: string; kind: 'internship' | 'job'; employment: string; location: string
  arrangement: 'onsite' | 'hybrid' | 'remote'; desc: string; required: string[]; preferred: string[]; academic: string
  deadline: string; url: string; status: 'draft' | 'published' | 'archived'; source: 'partner' | 'demo' | 'researched'; created: string
}

export interface ResearchRequest { id: string; topic: string; type: string; industry: string; location: string; category: string; keywords: string; sourceType: string; max: number; date: string; count: number }
export interface ResearchResult {
  id: string; requestId: string; kind: 'career' | 'technology' | 'company' | 'internship' | 'jd' | 'skillreq'
  title: string; category: string; summary: string; skills: string[]; url: string; sourceType: string; date: string
  status: 'pending' | 'approved' | 'rejected' | 'revision'; added: string[]; note?: string
}

export interface Notification { id: string; userId: string; type: string; title: string; body: string; date: string; read: boolean; link?: string }
export interface ContactRequest { id: string; companyId: string; studentId: string; message: string; position: string; status: 'pending' | 'accepted' | 'declined'; date: string; shareContact: boolean }
export interface ImportRecord { id: string; type: string; filename: string; date: string; by: string; total: number; valid: number; dup: number; missing: number; unmatched: number; imported: number }
export interface AuditEntry { id: string; date: string; actor: string; action: string }
export interface Quota { maxProjects: number; maxActive: number; maxStorageMB: number; buildMinutes: number; concurrentBuilds: number; expiryDays: number; exceptions: { id: string; scope: string; note: string; projects: number }[] }
export interface InfraItem { key: string; th: string; status: 'unknown' | 'available' | 'integration' | 'na'; note: string }
export interface DomainCfg { base: string; wildcard: string; reserved: string[]; cert: 'simulated-valid' | 'simulated-pending' | 'simulated-expired' }
export interface ProjectInboxDismiss { studentId: string; key: string }

export interface DB {
  v: number
  session: { role: Role | null; userId: string; lang: Lang; theme: 'light' | 'dark'; collapsed: boolean; remember: boolean; motion?: 'full' | 'balanced' | 'reduced' }
  depts: Dept[]; users: User[]; companies: Company[]; courses: Course[]
  assignments: Assignment[]; submissions: Submission[]; deployments: Deployment[]; projects: Project[]
  skillCats: SkillCat[]; skills: Skill[]; studentSkills: StudentSkill[]; verifyRequests: VerifyRequest[]
  careers: Career[]; hist: HistIntern[]; opps: Opportunity[]
  research: ResearchResult[]; researchReqs: ResearchRequest[]
  notifications: Notification[]; contacts: ContactRequest[]
  saved: { candidates: { companyId: string; studentId: string }[]; opps: { studentId: string; oppId: string }[]; companies: { studentId: string; companyId: string }[] }
  imports: ImportRecord[]; audit: AuditEntry[]; quota: Quota; infra: InfraItem[]; domain: DomainCfg
  dismissedInbox: ProjectInboxDismiss[]; reports: { id: string; file: string; status: 'review' | 'confirmed'; data: Record<string, string>; date: string }[]
  flags: Record<string, boolean>; sysSettings: Record<string, string | number | boolean>
  nowRef: string
}
