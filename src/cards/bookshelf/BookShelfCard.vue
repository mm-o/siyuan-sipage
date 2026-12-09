<template>
  <div
    ref="root"
    class="bs-card"
    :class="{ 'desk-pane is-solo': detail }"
    :data-state="state"
    :data-mode="detail ? 'detail' : 'card'"
  >
    <!-- 分组：只在弹窗里出现 -->
    <div v-if="chips" class="bs-chips" @pointerdown.stop @click.stop>
      <button :class="{ 'is-on': !inst.group }" @click="pick('')">{{ t("card.bookshelf.allGroups") }}</button>
      <button v-for="g in groups" :key="g.id" :class="{ 'is-on': inst.group === g.id }" @click="pick(g.id)">
        {{ g.name }}<i>{{ g.count }}</i>
      </button>
    </div>

    <div class="bs-stage" :style="{ height: `${L.stage}px` }" @click.stop>
      <div v-if="books.length" class="bs-rows" :style="{ gap: `${L.gap}px` }">
        <svg
          v-for="(row, ri) in rows"
          :key="ri"
          class="bs-shelf"
          :viewBox="`0 0 ${L.W} ${L.rowH}`"
          :style="{ height: `${L.rowH}px` }"
          @mousemove="onMove(ri, $event)"
          @click="onRowClick(ri, $event)"
        >
          <defs>
            <linearGradient
              v-for="v in row.vols"
              :id="`${uid}-${ri}-${v.index}`"
              :key="`g-${ri}-${v.index}`"
              x1="0" y1="0" x2=".55" y2="1"
            >
              <stop offset="0" :stop-color="v.stops[0]" />
              <stop offset=".55" :stop-color="v.stops[1]" />
              <stop offset="1" :stop-color="v.stops[2]" />
            </linearGradient>
            <linearGradient :id="`${uid}-${ri}-top`" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" class="bs-stop-a" />
              <stop offset="1" class="bs-stop-b" />
            </linearGradient>
            <linearGradient :id="`${uid}-${ri}-shade`" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" class="bs-shade-a" />
              <stop offset=".16" class="bs-shade-hi" />
              <stop offset=".55" class="bs-shade-mid" />
              <stop offset="1" class="bs-shade-b" />
            </linearGradient>
          </defs>

          <!-- 极简玻璃层板托底（贴在书脚下方，确保完全在 viewBox 内） -->
          <line
            class="bs-rail"
            :x1="Math.max(10, row.left - 16)"
            :y1="L.railLineY"
            :x2="Math.min(L.W - 10, row.right + 16)"
            :y2="L.railLineY"
          />

          <!-- 每本三面（与思阅 ShelfWall.vue 一致）：封面 → 顶面 → 书脊 -->
          <g
            v-for="v in row.vols"
            :key="v.index"
            class="bs-vol"
            :class="{ 'is-pulled': v.pulled }"
            :style="{ transform: `translate(${v.sx}px, ${v.sy}px)` }"
          >
            <g :transform="`matrix(${DEPTH_X},${DEPTH_Y},0,1,${L.spine},${L.spine * 0.1})`" class="bs-cover">
              <rect :width="L.cover" :height="L.bodyH" :fill="`url(#${uid}-${ri}-${v.index})`" />
              <image
                v-if="v.book.cover"
                :href="v.book.cover"
                :width="L.cover"
                :height="L.bodyH"
                preserveAspectRatio="xMidYMid slice"
              />
              <template v-else>
                <rect :x="L.cover * 0.08" :y="L.cover * 0.11" :width="L.cover * 0.62" height=".9" class="bs-cv-line" />
                <text
                  v-for="(ch, ci) in v.coverChars"
                  :key="`c-${ci}`"
                  class="bs-cv-title"
                  :x="L.cover * 0.24"
                  :y="L.cover * 0.24 + ci * v.coverFs * 1.14"
                  :font-size="v.coverFs"
                >{{ ch }}</text>
              </template>
            </g>

            <polygon class="bs-top" :points="L.topPoints" :fill="`url(#${uid}-${ri}-top)`" />

            <g transform="matrix(1,.1,0,1,0,0)" class="bs-spine" :data-bs-index="v.index" :data-bs-focus="v.pulled ? '1' : null">
              <rect :width="L.spine" :height="L.bodyH" class="bs-spine-bg" />
              <rect :width="L.spine" :height="L.bodyH" :fill="`url(#${uid}-${ri}-shade)`" />
              <text class="bs-num" :x="L.spine / 2" :y="v.numY" :font-size="v.numFs" text-anchor="middle">{{ v.code }}</text>
              <text
                v-for="(ch, ci) in v.chars"
                :key="ci"
                class="bs-ink"
                :x="L.spine / 2"
                :y="v.titleY + ci * v.lineH"
                :font-size="v.fs"
                :transform="v.rot[ci] ? `rotate(${v.rot[ci]} ${L.spine / 2} ${v.titleY + ci * v.lineH})` : undefined"
                text-anchor="middle"
                dominant-baseline="central"
              >{{ ch }}</text>
            </g>
          </g>
        </svg>
      </div>

      <p v-if="state === 'loading'" class="bs-hint" data-state="loading">{{ t("card.bookshelf.loading") }}</p>
      <p v-else-if="state === 'error'" class="bs-hint" data-state="error">{{ t("card.bookshelf.needReader") }}</p>
      <p v-else-if="!books.length" class="bs-hint" data-state="empty">{{ t("card.bookshelf.empty") }}</p>
    </div>

    <footer v-if="L.cap && current" class="bs-meta" :style="{ height: `${L.cap}px` }">
      <b class="bs-title">{{ short(current.title, detail ? 34 : 15) }}</b>
      <span v-if="showSub" class="bs-sub">{{ sub }}</span>
      <div v-if="showPager" class="bs-pager">
        <button :disabled="focus <= 0" :aria-label="t('card.bookshelf.prev')" @click.stop="step(-1)">‹</button>
        <b>{{ code }}</b>
        <span>/ {{ books.length }}</span>
        <button :disabled="focus >= books.length - 1" :aria-label="t('card.bookshelf.next')" @click.stop="step(1)">›</button>
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
/**
 * 书架 —— 直接对齐同级思阅插件 `ShelfWall.vue` 的等轴测书架画法与几何公式。
 *
 * 每排按 `SAFE_ROW_H`（含对称弧度与微抖动）精确缩放，CSS transform 平滑抽出，
 * 彻底杜绝任何尺寸下底部书脚被裁切，且零 rAF 轮询开销。
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue"
import { t } from "@/core/i18n"
import { stateOf } from "@/core/store"
import { observeSize } from "@/ui/observe"
import {
  CONTENT_TOP,
  DEPTH_X,
  DEPTH_Y,
  REF,
  SAFE_ROW_H,
  bookJitter,
  clamp,
  coverStops,
  origin,
  railY,
  weightOf,
} from "./geometry"

const props = defineProps<{ size?: string; w?: number; h?: number; uid?: string; mode?: string }>()

interface EcoBook {
  id: string
  title: string
  author: string
  cover: string
  status: string
}
interface EcoGroup {
  id: string
  name: string
  count: number
}

const STATUS: Record<string, string> = { unread: "statusUnread", reading: "statusReading", finished: "statusFinished" }
const f1 = (v: number) => (Number.isFinite(v) ? v.toFixed(1) : "0")
const short = (s: string, n = 15) => (s && s.length > n ? `${s.slice(0, n)}…` : s || "")

const root = ref<HTMLElement>()
const box = ref({ w: 360, h: 220 })
const books = ref<EcoBook[]>([])
const groups = ref<EcoGroup[]>([])
const state = ref<"loading" | "error" | "empty" | "">("loading")
const inst = stateOf<{ group: string }>(props.uid || "bookshelf-preview", { group: "" })

const focus = ref(0)
const pulled = ref(0)
const pageStart = ref(0)

const uid = (props.uid || "bs").replace(/[^\w-]/g, "")
const detail = computed(() => props.mode === "detail")
const current = computed(() => books.value[clamp(pulled.value, 0, books.value.length - 1)])
const code = computed(() => String(clamp(pulled.value, 0, books.value.length - 1) + 1).padStart(2, "0"))
const chips = computed(() => detail.value && groups.value.length > 0)
const sub = computed(() => {
  const b = current.value
  if (!b) return ""
  const st = STATUS[b.status || ""]
  const who = [detail.value ? "" : groups.value.find((g) => g.id === inst.group)?.name, b.author || t("card.bookshelf.unknownAuthor")]
  return [...who, st ? t(`card.bookshelf.${st}`) : ""].filter(Boolean).join(" · ")
})

/** 按容器宽高与排数精确求缩放系数 k，保证全部书排与书脚 100% 落在 stage 内 */
const L = computed(() => {
  const W = Math.max(120, box.value.w)
  const H = Math.max(80, box.value.h)
  const n = books.value.length
  const cap = detail.value ? (H >= 280 ? 52 : 0) : H >= 170 && W >= 150 ? 32 : H >= 135 ? 24 : 0
  const chipH = detail.value && groups.value.length ? 36 : 0
  const stage = Math.max(48, H - cap - chipH)

  /* 弹窗或高卡片自动支持多排，其余按单排铺满 */
  const wantRows = detail.value ? clamp(Math.floor(stage / 210), 1, 3) : stage / W > 0.95 ? 2 : 1
  const gap = wantRows > 1 ? 6 : 0
  const rowH = Math.max(40, (stage - (wantRows - 1) * gap) / wantRows)
  const k = clamp(Math.min((rowH - 8) / SAFE_ROW_H, W / 260), 0.14, 1)

  const pitch = REF.pitch * k
  const footK = REF.footprint * k
  const padL = Math.abs(origin(1).x) * k
  const usable = Math.max(footK, W - padL * 1.8)
  const per = Math.max(1, Math.floor((usable - footK) / pitch) + 1)
  const rowCount = Math.min(wantRows, Math.max(1, Math.ceil(n / per)))
  const actualRowH = Math.max(40, (stage - (rowCount - 1) * gap) / rowCount)
  const actualK = clamp(Math.min((actualRowH - 8) / SAFE_ROW_H, W / 260), 0.14, 1)

  const sp = REF.spine * actualK
  const pt = REF.pitch * actualK
  const cv = REF.cover * actualK
  const bh = REF.bodyH * actualK
  const dX = REF.dx * actualK
  const dY = REF.dy * actualK
  const fK = REF.footprint * actualK
  const pL = Math.abs(origin(1).x) * actualK
  const top = Math.max(4, (actualRowH - SAFE_ROW_H * actualK) / 2)
  const railLineY = Math.min(actualRowH - 3, top + (REF.baseY - CONTENT_TOP + REF.bodyH + REF.spine * 0.1 + 14) * actualK)
  const topPoints = [[0, 0], [dX, dY], [sp + dX, sp * 0.1 + dY], [sp, sp * 0.1]]
    .map(([x, y]) => `${f1(x)},${f1(y)}`)
    .join(" ")

  return {
    W,
    cap,
    stage,
    gap,
    rowH: actualRowH,
    rowCount,
    per,
    block: per * rowCount,
    k: actualK,
    spine: sp,
    pitch: pt,
    cover: cv,
    bodyH: bh,
    footK: fK,
    padL: pL,
    top,
    railLineY,
    topPoints,
  }
})

