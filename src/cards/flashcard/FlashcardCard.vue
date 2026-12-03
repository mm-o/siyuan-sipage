<template>
  <div class="fc" tabindex="0" @click.stop @keydown="onKey">
    <div v-if="!loading && !cards.length" class="fc-empty" data-state="empty">
      <span>{{ t(deckID ? "card.flashcard.emptyDeck" : "card.flashcard.empty") }}</span>
    </div>

    <template v-else-if="cards.length">
      <div class="fc-deck" @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="up">
        <div
          v-for="(card, i) in visible"
          :key="card.cardID"
          class="fc-slide"
          :class="{ 'is-top': i === 0 }"
          :style="[slotStyle(i), { '--tone': toneOf(card.cardID) }]"
        >
          <b class="fc-text">{{ i === 0 && revealed ? card.back : card.front }}</b>
        </div>
      </div>

      <div class="fc-actions">
        <button
          v-for="g in GRADES"
          :key="g"
          class="fc-btn"
          :data-g="g"
          type="button"
          :disabled="busy"
          @click.stop="pick(g)"
        >
          {{ t(`card.flashcard.grade.${g}`) }}
        </button>
      </div>
      <button v-if="mode !== 'detail'" class="fc-open" type="button" :aria-label="t('card.flashcard.open')" @click.stop="openDetail">
        <Maximize2 :size="11" :stroke-width="2.2" />
      </button>
    </template>
  </div>
</template>

<script setup lang="ts">
/**
 * 闪卡：卡面数据全部来自思源原生闪卡（riff），评分写回思源。
 * 一叠牌正对堆着，抓住顶张左右推，松手越过阈值就飞出去；轻点翻面。
 */
import { computed, onMounted, ref, watch } from "vue"
import { Maximize2 } from "lucide-vue-next"
import { requestDetail, setCaption } from "@/core/store"
import { t } from "@/core/i18n"
import { flashOf, loadDue, logReview, review, type Rating, type RiffCard } from "./flashcard"

const props = defineProps<{ size?: string; w?: number; h?: number; uid?: string; mode?: string }>()
const uid = props.uid || "flashcard"
const state = flashOf(uid)

const TONES = Array.from({ length: 10 }, (_, i) => `var(--fc-tone-${i + 1})`)
const GRADES: Rating[] = ["again", "hard", "good", "easy"]

const deckID = computed(() => state.deckID || "")
const cards = ref<RiffCard[]>([])
const loading = ref(true)
const index = ref(0)
const revealed = ref(false)
const dx = ref(0)
const dragging = ref(false)
const busy = ref(false)
const THRESHOLD = 62
let shownAt = Date.now()

const current = computed(() => cards.value[index.value % (cards.value.length || 1)])
const visible = computed(() => {
  const list = cards.value
  if (!list.length) return []
  return Array.from({ length: Math.min(3, list.length) }, (_, d) => list[(index.value + d) % list.length])
})

/** 同一张卡永远同一个颜色：按 blockID 取 */
const toneOf = (id: string) => {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % TONES.length
  return TONES[h]
}

async function reload() {
  loading.value = true
  try {
    cards.value = await loadDue(deckID.value)
    index.value = 0
    revealed.value = false
    shownAt = Date.now()
    await setCaption(uid, t("card.flashcard.caption", { n: cards.value.length }))
  } catch {
    cards.value = []
  } finally {
    loading.value = false
  }
}

onMounted(reload)
watch(deckID, reload)
/* 详情改完卡包后回到桌面也能同步 */
watch(() => props.uid, reload)

watch(current, () => {
  revealed.value = false
  shownAt = Date.now()
})

function slotStyle(i: number) {
  if (i === 0) {
    return {
      transform: `translate3d(${dx.value}px, 0, 0) rotate(${dx.value / 18}deg)`,
      transition: dragging.value ? "none" : "transform .34s cubic-bezier(.2,.8,.2,1)",
      zIndex: 10,
    }
  }
  return {
    transform: `translate3d(${i * 9}px, ${i * 13}px, 0) scale(${1 - i * 0.055}) rotate(${i * 1.8}deg)`,
    zIndex: 10 - i,
  }
}

let startX = 0
let moved = 0
let active = false

function down(e: PointerEvent) {
  active = true
  startX = e.clientX
  moved = 0
  dragging.value = true
  ;(e.currentTarget as Element).setPointerCapture?.(e.pointerId)
}

function move(e: PointerEvent) {
  if (!active) return
  dx.value = e.clientX - startX
  moved = Math.max(moved, Math.abs(dx.value))
}

function up(e: PointerEvent) {
  if (!active) return
  active = false
  dragging.value = false
  const el = e.currentTarget as Element | null
  if (el?.hasPointerCapture?.(e.pointerId)) el.releasePointerCapture(e.pointerId)

  if (moved < 6) {
    dx.value = 0
    revealed.value = !revealed.value
    return
  }
  if (Math.abs(dx.value) < THRESHOLD) {
    dx.value = 0
    return
  }
  pick(dx.value > 0 ? "good" : "again")
}

