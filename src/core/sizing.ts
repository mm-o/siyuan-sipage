/**
 * 卡片尺寸与版式引擎 —— 单一真源（`card-sizing-architecture.md`）
 *
 * 将卡片尺寸模型分为三种正交模式：
 *   1. `presets`：阶梯预设型（1:1 / 2:1 / 1:2 等固定比例档位，拖拽与键盘只在合法档位间吸附）
 *   2. `grid`   ：单元步长型（按 unitW × unitH 原子槽位自由拼接，不限制长宽比，如快捷方式 2×2）
 *   3. `free`   ：自由流式型（独立 minW / minH 保护，按 1 格自由拉伸，如列表与文档卡）
 *
 * 所有尺寸变更（拖拽、键盘、整理、默认添加、右键切档、版式推导）全部走这里的纯函数：
 * 零 DOM 读取、零 ResizeObserver、运行期 O(1) 计算。
 */

export interface CardPreset {
  readonly w: number
  readonly h: number
  /** 语义版式名（输出到 data-layout 并透传给卡片组件，用于 v-if 按需渲染） */
  readonly layout: string
  /** 可选 i18n 键（用于右键尺寸菜单 / 吸附提示） */
  readonly labelKey?: string
}

export type CardSizing =
  | {
      readonly mode: "presets"
      readonly presets: readonly CardPreset[]
      /** 默认添加时的档位索引（省略则自动挑最接近 6×6 的档位） */
      readonly defaultIndex?: number
    }
  | {
      readonly mode: "grid"
      readonly unitW: number
      readonly unitH: number
      readonly minW: number
      readonly minH: number
      readonly maxW?: number
      readonly maxH?: number
      readonly defaultW?: number
      readonly defaultH?: number
    }
  | {
      readonly mode: "free"
      readonly minW: number
      readonly minH: number
      readonly maxW?: number
      readonly maxH?: number
      readonly defaultW?: number
      readonly defaultH?: number
    }

export interface SnapHint {
  /** 正在拉动的轴向：给拖动轴更高权重，使预设跳转更跟手 */
  axis?: "x" | "y" | "both"
  /** 允许的最大列宽（防止超出视口） */
  maxCols?: number
}

export interface DimBounds {
  minW: number
  minH: number
  maxW: number
  maxH: number
  stepW: number
  stepH: number
}

const FALLBACK_SIZING: CardSizing = {
  mode: "free",
  minW: 2,
  minH: 2,
  maxW: 16,
  maxH: 16,
  defaultW: 6,
  defaultH: 6,
}

/** 统一边界查询：供拖拽、键盘、边界指示与 setDeskDims 共享 */
export function boundsOf(sizing?: CardSizing): DimBounds {
  const s = sizing ?? FALLBACK_SIZING
  if (s.mode === "presets") {
    let minW = Infinity
    let minH = Infinity
    let maxW = 1
    let maxH = 1
    for (const p of s.presets) {
      if (p.w < minW) minW = p.w
      if (p.h < minH) minH = p.h
      if (p.w > maxW) maxW = p.w
      if (p.h > maxH) maxH = p.h
    }
    return {
      minW: Number.isFinite(minW) ? minW : 2,
      minH: Number.isFinite(minH) ? minH : 2,
      maxW,
      maxH,
      stepW: 1,
      stepH: 1,
    }
  }
  if (s.mode === "grid") {
    return {
      minW: Math.max(s.unitW, s.minW),
      minH: Math.max(s.unitH, s.minH),
      maxW: s.maxW ?? 16,
      maxH: s.maxH ?? 16,
      stepW: s.unitW,
      stepH: s.unitH,
    }
  }
  return {
    minW: Math.max(1, s.minW),
    minH: Math.max(1, s.minH),
    maxW: s.maxW ?? 16,
    maxH: s.maxH ?? 16,
    stepW: 1,
    stepH: 1,
  }
}

/** 新建卡片时的默认格数 */
export function defaultDims(sizing?: CardSizing): { w: number; h: number } {
  const s = sizing ?? FALLBACK_SIZING
  if (s.mode === "presets") {
    if (!s.presets.length) return { w: 6, h: 6 }
    if (s.defaultIndex !== undefined && s.presets[s.defaultIndex]) {
      const p = s.presets[s.defaultIndex]
      return { w: p.w, h: p.h }
    }
    const best = snapPreset(s.presets, 6, 6)
    return { w: best.w, h: best.h }
  }
  const b = boundsOf(s)
  return snapDims(s, s.defaultW ?? Math.max(6, b.minW), s.defaultH ?? Math.max(6, b.minH))
}

function snapPreset(presets: readonly CardPreset[], rawW: number, rawH: number, hint?: SnapHint): CardPreset {
  const maxCols = hint?.maxCols
  let pool = maxCols ? presets.filter((p) => p.w <= maxCols) : presets
  if (!pool.length) pool = presets

  const wx = hint?.axis === "x" ? 2.4 : hint?.axis === "y" ? 1 : 1.2
  const wy = hint?.axis === "y" ? 2.4 : hint?.axis === "x" ? 1 : 1.2

  let best = pool[0]
  let bestScore = Infinity
  for (const p of pool) {
    const dx = p.w - rawW
    const dy = p.h - rawH
    const score = wx * dx * dx + wy * dy * dy
    if (score < bestScore) {
      bestScore = score
      best = p
    }
  }
  return best
}

