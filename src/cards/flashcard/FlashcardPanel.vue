<template>
  <div class="fcp desk-pane">
    <!-- 左：大牌堆（和桌面同一套交互） -->
    <div class="fcp-stage">
      <FlashcardCard :uid="uid" mode="detail" />
    </div>

    <!-- 右：今日进度、连续性、留存、最近两周、设置 -->
    <aside class="fcp-side">
      <header class="fcp-head">
        <b>{{ t("card.flashcard.panelTitle") }}</b>
        <span>{{ t("card.flashcard.panelStat", { due, total: state.items.length }) }}</span>
      </header>

      <section class="fcp-kpi">
        <div>
          <b>{{ state.stats.easy + state.stats.again }}</b>
          <span>{{ t("card.flashcard.kpiToday") }}</span>
        </div>
        <div>
          <b>{{ streak }}</b>
          <span>{{ t("card.flashcard.kpiStreak") }}</span>
        </div>
        <div>
          <b>{{ weekRate === null ? "—" : `${weekRate}%` }}</b>
          <span>{{ t("card.flashcard.kpiWeek") }}</span>
        </div>
      </section>

      <!-- 今日目标：复习数 / 目标，可调 -->
      <section class="fcp-goal">
        <div class="fcp-goal-head">
          <span>{{ t("card.flashcard.goal", { n: state.goal }) }}</span>
          <b>{{ todayCount }}<i>/{{ state.goal }}</i></b>
        </div>
        <span class="fcp-track"><i :style="{ width: `${Math.min(100, (todayCount / state.goal) * 100)}%` }" /></span>
        <div class="fcp-step">
          <button type="button" @click="state.goal = Math.max(5, state.goal - 5)">−5</button>
          <button type="button" @click="state.goal = Math.min(200, state.goal + 5)">+5</button>
        </div>
      </section>

      <!-- 最近 14 天：绿色记对、浅色记错，高度是当天复习量 -->
      <p class="fcp-cap">{{ t("card.flashcard.chart") }}</p>
      <section class="fcp-chart" :aria-label="t('card.flashcard.chart')">
        <i
          v-for="day in days"
          :key="day.key"
          :class="{ 'is-idle': !day.easy && !day.again }"
          :style="{ height: `${bar(day.easy + day.again)}px` }"
          :title="`${day.key} · ${day.easy + day.again}`"
        >
          <b :style="{ height: `${bar(day.easy)}px` }" />
        </i>
      </section>

      <section class="fcp-tools">
        <GlassButton :icon="RotateCcw" :label="t('card.flashcard.reset')" @click="reset" />
        <GlassButton :icon="Pencil" :label="t('card.flashcard.edit')" :active="editing" @click="editing = !editing" />
      </section>

      <div v-if="editing" class="fcp-editor">
        <div class="fcp-filter">
          <button
            v-for="f in FILTERS"
            :key="f"
            type="button"
            :class="{ 'is-on': filter === f }"
            @click="filter = f"
          >{{ t(`card.flashcard.filter.${f}`) }}</button>
        </div>
        <form class="fcp-add" @submit.prevent="add">
          <input v-model="draft.front" class="fcp-in" :placeholder="t('card.flashcard.front')" />
          <input v-model="draft.back" class="fcp-in is-answer" :placeholder="t('card.flashcard.back')" />
          <GlassButton :icon="Plus" :label="t('card.flashcard.add')" :disabled="!canAdd" @click="add" />
        </form>
        <ul class="fcp-list">
          <li v-for="item in shown" :key="item.id" class="fcp-item">
            <div class="fcp-fields">
              <input v-model="item.front" class="fcp-in" :placeholder="t('card.flashcard.front')" />
              <input v-model="item.back" class="fcp-in is-answer" :placeholder="t('card.flashcard.back')" />
            </div>
            <span class="fcp-due">{{ dueLabel(item) }}<i v-if="isMature(item)" class="fcp-mature" /></span>
            <GlassButton :icon="Trash2" :label="t('common.remove')" variant="danger" @click="remove(item.id)" />
          </li>
        </ul>
      </div>
    </aside>
  </div>
</template>

<script setup lang="ts">
/**
 * 闪卡详情：左牌堆右面板，同一块玻璃里 —— 今日进度、连续天数、7 日留存、
 * 最近 14 天柱状图，加上重置与改卡。数据全部来自卡片自身的复习记录。
 */
import { computed, reactive, ref } from "vue"
import { GlassButton } from "@/ui/controls"
import { Pencil, Plus, RotateCcw, Trash2 } from "lucide-vue-next"
import { t } from "@/core/i18n"
import { dueCount, dueLabel, flashOf, isMature, newItem, rateOf, recentDays, streakOf } from "./flashcard"
import FlashcardCard from "./FlashcardCard.vue"

const props = defineProps<{ mode?: string; uid?: string }>()
const uid = props.uid || "flashcard"
const state = flashOf(uid)

const due = computed(() => dueCount(state))
const streak = computed(() => streakOf(state))
const weekRate = computed(() => rateOf(state, 7))
const days = computed(() => recentDays(state, 14))
/** 柱高：当天最大值映射到 40px，最少 3px */
const bar = (n: number) => {
  const max = Math.max(1, ...days.value.map((d) => d.easy + d.again))
  return n ? Math.max(3, Math.round((n / max) * 40)) : 2
}

const todayCount = computed(() => state.stats.easy + state.stats.again)