const startOf = (f: number) => clamp(f - Math.floor(L.value.block / 2), 0, Math.max(0, books.value.length - L.value.block))
const showSub = computed(() => L.value.cap >= 24 && (detail.value || box.value.w >= 190))
const showPager = computed(() => books.value.length > 1 && L.value.cap >= 24)

interface ShelfRow {
  startIdx: number
  left: number
  right: number
  vols: Array<{
    index: number
    pulled: boolean
    book: EcoBook
    code: string
    stops: [string, string, string]
    coverChars: string[]
    coverFs: number
    chars: string[]
    rot: number[]
    fs: number
    numFs: number
    lineH: number
    numY: number
    titleY: number
    sx: number
    sy: number
  }>
}

const rows = computed<ShelfRow[]>(() => {
  const g = L.value
  const list = books.value
  if (!list.length) return []

  const fs = clamp(g.spine * 0.82, 4.4, 9)
  const lineH = fs * 1.12
  const numFs = clamp((g.spine - 1.6) / 1.32, 3.4, 7.8)
  const numY = Math.max(numFs + 1, 8.4 * g.k)
  const textTop = numY + g.k * 1.2
  const room = Math.max(0, g.bodyH - g.k * 1.2 - textTop)
  const fits = Math.max(0, Math.min(12, Math.floor(room / lineH)))
  const coverFs = Math.max(6, g.cover * 0.13)

  const out: ShelfRow[] = []
  for (let r = 0; r < g.rowCount; r++) {
    const startIdx = pageStart.value + r * g.per
    const slice = list.slice(startIdx, startIdx + g.per)
    if (!slice.length) break

    const fullW = (slice.length - 1) * g.pitch + g.footK
    const left = Math.max(g.padL * 0.65, (g.W - fullW) / 2)
    const right = left + fullW
    const half = (slice.length - 1) / 2
    const localPull = pulled.value - startIdx
    const rowActive = localPull >= 0 && localPull < slice.length

    const vols = slice.map((book, ci) => {
      const idx = startIdx + ci
      const w = rowActive ? weightOf(ci - localPull) : 0
      const o = origin(w)
      const arc = (railY(ci - half) + bookJitter(book.title || "")) * g.k
      const sx = Math.max(2, left + ci * g.pitch + o.x * g.k)
      const sy = g.top + (o.y - CONTENT_TOP) * g.k + arc
      const glyphs = Array.from(book.title || "")
      const chars = fits < 2 ? [] : glyphs.length <= fits ? glyphs : [...glyphs.slice(0, fits - 1), "…"]
      const rot = chars.map((ch) => (/[\u4e00-\u9fa50-9]/.test(ch) ? 0 : 90))
      const titleY = textTop + Math.max(0, (room - chars.length * lineH) / 2) + fs * 0.88

      return {
        index: idx,
        pulled: idx === pulled.value,
        book,
        code: String(idx + 1).padStart(2, "0"),
        stops: coverStops(book.title || ""),
        coverChars: glyphs.slice(0, 7),
        coverFs,
        chars,
        rot,
        fs,
        numFs,
        lineH,
        numY,
        titleY,
        sx: Number(f1(sx)),
        sy: Number(f1(sy)),
      }
    })
    out.push({ startIdx, left, right, vols })
  }
  return out
})

