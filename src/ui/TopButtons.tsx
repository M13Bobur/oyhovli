import { useEffect, useState } from 'react'
import { SENSITIVITY, useSettings } from '../stores/settings'
import { uz } from '../texts/uz'
import { AccountDialog } from './AccountDialog'
import { ExpandIcon, SettingsIcon, ShrinkIcon } from './icons'

/** TypeScript turlarida `lock` yo'q; faqat ayrim brauzerlar qo'llaydi. */
type LockableOrientation = ScreenOrientation & { lock?: (orientation: 'landscape') => Promise<void> }

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen()
      return
    }
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' })
    await (screen.orientation as LockableOrientation).lock?.('landscape')
  } catch {
    // Brauzer rad etsa, o'yin oddiy oynada davom etadi.
  }
}

function FullscreenButton() {
  const [full, setFull] = useState(false)
  useEffect(() => {
    const update = () => setFull(document.fullscreenElement !== null)
    document.addEventListener('fullscreenchange', update)
    return () => document.removeEventListener('fullscreenchange', update)
  }, [])
  // iPhone Safari qo'llamasligi mumkin: ishlamaydigan tugma ko'rsatilmaydi.
  if (!document.fullscreenEnabled) return null
  return (
    <button type="button" aria-label={full ? uz.screen.exitFullscreen : uz.screen.fullscreen} onClick={toggleFullscreen}>
      {full ? <ShrinkIcon /> : <ExpandIcon />}
    </button>
  )
}

export function TopButtons() {
  const [open, setOpen] = useState(false)
  const [account, setAccount] = useState(false)
  const { sensitivity, setSensitivity } = useSettings()
  return (
    <div className="top-buttons">
      <div className="row">
        <button type="button" aria-label={uz.settings.title} aria-expanded={open} onClick={() => setOpen(!open)}>
          <SettingsIcon />
        </button>
        <FullscreenButton />
      </div>
      {open && (
        <button type="button" className="wide" onClick={() => setAccount(true)}>{uz.account.title}</button>
      )}
      {account && <AccountDialog onClose={() => setAccount(false)} />}
      {open && (
        <label className="slider">
          {uz.settings.sensitivity}
          <input
            type="range"
            min={SENSITIVITY.min}
            max={SENSITIVITY.max}
            step={SENSITIVITY.step}
            value={sensitivity}
            onChange={(e) => setSensitivity(e.target.valueAsNumber)}
          />
          <span>{sensitivity.toFixed(1)}</span>
        </label>
      )}
    </div>
  )
}
