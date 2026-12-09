<template>
  <div class="cg" :class="{ 'is-flush': flush }">
    <header v-if="nav" class="mc-head">
      <GlassButton :icon="ChevronLeft" :label="t('common.prevMonth')" @click="shift(-1)" />
      <span class="mc-title">{{ title }}</span>
      <GlassButton :icon="ChevronRight" :label="t('common.nextMonth')" @click="shift(1)" />
      <GlassButton v-if="today" text :label="t('common.today')" @click="goToday" />
    </header>

    <ul class="mc-week">
      <li v-for="(w, i) in head" :key="i" :class="{ 'is-end': w.isEnd }">{{ w.label }}</li>
    </ul>

    <ul class="mc-grid">
      <li v-for="cell in cells" :key="cell.key">
        <button
          class="mc-cell"
          type="button"
          :class="{ 'is-today': cell.isToday, 'is-selected': cell.isSelected, 'is-other': !cell.inMonth, 'is-weekend': cell.isWeekend }"
          :aria-label="cell.key"
          :aria-current="cell.isSelected ? 'date' : undefined"
          @click="pick(cell.key)"
        >
          <slot :cell="cell">{{ cell.day }}</slot>
        </button>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
/**
 * 日历网格（可复用）：月份标题 + 周首 + 6×7 格子，格子内容由使用方给。
 *
 * 桌面日历卡、日记详情、习惯打卡都用这一份——不是各自再写一遍月格。
 * 尺寸全部用 em，宿主给一个 font-size 就能换档。
 */
import { computed } from "vue"
import { ChevronLeft, ChevronRight } from "lucide-vue-next"
import { GlassButton } from "@/ui/controls"
import { t, weekdayTiny } from "@/core/i18n"

const props = withDefaults(defineProps<{
  /** 看哪个月 / 选中的哪一天，都用 YYYY-MM-DD */
  month: string
  selected?: string
  weekBegin?: "mon" | "sun"
  nav?: boolean
  today?: boolean
  /** 去掉内边距（宿主自己控制） */
  flush?: boolean
}>(), { selected: "", weekBegin: "mon", nav: false, today: false, flush: false })

const emit = defineEmits<{ "update:month": [string]; pick: [string] }>()

const head = computed(() => {
  const order = props.weekBegin === "sun" ? [0, 1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5, 6, 0]
  return order.map((d) => ({ label: weekdayTiny(d), isEnd: d === 0 || d === 6 }))
})

const parse = (key: string) => {
  const [y, m, d] = key.split("-").map(Number)
  return y && m ? new Date(y, m - 1, d || 1) : new Date()
}
const pad = (n: number) => (n < 10 ? `0${n}` : String(n))
const keyOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

const title = computed(() => {
  const d = parse(props.month)
  return t("ui.mini.monthTitle", { year: d.getFullYear(), month: d.getMonth() + 1 })
})

const cells = computed(() => {
  const base = parse(props.month)
  const y = base.getFullYear()
  const m = base.getMonth()
  const lead = (new Date(y, m, 1).getDay() + (props.weekBegin === "mon" ? 6 : 0)) % 7
  const start = new Date(y, m, 1 - lead)
  const today = keyOf(new Date())
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)
    const key = keyOf(d)
    const dow = d.getDay()
    return {
      key,
      day: d.getDate(),
      inMonth: d.getMonth() === m,
      isToday: key === today,
      isSelected: key === props.selected,
      isWeekend: dow === 0 || dow === 6,
    }
  })
})

function shift(delta: number) {
  const d = parse(props.month)
  d.setDate(1)
  d.setMonth(d.getMonth() + delta)
  emit("update:month", keyOf(d))
}

function goToday() {
  const key = keyOf(new Date())
  emit("update:month", key)
  emit("pick", key)
}

function pick(key: string) {
  emit("pick", key)
}
</script>

<style scoped>
.cg {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  min-height: 0;
  height: 100%;
  color: var(--c-text);
}

.mc-head {
  display: flex;
  align-items: center;
  gap: .15em;
  flex: none;
}

.mc-title {
  font-size: .95em;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.mc-week,
.mc-grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.mc-week {
  flex: none;
  color: var(--c-text-3);
  font-size: .72em;
  text-align: center;
}

.mc-week .is-end {
  color: var(--c-danger, var(--c-text-3));
}

.mc-grid {
  flex: 1 1 auto;
  min-height: 0;
  grid-auto-rows: minmax(0, 1fr);
  align-content: stretch;
}

.mc-cell {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1px;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  padding: 0;
  border: 1px solid transparent;
  border-radius: var(--c-radius-sm);
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: .95em;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
  transition: background var(--desk-dur-fast) var(--desk-ease), border-color var(--desk-dur-fast) var(--desk-ease);
}

.mc-cell.is-other {
  opacity: .45;
}

.mc-cell:hover {
  background: color-mix(in srgb, var(--c-text) 7%, transparent);
}

.mc-cell.is-today,
.mc-cell.is-selected {
  border-color: var(--c-accent);
}
</style>
