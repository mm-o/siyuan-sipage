<template>
  <div class="hb-panel desk-seq">
    <div class="hb-body">
      <!-- 左：习惯列表（颜色点 + 今日进度）+ 新建 -->
      <aside class="hb-col desk-pane-col desk-pane is-left">
        <ul class="hb-habits desk-card-rows">
          <li v-for="habit in list" :key="habit.id">
            <button
              class="hb-pick desk-card-row"
              :class="{ 'is-on': habit.id === habits.activeId }"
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

      <!-- 中：复用日历组件，格子按完成度上色，点格子 = 打卡 / 取消 -->
      <section class="hb-main desk-pane-main desk-pane is-mid">
        <header class="hb-head desk-inline">
          <b class="hb-title">{{ current ? nameOf(current) : "" }}</b>
          <span class="desk-note">{{ t("card.habit.hint") }}</span>
        </header>

        <MiniCalendar
          v-if="current"
          class="hb-cal"
          :style="{ '--mc-mark': `var(--c-habit-${current.color})` }"
          :model-value="picked"
          nav
          today
          :dots="false"
          :marks="levels"
          @update:model-value="pick"
        />
      </section>

      <!-- 右：统计 + 编辑器 -->
      <aside class="hb-side desk-pane-col desk-pane is-right">
        <template v-if="current">
          <div class="hb-stats">
            <div class="hb-stat"><b>{{ streakOf(current) }}</b><span>{{ t("card.habit.statStreak") }}</span></div>
            <div class="hb-stat"><b>{{ recentCount(current, 7) }}</b><span>{{ t("card.habit.statWeek") }}</span></div>
            <div class="hb-stat"><b>{{ totalDone(current) }}</b><span>{{ t("card.habit.statTotal") }}</span></div>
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
 * 习惯打卡详情（三栏）
 *
 * 中栏直接复用 `ui/MiniCalendar`（日历卡、日记详情用的同一个组件），
 * 只多传一份"每天完成度"给格子做颜色深浅，点格子就是打卡 / 取消。
 */
import { computed, ref } from "vue"
import { Plus, Trash2 } from "lucide-vue-next"
import MiniCalendar from "@/ui/MiniCalendar.vue"
import { GlassButton, GlassField, Segmented } from "@/ui/controls"
import { t } from "@/core/i18n"
import {
  COLORS, activeHabit, addHabit, bump, dayKey, habits, isDone, monthLevels, recentCount,
  removeHabit, streakOf, totalDone, valueOf, type Habit,
} from "@/core/habits"
import "./HabitPanel.css"

const props = defineProps<{ uid?: string }>()
void props

const list = computed(() => habits.list)
const current = computed(() => activeHabit())
const draft = ref("")
const today = dayKey()
const picked = ref(today)

const GOALS = computed(() => [
  { value: "check" as const, label: t("card.habit.goalCheck") },
  { value: "count" as const, label: t("card.habit.goalCount") },
])

/** 当前月的完成度：日历只用它上色，不关心模型 */
const levels = computed(() => (current.value ? monthLevels(current.value, picked.value) : {}))

const nameOf = (habit: Habit) => habit.name || t(`card.habit.preset.${habit.id}`)

function shortOf(habit: Habit) {
  if (habit.goal === "count") return `${valueOf(habit, today)}/${habit.target}`
  return isDone(habit, today) ? "✓" : "—"
}

function pick(key: string) {
  picked.value = key
  if (current.value) bump(current.value, key)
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
