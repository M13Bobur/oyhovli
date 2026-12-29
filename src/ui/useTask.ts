import { useState } from 'react'
import { AppError, type ErrorKey } from '../net/api'

/** Tugma bosilganda serverga boradigan ish: takroriy bosishni to'sadi, xatoni matnga aylantiradi. */
export function useTask() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ErrorKey | null>(null)

  async function run(task: () => Promise<void>): Promise<void> {
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      await task()
    } catch (cause) {
      if (!(cause instanceof AppError)) console.error(cause)
      setError(cause instanceof AppError ? cause.key : 'unknown')
    } finally {
      setBusy(false)
    }
  }

  return { busy, error, run, clear: () => setError(null) }
}