const step = (d: number) => {
  const n = books.value.length
  if (!n) return
  focus.value = clamp(focus.value + d, 0, n - 1)
  pageStart.value = startOf(focus.value)
  pulled.value = focus.value
}

function hitRow(ri: number, e: MouseEvent) {
  const row = rows.value[ri]
  if (!row?.vols.length) return null
  const rect = (e.currentTarget as SVGSVGElement).getBoundingClientRect()
  const x = ((e.clientX - rect.left) / rect.width) * L.value.W
  const y = ((e.clientY - rect.top) / rect.height) * L.value.rowH

  const bySpine = row.vols.find((v) => x >= v.sx && x <= v.sx + L.value.spine && y >= v.sy && y <= v.sy + L.value.bodyH)
  if (bySpine) return bySpine
  const byCover = row.vols.find((v) => v.pulled && x >= v.sx - 2 && x <= v.sx + L.value.cover && y >= v.sy - 12 && y <= v.sy + L.value.bodyH)
  if (byCover) return byCover
  const ci = clamp(Math.floor((x - row.left) / L.value.pitch), 0, row.vols.length - 1)
  return row.vols[ci]
}

function onMove(ri: number, e: MouseEvent) {
  const hit = hitRow(ri, e)
  if (hit && hit.index !== pulled.value) pulled.value = hit.index
}

