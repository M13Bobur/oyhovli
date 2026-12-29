import {
  BoxGeometry, BufferGeometry, CanvasTexture, CircleGeometry, Color, ConeGeometry, CylinderGeometry, Euler,
  Float32BufferAttribute, IcosahedronGeometry, Matrix4, MeshBasicMaterial, MeshLambertMaterial,
  Quaternion, Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export type Vec3 = readonly [number, number, number]

export interface Part {
  /** box — burchagi yumaloq, block — o'tkir (choklari ko'rinmaydi), blob — uzoq uchun yengil shar, gable — uchburchak tom. */
  shape: 'box' | 'block' | 'ball' | 'blob' | 'tube' | 'cone' | 'disc' | 'gable' | 'face'
  size: Vec3
  at: Vec3
  color: string
  rot?: Vec3
  /** Faqat `face` uchun: qavariq ko'pburchak uchlari, old tomondan qaraganda soat miliga teskari. */
  points?: readonly Vec3[]
  /** Berilsa, soyalash funksiyasi o'rniga shu yorqinlik ishlatiladi. */
  shade?: number
}

/** Nuqta balandligi va normal bo'yicha yorqinlik: soya va yorug'lik ranglarga oldindan singdiriladi. */
export type Shade = (y: number, nx: number, ny: number, nz: number) => number

const ramp = (value: number) => Math.min(1, Math.max(0, value))

/** Yerga yaqin joylar to'qroq. */
export const outdoorShade: Shade = (y) => 0.8 + 0.2 * ramp(y / 1.3)
export const wallShade: Shade = (y) => 0.87 + 0.13 * ramp(y / 2.9)

/** Xona: yorug'lik old tomondagi eshik-derazalardan va shiftdagi chiroqdan keladi. */
export const indoorShade: Shade = (y, nx, ny, nz) =>
  (0.76 + 0.2 * Math.max(0, ny) + 0.13 * Math.max(0, nz) + 0.05 * Math.abs(nx) - 0.12 * Math.max(0, -ny)) *
  (0.88 + 0.12 * ramp(y / 1.1 + (ny > 0.9 ? 1 : 0)))

function gable(width: number, height: number, depth: number): BufferGeometry {
  const x = width / 2
  const z = depth / 2
  const triangles = [
    [x, 0, z], [x, 0, -z], [x, height, 0],
    [-x, 0, -z], [-x, 0, z], [-x, height, 0],
    [-x, 0, z], [x, 0, z], [x, height, 0], [-x, 0, z], [x, height, 0], [-x, height, 0],
    [x, 0, -z], [-x, 0, -z], [-x, height, 0], [x, 0, -z], [-x, height, 0], [x, height, 0],
  ]
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(triangles.flat(), 3))
  geometry.computeVertexNormals()
  return geometry
}

/** Bir tomonlama yuza: orqasidan qaraganda ko'rinmaydi. */
function face(points: readonly Vec3[]): BufferGeometry {
  const geometry = new BufferGeometry()
  const at = points.slice(2).flatMap((p, i) => [...points[0]!, ...points[i + 1]!, ...p])
  geometry.setAttribute('position', new Float32BufferAttribute(at, 3))
  geometry.computeVertexNormals()
  return geometry
}

function shapeOf({ shape, size, points = [] }: Part): BufferGeometry {
  switch (shape) {
    case 'box':
      return new RoundedBoxGeometry(...size, 1, Math.min(0.07, Math.min(...size) * 0.35))
    case 'block':
      return new BoxGeometry(...size)
    case 'ball':
      return new IcosahedronGeometry(0.5, 2).scale(...size)
    case 'blob':
      return new IcosahedronGeometry(0.5, 1).scale(...size)
    case 'tube':
      return new CylinderGeometry(0.5, 0.5, 1, 14).scale(...size)
    case 'cone':
      return new ConeGeometry(0.5, 1, 10).scale(...size)
    case 'disc':
      return new CircleGeometry(0.5, 40).rotateX(-Math.PI / 2).scale(...size)
    case 'gable':
      return gable(...size)
    case 'face':
      return face(points)
  }
}

export const facePart = (points: readonly Vec3[], color: string, shade?: number): Part =>
  ({ shape: 'face', size: [1, 1, 1], at: [0, 0, 0], points, color, ...(shade === undefined ? {} : { shade }) })

/** Tekstura koordinatasi: dunyodagi joy va yuza yo'nalishidan. */
export type UvMap = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => readonly [number, number]

