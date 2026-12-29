import type { Matrix4 } from 'three'
import { matrix, mergeParts, outdoorShade, vertexColorMaterial, type Part } from './geometry'
import { Instances } from './Instances'
import { YARD } from './layout'
import { seeded } from './random'

const random = seeded(7)

const HILL_COLORS = ['#b4d79a', '#a9d0a0', '#b9d9ae', '#a5cbb0']

const hills: Part[] = Array.from({ length: 15 }, (_, i) => {
  const angle = (i / 15) * Math.PI * 2 + random() * 0.25
  const distance = 72 + random() * 22
  const size = 34 + random() * 22
  return {
    shape: 'ball',
    size: [size, 9 + random() * 13, size],
    at: [Math.sin(angle) * distance, -1.5, Math.cos(angle) * distance],
    color: HILL_COLORS[i % HILL_COLORS.length] ?? '#b4d79a',
  }
})

function cottage(x: number, z: number, turn: number, wall: string, roof: string): Part[] {
  return [
    { shape: 'block', size: [5, 2.6, 4], at: [x, 1.2, z], rot: [0, turn, 0], color: wall },
    { shape: 'gable', size: [5.7, 2, 5], at: [x, 2.5, z], rot: [0, turn, 0], color: roof },
  ]
}

const land = mergeParts([
  { shape: 'disc', size: [230, 1, 230], at: [0, -0.12, 0], color: '#c3e0a4' },
  { shape: 'block', size: [2, 0.04, 60], at: [0, -0.12, YARD.maxZ + 30], color: '#eddfc6' },
  ...hills,
  ...cottage(-24, 40, 0.5, '#fbe9d8', '#d99a8a'),
  ...cottage(22, 46, -0.4, '#f7e3e0', '#9dbfd0'),
  ...cottage(-42, 6, 1.3, '#eef0dc', '#d9b083'),
  ...cottage(40, -22, 0.9, '#fbe9d8', '#c795a8'),
])

const treeGeometry = mergeParts([
  { shape: 'tube', size: [0.4, 1.8, 0.4], at: [0, 0.8, 0], color: '#a98563' },
  { shape: 'blob', size: [2.6, 2.5, 2.6], at: [0, 2.7, 0], color: '#94c587', shade: 1 },
  { shape: 'blob', size: [1.6, 1.5, 1.6], at: [0.5, 3.6, 0.2], color: '#a8d397', shade: 1 },
], outdoorShade)

const trees: Matrix4[] = []
while (trees.length < 80) {
  const angle = random() * Math.PI * 2
  const distance = 25 + random() * 42
  const x = Math.sin(angle) * distance
  const z = Math.cos(angle) * distance
  if (Math.abs(x) < 4 && z > 0) continue
  const size = 0.8 + random() * 0.9
  trees.push(matrix([x, -0.12, z], [0, random() * 6.3, 0], [size, size * (0.9 + random() * 0.3), size]))
}

const bushGeometry = mergeParts([
  { shape: 'blob', size: [1.3, 0.95, 1], at: [0, 0.3, 0], color: '#93c983', shade: 0.96 },
  { shape: 'blob', size: [0.8, 0.7, 0.8], at: [0.5, 0.25, 0.15], color: '#a9d794', shade: 1 },
])

/** Panjara tashqarisidagi butalar: o'yinchi yetmaydi, to'siq kerak emas. */
const bushes: Matrix4[] = Array.from({ length: 44 }, (_, i) => {
  const side = i % 4
  const t = random()
  const x = side < 2 ? YARD.minX + t * (YARD.maxX - YARD.minX) : side === 2 ? YARD.minX - 1.1 : YARD.maxX + 1.1
  const z = side === 0 ? YARD.minZ - 1.1 : side === 1 ? YARD.maxZ + 1.2 : YARD.minZ + t * (YARD.maxZ - YARD.minZ)
  const size = side === 1 && Math.abs(x) < 2.2 ? 0 : 0.7 + random() * 0.6
  return matrix([x, -0.1, z], [0, random() * 6.3, 0], [size, size, size])
})

export function Scenery({ lite }: { lite: boolean }) {
  return (
    <>
      <mesh geometry={land} material={vertexColorMaterial} />
      <Instances geometry={treeGeometry} material={vertexColorMaterial} matrices={trees} half={lite} />
      <Instances geometry={bushGeometry} material={vertexColorMaterial} matrices={bushes} />
    </>
  )
}
