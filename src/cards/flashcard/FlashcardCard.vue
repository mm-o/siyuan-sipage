<template>
  <div class="fc desk-card-bleed" tabindex="0" @click.stop @keydown="onKey">
    <div v-if="!rt.loading && !rt.cards.length" class="fc-done" :class="{ 'is-finished': reviewedToday > 0 }" data-state="empty">
      <div class="fc-done-icon" aria-hidden="true">
        <CheckCircle2 v-if="reviewedToday > 0" :size="28" :stroke-width="1.8" />
        <Sparkles v-else :size="26" :stroke-width="1.8" />
      </div>
      <b class="fc-done-title">{{ t(reviewedToday > 0 ? "card.flashcard.doneTitle" : "card.flashcard.emptyTitle") }}</b>
      <p class="fc-done-sub">
        {{ reviewedToday > 0 ? t("card.flashcard.doneSub", { n: reviewedToday }) : t(deckID ? "card.flashcard.emptyDeck" : "card.flashcard.empty") }}
      </p>
      <button class="fc-done-btn" type="button" @click.stop="refresh">
        <RotateCcw :size="12" :stroke-width="2" />
        <span>{{ t("common.refresh") }}</span>
      </button>
    </div>

    <template v-else-if="rt.cards.length">
      <div class="fc-deck" @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="up">
        <div
          v-for="(card, i) in visible"
          :key="card.cardID"
          class="fc-slide"
          :class="{ 'is-top': i === 0, 'is-back': i === 0 && revealed }"
          :style="[slotStyle(i), { '--tone': toneOf(card.cardID) }]"
        >
          <header v-if="i === 0" class="fc-head">
            <span class="fc-face">{{ t(revealed ? "card.flashcard.back" : "card.flashcard.front") }}</span>
            <span class="fc-progress desk-num">1 / {{ rt.cards.length }}</span>
          </header>

          <div class="fc-scroll">
            <!-- 挖空卡：正面显示虚线填空胶囊，背面显示高亮答案胶囊 -->
            <div v-if="card.cloze?.length" class="fc-text">
              <template v-for="(seg, si) in card.cloze" :key="si">
                <span v-if="seg.blank && !(i === 0 && revealed)" class="fc-blank">···</span>
                <mark v-else-if="seg.blank" class="fc-hit">{{ seg.text }}</mark>
                <template v-else>{{ seg.text }}</template>
              </template>
            </div>

            <!-- 问答卡背面：顶部克制回显原问题 + 下方柔光答案揭晓面板 -->
            <div v-else-if="i === 0 && revealed && card.back !== card.front" class="fc-qa-back">
              <p class="fc-q-ref">{{ card.front }}</p>
              <div class="fc-a-box">
                <div class="fc-text" :class="{ 'is-multi': card.back.includes('\n') }">{{ card.back }}</div>
              </div>
            </div>

            <!-- 问答卡正面（或单句记忆卡） -->
            <div v-else class="fc-text" :class="{ 'is-multi': card.front.includes('\n') }">{{ card.front }}</div>
          </div>

          <span v-if="i === 0 && !revealed" class="fc-tip">{{ t("card.flashcard.tapToFlip") }}</span>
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
    </template>
  </div>
</template>

<script setup lang="ts">
/**
 * 闪卡：卡面数据全部来自思源原生闪卡（riff），评分写回思源。
 * 牌面铺满卡片空间并支持大尺寸清晰阅读与滚轮滚动；
 * 轻点翻面、左右滑动或点击底部四档评分；点击卡片下方标题即可打开详情弹窗。
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue"
import { CheckCircle2, RotateCcw, Sparkles } from "lucide-vue-next"
import { t } from "@/core/i18n"
import { flashOf, runtimeOf, submitReview, syncFlashRuntime, todayCount, type Rating } from "./flashcard"

const props = defineProps<{ size?: string; w?: number; h?: number; layout?: string; uid?: string; mode?: string }>()
const uid = props.uid || "flashcard"
const state = flashOf(uid)
const rt = runtimeOf(uid)

const TONES = Array.from({ length: 10 }, (_, i) => `var(--fc-tone-${i + 1})`)
const GRADES: Rating[] = ["again", "hard", "good", "easy"]

const deckID = computed(() => state.deckID || "")
const reviewedToday = computed(() => Math.max(todayCount(state), rt.stats.reviewedTodayApi))
const revealed = ref(false)
const dx = ref(0)
const dragging = ref(false)
const busy = ref(false)
const THRESHOLD = 62
let shownAt = Date.now()
let flyTimer = 0

const current = computed(() => rt.cards[0])
const visible = computed(() => rt.cards.slice(0, 3))

/** 同一张卡永远同一个颜色：按 cardID 取 */
const toneOf = (id: string) => {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % TONES.length
  return TONES[h]
}

