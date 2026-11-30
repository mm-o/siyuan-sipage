<template>
  <div class="hb-panel desk-seq">
    <div class="hb-body">
      <!-- 左：习惯列表（颜色点 + 今日进度）+ 新建 -->
      <aside class="hb-col desk-pane-col desk-pane is-left">
        <ul class="hb-habits desk-card-rows">
          <li v-for="habit in habits" :key="habit.id">
            <button
              class="hb-pick desk-card-row"
              :class="{ 'is-on': habit.id === state.activeId }"
              :data-color="habit.color"
              type="button"
              @click="state.activeId = habit.id"
            >
              <i class="hb-dot" />
              <span class="hb-name desk-ellipsis">{{ nameOf(habit) }}</span>
              <span class="hb-count">{{ shortOf(habit) }}</span>
            </button>
          </li>
        </ul>

        <form class="hb-new desk-inline" @submit.prevent="create">
          <GlassField v-model="draft" class="hb-new-field" :label="t('card.habit.newPlaceholder')" :placeholder="t('card.habit.newPlaceholder')" />
          <GlassButton type="submit" :icon="Plus" :label="t('card.habit.add')" />
        </form>
      </aside>

      <!-- 中：最近 28 天格子，点格子 = 打卡 / 取消（计数型 +1） -->
      <section class="hb-main desk-pane-main desk-pane is-mid">
        <header class="hb-head desk-inline">
          <b class="hb-title">{{ current ? nameOf(current) : "" }}</b>
          <span class="desk-note">{{ t("card.habit.range") }}</span>
        </header>

        <div v-if="current" class="hb-grid">
          <button
            v-for="cell in cells"
            :key="cell.key"
            class="hb-cell"
            :class="{ 'is-today': cell.key === today }"
            :data-color="current.color"
            :style="{ '--hb-a': cell.progress }"
            type="button"
            :aria-label="`${cell.key} · ${cell.value}`"
            @click="bump(current, cell.key)"
          >
            <span class="hb-cell-day">{{ cell.day }}</span>
            <small v-if="current.goal === 'count' && cell.value" class="hb-cell-value">{{ cell.value }}</small>
          </button>
        </div>
      </section>

      <!-- 右：统计 + 编辑器（名字 / 颜色 / 目标类型 / 目标与单位） -->
      <aside class="hb-side desk-pane-col desk-pane is-right">
        <template v-if="current">
          <div class="hb-stats">
            <div class="hb-stat"><b>{{ streakOf(current) }}</b><span>{{ t("card.habit.statStreak") }}</span></div>
            <div class="hb-stat"><b>{{ recentCount(current, 7) }}</b><span>{{ t("card.habit.statWeek") }}</span></div>
            <div class="hb-stat"><b>{{ totalOf(current) }}</b><span>{{ t("card.habit.statTotal") }}</span></div>
          </div>

          <GlassField v-model="current.name" class="hb-field" :label="t('card.habit.nameLabel')" :placeholder="nameOf(current)" />

          <div class="hb-colors" role="group" :aria-label="t('card.habit.colorLabel')">
            <button
              v-for="color in COLORS"
              :key="color"
              class="hb-color"
              :class="{ 'is-on': current.color === color }"
              :data-color="color"
              type="button"
              :aria-label="color"
              @click="current.color = color"
            />
          </div>

          <Segmented v-model="current.goal" :options="GOALS" />

          <div v-if="current.goal === 'count'" class="hb-params desk-inline">
            <GlassField v-model.number="current.target" type="number" :label="t('card.habit.targetLabel')" />
            <GlassField v-model="current.unit" :label="t('card.habit.unitLabel')" :placeholder="t('card.habit.unitPlaceholder')" />
          </div>

          <div class="hb-actions desk-inline">
            <GlassButton text variant="danger" :icon="Trash2" :label="t('common.delete')" @click="remove(current.id)" />
          </div>
        </template>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * 习惯打卡详情（三栏，交互对齐 iTab 的习惯打卡）
 *
 * 左：习惯列表（颜色点 + 今日进度）+ 新建；中：最近 28 天格子（点 = 打卡 / 取消，计数型 +1）；
 * 右：连续 / 本周 / 总计 + 改名 / 换色 / 目标类型 / 目标与单位 / 删除。
 */
import { computed, ref } from "vue"
import { Plus, Trash2 } from "lucide-vue-next"
import { GlassButton, GlassField, Segmented } from "@/ui/controls"
import { t } from "@/core/i18n"
import {
  COLORS, activeHabit, addHabit, bump, dayKey, habitOf, isDone, progressOf, recentCount, recentDays,
  removeHabit, streakOf, valueOf, type Habit,
} from "./habit"
import "./HabitPanel.css"

const props = defineProps<{ uid?: string }>()
const state = habitOf(props.uid || "habit")

const habits = computed(() => state.habits)
const current = computed(() => activeHabit(state))
const draft = ref("")
const today = dayKey()

const GOALS = computed(() => [
  { value: "check" as const, label: t("card.habit.goalCheck") },
  { value: "count" as const, label: t("card.habit.goalCount") },
])

const cells = computed(() => {
  const habit = current.value
  if (!habit) return []
  return recentDays(habit, 28, today).map((cell) => ({ ...cell, day: Number(cell.key.slice(-2)) }))
})

const nameOf = (habit: Habit) => habit.name || t(`card.habit.preset.${habit.id}`)

function shortOf(habit: Habit) {
  if (habit.goal === "count") return `${valueOf(habit, today)}/${habit.target}`
  return isDone(habit, today) ? "✓" : "—"
}

/* 总计 = 达到目标的天数 */
function totalOf(habit: Habit) {
  return Object.keys(habit.values).filter((key) => progressOf(habit, habit.values[key]) >= 1).length
}

function create() {
  const name = draft.value.trim()
  if (!name) return
  addHabit(state, name)
  draft.value = ""
}

function remove(id: string) {
  removeHabit(state, id)
}
</script>
