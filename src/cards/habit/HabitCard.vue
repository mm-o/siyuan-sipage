<template>
  <div class="hb-card desk-card-col">
    <!-- 概览：今日完成 n / 今日应做 m -->
    <div v-if="list.length" class="hb-summary">
      <b>{{ doneCount }}<small> / {{ list.length }}</small></b>
      <span>{{ t("card.habit.summary") }}</span>
    </div>

    <div v-if="!list.length" class="hb-state desk-card-body desk-empty is-tight" data-state="empty">
      <EmptyArt />
      <span>{{ t("card.habit.empty") }}</span>
    </div>

    <ul v-else class="hb-list desk-card-rows">
      <li v-for="habit in list" :key="habit.id">
        <button
          class="hb-row"
          :class="{ 'is-done': isDone(habit, today) }"
          :data-color="habit.color"
          type="button"
          :aria-pressed="isDone(habit, today)"
          :aria-label="`${nameOf(habit)} · ${meta(habit)}`"
          @click.stop="bump(habit, today)"
        >
          <span class="hb-tile"><component :is="iconOf(habit.icon)" :size="14" :stroke-width="1.9" /></span>
          <span class="hb-text">
            <strong class="hb-name desk-ellipsis">{{ nameOf(habit) }}</strong>
            <em class="hb-meta">{{ meta(habit) }}</em>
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
 * 只列"今天该做"的习惯（按每周哪几天过滤），点整行打卡：
 * 勾选型切换、计数型 +步长、时长型 +分钟；行底进度条按习惯颜色走。
 */
import { computed, watchEffect } from "vue"
import { EmptyArt } from "@/ui/controls"
import { setCaption } from "@/core/store"
import { t } from "@/core/i18n"
import { bump, dayKey, dueToday, isDone, metaOf, progressOf, valueOf, type Habit } from "@/core/habits"
import { iconOf } from "@/ui/habitIcons"
import "./Habit.css"

const props = defineProps<{ size?: string; w?: number; h?: number; uid?: string }>()

const today = dayKey()
const list = computed(() => dueToday(today))
const doneCount = computed(() => list.value.filter((h) => isDone(h, today)).length)

const nameOf = (habit: Habit) => habit.name || t(`card.habit.preset.${habit.id}`)
const meta = (habit: Habit) => metaOf(habit, today, nameOf, { done: t("card.habit.done"), pending: t("card.habit.pending") })

watchEffect(() =>
  setCaption(props.uid || "habit", t("card.habit.today", { done: doneCount.value, total: list.value.length })),
)
</script>
