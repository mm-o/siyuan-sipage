<template>
  <div class="bs-card" :data-state="state" @mouseover="onOver" @wheel.prevent="onWheel">
    <svg v-if="books.length" class="bs-shelf" :viewBox="`0 0 ${box.w} ${box.h}`">
      <g v-for="row in rows" :key="row.key">
        <!-- 底板阴影（源：rowHeight 里留的那条） -->
        <ellipse :cx="row.originX" :cy="row.baseY + 10" :rx="row.width * 0.46" :ry="9" fill="rgba(24,24,24,.07)" />

        <g v-for="item in row.items" :key="item.book.id">
          <!-- 悬停热区：一格 = pitch 宽 -->
          <rect :x="item.hitX" :y="item.topY - 16" :width="row.pitch" :height="row.bodyH + 26"
            fill="transparent" :data-bs-index="item.index" />

          <!-- 顶面：深度 (dx, −dy) -->
          <polygon :points="item.top" fill="#ffffff" stroke="#e4e4e2" stroke-width=".9" />

          <!-- 展开：先画封面（在书脊后面、按源透视斜出去，整张可见），再画黑书脊压在前面 -->
          <g v-if="item.focused" class="bs-cover" @click.stop="open(item.book)">
            <polygon :points="item.coverQuad" fill="#20202a" stroke="#dfe3e8" stroke-width=".9" />
            <image v-if="item.book.cover" :href="item.book.cover" preserveAspectRatio="xMidYMid slice"
              :clip-path="`url(#${item.clip})`" />
            <defs>
              <clipPath :id="item.clip"><polygon :points="item.coverQuad" /></clipPath>
            </defs>
          </g>

          <!-- 书脊 -->
          <rect :x="item.x" :y="item.topY" :width="row.spine" :height="row.bodyH"
            :fill="item.focused ? '#1c1c1e' : '#ffffff'" stroke="#e2e2e0" stroke-width=".9" />

          <!-- 序号（竖排）、书名（竖排）、底部圆圈 -->
          <text :x="item.x + row.spine / 2 + 2.2" :y="item.topY + 14" :font-size="row.noFs" font-weight="700"
            :fill="item.focused ? 'rgba(255,255,255,.62)' : '#b9b9b5'"
            :transform="`rotate(90 ${item.x + row.spine / 2 + 2.2} ${item.topY + 14})`">{{ item.n }}</text>
          <text :x="item.x + row.spine / 2 + 2.2" :y="item.topY + 32" :font-size="row.titleFs" font-weight="600"
            :fill="item.focused ? '#ffffff' : '#1c1d22'"
            :transform="`rotate(90 ${item.x + row.spine / 2 + 2.2} ${item.topY + 32})`">{{ short(item.book.title) }}</text>
          <circle :cx="item.x + row.spine / 2" :cy="item.topY + row.bodyH - 11" :r="row.circleR" fill="none"
            :stroke="item.focused ? 'rgba(255,255,255,.45)' : '#cdcdc8'" stroke-width=".9" />
        </g>
      </g>
    </svg>

    <div v-if="state === 'loading'" class="bs-hint" data-state="loading">{{ t("card.bookshelf.loading") }}</div>
    <div v-else-if="state === 'error'" class="bs-hint" data-state="error">{{ t("card.bookshelf.needReader") }}</div>
    <div v-else-if="!books.length" class="bs-hint" data-state="empty">{{ t("card.bookshelf.empty") }}</div>

    <div v-if="current && single" class="bs-meta">
      <b>{{ short(current.title, 18) }}</b>
      <span>{{ current.author || t("card.bookshelf.unknownAuthor") }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * 书架 —— 1:1 照 Wenku8_Flutter 的 `ArchiveShelfGeometry` 与画法（GPL-2.0，只借数值与画法，代码自写）：
 *
 *   viewport  = min(容器宽, 520)            ← maxViewportWidth 520
 *   spine     = clamp(viewport·.043, 14, 18)
 *   pitch     = spine + 11
 *   cover     = clamp(viewport·.32, 100, 128)
 *   bodyH     = (cover − 20)·166/118 + 54
 *   depth     = (cover·.66, −cover·.30)     ← 等轴测，顶面/封面都按这个斜
 *   baseY     = −cover·depthY + h·.60 + 12
 *   pull      = cover·.84                   ← 展开距离
 *   origin(w) = x − pull·dx, y = baseY − pull·dy − bodyH·.6·lift，lift = smoothstep(w)
 *
 * 展开的那本：**封面整张按透视斜出去**（不是切一刀），黑书脊压在前面；相邻书不动、不推开。
 * 交互：鼠标悬停即抽出对应书；点封面直接开书；点卡片其他位置交给思页开详情。
 */
import { computed, onBeforeUnmount, onMounted, ref } from "vue"
import { t } from "@/core/i18n"

const props = defineProps<{ size?: string; w?: number; h?: number; uid?: string; rows?: number }>()

interface EcoBook { id: string; title: string; author: string; format: string; cover: string; progress: number; status: string; readAt: number }

const root = ref<HTMLElement>()
const box = ref({ w: 288, h: 216 })
const books = ref<EcoBook[]>([])
const loaded = ref(false)
const failed = ref(false)
const focus = ref(0)

const state = computed(() => (failed.value ? "error" : !loaded.value ? "loading" : books.value.length ? "" : "empty"))
const current = computed(() => books.value[focus.value])
const rowCount = computed(() => Math.max(1, Math.min(4, props.rows ?? 1)))
const single = computed(() => rowCount.value === 1)

const pad = (n: number) => String(n).padStart(2, "0")
const short = (s: string, n = 12) => (s && s.length > n ? `${s.slice(0, n)}…` : s || "")
const clipId = (i: number) => `${props.uid || "bs"}-c${i}`

/** 一排的几何：完全照源的算法，viewport 取容器宽（封顶 520） */
const geo = computed(() => {
  const viewport = Math.min(box.value.w, 520)
  const spine = Math.min(18, Math.max(14, viewport * 0.043))
  const pitch = spine + 11
  const cover = Math.min(128, Math.max(100, viewport * 0.32))
  const bodyH = ((cover - 20) * 166) / 118 + 54
  const per = Math.max(3, Math.floor(viewport / pitch) + 1)
  const pull = cover * 0.84
  return { viewport, spine, pitch, cover, bodyH, per, pull, dx: cover * 0.66, dy: cover * 0.3 }
})

/** 整排水平位移：让焦点书落在卡宽 30% 处（源里是可滚动，这里用位移代替），且不把整排推出右边 */
const rowShift = computed(() => {
  const { spine, pitch, per } = geo.value
  const left = (box.value.w - per * pitch) / 2
  const slot = focus.value % per
  const focusedX = left + slot * pitch + (pitch - spine) / 2
  let shift = box.value.w * 0.3 - focusedX
  const lastRight = left + per * pitch + shift
  if (lastRight < box.value.w) shift += box.value.w - lastRight
  return shift
})

const rows = computed(() => {
  const { spine, pitch, bodyH, per, pull, dx, dy } = geo.value
  const shift = rowShift.value

  const list: Array<Record<string, any>> = []
  const total = books.value.length
  for (let r = 0; r < rowCount.value; r++) {
    /* 首尾相接：焦点书左右永远有书，排不会空（源的 edgeSlots 也是这个意思） */
    const anchor = (r * per + Math.floor(per / 2)) % Math.max(1, total)
    const slice = Array.from({ length: Math.min(per, total) }, (_, i) => {
      const offset = focus.value - anchor + i
      return books.value[((offset % total) + total) % total]
    })
    if (!slice.length) break
    /* 每排各自的高度：y 用「这一排的局部高度」走源的 baseY */
    const rowH = box.value.h / rowCount.value
    const baseY = rowH * (r + 0.5) + bodyH * 0.5 + (rowH - bodyH) * 0.08
    const items = slice.map((book, i) => {
      const index = (r * per + i) % Math.max(1, books.value.length)
      const focused = index === focus.value
      const weight = focused ? 1 : 0
      const p = pull * weight * (1.24 - 0.24 * weight)
      const lift = weight * weight * (3 - 2 * weight)
      const hitX = i * pitch + (box.value.w - per * pitch) / 2 + shift
      const x = hitX + (pitch - spine) / 2 - p * 0.66
      const topY = baseY + p * 0.3 - bodyH * 0.12 * lift - bodyH
      const coverQuad = `${x + spine},${topY} ${x + spine + dx},${topY - dy} ${x + spine + dx},${topY - dy + bodyH} ${x + spine},${topY + bodyH}`
      return {
        index, book, focused, n: pad(index + 1), x, hitX, topY, coverQuad, clip: clipId(index),
        top: `${x},${topY} ${x + spine * 0.62},${topY - spine * 0.3} ${x + spine + spine * 0.62},${topY - spine * 0.3} ${x + spine},${topY}`,
      }
    })
    items.sort((a, b) => (a.focused ? 1 : 0) - (b.focused ? 1 : 0))
    list.push({
      key: `r${r}`, items, bodyH, spine, pitch, baseY,
      originX: box.value.w / 2 + shift, width: geo.value.viewport,
      titleFs: Math.min(12, Math.max(7.5, spine * 0.62)),
      noFs: Math.min(8, Math.max(5.5, spine * 0.4)),
      circleR: Math.max(1.8, spine * 0.13),
    })
  }
  return list
})

function onOver(event: MouseEvent) {
  const el = (event.target as Element | null)?.closest?.("[data-bs-index]")
  const index = el ? Number((el as Element).getAttribute("data-bs-index")) : NaN
  if (!Number.isNaN(index) && index >= 0 && index < books.value.length) focus.value = index
}

function onWheel(event: WheelEvent) {
  const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY
  if (!delta) return
  const next = focus.value + (delta > 0 ? 1 : -1)
  if (next >= 0 && next < books.value.length) focus.value = next
}

/* ── 与思阅的桥 ── */
let seq = 0
async function pull() {
  const requestId = `${Date.now()}-${++seq}`
  const result = await new Promise<EcoBook[] | null>((resolve) => {
    const onBooks = (event: Event) => {
      const detail = (event as CustomEvent).detail
      if (detail?.requestId !== requestId) return
      done()
      resolve(Array.isArray(detail.books) ? detail.books : [])
    }
    const timer = window.setTimeout(() => { done(); resolve(null) }, 3000)
    const done = () => { window.clearTimeout(timer); window.removeEventListener("sireader:books", onBooks) }
    window.addEventListener("sireader:books", onBooks)
    window.dispatchEvent(new CustomEvent("sireader:request-books", { detail: { requestId } }))
  })
  if (result === null) { failed.value = true; return }
  failed.value = false
  books.value = result
  loaded.value = true
  if (focus.value > result.length - 1) focus.value = Math.max(0, result.length - 1)
}

const open = (book?: EcoBook) => {
  if (!book?.id) return
  window.dispatchEvent(new CustomEvent("sireader:open-book", { detail: { id: book.id } }))
}

let refreshTimer = 0
const refresh = () => {
  window.clearTimeout(refreshTimer)
  refreshTimer = window.setTimeout(() => void pull(), 400)
}

let ro: ResizeObserver | null = null

onMounted(() => {
  void pull()
  window.addEventListener("sireader:storage-changed", refresh)
  window.addEventListener("sireader:marks-updated", refresh)
  window.addEventListener("sireader:bookshelf-updated", refresh)
  const el = root.value
  if (el) {
    const measure = () => {
      const rect = el.getBoundingClientRect()
      if (rect.width > 0 && rect.height > 0) box.value = { w: Math.round(rect.width), h: Math.round(rect.height) }
    }
    measure()
    requestAnimationFrame(measure)
    window.setTimeout(measure, 200)
    ro = new ResizeObserver(measure)
    ro.observe(el)
  }
})

onBeforeUnmount(() => {
  window.removeEventListener("sireader:storage-changed", refresh)
  window.removeEventListener("sireader:marks-updated", refresh)
  window.removeEventListener("sireader:bookshelf-updated", refresh)
  window.clearTimeout(refreshTimer)
  ro?.disconnect()
  ro = null
})
</script>

<style scoped>
.bs-card {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #f7f7f5;
  background-image:
    linear-gradient(to right, rgba(20, 20, 20, 0.045) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(20, 20, 20, 0.045) 1px, transparent 1px);
  background-size: 42px 42px;
}
.bs-shelf {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
}
.bs-hint {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 8px;
  font-size: var(--desk-fs-caption, 11px);
  color: var(--c-text-3, #8b929b);
  text-align: center;
}
.bs-meta {
  position: absolute;
  left: 10px;
  bottom: 9px;
  display: flex;
  flex-direction: column;
  gap: 3px;
  z-index: 2;
  pointer-events: none;
}
.bs-meta::before {
  content: "";
  position: absolute;
  left: -10px;
  right: -10px;
  bottom: -9px;
  height: 40px;
  z-index: -1;
  background: linear-gradient(180deg, rgba(247, 247, 245, 0), rgba(247, 247, 245, 0.95) 62%);
}
.bs-meta b {
  font-size: 12.5px;
  font-weight: 800;
  letter-spacing: -0.2px;
  color: var(--c-text, #101114);
}
.bs-meta span {
  font-size: 9.5px;
  color: var(--c-text-3, #5b6066);
}
</style>
