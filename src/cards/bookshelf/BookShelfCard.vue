<template>
  <div ref="root" class="bs-card" :data-state="state" @wheel.prevent="onWheel" @mouseleave="hover(-1)">
    <svg v-if="books.length" class="bs-shelf" :viewBox="`0 0 ${box.w} ${box.h}`" :width="box.w" :height="box.h">
      <g :transform="`translate(${view.x}, ${view.y}) scale(${view.k})`">
        <ellipse :cx="refW / 2" :cy="baseY + 8" :rx="refW * 0.47" :ry="12" fill="rgba(20,20,20,.10)" />

        <g :transform="`translate(${rowShift}, 0)`">
        <g v-for="item in painted" :key="item.book.id" class="bs-book" @mouseenter="hover(item.index)">
          <!-- 悬停热区：整格都可命中，鼠标扫过去就换书 -->
          <rect :x="item.hitX" :y="item.topY - 8" :width="pitch" :height="bodyH + 30" fill="transparent" />

          <!-- 顶面（薄薄一条，表示书厚） -->
          <polygon :points="item.top" fill="#ffffff" stroke="#e4e4e2" stroke-width=".9" />

          <!-- 书脊：白纸；焦点那本变黑 -->
          <rect :x="item.x" :y="item.topY" :width="spine" :height="bodyH"
            :fill="item.focused ? '#1d1d1f' : '#ffffff'" stroke="#e2e2e0" stroke-width=".9" />

          <!-- 焦点的封面：从书脊右边斜着露出来（等轴测，不是平面贴图） -->
          <template v-if="item.focused">
            <polygon :points="item.coverQuad" :fill="item.book.cover ? '#2a2a2c' : '#3a3a3c'" stroke="#e2e2e0" stroke-width=".9" />
            <image v-if="item.book.cover" :href="item.book.cover" preserveAspectRatio="xMidYMid slice"
              :clip-path="`url(#${clipId(item.index)})`" />
            <defs>
              <clipPath :id="clipId(item.index)">
                <polygon :points="item.coverQuad" />
              </clipPath>
            </defs>
          </template>

          <!-- 书脊文字：序号（竖排）+ 书名（竖排）+ 底部圆圈 -->
          <text :x="item.x + spine / 2 + 2.2" :y="item.topY + 15" :font-size="7.4" font-weight="700"
            :fill="item.focused ? 'rgba(255,255,255,.72)' : '#b9b9b5'"
            :transform="`rotate(90 ${item.x + spine / 2 + 2.2} ${item.topY + 15})`">{{ item.n }}</text>
          <text :x="item.x + spine / 2 + 2.2" :y="item.topY + 34" :font-size="11.5" font-weight="600"
            :fill="item.focused ? '#ffffff' : '#1c1d22'"
            :transform="`rotate(90 ${item.x + spine / 2 + 2.2} ${item.topY + 34})`">{{ short(item.book.title) }}</text>
          <circle :cx="item.x + spine / 2" :cy="item.topY + bodyH - 11" r="2.4" fill="none"
            :stroke="item.focused ? 'rgba(255,255,255,.55)' : '#cdcdc8'" stroke-width=".9" />
        </g>
        </g>
      </g>
    </svg>

    <div v-if="state === 'loading'" class="bs-hint" data-state="loading">{{ t("card.bookshelf.loading") }}</div>
    <div v-else-if="state === 'error'" class="bs-hint" data-state="error">{{ t("card.bookshelf.needReader") }}</div>
    <div v-else-if="!books.length" class="bs-hint" data-state="empty">{{ t("card.bookshelf.empty") }}</div>

    <div v-if="current && showMeta" class="bs-meta" @click.stop="open(current)">
      <div class="bs-meta-text">
        <b>{{ short(current.title, 16) }}</b>
        <span v-if="showAuthor">{{ current.author || t("card.bookshelf.unknownAuthor") }}</span>
      </div>
      <i>↗</i>
    </div>
    <div v-if="books.length > 1 && showPager" class="bs-pager">
      <b>{{ pad(focus + 1) }}</b> / {{ books.length }}
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * 书架卡：数据来自思阅（`sireader:request-books` 事件桥），画法照 Wenku8_Flutter 的
 * `ArchiveShelfGeometry`（GPL-2.0，只用数值规律，代码自写）：
 *   depthX .66 / depthY −.30 · spine clamp(w·.043,14,18) · pitch spine+11
 *   cover clamp(w·.32,100,128) · bodyH (cover−20)·166/118+54 · pull cover·.84
 * 交互：鼠标悬停即抽出对应书（不点、不按方向键），点击封面/标题打开。
 */
import { computed, onBeforeUnmount, onMounted, ref } from "vue"
import { t } from "@/core/i18n"

const props = defineProps<{ size?: string; w?: number; h?: number; uid?: string }>()

interface EcoBook { id: string; title: string; author: string; format: string; cover: string; progress: number; status: string; readAt: number }

