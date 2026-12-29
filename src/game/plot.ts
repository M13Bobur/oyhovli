import { PLOTS } from '../world/layout'

const REACH = 1.55

/** Qo'l yetadigan eng yaqin gul joyining raqami. */
export function nearestPlot(x: number, z: number): number | null {
  let best: number | null = null
  let bestDistance = REACH
  PLOTS.forEach((plot, i) => {
    const distance = Math.hypot(plot.x - x, plot.z - z)
    if (distance < bestDistance) {
      best = i
      bestDistance = distance
    }
  })
  return best
}
