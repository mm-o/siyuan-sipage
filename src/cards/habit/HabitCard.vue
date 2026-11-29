<template>
  <div class="hb-card desk-card-col">
    <div v-if="!habits.length" class="hb-state desk-card-body desk-empty is-tight" data-state="empty">
      <EmptyArt />
      <span>{{ t("card.habit.empty") }}</span>
    </div>
    <ul v-else class="hb-list desk-card-rows">
      <li v-for="habit in habits" :key="habit.id" class="hb-row desk-card-row" data-part="item">
        <span class="hb-emoji" aria-hidden="true">{{ habit.emoji }}</span>
        <span class="hb-text">
          <span class="hb-name desk-ellipsis">{{ nameOf(habit) }}</span>
          <span class="hb-meta">{{ t("card.habit.streak", { n: streakOf(habit) }) }}</span>
        </span>
        <button
          class="hb-check"
          :class="{ 'is-done': isDone(habit, today) }"
          type="button"
          :aria-label="t('card.habit.toggle', { name: nameOf(habit) })"
          :aria-pressed="isDone(habit, today)"
          @click.stop="check(habit)"
        >
          <Check v-if="isDone(habit, today)" :size="13" :stroke-width="3" />
        </button>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
/**
 * 习惯打卡卡（桌面）
 *
 * 一行一个习惯：左边表情 + 名字 + 连续天数，右边圆圈点一下就是今天的打卡。
 * 点行的其它地方打开详情（日历格子、改名字、每周目标都放详情里）。
 */
import { computed, watchEffect } from "vue"
import { Check } from "lucide-vue-next"
import { EmptyArt } from "@/ui/controls"
import { setCaption } from "@/core/store"
import { t } from "@/core/i18n"
import "./Habit.css"
import { dayKey, habitOf, isDone, streakOf, toggleDay, type Habit } from "./habit"

const props = defineProps<{ size?: string; w?: number; h?: number; uid?: string }>()

const state = habitOf(props.uid || "habit")
const habits = computed(() => state.habits)
const today = dayKey()
const doneCount = computed(() => habits.value.filter((h) => isDone(h, today)).length)

/** 种子习惯没有名字：回落到占位名，避免空行 */
function nameOf(habit: Habit) {
  return habit.name || t(`card.habit.preset.${habit.id}`)
}

function check(habit: Habit) {
  toggleDay(habit, dayKey())
}

/* 标题：今天打了几个 */
watchEffect(() =>
  setCaption(props.uid || "habit", t("card.habit.today", { done: doneCount.value, total: habits.value.length })),
)
</script>
