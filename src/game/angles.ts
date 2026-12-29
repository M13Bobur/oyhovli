/** `from` dan `to` ga eng qisqa burchak farqi, (−π, π]. */
export const angleDelta = (from: number, to: number): number =>
  Math.atan2(Math.sin(to - from), Math.cos(to - from))

/** Eng qisqa tomonga silliq burilish. `amount` = tezkorlik × vaqt. */
export const turnTowards = (from: number, to: number, amount: number): number =>
  from + angleDelta(from, to) * (1 - Math.exp(-amount))

export const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value))