/* 列表筛选：全部 / 待学 / 已掌握 */
const FILTERS = ["all", "due", "mature"] as const
const filter = ref<(typeof FILTERS)[number]>("all")
const shown = computed(() => {
  if (filter.value === "due") return state.items.filter((c) => c.due <= Date.now())
  if (filter.value === "mature") return state.items.filter((c) => isMature(c))
  return state.items
})

const editing = ref(false)
const draft = reactive({ front: "", back: "" })
const canAdd = computed(() => !!(draft.front.trim() || draft.back.trim()))

function add() {
  if (!canAdd.value) return
  state.items.push(newItem(draft.front.trim(), draft.back.trim()))
  draft.front = ""
  draft.back = ""
}

function remove(id: string) {
  state.items = state.items.filter((c) => c.id !== id)
}

function reset() {
  for (const item of state.items) {
    item.due = Date.now()
    item.ivl = 0
    item.seen = 0
  }
  state.stats = { day: state.stats.day, easy: 0, again: 0 }
}
</script>

<style scoped>
.fcp {
  display: flex;
  width: 100%;
  height: 100%;
  min-height: 0;
  padding: var(--desk-detail-pad, 20px);
  gap: 18px;
}
.fcp-stage {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  position: relative;
}

.fcp-side {
  flex: 0 0 300px;
  display: flex;
  flex-direction: column;
  gap: 18px;
  min-height: 0;
  padding-left: 20px;
  border-left: 1px solid color-mix(in srgb, var(--c-border) 60%, transparent);
  overflow: auto;
}
.fcp-head {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.fcp-head b {
  font-size: 13px;
}
.fcp-head span {
  font-size: 10.5px;
  color: var(--c-text-3);
}

/* 三个关键数字：大、少、贴在一起 */
.fcp-kpi {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}
.fcp-kpi div {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.fcp-kpi b {
  font-size: 24px;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}
.fcp-kpi span {
  font-size: 10px;
  color: var(--c-text-3);
}

/* 最近 14 天：一根根柱子，同一天里上面是记对 */
.fcp-cap {
  margin: -8px 0 -10px;
  font-size: 9.5px;
  color: var(--c-text-3);
}
.fcp-chart {
  display: flex;
  align-items: flex-end;
  gap: 3px;
  height: 56px;
  padding-bottom: 2px;
  border-bottom: 1px solid color-mix(in srgb, var(--c-border) 45%, transparent);
}
.fcp-chart i {
  flex: 1 1 0;
  position: relative;
  display: block;
  border-radius: 3px 3px 0 0;
  background: color-mix(in srgb, var(--fc-again) 32%, transparent);
}
.fcp-chart i b {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  border-radius: 3px 3px 0 0;
  background: var(--fc-easy);
}
.fcp-chart i.is-idle {
  background: color-mix(in srgb, var(--c-text) 8%, transparent);
}

.fcp-goal {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.fcp-goal-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  font-size: 10px;
  color: var(--c-text-3);
}
.fcp-goal-head b {
  font-size: 13px;
  color: var(--c-text);
  font-variant-numeric: tabular-nums;
}
.fcp-goal-head b i {
  font-style: normal;
  font-weight: 400;
  color: var(--c-text-3);
}
.fcp-track {
  display: block;
  height: 6px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--c-text) 10%, transparent);
  overflow: hidden;
}
.fcp-track i {
  display: block;
  height: 100%;
  border-radius: 999px;
  background: var(--fc-easy);
  transition: width 0.25s ease;
}
.fcp-step {
  display: flex;
  gap: 6px;
}
.fcp-step button {
  flex: 1 1 0;
  height: 20px;
  border: 0;
  border-radius: 6px;
  background: color-mix(in srgb, var(--c-text) 7%, transparent);
  color: var(--c-text-3);
  font-size: 9.5px;
  cursor: pointer;
}
.fcp-step button:hover {
  color: var(--c-text);
  background: color-mix(in srgb, var(--c-text) 14%, transparent);
}
.fcp-filter {
  display: flex;
  gap: 4px;
}
.fcp-filter button {
  flex: 1 1 0;
  height: 22px;
  border: 0;
  border-radius: 6px;
  background: color-mix(in srgb, var(--c-text) 6%, transparent);
  color: var(--c-text-3);
  font-size: 9.5px;
  cursor: pointer;
}
.fcp-filter button.is-on {
  background: color-mix(in srgb, var(--c-primary) 20%, transparent);
  color: var(--c-text);
}
.fcp-mature {
  display: inline-block;
  width: 5px;
  height: 5px;
  margin-left: 4px;
  border-radius: 50%;
  background: var(--fc-easy);
  vertical-align: middle;
}
.fcp-tools {
  display: flex;
  gap: 8px;
  margin-top: auto;
}
.fcp-editor {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 0;
}
.fcp-add {
  display: grid;
  gap: 5px;
}
.fcp-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-height: 0;
  overflow: auto;
}
.fcp-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px;
  border-radius: 9px;
  background: color-mix(in srgb, var(--c-text) 5%, transparent);
}
.fcp-fields {
  flex: 1 1 auto;
  display: grid;
  gap: 4px;
  min-width: 0;
}
.fcp-in {
  min-width: 0;
  height: 26px;
  padding: 0 7px;
  border: 0;
  border-radius: 7px;
  background: color-mix(in srgb, var(--c-surface-solid) 70%, transparent);
  color: var(--c-text);
  font: inherit;
  font-size: 11px;
  outline: none;
}
.fcp-in.is-answer {
  background: color-mix(in srgb, var(--c-primary) 12%, var(--c-surface-solid));
}
.fcp-due {
  flex: none;
  width: 40px;
  text-align: right;
  font-size: 9px;
  color: var(--c-text-3);
}
</style>
