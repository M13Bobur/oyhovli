import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react'
import { addLook, addZoom, onInputReset, setLookActive } from '../input/input'

interface Finger {
  x: number
  y: number
}

const spread = (fingers: Map<number, Finger>): number => {
  const [a, b] = [...fingers.values()]
  return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0
}

/** Ekranning o'ng yarmi: bitta barmoq aylantiradi, ikkitasi zoom qiladi. Sichqoncha butun ekranda ishlaydi. */
export function LookArea({ children }: { children: ReactNode }) {
  const area = useRef<HTMLDivElement>(null)
  const fingers = useRef(new Map<number, Finger>())

  useEffect(() => onInputReset(() => fingers.current.clear()), [])

  useEffect(() => {
    const element = area.current
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      addZoom(Math.exp(Math.max(-100, Math.min(100, e.deltaY)) * 0.0015))
    }
    element?.addEventListener('wheel', onWheel, { passive: false })
    return () => element?.removeEventListener('wheel', onWheel)
  }, [])

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' && e.clientX < window.innerWidth / 2) return
    if (fingers.current.size >= 2) return
    e.currentTarget.setPointerCapture(e.pointerId)
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    setLookActive(true)
  }

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const finger = fingers.current.get(e.pointerId)
    if (!finger) return
    const before = spread(fingers.current)
    const dx = e.clientX - finger.x
    const dy = e.clientY - finger.y
    finger.x = e.clientX
    finger.y = e.clientY
    if (fingers.current.size === 1) addLook(dx, dy)
    else if (before > 20) addZoom(before / Math.max(20, spread(fingers.current)))
  }

  const onEnd = (e: PointerEvent<HTMLDivElement>) => {
    fingers.current.delete(e.pointerId)
    setLookActive(fingers.current.size > 0)
  }

  return (
    <div
      ref={area}
      className="look-area"
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onEnd}
      onPointerCancel={onEnd}
      onLostPointerCapture={onEnd}
    >
      {children}
    </div>
  )
}
