<template>
  <div class="hb-panel desk-seq">
    <div class="hb-body">
      <!-- 左：习惯列表（图标块 + 今日进度）+ 新建 -->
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
              <span class="hb-tile"><component :is="iconOf(habit.icon)" :size="14" :stroke-width="1.9" /></span>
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

      <!-- 中：习惯月历（版式同日历，格子里是这一项的打卡） -->
      <section class="hb-main desk-pane-main desk-pane is-mid">
        <header class="hb-head desk-inline">
          <b class="hb-title">{{ current ? nameOf(current) : "" }}</b>
          <span class="desk-note">{{ t("card.habit.hint") }}</span>
        </header>

        <CalendarGrid
          v-if="current"
          class="hb-cal"
          :month="month"
          :selected="picked"
          nav
          today
          @update:month="month = $event"
          @pick="onPick"
        >
          <template #default="{ cell }">
            <span class="hb-cal-day">{{ cell.day }}</span>
            <small v-if="marks[cell.key]">{{ marks[cell.key].label }}</small>
            <i v-if="marks[cell.key]" class="hb-cal-bar" :style="{ '--hb-a': marks[cell.key].level }" />
          </template>
        </CalendarGrid>
      </section>

      <!-- 右：统计 + 完整设置 -->
      <aside class="hb-side desk-pane-col desk-pane is-right">
        <template v-if="current">
          <div class="hb-stats">
            <div class="hb-stat"><b>{{ streakOf(current) }}</b><span>{{ t("card.habit.statStreak") }}</span></div>
            <div class="hb-stat"><b>{{ recentCount(current, 7) }}</b><span>{{ t("card.habit.statWeek") }}</span></div>
            <div class="hb-stat"><b>{{ totalDone(current) }}</b><span>{{ t("card.habit.statTotal") }}</span></div>
          </div>

          <div class="hb-icons" role="group" :aria-label="t('card.habit.iconLabel')">
            <button
              v-for="item in HABIT_ICONS"
              :key="item.key"
              class="hb-icon"
              :class="{ 'is-on': iconKey(current.icon) === item.key }"
              :data-color="current.color"
              type="button"
              :aria-label="item.key"
              @click="current.icon = item.key"
            >
              <component :is="item.icon" :size="15" :stroke-width="1.9" />
            </button>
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
 * 中栏是"习惯月历"：用日历的版式装习惯——格子显示这一项当天做到了多少，
 * 点格子就是在那天打卡 / 取消（数据与卡片同源，不再重复列一遍清单）。
 */
import { computed, ref } from "vue"
import { Archive, Plus, Trash2 } from "lucide-vue-next"
import { GlassButton, GlassField, Segmented } from "@/ui/controls"
import { HABIT_ICONS, iconKey, iconOf } from "@/ui/habitIcons"
import { t, weekdayShort } from "@/core/i18n"
import {
  COLORS, activeHabit, addHabit, bump, dayKey, habits, isDone, keyDate, progressOf, recentCount,
  removeHabit, streakOf, totalDone, valueOf, type Habit,
} from "@/core/habits"
import CalendarGrid from "@/ui/CalendarGrid.vue"
import "./HabitPanel.css"

const list = computed(() => habits.list)
const current = computed(() => activeHabit())
const draft = ref("")
const today = dayKey()
const picked = ref(today)
const month = ref(today)

const GOALS = computed(() => [
  { value: "check" as const, label: t("card.habit.goalCheck") },
  { value: "count" as const, label: t("card.habit.goalCount") },
  { value: "duration" as const, label: t("card.habit.goalDuration") },
])

const WEEK = [1, 2, 3, 4, 5, 6, 0].map((value) => ({ value, label: weekdayShort(value) }))

/** 月历的数据：这一项每天做到多少（勾选型显示 ✓，计数/时长显示数值） */
const marks = computed(() => {
  const habit = current.value
  if (!habit) return {}
  const base = keyDate(month.value)
  const y = base.getFullYear()
  const m = base.getMonth()
  const days = new Date(y, m + 1, 0).getDate()
  const out: Record<string, { level: number; label: string }> = {}
  for (let d = 1; d <= days; d++) {
    const key = `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`
    const value = valueOf(habit, key)
    if (!value) continue
    out[key] = {
      level: progressOf(habit, value),
      label: habit.goal === "check" ? "✓" : String(value),
    }
  }
  return out
})

const nameOf = (habit: Habit) => habit.name || t(`card.habit.preset.${habit.id}`)

function shortOf(habit: Habit) {
  if (habit.goal === "count") return `${valueOf(habit, today)}/${habit.target}`
  if (habit.goal === "duration") return `${valueOf(habit, today)}/${habit.target}m`
  return isDone(habit, today) ? "✓" : "—"
}

function onPick(key: string) {
  picked.value = key
  if (current.value) bump(current.value, key)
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
