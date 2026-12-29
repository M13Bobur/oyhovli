import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three'
import { seeded } from './random'

/** Barcha teksturalar telefonning o'zida chiziladi: yuklab olinadigan rasm yo'q. */
type Ctx = CanvasRenderingContext2D

function paint(size: number, draw: (ctx: Ctx, size: number, random: () => number) => void, seed: number, height = size) {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (ctx) draw(ctx, size, seeded(seed))
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.anisotropy = 4
  return texture
}

const grey = (v: number, alpha = 1) => {
  const c = Math.round(Math.min(1, Math.max(0, v)) * 255)
  return `rgba(${c},${c},${c},${alpha})`
}
const hsl = (h: number, s: number, l: number, a = 1) => `hsla(${h},${s}%,${l}%,${a})`

/** Naqsh chetidan chiqqan bo'lagi qarama-qarshi chetda davom etadi. */
function wrapped(ctx: Ctx, size: number, x: number, y: number, reach: number, draw: () => void) {
  for (const dx of [-size, 0, size]) {
    for (const dy of [-size, 0, size]) {
      if (x + dx < -reach || x + dx > size + reach || y + dy < -reach || y + dy > size + reach) continue
      ctx.save()
      ctx.translate(x + dx, y + dy)
      draw()
      ctx.restore()
    }
  }
}

/** Gorizontal taxtalar, 8 qator. Kulrang: rangi geometriyadan keladi. */
export const woodTexture = paint(512, (ctx, size, random) => {
  const plank = size / 8
  for (let i = 0; i < 8; i++) {
    const y = i * plank
    const base = 0.8 + random() * 0.14
    ctx.fillStyle = grey(base)
    ctx.fillRect(0, y, size, plank)
    for (let n = 0; n < 46; n++) {
      const at = y + 3 + random() * (plank - 6)
      const x = random() * size
      const long = 60 + random() * 300
      ctx.fillStyle = grey(base + (random() - 0.6) * 0.4, 0.28)
      const thick = 0.8 + random() * 1.8
      ctx.fillRect(x, at, long, thick)
      ctx.fillRect(x - size, at, long, thick)
    }
    ctx.fillStyle = grey(0.3, 0.9)
    ctx.fillRect(0, y, size, 2.5)
    ctx.fillStyle = grey(1, 0.35)
    ctx.fillRect(0, y + 2.5, size, 2)
  }
}, 3)

export const shingleTexture = paint(512, (ctx, size, random) => {
  const rows = 10
  const h = size / rows
  for (let r = 0; r < rows; r++) {
    for (let i = 0; i < 8; i++) {
      const w = size / 8
      const v = 0.62 + random() * 0.34
      const x = i * w + (r % 2) * (w / 2)
      for (const at of [x, x - size]) {
        ctx.fillStyle = grey(v)
        ctx.fillRect(at, r * h, w, h)
        ctx.fillStyle = grey(0.25, 0.7)
        ctx.fillRect(at, r * h, 2.5, h)
      }
    }
    const shadow = ctx.createLinearGradient(0, r * h, 0, (r + 1) * h)
    shadow.addColorStop(0, grey(0.1, 0.65))
    shadow.addColorStop(0.3, grey(0.1, 0))
    ctx.fillStyle = shadow
    ctx.fillRect(0, r * h, size, h)
  }
}, 9)

export const grassTexture = paint(512, (ctx, size, random) => {
  ctx.fillStyle = '#6d8f34'
  ctx.fillRect(0, 0, size, size)
  for (let i = 0; i < 9000; i++) {
    const x = random() * size
    const y = random() * size
    const a = random() * Math.PI * 2
    const long = 5 + random() * 11
    ctx.strokeStyle = hsl(70 + random() * 22, 40 + random() * 20, 24 + random() * 25, 0.55)
    ctx.lineWidth = 1 + random() * 1.3
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + Math.cos(a) * long, y + Math.sin(a) * long)
    ctx.stroke()
  }
}, 21)

/** Yumshatilgan tuproq kesaklari. */
export const soilTexture = paint(256, (ctx, size, random) => {
  ctx.fillStyle = '#5b3a24'
  ctx.fillRect(0, 0, size, size)
  for (let i = 0; i < 1500; i++) {
    const x = random() * size
    const y = random() * size
    const r = 1.5 + random() * 5
    const color = hsl(20 + random() * 10, 38 + random() * 12, 14 + random() * 21, 0.7)
    wrapped(ctx, size, x, y, 8, () => {
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.ellipse(0, 0, r, r * 0.75, random() * 3, 0, 7)
      ctx.fill()
    })
  }
}, 15)

