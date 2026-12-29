import { useEffect, useState } from 'react'
import { drawn } from '../game/pace'
import { uz } from '../texts/uz'

/** Faqat manzilga `?fps` qo'shilganda ko'rinadi: telefonda tezlikni o'lchash uchun. */
export const FPS_VISIBLE = new URLSearchParams(location.search).has('fps')

export function Fps() {
  const [fps, setFps] = useState(0)
  const [dpr, setDpr] = useState(1)
  useEffect(() => {
    let from = drawn.frames
    let since = performance.now()
    let request = requestAnimationFrame(function count(now) {
      if (now - since >= 500) {
        setFps(Math.round(((drawn.frames - from) * 1000) / (now - since)))
        const canvas = document.querySelector<HTMLCanvasElement>('.scene canvas')
        if (canvas) setDpr(canvas.width / canvas.clientWidth)
        from = drawn.frames
        since = now
      }
      request = requestAnimationFrame(count)
    })
    return () => cancelAnimationFrame(request)
  }, [])
  return <output className="chip">{fps} {uz.common.fps} · {Number(dpr.toFixed(2))}x</output>
}
