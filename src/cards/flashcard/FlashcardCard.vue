<template>
  <div class="fc-card" tabindex="0" @keydown="onKey">
    <div v-if="!queue.length" class="fc-empty desk-empty is-tight" data-state="empty">
      <EmptyArt />
      <span>{{ t("card.flashcard.empty") }}</span>
    </div>

    <template v-else>
      <div class="fc-head">
        <span class="fc-step">{{ Math.min(index + 1, queue.length) }}<i>/{{ queue.length }}</i></span>
        <span class="fc-due">{{ t("card.flashcard.due", { n: due }) }}</span>
      </div>

      <button
        class="fc-stage"
        :class="{ 'is-back': revealed }"
        type="button"
        :aria-label="revealed ? t('card.flashcard.back') : t('card.flashcard.front')"
        @click.stop="revealed = !revealed"
      >
        <span class="fc-face fc-front">
          <b class="fc-text">{{ current?.front }}</b>
          <em class="fc-hint">{{ t("card.flashcard.tapToFlip") }}</em>
        </span>
        <span class="fc-face fc-back">
          <b class="fc-text is-answer">{{ current?.back }}</b>
        </span>
      </button>

      <div class="fc-grades" :class="{ 'is-on': revealed }">
        <button
          v-for="g in GRADES"
          :key="g"
          class="fc-grade"
          :data-g="g"
          type="button"
          :tabindex="revealed ? 0 : -1"
          @click.stop="rate(g)"
        >
          {{ t(`card.flashcard.grade.${g}`) }}
        </button>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
/**
 * 闪卡卡：正面问、反面答，点一下（或空格）翻面，三档自评决定下次复习时间。
 * 卡片只管「学」，增删卡与重置在详情里。
 */
import { computed, ref, watch, watchEffect } from "vue"
import { EmptyArt } from "@/ui/controls"
import { setCaption } from "@/core/store"
import { t } from "@/core/i18n"
import { GRADES, dueCount, flashOf, grade, queueOf, type Grade } from "./flashcard"

const props = defineProps<{ size?: string; w?: number; h?: number; uid?: string }>()
const uid = props.uid || "flashcard"
const state = flashOf(uid)
const queue = queueOf(state)
const due = computed(() => dueCount(state))

const index = ref(0)
const revealed = ref(false)
const current = computed(() => queue.value[Math.min(index.value, queue.value.length - 1)])

/* 换卡就收起答案 */
watch(current, () => {
  revealed.value = false
})

function rate(g: Grade) {
  const item = current.value
  if (!item) return
  grade(item, g)
  /* 忘了的卡回到队尾，本轮内还会再见一次 */
  index.value = index.value + 1 >= queue.value.length ? 0 : index.value + 1
  revealed.value = false
}

/* 底部那行字：待学多少 */
watchEffect(() => setCaption(uid, t("card.flashcard.caption", { n: due.value })))

/* 空格翻面、1/2/3 打分：只在这张卡上生效 */
function onKey(e: KeyboardEvent) {
  if (e.code === "Space") {
    e.preventDefault()
    revealed.value = !revealed.value
  } else if (revealed.value && (e.key === "1" || e.key === "2" || e.key === "3")) {
    rate(GRADES[Number(e.key) - 1])
  }
}
</script>

<style scoped>
.fc-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
  height: 100%;
  min-height: 0;
  padding: 8px;
}
.fc-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  font-size: 9px;
  color: var(--c-text-3);
  font-variant-numeric: tabular-nums;
}
.fc-step b,
.fc-step {
  font-weight: 700;
}
.fc-step i {
  font-style: normal;
  opacity: 0.55;
}

/* 翻面：两层背靠背，靠 rotateY 换面 */
.fc-stage {
  position: relative;
  flex: 1 1 auto;
  min-height: 0;
  padding: 0;
  border: 0;
  background: transparent;
  perspective: 620px;
  cursor: pointer;
  transform-style: preserve-3d;
  transition: transform 0.26s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.fc-stage.is-back {
  transform: rotateY(180deg);
}
.fc-face {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px;
  border-radius: 12px;
  backface-visibility: hidden;
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--c-border) 70%, transparent);
}
.fc-front {
  background: color-mix(in srgb, var(--c-surface-solid) 78%, transparent);
  color: var(--c-text);
}
.fc-back {
  transform: rotateY(180deg);
  background: color-mix(in srgb, var(--c-primary) 16%, var(--c-surface-solid));
  color: var(--c-text);
}
.fc-text {
  font-size: 12px;
  line-height: 1.4;
  font-weight: 700;
  text-align: center;
  overflow: hidden;
  word-break: break-word;
  max-height: 100%;
}
.fc-text.is-answer {
  font-weight: 600;
  font-size: 11px;
}
.fc-hint {
  font-style: normal;
  font-size: 8px;
  color: var(--c-text-3);
}

.fc-grades {
  display: flex;
  gap: 4px;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.18s ease;
}
.fc-grades.is-on {
  opacity: 1;
  pointer-events: auto;
}
.fc-grade {
  flex: 1 1 0;
  height: 22px;
  border: 0;
  border-radius: 7px;
  background: color-mix(in srgb, var(--c-text) 8%, transparent);
  color: var(--c-text);
  font-size: 9px;
  cursor: pointer;
}
.fc-grade:hover {
  background: color-mix(in srgb, var(--c-text) 14%, transparent);
}
.fc-grade[data-g="again"]:hover {
  background: color-mix(in srgb, oklch(0.62 0.19 25) 26%, transparent); /* css-literal-ok */
}
.fc-grade[data-g="easy"]:hover {
  background: color-mix(in srgb, var(--c-primary) 26%, transparent);
}

.fc-empty {
  flex: 1 1 auto;
}
</style>
