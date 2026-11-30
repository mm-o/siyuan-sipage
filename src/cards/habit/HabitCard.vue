<template>
  <div class="hb-card desk-card-col">
    <!-- 概览：今日完成 n / 总数 -->
    <div v-if="list.length" class="hb-summary">
      <b>{{ doneCount }}<small> / {{ list.length }}</small></b>
      <span>{{ t("card.habit.summary") }}</span>
    </div>

    <div v-if="!list.length" class="hb-state desk-card-body desk-empty is-tight" data-state="empty">
      <EmptyArt />
      <span>{{ t("card.habit.empty") }}</span>
    </div>

    <!-- 一行一个习惯：圆圈 + 名字/状态 + 底部进度条 -->
    <ul v-else class="hb-list desk-card-rows">
      <li v-for="habit in list" :key="habit.id">
        <button
          class="hb-row"
          :class="{ 'is-done': isDone(habit, today) }"
          :data-color="habit.color"
          type="button"
          :aria-pressed="isDone(habit, today)"
          :aria-label="`${nameOf(habit)} · ${metaOf(habit)}`"
          @click.stop="bump(habit, today)"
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
 * 数据在 core/habits（日历详情右侧也读同一份）；这里只做展示与打卡：
 * 概览 n / 总数、一行一个习惯（圆圈 + 名字 + 状态 + 底部进度条），点整行即打卡。
 */
import { computed, watchEffect } from "vue"
import { EmptyArt } from "@/ui/controls"
import { setCaption } from "@/core/store"
import { t } from "@/core/i18n"
import { bump, dayKey, habits, isDone, progressOf, valueOf, type Habit } from "@/core/habits"
import "./Habit.css"

const props = defineProps<{ size?: string; w?: number; h?: number; uid?: string }>()

const list = computed(() => habits.list)
const today = dayKey()
const doneCount = computed(() => list.value.filter((h) => isDone(h, today)).length)

const nameOf = (habit: Habit) => habit.name || t(`card.habit.preset.${habit.id}`)

function metaOf(habit: Habit) {
  if (habit.goal === "count") return `${valueOf(habit, today)} / ${habit.target} ${habit.unit}`.trim()
  return isDone(habit, today) ? t("card.habit.done") : t("card.habit.pending")
}

watchEffect(() =>
  setCaption(props.uid || "habit", t("card.habit.today", { done: doneCount.value, total: list.value.length })),
)
</script>