function refresh() {
  revealed.value = false
  shownAt = Date.now()
  void syncFlashRuntime(uid, { force: true })
}

onMounted(() => void syncFlashRuntime(uid))
watch(deckID, () => {
  revealed.value = false
  shownAt = Date.now()
  void syncFlashRuntime(uid)
})

watch(
  () => current.value?.cardID,
  () => {
    revealed.value = false
    shownAt = Date.now()
  },
)

onBeforeUnmount(() => {
  if (flyTimer) window.clearTimeout(flyTimer)
})

function slotStyle(i: number) {
  if (i === 0) {
    return {
      transform: `translate3d(${dx.value}px, 0, 0) rotate(${dx.value / 18}deg)`,
      transition: dragging.value ? "none" : "transform .34s cubic-bezier(.2,.8,.2,1)",
      zIndex: 10,
    }
  }
  const shiftX = i === 1 ? 12 : 23
  const shiftY = i === 1 ? 14 : 26
  const scale = i === 1 ? 0.94 : 0.88
  const rot = i === 1 ? 3 : 5.6
  const bright = i === 1 ? 0.9 : 0.8
  return {
    transform: `translate3d(${shiftX}px, ${shiftY}px, 0) scale(${scale}) rotate(${rot}deg)`,
    filter: `brightness(${bright})`,
    zIndex: 10 - i,
  }
}

let startX = 0
let startY = 0
let moved = 0
let active = false

function down(e: PointerEvent) {
  active = true
  startX = e.clientX
  startY = e.clientY
  moved = 0
  dragging.value = true
  ;(e.currentTarget as Element).setPointerCapture?.(e.pointerId)
}

function move(e: PointerEvent) {
  if (!active) return
  const mx = e.clientX - startX
  const my = e.clientY - startY
  /* 纵向滚动时不误触发左右甩牌 */
  if (Math.abs(my) > Math.abs(mx) && Math.abs(mx) < 12) return
  dx.value = mx
  moved = Math.max(moved, Math.abs(mx))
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

/** 评分：牌飞出去、乐观更新共享队列与统计并写回思源 */
function pick(rating: Rating) {
  const card = current.value
  if (busy.value || !card) return
  busy.value = true
  const right = rating === "good" || rating === "easy"
  dragging.value = false
  dx.value = (right ? 1 : -1) * 320
  const cost = Date.now() - shownAt
  flyTimer = window.setTimeout(() => {
    flyTimer = 0
    void submitReview(uid, card, rating, cost)
    revealed.value = false
    dx.value = 0
    busy.value = false
    shownAt = Date.now()
  }, 200)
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
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: clamp(8px, 3.5cqh, 14px);
  padding: clamp(4px, 2cqmin, 8px);
  outline: none;
}

/* 牌堆吃满卡片空间，同时保留右下微量呼吸边距呈现立体斜向堆叠感 */
.fc-deck {
  position: relative;
  flex: 1 1 0;
  width: 100%;
  min-width: 0;
  min-height: 0;
  cursor: grab;
  touch-action: pan-y;
}
.fc-deck:active { cursor: grabbing; }

.fc-slide {
  position: absolute;
  inset: 4px 26px 30px 4px;
  display: flex;
  flex-direction: column;
  padding: clamp(12px, 5cqmin, 24px);
  border-radius: var(--desk-r-card, 18px);
  background: var(--tone);
  color: #fff; /* css-literal-ok */
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 26%), /* css-literal-ok */
    inset 0 0 0 1px rgb(255 255 255 / 12%), /* css-literal-ok */
    0 12px 28px rgb(0 0 0 / 26%), /* css-literal-ok */
    0 3px 8px rgb(0 0 0 / 16%); /* css-literal-ok */
  overflow: hidden;
  transform-origin: 50% 60%;
  transition: transform 0.34s cubic-bezier(0.2, 0.8, 0.2, 1), filter 0.3s ease;
  will-change: transform;
}

