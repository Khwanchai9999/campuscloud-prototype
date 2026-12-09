import { useEffect, useRef } from 'react'
import type { LogLine } from '../lib/types'

const C: Record<LogLine['lvl'], string> = { info: 'text-slate-300', warn: 'text-amber-300', error: 'text-red-400', success: 'text-emerald-400' }
export function LogView({ logs, height = 'h-72', follow = true, highlight = '' }: { logs: LogLine[]; height?: string; follow?: boolean; highlight?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { if (follow && ref.current) ref.current.scrollTop = ref.current.scrollHeight }, [logs.length, follow])
  const hl = (s: string) => {
    if (!highlight) return s
    const i = s.toLowerCase().indexOf(highlight.toLowerCase()); if (i < 0) return s
    return <>{s.slice(0, i)}<mark className="rounded bg-yellow-300 px-0.5 text-black">{s.slice(i, i + highlight.length)}</mark>{s.slice(i + highlight.length)}</>
  }
  return (
    <div ref={ref} className={`terminal scrollbar-thin overflow-auto rounded-xl p-3 ${height}`} role="log" aria-live="polite" tabIndex={0} aria-label="Build logs">
      {logs.length === 0 ? <span className="text-slate-500">$ no logs yet…</span> : logs.map((l, i) => (
        <div key={i} className={C[l.lvl]}><span className="mr-2 select-none text-slate-500">{l.t}</span><span className="mr-2 select-none text-[10px] uppercase opacity-60">{l.lvl}</span>{hl(l.msg)}</div>
      ))}
    </div>
  )
}
