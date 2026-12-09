<template>
  <div class="wx-panel desk-seq">
    <div class="wx-panel-inner desk-seq">
      <!-- 左：天气（结构对齐 iTab 的 Content.vue：头 → 大温度 → 指标 → 天气状况 → 7日） -->
      <section class="wx-main desk-pane is-left on-photo" :style="{ backgroundImage: sky }">
        <header class="wx-head">
          <p class="wx-main-place">
            <span v-if="place?.admin" class="wx-main-region">{{ place.admin }} · </span>{{ place?.name }}
            <span class="wx-head-cond">{{ data ? cond.label : "" }}</span>
            <span class="wx-head-time">{{ data ? t("card.weather.published", { time: data.now.time.replace("T", " ") }) : "" }}</span>
          </p>
          <GlassButton class="wx-manage" :icon="MapPin" :label="showPlaces ? t('card.weather.places.collapse') : t('card.weather.places.manage')" :active="showPlaces" text tone="photo" @click="showPlaces = !showPlaces" />
        </header>

        <div v-if="!data" class="wx-main-state">
          <span class="wx-main-state-text">{{ error || t("common.loading") }}</span>
          <GlassButton v-if="error" :icon="RotateCcw" :label="t('common.retry')" text tone="photo" @click="reload" />
        </div>

        <template v-else>
          <section class="wx-now">
            <span class="wx-main-temp">{{ data.now.temp }}°</span>
            <div class="wx-now-side">
              <p class="wx-now-cond">
                <component :is="cond.icon" :size="18" :stroke-width="1.6" />
                <span>{{ cond.label }}</span>
                <span class="wx-now-wind">{{ data.now.wind }} km/h</span>
              </p>
              <p class="wx-now-feel">{{ t("card.weather.feels", { n: data.now.feels }) }} · {{ t("card.weather.humidity", { n: data.now.humidity }) }}</p>
            </div>
          </section>

          <ul class="wx-meta">
            <li>{{ t("card.weather.meta.temp", { min: today.min, max: today.max }) }}</li>
            <li>{{ t("card.weather.humidity", { n: data.now.humidity }) }}</li>
            <li>{{ t("card.weather.wind", { n: data.now.wind }) }}</li>
            <li>{{ t("card.weather.feels", { n: data.now.feels }) }}</li>
            <li>{{ t("card.weather.sunrise", { time: today.sunrise }) }}</li>
            <li>{{ t("card.weather.sunset", { time: today.sunset }) }}</li>
          </ul>

          <!-- 天气状况：24 小时（横向可滚） -->
          <section v-if="data.hours.length" class="wx-block">
            <h3 class="wx-block-title">{{ t("card.weather.hours") }}</h3>
            <ul class="wx-hours desk-seq">
              <li v-for="hour in data.hours" :key="hour.time" class="wx-hour">
                <span class="wx-hour-time">{{ hour.time.slice(11, 16) }}</span>
                <component :is="describe(hour.code).icon" :size="20" :stroke-width="1.6" />
                <span class="wx-hour-temp">{{ hour.temp }}°</span>
              </li>
            </ul>
          </section>

          <!-- 7 日天气预报：7 列 + 一条最高温折线 -->
          <section class="wx-block wx-daily">
            <h3 class="wx-block-title">{{ t("card.weather.daily") }}</h3>
            <ul class="wx-daily-list">
              <li v-for="(day, i) in data.days" :key="day.date" class="wx-main-day">
                <span class="wx-main-day-week">{{ dayLabel(day.date, i) }}</span>
                <span class="wx-main-day-date">{{ day.date.slice(5).replace("-", "/") }}</span>
                <span class="wx-main-day-line">
                  <component :is="describe(day.code).icon" :size="18" :stroke-width="1.6" />
                  <span class="wx-main-day-text">{{ describe(day.code).label }}</span>
                </span>
                <span class="wx-main-day-temp">{{ day.max }}°<i>{{ day.min }}°</i></span>
              </li>
            </ul>
            <svg class="wx-daily-chart" viewBox="0 0 700 60" preserveAspectRatio="none" aria-hidden="true">
              <polyline :points="chart.max" fill="none" stroke="rgb(255 255 255 / 70%)" stroke-width="2" vector-effect="non-scaling-stroke" />
              <polyline :points="chart.min" fill="none" stroke="rgb(255 255 255 / 32%)" stroke-width="2" vector-effect="non-scaling-stroke" />
            </svg>
          </section>
        </template>
      </section>

      <!-- 右：天气列表（对齐 iTab 的 weather-list.vue：240px 竖栏，当前项高亮，hover 出删除） -->
              <PlacesDrawer
          :open="showPlaces"
          :places="locations"
          :active-id="activeId"
          :metas="metas"
          :sky="sky"
          :cond-of="condOf"
        />

    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * 天气详情（两段式，结构与配色对齐 iTab 的天气详情）
 *
 * 左「天气」：地点/省份 + 描述 + 发布时间 → 80px 温度 + 描述/风/体感 → 指标行 →
 *            天气状况（24 小时）→ 7日天气预报（7 列 + 最高/最低温折线）。
 * 右「天气列表」：240px 竖栏（`w-60`），搜索（防抖 300ms）→ 候选 → 已保存地点卡片
 *            （名称 / 天气 / 22px 温度 / 最高最低，当前项高亮，hover 出删除）。
 * 窄屏（<720px）：上下两段，右栏收进「管理地点」。
 */
