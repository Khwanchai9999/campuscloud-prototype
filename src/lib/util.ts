export const uid = (p = 'id') => `${p}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`
export const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms))
export const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x))
export const unique = <T,>(a: T[]) => Array.from(new Set(a))
export const iso = (d: Date | number = new Date()) => new Date(d).toISOString()
export const daysFrom = (n: number, base = Date.now()) => new Date(base + n * 86400000).toISOString()
export const fmtDate = (s?: string, lang: 'th' | 'en' = 'th') => {
  if (!s) return '—'
  const d = new Date(s)
  if (isNaN(+d)) return s
  return d.toLocaleDateString(lang === 'th' ? 'th-TH' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}
export const fmtDateTime = (s?: string, lang: 'th' | 'en' = 'th') => {
  if (!s) return '—'
  const d = new Date(s)
  return d.toLocaleString(lang === 'th' ? 'th-TH' : 'en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}
export const relTime = (s: string, lang: 'th' | 'en' = 'th') => {
  const diff = (Date.now() - +new Date(s)) / 1000
  const f = (n: number, th: string, en: string) => (lang === 'th' ? `${n} ${th}ที่แล้ว` : `${n} ${en}${n > 1 ? 's' : ''} ago`)
  if (diff < 60) return lang === 'th' ? 'เมื่อสักครู่' : 'just now'
  if (diff < 3600) return f(Math.floor(diff / 60), 'นาที', 'min')
  if (diff < 86400) return f(Math.floor(diff / 3600), 'ชั่วโมง', 'hour')
  if (diff < 86400 * 30) return f(Math.floor(diff / 86400), 'วัน', 'day')
  return fmtDate(s, lang)
}
export const daysLeft = (s: string) => Math.ceil((+new Date(s) - Date.now()) / 86400000)
export const toInputDate = (s?: string) => (s ? new Date(s).toISOString().slice(0, 10) : '')
export const fromInputDate = (s: string) => (s ? new Date(s + 'T23:59:00').toISOString() : '')
export const fmtSize = (mb: number) => (mb >= 1024 ? `${(mb / 1024).toFixed(1)} GB` : `${Math.round(mb)} MB`)
export const fmtBytes = (b: number) => (b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : b > 1024 ? `${Math.round(b / 1024)} KB` : `${b} B`)

export const isUrl = (s: string) => { try { const u = new URL(s); return u.protocol === 'http:' || u.protocol === 'https:' } catch { return false } }
export const isGithubUrl = (s: string) => /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/?$/.test(s)
export const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)
export const validSubdomain = (s: string) => /^[a-z0-9]([a-z0-9-]{1,28}[a-z0-9])$/.test(s)

export function download(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob(['﻿' + content], { type: mime })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob); a.download = filename
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
export const toCSV = (rows: (string | number | boolean | undefined | null)[][]) =>
  rows.map(r => r.map(c => { const s = String(c ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s }).join(',')).join('\n')

export function parseCSV(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = []; let cur = ''; let q = false
  const t = text.replace(/^﻿/, '')
  for (let i = 0; i < t.length; i++) {
    const c = t[i]
    if (q) {
      if (c === '"') { if (t[i + 1] === '"') { cur += '"'; i++ } else q = false } else cur += c
    } else if (c === '"') q = true
    else if (c === ',') { row.push(cur); cur = '' }
    else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(cur); cur = ''; if (row.some(x => x.trim() !== '')) rows.push(row); row = [] }
    else cur += c
  }
  row.push(cur); if (row.some(x => x.trim() !== '')) rows.push(row)
  return rows
}

export const cx = (...a: (string | false | undefined | null)[]) => a.filter(Boolean).join(' ')
export const initials = (name: string) => name.replace(/^(อ\.|ดร\.|ผศ\.|รศ\.|นาย|นางสาว|น\.ส\.|นาง)+/g, '').trim().slice(0, 1).toUpperCase()
export const hash = (s: string) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h) }
export const copyText = async (s: string) => { try { await navigator.clipboard.writeText(s); return true } catch { return false } }
