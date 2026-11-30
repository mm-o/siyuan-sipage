<template>
  <div class="hc">
    <header class="hc-head">
      <button class="hc-nav" type="button" :aria-label="t('common.prevMonth')" @click="shift(-1)">
        <ChevronLeft :size="14" :stroke-width="2" />
      </button>
      <span class="hc-title">{{ title }}</span>
      <button class="hc-nav" type="button" :aria-label="t('common.nextMonth')" @click="shift(1)">
        <ChevronRight :size="14" :stroke-width="2" />
      </button>
      <button class="hc-today" type="button" @click="goToday">{{ t("common.today") }}</button>
    </header>

    <ul class="hc-week">
      <li v-for="(w, i) in head" :key="i" :class="{ 'is-end': i >= 5 }">{{ w }}</li>
    </ul>

    <ul class="hc-grid">
      <li v-for="cell in cells" :key="cell.key">
        <button
          class="hc-cell"
          :class="{ 'is-today': cell.isToday, 'is-on': cell.key === selected, 'is-other': !cell.inMonth }"
          :style="cell.level ? { '--hc-level': cell.level } : undefined"
          type="button"
          :aria-label="cell.key"
          @click="pick(cell.key)"
        >
          <span class="hc-day">{{ cell.day }}</span>
          <small v-if="cell.label">{{ cell.label }}</small>
        </button>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
/**
 * 习惯月历：日历的版式（月份标题 / 周首 / 6×7 网格），但格子里装的是"这天完成了几项"。
 *
 * 不复用 `ui/MiniCalendar`，因为那边要背农历、节气、日程点；这里只关心习惯，格子更干净。
 * 高度按容器铺满，宽扁卡里也不会把周首顶出去。
 */
import { computed } from "vue"
import { ChevronLeft, ChevronRight } from "lucide-vue-next"
import { t, weekdayTiny } from "@/core/i18n"
import { dayKey, keyDate } from "@/core/habits"

const props = defineProps<{
  /** 看哪个月（YYYY-MM-DD，取前 7 位） */
  month: string
  /** 选中的哪天 */
  selected: string
  /** 每天的状态：level 0..1 决定底色，label 是格子右下角的小字 */
  data: Record<string, { level: number; label: string }>
}>()

const emit = defineEmits<{ "update:month": [string]; pick: [string] }>()

const head = [1, 2, 3, 4, 5, 6, 0].map(weekdayTiny)

const title = computed(() => {
  const d = keyDate(props.month)
  return t("ui.mini.monthTitle", { year: d.getFullYear(), month: d.getMonth() + 1 })
})

const pad = (n: number) => (n < 10 ? `0${n}` : String(n))

const cells = computed(() => {
  const base = keyDate(props.month)
  const y = base.getFullYear()
  const m = base.getMonth()
  const lead = (new Date(y, m, 1).getDay() + 6) % 7
  const start = new Date(y, m, 1 - lead)
  const today = dayKey()
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)
    const key = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
    const stat = props.data[key]
    return {
      key,
      day: d.getDate(),
      inMonth: d.getMonth() === m,
      isToday: key === today,
      label: stat?.label ?? "",
      level: stat?.level ?? 0,
    }
  })
})

function shift(delta: number) {
  const d = keyDate(props.month)
  d.setDate(1)
  d.setMonth(d.getMonth() + delta)
  emit("update:month", `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`)
}

function goToday() {
  emit("update:month", dayKey())
  emit("pick", dayKey())
}

function pick(key: string) {
  emit("pick", key)
}
</script>

<style scoped>
.hc {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-height: 0;
  height: 100%;
}

.hc-head {
  display: flex;
  align-items: center;
  gap: 4px;
  flex: none;
}

.hc-nav {
  display: grid;
  place-items: center;
  width: 20px;
  height: 20px;
  padding: 0;
  border: 1px solid var(--c-border);
  border-radius: var(--c-radius-sm);
  background: transparent;
  color: var(--c-text-2);
  cursor: pointer;
}

.hc-title {
  font-size: var(--desk-fs-sm);
  font-variant-numeric: tabular-nums;
}

.hc-today {
  margin-left: auto;
  padding: 2px 8px;
  border: 1px solid var(--c-border);
  border-radius: var(--desk-r-pill);
  background: transparent;
  color: var(--c-text-2);
  font: inherit;
  font-size: var(--desk-fs-caption);
  cursor: pointer;
}

.hc-week,
.hc-grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.hc-week {
  flex: none;
  color: var(--c-text-3);
  font-size: var(--desk-fs-caption);
  text-align: center;
}

.hc-week .is-end {
  color: var(--c-danger, var(--c-text-3));
}

.hc-grid {
  flex: 1 1 auto;
  min-height: 0;
  grid-auto-rows: minmax(0, 1fr);
}

.hc-cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1px;
  min-width: 0;
  min-height: 0;
  padding: 0;
  border: 1px solid transparent;
  border-radius: var(--c-radius-sm);
  background: color-mix(in srgb, var(--c-accent) calc(var(--hc-level, 0) * 26%), transparent);
  color: var(--c-text-2);
  font: inherit;
  cursor: pointer;
}

.hc-cell.is-other {
  opacity: .45;
}

.hc-cell:hover {
  border-color: var(--c-accent);
}

.hc-cell.is-today {
  border-color: var(--c-accent);
  color: var(--c-text);
}

.hc-cell.is-on {
  box-shadow: 0 0 0 1px var(--c-accent) inset;
}

.hc-day {
  font-size: var(--desk-fs-caption);
  font-variant-numeric: tabular-nums;
}

.hc-cell small {
  color: var(--c-text-3);
  font-size: 10px;
  font-variant-numeric: tabular-nums;
}
</style>