import { computed, ref } from "vue"
import { MapPin, RotateCcw } from "lucide-vue-next"
import { t, weekdayFull } from "@/core/i18n"
import { GlassButton } from "@/ui/controls"
import { weather } from "@/core/store"
import PlacesDrawer from "./PlacesDrawer.vue"
import { describe, skyBackdrop, usePlaceWeather, useWeather } from "./weather"
import "./WeatherPanel.css"
const { place, data, error, reload } = useWeather()

const locations = computed(() => weather.locations)
const activeId = computed(() => weather.activeId)

/** 每个已存地点的天气（右侧列表用它显示各自温度；命中缓存就不发请求） */
const metas = usePlaceWeather()
const condOf = (id: string) => describe(metas[id]?.now.code ?? -1, !metas[id]?.now.isDay)

const cond = computed(() => describe(data.value?.now.code ?? -1, !data.value?.now.isDay))
/** 整个详情铺当前天气的天空渐变（和卡片同一套） */
const sky = computed(() => skyBackdrop(data.value?.now.code ?? 2, data.value?.now.isDay ?? true))

const today = computed(() => data.value?.days[0] ?? { date: "", code: 0, max: 0, min: 0, sunrise: "", sunset: "" })

/** 7 日最高/最低温折线：x 按列均分，y 按 7 天区间归一 */
const chart = computed(() => {
  const days = data.value?.days ?? []
  if (!days.length) return { max: "", min: "" }
  const max = days.map((d) => d.max)
  const min = days.map((d) => d.min)
  const lo = Math.min(...min)
  const hi = Math.max(...max)
  const span = hi - lo || 1
  const line = (values: number[]) =>
    values.map((v, i) => `${(i + 0.5) * (700 / values.length)},${52 - ((v - lo) / span) * 40}`).join(" ")
  return { max: line(max), min: line(min) }
})

/* ── 窄屏：右栏收成「管理地点」按钮 ───────────────────── */
const showPlaces = ref(false)

const WEEK = [0, 1, 2, 3, 4, 5, 6].map(weekdayFull)

function dayLabel(date: string, index: number) {
  if (index < 2) return index === 0 ? t("common.today") : t("common.tomorrow")
  const [y, m, d] = date.split("-").map(Number)
  return WEEK[new Date(y, m - 1, d).getDay()]
}
</script>

