import { Suspense, lazy, useState } from 'react'
import { createPortal } from 'react-dom'
import { Bot, Sparkles } from 'lucide-react'
import { useApp } from '../lib/store'
const CareerAssistant = lazy(() => import('../pages/student/CareerAssistant').then(m => ({ default: m.CareerAssistant })))

/** AI Career Coach (simulated, deterministic, local data only).
 *  Render inside the top bar: below lg it is an icon there, so it never covers page content; from lg up it floats. */
export function FloatingCoach() {
  const { tr } = useApp(); const [open, setOpen] = useState(false)
  const label = tr('เปิดผู้ช่วยแนะแนว (จำลอง)', 'Open career coach (simulated)')
  return (
    <>
      <button onClick={() => setOpen(true)} aria-label={label} className="btn-ghost !p-2 text-brand lg:hidden"><Bot size={18} /></button>
      {/* portal: the top bar's backdrop-filter would otherwise trap position:fixed inside it */}
      {createPortal(<>
        <button onClick={() => setOpen(true)} aria-label={label} className="group fixed bottom-5 right-5 z-40 hidden items-center gap-2 rounded-full bg-gradient-to-r from-brand via-violet2 to-pinky p-1 pr-4 text-sm font-medium text-white shadow-glow transition hover:scale-105 lg:flex print:!hidden">
          <span className="relative flex h-11 w-11 items-center justify-center rounded-full bg-white/20 backdrop-blur"><Bot size={22} className="animate-floaty" /><Sparkles size={11} className="absolute -right-0.5 -top-0.5 text-cyan-200" /></span>
          <span>AI Coach<span className="ml-1 rounded bg-white/25 px-1 text-[9px] uppercase">sim</span></span>
        </button>
        {open && <Suspense fallback={null}><CareerAssistant onClose={() => setOpen(false)} /></Suspense>}
      </>, document.body)}
    </>
  )
}
