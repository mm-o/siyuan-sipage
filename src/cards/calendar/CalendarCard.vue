<template>
  <div class="cal-root">
    <!-- 今日格（iTab CalendarDay）：日号 + 农历 + 星期 + 班/休 -->
    <div class="cal-day">
      <i v-if="v.rest" class="cal-mark">{{ t("card.calendar.restMark") }}</i>
      <b class="cal-num" :class="`wk${v.wk}`">{{ v.day }}</b>
      <span class="cal-lunar">{{ v.lunar }}</span>
      <span class="cal-week">{{ v.week }}</span>
      <span v-if="today.open" class="cal-agenda">{{ t("card.calendar.agendaOpen", { n: today.open }) }}</span>
    </div>

    <!-- 整月网格：复用 ui/MiniCalendar，够宽才出 -->
    <MiniCalendar class="cal-month" :month="state.month" :week-begin="state.weekBegin" />
  </div>
</template>

<script setup lang="ts">
/**
 * 日历卡（对齐 iTab：CalendarDay + widget-calendar）
 * 字号全部 cqmin → 8x4 / 10x5 / 12x6 等比例放大时是同一套版式。
 */
import { watchEffect, computed, onBeforeUnmount, onMounted, ref  } from "vue"
import { SolarDay } from "tyme4ts"
import { itemsOf, todayKey } from "@/core/agenda"
import { setCaption } from "@/core/store"
import { t, weekdayFull } from "@/core/i18n"

import MiniCalendar from "@/ui/MiniCalendar.vue"
import { calendarOf } from "./calendar"
import "./CalendarCard.css"

/* 标题：日期 · 星期 */
const props = defineProps<{ size?: string; w?: number; h?: number; uid?: string }>()

/* 每张日历卡一份：看哪个月、一周从哪天开始 */
const state = calendarOf(props.uid || "calendar")

const WEEK = [1, 2, 3, 4, 5, 6, 0].map(weekdayFull)
const tick = ref(0)
let timer: ReturnType<typeof setInterval> | null = null

onMounted(() => {
  timer = setInterval(() => (tick.value += 1), 60_000)
})
onBeforeUnmount(() => {
  if (timer) clearInterval(timer)
  timer = null
})

const v = computed(() => {
  void tick.value
  const d = new Date()
  const solar = SolarDay.fromYmd(d.getFullYear(), d.getMonth() + 1, d.getDate())
  const lunar = solar.getLunarDay()
  const wk = d.getDay() === 0 ? 6 : d.getDay() - 1 // 周一=0 .. 周日=6
  return {
    day: d.getDate(),
    wk,
    rest: wk >= 5,
    week: WEEK[wk],
    lunar: `${lunar.getLunarMonth().getName()}${lunar.getName()}`,
  }
})
/* 标题：日期 · 星期（卡片内部不再占一行） */
watchEffect(() => setCaption(props.uid || "calendar", [`${v.value.day}`, v.value.week].filter(Boolean).join(" · ")))



/** 今天的日程：只报还没做的条数，做完了就不出声 */
const today = computed(() => {
  void tick.value
  const list = itemsOf(todayKey())
  return { total: list.length, open: list.filter((item) => !item.done).length }
})

</script>

