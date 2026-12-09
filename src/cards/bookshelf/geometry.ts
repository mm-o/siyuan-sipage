/**
 * 书架几何 —— 对齐同级思阅插件 `ShelfWall.vue` 的等轴测书架公式。
 *
 * 重点：将对称弧度 `railY` 与自然抖动 `MAX_JITTER` 纳入 `TOTAL_H`，
 * 确保任何卡片/弹窗尺寸下书脚 100% 落在视口内，绝不被底部裁切。
 */
export const DEPTH_X = 0.66
export const DEPTH_Y = -0.3
const RADIUS = 1.48

export const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v)

/** k = 1 时的基准尺寸（与思阅 ShelfWall.vue 一致） */
export const REF = {
  spine: 18,
  pitch: 29,
  cover: 128,
  bodyH: 205.93,
  baseY: 173.96,
  pull: 107.52,
  footprint: 18 + 128 * DEPTH_X,
  dx: 128 * DEPTH_X,
  dy: 128 * DEPTH_Y,
}

/** 抽出：往左上位移（weight 0…1 连续） */
export function origin(weight: number) {
  const pull = REF.pull * weight * (1.24 - 0.24 * weight)
  const lift = weight * weight * (3 - 2 * weight)
  return { x: -pull * DEPTH_X, y: REF.baseY - pull * DEPTH_Y - REF.bodyH * 0.6 * lift }
}

/** 抽出封面顶 → 静止书脚的基础高度（k = 1） */
export const CONTENT_TOP = origin(1).y + REF.spine * 0.1 + REF.cover * DEPTH_Y
const CONTENT_H = REF.baseY + REF.bodyH + REF.spine * 0.1 - CONTENT_TOP

/** 对称弧度：中间略高、两侧微沉（与思阅 ShelfWall.vue 一致） */
export const railY = (d: number) => {
  const v = clamp(d, -7, 7)
  return v * v * 0.52
}

/** 每本书的稳定纵向微抖动（±6.5，避免整排死板） */
export function bookJitter(title: string) {
  let h = 2166136261
  for (let i = 0; i < title.length; i++) h = Math.imul(h ^ title.charCodeAt(i), 16777619)
  return (((Math.abs(h) % 1000) / 1000) * 2 - 1) * 6.5
}

/** 无封面书皮的渐变色阶（与思阅 ShelfWall.vue 一致） */
export const coverStops = (title: string): [string, string, string] => {
  let h = 0
  for (let i = 0; i < title.length; i++) h = (h * 31 + title.charCodeAt(i)) % 360
  const hue = Math.abs(h)
  return [`hsl(${hue} 44% 58%)`, `hsl(${hue} 38% 42%)`, `hsl(${hue} 42% 28%)`]
}

/** 含弧度与微抖动的一整排真实安全高度（k = 1），彻底防止底部书脚被裁切 */
const MAX_DROP = railY(7) + 6.5
export const SAFE_ROW_H = CONTENT_H + MAX_DROP + 8

/** 焦点权重：1 步 ≈ .23，1.48 步归零 */
export const weightOf = (d: number) => {
  const a = Math.abs(d)
  if (a >= RADIUS) return 0
  const v = Math.cos((a / RADIUS) * (Math.PI / 2))
  return v * v
}
