import {
  BufferGeometry, CanvasTexture, CircleGeometry, Color, ConeGeometry, CylinderGeometry, Euler,
  Float32BufferAttribute, IcosahedronGeometry, Matrix4, MeshBasicMaterial, MeshLambertMaterial,
  Quaternion, Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

type Vec3 = readonly [number, number, number]

export interface Part {
  shape: 'box' | 'ball' | 'tube' | 'cone' | 'disc'
  size: Vec3
  at: Vec3
  color: string
  rot?: Vec3
}

function shapeOf({ shape, size }: Part): BufferGeometry {
  switch (shape) {
    case 'box':
      return new RoundedBoxGeometry(...size, 2, Math.min(0.07, Math.min(...size) * 0.35))
    case 'ball':
      return new IcosahedronGeometry(0.5, 2).scale(...size)
    case 'tube':
      return new CylinderGeometry(0.5, 0.5, 1, 14).scale(...size)
    case 'cone':
      return new ConeGeometry(0.5, 1, 14).scale(...size)
    case 'disc':
      return new CircleGeometry(0.5, 40).rotateX(-Math.PI / 2).scale(...size)
  }
}

/** Qimirlamaydigan qismlarni bitta geometriyaga birlashtiradi: butun uy bitta chizish buyrug'i. */
export function mergeParts(parts: readonly Part[]): BufferGeometry {
  const color = new Color()
  const pieces = parts.map((part) => {
    const source = shapeOf(part)
    const piece = source.index ? source.toNonIndexed() : source
    piece.deleteAttribute('uv')
    piece.clearGroups()
    piece.applyMatrix4(matrix(part.at, part.rot))
    const count = piece.getAttribute('position').count
    const colors = new Float32Array(count * 3)
    color.set(part.color)
    for (let i = 0; i < count; i++) color.toArray(colors, i * 3)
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

/** Haqiqiy soya o'rniga yerdagi yumshoq dog'. */
export const blobShadowMaterial = new MeshBasicMaterial({
  map: softDot(),
  color: '#5b4636',
  transparent: true,
  opacity: 0.34,
  depthWrite: false,
})
