<template>
  <div ref="root" class="bs-card" :data-state="state" @wheel.prevent="onWheel" @mouseover="onOver">
    <svg v-if="books.length" class="bs-shelf" :viewBox="`0 0 ${box.w} ${box.h}`">
      <g v-for="row in rows" :key="row.key">
        <g v-for="item in row.items" :key="item.book.id">
          <rect :x="item.hitX" :y="item.topY - 10" :width="g.pitch" :height="g.bookH + 18"
            fill="transparent" :data-bs-index="item.index" />
          <polygon :points="item.top" fill="#ffffff" stroke="#e4e4e2" stroke-width=".9" />
          <rect :x="item.x" :y="item.topY" :width="g.spine" :height="g.bookH" fill="#ffffff" stroke="#e2e2e0" stroke-width=".9" />
          <text :x="item.x + g.spine / 2 + 2" :y="item.topY + g.noY" :font-size="g.noFs" font-weight="700" fill="#b9b9b5"
            :transform="`rotate(90 ${item.x + g.spine / 2 + 2} ${item.topY + g.noY})`">{{ item.n }}</text>
          <text :x="item.x + g.spine / 2 + 2" :y="item.topY + g.titleY" :font-size="g.titleFs" font-weight="600" fill="#1c1d22"
            :transform="`rotate(90 ${item.x + g.spine / 2 + 2} ${item.topY + g.titleY})`">{{ short(item.book.title) }}</text>
          <circle :cx="item.x + g.spine / 2" :cy="item.topY + g.bookH - g.circleY" :r="g.circleR" fill="none"
            stroke="#cdcdc8" stroke-width=".9" />

          <!-- 展开：完整封面（118:166 等比），点它直接开书 -->
          <g v-if="item.focused" class="bs-cover" @click.stop="open(item.book)">
            <rect :x="item.x + g.spine + 2" :y="item.topY - item.lift" :width="g.coverW" :height="g.coverH"
              fill="#ffffff" stroke="#dfe3e8" stroke-width="1" />
            <image v-if="item.book.cover" :x="item.x + g.spine + 2" :y="item.topY - item.lift"
              :width="g.coverW" :height="g.coverH" :href="item.book.cover" preserveAspectRatio="xMidYMid slice" />
            <text v-else :x="item.x + g.spine + 2 + g.coverW / 2" :y="item.topY - item.lift + 20" text-anchor="middle"
              :font-size="g.titleFs + 1" font-weight="800" fill="#3a3a3c">{{ short(item.book.title, 8) }}</text>
          </g>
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
 * 书架：数据来自思阅（sireader:request-books / open-book）。
 * 书脊/封面按参考项目 Wenku8_Flutter 的比例（GPL-2.0，只借数值，代码自写）：
 *   书脊 ≈ 书高 × .097，间距 = 书脊 + 11，封面 118:166，顶面 .62/.30 投影
 * 展开的那本露**完整封面**并抬出一截：点封面直接开书；点卡片其他位置交给思页开详情。
 * `rows` > 1 时排成多排（详情弹窗用 3–4 排）。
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

/* 固定逻辑坐标系（宽度固定 520，按行数算高），最后用 slice 铺满容器 */
const g = computed(() => {
  const rows = rowCount.value
  const bookH = Math.min(206, Math.max(70, ((box.value.h - 24) / rows) * 0.9))
  const spine = Math.max(14, bookH * 0.097)
  const pitch = spine + 11
  const coverH = bookH * 0.9
  const coverW = (coverH * 118) / 166
  return {
    rows, bookH, spine, pitch, coverH, coverW,
    titleFs: Math.max(7, Math.min(12, spine * 0.6)),
    noFs: Math.max(5, Math.min(8, spine * 0.38)),
    titleY: Math.max(16, spine * 1.7),
    noY: Math.max(8, spine * 0.75),
    circleR: Math.max(1.6, spine * 0.12),
    circleY: Math.max(8, bookH * 0.06),
    topDx: spine * 0.62,
    topDy: spine * 0.3,
  }
})

const perRow = computed(() => {
  const capacity = Math.max(3, Math.floor((box.value.w - 10) / g.value.pitch))
  const want = Math.ceil(books.value.length / rowCount.value)
  return Math.max(3, Math.min(capacity, want))
})

const pad = (n: number) => String(n).padStart(2, "0")
const short = (s: string, n = 11) => (s && s.length > n ? `${s.slice(0, n)}…` : s || "")

const rows = computed(() => {
  const { spine, bookH, pitch, topDx, topDy, rows } = g.value
  const per = perRow.value
  const slot = (box.value.h - 16) / rows
  const out: Array<Record<string, any>> = []
  for (let r = 0; r < rows; r++) {
    const slice = books.value.slice(r * per, r * per + per)
    if (!slice.length) break
    const floor = 12 + r * slot + Math.min(bookH, slot * 0.94)
    const items = slice.map((book, i) => {
      const index = r * per + i
      const focused = index === focus.value
      const hitX = 5 + i * pitch
      const x = hitX + (pitch - spine) / 2
      const topY = floor - bookH
      return {
        index, book, focused, n: pad(index + 1), x, hitX, topY,
        lift: focused ? bookH * 0.16 : 0,
        top: `${x},${topY} ${x + topDx},${topY - topDy} ${x + spine + topDx},${topY - topDy} ${x + spine},${topY}`,
      }
    })
    items.sort((a, b) => (a.focused ? 1 : 0) - (b.focused ? 1 : 0))
    out.push({ key: `r${r}`, items })
  }
  return out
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
    window.setTimeout(measure, 160)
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
.bs-cover {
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
  bottom: 8px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  z-index: 2;
  pointer-events: none;
}
.bs-meta::before {
  content: "";
  position: absolute;
  left: -9px;
  right: -9px;
  bottom: -8px;
  height: 38px;
  z-index: -1;
  background: linear-gradient(180deg, rgba(247, 247, 245, 0), rgba(247, 247, 245, 0.95) 62%);
}
.bs-meta b {
  font-size: 11.5px;
  font-weight: 800;
  letter-spacing: -0.2px;
  color: var(--c-text, #101114);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.bs-meta span {
  font-size: 9px;
  color: var(--c-text-3, #5b6066);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