/** Bir-biriga taqalgan notekis toshlar (Voronoy katakchalari), orasida maysa. */
export const stoneTexture = paint(1024, (ctx, size, random) => {
  ctx.fillStyle = '#5c5a3c'
  ctx.fillRect(0, 0, size, size)
  for (let i = 0; i < 2600; i++) {
    ctx.fillStyle = hsl(75 + random() * 20, 38, 20 + random() * 20, 0.6)
    ctx.fillRect(random() * size, random() * size, 2 + random() * 3, 2 + random() * 3)
  }
  const n = 7
  const cell = size / n
  const sites = Array.from({ length: n * n }, (_, i) => ({
    x: ((i % n) + 0.5 + (random() - 0.5) * 0.82) * cell,
    y: (Math.floor(i / n) + 0.5 + (random() - 0.5) * 0.82) * cell,
  }))
  for (const site of sites) {
    let shape: [number, number][] = [[-size, -size], [size, -size], [size, size], [-size, size]]
    for (const other of sites) {
      for (const ox of [-size, 0, size]) {
        for (const oy of [-size, 0, size]) {
          const dx = other.x + ox - site.x
          const dy = other.y + oy - site.y
          const d = Math.hypot(dx, dy)
          if (d < 1e-6 || d > cell * 3.2) continue
          // Qo'shni bilan o'rta chiziqdan sal ichkarida kesiladi: oraliq choki.
          const limit = d / 2 - 5
          const side = ([x, y]: [number, number]) => (x * dx + y * dy) / d - limit
          shape = shape.flatMap((p, i) => {
            const q = shape[(i + 1) % shape.length]!
            const a = side(p)
            const b = side(q)
            const cut: [number, number] = [p[0] + ((q[0] - p[0]) * a) / (a - b), p[1] + ((q[1] - p[1]) * a) / (a - b)]
            return a <= 0 ? (b <= 0 ? [p] : [p, cut]) : b <= 0 ? [cut] : []
          })
        }
      }
    }
    const light = 60 + random() * 13
    const hue = 34 + random() * 12
    const specks = Array.from({ length: 130 }, () => [
      (random() - 0.5) * cell * 1.8, (random() - 0.5) * cell * 1.8, 1 + random() * 5, random(),
    ] as const)
    wrapped(ctx, size, site.x, site.y, cell * 1.6, () => {
      ctx.beginPath()
      shape.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
      ctx.closePath()
      ctx.lineJoin = 'round'
      ctx.lineWidth = 7
      ctx.strokeStyle = ctx.fillStyle = hsl(hue, 12, light - 14)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = hsl(hue, 13, light)
      ctx.fill()
      ctx.clip()
      for (const [x, y, r, t] of specks) {
        ctx.fillStyle = t > 0.5 ? hsl(hue, 10, light + 9, 0.35) : hsl(hue, 12, light - 17, 0.28)
        ctx.fillRect(x, y, r * 1.6, r)
      }
    })
  }
}, 34)

