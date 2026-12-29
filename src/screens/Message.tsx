import { Component, type ReactNode } from 'react'
import { uz } from '../texts/uz'

export function Message({ text, action, onAction }: { text: string; action?: string; onAction?: () => void }) {
  return (
    <div className="page">
      <div className="card" role="status">
        <h1>{uz.appName}</h1>
        <p>{text}</p>
        {action && <button type="button" className="main" onClick={onAction}>{action}</button>}
      </div>
    </div>
  )
}

/** Sahna fayli yuklanmasa (internet uzilsa), oq ekran o'rniga xabar chiqadi. */
export class LoadBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  override render() {
    if (!this.state.failed) return this.props.children
    return <Message text={uz.problems.crashed} action={uz.problems.reload} onAction={() => location.reload()} />
  }
}
