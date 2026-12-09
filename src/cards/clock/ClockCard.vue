<template>
  <div class="clk-card desk-card-bleed desk-num" :data-layout="activeLayout">
    <!-- 竖版（tall）：上「时」、下「分」，日期分两行 -->
    <template v-if="activeLayout === 'tall'">
      <div class="clk-row"><span class="clk-unit"><span class="clk-roll" :key="`h${hh}`">{{ hh }}</span></span></div>
      <div class="clk-row"><span class="clk-unit"><span class="clk-roll" :key="`m${mm}`">{{ mm }}</span></span></div>
      <div class="clk-date">{{ monthDay }}</div>
      <div class="clk-week">{{ week }}</div>
    </template>

    <!-- 横版（wide 带秒）/ 方版（square 时分） -->
    <template v-else>
      <div class="clk-time" :class="{ 'with-sec': withSec }">
        <span class="clk-unit"><span class="clk-roll" :key="`h${hh}`">{{ hh }}</span></span>
        <em>:</em>
        <span class="clk-unit"><span class="clk-roll" :key="`m${mm}`">{{ mm }}</span></span>
        <template v-if="withSec">
          <em>:</em>
          <span class="clk-unit"><span class="clk-roll" :key="`s${ss}`">{{ ss }}</span></span>
        </template>
      </div>
      <div class="clk-date desk-ellipsis">{{ monthDay }} {{ week }}</div>
    </template>
  </div>
</template>

<script setup lang="ts">
/**
 * 时钟卡（阶梯预设驱动：wide / square / tall）
 */
import { computed, onBeforeUnmount, onMounted, ref } from "vue"
import { getCard } from "@/core/registry"
import { resolveLayout } from "@/core/sizing"
import { pad } from "@/core/util"
import { weekdayFull } from "@/core/i18n"
import "./ClockCard.css"

const props = defineProps<{ size?: string; w?: number; h?: number; layout?: string }>()

const now = ref(new Date())
let timer = 0

onMounted(() => {
  timer = window.setInterval(() => (now.value = new Date()), 1000)
})
onBeforeUnmount(() => window.clearInterval(timer))

const activeLayout = computed(() => props.layout || resolveLayout(getCard("clock")?.sizing, props.w ?? 6, props.h ?? 6))
const withSec = computed(() => activeLayout.value === "wide")

const hh = computed(() => pad(now.value.getHours()))
const mm = computed(() => pad(now.value.getMinutes()))
const ss = computed(() => pad(now.value.getSeconds()))

const monthDay = computed(() => {
  const d = now.value
  return `${d.getMonth() + 1}/${d.getDate()}`
})
const week = computed(() => weekdayFull(now.value.getDay()))
</script>
