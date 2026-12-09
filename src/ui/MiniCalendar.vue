<template>
  <CalendarGrid
    :month="month"
    :selected="modelValue"
    :week-begin="weekBegin"
    :nav="nav"
    :today="today"
    @update:month="month = $event"
    @pick="pick"
  >
    <template #default="{ cell }">
      <span class="mc-day">{{ cell.day }}</span>
      <i v-if="dots && dayDots(cell.key).length" class="mc-dots" aria-hidden="true">
        <b v-for="(dot, i) in dayDots(cell.key)" :key="i" class="mc-dot" :class="`is-${dot}`" />
      </i>
    </template>
  </CalendarGrid>
</template>

<script setup lang="ts">
/**
 * 小日历（可复用）：只负责翻月与日程点，月格本身来自 `ui/CalendarGrid`。
 *
 * 尺寸全部用 em，宿主给一个 font-size 就能换档：日记详情用正文字号，
 * 桌面日历卡用容器单位，同一份组件两处复用。
 */
import { ref, watch } from "vue"
import { dayDots, todayKey } from "@/core/agenda"
import CalendarGrid from "./CalendarGrid.vue"

const props = withDefaults(defineProps<{
  /** 选中的哪一天 YYYY-MM-DD */
  modelValue?: string
  /** 只看哪个月 YYYY-MM-DD */
  month?: string
  weekBegin?: "mon" | "sun"
  /** 顶部月份切换 */
  nav?: boolean
  /** 格子上的日程点 */
  dots?: boolean
  /** 头部「今天」按钮：跳回本月并选中今天 */
  today?: boolean
}>(), { modelValue: "", month: "", weekBegin: "mon", nav: false, dots: true, today: false })

const emit = defineEmits<{ "update:modelValue": [string] }>()

/** 看的是哪个月：外部可钉，内部翻月只改视图 */
const month = ref(props.month || props.modelValue || todayKey())
watch(() => [props.month, props.modelValue], ([pin, key]) => {
  if (pin) month.value = pin
  else if (key) month.value = key
})

function pick(key: string) {
  month.value = key
  emit("update:modelValue", key)
}
</script>

<style scoped>
.mc-day {
  font-variant-numeric: tabular-nums;
}

.mc-dots {
  position: absolute;
  bottom: 1px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: .12em;
  height: .28em;
  pointer-events: none;
}

.mc-dot {
  width: .3em;
  height: .3em;
  border-radius: 50%;
  background: var(--c-accent);
}

.mc-dot.is-schedule {
  background: var(--c-accent);
}

.mc-dot.is-task {
  background: var(--c-danger, var(--c-accent));
}
</style>
