<template>
  <div
    ref="root"
    class="bs-card"
    :class="{ 'desk-surface': detail }"
    :data-state="state"
    :data-mode="detail ? 'detail' : 'card'"
    @pointerdown="onDown"
    @pointermove="onMove"
    @pointerup="onUp"
    @pointercancel="onUp"
    @pointerleave="setPulled(-1)"
  >
    <!-- 分组：只在弹窗里出现 -->
    <div v-if="chips" class="bs-chips" @pointerdown.stop @click.stop>
      <button :class="{ 'is-on': !inst.group }" @click="pick('')">{{ t("card.bookshelf.allGroups") }}</button>
      <button v-for="g in groups" :key="g.id" :class="{ 'is-on': inst.group === g.id }" @click="pick(g.id)">
        {{ g.name }}<i>{{ g.count }}</i>
      </button>
    </div>

    <div class="bs-stage" :style="{ height: `${L.stage}px` }" @click.stop>
      <svg v-if="books.length" class="bs-shelf" :viewBox="`0 0 ${box.w || 1} ${L.stage || 1}`">
        <defs>
          <linearGradient :id="topId" x1="0" y1="0" x2=".6" y2="1">
            <stop offset="0" class="bs-stop-a" />
            <stop offset="1" class="bs-stop-b" />
          </linearGradient>
        </defs>

        <!-- 每本三个面：封面 → 顶面 → 书脊。封面整张画，被右边那本压住，抽出后才整张露出来 -->
        <g v-for="v in volumes" :key="v.index">
          <g :transform="v.coverM" class="bs-cover">
            <rect class="bs-paper" :width="L.cover" :height="L.bodyH" />
            <image
              v-if="v.book.cover"
              :href="v.book.cover"
              :width="L.cover"
              :height="L.bodyH"
              preserveAspectRatio="xMidYMid slice"
            />
          </g>
          <polygon class="bs-top" :points="v.top" :fill="`url(#${topId})`" />
          <g :transform="v.spineM" class="bs-spine" :data-bs-index="v.index" :data-bs-focus="v.pulled ? '1' : null">
            <rect :width="L.spine" :height="L.bodyH" />
            <text class="bs-num" :x="L.spine / 2" :y="v.numY" :font-size="v.numFs" text-anchor="middle">{{ v.code }}</text>
            <text
              v-for="(ch, ci) in v.chars"
              :key="ci"
              class="bs-ink"
              :x="L.spine / 2"
              :y="v.titleY + ci * v.lineH"
              :font-size="v.fs"
              text-anchor="middle"
            >{{ ch }}</text>
          </g>
        </g>
      </svg>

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
 * 书架 —— 1:1 复刻 Wenku8_Flutter 的书架画法（GPL-2.0，只借数值与画法，代码自写）。
 *
 * 一本书 = 书脊 / 顶面 / 封面三个面，按 x 升序画：封面永远整张画，被右边那本压住，
 * 抽出的那本往左上脱离遮挡区，整张封面就露出来 —— 没有缩放，纯遮挡 + 位移。
 *
 * 交互只有三件事：悬停抽出、点击打开、下栏 ‹ › 翻页。列表就是一条线，不首尾相连。
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue"
import { t } from "@/core/i18n"
import { stateOf } from "@/core/store"
import { observeSize } from "@/ui/observe"
import { CONTENT_H, CONTENT_TOP, DEPTH_X, DEPTH_Y, REF, clamp, origin, railY, weightOf } from "./geometry"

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
interface Volume {
  index: number
  pulled: boolean
  book: EcoBook
  code: string
  chars: string[]
  fs: number
  numFs: number
  lineH: number
  numY: number
  titleY: number
  spineM: string
  coverM: string
  top: string
  faces: number[][][]
}

const PAD = 3
const STATUS: Record<string, string> = { unread: "statusUnread", reading: "statusReading", finished: "statusFinished" }
const mod = (i: number, n: number) => (n > 0 ? ((i % n) + n) % n : 0)
const short = (s: string, n = 15) => (s && s.length > n ? `${s.slice(0, n)}…` : s || "")

