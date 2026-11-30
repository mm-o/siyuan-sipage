<template>
  <div class="hb-panel desk-seq">
    <div class="hb-body">
      <!-- 左：习惯列表（颜色点 + 今日进度）+ 新建 -->
      <aside class="hb-col desk-pane-col desk-pane is-left">
        <ul class="hb-habits desk-card-rows">
          <li v-for="habit in list" :key="habit.id">
            <button
              class="hb-pick desk-card-row"
              :class="{ 'is-on': habit.id === habits.activeId, 'is-archived': habit.archived }"
              :data-color="habit.color"
              type="button"
              @click="habits.activeId = habit.id"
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

      <!-- 中：日历（原样复用，不改它）+ 选中那天的打卡清单 -->
      <section class="hb-main desk-pane-main desk-pane is-mid">
        <MiniCalendar v-model="picked" class="hb-cal" nav today :dots="false" />

        <ul class="hb-day desk-card-rows">
          <li v-for="habit in list" :key="habit.id">
            <button
              class="hb-day-row desk-card-row"
              :class="{ 'is-done': isDone(habit, picked) }"
              :data-color="habit.color"
              type="button"
              @click="bump(habit, picked)"
            >
              <i class="hb-mark">{{ isDone(habit, picked) ? "✓" : habit.icon }}</i>
              <span class="hb-name desk-ellipsis">{{ nameOf(habit) }}</span>
              <em class="hb-meta">{{ meta(habit, picked) }}</em>
            </button>
          </li>
        </ul>
      </section>

      <!-- 右：统计 + 完整设置（图标 / 名字 / 颜色 / 目标类型 / 目标与单位 / 每周哪几天 / 备注 / 归档） -->
      <aside class="hb-side desk-pane-col desk-pane is-right">
        <template v-if="current">
          <div class="hb-stats">
            <div class="hb-stat"><b>{{ streakOf(current) }}</b><span>{{ t("card.habit.statStreak") }}</span></div>
            <div class="hb-stat"><b>{{ recentCount(current, 7) }}</b><span>{{ t("card.habit.statWeek") }}</span></div>
            <div class="hb-stat"><b>{{ totalDone(current) }}</b><span>{{ t("card.habit.statTotal") }}</span></div>
          </div>

          <div class="hb-icons" role="group" :aria-label="t('card.habit.iconLabel')">
            <button
              v-for="icon in ICONS"
              :key="icon"
              class="hb-icon"
              :class="{ 'is-on': current.icon === icon }"
              type="button"
              @click="current.icon = icon"
            >{{ icon }}</button>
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

          <div v-if="current.goal !== 'check'" class="hb-params desk-inline">
            <GlassField v-model.number="current.target" type="number" :label="current.goal === 'duration' ? t('card.habit.minutesLabel') : t('card.habit.targetLabel')" />
            <GlassField v-if="current.goal === 'count'" v-model="current.unit" :label="t('card.habit.unitLabel')" :placeholder="t('card.habit.unitPlaceholder')" />
          </div>

          <div class="hb-week">
            <span class="desk-note">{{ t("card.habit.weekLabel") }}</span>
            <div class="hb-week-days">
              <button
                v-for="day in WEEK"
                :key="day.value"
                class="hb-week-day"
                :class="{ 'is-on': current.weekdays.includes(day.value) }"
                type="button"
                @click="toggleWeekday(day.value)"
              >{{ day.label }}</button>
            </div>
          </div>

          <GlassField v-model="current.note" class="hb-field" as="textarea" :label="t('card.habit.noteLabel')" :placeholder="t('card.habit.notePlaceholder')" />

          <div class="hb-actions desk-inline">
            <GlassButton text :icon="Archive" :label="current.archived ? t('card.habit.unarchive') : t('card.habit.archive')" @click="current.archived = !current.archived" />
            <GlassButton text variant="danger" :icon="Trash2" :label="t('common.delete')" @click="remove(current.id)" />
          </div>
        </template>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * 习惯打卡详情（三栏）
 *
 * 中栏直接复用 `ui/MiniCalendar`（日历卡、日记详情同一个组件，**没有为这里改过它**）：
 * 日历只负责选日期，选中那天该做什么、做了多少，放在日历下方的清单里点。
 */
import { computed, ref } from "vue"
import { Archive, Plus, Trash2 } from "lucide-vue-next"
import MiniCalendar from "@/ui/MiniCalendar.vue"
import { GlassButton, GlassField, Segmented } from "@/ui/controls"
import { t, weekdayShort } from "@/core/i18n"
import {
  COLORS, ICONS, activeHabit, addHabit, bump, dayKey, habits, isDone, metaOf, recentCount,
  removeHabit, streakOf, totalDone, valueOf, type Habit,
} from "@/core/habits"
import "./HabitPanel.css"

const list = computed(() => habits.list)
const current = computed(() => activeHabit())
const draft = ref("")
const today = dayKey()
const picked = ref(today)

const GOALS = computed(() => [
  { value: "check" as const, label: t("card.habit.goalCheck") },
  { value: "count" as const, label: t("card.habit.goalCount") },
  { value: "duration" as const, label: t("card.habit.goalDuration") },
])

/** 周一在前；0 是周日 */
const WEEK = [1, 2, 3, 4, 5, 6, 0].map((value) => ({ value, label: weekdayShort(value) }))

const nameOf = (habit: Habit) => habit.name || t(`card.habit.preset.${habit.id}`)
const meta = (habit: Habit, key: string) => metaOf(habit, key, nameOf, { done: t("card.habit.done"), pending: t("card.habit.pending") })

function shortOf(habit: Habit) {
  if (habit.goal === "count") return `${valueOf(habit, today)}/${habit.target}`
  if (habit.goal === "duration") return `${valueOf(habit, today)}/${habit.target}m`
  return isDone(habit, today) ? "✓" : "—"
}

function toggleWeekday(day: number) {
  const habit = current.value
  if (!habit) return
  habit.weekdays = habit.weekdays.includes(day) ? habit.weekdays.filter((d) => d !== day) : [...habit.weekdays, day]
}

function create() {
  const name = draft.value.trim()
  if (!name) return
  addHabit(name)
  draft.value = ""
}

function remove(id: string) {
  removeHabit(id)
}
</script>