.fc-slide.is-back {
  box-shadow:
    inset 0 0 0 2px rgb(255 255 255 / 38%), /* css-literal-ok */
    0 10px 28px rgb(0 0 0 / 22%); /* css-literal-ok */
}

.fc-head {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: clamp(6px, 2.5cqh, 12px);
  font-size: clamp(10px, 3.6cqmin, 13px);
  opacity: 0.85;
}

.fc-face {
  padding: 2px 8px;
  border-radius: 999px;
  background: rgb(255 255 255 / 18%); /* css-literal-ok */
  font-weight: 600;
}

.fc-slide.is-back .fc-face {
  background: rgb(255 255 255 / 30%); /* css-literal-ok */
}

.fc-progress { font-weight: 600; }

/* 正文区：短内容居中，长内容支持卡片内平滑滚动 */
.fc-scroll {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  overflow-y: auto;
  scrollbar-width: none;
}
.fc-scroll::-webkit-scrollbar { display: none; }

.fc-text {
  width: 100%;
  margin: auto 0;
  font-size: clamp(14px, min(6.5cqh, 5.8cqw), 28px);
  line-height: 1.6;
  font-weight: 600;
  text-align: center;
  white-space: pre-wrap;
  word-break: break-word;
}
.fc-text.is-multi {
  text-align: left;
  font-size: clamp(13px, min(5.4cqh, 4.8cqw), 22px);
}

/* 挖空胶囊：正面虚线占位、背面柔光实体高亮 */
.fc-blank {
  display: inline-block;
  min-width: 2.6em;
  margin: 0 3px;
  padding: 0 8px;
  border-radius: 6px;
  border: 1.5px dashed rgb(255 255 255 / 55%); /* css-literal-ok */
  background: rgb(255 255 255 / 12%); /* css-literal-ok */
  color: rgb(255 255 255 / 78%); /* css-literal-ok */
  font-weight: 500;
  letter-spacing: 0.1em;
}
.fc-hit {
  display: inline;
  margin: 0 2px;
  padding: 1px 7px;
  border-radius: 6px;
  background: rgb(255 255 255 / 26%); /* css-literal-ok */
  box-shadow: inset 0 0 0 1px rgb(255 255 255 / 32%); /* css-literal-ok */
  color: #fff; /* css-literal-ok */
  font-weight: 700;
}

/* 问答卡背面双区：上问题回顾（弱化） + 下答案面板（聚焦） */
.fc-qa-back {
  display: flex;
  flex-direction: column;
  gap: clamp(8px, 3cqh, 14px);
  width: 100%;
  margin: auto 0;
}
.fc-q-ref {
  margin: 0;
  padding-left: 8px;
  border-left: 2px solid rgb(255 255 255 / 35%); /* css-literal-ok */
  font-size: clamp(11px, 3.8cqmin, 14px);
  line-height: 1.45;
  color: rgb(255 255 255 / 72%); /* css-literal-ok */
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  text-align: left;
}
.fc-a-box {
  width: 100%;
  padding: clamp(10px, 4cqmin, 18px);
  border-radius: 12px;
  background: rgb(0 0 0 / 16%); /* css-literal-ok */
  box-shadow: inset 0 0 0 1px rgb(255 255 255 / 20%); /* css-literal-ok */
}
.fc-a-box .fc-text {
  margin: 0;
  font-size: clamp(13px, min(5.6cqh, 5cqw), 23px);
}

.fc-tip {
  flex: none;
  margin-top: clamp(4px, 2cqh, 10px);
  font-size: clamp(10px, 3.2cqmin, 12px);
  text-align: center;
  opacity: 0.65;
}

.fc-actions {
  flex: none;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  width: min(100%, 340px);
  height: clamp(32px, 11cqh, 40px);
  border-radius: 999px;
  overflow: hidden;
  background: color-mix(in srgb, var(--c-surface-solid) 94%, transparent);
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--c-border) 70%, transparent),
    var(--c-shadow);
}

