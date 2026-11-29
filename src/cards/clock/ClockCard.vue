<template>
  <div class="clk-card" :class="{ 'is-tall': tall }">
    <!-- 长条竖版：上「时」、下「分」 -->
    <template v-if="tall">
      <div class="clk-row"><span class="clk-unit"><span class="clk-roll" :key="`h${hh}`">{{ hh }}</span></span></div>
      <div class="clk-row"><span class="clk-unit"><span class="clk-roll" :key="`m${mm}`">{{ mm }}</span></span></div>
      <div class="clk-date">{{ monthDay }}</div>
      <div class="clk-week">{{ week }}</div>
    </template>

    <!-- 其它比例：一行时间（够宽就带秒），下面日期 -->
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
      <div class="clk-date">{{ monthDay }} {{ week }}</div>
    </template>
  </div>
</template>

<script setup lang="ts">
/**
 * 时钟卡：大号时间与日期，表面由框架统一提供。
 *
 * 三种自适配布局（只看宽高比）：
 *   竖长条（≤0.75）  时 / 分 上下两行，日期在下面分两行
 *   横条（≥1.4）     一行 HH:MM:SS（秒与主数字同字号）
 *   方形             一行 HH:MM + 日期
 * 数字变化时用「滚动」：旧值向上滚出、新值从下方滚入（各自 overflow 裁剪）。
 */
import { computed, onBeforeUnmount, onMounted, ref } from "vue"
import { pad } from "@/core/util"
import { weekdayFull } from "@/core/i18n"
import "./ClockCard.css"
const props = defineProps<{ size?: string; w?: number; h?: number }>()

const now = ref(new Date())
let timer = 0

onMounted(() => {
  timer = window.setInterval(() => (now.value = new Date()), 1000)
})

onBeforeUnmount(() => window.clearInterval(timer))

const ratio = computed(() => (props.w ?? 1) / Math.max(1, props.h ?? 1))
/** 竖长条：时/分 上下排 */
const tall = computed(() => ratio.value <= 0.75)
/** 横条：显示秒 */
const withSec = computed(() => ratio.value >= 1.4)

const hh = computed(() => pad(now.value.getHours()))
const mm = computed(() => pad(now.value.getMinutes()))
const ss = computed(() => pad(now.value.getSeconds()))

const monthDay = computed(() => {
  const d = now.value
  return `${d.getMonth() + 1}/${d.getDate()}`
})
const week = computed(() => weekdayFull(now.value.getDay()))
</script>

