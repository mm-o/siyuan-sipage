<template>
  <!-- 今日打卡：日历详情右侧复用，和日程 / 日记同一套 .desk-block 结构 -->
  <section class="desk-block hb-today">
    <header class="desk-block-head hb-today-head">
      <b>{{ t("card.habit.name") }}</b>
      <span class="desk-badge" :class="{ 'is-on': done < total }">{{ done }}/{{ total }}</span>
      <span class="desk-block-grow" />
      <GlassButton :icon="Settings2" :label="t('card.habit.manage')" @click="requestDetail('habit')" />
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
.hb-today-head {
  min-height: 28px;
  align-items: center;
}

.hb-today-row {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--desk-sp-1h);
  width: 100%;
  padding: 5px 6px;
  border: 0;
  border-radius: var(--c-radius-sm, 8px);
  background: transparent;
  color: var(--desk-text-2);
  font: inherit;
  font-size: var(--desk-fs-sm);
  text-align: left;
  cursor: pointer;
  transition: background var(--desk-dur-fast) var(--desk-ease);
}

.hb-today-row:hover {
  background: color-mix(in srgb, var(--c-text) 6%, transparent);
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
  background: color-mix(in srgb, var(--hb, var(--c-accent)) 18%, transparent);
  color: var(--hb, var(--c-accent));
}


.hb-today-row.is-done .hb-today-tile {
  background: var(--hb, var(--c-accent));
  color: var(--c-on-accent);
}

.hb-today-row.is-done.hb-today-row.is-done.hb-today-row.is-done.hb-today-row.is-done.hb-today-row.is-done
.hb-today-row em {
  margin-left: auto;
  color: var(--desk-text-3);
  font-size: var(--desk-fs-caption);
  font-style: normal;
}
</style>