.fc-btn {
  height: 100%;
  border: 0;
  background: transparent;
  color: var(--c-text);
  font-size: clamp(11px, 3.6cqmin, 13px);
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  cursor: pointer;
  transition: background 0.16s ease;
}
.fc-btn + .fc-btn { border-left: 1px solid color-mix(in srgb, var(--c-border) 55%, transparent); }
.fc-btn[data-g="again"] { color: var(--fc-again); }
.fc-btn[data-g="hard"] { color: var(--fc-hard); }
.fc-btn[data-g="good"] { color: var(--fc-good); }
.fc-btn[data-g="easy"] { color: var(--fc-easy); }
.fc-btn[data-g="again"]:hover { background: color-mix(in srgb, var(--fc-again) 16%, transparent); }
.fc-btn[data-g="hard"]:hover { background: color-mix(in srgb, var(--fc-hard) 16%, transparent); }
.fc-btn[data-g="good"]:hover { background: color-mix(in srgb, var(--fc-good) 16%, transparent); }
.fc-btn[data-g="easy"]:hover { background: color-mix(in srgb, var(--fc-easy) 16%, transparent); }
.fc-btn:disabled { opacity: 0.45; cursor: default; }

/* 学完 / 空态占位卡面：稳稳占住卡片位置，不再空白塌陷 */
.fc-done {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: clamp(6px, 2.8cqh, 12px);
  width: 100%;
  height: 100%;
  padding: clamp(14px, 6cqmin, 26px);
  border-radius: var(--desk-r-card, 18px);
  background: var(--c-panel-fill);
  backdrop-filter: blur(var(--desk-blur-regular, 18px));
  -webkit-backdrop-filter: blur(var(--desk-blur-regular, 18px));
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--c-border) 65%, transparent),
    0 8px 24px rgb(0 0 0 / 12%); /* css-literal-ok */
  color: var(--c-text);
  text-align: center;
}

.fc-done.is-finished {
  background: var(--fc-tone-2);
  color: #fff; /* css-literal-ok */
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 26%), /* css-literal-ok */
    inset 0 0 0 1px rgb(255 255 255 / 14%), /* css-literal-ok */
    0 10px 26px rgb(0 0 0 / 22%); /* css-literal-ok */
}

.fc-done-icon {
  display: grid;
  place-items: center;
  width: clamp(40px, 16cqmin, 54px);
  height: clamp(40px, 16cqmin, 54px);
  border-radius: 50%;
  background: color-mix(in srgb, var(--c-text) 8%, transparent);
  color: var(--fc-easy);
}

.fc-done.is-finished .fc-done-icon {
  background: rgb(255 255 255 / 18%); /* css-literal-ok */
  color: #fff; /* css-literal-ok */
}

.fc-done-title {
  font-size: clamp(14px, 5.5cqmin, 20px);
  font-weight: 700;
  line-height: 1.3;
}

.fc-done-sub {
  margin: 0;
  max-width: 26ch;
  font-size: clamp(11px, 3.8cqmin, 13.5px);
  line-height: 1.5;
  color: var(--c-text-3);
}

.fc-done.is-finished .fc-done-sub {
  color: rgb(255 255 255 / 80%); /* css-literal-ok */
}

.fc-done-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin-top: 2px;
  padding: 5px 12px;
  border: 0;
  border-radius: 999px;
  background: color-mix(in srgb, var(--c-text) 9%, transparent);
  color: var(--c-text-2);
  font-size: clamp(10.5px, 3.4cqmin, 12px);
  font-weight: 600;
  cursor: pointer;
  transition: background 0.16s ease, transform 0.16s ease;
}
.fc-done-btn:hover { background: color-mix(in srgb, var(--c-text) 15%, transparent); }

.fc-done.is-finished .fc-done-btn {
  background: rgb(255 255 255 / 18%); /* css-literal-ok */
  color: #fff; /* css-literal-ok */
}
.fc-done.is-finished .fc-done-btn:hover {
  background: rgb(255 255 255 / 28%); /* css-literal-ok */
}
</style>