const root = ref<HTMLElement>()
const box = ref({ w: 288, h: 216 })
const books = ref<EcoBook[]>([])
const groups = ref<EcoGroup[]>([])
const state = ref<"loading" | "error" | "empty" | "">("loading")
const inst = stateOf<{ group: string }>(props.uid || "bookshelf-preview", { group: "" })

/** 翻到第几本（整数，翻页按钮改它） */
const focus = ref(0)
/** 一屏从第几本开始（连续值，负责滑动） */
const shown = ref(0)
/** 抽出的那本（-1 = 没抽）＋ 连续跟随值 ＋ 抽出强度 */
const pulled = ref(-1)
const pullAt = ref(0)
const strength = ref(0)
/** 整排的目标位置（一屏从哪本开始） */
const shownAt = ref(0)

const uid = (props.uid || "bs").replace(/[^\w-]/g, "")
const topId = `bs-top-${uid}`
const detail = computed(() => props.mode === "detail")
const current = computed(() => books.value[clamp(focus.value, 0, books.value.length - 1)])
const code = computed(() => String(clamp(focus.value, 0, books.value.length - 1) + 1).padStart(2, "0"))
const chips = computed(() => detail.value && groups.value.length > 0)
const sub = computed(() => {
  const b = current.value
  if (!b) return ""
  const st = STATUS[b.status || ""]
  const who = [detail.value ? "" : groups.value.find((g) => g.id === inst.group)?.name, b.author || t("card.bookshelf.unknownAuthor")]
  return [...who, st ? t(`card.bookshelf.${st}`) : ""].filter(Boolean).join(" · ")
})

/* ── 尺寸 → 一排几本 / 缩放 / 排数 ── */

const L = computed(() => {
  const { w, h } = box.value
  const n = books.value.length
  const cap = detail.value ? (h >= 320 ? 64 : 0) : h >= 190 && w >= 150 ? 34 : h >= 150 ? 26 : 0
  const chipH = detail.value && groups.value.length ? 36 : 0
  const stage = Math.max(24, h - cap - chipH)

  const k = clamp(Math.min(w / 258, (stage - PAD * 2) / CONTENT_H), 0.13, 1)
  const pitch = REF.pitch * k
  const per = Math.max(1, Math.floor(w / pitch)) // 一排几本
  const rows = clamp(Math.round((stage / Math.max(w, 60)) * 1.15), 1, Math.max(1, Math.ceil(n / per)))
  const block = per * rows
  const gap = 6 + 10 * k
  const rowH = CONTENT_H * k
  const total = rows * rowH + (rows - 1) * gap

  return {
    cap,
    chip: chipH,
    stage,
    rows,
    per,
    block,
    gap,
    rowH,
    k,
    pitch,
    spine: REF.spine * k,
    cover: REF.cover * k,
    bodyH: REF.bodyH * k,
    dx: REF.dx * k,
    dy: REF.dy * k,
    /** 一排书在画面里的左上角 */
    /* 留出抽出时往左探出的那段，第一本整张封面才不会被切掉 */
    /* 整排按画出来的宽度居中：书脊间距 + 最后一本封面的投影 */
    left: (w - ((Math.min(per * rows, n) - 1) * pitch + REF.footprint * k)) / 2,
    top: Math.max(PAD * 0.5, (stage - total) / 2),
  }
})


const start = (f: number) => clamp(f - Math.floor(L.value.block / 2), 0, Math.max(0, books.value.length - L.value.block))
const showSub = computed(() => L.value.cap >= 26 && (detail.value || box.value.w >= 190))
const showPager = computed(() => books.value.length > 1 && L.value.cap >= 26)

/* ── 一本书的全部几何 ── */

