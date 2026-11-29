<template>
  <div class="flip-card">
    <template v-for="(ch, i) in digits" :key="i">
      <span v-if="ch === ':'" class="colon"><i /><i /></span>
      <span v-else class="flip-digit">
        <!-- 静止层：上半新值、下半旧值（翻完换新值） -->
        <span class="flip-half is-top"><span class="glyph">{{ ch }}</span></span>
        <span class="flip-half is-bottom"><span class="glyph">{{ flipping ? prev[i] : ch }}</span></span>

        <!-- 翻转层：上半卡绕下缘向外翻落（旧值），下半卡随后翻入（新值） -->
        <template v-if="flipping && prev[i] !== ch">
          <span class="flip-flap is-up"><span class="glyph">{{ prev[i] }}</span></span>
          <span class="flip-flap is-down"><span class="glyph">{{ ch }}</span></span>
        </template>
      </span>
    </template>
  </div>
</template>

<script setup lang="ts">
/**
 * 翻页时钟（含秒）
 *
 * 每个数字 = 上下两张半卡；换数字时上半卡绕自身下缘向前翻落（旧值），
 * 下半卡随后从后向前翻入（新值）。字形用一张整字按半卡裁剪，上下永远对齐。
 */
import { computed, onBeforeUnmount, onMounted, ref } from "vue"
import { pad } from "@/core/util"
import "./FlipClock.css"
const now = ref(new Date())
const prev = ref<string[]>([])
const flipping = ref(false)
let timer = 0
let flapTimer = 0

const text = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`

const digits = computed(() => [...text(now.value)])

onMounted(() => {
  prev.value = digits.value
  timer = window.setInterval(() => {
    const t = new Date()
    const next = [...text(t)]
    if (next.join("") !== digits.value.join("")) {
      prev.value = digits.value
      flipping.value = true
      window.clearTimeout(flapTimer)
      flapTimer = window.setTimeout(() => (flipping.value = false), 520)
    }
    now.value = t
  }, 1000)
})

onBeforeUnmount(() => {
  window.clearInterval(timer)
  window.clearTimeout(flapTimer)
})
</script>

