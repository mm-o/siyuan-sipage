import { computed, ref, type Ref } from "vue"
import { getCard } from "@/core/registry"
import { boundsOf, snapDims, stepDims, type CardSizing } from "@/core/sizing"
import { PANEL_TOOLS, appearance, computeCols, computeGrid, desk, projectDeskLayout, setDeskDims, setDeskSavingPaused } from "@/core/store"

type Edge = "n" | "s" | "e" | "w"

interface Drag {
  index: number
  resize: Edge | null
  /** 起始指针位置 */
  sx: number
  sy: number
  /** 起始格坐标与尺寸 */
  bx: number
  by: number
  bw: number
  bh: number
}

/** 读取卡片的 sizing 契约（面板类 @clock/@tools 返回 undefined） */
export function sizingOf(cardId: string): CardSizing | undefined {
  return getCard(cardId)?.sizing
}

/**
 * 整理时把每张普通卡按它的 sizing 契约归位（修好历史遗留的越界或非预设尺寸）。
 */
export function normalizeSizes(maxCols?: number) {
  for (const card of desk.cards) {
    if (card.cardId.startsWith("@")) continue
    const sizing = sizingOf(card.cardId)
    const next = snapDims(sizing, card.w, card.h, maxCols ? { maxCols } : undefined)
    if (next.w !== card.w || next.h !== card.h) {
      card.w = next.w
      card.h = next.h
    }
  }
}

/**
 * 桌面拖拽的唯一实现。
 *
 * 几何（列数 / 单格）只由「视口宽 + 目标单格」决定，与卡片内容、拖拽过程无关，
 * 所以拖动不会触发重排，不存在任何反馈回路。
 *
 * 干涉：吸附整格（presets 按档位、grid 按步长、free 按独立 minW/minH）；
 * 四边缩放严格锚定对边，不会把对边推走，也不会超出画布右边界。
 */
