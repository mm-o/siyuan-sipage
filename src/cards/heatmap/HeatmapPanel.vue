<template>
  <div class="hm-panel desk-seq">
    <div class="hm-body">
      <div class="hm-main desk-pane is-left">
      <header class="hm-head">
        <p class="hm-range">{{ rangeText }}</p>
        <p class="hm-hint">{{ t("card.heatmap.hint") }}</p>
      </header>

      <template v-if="counts">
        <div class="hm-chart">
          <div class="hm-root is-split is-animate">
            <div v-for="(row, ri) in rows" :key="ri" class="hg-row">
              <div class="hg-months" :style="{ '--weeks': row.weeks.length }">
                <span
                  v-for="month in row.months"
                  :key="month.label + month.col"
                  class="hg-month"
                  :style="{ '--col': month.col, '--weeks': row.weeks.length }"
                >{{ month.label }}</span>
              </div>
              <div class="hg-weeks" :style="{ '--weeks': row.weeks.length }">
                <div v-for="(week, wi) in row.weeks" :key="wi" class="hg-week">
                  <span
                    v-for="(day, di) in week"
                    :key="day.date"
                    class="hg-cell"
                    :class="[`is-${day.level}`, { 'is-hover': hovered === day.date }]"
                    :style="{ '--col': ri * 27 + wi, '--row': di }"
                    :title="t('card.heatmap.cell', { date: day.date, count: day.count })"
                    @mouseenter="hovered = day.date"
                    @mouseleave="hovered = ''"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <footer class="hm-foot">
          <p class="hm-caption">
            <template v-if="hoveredDay">{{ hoveredDay.date }} · <b>{{ hoveredDay.count }}</b> {{ t("card.heatmap.unit.blocks") }}</template>
            <template v-else-if="!stats.active">{{ t("card.heatmap.empty") }}</template>
            <template v-else>{{ t("card.heatmap.caption.maxLead") }} <b>{{ stats.busiest?.count ?? 0 }}</b> {{ t("card.heatmap.caption.maxTail", { date: stats.busiest?.date }) }}</template>
          </p>
          <p class="hm-legend">
            <span>{{ t("card.heatmap.legend.less") }}</span>
            <i class="hg-cell is-0" />
            <i class="hg-cell is-1" />
            <i class="hg-cell is-2" />
            <i class="hg-cell is-3" />
            <i class="hg-cell is-4" />
            <span>{{ t("card.heatmap.legend.more") }}</span>
          </p>
        </footer>
      </template>

      <div v-else class="hm-state">
        <span class="hm-state-text">{{ error ? t("card.heatmap.error") : t("card.heatmap.loading") }}</span>
        <GlassButton v-if="error" text :label="t('common.retry')" @click="reload" />
      </div>
    </div>

    <aside class="hm-side desk-pane is-right">
      <ul class="hm-figures">
        <li class="hm-figure">
          <span class="hm-figure-num">{{ stats.active }}</span>
          <span class="hm-figure-label desk-note">{{ t("card.heatmap.figure.activeDays") }}</span>
        </li>
        <li class="hm-figure">
          <span class="hm-figure-num">{{ stats.current }}</span>
          <span class="hm-figure-label desk-note">{{ t("card.heatmap.figure.streak") }}</span>
        </li>
        <li class="hm-figure">
          <span class="hm-figure-num">{{ stats.longest }}</span>
          <span class="hm-figure-label desk-note">{{ t("card.heatmap.figure.longest") }}</span>
        </li>
        <li class="hm-figure">
          <span class="hm-figure-num">{{ stats.total }}</span>
          <span class="hm-figure-label desk-note">{{ t("card.heatmap.figure.total") }}</span>
        </li>
      </ul>

      <section class="hm-recent">
        <h2 class="hm-recent-title">{{ t("card.heatmap.recent") }}</h2>
        <ul v-if="recent.length" class="hm-recent-list">
          <li v-for="item in recent" :key="item.date" class="hm-recent-row">
            <span class="hm-recent-date">{{ item.date.slice(5) }} {{ weekdayOf(item.date) }}</span>
            <span class="hm-recent-bar desk-fill"><i :style="{ width: `${Math.max(6, Math.round((item.count / maxCount) * 100))}%` }" /></span>
            <span class="hm-recent-num">{{ item.count }}</span>
          </li>
        </ul>
        <div v-else class="hm-recent-empty desk-empty is-tight"><EmptyArt /><span>{{ t("card.heatmap.recentEmpty") }}</span></div>
      </section>
    </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * 写作热力图详情（两栏）
 *
 * 左：一年 53 周的大图（周一开始，顶部月份标签，左侧周一/三/五标签，底部图例 + hover 读数）；
 * 右 240px：四个关键数字（有写天数 / 当前连续 / 最长连续 / 块合计）+「最近活跃」条形列表。
 *
 * 设计依据（apple-design-skill）：charting-data「一张图只讲一件事，细节按需展开」→ 具体日期/块数放 hover 与右栏；
 * accessibility「不要只靠颜色」→ 数字与列表同时给结论；layout「对齐与分组」→ 图与统计各自成组、统一基线；
 * typography「macOS 正文 13pt、最小 10pt」→ 数字 22 / 标签 11 / 读数 12。
 */
import { EmptyArt, GlassButton } from "@/ui/controls"
import { computed, ref } from "vue"
import { t, weekdayFull } from "@/core/i18n"
import { buildGrid, buildStats, recentActive, splitGrid, useHeatmap, WEEKS_YEAR } from "./heatmap"
import "./HeatmapPanel.css"
/** 详情固定看一年（53 周），和卡片上的「近 N 周」无关 */
const { counts, error, reload } = useHeatmap(WEEKS_YEAR)

const hovered = ref("")
const grid = computed(() => buildGrid(counts.value ?? new Map(), WEEKS_YEAR))
/** 一年拆成上下两段（每段 ≤27 周），月份标签跟着段落走 */
const rows = computed(() => splitGrid(grid.value, 27))
const stats = computed(() => buildStats(counts.value ?? new Map(), WEEKS_YEAR))
const recent = computed(() => recentActive(counts.value ?? new Map(), 6))
const maxCount = computed(() => Math.max(1, ...recent.value.map((r) => r.count)))

const hoveredDay = computed(() => {
  if (!hovered.value) return null
  const count = counts.value?.get(hovered.value) ?? 0
  return { date: hovered.value, count }
})

const WEEK = [0, 1, 2, 3, 4, 5, 6].map(weekdayFull)
const weekdayOf = (date: string) => {
  const [y, m, d] = date.split("-").map(Number)
  return WEEK[new Date(y, m - 1, d).getDay()]
}

/** 窗口范围：从第一周周一到今天（不写到本周还没到的周日） */
const rangeText = computed(() => {
  if (!counts.value) return t("card.heatmap.range")
  const first = grid.value.weeks[0]?.[0]?.date ?? ""
  return `${first} → ${new Date().toLocaleDateString("sv-SE")}`
})
</script>
