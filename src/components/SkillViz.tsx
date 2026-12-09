import { useMemo, useState } from 'react'
import { useApp } from '../lib/store'
import type { Level } from '../lib/types'

export interface GalaxySkill { id: string; name: string; cat: string; level: Level; evidence: number }
const R: Record<Level, number> = { insufficient: 4, beginner: 6, applied: 8.5, advanced: 11 }
const HUES = [215, 265, 175, 330, 35, 145, 195, 295]

/** SVG "Skill Galaxy": categories orbit the center; node size = evidence-based level (not a score) */
export function SkillGalaxy({ skills, onPick }: { skills: GalaxySkill[]; onPick?: (id: string) => void }) {
  const { tr } = useApp(); const [hover, setHover] = useState<GalaxySkill | null>(null)
  const cats = useMemo(() => Array.from(new Set(skills.map(s => s.cat))), [skills])
  const nodes = useMemo(() => skills.map(s => {
    const ci = cats.indexOf(s.cat); const inCat = skills.filter(x => x.cat === s.cat); const idx = inCat.indexOf(s)
    const sector = (Math.PI * 2) / cats.length; const per = Math.max(1, Math.ceil(inCat.length / 3))
    const ring = 52 + (idx % 3) * 42 + (ci % 2) * 12
    const a = ci * sector + sector * 0.12 + ((Math.floor(idx / 3) + 0.5) / per) * sector * 0.76
    return { s, x: 200 + Math.cos(a) * ring, y: 170 + Math.sin(a) * ring * 0.82, hue: HUES[ci % HUES.length] }
  }), [skills, cats])
  return (
    <div className="relative">
      <svg viewBox="0 0 400 340" className="mx-auto max-h-[420px] w-full rounded-2xl bg-gradient-to-br from-[#0B1026] via-[#16124A] to-[#2A1260]" role="img" aria-label={tr('แผนที่ทักษะ Skill Galaxy', 'Skill Galaxy map')}>
        {[70, 118, 166].map(r => <ellipse key={r} cx="200" cy="170" rx={r} ry={r * .82} fill="none" stroke="#fff" strokeOpacity=".12" strokeDasharray="3 5" />)}
        <circle cx="200" cy="170" r="16" fill="#7C3AED" fillOpacity=".5" /><circle cx="200" cy="170" r="8" fill="#22D3EE" />
        {nodes.map(n => <line key={'l' + n.s.id} x1="200" y1="170" x2={n.x} y2={n.y} stroke={`hsl(${n.hue} 80% 65%)`} strokeOpacity={n.s.evidence ? .25 : .08} />)}
        {nodes.map(n => (
          <g key={n.s.id} tabIndex={0} role="button" aria-label={`${n.s.name}: ${n.s.level}`} className="cursor-pointer outline-none" onMouseEnter={() => setHover(n.s)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(n.s)} onBlur={() => setHover(null)} onClick={() => onPick?.(n.s.id)} onKeyDown={e => e.key === 'Enter' && onPick?.(n.s.id)}>
            <circle pointerEvents="none" cx={n.x} cy={n.y} r={R[n.s.level] + 5} fill={`hsl(${n.hue} 90% 60%)`} fillOpacity={n.s.evidence ? .22 : .06} />
            <circle cx={n.x} cy={n.y} r={R[n.s.level]} fill={n.s.evidence ? `hsl(${n.hue} 85% 62%)` : 'none'} stroke={`hsl(${n.hue} 85% 70%)`} strokeWidth="1.5" strokeDasharray={n.s.evidence ? undefined : '2 2'} />
            {R[n.s.level] >= 8 && <text x={n.x} y={n.y + R[n.s.level] + 10} textAnchor="middle" fontSize="8" fill="#fff" fillOpacity=".85">{n.s.name}</text>}
          </g>))}
      </svg>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
        <span>{tr('ขนาด = ระดับตามหลักฐาน', 'Size = evidence-based level')}</span><span>{tr('เส้นประ = ยังไม่มีหลักฐาน (ไม่ได้แปลว่าไม่มีความสามารถ)', 'Dashed = no evidence yet (not the same as no ability)')}</span>
        <span className="ml-auto min-h-[1rem] font-medium text-slate-700 dark:text-slate-200" aria-live="polite">{hover ? `${hover.name} · ${hover.level} · ${hover.evidence} ${tr('หลักฐาน', 'evidence')}` : ''}</span>
      </div>
    </div>
  )
}

/** Animated radar of evidence-backed counts per category */
export function SkillRadar({ data }: { data: { label: string; value: number }[] }) {
  const n = data.length; if (n < 3) return null
  const mx = Math.max(1, ...data.map(d => d.value)); const cx = 130, cy = 120, r = 80
  const pt = (i: number, k: number) => [cx + Math.cos((i / n) * Math.PI * 2 - Math.PI / 2) * r * k, cy + Math.sin((i / n) * Math.PI * 2 - Math.PI / 2) * r * k]
  const poly = data.map((d, i) => pt(i, d.value / mx).join(',')).join(' ')
  return (
    <svg viewBox="0 0 260 240" className="w-full max-w-xs" role="img" aria-label="Skill radar">
      {[.33, .66, 1].map(k => <polygon key={k} points={data.map((_, i) => pt(i, k).join(',')).join(' ')} fill="none" stroke="currentColor" strokeOpacity=".15" />)}
      {data.map((d, i) => { const [x, y] = pt(i, 1.2); return <text key={d.label} x={x} y={y} fontSize="8.5" textAnchor="middle" fill="currentColor" fillOpacity=".75">{d.label.slice(0, 14)}</text> })}
      <polygon points={poly} fill="#7C3AED" fillOpacity=".3" stroke="#7C3AED" strokeWidth="2" style={{ transformOrigin: '130px 120px', animation: 'pop .6s ease-out' }} />
      {data.map((d, i) => { const [x, y] = pt(i, d.value / mx); return <circle key={i} cx={x} cy={y} r="3" fill="#22D3EE" /> })}
    </svg>
  )
}
