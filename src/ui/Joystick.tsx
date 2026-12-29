import { useEffect, useRef, type PointerEvent } from 'react'
import { JOYSTICK } from '../config/game'
import { onInputReset, setStick, stickFromOffset } from '../input/input'

/** Chap pastki maydon. Barmoq qayerga tushsa, joystik o'sha yerda paydo bo'ladi. */
export function Joystick() {
  const zone = useRef<HTMLDivElement>(null)
  const base = useRef<HTMLDivElement>(null)
  const knob = useRef<HTMLDivElement>(null)
  const thumb = useRef<{ id: number; x: number; y: number } | null>(null)

  const release = () => {
    thumb.current = null
    setStick({ x: 0, y: 0 })
    base.current?.removeAttribute('style')
    knob.current?.removeAttribute('style')
    zone.current?.removeAttribute('data-active')
  }

  useEffect(() => onInputReset(release), [])

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    // Sichqoncha kamerani aylantiradi: hodisa LookArea'ga ko'tariladi.
    if (e.pointerType === 'mouse') return
    e.stopPropagation()
    if (thumb.current || !zone.current || !base.current) return
    zone.current.setPointerCapture(e.pointerId)
    thumb.current = { id: e.pointerId, x: e.clientX, y: e.clientY }
    const box = zone.current.getBoundingClientRect()
    base.current.style.left = `${e.clientX - box.left}px`
    base.current.style.top = `${e.clientY - box.top}px`
    zone.current.setAttribute('data-active', '')
  }

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const start = thumb.current
    if (start?.id !== e.pointerId) return
    e.stopPropagation()
    const dx = e.clientX - start.x
    const dy = e.clientY - start.y
    setStick(stickFromOffset(dx, dy))
    const limit = Math.min(1, JOYSTICK.radiusPx / Math.max(1, Math.hypot(dx, dy)))
    if (knob.current) knob.current.style.transform = `translate(${dx * limit}px, ${dy * limit}px)`
  }

  const onEnd = (e: PointerEvent<HTMLDivElement>) => {
    if (thumb.current?.id === e.pointerId) release()
  }

  return (
    <div
      ref={zone}
      className="joystick-zone"
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onEnd}
      onPointerCancel={onEnd}
      onLostPointerCapture={onEnd}
    >
      <div ref={base} className="joystick" aria-hidden="true">
        <div ref={knob} className="joystick-knob" />
      </div>
    </div>
  )
}
