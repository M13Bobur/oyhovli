import { BufferGeometry, Float32BufferAttribute } from 'three'

/** O't tupi: ingichka barglar, uchi ochroq. */
export function grassTuft(blades: number, height: number, spread: number, tip: readonly [number, number, number]): BufferGeometry {
  const at: number[] = []
  const color: number[] = []
  const normal: number[] = []
  for (let i = 0; i < blades; i++) {
    const a = i * 2.51
    const h = height * (0.7 + (i % 3) * 0.2)
    const lean = spread * (0.8 + (i % 2) * 0.8)
    const [cos, sin] = [Math.cos(a), Math.sin(a)]
    const [x, z, w] = [cos * spread * 0.7, sin * spread * 0.7, height * 0.07]
    at.push(x + sin * w, 0, z - cos * w, x - sin * w, 0, z + cos * w, x + cos * lean, h, z + sin * lean)
    color.push(...root, ...root, ...tip)
    normal.push(0, 1, 0, 0, 1, 0, 0, 1, 0)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(at, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(color, 3))
  geometry.setAttribute('normal', new Float32BufferAttribute(normal, 3))
  return geometry
}

/** Yer rangiga yaqin: tup tagi maysaga qo'shilib ketadi. */
const root = [0.2, 0.33, 0.05] as const
export const shortGrass = grassTuft(5, 0.17, 0.06, [0.46, 0.66, 0.14])
export const longGrass = grassTuft(9, 0.42, 0.16, [0.32, 0.48, 0.1])
