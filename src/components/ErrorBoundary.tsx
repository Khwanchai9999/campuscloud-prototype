import { Component, type ReactNode } from 'react'
import { ErrorState } from './ui'

/** Catches render and lazy-chunk errors so a failed page never leaves a blank screen */
export class ErrorBoundary extends Component<{ children: ReactNode; resetKey?: string }, { error: boolean }> {
  state = { error: false }
  static getDerivedStateFromError() { return { error: true } }
  componentDidUpdate(prev: { resetKey?: string }) { if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: false }) }
  render() {
    if (!this.state.error) return this.props.children
    return <div className="mx-auto max-w-lg p-6"><ErrorState title="โหลดหน้านี้ไม่สำเร็จ / This page failed to load" desc="ข้อมูลของคุณยังอยู่ในเบราว์เซอร์ / Your data is still saved in this browser." onRetry={() => window.location.reload()} /></div>
  }
}
