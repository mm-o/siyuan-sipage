<template>
  <div ref="root" class="bs-card" :data-state="state" @wheel.prevent="onWheel">
    <svg v-if="books.length" class="bs-shelf" :viewBox="`0 0 ${box.w} ${box.h}`" :width="box.w" :height="box.h">
      <ellipse :cx="box.w / 2" :cy="g.baseY + g.cover * 0.06" :rx="box.w * 0.42" :ry="Math.max(2, box.h * 0.03)"
        fill="rgba(16,17,20,.14)" />

      <g :transform="`translate(${shiftX}, 0)`">
        <g v-for="item in painted" :key="item.book.id">
        <!-- 顶面 -->
        <polygon :points="item.top" fill="#fff" stroke="#dfe3e8" stroke-width=".6" />
        <!-- 右侧面 -->
        <polygon :points="item.side" :fill="item.focused ? '#f7f8fa' : '#f1f3f5'" stroke="#dfe3e8" stroke-width=".6" />
        <!-- 正面：书脊 or 封面 -->
        <rect :x="item.x" :y="item.topY" :width="item.faceW" :height="g.bodyH" rx="1"
          :fill="item.focused ? 'transparent' : '#fff'" stroke="#e2e5ea" stroke-width=".6" />
        <image v-if="item.focused && item.book.cover" :x="item.x" :y="item.topY" :width="item.faceW" :height="g.bodyH"
          :href="item.book.cover" preserveAspectRatio="xMidYMid slice" clip-path="none" />
        <rect v-else-if="item.focused" :x="item.x" :y="item.topY" :width="item.faceW" :height="g.bodyH"
          :fill="tint(item.book.title)" rx="1" />
        <text v-if="item.focused" :x="item.x + 5" :y="item.topY + 9" font-size="6" font-weight="700"
          fill="rgba(255,255,255,.85)">NO.{{ item.n }}</text>
        <text v-if="item.focused && showTitle && !item.book.cover" :x="item.x + item.faceW / 2" :y="item.topY + g.bodyH * 0.16"
          text-anchor="middle" :font-size="coverFont" font-weight="800" fill="#fff">{{ short(item.book.title) }}</text>

        <!-- 未抽出的书：序号 + 竖排书名（不用 template 包裹，SVG 里更稳） -->
        <text v-if="!item.focused && showNo" :x="item.x + g.spine / 2" :y="item.topY + 7" text-anchor="middle"
          :font-size="Math.max(4.5, g.spine * 0.45)" font-weight="700" fill="#b3b9c1">{{ item.n }}</text>
        <text v-if="!item.focused && showSpineText" :x="item.x + g.spine / 2" :y="item.topY + 14"
          text-anchor="start" :font-size="spineFont" font-weight="600" fill="#101114"
          :transform="`rotate(90 ${item.x + g.spine / 2} ${item.topY + 14})`">{{ short(item.book.title) }}</text>
      </g>
      </g>
    </svg>

    <div v-if="state === 'loading'" class="bs-hint" data-state="loading">{{ t("card.bookshelf.loading") }}</div>
    <div v-else-if="state === 'error'" class="bs-hint" data-state="error">
      <span>{{ t("card.bookshelf.needReader") }}</span>
    </div>
    <div v-else-if="!books.length" class="bs-hint" data-state="empty">
      <span>{{ t("card.bookshelf.empty") }}</span>
    </div>

    <div v-if="current && showMeta" class="bs-meta" @click.stop="open(current)">
      <div class="bs-meta-text">
        <b>{{ short(current.title, 14) }}</b>
        <span v-if="showAuthor">{{ current.author || t("card.bookshelf.unknownAuthor") }}</span>
      </div>
      <i>↗</i>
    </div>
    <div v-if="books.length > 1 && showPager" class="bs-pager">
      <button type="button" @click.stop="step(-1)">‹</button>
      <span><b>{{ pad(focus + 1) }}</b> / {{ books.length }}</span>
      <button type="button" @click.stop="step(1)">›</button>
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * 书架卡：数据来自思阅（`sireader:request-books` 事件桥），画法是等轴测 2.5D。
 * 视觉参考 Wenku8_Flutter（GPL-2.0）的**比例与投影数值**，实现为独立代码：
 *   depthX .66 / depthY .30、书脊 14、封面 100、书体高 (cover-20)*166/118+54、抽出距离 cover*.84
 * 所有尺寸按卡片像素重算，所以 4×4 到 12×12 都成立。
 */
import { computed, onBeforeUnmount, onMounted, ref } from "vue"
import { t } from "@/core/i18n"

const props = defineProps<{ size?: string; w?: number; h?: number; uid?: string }>()

interface EcoBook { id: string; title: string; author: string; format: string; cover: string; progress: number; status: string; readAt: number }

const root = ref<HTMLElement>()
const box = ref({ w: 200, h: 160 })
const books = ref<EcoBook[]>([])
const loaded = ref(false)
const failed = ref(false)
const focus = ref(0)

let ro: ResizeObserver | null = null

const state = computed(() => (failed.value ? "error" : !loaded.value ? "loading" : books.value.length ? "" : "empty"))
const current = computed(() => books.value[focus.value])

/* ── 尺寸 → 几何（全部由卡片像素推） ───────────────── */
const g = computed(() => {
  const { w, h } = box.value
  const k = Math.min(1.3, Math.max(0.45, h / 220))
  const spine = Math.min(16, Math.max(8, 13 * k))
  const cover = Math.min(62 * k, w * 0.34)
  const pitch = spine + Math.max(4, 5 * k)
  const bodyH = Math.min(h * 0.66, (cover - 10 * k) * 1.407 + 26 * k)
  const dx = spine * 2.1
  const dy = spine * 0.5
  const pull = cover * 0.7
  const baseY = Math.min(h * 0.72, h - 26 * k)
  const per = Math.max(3, Math.min(14, Math.floor(w / (pitch * 1.35))))
  return { k, spine, cover, pitch, bodyH, dx, dy, pull, baseY, per }
})

