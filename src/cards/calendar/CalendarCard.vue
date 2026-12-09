<template>
  <div class="cal-root desk-card-bleed desk-num" :data-layout="activeLayout">
    <!-- 1. 极简档（2×2）：只显示日号 + 日程微点，零溢出、不挂载月历 -->
    <div v-if="activeLayout === 'micro'" class="cal-micro">
      <b class="cal-num" :class="`wk${v.wk}`">{{ v.day }}</b>
      <i v-if="today.open" class="cal-dot" aria-hidden="true" />
    </div>

    <!-- 2. 横条档（6×3）：左大日号 + 右纵向摘要（星期 / 农历 / 待办） -->
    <div v-else-if="activeLayout === 'strip'" class="cal-strip">
      <b class="cal-num" :class="`wk${v.wk}`">{{ v.day }}</b>
      <div class="cal-strip-info">
        <div class="cal-strip-head">
          <span class="cal-week">{{ v.week }}</span>
          <i v-if="v.rest" class="cal-mark is-inline">{{ t("card.calendar.restMark") }}</i>
        </div>
        <span class="cal-lunar">{{ v.lunar }}</span>
        <span v-if="today.open" class="cal-agenda">{{ t("card.calendar.agendaOpen", { n: today.open }) }}</span>
      </div>
    </div>

    <!-- 3. 方月历（6×6 / 8×8）：顶部单行今日条 + 下方整月网格 -->
    <template v-else-if="activeLayout === 'square-month'">
      <header class="cal-bar">
        <div class="cal-bar-left">
          <b class="cal-bar-num" :class="`wk${v.wk}`">{{ v.day }}</b>
          <span class="cal-week">{{ v.week }}</span>
          <span class="cal-lunar">{{ v.lunar }}</span>
        </div>
        <span v-if="today.open" class="cal-agenda">{{ t("card.calendar.agendaOpen", { n: today.open }) }}</span>
      </header>
      <MiniCalendar class="cal-month" :month="state.month" :week-begin="state.weekBegin" />
    </template>

    <!-- 4. 其余档位：compact（4×4 纯今日）、wide-month（横月历）、tall-month（竖月历） -->
    <template v-else>
      <div class="cal-day">
        <div class="cal-num-wrap">
          <b class="cal-num" :class="`wk${v.wk}`">{{ v.day }}</b>
          <i v-if="v.rest" class="cal-mark">{{ t("card.calendar.restMark") }}</i>
        </div>
        <span class="cal-lunar">{{ v.lunar }}</span>
        <span class="cal-week">{{ v.week }}</span>
        <span v-if="today.open" class="cal-agenda">{{ t("card.calendar.agendaOpen", { n: today.open }) }}</span>
      </div>

      <!-- 按需挂载：非月历档位完全不渲染 42 个月历节点 -->
      <MiniCalendar v-if="showMonth" class="cal-month" :month="state.month" :week-begin="state.weekBegin" />
    </template>
  </div>
</template>

<script setup lang="ts">
/**
 * 日历卡（阶梯预设驱动：presets）
 *
 * 6 套语义版式，由卡片尺寸契约 O(1) 决定：
 *   - micro        (2×2)         ：极简大日号
 *   - compact      (4×4)         ：日号 + 农历 + 星期 + 待办数
 *   - strip        (6×3)         ：横条（左日号 + 右摘要）
 *   - wide-month   (8×4 / 12×6)  ：左今日 + 右月历
 *   - square-month (6×6 / 8×8)   ：上今日摘要条 + 下月历
 *   - tall-month   (4×8 / 6×12)  ：上今日区块 + 下月历
 */
import { watchEffect, computed, onBeforeUnmount, onMounted, ref } from "vue"
import { SolarDay } from "tyme4ts"
import { itemsOf, todayKey } from "@/core/agenda"
import { getCard } from "@/core/registry"
import { resolveLayout } from "@/core/sizing"
import { setCaption } from "@/core/store"
import { t, weekdayFull } from "@/core/i18n"

import MiniCalendar from "@/ui/MiniCalendar.vue"
import { calendarOf } from "./calendar"
import "./CalendarCard.css"

const props = defineProps<{ size?: string; w?: number; h?: number; layout?: string; uid?: string }>()

/* 每张日历卡一份：看哪个月、一周从哪天开始 */
const state = calendarOf(props.uid || "calendar")

const activeLayout = computed(() => {
  if (props.layout) return props.layout
  return resolveLayout(getCard("calendar")?.sizing, props.w ?? 8, props.h ?? 4)
})
const showMonth = computed(() => activeLayout.value === "wide-month" || activeLayout.value === "tall-month")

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
