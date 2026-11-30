<template>
  <div class="hb-card desk-card-col">
    <!-- 概览：今日完成 n / 总数（对齐 iTab 的大数字 + 小标签） -->
    <div v-if="habits.length" class="hb-summary">
      <b>{{ doneCount }}<small> / {{ habits.length }}</small></b>
      <span>{{ t("card.habit.summary") }}</span>
    </div>

    <div v-if="!habits.length" class="hb-state desk-card-body desk-empty is-tight" data-state="empty">
      <EmptyArt />
      <span>{{ t("card.habit.empty") }}</span>
    </div>

    <!-- 一行一个习惯：圆圈 + 名字 + 状态 + 底部进度条 -->
    <ul v-else class="hb-list desk-card-rows">
      <li v-for="habit in habits" :key="habit.id">
        <button
          class="hb-row"
          :class="{ 'is-done': isDone(habit, today) }"
          :data-color="habit.color"
          type="button"
          :aria-pressed="isDone(habit, today)"
          :aria-label="labelOf(habit)"
          @click.stop="check(habit)"
        >
          <i class="hb-mark">{{ isDone(habit, today) ? "✓" : "" }}</i>
          <span class="hb-text">
            <strong class="hb-name desk-ellipsis">{{ nameOf(habit) }}</strong>
            <em class="hb-meta">{{ metaOf(habit) }}</em>
          </span>
          <b class="hb-bar" :style="{ width: `${progressOf(habit, valueOf(habit, today)) * 100}%` }" />
        </button>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
/**
 * 习惯打卡卡（桌面）
 *
 * 对齐 iTab / Homepage 的交互：顶部"今日完成 n / 总数"，一行一个习惯，
 * 左边的圆圈点一下就是打卡（勾选型切换，计数型 +1，到目标封顶），
 * 行底部一条按习惯颜色走的进度条，右侧文字是"已完成 / 待完成"或"3 / 8 杯"。
 */
import { computed, watchEffect } from "vue"
import { EmptyArt } from "@/ui/controls"
import { setCaption } from "@/core/store"
import { t } from "@/core/i18n"
import { bump, dayKey, habitOf, isDone, progressOf, valueOf, type Habit } from "./habit"
import "./Habit.css"

const props = defineProps<{ size?: string; w?: number; h?: number; uid?: string }>()

const state = habitOf(props.uid || "habit")
const habits = computed(() => state.habits)
const today = dayKey()
const doneCount = computed(() => habits.value.filter((h) => isDone(h, today)).length)
const nameOf = (habit: Habit) => habit.name || t(`card.habit.preset.${habit.id}`)

function metaOf(habit: Habit) {
  if (habit.goal === "count") return `${valueOf(habit, today)} / ${habit.target} ${habit.unit}`.trim()
  return isDone(habit, today) ? t("card.habit.done") : t("card.habit.pending")
}

const labelOf = (habit: Habit) => `${nameOf(habit)} · ${metaOf(habit)}`

function check(habit: Habit) {
  bump(habit, dayKey())
}

watchEffect(() =>
  setCaption(props.uid || "habit", t("card.habit.today", { done: doneCount.value, total: habits.value.length })),
)
</script>