function onRowClick(ri: number, e: MouseEvent) {
  const hit = hitRow(ri, e)
  if (!hit) return
  if (hit.index === pulled.value) open(hit.book)
  else pulled.value = hit.index
}

/* ── 与思阅的桥 ── */

const open = (book?: EcoBook) => {
  if (book?.id) window.dispatchEvent(new CustomEvent("sireader:open-book", { detail: { id: book.id } }))
}

let seq = 0
function ask(group: string) {
  const requestId = `${Date.now()}-${++seq}`
  return new Promise<{ books: EcoBook[]; groups: EcoGroup[] } | null>((resolve) => {
    const onBooks = (event: Event) => {
      const d = (event as CustomEvent).detail
      if (d?.requestId !== requestId) return
      finish()
      resolve({ books: d.books || [], groups: d.groups || [] })
    }
    const finish = () => {
      window.clearTimeout(timer)
      window.removeEventListener("sireader:books", onBooks)
    }
    const timer = window.setTimeout(() => {
      finish()
      resolve(null)
    }, 3000)
    window.addEventListener("sireader:books", onBooks)
    window.dispatchEvent(new CustomEvent("sireader:request-books", { detail: { requestId, group } }))
  })
}

async function pull() {
  const data = await ask(inst.group)
  state.value = data ? (data.books.length ? "" : "empty") : "error"
  if (!data) return
  groups.value = data.groups
  books.value = data.books
  if (!data.books.length) return
  focus.value = clamp(focus.value, 0, data.books.length - 1)
  pageStart.value = startOf(focus.value)
  pulled.value = focus.value
}