/** 唯一尺寸吸附入口：拖动 / 整理 / 历史尺寸归位都走这里 */
export function snapDims(
  sizing: CardSizing | undefined,
  rawW: number,
  rawH: number,
  hint?: SnapHint,
): { w: number; h: number } {
  const s = sizing ?? FALLBACK_SIZING
  if (s.mode === "presets") {
    if (!s.presets.length) return { w: Math.max(2, Math.round(rawW)), h: Math.max(2, Math.round(rawH)) }
    const p = snapPreset(s.presets, rawW, rawH, hint)
    return { w: p.w, h: p.h }
  }

  const b = boundsOf(s)
  const capW = hint?.maxCols ? Math.max(b.minW, Math.min(b.maxW, hint.maxCols)) : b.maxW

  if (s.mode === "grid") {
    const snapAxis = (n: number, unit: number, min: number, max: number) => {
      const snapped = Math.round(n / unit) * unit
      const maxAligned = Math.max(min, Math.floor(max / unit) * unit)
      return Math.min(maxAligned, Math.max(min, snapped))
    }
    return {
      w: snapAxis(rawW, s.unitW, b.minW, capW),
      h: snapAxis(rawH, s.unitH, b.minH, b.maxH),
    }
  }

  return {
    w: Math.min(capW, Math.max(b.minW, Math.round(rawW))),
    h: Math.min(b.maxH, Math.max(b.minH, Math.round(rawH))),
  }
}

/**
 * 键盘单步调档（Shift + 方向键 / 边缘手柄方向键）：
 * - 对 presets：沿 (dx, dy) 方向跳到下一个合法档位，避免 1 格增量吸附回原档位。
 * - 对 grid / free：按步长增减并吸附。
 */
export function stepDims(
  sizing: CardSizing | undefined,
  curW: number,
  curH: number,
  dx: number,
  dy: number,
  maxCols?: number,
): { w: number; h: number } {
  const s = sizing ?? FALLBACK_SIZING
  if (s.mode === "presets") {
    let pool = maxCols ? s.presets.filter((p) => p.w <= maxCols) : s.presets
    if (!pool.length) pool = s.presets
    const candidates = pool.filter((p) => {
      if (dx > 0) return p.w > curW
      if (dx < 0) return p.w < curW
      if (dy > 0) return p.h > curH
      if (dy < 0) return p.h < curH
      return false
    })
    if (!candidates.length) return { w: curW, h: curH }
    /* 同方向里挑最近的一个：优先保持另一轴接近当前值 */
    let best = candidates[0]
    let bestCost = Infinity
    for (const p of candidates) {
      const primary = dx !== 0 ? Math.abs(p.w - curW) : Math.abs(p.h - curH)
      const secondary = dx !== 0 ? Math.abs(p.h - curH) : Math.abs(p.w - curW)
      const cost = primary + secondary * 1.5
      if (cost < bestCost) {
        bestCost = cost
        best = p
      }
    }
    return { w: best.w, h: best.h }
  }
  const b = boundsOf(s)
  return snapDims(s, curW + dx * b.stepW, curH + dy * b.stepH, { maxCols })
}

/**
 * 纯函数推导当前语义版式名（输出到 data-layout 并作为 props.layout 传给卡片）：
 * - presets：直接命中档位的 layout
 * - grid / free：按比例和面积返回语义档位
 */
export function resolveLayout(sizing: CardSizing | undefined, w: number, h: number): string {
  const s = sizing ?? FALLBACK_SIZING
  if (s.mode === "presets" && s.presets.length) {
    const exact = s.presets.find((p) => p.w === w && p.h === h)
    if (exact) return exact.layout
    return snapPreset(s.presets, w, h).layout
  }
  const area = w * h
  if (area <= 9) return "compact"
  const ratio = w / Math.max(1, h)
  if (ratio >= 1.55) return "wide"
  if (ratio <= 0.65) return "tall"
  return area >= 48 ? "large" : "square"
}

/** 查命中的预设档位（仅 presets 模式有效，用于提示文案与菜单勾选） */
export function matchPreset(sizing: CardSizing | undefined, w: number, h: number): CardPreset | null {
  if (!sizing || sizing.mode !== "presets" || !sizing.presets.length) return null
  return sizing.presets.find((p) => p.w === w && p.h === h) ?? snapPreset(sizing.presets, w, h)
}

/** 单元步长型卡片的行列数计算（供 shortcut / docstats 等直接复用） */
export function gridUnits(sizing: CardSizing | undefined, w: number, h: number): { cols: number; rows: number; count: number } {
  const unitW = sizing?.mode === "grid" ? sizing.unitW : 1
  const unitH = sizing?.mode === "grid" ? sizing.unitH : 1
  const cols = Math.max(1, Math.floor(w / unitW))
  const rows = Math.max(1, Math.floor(h / unitH))
  return { cols, rows, count: cols * rows }
}
