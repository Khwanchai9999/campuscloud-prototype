import { Suspense, lazy, useState } from 'react'
import { Bot, Sparkles } from 'lucide-react'
import { useApp } from '../lib/store'
const CareerAssistant = lazy(() => import('../pages/student/CareerAssistant').then(m => ({ default: m.CareerAssistant })))

/** Floating AI Career Coach (simulated, deterministic, local data only) */
export function FloatingCoach() {
  const { tr } = useApp(); const [open, setOpen] = useState(false)
  return (
    <>
      <button onClick={() => setOpen(true)} aria-label={tr('เปิดผู้ช่วยแนะแนว (จำลอง)', 'Open career coach (simulated)')} className="group fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full bg-gradient-to-r from-brand via-violet2 to-pinky p-1 pr-4 text-sm font-medium text-white shadow-glow transition hover:scale-105 print:hidden">
        <span className="relative flex h-11 w-11 items-center justify-center rounded-full bg-white/20 backdrop-blur"><Bot size={22} className="animate-floaty" /><Sparkles size={11} className="absolute -right-0.5 -top-0.5 text-cyan-200" /></span>
        <span className="hidden sm:block">{tr('AI Coach', 'AI Coach')}<span className="ml-1 rounded bg-white/25 px-1 text-[9px] uppercase">sim</span></span>
      </button>
      {open && <Suspense fallback={null}><CareerAssistant onClose={() => setOpen(false)} /></Suspense>}
    </>
  )
}