const showTitle = computed(() => box.value.h >= 130)
const showAuthor = computed(() => box.value.h >= 190)
const showMeta = computed(() => box.value.h >= 130)
const showPager = computed(() => box.value.h >= 170)
const showNo = computed(() => g.value.spine >= 5)
const showSpineText = computed(() => g.value.spine >= 9.2)
const spineFont = computed(() => Math.min(10, Math.max(5.5, g.value.spine * 0.58)))
const coverFont = computed(() => Math.min(13, Math.max(7, g.value.cover * 0.13)))

/** 每本书的三块面 + 位置（远的先画，焦点最后画，保证在最上层） */
const painted = computed(() => {
  const { spine, cover, pitch, bodyH, dx, dy, pull, baseY, per } = g.value
  const w = box.value.w
  const cx = w / 2
  const total = books.value.length
  const start = Math.max(0, Math.min(total - per, focus.value - Math.floor(per / 2)))
  const list: Array<Record<string, any>> = []

  /* 焦点书固定落在卡宽 32% 处：靠近头尾时整排右移/左移，避免被裁掉 */
  const slotX = (i: number) => cx + (i - per / 2 + 0.5) * pitch

  for (let i = 0; i < per; i++) {
    const index = start + i
    const book = books.value[index]
    if (!book) continue
    const focused = index === focus.value
    const push = index > focus.value ? cover * 0.55 : index < focus.value ? -cover * 0.5 : 0
    const x = slotX(i) - spine / 2 + push
    const weight = focused ? 1 : Math.max(0, 1 - Math.abs(index - focus.value) * 0.5)
    const fx = focused ? x - pull * 0.66 : x - pull * 0.1 * weight * 0.66
    const fy = focused ? baseY + pull * 0.3 : baseY + pull * 0.03 * weight
    const faceW = focused ? cover : spine
    const topY = fy - bodyH
    list.push({
      index, book, focused, n: pad(index + 1), x: fx, topY, faceW,
      top: `${fx},${topY} ${fx + dx},${topY - dy} ${fx + faceW + dx},${topY - dy} ${fx + faceW},${topY}`,
      side: `${fx + faceW},${topY} ${fx + faceW + dx},${topY - dy} ${fx + faceW + dx},${fy - dy} ${fx + faceW},${fy}`,
    })
  }
  /* 远的先画：|index - focus| 大的先，焦点最后 */
  return list.sort((a, b) => Math.abs(b.index - focus.value) - Math.abs(a.index - focus.value))
})

/** 整排平移：让焦点书左边落在卡宽 32% 处（头尾书不会被裁掉） */
const shiftX = computed(() => {
  const focused = painted.value.find((item) => item.focused)
  const target = box.value.w * 0.32
  return focused ? target - focused.x : 0
})

const pad = (n: number) => String(n).padStart(2, "0")
const short = (s: string, n = 12) => (s && s.length > n ? `${s.slice(0, n)}…` : s || "")
const tint = (title: string) => {
  const palette = ["#d4608c", "#6c9cd6", "#dfa04a", "#55b889", "#8a73d7", "#c2705a"]
  let hash = 0
  for (let i = 0; i < (title || "").length; i++) hash = (hash * 31 + title.charCodeAt(i)) % 9973
  return palette[hash % palette.length]
}

/* ── 与思阅的桥 ─────────────────────────────── */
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

function step(delta: number) {
  const next = focus.value + delta
  if (next < 0 || next >= books.value.length) return
  focus.value = next
}

function onWheel(event: WheelEvent) {
  const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY
  if (!delta) return
  event.preventDefault()
  step(delta > 0 ? 1 : -1)
}

let refreshTimer = 0
const refresh = () => {
  window.clearTimeout(refreshTimer)
  refreshTimer = window.setTimeout(() => void pull(), 400)
}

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
  cursor: pointer;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.5), rgba(240, 243, 247, 0.28));
}
.bs-card::after {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: 0.5;
  background-image:
    linear-gradient(to right, rgba(16, 17, 20, 0.05) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(16, 17, 20, 0.05) 1px, transparent 1px);
  background-size: 46px 46px;
}
.bs-shelf {
  position: absolute;
  inset: 0;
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
  left: 9px;
  right: 9px;
  bottom: 7px;
  display: flex;
  align-items: flex-end;
  gap: 6px;
  z-index: 2;
}
.bs-meta::before {
  content: "";
  position: absolute;
  left: -9px;
  right: -9px;
  bottom: -7px;
  height: 40px;
  z-index: -1;
  background: linear-gradient(180deg, rgba(250, 251, 252, 0), rgba(250, 251, 252, 0.92) 60%);
}
.bs-meta-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.bs-meta-text b {
  font-size: 11.5px;
  font-weight: 800;
  letter-spacing: -0.2px;
  color: var(--c-text, #101114);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.bs-meta-text span {
  font-size: 9px;
  color: var(--c-text-3, #5b6066);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.bs-meta i {
  margin-left: auto;
  font-style: normal;
  font-size: 12px;
  color: var(--c-text, #101114);
}
.bs-pager {
  position: absolute;
  right: 8px;
  bottom: 22px;
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 8px;
  color: var(--c-text-3, #9ba1a7);
  z-index: 2;
}
.bs-pager b {
  color: var(--c-text, #101114);
  font-size: 9px;
}
.bs-pager button {
  padding: 0 2px;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
</style>
