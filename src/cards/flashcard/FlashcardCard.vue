<template>
  <div class="fc" :class="{ 'is-detail': mode === 'detail' }" tabindex="0" @keydown="onKey">
    <div v-if="!queue.length" class="fc-empty" data-state="empty">
      <span>{{ t("card.flashcard.empty") }}</span>
    </div>

    <div
      v-else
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
  </div>
</template>

<script setup lang="ts">
/**
 * 闪卡：照 Swiper effect-cards 的手感 —— 一叠牌正对堆着，抓住顶张往左右推，
 * 松手越过阈值就飞出去（向左忘记、向右记住），下一张顺势落位；轻点翻面看答案。
 */
import { computed, ref, watch, watchEffect } from "vue"
import { setCaption } from "@/core/store"
import { t } from "@/core/i18n"
import { dueCount, flashOf, queueOf, rate } from "./flashcard"

const props = defineProps<{ size?: string; w?: number; h?: number; uid?: string; mode?: string }>()
const uid = props.uid || "flashcard"
const state = flashOf(uid)
const queue = queueOf(state)
const due = computed(() => dueCount(state))

/** 与参考示例同一组配色（令牌在 styles/index.css），按顺序循环 */
const TONES = Array.from({ length: 10 }, (_, i) => `var(--fc-tone-${i + 1})`)

const index = ref(0)
const revealed = ref(false)
const dx = ref(0)
const dragging = ref(false)
const flying = ref(false)
const THRESHOLD = 62

const current = computed(() => queue.value[Math.min(index.value, queue.value.length - 1)])
const visible = computed(() => {
  const list = queue.value
  return [0, 1, 2].map((k) => list[(index.value + k) % list.length]).filter(Boolean)
})

watch(current, () => {
  revealed.value = false
})

/* 顶张跟手旋转；后两张按 effect-cards 那样正对缩小、略微下沉 */
function slotStyle(i: number) {
  if (i === 0) {
    return {
      transform: `translate3d(${dx.value}px, 0, 0) rotate(${dx.value / 18}deg)`,
      transition: dragging.value ? "none" : "transform .34s cubic-bezier(.2,.8,.2,1), opacity .2s ease",
      zIndex: 10,
    }
  }
  return {
    transform: `translate3d(${i * 7}px, ${i * 6}px, 0) scale(${1 - i * 0.05}) rotate(${i * 1.6}deg)`,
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
  const dir = Math.sign(dx.value)
  if (Math.abs(dx.value) < THRESHOLD) {
    dx.value = 0
    return
  }
  flying.value = true
  dx.value = dir * 280
  window.setTimeout(() => {
    advance(dir > 0 ? "easy" : "again")
    flying.value = false
    dx.value = 0
  }, 190)
}

function advance(g: "again" | "easy") {
  const item = current.value
  if (!item) return
  rate(state, item, g)
  index.value = index.value + 1 >= queue.value.length ? 0 : index.value + 1
  revealed.value = false
}

function onKey(e: KeyboardEvent) {
  if (e.code === "Space") {
    e.preventDefault()
    revealed.value = !revealed.value
  } else if (e.code === "ArrowLeft") advance("again")
  else if (e.code === "ArrowRight") advance("easy")
}

watchEffect(() => setCaption(uid, t("card.flashcard.caption", { n: due.value })))
</script>

<style scoped>
.fc {
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
  min-height: 0;
  outline: none;
}
/* 和示例同比例：240×320 的 3:4，卡片多大就缩放到多大，不加额外外框 */
.fc-deck {
  position: relative;
  height: 92%;
  max-width: 92%;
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
  padding: 18px;
  border-radius: 18px;
  background: var(--tone);
  color: #fff; /* css-literal-ok */
  overflow: hidden;
  transform-origin: 50% 50%;
  transition: transform 0.34s cubic-bezier(0.2, 0.8, 0.2, 1);
  will-change: transform;
}
.fc-text {
  font-size: clamp(12px, 5.2cqw, 22px);
  line-height: 1.35;
  font-weight: 700;
  text-align: center;
  word-break: break-word;
  max-height: 100%;
  overflow: hidden;
}

.fc-empty {
  display: grid;
  place-items: center;
  padding: 12px;
  color: var(--c-text-3);
  font-size: 11px;
}
</style>
