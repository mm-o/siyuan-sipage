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
          <i class="hb-today-mark">{{ isDone(habit, today) ? "✓" : "" }}</i>
          <span class="desk-ellipsis">{{ nameOf(habit) }}</span>
          <em>{{ metaOf(habit) }}</em>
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
import { bump, dayKey, habits, isDone, valueOf, type Habit } from "@/core/habits"

const list = computed(() => habits.list)
const today = dayKey()
const done = computed(() => list.value.filter((h) => isDone(h, today)).length)
const total = computed(() => list.value.length)

const nameOf = (habit: Habit) => habit.name || t(`card.habit.preset.${habit.id}`)

function metaOf(habit: Habit) {
  if (habit.goal === "count") return `${valueOf(habit, today)} / ${habit.target}`
  return isDone(habit, today) ? t("card.habit.done") : t("card.habit.pending")
}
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

.hb-today-mark {
  flex: none;
  display: grid;
  place-items: center;
  width: 16px;
  height: 16px;
  border: 1px solid var(--c-habit-blue);
  border-radius: 50%;
  color: var(--c-on-accent);
  font-size: 10px;
  font-style: normal;
}

.hb-today-row[data-color="green"] .hb-today-mark { border-color: var(--c-habit-green); }
.hb-today-row[data-color="amber"] .hb-today-mark { border-color: var(--c-habit-amber); }
.hb-today-row[data-color="violet"] .hb-today-mark { border-color: var(--c-habit-violet); }
.hb-today-row[data-color="rose"] .hb-today-mark { border-color: var(--c-habit-rose); }
.hb-today-row[data-color="cyan"] .hb-today-mark { border-color: var(--c-habit-cyan); }

.hb-today-row.is-done .hb-today-mark {
  background: var(--c-habit-blue);
}

.hb-today-row.is-done[data-color="green"] .hb-today-mark { background: var(--c-habit-green); }
.hb-today-row.is-done[data-color="amber"] .hb-today-mark { background: var(--c-habit-amber); }
.hb-today-row.is-done[data-color="violet"] .hb-today-mark { background: var(--c-habit-violet); }
.hb-today-row.is-done[data-color="rose"] .hb-today-mark { background: var(--c-habit-rose); }
.hb-today-row.is-done[data-color="cyan"] .hb-today-mark { background: var(--c-habit-cyan); }

.hb-today-row em {
  margin-left: auto;
  color: var(--desk-text-3);
  font-size: var(--desk-fs-caption);
  font-style: normal;
}
</style>
