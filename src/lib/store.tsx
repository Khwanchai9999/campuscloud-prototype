import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { DB, Lang, Notification, Role, User, Company } from './types'
import { buildSeed } from './seed'
import { clone, uid } from './util'

const KEY = 'campuscloud.v1'
export type ToastKind = 'success' | 'error' | 'info' | 'warn'
export interface ToastItem { id: string; kind: ToastKind; msg: string }

interface Ctx {
  db: DB
  update: (fn: (d: DB) => void) => void
  me: User | Company | undefined
  role: Role | null
  lang: Lang
  tr: (th: string, en: string) => string
  toast: (msg: string, kind?: ToastKind) => void
  toasts: ToastItem[]
  dismissToast: (id: string) => void
  notify: (userId: string, n: Omit<Notification, 'id' | 'userId' | 'date' | 'read'>) => void
  audit: (action: string) => void
  resetDemo: () => void
  login: (role: Role, userId: string, remember?: boolean) => void
  logout: () => void
  setRole: (role: Role) => void
}
const C = createContext<Ctx>(null as never)

const DEFAULT_USER: Record<Role, string> = { student: 's01', instructor: 'i01', company: 'c01', admin: 'a01' }

/** Fill in collections added by newer releases; existing values always win */
function migrate(d: DB): DB {
  const seed = buildSeed()
  const out = { ...seed, ...d, session: { ...seed.session, ...d.session } }
  return out
}

function load(): DB {
  let raw: string | null = null
  try {
    raw = localStorage.getItem(KEY)
    if (raw) {
      const d = JSON.parse(raw) as DB
      if (d && d.v === 1 && d.users) return d.session && d.quota && d.saved && d.flags ? d : migrate(d)
    }
  } catch { /* unreadable: handled below */ }
  // keep a copy of anything we cannot read before it gets overwritten by fresh demo data
  if (raw) try { localStorage.setItem(KEY + '.backup', raw) } catch { /* storage full */ }
  return buildSeed()
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<DB>(load)
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const saveT = useRef<number | undefined>(undefined)

  // debounced persistence; a write still pending when the page goes away is flushed (never a stale tab's old data)
  const pending = useRef<(() => void) | null>(null)
  useEffect(() => {
    window.clearTimeout(saveT.current)
    pending.current = () => { pending.current = null; try { localStorage.setItem(KEY, JSON.stringify(db)) } catch { /* quota: prototype continues in memory */ } }
    saveT.current = window.setTimeout(() => pending.current?.(), 150)
  }, [db])
  useEffect(() => {
    const flush = () => pending.current?.()
    window.addEventListener('pagehide', flush); return () => window.removeEventListener('pagehide', flush)
  }, [])
  useEffect(() => { document.documentElement.classList.toggle('dark', db.session.theme === 'dark'); document.documentElement.lang = db.session.lang; document.documentElement.dataset.motion = db.session.motion ?? 'balanced' }, [db.session.theme, db.session.lang, db.session.motion])

  const update = useCallback((fn: (d: DB) => void) => { setDb(prev => { const n = clone(prev); fn(n); return n }) }, [])
  const dismissToast = useCallback((id: string) => setToasts(t => t.filter(x => x.id !== id)), [])
  const toast = useCallback((msg: string, kind: ToastKind = 'success') => {
    const id = uid('t'); setToasts(t => [...t.slice(-3), { id, kind, msg }]); setTimeout(() => dismissToast(id), 4200)
  }, [dismissToast])
  const notify: Ctx['notify'] = useCallback((userId, n) => update(d => { d.notifications.unshift({ ...n, id: uid('n'), userId, date: new Date().toISOString(), read: false }) }), [update])
  const role = db.session.role
  const me = useMemo(() => (role === 'company' ? db.companies.find(c => c.id === db.session.userId) : db.users.find(u => u.id === db.session.userId)), [db.users, db.companies, db.session.userId, role])
  const audit = useCallback((action: string) => update(d => { d.audit.unshift({ id: uid('au'), date: new Date().toISOString(), actor: d.session.userId, action }) }), [update])
  const resetDemo = useCallback(() => {
    const s = db.session; const fresh = buildSeed(); fresh.session = { ...s }; setDb(fresh)
    try { localStorage.setItem(KEY, JSON.stringify(fresh)) } catch { /* */ }
  }, [db.session])
  const login = useCallback((r: Role, userId: string, remember = false) => update(d => { d.session.role = r; d.session.userId = userId || DEFAULT_USER[r]; d.session.remember = remember }), [update])
  const logout = useCallback(() => update(d => { d.session.role = null }), [update])
  const setRole = useCallback((r: Role) => update(d => { d.session.role = r; d.session.userId = DEFAULT_USER[r] }), [update])
  const lang = db.session.lang
  const tr = useCallback((th: string, en: string) => (lang === 'th' ? th : en), [lang])

  const value: Ctx = { db, update, me, role, lang, tr, toast, toasts, dismissToast, notify, audit, resetDemo, login, logout, setRole }
  return <C.Provider value={value}>{children}</C.Provider>
}
export const useApp = () => useContext(C)
export const useUser = () => useApp().me as User
export const useCompany = () => useApp().me as Company
