<template>
  <div class="hb-panel desk-seq">
    <div class="hb-body">
      <!-- 左：习惯列表 + 新建 -->
      <aside class="hb-col desk-pane-col desk-pane is-left">
        <ul class="hb-habits desk-card-rows">
          <li v-for="habit in habits" :key="habit.id">
            <button
              class="hb-pick desk-card-row"
              :class="{ 'is-on': habit.id === state.activeId }"
              type="button"
              @click="pick(habit.id)"
            >
              <span class="hb-emoji" aria-hidden="true">{{ habit.emoji }}</span>
              <span class="hb-name desk-ellipsis">{{ nameOf(habit) }}</span>
              <span class="hb-count">{{ recentCount(habit, 7) }}/{{ habit.target }}</span>
            </button>
          </li>
        </ul>

        <form class="hb-new desk-inline" @submit.prevent="create">
          <GlassField v-model="draft" class="hb-new-field" :label="t('card.habit.newPlaceholder')" :placeholder="t('card.habit.newPlaceholder')" />
          <GlassButton type="submit" :icon="Plus" :label="t('card.habit.add')" />
        </form>
      </aside>

      <!-- 中：最近 28 天格子，点格子补卡 / 取消 -->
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
            :class="{ 'is-done': cell.done, 'is-today': cell.key === today }"
            type="button"
            :aria-label="cell.key"
            :aria-pressed="cell.done"
            @click="toggle(cell.key)"
          >
            <span class="hb-cell-day">{{ cell.day }}</span>
          </button>
        </div>
      </section>

      <!-- 右：统计 + 编辑 -->
      <aside class="hb-side desk-pane-col desk-pane is-right">
        <template v-if="current">
          <div class="hb-stats">
            <div class="hb-stat"><b>{{ streakOf(current) }}</b><span>{{ t("card.habit.statStreak") }}</span></div>
            <div class="hb-stat"><b>{{ recentCount(current, 7) }}</b><span>{{ t("card.habit.statWeek") }}</span></div>
            <div class="hb-stat"><b>{{ current.days.length }}</b><span>{{ t("card.habit.statTotal") }}</span></div>
          </div>
          <GlassField class="hb-field" v-model="current.name" :label="t('card.habit.nameLabel')" :placeholder="nameOf(current)" />
          <GlassField class="hb-field" v-model.number="current.target" type="number" :label="t('card.habit.targetLabel')" :placeholder="t('card.habit.targetLabel')" />
          <div class="hb-actions desk-inline">
            <GlassButton text variant="primary" :icon="Check" :label="t('common.done')" @click="close" />
            <GlassButton text variant="danger" :icon="Trash2" :label="t('common.delete')" @click="remove(current.id)" />
          </div>
        </template>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * 习惯打卡详情（三栏，对齐倒数日的布局）
 *
 * 左：习惯列表（7 天内次数 / 每周目标）+ 新建；中：最近 28 天格子，点一下就补卡/取消；
 * 右：连续 / 本周 / 总计 + 改名字与每周目标 + 删除。
 */
import { computed, ref } from "vue"
import { Check, Plus, Trash2 } from "lucide-vue-next"
import { GlassButton, GlassField } from "@/ui/controls"
import { t } from "@/core/i18n"
import { activeHabit, addHabit, dayKey, habitOf, recentCount, recentDays, removeHabit, streakOf, toggleDay, type Habit } from "./habit"
import "./HabitPanel.css"

const props = defineProps<{ uid?: string }>()
const sup = (globalThis as Record<string, unknown>).__sipageDetailUid as string | undefined
const state = habitOf(props.uid || sup || "habit")

const habits = computed(() => state.habits)
const current = computed(() => activeHabit(state))
const draft = ref("")
const today = dayKey()

const cells = computed(() => {
  const habit = current.value
  if (!habit) return []
  return recentDays(habit, 28, today).map((cell) => ({ ...cell, day: Number(cell.key.slice(-2)) }))
})

function nameOf(habit: Habit) {
  return habit.name || t(`card.habit.preset.${habit.id}`)
}

function pick(id: string) {
  state.activeId = id
}

function toggle(key: string) {
  if (current.value) toggleDay(current.value, key)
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

function close() {
  /* 详情由外层弹层关闭，这里只清草稿 */
  draft.value = ""
}
</script>
