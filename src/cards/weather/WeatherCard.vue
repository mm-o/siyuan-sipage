<template>
  <div class="wx-card" :style="{ backgroundImage: sky }">
    <template v-if="data">
      <!-- 上：左「地名 + 温度」，右「天气 + 最高最低」 -->
      <div class="wx-top">
        <div class="left">
          <span class="place"><MapPin :size="12" :stroke-width="2" />{{ place?.name }}</span>
          <b class="wx-temp">{{ data.now.temp }}°</b>
        </div>
        <div class="wx-right">
          <span class="wx-desc">{{ cond.label }}<component :is="cond.icon" class="icon" :stroke-width="1.6" /></span>
          <span class="wx-range">{{ t("card.weather.low", { n: today.min }) }} {{ t("card.weather.high", { n: today.max }) }}</span>
        </div>
      </div>

      <!-- 中：逐时（卡片够高才出现，形态分界点，不另写一套逻辑） -->
      <ul class="wx-hours">
        <li v-for="h in hours" :key="h.time">
          <span class="h-time">{{ h.time.slice(11, 16) }}</span>
          <component :is="describe(h.code).icon" class="h-icon" :stroke-width="1.6" />
          <span class="h-temp">{{ h.temp }}°</span>
        </li>
      </ul>

      <!-- 下：未来 6 天 -->
      <ul class="days">
        <li v-for="(day, i) in forecast" :key="day.date">
          <span class="d-week">{{ weekOf(day.date, i) }}</span>
          <component :is="describe(day.code).icon" class="d-icon" :stroke-width="1.6" />
          <span class="d-temp">{{ day.min }}~{{ day.max }}</span>
        </li>
      </ul>
    </template>

    <div v-else class="state" :data-state="error ? 'error' : 'loading'">
      <span>{{ error || t("common.loading") }}</span>
      <GlassButton v-if="error" :icon="RotateCcw" :label="t('common.retry')" text tone="photo" @click.stop="reload" />
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * 天气卡（对齐 iTab app-weather）
 * 上：地名 + 大温度 / 天气 + 高低温；下：未来 6 天。字号全部 cqmin，等比放大不变形。
 */
import { watchEffect, computed  } from "vue"
import { MapPin, RotateCcw } from "lucide-vue-next"
import { setCaption } from "@/core/store"
import { t, weekdayFull } from "@/core/i18n"
import { GlassButton } from "@/ui/controls"
import { describe, skyBackdrop, useWeather } from "./weather"
import "./WeatherCard.css"
const props = defineProps<{ size?: string; w?: number; h?: number; uid?: string }>()

const { place, data, error, reload } = useWeather()

/* 标题：城市 · 温度 · 天气 */
watchEffect(() => {
  const d = data.value?.now
  const parts = [place.value?.name, d ? `${Math.round(d.temp)}°` : "", d ? describe(d.code).label : ""].filter(Boolean)
  if (parts.length) setCaption(props.uid || "weather", parts.join(" · "))
})

const cond = computed(() => describe(data.value?.now.code ?? 0, false))
const sky = computed(() => skyBackdrop(data.value?.now.code ?? 0, data.value?.now.isDay ?? true))

const today = computed(() => data.value?.days?.[0] ?? { max: 0, min: 0 })
/** 接下来 4 个整点（够高的卡片才显示） */
const hours = computed(() => (data.value?.hours ?? []).slice(1, 5))

const forecast = computed(() => (data.value?.days ?? []).slice(1, 7))

const WEEK = [0, 1, 2, 3, 4, 5, 6].map(weekdayFull)
function weekOf(date: string, i: number) {
  if (i === 0) return t("common.tomorrow")
  const d = new Date(date)
  return Number.isNaN(d.getTime()) ? t("card.weather.dayIndex", { n: i + 1 }) : WEEK[d.getDay()]
}
</script>

