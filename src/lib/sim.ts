import type { Deployment, LogLine } from './types'

export const BUILD_STAGES = [
  'Waiting in queue', 'Preparing environment', 'Cloning repository', 'Installing dependencies', 'Building application',
  'Validating static output', 'Publishing demonstration artifact', 'Configuring simulated route', 'Completed',
]
export const BUILD_STAGES_TH = [
  'รอคิว', 'เตรียมสภาพแวดล้อม', 'โคลนรีโพซิทอรี', 'ติดตั้ง Dependencies', 'Build แอปพลิเคชัน',
  'ตรวจสอบ Static output', 'เผยแพร่ Artifact (สาธิต)', 'ตั้งค่า Route จำลอง', 'เสร็จสิ้น',
]

export const ERROR_INFO: Record<string, { title: string; cause: string; fix: string; line: string }> = {
  'missing-script': { title: 'ไม่พบสคริปต์ build', cause: 'ไฟล์ package.json ไม่มี "scripts.build" หรือคำสั่ง Build ที่ตั้งไว้ไม่ตรงกับโปรเจกต์', fix: 'เปิดแท็บ Settings แล้วตรวจสอบ Build command (เช่น npm run build) หรือเพิ่มสคริปต์ build ใน package.json แล้ว Redeploy', line: 'npm ERR! Missing script: "build"' },
  'out-dir': { title: 'ไม่พบโฟลเดอร์ผลลัพธ์', cause: 'Build สำเร็จแต่ไม่พบ Output directory ที่ระบุ จึงไม่มีไฟล์ให้เผยแพร่', fix: 'ตรวจสอบ Output directory ให้ตรงกับเฟรมเวิร์ก (Vite = dist, Next.js export = out)', line: 'Error: Output directory "build" not found after build' },
  dependency: { title: 'ติดตั้ง Dependencies ไม่สำเร็จ', cause: 'แพ็กเกจบางตัวหาเวอร์ชันที่ต้องการไม่พบหรือขัดแย้งกัน', fix: 'ลองลบ package-lock.json แล้วติดตั้งใหม่บนเครื่อง ตรวจเวอร์ชัน Node แล้ว Push ขึ้น GitHub อีกครั้ง', line: 'npm ERR! ERESOLVE unable to resolve dependency tree' },
  'static-only': { title: 'โปรเจกต์นี้ไม่ใช่ Static Website', cause: 'พบโค้ดฝั่งเซิร์ฟเวอร์ ซึ่ง CampusCloud เวอร์ชันนี้ยังไม่รองรับ (Backend hosting เป็นขอบเขตอนาคต)', fix: 'ใช้ Static export ของเฟรมเวิร์ก หรือแยกส่วน Backend ไว้ที่อื่น', line: 'Error: server runtime detected — only static output is supported' },
  simulated: { title: 'ความล้มเหลวที่จำลองขึ้น', cause: 'คุณเลือกจำลองการ Deploy ที่ล้มเหลวเพื่อฝึกอ่าน Log', fix: 'กด Retry เพื่อจำลองการ Deploy ใหม่', line: 'Error: simulated build failure (demonstration)' },
}

const pad = (n: number) => String(n).padStart(2, '0')
export const stamp = (sec: number) => `[${pad(Math.floor(sec / 60))}:${pad(Math.floor(sec % 60))}]`

export function genLogs(dep: Pick<Deployment, 'repo' | 'branch' | 'buildCmd' | 'installCmd' | 'outputDir' | 'subdomain' | 'framework'>, ok: boolean, errorKind?: string): LogLine[] {
  let t = 0
  const L: LogLine[] = []
  const add = (lvl: LogLine['lvl'], msg: string, dt = 1) => { t += dt; L.push({ t: stamp(t), lvl, msg }) }
  add('info', '[demo] จำลองกระบวนการ Build — ไม่ได้ดำเนินการจริง', 0)
  add('info', 'Waiting in queue… position 1')
  add('info', 'Preparing environment (simulated container: node:20-alpine)')
  add('info', `Cloning github.com/${dep.repo} (branch: ${dep.branch}) — mock`)
  add('success', 'Clone completed — 148 objects')
  if (dep.installCmd) {
    add('info', `$ ${dep.installCmd}`)
    if (!ok && errorKind === 'dependency') { add('error', ERROR_INFO.dependency.line); add('error', 'Build failed during install step'); return L }
    add('info', 'added 312 packages, audited 313 packages in 14s', 6)
    add('warn', '2 packages are looking for funding', 0)
  }
  if (dep.buildCmd) {
    add('info', `$ ${dep.buildCmd}`)
    if (!ok && errorKind === 'missing-script') { add('error', ERROR_INFO['missing-script'].line); add('error', 'Build failed — exit code 1'); return L }
    if (!ok && errorKind === 'simulated') { add('error', ERROR_INFO.simulated.line); add('error', 'Build failed — exit code 1'); return L }
    add('info', '> vite build', 1)
    add('info', 'transforming… 128 modules transformed.', 5)
    add('info', `dist/index.html   0.46 kB │ gzip: 0.30 kB`, 1)
    add('info', 'dist/assets/index.js 164.20 kB │ gzip: 52.80 kB', 0)
    add('success', 'built in 4.12s', 1)
  }
  add('info', `Validating static output in "${dep.outputDir}"`)
  if (!ok && (errorKind === 'out-dir' || errorKind === 'static-only')) { add('error', ERROR_INFO[errorKind].line); add('error', 'Validation failed'); return L }
  if (!ok) { add('error', ERROR_INFO.simulated.line); return L }
  add('success', 'Static output valid — index.html found')
  add('info', 'Publishing demonstration artifact (local preview only)', 2)
  add('info', `Configuring simulated route → ${dep.subdomain}.apps.it.example.edu (ตัวอย่างโดเมน)`)
  add('success', 'Completed — พร้อมดูตัวอย่างในโหมดสาธิต (ไม่มีการเผยแพร่จริง)')
  return L
}