/** 评分：牌飞出去、写回思源、本地记一笔，然后下一张 */
function pick(rating: Rating) {
  const card = current.value
  if (busy.value || !card) return
  busy.value = true
  const right = rating === "good" || rating === "easy"
  dragging.value = false
  dx.value = (right ? 1 : -1) * 280
  const cost = Date.now() - shownAt
  window.setTimeout(() => {
    void review(uid, card, rating, cost, cards.value).catch(() => {})
    logReview(state, rating)
    cards.value = cards.value.filter((c) => c.cardID !== card.cardID)
    if (index.value >= cards.value.length) index.value = 0
    revealed.value = false
    dx.value = 0
    busy.value = false
    shownAt = Date.now()
  }, 200)
}

function openDetail() {
  requestDetail("flashcard")
}

function onKey(e: KeyboardEvent) {
  if (e.code === "Space") {
    e.preventDefault()
    revealed.value = !revealed.value
    return
  }
  const hit = { Digit1: "again", Digit2: "hard", Digit3: "good", Digit4: "easy" }[e.code] as Rating | undefined
  if (hit) pick(hit)
}
</script>

<style scoped>
.fc {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  min-height: 0;
  padding: 8px 8px 68px;
  outline: none;
}
/* 卡片固定 3:4；按钮条挂在它下面，宽度完全跟着卡片走 */
/* 3:4 的牌堆：宽高任一方向超出都会按比例收缩，不会盖到下面的按钮 */
.fc-deck {
  position: relative;
  /* 高度优先：卡片永远比可用高度矮，不会盖住底部的评分条 */
  height: 100%;
  width: auto;
  max-width: 100%;
  aspect-ratio: 3 / 4;
  cursor: grab;
  touch-action: pan-y;
}
.fc-deck:active {
  cursor: grabbing;
}

.fc-slide {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  border-radius: 18px;
  background: var(--tone);
  color: #fff; /* css-literal-ok */
  overflow: hidden;
  transform-origin: 50% 50%;
  transition: transform 0.34s cubic-bezier(0.2, 0.8, 0.2, 1);
  will-change: transform;
}
.fc-text {
  font-size: 13px;
  line-height: 1.4;
  font-weight: 700;
  text-align: center;
  word-break: break-word;
  max-height: 100%;
  overflow: hidden;
}

.fc-actions {
  position: absolute;
  left: 50%;
  bottom: 12px;
  translate: -50% 0;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  width: min(100%, 240px);
  height: 32px;
  border-radius: 999px;
  overflow: hidden;
  background: color-mix(in srgb, var(--c-surface-solid) 92%, transparent);
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--c-border) 70%, transparent),
    var(--c-shadow);
}
.fc-btn {
  height: 100%;
  border: 0;
  background: transparent;
  color: var(--c-text);
  font-size: 9.5px;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  cursor: pointer;
  transition: background 0.16s ease;
}
.fc-btn + .fc-btn {
  border-left: 1px solid color-mix(in srgb, var(--c-border) 55%, transparent);
}
.fc-btn[data-g="again"] {
  color: var(--fc-again);
}
.fc-btn[data-g="hard"] {
  color: var(--fc-hard);
}
.fc-btn[data-g="good"] {
  color: var(--fc-good);
}
.fc-btn[data-g="easy"] {
  color: var(--fc-easy);
}
.fc-btn[data-g="again"]:hover {
  background: color-mix(in srgb, var(--fc-again) 16%, transparent);
}
.fc-btn[data-g="hard"]:hover {
  background: color-mix(in srgb, var(--fc-hard) 16%, transparent);
}
.fc-btn[data-g="good"]:hover {
  background: color-mix(in srgb, var(--fc-good) 16%, transparent);
}
.fc-btn[data-g="easy"]:hover {
  background: color-mix(in srgb, var(--fc-easy) 16%, transparent);
}
.fc-btn:disabled {
  opacity: 0.45;
  cursor: default;
}

/* 明细入口：右下角一颗 22px 的圆钮 */
.fc-open {
  position: absolute;
  right: 6px;
  bottom: 6px;
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: color-mix(in srgb, var(--c-surface-solid) 90%, transparent);
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--c-border) 70%, transparent),
    var(--c-shadow);
  color: var(--c-text-3);
  cursor: pointer;
  transition:
    color 0.16s ease,
    transform 0.16s ease;
}
.fc-open:hover {
  color: var(--c-text);
  transform: scale(1.08);
}

.fc-empty {
  display: grid;
  place-items: center;
  padding: 12px;
  color: var(--c-text-3);
  font-size: 11px;
  text-align: center;
}
</style>
