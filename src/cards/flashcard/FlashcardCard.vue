<template>
  <div class="fc" tabindex="0" @keydown="onKey">
    <div v-if="!queue.length" class="fc-empty" data-state="empty">
      <span>{{ t("card.flashcard.empty") }}</span>
    </div>

    <template v-else>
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
          :style="[slotStyle(i), { '--tone': TONES[(index + i) % TONES.length] }]"
        >
          <b class="fc-text">{{ i === 0 && revealed ? card.back : card.front }}</b>
        </div>
      </div>

      <!-- 四档评分，和思源闪卡同名；点了牌就朝对应方向飞出去 -->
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
    </template>
  </div>
</template>

<script setup lang="ts">
/**
 * 闪卡：照 Swiper effect-cards 的手感 —— 一叠牌正对堆着，抓住顶张左右推，
 * 松手越过阈值就飞出去，下一张顺势落位；轻点翻面。四档评分按钮与思源闪卡一致。
 */
import { computed, ref, watch, watchEffect } from "vue"
import { setCaption } from "@/core/store"
import { t } from "@/core/i18n"
import { dueCount, flashOf, queueOf, rate, type Grade } from "./flashcard"

const props = defineProps<{ size?: string; w?: number; h?: number; uid?: string; mode?: string }>()
const uid = props.uid || "flashcard"
const state = flashOf(uid)
const queue = queueOf(state)
const due = computed(() => dueCount(state))

/** 与参考示例同一组配色（令牌在 styles/index.css），按顺序循环 */
const TONES = Array.from({ length: 10 }, (_, i) => `var(--fc-tone-${i + 1})`)
/** 重来 / 困难 / 良好 / 简单 —— 和思源闪卡的按钮一一对应 */
const GRADES: Grade[] = ["again", "hard", "good", "easy"]

const index = ref(0)
const revealed = ref(false)
const dx = ref(0)
const dragging = ref(false)
const busy = ref(false)
const THRESHOLD = 62

const current = computed(() => queue.value[Math.min(index.value, queue.value.length - 1)])
const visible = computed(() => {
  const list = queue.value
  return [0, 1, 2].map((k) => list[(index.value + k) % list.length]).filter(Boolean)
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
    index.value = index.value + 1 >= queue.value.length ? 0 : index.value + 1
    revealed.value = false
    dx.value = 0
    busy.value = false
  }, 200)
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
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  width: 100%;
  height: 100%;
  min-height: 0;
  padding: 8px 8px 14px;
  outline: none;
}
/* 和示例同比例 3:4；卡片多大就多大，不套外框 */
.fc-deck {
  position: relative;
  flex: 1 1 auto;
  width: 100%;
  min-height: 0;
  cursor: grab;
  touch-action: pan-y;
}
.fc-deck:active {
  cursor: grabbing;
}

.fc-slide {
  position: absolute;
  left: 50%;
  top: 50%;
  width: auto;
  height: 100%;
  aspect-ratio: 3 / 4;
  translate: -50% -50%;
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
  flex: none;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 5px;
  width: 100%;
  max-width: 320px;
  margin-bottom: 2px;
}
.fc-btn {
  height: 26px;
  border: 0;
  border-radius: 8px;
  background: color-mix(in srgb, var(--tone, var(--c-text)) 8%, transparent);
  color: var(--c-text);
  font-size: 10px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.16s ease;
}
.fc-btn:hover {
  background: color-mix(in srgb, var(--c-text) 14%, transparent);
}
.fc-btn[data-g="again"]:hover {
  background: color-mix(in srgb, var(--fc-again) 26%, transparent);
}
.fc-btn[data-g="hard"]:hover {
  background: color-mix(in srgb, var(--fc-hard) 26%, transparent);
}
.fc-btn[data-g="good"]:hover {
  background: color-mix(in srgb, var(--fc-good) 26%, transparent);
}
.fc-btn[data-g="easy"]:hover {
  background: color-mix(in srgb, var(--fc-easy) 26%, transparent);
}
.fc-btn:disabled {
  opacity: 0.45;
  cursor: default;
}

.fc-empty {
  display: grid;
  place-items: center;
  padding: 12px;
  color: var(--c-text-3);
  font-size: 11px;
}
</style>