const volumes = computed<Volume[]>(() => {
  const n = books.value.length
  const { k, rows, per: cols, gap, top, rowH, spine, pitch, bodyH, dx, dy, left } = L.value
  if (!n) return []
  const f1 = (v: number) => v.toFixed(1)
  const pts = (list: number[][]) => list.map(([x, y]) => `${f1(x)},${f1(y)}`).join(" ")
  const first = shown.value
  const out: Volume[] = []

  for (let i = 0; i < n; i++) {
    const off = i - first
    const row = Math.floor(off / cols)
    const col = off - row * cols
    if (row < -1 || row > rows || col < -1 || col > cols) continue

    const book = books.value[i]
    const weight = strength.value * weightOf(i - pullAt.value)
    const o = origin(weight)
    const sx = Math.max(0, left + col * pitch + o.x * k) // 抽出时别探出卡片
    const sy = top + row * (rowH + gap) + (o.y - CONTENT_TOP) * k + railY(col - (cols - 1) / 2) * k
    const back = sy + spine * 0.1 // 书脊右上角

    const topQuad = [
      [sx, sy],
      [sx + dx, sy + dy],
      [sx + spine + dx, back + dy],
      [sx + spine, back],
    ]
    const coverQuad = [
      [sx + spine, back],
      [sx + spine + dx, back + dy],
      [sx + spine + dx, back + dy + bodyH],
      [sx + spine, back + bodyH],
    ]
    const spineQuad = [
      [sx, sy],
      [sx + spine, back],
      [sx + spine, back + bodyH],
      [sx, sy + bodyH],
    ]

    /* 书脊照源项目：序号 → 竖排书名（最多 7 字 + …） */
    const fs = clamp(spine * 0.9, 4.6, 9)
    const lineH = fs * 1.12
    const numFs = clamp((spine - 1.6) / 1.32, 3.6, 8)
    const numY = Math.max(numFs + 1, 8.5 * k)
    const room = Math.max(0, bodyH - 5 - numY - 2 * k)
    const fits = Math.max(0, Math.min(7, Math.floor(room / lineH)))
    const glyphs = Array.from(book.title || "")
    const chars = fits < 2 ? [] : glyphs.length <= fits ? glyphs : [...glyphs.slice(0, fits - 1), "…"]

    out.push({
      index: i,
      pulled: i === pulled.value,
      book,
      code: String(i + 1).padStart(2, "0"),
      chars,
      fs,
      numFs,
      lineH,
      numY,
      titleY: numY + 2 * k + Math.max(0, (room - chars.length * lineH) / 2) + fs * 0.92,
      spineM: `matrix(1,.1,0,1,${f1(sx)},${f1(sy)})`,
      coverM: `matrix(${DEPTH_X},${DEPTH_Y},0,1,${f1(sx + spine)},${f1(back)})`,
      top: pts(topQuad),
      faces: [spineQuad, topQuad, coverQuad],
    })
  }
  return out
})

/* ── 动画：滑动位置、抽出位置、抽出强度 ── */

let raf = 0
let stamp = 0
function tick(now: number) {
  raf = 0
  const dt = stamp ? Math.min(64, now - stamp) : 16
  stamp = now
  let busy = false

  const ds = shown.value - shownAt.value
  if (Math.abs(ds) < 0.0015) shown.value = shownAt.value
  else {
    shown.value -= ds * (1 - Math.exp(-dt / 90))
    busy = true
  }

  if (pulled.value >= 0) {
    const dp = pulled.value - pullAt.value
    if (Math.abs(dp) < 0.002) pullAt.value = pulled.value
    else {
      pullAt.value += dp * (1 - Math.exp(-dt / 110))
      busy = true
    }
  }
  const want = pulled.value >= 0 ? 1 : 0
  const ds2 = want - strength.value
  if (Math.abs(ds2) < 0.004) strength.value = want
  else {
    strength.value += ds2 * (1 - Math.exp(-dt / 90))
    busy = true
  }

  if (busy) raf = requestAnimationFrame(tick)
  else stamp = 0
}
function kick() {
  if (!raf) {
    stamp = 0
    raf = requestAnimationFrame(tick)
  }
}
const setPulled = (i: number) => {
  const n = books.value.length
  pulled.value = i < 0 || !n ? -1 : clamp(Math.round(i), 0, n - 1)
  kick()
}
/** 翻页：滑动到 focus，并让它抽出 */
const step = (d: number) => {
  const n = books.value.length
  if (!n) return
  focus.value = clamp(focus.value + d, 0, n - 1)
  shownAt.value = start(focus.value)
}

/* ── 指针：悬停只换「抽出哪本」 ── */

let pointerId = -1
let pressIndex = -1

function inside(poly: number[][], x: number, y: number) {
  let hit = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]
    const [xj, yj] = poly[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit
  }
  return hit
}

