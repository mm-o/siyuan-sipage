/**
 * 书架几何 —— 数值来自 Wenku8_Flutter 的 `archive_shelf_geometry.dart`（GPL-2.0，只借数值，代码自写）。
 *
 * 源项目按 520 宽的「实体书架」排版，这里把那一套算成 REF 常量；卡片只乘一个等比 k，
 * 比例一个不改：投影 (.66, −.30)、书脊 18、间距 29、封面 128、书体 205.93、抽出 107.5。
 */

export const DEPTH_X = 0.66
export const DEPTH_Y = -0.3
const RADIUS = 1.48
const ROW_STEP = 2.5

export const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v)

/* 源公式（视口 → 尺寸） */
const spineFor = (w: number) => clamp(w * 0.043, 14, 18)
const pitchFor = (w: number) => spineFor(w) + 11
const coverFor = (w: number) => clamp(w * 0.32, 100, 128)
const bodyHeight = (cover: number) => ((cover - 20) * 166) / 118 + 54
const baseY = (cover: number, body: number) => -cover * DEPTH_Y + body * 0.6 + 12

const VIEWPORT = 520
const COVER = coverFor(VIEWPORT)
const BODY = bodyHeight(COVER)
const SPINE = spineFor(VIEWPORT)

/** k = 1 时的基准尺寸 */
export const REF = {
  spine: SPINE,
  pitch: pitchFor(VIEWPORT),
  cover: COVER,
  bodyH: BODY,
  baseY: baseY(COVER, BODY),
  pull: COVER * 0.84,
  footprint: SPINE + COVER * DEPTH_X,
  dx: COVER * DEPTH_X,
  dy: COVER * DEPTH_Y,
}

/** 抽出：往左上走多远（weight 0…1 连续） */
export function origin(weight: number) {
  const pull = REF.pull * weight * (1.24 - 0.24 * weight)
  const lift = weight * weight * (3 - 2 * weight)
  return { x: -pull * DEPTH_X, y: REF.baseY - pull * DEPTH_Y - REF.bodyH * 0.6 * lift }
}

/** 抽出那本的封面顶 → 书脚：一排真正要占的高度（k = 1） */
export const CONTENT_TOP = origin(1).y + REF.spine * 0.1 + REF.cover * DEPTH_Y
export const CONTENT_H = REF.baseY + REF.bodyH + REF.spine * 0.1 - CONTENT_TOP

/** 整排轻微起伏，让一排书不那么死板（左右不对称是源里就有的） */
export const railY = (d: number) => {
  const v = clamp(d, -7, 7)
  return v * ROW_STEP + v * v * 0.45
}

/** 焦点权重：1 步 ≈ .23，1.48 步归零 */
export const weightOf = (d: number) => {
  const a = Math.abs(d)
  if (a >= RADIUS) return 0
  const v = Math.cos((a / RADIUS) * (Math.PI / 2))
  return v * v
}

/** 循环列表里 i 相对 focus 的带符号最短距离 */
export const wrapDelta = (i: number, focus: number, count: number) => {
  if (count < 2) return i - focus
  let d = (i - focus) % count
  if (d > count / 2) d -= count
  if (d < -count / 2) d += count
  return d
}