export function useDeskGrid(viewport: Ref<number>) {
  const arranging = ref(false)
  const colsInfo = computed(() => computeCols(viewport.value, appearance.cell))
  const projected = computed(() => projectDeskLayout(desk.cards, colsInfo.value.cols))
  const grid = computed(() => computeGrid(desk.cards, viewport.value, appearance.cell, projected.value))
  const drag = ref<Drag | null>(null)

  /** 仅当用户在窄视口下主动操作某张卡时，才将其当前视觉投影位置落盘为操作起点 */
  function syncFromProjected(card: { uid: string; x: number; y: number; w: number; h: number }) {
    const r = projected.value.get(card.uid)
    if (!r) return
    card.x = r.x
    card.y = r.y
  }

  function grab(index: number, e: PointerEvent, resize: Edge | null = null) {
    if (!arranging.value || e.button !== 0 || !e.isPrimary || drag.value) return
    const card = desk.cards[index]
    if (!card) return
    setDeskSavingPaused(true)
    syncFromProjected(card)
    /* 一旦手动拖动/缩放，位置就交还给用户（面板不再自动居中 / 靠右） */
    if (card.auto) card.auto = false
    ;(e.currentTarget as Element).setPointerCapture?.(e.pointerId)
    drag.value = {
      index,
      resize,
      sx: e.clientX,
      sy: e.clientY,
      bx: card.x,
      by: card.y,
      bw: card.w,
      bh: card.h,
    }
    e.preventDefault()
  }

  function onMove(e: PointerEvent) {
    const d = drag.value
    if (!d) return
    const card = desk.cards[d.index]
    const dx = Math.round((e.clientX - d.sx) / grid.value.unit)
    const dy = Math.round((e.clientY - d.sy) / grid.value.unit)

    if (d.resize) {
      /* 四边缩放：拖哪边改哪边，严格锚定对边不漂移 */
      const left = d.resize === "w"
      const right = d.resize === "e"
      const top = d.resize === "n"
      const bottom = d.resize === "s"

      const maxSpanW = left ? d.bx + d.bw : Math.max(1, grid.value.cols - d.bx)
      const maxSpanH = top ? d.by + d.bh : 20

      const rawW = left ? Math.min(maxSpanW, d.bw - dx) : right ? Math.min(maxSpanW, d.bw + dx) : d.bw
      const rawH = top ? Math.min(maxSpanH, d.bh - dy) : bottom ? d.bh + dy : d.bh

      const sizing = card.cardId.startsWith("@") ? undefined : sizingOf(card.cardId)
      const b = boundsOf(sizing)
      const fit = card.cardId.startsWith("@")
        ? { w: Math.max(2, Math.min(maxSpanW, rawW)), h: Math.max(2, Math.min(maxSpanH, rawH)) }
        : snapDims(sizing, rawW, rawH, { axis: left || right ? "x" : "y", maxCols: maxSpanW })

      /* 若 presets 吸附导致另一轴也变化，确保左/上边界不越界、右边界不超视口 */
      const w = Math.min(fit.w, maxSpanW)
      const h = top ? Math.min(fit.h, maxSpanH) : fit.h
      const nx = left ? Math.max(0, d.bx + (d.bw - w)) : Math.min(d.bx, Math.max(0, grid.value.cols - w))
      const ny = top ? Math.max(0, d.by + (d.bh - h)) : d.by

      if (w !== card.w || h !== card.h) setDeskDims(card.uid, w, h, b.maxW, b.maxH)
      if (nx !== card.x || ny !== card.y) {
        card.x = nx
        card.y = ny
      }
      return
    }

    const nx = Math.min(Math.max(0, d.bx + dx), Math.max(0, grid.value.cols - card.w))
    const ny = Math.max(0, d.by + dy)
    if (nx !== card.x || ny !== card.y) {
      card.x = nx
      card.y = ny
    }
  }

  function endMove() {
    if (!drag.value) return
    drag.value = null
    setDeskSavingPaused(false)
  }

  function toggle(on?: boolean) {
    arranging.value = on ?? !arranging.value
    if (!arranging.value) endMove()
  }

  /** 指针与键盘共用尺寸约束；方向表不在每次按键时重新创建。 */
  const arrows: Record<string, { x: number; y: number }> = {
    ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 },
    ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 },
  }

  function arrangeKey(index: number, e: KeyboardEvent) {
    const delta = arrows[e.key]
    if (!arranging.value || drag.value || e.target !== e.currentTarget || !delta) return
    e.preventDefault()
    e.stopPropagation()
    const c = desk.cards[index]
    syncFromProjected(c)
    if (e.shiftKey && c.cardId !== PANEL_TOOLS) {
      const sizing = c.cardId.startsWith("@") ? undefined : sizingOf(c.cardId)
      const b = boundsOf(sizing)
      const next = stepDims(sizing, c.w, c.h, delta.x, delta.y, grid.value.cols - c.x)
      setDeskDims(c.uid, next.w, next.h, b.maxW, b.maxH)
    } else {
      c.x = Math.max(0, Math.min(Math.max(0, grid.value.cols - c.w), c.x + delta.x))
      c.y = Math.max(0, c.y + delta.y)
    }
    c.auto = false
  }

  function resizeKey(index: number, edge: Edge, e: KeyboardEvent) {
    const delta = arrows[e.key]
    if (!arranging.value || drag.value || !delta) return
    e.preventDefault()
    const c = desk.cards[index]
    syncFromProjected(c)
    const sizing = c.cardId.startsWith("@") ? undefined : sizingOf(c.cardId)
    const b = boundsOf(sizing)
    const dx = edge === "e" ? delta.x : edge === "w" ? -delta.x : 0
    const dy = edge === "s" ? delta.y : edge === "n" ? -delta.y : 0
    const maxCols = edge === "w" ? c.x + c.w : grid.value.cols - c.x
    const next = stepDims(sizing, c.w, c.h, dx, dy, maxCols)
    if (edge === "w") c.x = Math.max(0, c.x + c.w - next.w)
    if (edge === "n") c.y = Math.max(0, c.y + c.h - next.h)
    setDeskDims(c.uid, next.w, next.h, b.maxW, b.maxH)
    c.auto = false
  }

  return { arranging, grid, projected, drag, grab, onMove, endMove, toggle, arrangeKey, resizeKey }
}