/** 指针下最上面那本：按绘制倒序测三个面，和视觉遮挡一致 */
function hitVolume(x: number, y: number) {
  const list = volumes.value
  for (let i = list.length - 1; i >= 0; i--) {
    for (const face of list[i].faces) if (inside(face, x, y)) return list[i]
  }
  return null
}

const local = (e: PointerEvent) => {
  const rect = root.value?.getBoundingClientRect()
  return rect ? { x: e.clientX - rect.left, y: e.clientY - rect.top - L.value.chip } : null
}

function onDown(e: PointerEvent) {
  if (books.value.length < 2 || e.button !== 0) return
  pointerId = e.pointerId
  const p = local(e)
  const hit = p ? hitVolume(p.x, p.y) : null
  pressIndex = hit && hit.index === pulled.value ? hit.index : -1
}

function onMove(e: PointerEvent) {
  const p = local(e)
  if (!p || books.value.length < 2 || p.y < 0 || p.y > L.value.stage) return
  const { top, rowH, gap, rows, per: cols, pitch, left } = L.value
  const row = clamp(Math.floor((p.y - top) / (rowH + gap)), 0, rows - 1)
  const col = Math.round((p.x - left) / pitch)
  setPulled(shown.value + row * cols + col)
}

function onUp(e: PointerEvent) {
  if (pointerId < 0) return
  pointerId = -1
  const p = local(e)
  const hit = p ? hitVolume(p.x, p.y) : null
  if (!hit) return
  if (pressIndex === hit.index) open(hit.book)
  else setPulled(hit.index)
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
  focus.value = mod(focus.value, data.books.length)
  shownAt.value = shown.value = start(focus.value)
  setPulled(-1)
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
  if (raf) cancelAnimationFrame(raf)
  unobserve?.()
  unobserve = null
})
</script>

<style scoped>
/* 背景交给卡片的液态玻璃，这里只画书 */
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
}
.bs-shelf {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
}

.bs-paper {
  fill: var(--bs-paper);
}
.bs-stop-a {
  stop-color: var(--bs-top-a);
}
.bs-stop-b {
  stop-color: var(--bs-top-b);
}
.bs-top {
  stroke: color-mix(in srgb, var(--bs-line) 30%, transparent);
  stroke-width: 0.4;
}
.bs-spine > rect {
  fill: var(--bs-spine);
  stroke: color-mix(in srgb, var(--bs-line) 34%, transparent);
  stroke-width: 0.4;
}
.bs-ink {
  fill: var(--c-text);
  font-weight: 600;
}
.bs-num {
  fill: var(--c-text-3);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  letter-spacing: 0.4px;
}
.bs-cover,
.bs-spine,
.bs-top {
  pointer-events: none;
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

/* 分组 chips */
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
.bs-chips::-webkit-scrollbar {
  height: 0;
}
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

/* 下栏：卡片里一行标题，弹窗里一整条和标题栏同宽的页脚 */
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
.bs-title {
  font-size: 12.5px;
  font-weight: 700;
  color: var(--c-text);
}
.bs-sub {
  font-size: 9.5px;
  color: var(--c-text-3);
}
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
.bs-pager b {
  color: var(--c-text);
  font-weight: 700;
}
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
.bs-pager button:hover:not(:disabled) {
  background: var(--c-hover);
}
.bs-pager button:disabled {
  opacity: 0.3;
  cursor: default;
}

/* 弹窗里卡片就是那块玻璃（卡片自己的背景更具体，所以这里显式给） */
.bs-card[data-mode="detail"] {
  background: linear-gradient(145deg, var(--c-panel-glow), transparent 35%), var(--c-surface-solid);
  backdrop-filter: blur(var(--c-panel-blur)) saturate(1.35);
  border-radius: inherit;
}
.bs-card[data-mode="detail"] .bs-meta {
  padding: 0 var(--desk-detail-pad, 20px);
  border-top: 1px solid color-mix(in srgb, var(--c-border) 60%, transparent);
}
.bs-card[data-mode="detail"] .bs-title {
  font-size: 17px;
}
.bs-card[data-mode="detail"] .bs-sub {
  font-size: 12px;
}
.bs-card[data-mode="detail"] .bs-pager {
  font-size: 11px;
}
</style>
