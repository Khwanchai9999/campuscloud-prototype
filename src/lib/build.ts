import type { DB, Deployment, LogLine } from './types'
import { genLogs, stamp } from './sim'
import { hash, uid } from './util'

type Update = (fn: (d: DB) => void) => void
const timers = new Map<string, number>()
const hex = () => Array.from({ length: 7 }, () => '0123456789abcdef'[Math.floor(Math.random() * 16)]).join('')

export const isBuilding = (id: string) => timers.has(id)

export interface BuildOpts {
  update: Update
  depId: string
  getDep: () => Deployment | undefined
  fail?: boolean
  errorKind?: string
  speed?: number
  onStage?: (stage: number, logs: LogLine[]) => void
  onDone?: (ok: boolean) => void
}

/** Simulated build pipeline: updates local state only. No real build, DNS or hosting happens. */
export function simulateBuild(o: BuildOpts) {
  const dep = o.getDep(); if (!dep) return
  if (timers.has(o.depId)) window.clearTimeout(timers.get(o.depId))
  const ok = !o.fail
  const kind = o.fail ? o.errorKind ?? 'simulated' : undefined
  const all = genLogs(dep, ok, kind)
  const failStage = !ok ? (kind === 'dependency' ? 3 : kind === 'out-dir' || kind === 'static-only' ? 5 : 4) : 9
  const total = 9
  let stage = 0
  const speed = o.speed ?? 1
  const logsUntil = (s: number) => (s >= total - 1 || (!ok && s >= failStage) ? all : all.slice(0, Math.max(1, Math.ceil((all.length * (s + 1)) / total))))
  o.update(d => { const x = d.deployments.find(y => y.id === o.depId); if (x) { x.status = 'queued'; x.logs = [{ t: stamp(0), lvl: 'info', msg: 'Waiting in queue…' }] } })
  o.onStage?.(0, [])
  const tick = () => {
    stage++
    if (!ok && stage > failStage) {
      timers.delete(o.depId)
      o.update(d => {
        const x = d.deployments.find(y => y.id === o.depId); if (!x) return
        x.status = 'failed'; x.logs = all; x.errorKind = kind
        const v = Math.max(0, ...x.versions.map(z => z.v)) + 1
        x.versions.forEach(z => (z.current = false))
        x.versions.unshift({ id: `${x.id}-v${v}`, v, commit: hex(), msg: 'Retry deployment (simulated)', date: new Date().toISOString(), status: 'failed', duration: 20 + Math.floor(Math.random() * 30) })
        d.notifications.unshift({ id: uid('n'), userId: x.studentId, type: 'deploy', title: 'Deployment ล้มเหลว', body: `${x.name} build ล้มเหลว (จำลอง) — ดูบันทึก Log`, date: new Date().toISOString(), read: false, link: `/app/deployments/${x.id}` })
      })
      o.onStage?.(failStage, all); o.onDone?.(false); return
    }
    if (stage >= total - 1 && ok) {
      timers.delete(o.depId)
      o.update(d => {
        const x = d.deployments.find(y => y.id === o.depId); if (!x) return
        x.status = 'ready'; x.logs = all; x.lastDeployAt = new Date().toISOString(); x.errorKind = undefined
        if (!x.storageMB) x.storageMB = 80 + (hash(x.name) % 300)
        const v = Math.max(0, ...x.versions.map(z => z.v)) + 1
        x.versions.forEach(z => (z.current = false))
        x.versions.unshift({ id: `${x.id}-v${v}`, v, commit: hex(), msg: v === 1 ? 'Initial deployment' : 'Redeploy (simulated)', date: new Date().toISOString(), status: 'ready', duration: 30 + Math.floor(Math.random() * 50), current: true })
        d.notifications.unshift({ id: uid('n'), userId: x.studentId, type: 'deploy', title: 'Deployment สำเร็จ', body: `${x.name} พร้อมดูตัวอย่างในโหมดสาธิต`, date: new Date().toISOString(), read: false, link: `/app/deployments/${x.id}` })
      })
      o.onStage?.(total - 1, all); o.onDone?.(true); return
    }
    const logs = logsUntil(stage)
    o.update(d => { const x = d.deployments.find(y => y.id === o.depId); if (x) { x.status = stage === 0 ? 'queued' : 'building'; x.logs = logs } })
    o.onStage?.(stage, logs)
    timers.set(o.depId, window.setTimeout(tick, (650 + Math.random() * 500) / speed))
  }
  timers.set(o.depId, window.setTimeout(tick, 700 / speed))
  return { cancel: () => cancelBuild(o) }
}

export function cancelBuild(o: Pick<BuildOpts, 'update' | 'depId'>, toStatus: Deployment['status'] = 'stopped') {
  if (timers.has(o.depId)) { window.clearTimeout(timers.get(o.depId)); timers.delete(o.depId) }
  o.update(d => { const x = d.deployments.find(y => y.id === o.depId); if (x && ['queued', 'building'].includes(x.status)) { x.status = toStatus; x.logs.push({ t: stamp(99), lvl: 'warn', msg: 'Build cancelled by user (simulated)' }) } })
}
