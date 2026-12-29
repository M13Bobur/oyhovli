import { useEffect, useState } from 'react'
import { isUnread, useLetters } from '../stores/letters'
import { SENSITIVITY, useSettings } from '../stores/settings'
import { uz } from '../texts/uz'
import { AccountDialog } from './AccountDialog'
import { Dialog } from './Dialog'
import { ExpandIcon, MailIcon, SettingsIcon, ShrinkIcon } from './icons'
import { LettersDialog } from './LettersDialog'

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

/** Bosh ekrandagi ikonkadan ochilgan: brauzer paneli allaqachon yo'q. */
const installed = () =>
  matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true

/** iPhone brauzerlarida to'liq ekran yo'q: tugma o'rniga bosh ekranga qo'shish yo'li ko'rsatiladi. */
function HomeScreenGuide({ onClose }: { onClose: () => void }) {
  return (
    <Dialog title={uz.screen.fullscreen} closeButton onClose={onClose}>
      <p>{uz.screen.guide.why}</p>
      <ol className="steps">
        {uz.screen.guide.steps.map((step) => <li key={step}>{step}</li>)}
      </ol>
    </Dialog>
  )
}

function FullscreenButton({ onGuide }: { onGuide: () => void }) {
  const [full, setFull] = useState(false)
  useEffect(() => {
    const update = () => setFull(document.fullscreenElement !== null)
    document.addEventListener('fullscreenchange', update)
    return () => document.removeEventListener('fullscreenchange', update)
  }, [])
  if (!document.fullscreenEnabled && installed()) return null
  return (
    <button type="button" aria-label={full ? uz.screen.exitFullscreen : uz.screen.fullscreen} onClick={document.fullscreenEnabled ? toggleFullscreen : onGuide}>
      {full ? <ShrinkIcon /> : <ExpandIcon />}
    </button>
  )
}

export function TopButtons() {
  const [open, setOpen] = useState(false)
  const [letters, setLetters] = useState(false)
  const unread = useLetters((s) => s.letters.filter(isUnread).length)
  const [account, setAccount] = useState(false)
  const [guide, setGuide] = useState(false)
  const { sensitivity, setSensitivity } = useSettings()
  return (
    <>
      <div className="top-buttons">
        <div className="row">
          <button
            type="button"
            className="mail"
            aria-label={unread > 0 ? uz.letters.unread(unread) : uz.letters.title}
            onClick={() => setLetters(true)}
          >
            <MailIcon />
            {unread > 0 && <span className="badge" aria-hidden="true">{unread}</span>}
          </button>
          <button type="button" aria-label={uz.settings.title} aria-expanded={open} onClick={() => setOpen(!open)}>
            <SettingsIcon />
          </button>
          <FullscreenButton onGuide={() => setGuide(true)} />
        </div>
        {open && (
          <button type="button" className="wide" onClick={() => setAccount(true)}>{uz.account.title}</button>
        )}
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
      {/* Oynalar tugmalar qatoridan tashqarida: uning uslublari ularga tegmasin. */}
      {letters && <LettersDialog onClose={() => setLetters(false)} />}
      {guide && <HomeScreenGuide onClose={() => setGuide(false)} />}
      {account && <AccountDialog onClose={() => setAccount(false)} />}
    </>
  )
}