const leaf = (ctx: Ctx, x: number, y: number, angle: number, length: number, color: string) => {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.ellipse(length / 2, 0, length / 2, length / 4.4, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

/** Shaffof fonda barg to'plami: daraxt va butalar shundan yig'iladi. */
export const leafTexture = paint(256, (ctx, size, random) => {
  for (let i = 0; i < 210; i++) {
    const a = random() * Math.PI * 2
    const r = Math.sqrt(random()) * size * 0.4
    const light = 26 + (i / 210) * 34 + random() * 12
    leaf(ctx, size / 2 + Math.cos(a) * r, size / 2 + Math.sin(a) * r, a + (random() - 0.5) * 2.4, 16 + random() * 17, hsl(80 + random() * 24, 46, light * 0.82))
  }
}, 5)

/** Zich bargli yuza: dumaloq kesilgan buta va gulzor ichi. */
export const foliageTexture = paint(256, (ctx, size, random) => {
  ctx.fillStyle = hsl(92, 42, 20)
  ctx.fillRect(0, 0, size, size)
  for (let i = 0; i < 560; i++) {
    const x = random() * size
    const y = random() * size
    const a = random() * 6.3
    const color = hsl(76 + random() * 22, 46, 27 + (i / 560) * 32 + random() * 10)
    wrapped(ctx, size, x, y, 20, () => leaf(ctx, 0, 0, a, 12 + random() * 9, color))
  }
}, 6)

/** Atlas: chapda dumaloq gul boshi, o'ngda lavanda dastasi. Gul oq, rangi har nusxada beriladi. */
export const bloomTexture = paint(512, (ctx, size, random) => {
  const half = size / 2
  const r = half * 0.44
  for (let i = 0; i < 190; i++) {
    const a = random() * Math.PI * 2
    const d = Math.sqrt(random()) * r * 0.92
    const x = Math.cos(a) * d
    const y = Math.sin(a) * d
    // Yuqori-chapdan yorug': rasmga singdirilgan soya sharga hajm beradi.
    const light = 0.83 - (x + y * 1.5) / (r * 5) - (d / r) ** 3 * 0.12 + (random() - 0.5) * 0.13
    const petal = 10 + random() * 5
    for (let p = 0; p < 4; p++) {
      const t = a + (p * Math.PI) / 2
      ctx.fillStyle = grey(light + (p % 2) * 0.04)
      ctx.beginPath()
      ctx.ellipse(half / 2 + x + Math.cos(t) * petal * 0.6, half / 2 + y + Math.sin(t) * petal * 0.6, petal * 0.66, petal * 0.52, t, 0, 7)
      ctx.fill()
    }
    ctx.fillStyle = grey(light - 0.24)
    ctx.fillRect(half / 2 + x - 1.5, half / 2 + y - 1.5, 3, 3)
  }
  for (let i = 0; i < 15; i++) {
    const x0 = half + half * (0.32 + random() * 0.36)
    const x1 = half + half * (0.1 + (i / 14) * 0.8)
    const top = 14 + random() * 50
    ctx.strokeStyle = '#6d8f4a'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(x0, half)
    ctx.lineTo(x1, top + 60)
    ctx.stroke()
    for (let n = 0; n < 12; n++) {
      const t = n / 12
      ctx.fillStyle = hsl(262 + random() * 14, 48, 56 + random() * 20)
      ctx.beginPath()
      ctx.ellipse(x1 + (x0 - x1) * t * 0.32 + (random() - 0.5) * 6, top + t * 86, 7 - (1 - t) * 3, 6, 0, 0, 7)
      ctx.fill()
    }
  }
}, 8, 256)

/** Moviy osmon va shamol tortgan oq bulutlar. */
export const skyTexture = paint(1024, (ctx) => {
  const w = 1024
  const h = 384
  const image = ctx.createImageData(w, h)
  const random = seeded(77)
  const table = Float32Array.from({ length: 4096 }, random)
  const noise = (x: number, y: number, period: number) => {
    const xi = Math.floor(x)
    const yi = Math.floor(y)
    const fx = x - xi
    const fy = y - yi
    const at = (i: number, j: number) => table[(((i % period) + period) % period + (j & 63) * 64) & 4095]!
    const sx = fx * fx * (3 - 2 * fx)
    const sy = fy * fy * (3 - 2 * fy)
    const a = at(xi, yi) + (at(xi + 1, yi) - at(xi, yi)) * sx
    const b = at(xi, yi + 1) + (at(xi + 1, yi + 1) - at(xi, yi + 1)) * sx
    return a + (b - a) * sy
  }
  for (let y = 0; y < h; y++) {
    const up = 1 - y / h
    const t = Math.min(1, up * 1.7) ** 0.75
    const sky = [198 - 138 * t, 219 - 100 * t, 236 - 45 * t] as const
    for (let x = 0; x < w; x++) {
      let sum = 0
      let weight = 0.5
      for (let o = 0; o < 5; o++) {
        const p = 8 << o
        // Yuqoriga qarab yoyilgan, qiya cho'zilgan bulutlar.
        sum += weight * noise((x / w) * p + up * p * 0.35, up * (6 << o) + o * 11, p)
        weight /= 2
      }
      const c = Math.min(1, Math.max(0, (sum - 0.535) * 7)) * Math.min(1, up * 9) * 0.92
      const k = (y * w + x) * 4
      image.data[k] = sky[0] + (250 - sky[0]) * c
      image.data[k + 1] = sky[1] + (250 - sky[1]) * c
      image.data[k + 2] = sky[2] + (252 - sky[2]) * c
      image.data[k + 3] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
}, 1, 384)
