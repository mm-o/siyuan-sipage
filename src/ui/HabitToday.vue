<template>
  <!-- 今日打卡：日历详情右侧复用，和日程 / 日记同一套 .desk-block 结构 -->
  <section class="desk-block hb-today">
    <header class="desk-block-head">
      <b>{{ t("card.habit.name") }}</b>
      <span class="desk-badge" :class="{ 'is-on': done < total }">{{ done }}/{{ total }}</span>
      <span class="desk-block-grow" />
      <GlassButton text :icon="Settings2" :label="t('card.habit.manage')" @click="requestDetail('habit')" />
    </header>

    <ul class="desk-block-list mm-scroll">
      <li v-for="habit in list" :key="habit.id">
        <button
          class="hb-today-row"
          :class="{ 'is-done': isDone(habit, today) }"
          :data-color="habit.color"
          type="button"
          :aria-pressed="isDone(habit, today)"
          @click="bump(habit, today)"
        >
          <span class="hb-today-tile"><component :is="iconOf(habit.icon)" :size="12" :stroke-width="2" /></span>
          <span class="desk-ellipsis">{{ nameOf(habit) }}</span>
          <em>{{ meta(habit) }}</em>
        </button>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
/**
 * 今日打卡（共享块）：日历详情右侧用它把"日记 / 日程 / 打卡"收在一处。
 *
 * 数据与习惯卡同源（`core/habits`），点一下就是今天的打卡；「管理」打开习惯详情。
 */
import { computed } from "vue"
import { Settings2 } from "lucide-vue-next"
import { GlassButton } from "@/ui/controls"
import { requestDetail } from "@/core/store"
import { t } from "@/core/i18n"
import { iconOf } from "@/ui/habitIcons"
import { bump, dayKey, dueToday, isDone, metaOf, type Habit } from "@/core/habits"

/* 只列今天该做的：按"每周哪几天"过滤，归档的不出现 */
const list = computed(() => dueToday())
const today = dayKey()
const done = computed(() => list.value.filter((h) => isDone(h, today)).length)
const total = computed(() => list.value.length)

const nameOf = (habit: Habit) => habit.name || t(`card.habit.preset.${habit.id}`)

const meta = (habit: Habit) =>
  metaOf(habit, today, nameOf, { done: t("card.habit.done"), pending: t("card.habit.pending") })
</script>

<style scoped>
.hb-today-row {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--desk-sp-1h);
  width: 100%;
  padding: 4px 0;
  border: 0;
  background: transparent;
  color: var(--desk-text-2);
  font: inherit;
  font-size: var(--desk-fs-sm);
  text-align: left;
  cursor: pointer;
}

.hb-today-row.is-done {
  color: var(--desk-text);
}

.hb-today-tile {
  flex: none;
  display: grid;
  place-items: center;
  width: 20px;
  height: 20px;
  border-radius: 6px;
  background: color-mix(in srgb, var(--c-habit-blue) 18%, transparent);
  color: var(--c-habit-blue);
}

[data-color="green"] .hb-today-tile { background: color-mix(in srgb, var(--c-habit-green) 18%, transparent); color: var(--c-habit-green); }
[data-color="amber"] .hb-today-tile { background: color-mix(in srgb, var(--c-habit-amber) 18%, transparent); color: var(--c-habit-amber); }
[data-color="violet"] .hb-today-tile { background: color-mix(in srgb, var(--c-habit-violet) 18%, transparent); color: var(--c-habit-violet); }
[data-color="rose"] .hb-today-tile { background: color-mix(in srgb, var(--c-habit-rose) 18%, transparent); color: var(--c-habit-rose); }
[data-color="cyan"] .hb-today-tile { background: color-mix(in srgb, var(--c-habit-cyan) 18%, transparent); color: var(--c-habit-cyan); }

.hb-today-row.is-done .hb-today-tile {
  background: var(--c-habit-blue);
  color: var(--c-on-accent);
}

.hb-today-row.is-done[data-color="green"] .hb-today-tile { background: var(--c-habit-green); }
.hb-today-row.is-done[data-color="amber"] .hb-today-tile { background: var(--c-habit-amber); }
.hb-today-row.is-done[data-color="violet"] .hb-today-tile { background: var(--c-habit-violet); }
.hb-today-row.is-done[data-color="rose"] .hb-today-tile { background: var(--c-habit-rose); }
.hb-today-row.is-done[data-color="cyan"] .hb-today-tile { background: var(--c-habit-cyan); }

.hb-today-row em {
  margin-left: auto;
  color: var(--desk-text-3);
  font-size: var(--desk-fs-caption);
  font-style: normal;
}
</style>
