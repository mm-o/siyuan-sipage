<template>
  <!-- 点卡片只翻面/打分：冒泡停在这里，只有右上角小圆点能开详情 -->
  <div class="fc" tabindex="0" @click.stop @keydown="onKey">
    <div v-if="!order.length" class="fc-empty" data-state="empty">
      <span>{{ t("card.flashcard.empty") }}</span>
    </div>

    <template v-else>
      <div class="fc-stack">
      <div
        class="fc-deck"
        @pointerdown="down"
        @pointermove="move"
        @pointerup="up"
        @pointercancel="up"
      >
        <div
          v-for="(card, i) in visible"
          :key="card.id"
          class="fc-slide"
          :class="{ 'is-top': i === 0 }"
          :style="[slotStyle(i), { '--tone': toneOf(card.id) }]"
        >
          <b class="fc-text">{{ i === 0 && revealed ? card.back : card.front }}</b>
        </div>
      </div>

      <!-- 四档评分：一条贴着卡片的整条，点了牌就朝对应方向飞出去 -->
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
      </div>
      <button v-if="mode !== 'detail'" class="fc-open" type="button" :aria-label="t('card.flashcard.open')" @click.stop="openDetail">
        <Maximize2 :size="11" :stroke-width="2.2" />
      </button>
    </template>
  </div>
</template>

<script setup lang="ts">
/**
 * 闪卡：照 Swiper effect-cards 的手感 —— 一叠牌正对堆着，抓住顶张左右推，
 * 松手越过阈值就飞出去，下一张顺势落位；轻点翻面。四档评分按钮与思源闪卡一致。
 */
import { computed, onMounted, ref, watch, watchEffect } from "vue"
import { Maximize2 } from "lucide-vue-next"
import { requestDetail, setCaption } from "@/core/store"
import { t } from "@/core/i18n"
import { dueCount, flashOf, queueOf, rate, type Grade } from "./flashcard"

const props = defineProps<{ size?: string; w?: number; h?: number; uid?: string; mode?: string }>()
const uid = props.uid || "flashcard"
const state = flashOf(uid)
const due = computed(() => dueCount(state))

/** 与参考示例同一组配色（令牌在 styles/index.css），按顺序循环 */
const TONES = Array.from({ length: 10 }, (_, i) => `var(--fc-tone-${i + 1})`)
/** 同一张卡永远同一个颜色：按 id 取，不按位置取 */
const toneOf = (id: string) => {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % TONES.length
  return TONES[h]
}
/** 重来 / 困难 / 良好 / 简单 —— 和思源闪卡的按钮一一对应 */
const GRADES: Grade[] = ["again", "hard", "good", "easy"]

/* 学习顺序只排一次（增删卡时重建），打分不改动顺序 —— 不会重洗、不会闪 */
const order = ref(queueOf(state))
const sync = () => {
  order.value = queueOf(state)
  index.value = 0
}
onMounted(sync)
watch(() => state.items.length, sync)

const index = ref(0)
const revealed = ref(false)
const dx = ref(0)
const dragging = ref(false)
const busy = ref(false)
const THRESHOLD = 62

const current = computed(() => order.value[index.value % (order.value.length || 1)])
/** 只渲染「接下来要看的 0/1/2 张」，同一张卡只出现一次 */
const visible = computed(() => {
  const list = order.value
  if (!list.length) return []
  return Array.from({ length: Math.min(3, list.length) }, (_, d) => list[(index.value + d) % list.length])
})

watch(current, () => {
  revealed.value = false
})

/* 顶张跟手旋转；后两张一层层缩小、下沉，露出边 */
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
  /* 左滑算「记错」，右滑算「记对」 */
  pick(dx.value > 0 ? "good" : "again")
}

/** 评分：牌朝对应方向飞出去，落定后换下一张 */
function pick(g: Grade) {
  if (busy.value || !current.value) return
  busy.value = true
  const right = g === "good" || g === "easy"
  dragging.value = false
  dx.value = (right ? 1 : -1) * 280
  window.setTimeout(() => {
    const item = current.value
    if (item) rate(state, item, g)
    index.value = order.value.length ? (index.value + 1) % order.value.length : 0
    revealed.value = false
    dx.value = 0
    busy.value = false
  }, 200)
}

/* 只有这个小圆点能开详情：卡片本身点了只翻面 */
function openDetail() {
  requestDetail("flashcard")
}

function onKey(e: KeyboardEvent) {
  if (e.code === "Space") {
    e.preventDefault()
    revealed.value = !revealed.value
    return
  }
  const hit = { Digit1: "again", Digit2: "hard", Digit3: "good", Digit4: "easy" }[e.code] as Grade | undefined
  if (hit) pick(hit)
}

watchEffect(() => setCaption(uid, t("card.flashcard.caption", { n: due.value })))
</script>

<style scoped>
.fc {
  position: relative;
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
  min-height: 0;
  /* 底部这条留白就是按钮的位置：卡片永远是干净的 3:4 */
  padding: 8px 8px 68px;
  outline: none;
}
/* 牌堆与按钮同宽：按钮就是卡片的「底栏」，不再各飘各的 */
/* 卡片固定 3:4；按钮条挂在它下面，宽度完全跟着卡片走 */
.fc-stack {
  position: relative;
  height: 100%;
  max-width: 100%;
  aspect-ratio: 3 / 4;
  min-height: 0;
}
/* 和示例同比例 3:4；卡片多大就多大，不套外框 */
.fc-deck {
  position: relative;
  width: 100%;
  height: 100%;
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
  font-size: clamp(12px, 4.6cqw, 22px);
  line-height: 1.35;
  font-weight: 700;
  text-align: center;
  word-break: break-word;
  max-height: 100%;
  overflow: hidden;
}
.fc:global([data-mode="detail"]) .fc-text,
.is-detail .fc-text {
  font-size: 22px;
}

/* 四档评分 */
.fc-actions {
  position: absolute;
  left: 0;
  right: 0;
  top: calc(100% + 28px);
  display: grid;
  grid-template-columns: repeat(4, 1fr);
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
  text-overflow: clip;
  cursor: pointer;
  transition:
    background 0.16s ease,
    color 0.16s ease;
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
.fc-btn + .fc-btn {
  border-left: 1px solid color-mix(in srgb, var(--c-border) 55%, transparent);
}
.fc-btn:hover {
  background: color-mix(in srgb, var(--c-text) 10%, transparent);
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

/* 明细入口：一个小圆点，平时很淡，悬停才亮 */
/* 明细入口：右下角一颗 22px 的圆钮，好点也不挡牌 */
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
}
</style>