const pick = (id: string) => {
  if (inst.group !== id) inst.group = id
}
watch(() => inst.group, () => void pull())

let refreshTimer = 0
const refresh = () => {
  window.clearTimeout(refreshTimer)
  refreshTimer = window.setTimeout(() => void pull(), 400)
}

let unobserve: (() => void) | null = null

onMounted(() => {
  void pull()
  window.addEventListener("sireader:storage-changed", refresh)
  window.addEventListener("sireader:marks-updated", refresh)
  window.addEventListener("sireader:bookshelf-updated", refresh)
  if (root.value) {
    unobserve = observeSize(root.value, (w, h) => {
      if (w > 0 && h > 0) box.value = { w: Math.round(w), h: Math.round(h) }
    })
  }
})

onBeforeUnmount(() => {
  window.removeEventListener("sireader:storage-changed", refresh)
  window.removeEventListener("sireader:marks-updated", refresh)
  window.removeEventListener("sireader:bookshelf-updated", refresh)
  window.clearTimeout(refreshTimer)
  unobserve?.()
  unobserve = null
})
</script>

<style scoped>
.bs-card {
  --bs-paper: #fefdf8; /* css-literal-ok */
  --bs-spine: #f2f0e9; /* css-literal-ok */
  --bs-top-a: #e3dfd3; /* css-literal-ok */
  --bs-top-b: #fefdf8; /* css-literal-ok */
  --bs-line: #9a927f; /* css-literal-ok */
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: color-mix(in srgb, var(--c-content-fill) 62%, transparent);
  user-select: none;
}
.bs-stage {
  position: relative;
  flex: 0 0 auto;
  min-height: 0;
  overflow: hidden;
}
.bs-rows {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
}
.bs-shelf {
  display: block;
  width: 100%;
  flex: 0 0 auto;
  overflow: visible;
}
.bs-rail {
  stroke: color-mix(in srgb, var(--c-text) 14%, transparent);
  stroke-width: 2;
  stroke-linecap: round;
}
.bs-vol {
  will-change: transform;
  transition: transform 150ms cubic-bezier(.2, .75, .25, 1);
  cursor: pointer;
}
.bs-stop-a { stop-color: var(--bs-top-a); }
.bs-stop-b { stop-color: var(--bs-top-b); }
.bs-shade-a { stop-color: var(--bs-line); stop-opacity: 0.08; }
.bs-shade-hi { stop-color: var(--bs-paper); stop-opacity: 0.55; }
.bs-shade-mid { stop-color: var(--bs-paper); stop-opacity: 0; }
.bs-shade-b { stop-color: var(--bs-line); stop-opacity: 0.12; }
.bs-top {
  stroke: color-mix(in srgb, var(--bs-line) 32%, transparent);
  stroke-width: 0.4;
}
.bs-spine-bg {
  fill: var(--bs-spine);
  stroke: color-mix(in srgb, var(--bs-line) 36%, transparent);
  stroke-width: 0.45;
}
.bs-cv-line { fill: var(--bs-paper); opacity: 0.3; }
.bs-cv-title { fill: var(--bs-paper); font-weight: 700; opacity: 0.94; }
.bs-ink { fill: var(--c-text); font-weight: 600; }
.bs-num {
  fill: var(--c-text-3);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  letter-spacing: 0.4px;
}

