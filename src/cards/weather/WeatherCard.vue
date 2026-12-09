<template>
  <div class="wx-card desk-card-bleed" :data-layout="activeLayout" :style="{ backgroundImage: sky }">
    <template v-if="data">
      <!-- 上：左「地名 + 温度」，右「天气 + 最高最低」 -->
      <div class="wx-top">
        <div class="wx-left">
          <span class="wx-place desk-ellipsis"><MapPin :size="12" :stroke-width="2" />{{ place?.name }}</span>
          <b class="wx-temp desk-num desk-ellipsis">{{ data.now.temp }}°</b>
        </div>
        <div class="wx-right">
          <span class="wx-desc desk-ellipsis">{{ cond.label }}<component :is="cond.icon" class="wx-icon" :stroke-width="1.6" /></span>
          <span v-if="showRange" class="wx-range desk-ellipsis">{{ t("card.weather.low", { n: today.min }) }} {{ t("card.weather.high", { n: today.max }) }}</span>
        </div>
      </div>

      <!-- 中：逐时（仅方/大卡按需挂载） -->
      <ul v-if="showHours" class="wx-hours desk-list-reset">
        <li v-for="h in hours" :key="h.time">
          <span class="wx-h-time desk-num">{{ h.time.slice(11, 16) }}</span>
          <component :is="describe(h.code).icon" class="wx-h-icon" :stroke-width="1.6" />
          <span class="wx-h-temp desk-num">{{ h.temp }}°</span>
        </li>
      </ul>

      <!-- 下：未来多日（宽/方/大卡按需挂载） -->
      <ul v-if="showDays" class="wx-days desk-list-reset">
        <li v-for="(day, i) in forecast" :key="day.date">
          <span class="wx-d-week desk-ellipsis">{{ weekOf(day.date, i) }}</span>
          <component :is="describe(day.code).icon" class="wx-d-icon" :stroke-width="1.6" />
          <span class="wx-d-temp desk-num desk-ellipsis">{{ day.min }}~{{ day.max }}</span>
        </li>
      </ul>
    </template>

    <div v-else class="wx-state" :data-state="error ? 'error' : 'loading'">
      <span>{{ error || t("common.loading") }}</span>
      <GlassButton v-if="error" :icon="RotateCcw" :label="t('common.retry')" text tone="photo" @click.stop="reload" />
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * 天气卡（阶梯预设驱动：compact / strip / wide / square / large）
 * 非必要预报块用 v-if 按需挂载，避免小尺寸下渲染隐藏 DOM。
 */
import { watchEffect, computed } from "vue"
import { MapPin, RotateCcw } from "lucide-vue-next"
import { getCard } from "@/core/registry"
import { resolveLayout } from "@/core/sizing"
import { setCaption } from "@/core/store"
import { t, weekdayFull } from "@/core/i18n"
import { GlassButton } from "@/ui/controls"
import { describe, skyBackdrop, useWeather } from "./weather"
import "./WeatherCard.css"

const props = defineProps<{ size?: string; w?: number; h?: number; layout?: string; uid?: string }>()

const { place, data, error, reload } = useWeather()

const activeLayout = computed(() => props.layout || resolveLayout(getCard("weather")?.sizing, props.w ?? 8, props.h ?? 4))
const showRange = computed(() => activeLayout.value !== "compact")
const showHours = computed(() => activeLayout.value === "square" || activeLayout.value === "large")
const showDays = computed(() => activeLayout.value === "wide" || activeLayout.value === "square" || activeLayout.value === "large")

/* 标题：城市 · 温度 · 天气 */
watchEffect(() => {
  const d = data.value?.now
  const parts = [place.value?.name, d ? `${Math.round(d.temp)}°` : "", d ? describe(d.code).label : ""].filter(Boolean)
  if (parts.length) setCaption(props.uid || "weather", parts.join(" · "))
})

const cond = computed(() => describe(data.value?.now.code ?? 0, false))
const sky = computed(() => skyBackdrop(data.value?.now.code ?? 0, data.value?.now.isDay ?? true))

const today = computed(() => data.value?.days?.[0] ?? { max: 0, min: 0 })
const hours = computed(() => (data.value?.hours ?? []).slice(1, 5))
const forecast = computed(() => (data.value?.days ?? []).slice(1, activeLayout.value === "large" ? 7 : 5))

const WEEK = [0, 1, 2, 3, 4, 5, 6].map(weekdayFull)
function weekOf(date: string, i: number) {
  if (i === 0) return t("common.tomorrow")
  const d = new Date(date)
  return Number.isNaN(d.getTime()) ? t("card.weather.dayIndex", { n: i + 1 }) : WEEK[d.getDay()]
}
</script>
