import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { advance, useThree } from '@react-three/fiber'
import { PACE, QUALITY } from '../config/game'
import { createPacer, drawn } from '../game/pace'
import { inputBusy } from '../input/input'
import { partnerPose } from '../stores/partner'
import { motion } from '../stores/player'

/**
 * Sahnani o'zi yurgizadi (`frameloop="never"`): harakat yo'q paytda kam kadr chiziladi.
 * To'liq tezlikdagi oynalarda FPS ni o'lchab, tiniqlik sozlagichiga beradi.
 */
export function FrameLoop({ sample }: { sample: (fps: number) => void }) {
  const get = useThree((s) => s.get)
  const size = useThree((s) => s.size)
  const dpr = useThree((s) => s.viewport.dpr)
  const [pacer] = useState(createPacer)
  const report = useRef(sample)
  useLayoutEffect(() => {
    report.current = sample
  }, [sample])
  useLayoutEffect(() => pacer.wake(), [pacer, size, dpr])

  useEffect(() => {
    let before: number[] = []
    let moving = true
    let drawnAt = 0
    let since = 0
    let frames = 0
    const watch = () => {
      const { position: p, rotation: r } = get().camera
      const { x, y, z, visible } = partnerPose
      return [p.x, p.y, p.z, r.x, r.y, motion.x, motion.y, motion.z, motion.heading, ...(visible ? [x, y, z] : [0, 0, 0])]
    }
    let request = requestAnimationFrame(function frame(now) {
      request = requestAnimationFrame(frame)
      const covered = document.querySelector('dialog[open]') !== null
      if (!pacer.due(now, moving || inputBusy(), covered)) return
      advance(now / 1000, true, get())
      drawn.frames++
      const seconds = Math.max(now - drawnAt, 1) / 1000
      const after = watch()
      moving = after.some((v, i) => Math.abs(v - (before[i] ?? 0)) / seconds > PACE.stillSpeed)
      before = after

      // Uzoq to'xtash (boshqa ilovaga o'tish) va sekin rejim hisobga olinmaydi.
      if (!pacer.active() || now - drawnAt > 1000) {
        since = now
        frames = 0
      } else {
        frames++
        if (now - since >= QUALITY.windowMs) {
          report.current(pacer.fullSpeed((frames * 1000) / (now - since)))
          since = now
          frames = 0
        }
      }
      drawnAt = now
    })
    return () => cancelAnimationFrame(request)
  }, [get, pacer])
  return null
}