const refW = 520
const refH = 300
const depthX = 0.66
const depthY = -0.3
const spine = 18
const pitch = 29
const cover = 128
const bodyH = ((cover - 20) * 166) / 118 + 54
const topDx = spine * 0.62               // 书脊顶面的横向投影（薄薄一条）
const topDy = spine * 0.3                // 书脊顶面的纵向投影
const pullDistance = cover * 0.84
const baseY = -cover * depthY + refH * 0.6 + 12

const root = ref<HTMLElement>()
const box = ref({ w: 288, h: 216 })
const books = ref<EcoBook[]>([])
const loaded = ref(false)
const failed = ref(false)
const focus = ref(0)
let hovered = false

let ro: ResizeObserver | null = null

const state = computed(() => (failed.value ? "error" : !loaded.value ? "loading" : books.value.length ? "" : "empty"))
const current = computed(() => books.value[focus.value])

const view = computed(() => {
  const k = Math.min(box.value.w / refW, box.value.h / (refH + 46))
  return { k, x: (box.value.w - refW * k) / 2, y: (box.value.h - refH * k) / 2 + 4 * k }
})

const showMeta = computed(() => box.value.h >= 120)
const showAuthor = computed(() => box.value.h >= 175)
const showPager = computed(() => box.value.h >= 150)

const pad = (n: number) => String(n).padStart(2, "0")
const short = (s: string, n = 11) => (s && s.length > n ? `${s.slice(0, n)}…` : s || "")
const clipId = (i: number) => `${props.uid || "bs"}-clip-${i}`

const rowShift = computed(() => {
  const per = Math.ceil(refW / pitch) + 3
  const total = books.value.length
  const start = Math.max(0, Math.min(Math.max(0, total - per), focus.value - Math.floor(per / 2)))
  const focusedSlot = pitch / 2 + (focus.value - start) * pitch
  let shift = refW * 0.30 - (focusedSlot - spine / 2 - pullDistance * depthX * 0.16)
  /* 末尾几本时整排不该被抽空：把最后一格顶到卡右边 */
  const drawn = Math.min(per, total)
  const lastRight = shift + pitch / 2 + (drawn - 1) * pitch + spine / 2
  if (lastRight < refW) shift += refW - lastRight
  return shift
})

const painted = computed(() => {
  const per = Math.ceil(refW / pitch) + 3
  const total = books.value.length
  const start = Math.max(0, Math.min(Math.max(0, total - per), focus.value - Math.floor(per / 2)))
  const list: Array<Record<string, any>> = []

  for (let i = 0; i < per; i++) {
    const index = start + i
    const book = books.value[index]
    if (!book) continue
    const focused = index === focus.value
    const slot = pitch / 2 + i * pitch
    /* 抽出的距离与抬起：weight=1 时走满，用源的曲线 */
    const weight = focused ? 1 : 0
    const pull = pullDistance * weight * (1.24 - 0.24 * weight)
    const lift = weight * weight * (3 - 2 * weight)
    const x = slot - spine / 2 - pull * depthX * 0.16
    const bottom = baseY + pull * 0.3 - bodyH * 0.62 * lift
    const topY = bottom - bodyH
    /* 封面：从书脊右侧沿深度方向斜出去 */
    const cw = cover * 0.42
    const cq = `${x + spine},${topY} ${x + spine + cw},${topY - cw * 0.3} ${x + spine + cw},${topY - cw * 0.3 + bodyH} ${x + spine},${topY + bodyH}`
    list.push({
      index, book, focused, n: pad(index + 1), x, topY, hitX: slot - pitch / 2,
      top: `${x},${topY} ${x + topDx},${topY - topDy} ${x + spine + topDx},${topY - topDy} ${x + spine},${topY}`,
      coverQuad: cq,
    })
  }
  return list.sort((a, b) => Math.abs(b.index - focus.value) - Math.abs(a.index - focus.value))
})

/* ── 悬停即选（不遮挡、不跳动，鼠标扫到哪本就抽哪本） ── */
function hover(index: number) {
  if (index < 0) { hovered = false; return }
  hovered = true
  if (index !== focus.value && index >= 0 && index < books.value.length) focus.value = index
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
  void hovered
})
</script>

<style scoped>
.bs-card {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  cursor: default;
  background: #f7f7f5;
  background-image:
    linear-gradient(to right, rgba(20, 20, 20, 0.045) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(20, 20, 20, 0.045) 1px, transparent 1px);
  background-size: 42px 42px;
}
.bs-shelf {
  position: absolute;
  inset: 0;
  display: block;
}
.bs-book {
  cursor: pointer;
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
  height: 38px;
  z-index: -1;
  background: linear-gradient(180deg, rgba(247, 247, 245, 0), rgba(247, 247, 245, 0.94) 62%);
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
  right: 9px;
  bottom: 26px;
  font-size: 8px;
  color: #b8b8b4;
  letter-spacing: 0.4px;
  z-index: 2;
}
.bs-pager b {
  color: #4a4a48;
  font-size: 9px;
}
</style>
