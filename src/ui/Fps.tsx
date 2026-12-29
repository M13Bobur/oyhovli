import { useEffect, useState } from 'react'
import { uz } from '../texts/uz'

/** Faqat manzilga `?fps` qo'shilganda ko'rinadi: telefonda tezlikni o'lchash uchun. */
export const FPS_VISIBLE = new URLSearchParams(location.search).has('fps')

export function Fps() {
  const [fps, setFps] = useState(0)
  useEffect(() => {
    let frames = 0
    let since = performance.now()
    let request = requestAnimationFrame(function count(now) {
      frames++
      if (now - since >= 500) {
        setFps(Math.round((frames * 1000) / (now - since)))
        frames = 0
        since = now
      }
      request = requestAnimationFrame(count)
    })
    return () => cancelAnimationFrame(request)
  }, [])
  return <output className="chip">{fps} {uz.common.fps}</output>
}