.bs-hint {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 8px;
  margin: 0;
  font-size: var(--desk-fs-caption, 11px);
  color: var(--c-text-3);
  text-align: center;
}

.bs-chips {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 6px;
  height: 36px;
  padding: 0 var(--desk-detail-pad, 20px);
  overflow-x: auto;
  scrollbar-width: none;
}
.bs-chips::-webkit-scrollbar { height: 0; }
.bs-chips button {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 24px;
  padding: 0 10px;
  border: 1px solid color-mix(in srgb, var(--c-border) 60%, transparent);
  border-radius: 999px;
  background: transparent;
  color: var(--c-text-3);
  font-size: 12px;
  cursor: pointer;
}
.bs-chips button.is-on {
  background: var(--c-selected);
  border-color: transparent;
  color: var(--c-text);
}
.bs-chips i {
  font-style: normal;
  font-size: 10px;
  opacity: 0.6;
}

.bs-meta {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  padding: 0 12px;
}
.bs-title,
.bs-sub {
  flex: 0 1 auto;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bs-title { font-size: 12.5px; font-weight: 700; color: var(--c-text); }
.bs-sub { font-size: 9.5px; color: var(--c-text-3); }
.bs-pager {
  flex: 0 0 auto;
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 2px;
  font-size: 9.5px;
  letter-spacing: 0.6px;
  color: var(--c-text-3);
  font-variant-numeric: tabular-nums;
}
.bs-pager b { color: var(--c-text); font-weight: 700; }
.bs-pager button {
  width: 16px;
  height: 16px;
  padding: 0;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: inherit;
  font-size: 12px;
  line-height: 1;
  cursor: pointer;
}
.bs-pager button:hover:not(:disabled) { background: var(--c-hover); }
.bs-pager button:disabled { opacity: 0.3; cursor: default; }

.bs-card[data-mode="detail"] .bs-meta {
  padding: 0 var(--desk-detail-pad, 20px);
  border-top: 1px solid color-mix(in srgb, var(--c-border) 60%, transparent);
}
.bs-card[data-mode="detail"] .bs-title { font-size: 17px; }
.bs-card[data-mode="detail"] .bs-sub { font-size: 12px; }
.bs-card[data-mode="detail"] .bs-pager { font-size: 11px; }

@media (prefers-reduced-motion: reduce) {
  .bs-vol { will-change: auto; transition: none; }
}
</style>
