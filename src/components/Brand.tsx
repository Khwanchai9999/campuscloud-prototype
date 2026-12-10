/* Brand mark and role labels: shared by the public pages without pulling in the app shell */
import { useId } from 'react'
import { cx } from '../lib/util'
import type { Role } from '../lib/types'

export function Logo({ light, size = 32 }: { light?: boolean; size?: number }) {
  const grad = useId() // unique: a gradient inside a display:none copy would leave the others unfilled
  return (
    <span className="inline-flex items-center gap-2">
      <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden><defs><linearGradient id={grad} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2563EB" /><stop offset="1" stopColor="#7C3AED" /></linearGradient></defs><rect width="32" height="32" rx="8" fill={`url(#${grad})`} /><path d="M10 21a4 4 0 0 1 .6-7.95A5.5 5.5 0 0 1 21 12.5a4.25 4.25 0 0 1 .5 8.5H10z" fill="#fff" /><path d="M13 17.5l2.2 2.2 4-4.2" stroke="#7C3AED" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
      <span className={cx('text-lg font-bold tracking-tight', light ? 'text-white' : 'text-navy dark:text-white')}>Campus<span className="text-brand">Cloud</span></span>
    </span>
  )
}

export const ROLE_LABEL: Record<Role, [string, string]> = { student: ['นักศึกษา', 'Student'], instructor: ['อาจารย์', 'Instructor'], company: ['บริษัท', 'Company'], admin: ['ผู้ดูแลระบบ', 'Administrator'] }