/** Quti usulida: har yuza o'zi qaragan tomondan yopishtiriladi. `tile` — tekstura necha metr. */
export const boxUv = (tile: number): UvMap => (x, y, z, nx, ny, nz) =>
  Math.abs(ny) > 0.7 ? [x / tile, z / tile] : Math.abs(nx) > Math.abs(nz) ? [z / tile, y / tile] : [x / tile, y / tile]

/** Tik taxtalar uchun: tekstura 90° burilgan. */
export const uprightUv = (tile: number): UvMap => {
  const flat = boxUv(tile)
  return (...at) => {
    const [u, v] = flat(...at)
    return [v, u]
  }
}

/** Qimirlamaydigan qismlarni bitta geometriyaga birlashtiradi: bitta chizish buyrug'i. */
export function mergeParts(parts: readonly Part[], shade: Shade = () => 1, uv?: UvMap): BufferGeometry {
  const color = new Color()
  const pieces = parts.map((part) => {
    const source = shapeOf(part)
    const piece = source.index ? source.toNonIndexed() : source
    piece.deleteAttribute('uv')
    piece.clearGroups()
    piece.applyMatrix4(matrix(part.at, part.rot))
    const position = piece.getAttribute('position')
    const normal = piece.getAttribute('normal')
    const colors = new Float32Array(position.count * 3)
    const uvs: number[] = []
    color.set(part.color)
    for (let i = 0; i < position.count; i++) {
      const light = part.shade ?? shade(position.getY(i), normal.getX(i), normal.getY(i), normal.getZ(i))
      colors[i * 3] = color.r * light
      colors[i * 3 + 1] = color.g * light
      colors[i * 3 + 2] = color.b * light
    }
    if (uv) {
      for (let i = 0; i < position.count; i++) {
        uvs.push(...uv(position.getX(i), position.getY(i), position.getZ(i), normal.getX(i), normal.getY(i), normal.getZ(i)))
      }
      piece.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
    }
    piece.setAttribute('color', new Float32BufferAttribute(colors, 3))
    return piece
  })
  const merged = mergeGeometries(pieces)
  pieces.forEach((p) => p.dispose())
  return merged
}

export function matrix(at: Vec3, rot: Vec3 = [0, 0, 0], scale: Vec3 = [1, 1, 1]): Matrix4 {
  return new Matrix4().compose(
    new Vector3(...at),
    new Quaternion().setFromEuler(new Euler(...rot)),
    new Vector3(...scale),
  )
}

export const vertexColorMaterial = new MeshLambertMaterial({ vertexColors: true })
/** Yorug'ligi `indoorShade` bilan singdirilgan narsalar uchun. */
export const bakedMaterial = new MeshBasicMaterial({ vertexColors: true })

function softDot(): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
    gradient.addColorStop(0, 'rgba(255,255,255,1)')
    gradient.addColorStop(0.55, 'rgba(255,255,255,0.65)')
    gradient.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 64, 64)
  }
  return new CanvasTexture(canvas)
}

/** Yumshoq dumaloq dog': soya va quyosh uchun. */
export const dotTexture = softDot()

/** Haqiqiy soya o'rniga yerdagi yumshoq dog'. */
export const blobShadowMaterial = new MeshBasicMaterial({
  map: dotTexture,
  color: '#5b4636',
  transparent: true,
  opacity: 0.34,
  depthWrite: false,
})

export interface Card {
  at: Vec3
  size: number
  /** Kartaning qaragan tomoni va yoritilish yo'nalishi. */
  facing: Vec3
  spin: number
  color: string
}

/** Barg kartalari: har biri bitta kvadrat. Normal toj markazidan tashqariga, shuning uchun toj yaxlit ko'rinadi. */
export function mergeCards(cards: readonly Card[], center: Vec3): BufferGeometry {
  const position: number[] = []
  const normal: number[] = []
  const uv: number[] = []
  const colors: number[] = []
  const color = new Color()
  const turn = new Quaternion()
  const corner = new Vector3()
  const out = new Vector3()
  for (const card of cards) {
    const forward = new Vector3(...card.facing).normalize()
    turn.setFromUnitVectors(new Vector3(0, 0, 1), forward).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), card.spin))
    color.set(card.color)
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]] as const) {
      corner.set((u - 0.5) * card.size, (v - 0.5) * card.size, 0).applyQuaternion(turn).add(out.set(...card.at))
      position.push(corner.x, corner.y, corner.z)
      out.set(corner.x - center[0], corner.y - center[1], corner.z - center[2]).normalize()
      normal.push(out.x, out.y, out.z)
      uv.push(u, v)
      colors.push(color.r, color.g, color.b)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3))
  geometry.setAttribute('normal', new Float32BufferAttribute(normal, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  return geometry
}
